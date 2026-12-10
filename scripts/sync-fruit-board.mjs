import { mkdirSync, writeFileSync } from "fs";
import { dirname, join } from "path";
import { fileURLToPath } from "url";
import { buildFruitBoard } from "./fruit-board/load.mjs";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const outPath = join(root, "public", "portal", "data", "fruit-board.json");

const dataset = await buildFruitBoard();
mkdirSync(dirname(outPath), { recursive: true });
writeFileSync(outPath, `${JSON.stringify(dataset, null, 2)}\n`, "utf8");

for (const market of dataset.markets) {
  const counts = {};
  for (const row of market.rows) {
    counts[row.fruitKey] = (counts[row.fruitKey] || 0) + 1;
  }
  console.log(
    [
      market.id,
      market.status,
      market.targetDate || "-",
      `rows=${market.rows.length}`,
      market.totalArrivalText || "",
      market.error || "",
      JSON.stringify(counts),
    ].join(" ")
  );
}
console.log(outPath);
