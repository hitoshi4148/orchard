import { fetchMet } from "../../../src/spray/met";
import { judge } from "../../../src/spray/judge";
import { extractHourlyWeather } from "../../../src/weather/hourly";
import { corsJson, corsOptions, PORTAL_CORS_HEADERS } from "../../../src/portal/cors-json";

const WEATHER_CACHE_TTL_SECONDS = 15 * 60;
const WEATHER_LOCK_TTL_SECONDS = 90;
const CACHE_POLL_INTERVAL_MS = 500;
const CACHE_POLL_MAX_ATTEMPTS = 120;

const inFlightByUrl = new Map<string, Promise<Response>>();

function weatherCacheKey(request: Request): Request {
  return new Request(request.url, { method: "GET" });
}

function weatherLockKey(cacheKey: Request): Request {
  return new Request(`${cacheKey.url}:inflight`, { method: "GET" });
}

function inflightKey(request: Request): string {
  const url = new URL(request.url);
  return `${url.pathname}${url.search}`;
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function jsonResponse(
  body: unknown,
  status: number,
  extraHeaders: Record<string, string> = {}
): Response {
  return corsJson(body, {
    status,
    headers: extraHeaders,
  });
}

function cachedWeatherResponse(
  cached: Response,
  cacheStatus: "HIT" | "HIT-WAIT"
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

async function waitForCachedWeather(
  cache: Cache,
  cacheKey: Request,
  lockKey: Request
): Promise<
  | { status: "hit"; cached: Response }
  | { status: "lock-released" }
  | { status: "timeout" }
> {
  for (let attempt = 0; attempt < CACHE_POLL_MAX_ATTEMPTS; attempt += 1) {
    await sleep(CACHE_POLL_INTERVAL_MS);
    const cached = await cache.match(cacheKey);
    if (cached) {
      return { status: "hit", cached };
    }
    const lockHeld = await cache.match(lockKey);
    if (!lockHeld) {
      return { status: "lock-released" };
    }
  }
  return { status: "timeout" };
}

async function buildWeatherPayload(lat: number, lon: number) {
  const data = await fetchMet(lat, lon);
  const forecast = extractHourlyWeather(data.properties.timeseries, 48);
  const sprayForecast = judge(data.properties.timeseries);

  return {
    success: true,
    hourly: forecast.hourly,
    days: forecast.days,
    sprayForecast,
    location: { lat, lon },
  };
}

async function buildWeatherResponse(request: Request): Promise<Response> {
  const cache = caches.default;
  const cacheKey = weatherCacheKey(request);
  const lockKey = weatherLockKey(cacheKey);

  const cached = await cache.match(cacheKey);
  if (cached) {
    return cachedWeatherResponse(cached, "HIT");
  }

  const existingLock = await cache.match(lockKey);
  if (existingLock) {
    const waitResult = await waitForCachedWeather(cache, cacheKey, lockKey);
    if (waitResult.status === "hit") {
      return cachedWeatherResponse(waitResult.cached, "HIT-WAIT");
    }
    if (waitResult.status === "timeout") {
      const lockStillHeld = await cache.match(lockKey);
      if (lockStillHeld) {
        return jsonResponse(
          {
            success: false,
            error:
              "気象データを準備中です。数十秒後に再読み込みしてください。",
          },
          503,
          { "Retry-After": "3", "X-Portal-Cache": "WAIT-TIMEOUT" }
        );
      }
    }
  }

  await cache.put(
    lockKey,
    new Response("1", {
      headers: {
        "Cache-Control": `max-age=${WEATHER_LOCK_TTL_SECONDS}`,
      },
    })
  );

  try {
    const cachedAfterLock = await cache.match(cacheKey);
    if (cachedAfterLock) {
      return cachedWeatherResponse(cachedAfterLock, "HIT");
    }

    const url = new URL(request.url);
    const lat = parseFloat(url.searchParams.get("lat") ?? "");
    const lon = parseFloat(url.searchParams.get("lon") ?? "");

    if (Number.isNaN(lat) || Number.isNaN(lon)) {
      return jsonResponse({ success: false, error: "Invalid lat/lon" }, 400);
    }

    const payload = await buildWeatherPayload(lat, lon);

    const response = jsonResponse(payload, 200, {
      "Cache-Control": `public, max-age=${WEATHER_CACHE_TTL_SECONDS}`,
      "CDN-Cache-Control": `max-age=${WEATHER_CACHE_TTL_SECONDS}`,
      "X-Portal-Cache": "MISS",
    });

    await cache.put(cacheKey, response.clone());
    return response;
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    return jsonResponse({ success: false, error: message }, 500);
  } finally {
    await cache.delete(lockKey);
  }
}

export const onRequestOptions: PagesFunction = async () => corsOptions();

async function runWeatherRequest(request: Request): Promise<Response> {
  try {
    return await buildWeatherResponse(request);
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    return corsJson({ success: false, error: message }, { status: 500 });
  }
}

export const onRequestGet: PagesFunction = async (context) => {
  const key = inflightKey(context.request);
  const existing = inFlightByUrl.get(key);
  if (existing) {
    return existing;
  }

  const pending = runWeatherRequest(context.request).then(
    (response) => {
      inFlightByUrl.delete(key);
      return response;
    },
    (error) => {
      inFlightByUrl.delete(key);
      throw error;
    }
  );

  inFlightByUrl.set(key, pending);
  return pending;
};