const SNAPSHOT_PATH = "/portal/data/fruit-board.json";

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Cache-Control": "no-store",
    },
  });
}

export const onRequestGet: PagesFunction = async ({ request }) => {
  try {
    const url = new URL(SNAPSHOT_PATH, request.url);
    const response = await fetch(url.toString(), { headers: { Accept: "application/json" } });
    if (!response.ok) {
      return jsonResponse(
        {
          success: false,
          error: "市場速報のスナップショットがありません。npm run sync:fruit-board を実行してください。",
        },
        500
      );
    }
    const dataset = (await response.json()) as { markets?: { id?: string }[] };
    if (Array.isArray(dataset.markets)) {
      dataset.markets = dataset.markets.filter((market) => market.id !== "ota");
    }
    return jsonResponse({ success: true, ...dataset });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Unknown error";
    return jsonResponse({ success: false, error: message }, 500);
  }
};
