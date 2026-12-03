import { fetchOrchardRiskForecast } from "../../../src/orchard-risk/forecast";
import { parseGymnosporangiumHostNearby } from "../../../src/orchard-risk/parse-gymnosporangium-host";
import { parseScabInoculumLevel } from "../../../src/orchard-risk/parse-ascospore-inoculum";
import { parsePriorYearStatus } from "../../../src/orchard-risk/parse-prior-year-status";
import { parseGrapeCultivationId } from "../../../src/orchard-risk/parse-grape-cultivation";
import { parseOrchardCalendarDate } from "../../../src/orchard-risk/parse-orchard-date";
import { OrchardCropId } from "../../../src/orchard-risk/types";
import { corsJson, corsOptions } from "../../../src/portal/cors-json";
import {
  serveCachedPortalGet,
  upstreamErrorMessage,
  upstreamErrorStatus,
} from "../../../src/portal/edge-cache";

const ORCHARD_RISK_CACHE_TTL_SECONDS = 5 * 60;

function parseCrop(value: string | null): OrchardCropId {
  if (value === "nashi") return "nashi";
  if (value === "grape") return "grape";
  if (value === "peach") return "peach";
  if (value === "kiwi") return "kiwi";
  return "apple";
}

function jsonResponse(
  body: unknown,
  status: number,
  extraHeaders: Record<string, string> = {}
): Response {
  return corsJson(body, {
    status,
    headers: {
      ...extraHeaders,
      "X-Portal-Cache": extraHeaders["X-Portal-Cache"] ?? "BYPASS",
    },
  });
}

async function produceOrchardRisk(url: URL): Promise<Response> {
  const lat = parseFloat(url.searchParams.get("lat") ?? "");
  const lon = parseFloat(url.searchParams.get("lon") ?? "");
  const crop = parseCrop(url.searchParams.get("crop"));
  const variety = url.searchParams.get("variety")?.trim() || "";
  const growthStage =
    url.searchParams.get("growth_stage")?.trim() || "youngfruit";
  const bloomStart = parseOrchardCalendarDate(
    url.searchParams.get("bloom_start")
  );
  const greenTipDate = parseOrchardCalendarDate(
    url.searchParams.get("green_tip")
  );
  const gymnosporangiumHostNearby = parseGymnosporangiumHostNearby(
    url.searchParams.get("gymnosporangium_host")
  );
  const scabInoculumLevel = parseScabInoculumLevel(
    url.searchParams.get("scab_inoculum")
  );
  const priorYearStatus = parsePriorYearStatus(
    url.searchParams.get("prior_year")
  );
  const grapeCultivationId = parseGrapeCultivationId(
    url.searchParams.get("grape_cultivation") ??
      url.searchParams.get("cultivation")
  );

  if (Number.isNaN(lat) || Number.isNaN(lon)) {
    return jsonResponse(
      { success: false, error: "lat と lon が必要です" },
      400
    );
  }

  const includeMarssoninaOnset =
    url.searchParams.get("marssonina_onset") !== "0";

  const forecast = await fetchOrchardRiskForecast(
    lat,
    lon,
    crop,
    variety ||
      (crop === "nashi"
        ? "幸水"
        : crop === "grape"
          ? "シャインマスカット"
          : crop === "peach"
            ? "川中島白桃"
            : crop === "kiwi"
              ? "ヘイワード"
              : "ふじ"),
    growthStage,
    crop === "apple" ? bloomStart : null,
    {
      includeMarssoninaOnset,
      greenTipDate: crop === "apple" ? greenTipDate : null,
      scabInoculumLevel: crop === "apple" ? scabInoculumLevel : null,
      gymnosporangiumHostNearby:
        crop === "nashi" ? gymnosporangiumHostNearby : null,
      priorYearStatus: crop === "peach" ? priorYearStatus : null,
      grapeCultivationId: crop === "grape" ? grapeCultivationId : null,
    }
  );

  return jsonResponse(
    {
      success: true,
      forecast,
    },
    200,
    {
      "Cache-Control": `public, max-age=${ORCHARD_RISK_CACHE_TTL_SECONDS}`,
      "CDN-Cache-Control": `max-age=${ORCHARD_RISK_CACHE_TTL_SECONDS}`,
      "X-Portal-Cache": "MISS",
    }
  );
}

export const onRequestOptions: PagesFunction = async () => corsOptions();

export const onRequestGet: PagesFunction = async (context) => {
  try {
    return await serveCachedPortalGet(context.request, produceOrchardRisk);
  } catch (error) {
    const message = upstreamErrorMessage(error);
    const status = message.includes("取得できません")
      ? 503
      : upstreamErrorStatus(error);
    return jsonResponse({ success: false, error: message }, status);
  }
};
