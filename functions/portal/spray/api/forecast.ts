import { fetchMet } from "../../../../src/spray/met";
import { judge } from "../../../../src/spray/judge";
import { corsJson, corsOptions } from "../../../../src/portal/cors-json";
import {
  serveCachedPortalGet,
  upstreamErrorMessage,
  upstreamErrorStatus,
} from "../../../../src/portal/edge-cache";

const SPRAY_CACHE_TTL_SECONDS = 15 * 60;

export const onRequestOptions: PagesFunction = async () => corsOptions();

export const onRequestGet: PagesFunction = async (context) => {
  try {
    return await serveCachedPortalGet(context.request, async (url) => {
      const lat = parseFloat(url.searchParams.get("lat") ?? "");
      const lon = parseFloat(url.searchParams.get("lon") ?? "");

      if (Number.isNaN(lat) || Number.isNaN(lon)) {
        return corsJson(
          { success: false, error: "Invalid lat/lon" },
          { status: 400 }
        );
      }

      const data = await fetchMet(lat, lon);
      const results = judge(data.properties.timeseries);

      return corsJson(
        {
          success: true,
          results,
          location: { lat, lon },
        },
        {
          headers: {
            "Cache-Control": `public, max-age=${SPRAY_CACHE_TTL_SECONDS}`,
            "CDN-Cache-Control": `max-age=${SPRAY_CACHE_TTL_SECONDS}`,
            "X-Portal-Cache": "MISS",
          },
        }
      );
    });
  } catch (error) {
    return corsJson(
      { success: false, error: upstreamErrorMessage(error) },
      { status: upstreamErrorStatus(error) }
    );
  }
};
