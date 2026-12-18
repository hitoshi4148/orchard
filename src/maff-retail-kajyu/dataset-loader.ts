import { KAJYU_PAGE_URL } from "./constants";
import { fetchLatestKajyuPdfUrl, fetchPdfBytes } from "./maff-fetch";
import { extractPdfTextInWorker } from "./pdf-worker";
import { parseKajyuPdfText } from "./parse";
import type { RetailKajyuDataset } from "./types";

export const RETAIL_CACHE_KEY =
  "https://orchard.internal/cache/fruit-retail-kajyu-v1";
export const RETAIL_CACHE_TTL_SECONDS = 30 * 24 * 60 * 60;

export function kajyuPdfSerial(pdfUrl: string): number {
  const m = pdfUrl.match(/kajyu-(\d+)\.pdf/i);
  return m ? Number(m[1]) : 0;
}

/** Deploy 済みスナップショットと Workers キャッシュのどちらが新しいか（PDF 版数優先）。 */
export function pickNewerRetailDataset(
  a: RetailKajyuDataset | null | undefined,
  b: RetailKajyuDataset | null | undefined
): RetailKajyuDataset | null {
  if (!a) return b ?? null;
  if (!b) return a;
  const da = kajyuPdfSerial(a.pdfUrl);
  const db = kajyuPdfSerial(b.pdfUrl);
  if (da !== db) {
    return da > db ? a : b;
  }
  const ta = Date.parse(a.fetchedAt);
  const tb = Date.parse(b.fetchedAt);
  if (Number.isFinite(ta) && Number.isFinite(tb) && ta !== tb) {
    return ta > tb ? a : b;
  }
  return a;
}

export async function fetchRetailKajyuDatasetInWorker(): Promise<RetailKajyuDataset> {
  const pdfUrl = await fetchLatestKajyuPdfUrl();
  const bytes = await fetchPdfBytes(pdfUrl);
  const text = await extractPdfTextInWorker(bytes);
  return parseKajyuPdfText(text, {
    sourcePageUrl: KAJYU_PAGE_URL,
    pdfUrl,
    fetchedAt: new Date().toISOString(),
  });
}

export async function readCachedDataset(): Promise<RetailKajyuDataset | null> {
  const cached = await caches.default.match(RETAIL_CACHE_KEY);
  if (!cached) {
    return null;
  }
  return (await cached.json()) as RetailKajyuDataset;
}

export async function writeCachedDataset(
  dataset: RetailKajyuDataset
): Promise<void> {
  const response = new Response(JSON.stringify(dataset), {
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Cache-Control": `public, max-age=${RETAIL_CACHE_TTL_SECONDS}`,
    },
  });
  await caches.default.put(RETAIL_CACHE_KEY, response);
}

export async function refreshRetailDatasetIfNeeded(
  options: {
    force?: boolean;
    fallback?: RetailKajyuDataset | null;
  } = {}
): Promise<{ dataset: RetailKajyuDataset; refreshed: boolean; error?: string }> {
  const cached = options.fallback ?? (await readCachedDataset());
  const latestPdfUrl = await fetchLatestKajyuPdfUrl();

  const needsRefresh =
    options.force ||
    !cached ||
    cached.pdfUrl !== latestPdfUrl;

  if (!needsRefresh) {
    if (!cached) {
      throw new Error("Retail dataset is empty");
    }
    return { dataset: cached, refreshed: false };
  }

  try {
    const dataset = await fetchRetailKajyuDatasetInWorker();
    await writeCachedDataset(dataset);
    return { dataset, refreshed: true };
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    console.error("kajyu refresh failed", message);
    if (cached && !options.force) {
      return { dataset: cached, refreshed: false, error: message };
    }
    throw error;
  }
}
