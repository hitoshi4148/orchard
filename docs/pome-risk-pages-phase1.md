# りんご・日本なし病害リスク — フェーズ1（画面分離）

## URL

| 作物 | URL | `cropId` |
|------|-----|----------|
| りんご | `/portal/risk/` | `apple` |
| 日本なし | `/portal/risk/nashi/` | `nashi` |

旧リンク `?crop=nashi` は `/portal/risk/` から `/portal/risk/nashi/` へリダイレクト。

## ファイル構成

```
public/portal/risk/
  index.html              … りんご（ORCHARD_POME_RISK_PAGE.cropId=apple）
  nashi/index.html        … 日本なし
  pome-risk-page-bootstrap.js
  apple-risk-model.js     … 共有モデル・API
  apple-risk-app.js       … 共有 UI（PAGE 設定で作物固定）
  apple-risk.css
  disease-sample-photos.js
  images/…
```

桃・ぶどうは従来どおり `grape-risk/`・`peach-risk/`。

## ページ設定

各 `index.html` の `<script>window.ORCHARD_POME_RISK_PAGE = { … }</script>` で定義:

- `cropId`, `title`, `subtitle`, `footerVersion`
- `sibling` — 相互リンク
- `settingsVariety` — 予約（将来の設定整理用）

## 後続フェーズ

- **フェーズ2（実装済）:** `docs/pome-risk-settings-phase2.md`
- **フェーズ4（未実装）:** 未設定促し UI