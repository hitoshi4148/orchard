# りんご・なし 腐らん病（腐爛病）（`apple:valsa_canker` / `nashi:valsa_canker`）

- **病原**: *Valsa ceratosperma*（旧 *Cytospora carulos* 系を含む枝幹腐らん病群）
- **実装**: `src/disease/models/valsa-canker.ts` → `src/orchard-risk/diseases/pome-valsa-canker.ts`
- **要点**: 降雨時の胞子飛散（11月〜翌6月盛期）、剪定痕など傷口からの低温期感染（5–22℃）、高湿（降水または RH≥85%）
- **UI**: 6日感染表＋発病は感染ピークからの簡易目安（`seasonal` 扱い）。枝幹症状の発現は気象と数週〜数月のタイムラグあり。