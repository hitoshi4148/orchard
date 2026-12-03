import {
  fetchPortalDashboard,
  parsePortalDashboardNeed,
} from "../../../src/portal/fetch-dashboard";
import { PORTAL_CORS_HEADERS } from "../../../src/portal/cors-json";
import {
  serveCachedPortalGet,
  upstreamErrorMessage,
  upstreamErrorStatus,
} from "../../../src/portal/edge-cache";

const DASHBOARD_CACHE_TTL_SECONDS = 30 * 60;

function jsonResponse(
  body: unknown,
  status: number,
  extraHeaders: Record<string, string> = {}
): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      ...PORTAL_CORS_HEADERS,
      ...extraHeaders,
    },
  });
}

async function produceDashboard(url: URL): Promise<Response> {
  const lat = parseFloat(url.searchParams.get("lat") ?? "");
  const lon = parseFloat(url.searchParams.get("lon") ?? "");
  const warmGrass = url.searchParams.get("warmGrass") ?? "未指定";
  const coolGrass = url.searchParams.get("coolGrass") ?? "未指定";

  if (Number.isNaN(lat) || Number.isNaN(lon)) {
    return jsonResponse({ success: false, error: "Invalid lat/lon" }, 400);
  }

  const need = parsePortalDashboardNeed(url.searchParams.get("need"));
  const dashboard = await fetchPortalDashboard(
    lat,
    lon,
    warmGrass,
    coolGrass,
    need
  );

  return jsonResponse(
    {
      success: true,
      weather: dashboard.weather,
      diseaseRisk: dashboard.diseaseRisk,
      growthPotential: dashboard.growthPotential,
      sprayForecast: dashboard.sprayForecast,
      sprayDayStatus: dashboard.sprayDayStatus,
    },
    200,
    {
      "Cache-Control": `public, max-age=${DASHBOARD_CACHE_TTL_SECONDS}`,
      "CDN-Cache-Control": `max-age=${DASHBOARD_CACHE_TTL_SECONDS}`,
      "X-Portal-Cache": "MISS",
    }
  );
}

export const onRequestGet: PagesFunction = async (context) => {
  try {
    return await serveCachedPortalGet(context.request, produceDashboard);
  } catch (error) {
    return jsonResponse(
      { success: false, error: upstreamErrorMessage(error) },
      upstreamErrorStatus(error)
    );
  }
};
