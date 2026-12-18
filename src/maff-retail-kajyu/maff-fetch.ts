import { KAJYU_PAGE_URL } from "./constants";

const USER_AGENT = "orchard-portal/1.0 (maff-retail-kajyu)";

export async function fetchLatestKajyuPdfUrl(): Promise<string> {
  const res = await fetch(KAJYU_PAGE_URL, {
    headers: { "User-Agent": USER_AGENT },
  });
  if (!res.ok) {
    throw new Error(`MAFF kajyu page fetch failed (${res.status})`);
  }
  const html = await res.text();
  return latestKajyuPdfUrlFromHtml(html, KAJYU_PAGE_URL);
}

/** 「6.調査結果」に出ている PDF の href を、そのときのアドレスのまま使う。 */
export function latestKajyuPdfUrlFromHtml(html: string, pageUrl: string): string {
  const headingAt = html.indexOf("6.調査結果");
  const scope = headingAt >= 0 ? html.slice(headingAt) : html;
  const link =
    scope.match(/href=(["'])([^"']*kajyu-\d+\.pdf[^"']*)\1/i) ??
    html.match(/href=(["'])([^"']*kajyu-\d+\.pdf[^"']*)\1/i);
  if (!link) {
    throw new Error("Latest kajyu PDF link not found on MAFF page");
  }
  return new URL(link[2], pageUrl).href;
}

export async function fetchPdfBytes(pdfUrl: string): Promise<Uint8Array> {
  const pdfRes = await fetch(pdfUrl, {
    headers: { "User-Agent": USER_AGENT },
  });
  if (!pdfRes.ok) {
    throw new Error(`MAFF kajyu PDF fetch failed (${pdfRes.status})`);
  }
  return new Uint8Array(await pdfRes.arrayBuffer());
}
