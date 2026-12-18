/**
 * PDF text extraction in Cloudflare Workers.
 * The stock pdf.js static block assigns to `this`, which esbuild leaves
 * undefined in workerd. The vendor copy assigns to the class name instead.
 * A remote https import is not used: workerd looks it up as `https:/...`.
 */
import { definePDFJSModule, extractText, getDocumentProxy } from "unpdf";

const CMAP_URL = "https://cdn.jsdelivr.net/npm/pdfjs-dist@4.10.38/cmaps/";
const FONT_URL = "https://cdn.jsdelivr.net/npm/pdfjs-dist@4.10.38/standard_fonts/";

let pdfjsReady: Promise<void> | null = null;

function ensurePdfjs(): Promise<void> {
  if (!pdfjsReady) {
    pdfjsReady = definePDFJSModule(() => import("./vendor/pdfjs.mjs")).then(() => undefined);
  }
  return pdfjsReady;
}

export async function extractPdfTextInWorker(bytes: Uint8Array): Promise<string> {
  await ensurePdfjs();
  const pdf = await getDocumentProxy(bytes, {
    disableFontFace: true,
    cMapUrl: CMAP_URL,
    cMapPacked: true,
    standardFontDataUrl: FONT_URL,
    useSystemFonts: false,
  });
  const extracted = await extractText(pdf, { mergePages: true });
  const text = extracted.text;
  const joined = Array.isArray(text) ? text.join("\n") : String(text ?? "");
  if (!joined.trim()) {
    throw new Error("MAFF kajyu PDF had no extractable text");
  }
  return joined;
}
