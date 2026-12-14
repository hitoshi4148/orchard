import { loadFruitBoardDataset } from "../../../src/fruit-board/dataset-loader";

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
    const dataset = await loadFruitBoardDataset(request);
    return jsonResponse({ success: true, ...dataset });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Unknown error";
    return jsonResponse({ success: false, error: message }, 500);
  }
};
