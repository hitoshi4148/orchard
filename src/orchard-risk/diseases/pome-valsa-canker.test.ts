import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { calcAppleValsaCanker } from "./pome-valsa-canker";

function rainyWinterHourly(date: string) {
  return Array.from({ length: 24 }, (_, h) => ({
    datetime: `${date}T${String(h).padStart(2, "0")}:00:00+09:00`,
    temperature: 8 + (h % 4),
    humidity: 92,
    precipitation_mm: h >= 6 && h <= 18 ? 0.3 : 0,
  }));
}

describe("pome valsa canker", () => {
  it("scores higher in rainy cool weather than dry summer", () => {
    const winter = calcAppleValsaCanker({
      hourly: rainyWinterHourly("2025-12-01"),
      daily: [],
      targetDateTime: "2025-12-01T18:00:00+09:00",
    });
    const summer = calcAppleValsaCanker({
      hourly: Array.from({ length: 24 }, (_, h) => ({
        datetime: `2026-08-01T${String(h).padStart(2, "0")}:00:00+09:00`,
        temperature: 28,
        humidity: 55,
        precipitation_mm: 0,
      })),
      daily: [],
      targetDateTime: "2026-08-01T18:00:00+09:00",
    });
    assert.ok(winter.percent != null && summer.percent != null);
    assert.ok(winter.percent > summer.percent);
    assert.match(winter.rationale, /pome-valsa_canker\.md/);
  });
});