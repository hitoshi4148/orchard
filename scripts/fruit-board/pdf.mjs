import { getDocument } from "pdfjs-dist/legacy/build/pdf.mjs";

const cMapUrl = "https://cdn.jsdelivr.net/npm/pdfjs-dist@4.10.38/cmaps/";
const standardFontDataUrl = "https://cdn.jsdelivr.net/npm/pdfjs-dist@4.10.38/standard_fonts/";

export async function extractPdfPages(data) {
  const pdf = await getDocument({
    data,
    password: "",
    cMapUrl,
    cMapPacked: true,
    standardFontDataUrl,
    disableFontFace: true,
  }).promise;
  const pages = [];
  for (let pageNo = 1; pageNo <= pdf.numPages; pageNo += 1) {
    const page = await pdf.getPage(pageNo);
    const content = await page.getTextContent();
    const items = [];
    for (const item of content.items) {
      if (!item || !item.str || !String(item.str).trim()) continue;
      items.push({
        s: String(item.str),
        x: Math.round(item.transform[4]),
        y: Math.round(item.transform[5]),
      });
    }
    pages.push(items);
  }
  return pages;
}
