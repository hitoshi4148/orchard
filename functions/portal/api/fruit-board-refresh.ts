import { refreshFruitBoardDataset } from "../../../src/fruit-board/dataset-loader";

interface RefreshEnv {
  CRON_SECRET?: string;
}

function unauthorized(): Response {
  return new Response(JSON.stringify({ success: false, error: "Unauthorized" }), {
    status: 401,
    headers: { "Content-Type": "application/json; charset=utf-8" },
  });
}

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json; charset=utf-8" },
  });
}

function isAuthorized(request: Request, env: RefreshEnv): boolean {
  const secret = env.CRON_SECRET?.trim();
  if (!secret) return false;
  const auth = request.headers.get("Authorization") ?? "";
  if (auth === `Bearer ${secret}`) return true;
  return request.headers.get("X-Cron-Secret") === secret;
}

export const onRequestPost: PagesFunction<RefreshEnv> = async ({ request, env }) => {
  if (!isAuthorized(request, env)) return unauthorized();
  try {
    const { dataset, refreshed } = await refreshFruitBoardDataset(request);
    const dates = Object.fromEntries(
      (dataset.markets || []).map((market) => [market.id || "", market.targetDate || ""])
    );
    return jsonResponse({
      success: true,
      refreshed,
      fetchedAt: dataset.fetchedAt,
      signature: dataset.signature || "",
      dates,
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Unknown error";
    return jsonResponse({ success: false, error: message }, 500);
  }
};
