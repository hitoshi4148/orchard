import { addDaysToDateString, cleanText, jstDateString } from "./collect";

interface NewsRow {
  category: string;
  title: string;
  summary: string;
  source_name: string;
  original_url: string;
  published_at: string;
}

export interface NewsItemPayload {
  category: string;
  title: string;
  summary: string;
  sourceName: string;
  url: string;
  publishedAt: string;
}

export async function queryNewsItems(db: D1Database, now = new Date()): Promise<{
  asOf: string;
  items: NewsItemPayload[];
}> {
  const asOf = jstDateString(now);
  const weekCutoff = new Date(
    `${addDaysToDateString(asOf, -7)}T00:00:00+09:00`
  ).toISOString();
  const prtimesCutoff = new Date(
    `${addDaysToDateString(asOf, -30)}T00:00:00+09:00`
  ).toISOString();
  const yosokuCutoff = new Date(
    `${addDaysToDateString(asOf, -90)}T00:00:00+09:00`
  ).toISOString();

  const result = await db
    .prepare(
      `SELECT category, title, summary, source_name, original_url, published_at
       FROM news_items
       WHERE (source_name = 'PR TIMES' AND published_at >= ?)
          OR (source_name LIKE '%病害虫予察%' AND published_at >= ?)
          OR (
            source_name != 'PR TIMES'
            AND source_name NOT LIKE '%病害虫予察%'
            AND published_at >= ?
          )
       ORDER BY published_at DESC
       LIMIT 120`
    )
    .bind(prtimesCutoff, yosokuCutoff, weekCutoff)
    .all<NewsRow>();

  const seen = new Set<string>();
  const items: NewsItemPayload[] = [];
  for (const row of result.results ?? []) {
    const key = `${row.category}:${row.title}`;
    if (seen.has(key)) continue;
    seen.add(key);
    let summary = cleanText(row.summary);
    if (row.category === "general" && summary.startsWith(row.title)) {
      summary = row.title;
    }
    items.push({
      category: row.category,
      title: row.title,
      summary,
      sourceName: row.source_name,
      url: row.original_url,
      publishedAt: row.published_at,
    });
  }

  return { asOf, items };
}