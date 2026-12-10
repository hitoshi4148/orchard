import { loadKyoto, loadSapporo, loadToyosu, loadYokohama } from "./markets.mjs";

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
