/**
 * NEWS_CRON_SECRET（未設定時は CRON_SECRET）を Pages と news-cron Worker に反映。
 * 値は標準出力に出さない。
 *
 *   npm run secrets:cron
 */
import { existsSync, readFileSync } from "node:fs";
import { spawnSync } from "node:child_process";
import { join } from "node:path";

const PROJECT = "orchard";
const WORKER_CONFIG = "workers/news-cron/wrangler.toml";

function parseDevVars(path: string): Record<string, string> {
  const out: Record<string, string> = {};
  for (const line of readFileSync(path, "utf8").split(/\r?\n/)) {
    const t = line.trim();
    if (!t || t.startsWith("#")) continue;
    const i = t.indexOf("=");
    if (i <= 0) continue;
    const key = t.slice(0, i).trim();
    let val = t.slice(i + 1).trim();
    if (
      (val.startsWith('"') && val.endsWith('"')) ||
      (val.startsWith("'") && val.endsWith("'"))
    ) {
      val = val.slice(1, -1);
    }
    out[key] = val;
  }
  return out;
}

function putSecret(
  args: string[],
  value: string,
  label: string
): boolean {
  const res = spawnSync("npx", ["wrangler", ...args], {
    input: value,
    stdio: ["pipe", "inherit", "inherit"],
    encoding: "utf8",
    shell: true,
  });
  if (res.status !== 0) {
    console.error(`failed: ${label}`);
    return false;
  }
  console.log(`ok ${label}`);
  return true;
}

function main() {
  const devPath = join(process.cwd(), ".dev.vars");
  if (!existsSync(devPath)) {
    console.error(".dev.vars がありません。");
    process.exit(1);
  }
  const vars = parseDevVars(devPath);
  const value =
    vars.NEWS_CRON_SECRET?.trim() || vars.CRON_SECRET?.trim() || "";
  if (!value) {
    console.error("NEWS_CRON_SECRET または CRON_SECRET を .dev.vars に設定してください。");
    process.exit(1);
  }

  let ok = 0;
  if (
    putSecret(
      ["pages", "secret", "put", "NEWS_CRON_SECRET", "--project-name", PROJECT],
      value,
      "Pages NEWS_CRON_SECRET"
    )
  ) {
    ok += 1;
  } else {
    process.exit(1);
  }

  if (
    putSecret(
      ["secret", "put", "NEWS_CRON_SECRET", "--config", WORKER_CONFIG],
      value,
      "Worker orchard-news-cron NEWS_CRON_SECRET"
    )
  ) {
    ok += 1;
  } else {
    process.exit(1);
  }

  console.log(`\n${ok} 件の Cron 用 Secret を反映しました。`);
}

main();