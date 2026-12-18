# 果樹病害リスク UI（共通）

5作物（りんご・なし・もも・ぶどう・キウイ）の感染リスク画面は **共通シェル + 作物プラグイン** で構成します。

## ファイル

| 役割 | パス |
|------|------|
| 共通描画・文言 | `public/portal/orchard-risk-chrome.js` |
| 感染表・詳細パネル・気象グラフ・くわしい説明 | `public/portal/orchard-risk-sections.js` |
| もも・ぶどう・キウイのページ組み立て | `public/portal/orchard-risk-perennial-ui.js` |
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

## セクション順（5作物共通）

1. ヘッダー（設定・メタ・生育ステージなど作物固有チップ）
2. **感染リスク予報（今後6日）** — 表の下に `#orchard-risk-disease-detail`（参考画像・気象根拠を常時表示。表の病害名で選択切替）
3. **発病の目安**（旧「発病予測」表記は使わない）— カードは日付と短い注意。計算の内訳は「詳細」（ホバー・タップ・キーボード）
4. **気象データの推移（6日間）** — 共通グラフ。りんご・なしは `<details>`「数値で見る（6日表）」で数値表
5. **くわしい説明** — 先頭に **注目ポイント**（`tips`）、続けて折りたたみ（判定根拠・生育ガイドなど）

統合により廃止した独立ブロック: 病害別リスク一覧、ヒートマップ下の「選択中」フォーカス、単独の「今日の管理ポイント」セクション。

## スクリプト読み込み

- 全作物: `orchard-risk-sections.js` を各 `*-risk-app.js` より前に読み込む
- もも・ぶどう・キウイ: さらに `orchard-risk-perennial-ui.js`