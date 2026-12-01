import { getJstMonth } from "../../disease/models/risk-utils";
import { DiseaseWeatherInput } from "../../disease/types";
import { ORCHARD_HEURISTIC_BY_ID } from "../heuristic-disease";
import { InfectionCalcResult, calcWetTempHeuristic } from "../infection-calculators";
import { orchardDiseaseModelDocPath } from "./crop-model-doc";

export function kiwiSeasonFactor(diseaseId: string, month: number): number {
  switch (diseaseId) {
    case "kiwi:bacterial_canker":
      if (month >= 4 && month <= 6) return 1.2;
      if (month >= 3 && month <= 9) return 1.0;
      return 0.5;
    case "kiwi:gray_mold":
    case "kiwi:sclerotinia":
      if (month >= 4 && month <= 5) return 1.25;
      if (month >= 3 && month <= 6) return 1.05;
      return 0.45;
    case "kiwi:leaf_blight":
      if (month >= 6 && month <= 9) return 1.1;
      if (month >= 5 && month <= 10) return 1.0;
      return 0.55;
    case "kiwi:phytophthora":
      if (month >= 6 && month <= 8) return 1.15;
      if (month >= 5 && month <= 9) return 1.0;
      return 0.6;
    default:
      return 1.0;
  }
}

export function calcKiwiSeasonalHeuristic(
  diseaseId: string,
  input: DiseaseWeatherInput
): InfectionCalcResult {
  const params = ORCHARD_HEURISTIC_BY_ID[diseaseId];
  if (!params) {
    return { percent: null, rationale: "未定義のキウイ病害 ID です。" };
  }
  const base = calcWetTempHeuristic(input, params);
  const month = getJstMonth(input.targetDateTime);
  const season = kiwiSeasonFactor(diseaseId, month);
  const p =
    base.percent != null ? Math.min(100, Math.round(base.percent * season)) : null;
  const doc = orchardDiseaseModelDocPath(diseaseId);
  return {
    percent: p,
    rationale: `${params.diseaseLabel}: 適温×濡れ（キウイ P2・JST ${month}月 季節 ×${season.toFixed(2)}）— ${p ?? "—"}%。設計: ${doc}。参照: ${params.reference}`,
  };
}