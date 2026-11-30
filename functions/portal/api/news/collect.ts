import { reverseGeocodeDetail } from "../../../../src/geocode/reverse";
import { ensureNewsSchema, runNewsCollect } from "../../../../src/news/run-collect";

interface Env {
  NEWS_DB: D1Database;
  NEWS_CRON_SECRET?: string;
}

function isAuthorized(request: Request, secret: string | undefined): boolean {
  const trimmed = secret?.trim();
  if (!trimmed) {
    return false;
  }
  const auth = request.headers.get("Authorization") ?? "";
  if (auth === `Bearer ${trimmed}`) {
    return true;
  }
  return request.headers.get("X-Cron-Secret") === trimmed;
}

interface CollectBody {
  prefecture?: string;
  lat?: number;
  lon?: number;
}

async function parseBody(request: Request): Promise<CollectBody> {
  const contentType = request.headers.get("Content-Type") ?? "";
  if (!contentType.includes("application/json")) {
    return {};
  }
  try {
    return (await request.json()) as CollectBody;
  } catch {
    return {};
  }
}

export const onRequestPost: PagesFunction<Env> = async (context) => {
  const db = context.env.NEWS_DB;
  if (!db) {
    return Response.json(
      { success: false, error: "database unavailable" },
      { status: 500 }
    );
  }

  const secret = context.env.NEWS_CRON_SECRET;
  const fromCron = isAuthorized(context.request, secret);
  const url = new URL(context.request.url);

  try {
    const body = await parseBody(context.request);
    let prefecture = (body.prefecture ?? url.searchParams.get("prefecture") ?? "").trim();
    const latRaw = body.lat ?? Number(url.searchParams.get("lat"));
    const lonRaw = body.lon ?? Number(url.searchParams.get("lon"));
    if (
      !prefecture &&
      fromCron &&
      Number.isFinite(latRaw) &&
      Number.isFinite(lonRaw)
    ) {
      const detail = await reverseGeocodeDetail(latRaw, lonRaw);
      prefecture = detail.prefecture;
    }

    await ensureNewsSchema(db);
    const result = await runNewsCollect(db, { prefecture: prefecture || undefined });

    return Response.json({
      success: true,
      ...result,
      prefecture: prefecture || null,
      source: fromCron ? "cron" : "client",
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    console.error("news collect", message);
    return Response.json({ success: false, error: message }, { status: 500 });
  }
};