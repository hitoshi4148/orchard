# 果樹病害リスク UI（共通）

4作物（りんご・なし・もも・ぶどう）の感染リスク画面は **共通シェル + 作物プラグイン** で構成します。

## ファイル

| 役割 | パス |
|------|------|
| 共通描画・文言 | `public/portal/orchard-risk-chrome.js` |
| 共通スタイル（ページ枠・セクション・ピル・モーダル・感染表） | `public/portal/orchard-risk-ui.css`（`.orchard-risk-infection-table`） |
| タイトル絵文字・アクセント帯 | `public/portal/portal.css`（`.orchard-risk-page--*`） |
| 作物固有ウィジェット | `apple-risk.css` / `peach-risk.css` / `grape-risk.css` |
| 作物ロジック | `*-risk-model.js` + `*-risk-app.js` |

## ページ設定

各 `index.html` で `window.ORCHARD_RISK_PAGE`（または pome の `ORCHARD_POME_RISK_PAGE`）に `cropId` と `title` を定義します。

## キウイを追加するとき

1. `orchard-risk-chrome.js` の `CROP_EMOJI` / `CROP_NAV` に `kiwi` を追加
2. `portal.css` の `.orchard-risk-page--kiwi` アクセント（ひな型あり）
3. `kiwi-risk/` に model + app + crop CSS（共通シェルを読み込み、ヘッダーは `OrchardRiskChrome`）
4. 4作物フッターナビにリンクを足す（他3画面の footer と chrome の `CROP_NAV`）

## セクション順（推奨）

1. ヘッダー（設定・メタ・生育ステージ）
2. 感染リスク予報（今後5日）
3. 発病の目安 / 発病予測
4. 気象
5. 作物固有（一覧表・生育ガイド・Tips など）