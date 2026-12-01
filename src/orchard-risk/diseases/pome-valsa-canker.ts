import { calculateValsaCankerRisk } from "../../disease/models/valsa-canker";
import { DiseaseWeatherInput } from "../../disease/types";
import { InfectionCalcResult } from "../infection-calculators";

function calcPomeValsaCanker(
  input: DiseaseWeatherInput,
  label: string
): InfectionCalcResult {
  const percent = calculateValsaCankerRisk(input);
  if (percent == null) {
    return {
      percent: null,
      rationale: `${label}: 時別気象が不足しているため算出できませんでした。`,
    };
  }
  return {
    percent,
    rationale: `${label}（Valsa ceratosperma）: 降雨に伴う胞子飛散と5–22℃・高湿下の傷口感染の目安 — ${percent}%（0–100）。設計: docs/orchard-disease-models/pome-valsa_canker.md`,
  };
}

export function calcAppleValsaCanker(
  input: DiseaseWeatherInput
): InfectionCalcResult {
  return calcPomeValsaCanker(input, "りんご腐らん病");
}

export function calcNashiValsaCanker(
  input: DiseaseWeatherInput
): InfectionCalcResult {
  return calcPomeValsaCanker(input, "なし腐らん病");
}