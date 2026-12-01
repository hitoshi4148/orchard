import { DiseaseWeatherInput } from "../../disease/types";
import { InfectionCalcResult } from "../infection-calculators";
import {
  CropDiseaseContext,
  DEFAULT_CROP_DISEASE_CONTEXT,
} from "./crop-disease-context";
import { calcKiwiSeasonalHeuristic } from "./kiwi-season";

type KiwiCalc = (
  input: DiseaseWeatherInput,
  ctx: CropDiseaseContext
) => InfectionCalcResult;

function seasonal(diseaseId: string): KiwiCalc {
  return (input) => calcKiwiSeasonalHeuristic(diseaseId, input);
}

const KIWI_CALCULATORS: Record<string, KiwiCalc> = {
  "kiwi:bacterial_canker": seasonal("kiwi:bacterial_canker"),
  "kiwi:gray_mold": seasonal("kiwi:gray_mold"),
  "kiwi:sclerotinia": seasonal("kiwi:sclerotinia"),
  "kiwi:leaf_blight": seasonal("kiwi:leaf_blight"),
  "kiwi:phytophthora": seasonal("kiwi:phytophthora"),
};

export function calcKiwiDisease(
  diseaseId: string,
  input: DiseaseWeatherInput,
  _ctx: CropDiseaseContext = DEFAULT_CROP_DISEASE_CONTEXT
): InfectionCalcResult {
  const calc = KIWI_CALCULATORS[diseaseId];
  if (!calc) {
    return { percent: null, rationale: "未定義のキウイ病害 ID です。" };
  }
  return calc(input, _ctx);
}

export function listKiwiDiseaseModelIds(): string[] {
  return Object.keys(KIWI_CALCULATORS).sort();
}