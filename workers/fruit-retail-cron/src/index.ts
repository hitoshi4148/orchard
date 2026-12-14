export interface Env {
  REFRESH_URL: string;
  BOARD_REFRESH_URL?: string;
  CRON_SECRET: string;
}

export default {
  async scheduled(
    _controller: ScheduledController,
    env: Env,
    ctx: ExecutionContext
  ): Promise<void> {
    ctx.waitUntil(runRefresh(env));
  },
};

async function postRefresh(url: string, secret: string, label: string): Promise<void> {
  const res = await fetch(url, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${secret}`,
      "User-Agent": "orchard-fruit-retail-cron/1.0",
    },
  });
  const text = await res.text();
  if (!res.ok) {
    console.error(`${label}: refresh failed (${res.status}) ${text}`);
    return;
  }
  console.log(`${label}: ${text}`);
}

async function runRefresh(env: Env): Promise<void> {
  const secret = env.CRON_SECRET?.trim();
  const retailUrl = env.REFRESH_URL?.trim();
  if (!retailUrl || !secret) {
    console.error("fruit-retail-cron: REFRESH_URL or CRON_SECRET not set");
    return;
  }
  await postRefresh(retailUrl, secret, "fruit-retail-cron");
  const boardUrl = env.BOARD_REFRESH_URL?.trim();
  if (boardUrl) {
    await postRefresh(boardUrl, secret, "fruit-board-cron");
  }
}
