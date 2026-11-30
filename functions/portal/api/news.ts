import { ensureNewsSchema } from "../../../src/news/run-collect";
import { queryNewsItems } from "../../../src/news/query-items";

interface Env {
  NEWS_DB: D1Database;
}

export const onRequestGet: PagesFunction<Env> = async (context) => {
  const db = context.env.NEWS_DB;
  if (!db) {
    return Response.json(
      { success: false, error: "database unavailable" },
      { status: 500 }
    );
  }

  try {
    const url = new URL(context.request.url);
    const prefecture = (url.searchParams.get("prefecture") ?? "").trim();

    await ensureNewsSchema(db);
    const { asOf, items } = await queryNewsItems(db);

    return Response.json({
      success: true,
      asOf,
      prefecture: prefecture || null,
      yosokuEnabled: Boolean(prefecture),
      items,
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    console.error("news api", message);
    return Response.json({ success: false, error: message }, { status: 500 });
  }
};