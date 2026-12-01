# 果樹病害リスク UI（共通）

5作物（りんご・なし・もも・ぶどう・キウイ）の感染リスク画面は **共通シェル + 作物プラグイン** で構成します。

## ファイル

| 役割 | パス |
|------|------|
| 共通描画・文言 | `public/portal/orchard-risk-chrome.js` |
| 共通スタイル（ページ枠・セクション・ピル・モーダル・感染表） | `public/portal/orchard-risk-ui.css`（`.orchard-risk-infection-table`） |
| タイトル絵文字・アクセント帯 | `public/portal/portal.css`（`.orchard-risk-page--*`） |
| 作物固有ウィジェット | `apple-risk.css` / `peach-risk.css` / `grape-risk.css` / `kiwi-risk.css` |
| 作物ロジック | `*-risk-model.js` + `*-risk-app.js` |

## ページ設定

各 `index.html` で `window.ORCHARD_RISK_PAGE`（または pome の `ORCHARD_POME_RISK_PAGE`）に `cropId` と `title` を定義します。

## キウイ

- ページ: `/portal/kiwi-risk/`
- API: `crop=kiwi`
- 作物 CSS: `public/portal/kiwi-risk/kiwi-risk.css`

## セクション順（推奨）

1. ヘッダー（設定・メタ・生育ステージ）
2. 感染リスク予報（今後5日）
3. 発病の目安 / 発病予測
4. 気象
5. 作物固有（一覧表・生育ガイド・Tips など）