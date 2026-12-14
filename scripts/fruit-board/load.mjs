import { extractPdfPages } from "./pdf.mjs";
import { loadKyoto, loadSapporo, loadToyosu, loadYokohama, setExtractPdfPages } from "./markets.mjs";

setExtractPdfPages(extractPdfPages);

export async function buildFruitBoard() {
  const markets = await Promise.all([
    loadToyosu(),
    loadSapporo(),
    loadYokohama(),
    loadKyoto(),
  ]);
  return {
    fetchedAt: new Date().toISOString(),
    localOnly: false,
    markets,
  };
}
