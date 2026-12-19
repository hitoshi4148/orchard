/**
 * Positioned PDF text for Cloudflare Workers.
 * Same pdf.js load path as retail: a remote https import is resolved by
 * workerd as `https:/...` and fails, so the patched vendor copy is bundled.
 */
import { definePDFJSModule, getDocumentProxy } from "unpdf";

const CMAP_URL = "https://cdn.jsdelivr.net/npm/pdfjs-dist@4.10.38/cmaps/";
const FONT_URL = "https://cdn.jsdelivr.net/npm/pdfjs-dist@4.10.38/standard_fonts/";

type PdfItem = { s: string; x: number; y: number };

let pdfjsReady: Promise<void> | null = null;

function ensurePdfjs(): Promise<void> {
  if (!pdfjsReady) {
    pdfjsReady = definePDFJSModule(() => import("../maff-retail-kajyu/vendor/pdfjs.mjs")).then(() => undefined);
  }
  return pdfjsReady;
}

export async function extractPdfPagesInWorker(data: Uint8Array): Promise<PdfItem[][]> {
  await ensurePdfjs();
  const pdf = await getDocumentProxy(data, {
    password: "",
    disableFontFace: true,
    cMapUrl: CMAP_URL,
    cMapPacked: true,
    standardFontDataUrl: FONT_URL,
    useSystemFonts: false,
  });
  const pages: PdfItem[][] = [];
  for (let pageNo = 1; pageNo <= pdf.numPages; pageNo += 1) {
    const page = await pdf.getPage(pageNo);
    const content = await page.getTextContent();
    const items: PdfItem[] = [];
    for (const item of content.items) {
      if (!("str" in item) || !item.str || !String(item.str).trim()) continue;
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
