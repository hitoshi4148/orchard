import { fetchMet } from "../../../src/spray/met";
import { judge } from "../../../src/spray/judge";
import { extractHourlyWeather } from "../../../src/weather/hourly";
import { corsJson, corsOptions } from "../../../src/portal/cors-json";
import {
  serveCachedPortalGet,
  upstreamErrorMessage,
  upstreamErrorStatus,
} from "../../../src/portal/edge-cache";

const WEATHER_CACHE_TTL_SECONDS = 15 * 60;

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

export const onRequestOptions: PagesFunction = async () => corsOptions();

export const onRequestGet: PagesFunction = async (context) => {
  try {
    return await serveCachedPortalGet(context.request, async (url) => {
      const lat = parseFloat(url.searchParams.get("lat") ?? "");
      const lon = parseFloat(url.searchParams.get("lon") ?? "");
      if (Number.isNaN(lat) || Number.isNaN(lon)) {
        return jsonResponse({ success: false, error: "Invalid lat/lon" }, 400);
      }

      const payload = await buildWeatherPayload(lat, lon);
      return jsonResponse(payload, 200, {
        "Cache-Control": `public, max-age=${WEATHER_CACHE_TTL_SECONDS}`,
        "CDN-Cache-Control": `max-age=${WEATHER_CACHE_TTL_SECONDS}`,
        "X-Portal-Cache": "MISS",
      });
    });
  } catch (error) {
    return jsonResponse(
      { success: false, error: upstreamErrorMessage(error) },
      upstreamErrorStatus(error)
    );
  }
};
