/**
 * Positioned PDF text for Cloudflare Workers.
 * Bundled pdfjs breaks class static initializers, so load unpdf from CDN.
 */
const UNPDF_BASE = "https://esm.sh/unpdf@1.9.1";
const CMAP_URL = "https://cdn.jsdelivr.net/npm/pdfjs-dist@4.10.38/cmaps/";
const FONT_URL = "https://cdn.jsdelivr.net/npm/pdfjs-dist@4.10.38/standard_fonts/";

type PdfItem = { s: string; x: number; y: number };
type UnpdfModule = typeof import("unpdf");

let unpdfReady: Promise<UnpdfModule> | null = null;

function loadUnpdf(): Promise<UnpdfModule> {
  if (!unpdfReady) {
    unpdfReady = (async () => {
      const mod = (await import(/* webpackIgnore: true */ UNPDF_BASE)) as UnpdfModule;
      await mod.definePDFJSModule(async () =>
        import(/* webpackIgnore: true */ `${UNPDF_BASE}/pdfjs`)
      );
      return mod;
    })();
  }
  return unpdfReady;
}

export async function extractPdfPagesInWorker(data: Uint8Array): Promise<PdfItem[][]> {
  const { getDocumentProxy } = await loadUnpdf();
  const pdf = await getDocumentProxy(data, {
    password: "",
    disableFontFace: true,
    cMapUrl: CMAP_URL,
    cMapPacked: true,
    standardFontDataUrl: FONT_URL,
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
