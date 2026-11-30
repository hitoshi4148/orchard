export interface Env {
  COLLECT_URL: string;
  NEWS_CRON_SECRET?: string;
  CRON_SECRET?: string;
}

export default {
  async scheduled(
    _controller: ScheduledController,
    env: Env,
    ctx: ExecutionContext
  ): Promise<void> {
    ctx.waitUntil(runCollect(env));
  },
};

async function runCollect(env: Env): Promise<void> {
  const url = env.COLLECT_URL?.trim();
  const secret = (env.NEWS_CRON_SECRET ?? env.CRON_SECRET)?.trim();
  if (!url || !secret) {
    console.error(
      "orchard-news-cron: COLLECT_URL or NEWS_CRON_SECRET/CRON_SECRET not set"
    );
    return;
  }

  const res = await fetch(url, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${secret}`,
      "User-Agent": "orchard-news-cron/1.0",
    },
  });

  const text = await res.text();
  if (!res.ok) {
    console.error(`orchard-news-cron: collect failed (${res.status}) ${text}`);
    return;
  }
  console.log(`orchard-news-cron: ${text}`);
}