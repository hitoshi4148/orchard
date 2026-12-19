import { extractPdfPagesInWorker } from "./pdf-worker";

// The market loaders stay in JavaScript because the local sync script uses them too.
// @ts-expect-error markets.mjs has no generated declaration file.
import * as marketScript from "../../scripts/fruit-board/markets.mjs";

interface FruitBoardMarket {
  id?: string;
  status?: string;
  targetDate?: string;
  [key: string]: unknown;
}

interface FruitBoardDataset {
  fetchedAt: string;
  checkedAt?: string;
  signature?: string;
  localOnly?: boolean;
  markets: FruitBoardMarket[];
}

const setExtractPdfPages = marketScript.setExtractPdfPages as (
  fn: (data: Uint8Array) => Promise<{ s: string; x: number; y: number }[][]>
) => void;
const probeFruitBoardSources = marketScript.probeFruitBoardSources as () => Promise<string>;
const loadToyosu = marketScript.loadToyosu as () => Promise<FruitBoardMarket>;
const loadSapporo = marketScript.loadSapporo as () => Promise<FruitBoardMarket>;
const loadYokohama = marketScript.loadYokohama as () => Promise<FruitBoardMarket>;
const loadKyoto = marketScript.loadKyoto as () => Promise<FruitBoardMarket>;

const SNAPSHOT_PATH = "/portal/data/fruit-board.json";
const CACHE_KEY = "https://orchard.internal/cache/fruit-board-v1";
const CACHE_TTL_SECONDS = 7 * 24 * 60 * 60;
const PROBE_INTERVAL_MS = 30 * 60 * 1000;

let extractorReady = false;
let inFlight: Promise<FruitBoardDataset> | null = null;

function stamp(value: string | undefined): number {
  const time = Date.parse(value || "");
  return Number.isFinite(time) ? time : 0;
}

function newerDataset(
  a: FruitBoardDataset | null,
  b: FruitBoardDataset | null
): FruitBoardDataset | null {
  if (!a) return b;
  if (!b) return a;
  return stamp(a.fetchedAt) >= stamp(b.fetchedAt) ? a : b;
}

function withoutOta(dataset: FruitBoardDataset): FruitBoardDataset {
  return {
    ...dataset,
    markets: dataset.markets.filter((market) => market.id !== "ota"),
  };
}

function probeIsFresh(dataset: FruitBoardDataset | null): boolean {
  if (!dataset?.checkedAt) return false;
  return Date.now() - stamp(dataset.checkedAt) < PROBE_INTERVAL_MS;
}

function signatureField(signature: string, key: string): string {
  const line = signature.split("\n").find((entry) => entry.startsWith(`${key}:`));
  return line ? line.slice(key.length + 1) : "";
}

function isoFromJapaneseDate(value: string): string {
  const match = value.match(/(\d{4})年(\d{1,2})月(\d{1,2})日/);
  if (!match) return "";
  return `${match[1]}-${match[2].padStart(2, "0")}-${match[3].padStart(2, "0")}`;
}

function savedDatesMatchSources(dataset: FruitBoardDataset, signature: string): boolean {
  const toyosu = dataset.markets.find((market) => market.id === "toyosu");
  const sapporo = dataset.markets.find((market) => market.id === "sapporo");
  const kyoto = dataset.markets.find((market) => market.id === "kyoto");
  const toyosuDate = signatureField(signature, "toyosu");
  const sapporoDate = isoFromJapaneseDate(signatureField(signature, "sapporo"));
  const kyotoUrl = signatureField(signature, "kyoto");
  if (toyosuDate && String(toyosu?.targetDate || "").replace(/-/g, "") !== toyosuDate) return false;
  if (sapporoDate && sapporo?.targetDate !== sapporoDate) return false;
  if (kyotoUrl && kyoto?.sourceUrl && kyoto.sourceUrl !== kyotoUrl) return false;
  return true;
}

