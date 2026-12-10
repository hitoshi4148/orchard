import { readFileSync } from "fs";
import { createRequire } from "module";
import { fileURLToPath, pathToFileURL } from "url";
import { getDocument } from "pdfjs-dist/legacy/build/pdf.mjs";

const require = createRequire(import.meta.url);
const pkg = require.resolve("pdfjs-dist/package.json");
const cMapUrl = pathToFileURL(pkg).href.replace(/package\.json$/, "cmaps/");
const standardFontDataUrl = pathToFileURL(pkg).href.replace(/package\.json$/, "standard_fonts/");

class DiskCMapReaderFactory {
  constructor({ baseUrl = null, isCompressed = true } = {}) {
    this.baseUrl = baseUrl;
    this.isCompressed = isCompressed;
  }

  async fetch({ name }) {
    const fileUrl = `${this.baseUrl}${name}${this.isCompressed ? ".bcmap" : ""}`;
    const cMapData = new Uint8Array(readFileSync(fileURLToPath(fileUrl)));
    return { cMapData, isCompressed: this.isCompressed };
  }
}

export async function extractPdfPages(data) {
  const pdf = await getDocument({
    data,
    password: "",
    cMapUrl,
    cMapPacked: true,
    CMapReaderFactory: DiskCMapReaderFactory,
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
