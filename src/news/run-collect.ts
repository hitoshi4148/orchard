import {
  addDaysToDateString,
  collectDueSources,
  jstDateString,
  type NewsDraft,
} from "./collect";
import { fetchYosokuDrafts } from "./yosoku";

const SCHEMA = [
  `CREATE TABLE IF NOT EXISTS news_items (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    category TEXT NOT NULL,
    title TEXT NOT NULL,
    summary TEXT NOT NULL DEFAULT '',
    source_name TEXT NOT NULL,
    original_url TEXT NOT NULL UNIQUE,
    published_at TEXT NOT NULL
  )`,
  `CREATE INDEX IF NOT EXISTS idx_news_items_published ON news_items (published_at)`,
  `CREATE TABLE IF NOT EXISTS news_fetch_state (
    source_key TEXT PRIMARY KEY,
    fetched_on TEXT NOT NULL
  )`,
];

const UPSERT = `INSERT INTO news_items (
  category, title, summary, source_name, original_url, published_at
) VALUES (?, ?, ?, ?, ?, ?)
ON CONFLICT(original_url) DO UPDATE SET
  summary = CASE
    WHEN length(excluded.summary) > 0 THEN excluded.summary
    ELSE news_items.summary
  END`;

export async function ensureNewsSchema(db: D1Database): Promise<void> {
  for (const sql of SCHEMA) {
    await db.prepare(sql).run();
  }
}

async function isDue(db: D1Database, sourceKey: string, today: string): Promise<boolean> {
  const row = await db
    .prepare("SELECT fetched_on FROM news_fetch_state WHERE source_key = ?")
    .bind(sourceKey)
    .first<{ fetched_on: string }>();
  return row?.fetched_on !== today;
}

async function markFetched(db: D1Database, sourceKeys: string[], today: string): Promise<void> {
  if (sourceKeys.length === 0) return;
  const statement = db.prepare(
    `INSERT INTO news_fetch_state (source_key, fetched_on) VALUES (?, ?)
     ON CONFLICT(source_key) DO UPDATE SET fetched_on = excluded.fetched_on`
  );
  await db.batch(sourceKeys.map((sourceKey) => statement.bind(sourceKey, today)));
}

async function saveDrafts(db: D1Database, drafts: NewsDraft[]): Promise<void> {
  if (drafts.length === 0) return;
  const statement = db.prepare(UPSERT);
  const chunkSize = 20;
  for (let index = 0; index < drafts.length; index += chunkSize) {
    const chunk = drafts.slice(index, index + chunkSize);
    await db.batch(
      chunk.map((draft) =>
        statement.bind(
          draft.category,
          draft.title,
          draft.summary,
          draft.sourceName,
          draft.url,
          draft.publishedAt
        )
      )
    );
  }
}

export interface RunNewsCollectOptions {
  prefecture?: string;
  now?: Date;
  includeGlobalSources?: boolean;
}

export interface RunNewsCollectResult {
  asOf: string;
  completed: string[];
  draftCount: number;
}

export async function runNewsCollect(
  db: D1Database,
  options: RunNewsCollectOptions = {}
): Promise<RunNewsCollectResult> {
  const now = options.now ?? new Date();
  const asOf = jstDateString(now);
  const prefecture = options.prefecture?.trim() || undefined;
  await ensureNewsSchema(db);
  const { drafts, completed } = await collectDueSources(
    (sourceKey) => isDue(db, sourceKey, asOf),
    {
      prefecture,
      loadYosoku: fetchYosokuDrafts,
      includeGlobalSources: options.includeGlobalSources,
    },
    now
  );
  await saveDrafts(db, drafts);
  await markFetched(db, completed, asOf);
  return { asOf, completed, draftCount: drafts.length };
}

export function newsItemCutoffs(asOf: string): {
  weekCutoff: string;
  prtimesCutoff: string;
  yosokuCutoff: string;
} {
  return {
    weekCutoff: new Date(`${addDaysToDateString(asOf, -7)}T00:00:00+09:00`).toISOString(),
    prtimesCutoff: new Date(`${addDaysToDateString(asOf, -30)}T00:00:00+09:00`).toISOString(),
    yosokuCutoff: new Date(`${addDaysToDateString(asOf, -90)}T00:00:00+09:00`).toISOString(),
  };
}