async function readCachedDataset(): Promise<FruitBoardDataset | null> {
  const cached = await caches.default.match(CACHE_KEY);
  if (!cached) return null;
  return (await cached.json()) as FruitBoardDataset;
}

async function writeCachedDataset(dataset: FruitBoardDataset): Promise<void> {
  const response = new Response(JSON.stringify(dataset), {
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Cache-Control": `public, max-age=${CACHE_TTL_SECONDS}`,
    },
  });
  await caches.default.put(CACHE_KEY, response);
}

async function loadSnapshot(request: Request): Promise<FruitBoardDataset | null> {
  try {
    const url = new URL(SNAPSHOT_PATH, request.url);
    const response = await fetch(url.toString(), { headers: { Accept: "application/json" } });
    if (!response.ok) return null;
    return (await response.json()) as FruitBoardDataset;
  } catch {
    return null;
  }
}

async function buildFruitBoard(): Promise<FruitBoardDataset> {
  if (!extractorReady) {
    setExtractPdfPages(extractPdfPagesInWorker);
    extractorReady = true;
  }
  const markets = await Promise.all([
    loadToyosu(),
    loadSapporo(),
    loadYokohama(),
    loadKyoto(),
  ]);
  return {
    fetchedAt: new Date().toISOString(),
    localOnly: false,
    markets,
  };
}

function mergeFailedMarkets(
  fresh: FruitBoardDataset,
  baseline: FruitBoardDataset | null
): { dataset: FruitBoardDataset; allOk: boolean } {
  const previous = new Map(
    (baseline?.markets || [])
      .filter((market) => market.id)
      .map((market) => [market.id as string, market])
  );
  let allOk = true;
  const markets = fresh.markets.map((market) => {
    if (market.status === "error") {
      const prior = market.id ? previous.get(market.id) : undefined;
      if (prior && prior.status !== "error") return prior;
      allOk = false;
    }
    return market;
  });
  return { dataset: { ...fresh, markets }, allOk };
}

async function refreshFruitBoard(
  request: Request,
  options: { forceProbe?: boolean } = {}
): Promise<{ dataset: FruitBoardDataset; refreshed: boolean }> {
  const cached = await readCachedDataset();
  const snapshot = await loadSnapshot(request);
  const baseline = newerDataset(
    cached ? withoutOta(cached) : null,
    snapshot ? withoutOta(snapshot) : null
  );

  if (baseline && probeIsFresh(baseline) && !options.forceProbe) {
    return { dataset: baseline, refreshed: false };
  }

  let signature = "";
  try {
    signature = await probeFruitBoardSources();
  } catch (error) {
    if (baseline) return { dataset: baseline, refreshed: false };
    throw error;
  }

  if (
    baseline?.signature &&
    baseline.signature === signature &&
    savedDatesMatchSources(baseline, signature)
  ) {
    const touched = { ...baseline, checkedAt: new Date().toISOString() };
    await writeCachedDataset(touched);
    return { dataset: touched, refreshed: false };
  }

  try {
    const built = await buildFruitBoard();
    const { dataset, allOk } = mergeFailedMarkets(built, baseline);
    const next: FruitBoardDataset = {
      ...dataset,
      checkedAt: new Date().toISOString(),
      signature: allOk ? signature : baseline?.signature || "",
    };
    await writeCachedDataset(next);
    return { dataset: next, refreshed: true };
  } catch (error) {
    if (baseline) return { dataset: baseline, refreshed: false };
    throw error;
  }
}

export async function loadFruitBoardDataset(request: Request): Promise<FruitBoardDataset> {
  if (!inFlight) {
    inFlight = refreshFruitBoard(request)
      .then((result) => withoutOta(result.dataset))
      .finally(() => {
        inFlight = null;
      });
  }
  return inFlight;
}

export async function refreshFruitBoardDataset(
  request: Request
): Promise<{ dataset: FruitBoardDataset; refreshed: boolean }> {
  return refreshFruitBoard(request, { forceProbe: true });
}
