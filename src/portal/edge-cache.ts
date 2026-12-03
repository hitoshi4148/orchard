import { PORTAL_CORS_HEADERS } from "./cors-json";
import { singleflight } from "./singleflight";

const COORD_DECIMALS = 3;

export function upstreamErrorMessage(error: unknown): string {
  if (error instanceof Error) {
    if (error.name === "TimeoutError" || error.name === "AbortError") {
      return "気象データの提供元が時間内に応答しませんでした。しばらくして再読み込みしてください。";
    }
    return error.message || "気象データの取得に失敗しました";
  }
  return "気象データの取得に失敗しました";
}

export function upstreamErrorStatus(error: unknown): number {
  if (!(error instanceof Error)) return 500;
  if (error.name === "TimeoutError" || error.name === "AbortError") return 503;
  if (
    error.message.startsWith("MET API error") ||
    error.message.startsWith("NASA POWER API error") ||
    error.message.includes("時間内に応答しませんでした")
  ) {
    return 503;
  }
  return 500;
}

/** 近傍の地点を同じキャッシュに載せる。クエリ順も固定する。 */
export function normalizePortalUrl(request: Request): string {
  const url = new URL(request.url);
  for (const name of ["lat", "lon"]) {
    const raw = url.searchParams.get(name);
    if (raw == null || raw.trim() === "") continue;
    const value = Number(raw);
    if (!Number.isFinite(value)) continue;
    url.searchParams.set(name, value.toFixed(COORD_DECIMALS));
  }
  const entries = [...url.searchParams.entries()].sort(([a], [b]) =>
    a < b ? -1 : a > b ? 1 : 0
  );
  url.search = new URLSearchParams(entries).toString();
  return url.toString();
}

function portalCache(): Cache | null {
  if (typeof caches === "undefined") return null;
  return caches.default;
}

export function withPortalCacheStatus(
  cached: Response,
  cacheStatus: "HIT" | "HIT-WAIT" | "MISS"
): Response {
  const headers = new Headers(cached.headers);
  for (const [key, value] of Object.entries(PORTAL_CORS_HEADERS)) {
    headers.set(key, value);
  }
  headers.set("X-Portal-Cache", cacheStatus);
  return new Response(cached.body, {
    status: cached.status,
    headers,
  });
}

async function matchPortalCache(cacheKey: Request): Promise<Response | null> {
  const cache = portalCache();
  if (!cache) return null;
  try {
    return (await cache.match(cacheKey)) ?? null;
  } catch {
    return null;
  }
}

async function putPortalCache(
  cacheKey: Request,
  response: Response
): Promise<void> {
  const cache = portalCache();
  if (!cache) return;
  try {
    await cache.put(cacheKey, response);
  } catch {
    // キャッシュ失敗でも応答は返す
  }
}

/**
 * 成功応答だけを Cache API に置く。
 * 他リクエストを待たせるロックは置かない。
 */
export async function serveCachedPortalGet(
  request: Request,
  produce: (url: URL) => Promise<Response>
): Promise<Response> {
  const normalized = normalizePortalUrl(request);
  const cacheKey = new Request(normalized, { method: "GET" });
  const hit = await matchPortalCache(cacheKey);
  if (hit) return withPortalCacheStatus(hit, "HIT");

  return singleflight(`portal:${normalized}`, async () => {
    const again = await matchPortalCache(cacheKey);
    if (again) return withPortalCacheStatus(again, "HIT");

    const fresh = await produce(new URL(normalized));
    if (fresh.status === 200) {
      await putPortalCache(cacheKey, fresh.clone());
    }
    return fresh;
  });
}
