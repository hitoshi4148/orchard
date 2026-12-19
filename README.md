# orchard（果樹園しごとポータル）

果樹園経営に役立つ気象・病害・農薬・AI・作業記録を一か所にまとめた Web ポータル（Cloudflare Pages + Functions）。

画面上のブランド名は **果実園しごと**、キャッチコピーは「果樹園経営を、もっとシンプルに。」です。

**現在のバージョン: v0.9.2**（卸値ナビ。2026-12-18）

## 本番 URL

| URL | 内容 |
|-----|------|
| https://orchard-aa7.pages.dev/portal/ | **卸値ナビ**（果物卸売・小売価格） |
| https://orchard-aa7.pages.dev/portal/lab/ | **果樹園しごと**（天気・病害リンク・農薬検索・ノート・AI） |
| https://orchard-aa7.pages.dev/portal/risk/ | りんご・なし病害リスク予報（MET Norway + NASA POWER） |
| https://orchard-aa7.pages.dev/portal/grape-risk/ | ぶどう病害リスク予報（UI・サンプル） |
| https://orchard-aa7.pages.dev/portal/peach-risk/ | 桃病害リスク予報（UI・サンプル） |
| https://orchard-aa7.pages.dev/portal/spray/ | ピンポイント天気で果実園しごと |
| https://orchard-aa7.pages.dev/portal/rac/ | 楽RAC農薬ローテ |
| https://orchard-aa7.pages.dev/portal/diagnosis/ | 病害画像診断AI（ブラウザ内推論） |

> `orchard-aa7` の `-aa7` は Cloudflare が付与した一意サフィックスで削除できません。

**GitHub:** https://github.com/hitoshi4148/orchard

> **芝しごと（tool-portal）との混同防止:** 本リポは果樹園専用です。パス衝突・デプロイ・ルーター境界は [docs/orchard-vs-turf-portal.md](docs/orchard-vs-turf-portal.md) を参照。

## URL 構成

| パス | 内容 |
|------|------|
| `/portal/` | 卸値ナビ TOP（卸売相場・市場の果実速報・小売価格） |
| `/portal/lab/` | 果樹園しごと（実験・`noindex`） |
| `/portal/spray/` | ピンポイント天気で果実園しごと |
| `/portal/rac/` | 楽RAC農薬ローテ（`GET /portal/api/pesticides/*` ・ D1・tool-portal 由来の FAMIC 取込） |
| `/portal/risk/` | りんご・なし病害リスク予報 |
| `/portal/grape-risk/` | ぶどう病害リスク予報（画面のみ） |
| `/portal/peach-risk/` | 桃病害リスク予報（画面のみ） |
| `/portal/diagnosis/` | 病害画像診断AI（ONNX Runtime Web・端末内推論） |
| `/portal/api/orchard-risk` | 果樹病害リスク予報 API（MET + NASA・`crop=apple\|nashi\|grape\|peach`） |
| `/portal/api/risk-map` | 病害リスク一括取得 API（地図用） |
| `/portal/api/dashboard` | Lab 用まとめ取得 API（天気等） |
| `/portal/api/weather` | 天気予報 API（MET Norway・単体） |
| `/portal/api/disease-risk` | 芝生向け病害リスク API（単体） |
| `/portal/api/growth-potential` | Growth Potential API（単体） |
| `/portal/api/gdd` | 積算温度（GDD）API（NASA POWER） |
| `/portal/api/chat` | AI質問箱 API（Gemini・果実栽培） |
| `/portal/api/google-config` | 果実園しごとノート用 Google OAuth クライアント ID 取得 |
| `/portal/api/geocode` | 逆ジオコーディング API |
| `/portal/api/fruit-market` | 果物卸売相場（農水省日別 CSV・1日1回キャッシュ） |
| `/portal/api/fruit-board` | 市場の果実速報（豊洲・札幌・横浜中央・京都中央。大田は応答に含めない） |
| `/portal/api/fruit-retail-trend` | 小売価格動向（果樹・JSON） |
| `/portal/spray/api/forecast` | 散布予報 API |

## 卸値ナビ（`/portal/`）

本番 TOP は **果物の卸売相場・市場速報・小売価格** です。画面下の「実験中」から `/portal/lab/`（果樹園しごと）へ進めます。表示バージョンはフッターの **v0.9.2** です。

3ブロックとも、取得中は文字だけでなく回転リングを出します。卸売相場はページを開いた時点で取得を始めます。

認証はありません。ブラウザで https://orchard-aa7.pages.dev/portal/ を開きます。

画面は上から3ブロックです。上の果物ボタン（りんご・なし・ぶどう・キウイ・みかん・かき・もも・いちご・メロン）は、卸売相場と果実速報で共通です。小売は別の品目ボタンです。

| ブロック | 見方 |
|----------|------|
| 青果物卸売市場調査 | 市場を選び、果物ボタンを押す。単位は **円/kg**。市場比較と産地別一覧が出ます。対象日は最新の公表日で、おおむね15時頃に更新されます |
| 市場の果実速報 | 各市場ホームページの相場・入荷。価格は荷姿単位で、上の円/kgとは別の数字です。使い方は次節 |
| 果樹の小売価格 | スーパー等の全国平均（税込・特売除く）。卸売とは調査が違います。出典は農水省の果樹ページで、「6.調査結果」の PDF をそのときのファイル名のまま読む。前の `kajyu-*.pdf` は使い続けない |

出典は各ブロックの下に出ます。中央卸売市場の取引価格であり、直売の売値そのものではありません。

小売価格の出典リンクは [食品価格動向調査（果樹）](https://www.maff.go.jp/j/zyukyu/anpo/kouri/kouri/kajyu.html) です。更新のたびにこのページを開き、「6.調査結果」に今出ている PDF のリンクをそのまま読みます。ファイル名が `kajyu-42.pdf` から次の番号に変わっても、前の URL は使いません。ページを開いたときと、毎日 10:00・18:00、火曜と水曜の 19:00（日本時間）に取り直します。PDF を読めなかったときは、直前に保存できた価格を残します。

### 市場の果実速報

| 市場 | 状態 | 中身 |
|------|------|------|
| 大田 | 表示したまま選択不可（グレー） | 東京青果の相場表・入荷表は許諾が取れるまで公開しません |
| 豊洲 | 選択可（初期選択） | 当日の相場。価格は税込の1本。入荷数量の独立した表はありません |
| 札幌 | 選択可 | 前日の実績。高値・中値・安値は荷姿あたり。市況の列は取引方法と等級・階級です |
| 横浜中央 | 選択可 | 相対売の実績。見出しの入荷は予定（相対）です |
| 京都中央 | 選択可 | 日次の相場表が市のサイトにないため、月報の果実入荷を **月次** と表示します。中値は月間平均単価（円/kg）、数量は kg です |

表の列は、品種・産地・荷姿・市況・高値・中値（京都は平均単価）・安値・入荷です。ブロック下のリンクから、各市場が公開している原表へ移動できます。豊洲の「相場の原表」は日付付きPDFではなく、市況情報ページ（`https://www.city-seika.com/today/`）です。当日のPDFは翌日には外れるため、ページ側へリンクします。

API は `GET /portal/api/fruit-board` です。ページを開くと、前回の確認から30分以上たっているとき、または保存の有効期限が切れているときに、各市場の公開日を見にいきます。豊洲のPDF日付、札幌の実績日、横浜の原表、京都の月報が保存内容と違えば、その場で取り直して表示します。保存の日付が公開日と食い違っているときも取り直します。確認は、ページを開いた Cloudflare の拠点ごとに行います。豊洲と横浜の PDF は、小売価格と同じ同梱の PDF 読み取りを使います。取れない市場だけ、直前の成功分を残します。大田（`id: ota`）は応答に入れません。

朝10時（日本時間）の `workers/fruit-retail-cron` も同じ確認をします。`public/portal/data/fruit-board.json` は、ライブ取得に失敗したときの控えです。控えを更新するときは次のとおりです。

```powershell
npm run sync:fruit-board
npm run pages:deploy
```

`sync:fruit-board` は豊洲・札幌・横浜中央・京都中央だけを取得します。大田の PDF は読みません。

## 果樹園しごと（`/portal/lab/`）

気象・病害・農薬・作業記録をまとめた実験ページです（`portal-flags-lab.js` で機能ON/OFF）。**気象**は `/portal/api/dashboard`・`/portal/api/weather`（MET Norway）、**りんご・なし病害**は `/portal/api/orchard-risk`（MET 予報 + NASA POWER 履歴）に接続します。

### レイアウト（v0.1.0）

```
[果樹園しごと PNG ロゴ]  [⚙ 設定]
[ブランド説明 ℹ]  [AI質問箱]
[48h 天気予報]  → /portal/spray/
[病害リスク予報: りんご・なし / ぶどう / もも + ℹ]
[果樹農薬検索 → /portal/rac/]
[果樹園しごとノート]
[フッター: MET Norway / NASA POWER · v0.1.0]
```

| 機能 | 説明 |
|------|------|
| 設定 | 果樹園名・緯度経度・品種など（Cookie `portalSettings`） |
| 天気予報 | 48h ウィジェット（dashboard API） |
| 病害リスク予報 | 3果樹アプリへの導線 |
| 果樹農薬検索 | `crop` / `pesticide` / `target` で楽RACへ |
| ノート | Google スプレッドシート連携 |

### 設定（⚙）

| 項目 | 内容 |
|------|------|
| 果樹園名 | ヘッダー表示・作業ノートのスプレッドシート名 `{果樹園名}作業履歴` に使用 |
| 場所 | 緯度・経度（現在地取得ボタンあり） |
| 栽培タイプ | 未指定 / ハウス栽培 / 露地栽培 |
| 植物タイプ | 未指定 / 仁科類 / 核果類 / 漿果類 / 柑橘類 |
| 林檎品種 | ぐんま名月・陽光・おぜの紅 など |
| 梨品種 | 幸水・豊水・あきづき など |
| AI 回答モード | 未指定 / 慎重に回答（デフォルト） |

### 果物の卸売相場（参考）

果実園しごとシリーズの直上に、農林水産省 **青果物卸売市場調査（日別調査）** の公式 CSV から取得した卸売価格を表示します。

| 項目 | 内容 |
|------|------|
| 市場 | 札幌・仙台・東京・横浜・名古屋・京都・大阪・福岡 |
| 果物 | りんご・なし・ぶどう・キウイ・みかん・かき・もも・いちご・メロン |
| 表示 | 市場比較サマリー（品目計）＋ 産地別一覧（「開く」「折りたたむ」で品種展開） |
| 対象日 | 最新公表日のみ（v1） |
| 更新 | サーバー側キャッシュ **1日1回**（MAFF ZIP 取得 → 4市場 CSV パース） |
| API | `GET /portal/api/fruit-market?city=1301&fruit=apple` |

出典表示: 「青果物卸売市場調査（農林水産省）」。**卸売相場**であり小売実売ではありません。

### 摘果適時・収穫時期予測（DAFB / GDD）

満開日は Cookie に保存します（内部キー名は [agromap](https://github.com/hitoshi4148/agromap) 由来のレガシー名を継承）。

| Cookie 名 | 用途 |
|-----------|------|
| `agromap_primomax_date` | 早生・日本ナシの満開日（摘果適時 DAFB） |
| `agromap_greenfield_date` | 晩生・リンゴの満開日（摘果適時 DAFB） |
| `agromap_warm_seeding_date` | ふじの満開日（収穫適時積算温度） |
| `agromap_cool_seeding_date` | 幸水の満開日（収穫適時積算温度） |
| `agromap_apple_green_tip_date` | りんご緑期日（Green tip・黒星子囊孢子 GDD。TOP GDD とは別） |

**摘果適時（DAFB）**

| 対象 | 目安 |
|------|------|
| 早生・日本ナシ | 摘花開始 20D / 摘花終了 40D |
| 晩生・リンゴ | 摘花開始 20D / 摘花終了 60D |

**収穫適時積算温度（GDD、基準温度 5℃）**

| 品種 | 収穫目安 | 収穫終了 |
|------|----------|----------|
| ふじ | 3500 GDD | 4000 GDD |
| 幸水 | 2000 GDD | 2500 GDD |

API: `/portal/api/gdd`（NASA POWER daily）。dashboard とは独立して満開日ごとに呼び出します。

### 病害リスク「判定ロジック」

各病害名の右に **判定ロジック** ボタンがあります。クリックするとモーダルで計算方法を表示します。

| 表示名 | モデル |
|--------|--------|
| 黒星病 | Venturia inaequalis |
| 腐らん病 | Valsa ceratosperma 等 |
| かいよう病 | Phytophthora spp. |
| 輪紋病 | Botryosphaeria dothidea |
| 赤星病 | Gymnosporangium yamadae（中間宿主ビャクシン類の有無は未考慮） |

判定ロジックの文言は `public/portal/disease-risk-ui.js` の `DISEASE_LOGIC` に定義しています。サーバー側モデルは `src/disease/models/` にあります。

### 果樹園しごと・AI質問箱

[turf_advisor](https://github.com/hitoshi4148/turf_advisor) のチャット基盤を Cloudflare Pages Functions に移植し、果実栽培向けに利用しています。

- UI: 注意4カ条（ℹ ボタン）・入力欄・「AIに質問」ボタン。初回送信でチャット欄が縦に展開
- 設定: ポータル設定（緯度経度・品種等）＋ AI回答モードをプロンプトに反映
- 履歴: ページを開いている間のみ（リロードで消える）
- 回答表示: 長文でも**回答の先頭**が見える位置へスクロール
- API: `POST /portal/api/chat` → Gemini（`GEMINI_API_KEY` 必須）

#### 環境変数

| 変数 | 必須 | 説明 |
|------|------|------|
| `GEMINI_API_KEY` | はい | [Google AI Studio](https://aistudio.google.com/) の API キー |
| `GEMINI_MODEL` | いいえ | デフォルト `gemini-2.5-flash` |
| `GOOGLE_OAUTH_CLIENT_ID` | 果実園しごとノート利用時 | Google Cloud OAuth 2.0 Web クライアント ID |

**ローカル**: `.dev.vars.example` を `.dev.vars` にコピーしてキーを設定（`wrangler pages dev` が自動読み込み）

**本番**: Cloudflare Pages ダッシュボード → **orchard** → Settings → Variables and Secrets → **Production**

### 果実園しごとノート（Google スプレッドシート）

成長能（Growth Potential）の上に **果実園しごとノート** パネルを表示します。メモ機能を使う場合のみ **Googleで連携** から OAuth 同意を求めます。

| 項目 | 内容 |
|------|------|
| 保存先 | 利用者 Google ドライブ（マイドライブ） |
| ファイル名 | `{果樹園名}作業履歴`（設定 Cookie の果樹園名から自動生成） |
| 列 | A: 日付 / B: 圃場名 / C: メモ |
| UI | 直近履歴を約5行分表示、スクロールで過去分を参照。下部フォームから追記・行クリックで編集・削除 |
| OAuth スコープ | `drive.file`（このアプリが作成したファイルのみ） |
| API | `GET /portal/api/google-config`（OAuth クライアント ID） |

**モニター限定（Testing モード）**

Google Cloud Console で OAuth 同意画面を **Testing** のまま運用し、利用者の Google アカウントを **テストユーザー** に登録してください（最大100件）。

**Google Cloud 設定手順（概要）**

1. **orchard-portal** など果樹園専用の Google Cloud プロジェクトを作成（芝しごと tool-portal と OAuth 同意画面を分離）
2. **Google Drive API** / **Google Sheets API** を有効化
3. OAuth 同意画面（External・Testing）→ **アプリ名: 果樹園しごとポータル** → テストユーザーを追加
4. スコープ: `https://www.googleapis.com/auth/drive.file`
5. OAuth 2.0 クライアント ID（Web）を作成  
   - 許可 JS オリジン: `https://orchard-aa7.pages.dev` / `http://127.0.0.1:8790`
6. クライアント ID を `GOOGLE_OAUTH_CLIENT_ID` に設定（`.dev.vars` / Cloudflare Pages）

### 果実園しごとシリーズ

関連アプリへのリンクを 2 列カードグリッドで表示します。カード名横の **ℹ** で説明文を表示します（PC: ホバー、スマホ: タップ）。

| アプリ | カテゴリ | 備考 |
|--------|----------|------|
| 楽RAC農薬ローテ | 管理 | 同一サイト `/portal/rac/` |
| 病害リスク予報 | 予報 | 同一サイト `/portal/risk/` |
| 病害画像診断AI | AI | 同一サイト `/portal/diagnosis/` |
| ピンポイント天気で果実園しごと | 予報 | 同一サイト `/portal/spray/` |
| その他（ターフプール・施肥設計ナビ 等） | 各種 | tool-portal からの fork 由来。外部 Render アプリへのリンク |

> シリーズカードの一部は fork 元 [tool-portal](https://github.com/hitoshi4148/tool-portal)（芝しごと）のリンクを引き継いでいます。順次、果樹園向けに差し替え予定です。

### ピンポイント天気への遷移と予報キャッシュ

ポータル TOP の `/portal/api/dashboard` 取得時に、同じ MET Norway データから **散布予報（sprayForecast）** もサーバー側で生成します。  
ブラウザは `sessionStorage`（キー: `portalSprayForecastCache`）に保存し、「もっと詳しく」やシリーズから `/portal/spray/` へ遷移した際、**同一緯度経度・1時間以内** であれば MET Norway への再取得を省略します。

| 条件 | spray ページの動作 |
|------|-------------------|
| ポータル TOP 表示直後に遷移 | キャッシュから即表示 |
| 緯度経度を変更 | 再取得 |
| 1時間超過 | 再取得 |
| spray を直接開く | 再取得（キャッシュなし） |

spray ページは `portalSettings` Cookie の緯度経度を優先して読み込みます。

### 関連バナー（フッター上）

| バナー | リンク先 |
|--------|----------|
| PR（農薬・資材メーカー向け） | https://www.turf-tools.jp/services-4 |
| 技術ブログ | https://www.turf-tools.jp/blog |
| YouTube | https://www.youtube.com/channel/UCSRU0zk4Fj1ETWqMRlJDPJQ |

## 変更履歴

### 2026-12-19

- **市場の果実速報**: ページを開いたときに公開日を確認し、保存が古ければ取り直す。保存の有効期限が切れたあとも、控えの古い日付のまま止めない。豊洲と横浜の PDF は同梱の読み取りで開く

> v1.0 以前の履歴は fork 元 [tool-portal](https://github.com/hitoshi4148/tool-portal)（芝しごとポータル）のものです。卸値ナビの表示バージョンは v0.9.2 です。

### 2026-12-18（病害リスク予報）

- **読み込み表示**: りんご・日本なし・ぶどう・もも・キウイで、気象の取得中は回転リングを出す
- **気象グラフ**: 「気象データの推移（6日間）」の日付を、ホバー表示と同じ大きさにする
- **発病の目安**: りんごと日本なしを、ぶどう・もも・キウイと同じ横並びのカードにする
- **折りたたみ**: 6日の数値表と、もも・キウイの生育ガイドは「開く」「折りたたむ」。ボタンは見出しの隣
- **くわしい説明**: 5作物とも箇条書き。文字は見出しの説明文と同じ 0.9rem
- **気象グラフ**: 推定葉面濡れは最初はオフ。チェックすると棒が下から出る。「葉面濡れは MET Norway 予報と履歴からの推定値です。」は太字。チェック欄にカーソルを置くと、1時間ごとに降水量 0.1 mm 以上または湿度 90% 以上を濡れていると数える説明を出す
- **発病の目安**: 5作物ともカードには日付と短い注意だけを残す。計算の内訳と根拠は「詳細」にカーソルを置く、押す、またはキーボードで開く。褐斑の参考候補日には、正式な一次感染日ではないことをカード上に残す

### 2026-12-18（小売価格）

- **調査結果の PDF**: 農水省の果樹ページを開き、「6.調査結果」に出ている PDF をそのときのファイル名のまま読む。番号が変わっても前の URL は使わない
- **継続更新**: ページ表示と定期処理で取り直す。PDF を読めなかったときは直前の保存分を残し、失敗理由を記録する

### v0.9.2（2026-12-18）

- **読み込み表示**: 卸値ナビの卸売相場・市場の果実速報・小売価格で、取得中は回転リングを出す
- **卸売相場**: ページを開いた時点で取得を始める（最大12秒待たない）。品種の展開は「開く」「折りたたむ」
- **小売価格グラフ**: カーソルを近づけた月の調査月と円/kgを表示する
- **FarmLabo**: 透過ロゴにし、卸値ナビ・果樹園しごと・各病害リスク予報のフッターから https://famlabo.sakura.ne.jp/wp/ を開く
- 卸値ナビのフッターを v0.9.2 に更新

### 2026-12-15

- **病害の気象グラフ**: 折れ線と点を少し太くし、降水量・推定葉面濡れの棒を太くした。グラフの横幅は約2割狭くした
- **読み込み表示**: 果樹園ニュース、天気、ピンポイント天気で、同じ回転リングを出す
- **無料枠**: 1日のリクエスト上限（1027）のときだけ「無料枠（1日のリクエスト数）を超えました」と出す
- **気象の取得**: 応答が止まったリクエストを待ち続けない。失敗が分かった時点で果樹園ニュースの取得へ進む
- **市場の果実速報**: ページ表示は保存済みだけを返す。公開日の確認と PDF の読み取りは朝10時の定期処理だけ

### 2026-12-14

- **病害の気象グラフ**: 気温・降水量・湿度・推定葉面濡れのチェックで、折れ線は左から、棒は下から描く。折れ線には各日の点を付け、カーソルを合わせた日の値を表示する。横軸は月/日
- **小売価格グラフ**: 果樹を切り替えると、折れ線を左から描く
- **市場の果実速報**: ページ表示時と朝10時に公開日を確認し、変わっていれば取り直す。失敗した市場は直前の成功分を残す

### v0.9.1（2026-12-11）

- **市場の果実速報**: 卸値ナビに、豊洲・札幌・横浜中央・京都中央の相場と入荷を追加。価格は出典の単位のまま（円/kg に換算しない）
- **大田**: ラジオは残し、グレーで選択不可。数値は許諾までスナップショットと API に入れない
- **京都**: 日次の相場表がないため、月報の果実入荷を月次として表示
- 卸値ナビのフッターを v0.9.1 に更新

### v0.1.2（2026-11）

- **りんご・なし病害リスク**: 気象更新表示のまま固まる不具合を修正（描画エラー保護・取得タイムアウト・再取得中の重複更新抑止）

### v0.1.1（2026-11）

- **簡易認証**: `/portal/lab/`（果樹園しごと）に user name ゲートを再追加（`apple`）。卸値ナビ（`/portal/`）は認証なしのまま

### v0.1.0（2026-11）

- **構成**: `/portal/` を卸値ナビ、`/portal/lab/` を果樹園しごと（実験）に分離
- **病害**: りんご・なし（気象API連携）、ぶどう・桃（UIサンプル）、Lab から導線
- **API**: `GET /portal/api/orchard-risk`（MET Norway + NASA POWER）
- **Lab UI**: 病害リスクリンクブロック・果樹農薬検索（`crop` 対応）・ノート。成長能/GP・シリーズ・旧病害パネルは非表示
- **小売価格**: MAFF 果樹 PDF 同期・Cron 更新

### v1.2.2（2026-10）

- **簡易認証**: user name ゲートを削除（`/portal/` を直接表示）

### v1.2.1（2026-08）

- **アクセス制限**: user name ゲートを追加（v1.2.2 で削除）

### v1.2.0（2026-08）

- **果実園しごとノート**: Google OAuth を orchard-portal 専用 GCP プロジェクトで運用（同意画面アプリ名: 果樹園しごとポータル）
- README に OAuth 設定手順を追記

### v1.1.7（2026-08）

- **果実園しごとノート**: Growth Potential の上に作業履歴パネルを追加（Google スプレッドシート・`drive.file` スコープ）
- **ローカル開発**: `npm run dev` のポートを **8790** に変更（tool-portal の 8788 と衝突回避）

### v1.1.6（2026-07）

- **病害リスク**: 輪紋病・赤星病モデルを追加し、5病害すべて 0–100% 表示に対応
- **摘果適時 / 収穫適時**: DAFB ゲージに「摘花開始」「摘花終了」ラベル。収穫 GDD ゲージに「収穫目安」「収穫終了」ラベル
- **AI質問箱**: 回答表示時に先頭が見える位置へスクロール

### v1.1.0 〜 v1.1.5（2026-07）

- 病害リスク予測 / 成長能 / 農薬検索の2列レイアウト
- ダッシュボード API の single-flight キャッシュ・クライアント側リトライ強化
- GA4 ページタイトルを「果実園しごとポータル」に固定

### fork 由来（tool-portal）

- Cloudflare Pages + Functions 基盤、48h 天気・病害リスク・GDD・Growth Potential 統合
- `/portal/spray/`・`/portal/rac/`・`/portal/risk/`・`/portal/diagnosis/` の各サブアプリ移植
- AI質問箱（Gemini）、2列シリーズカード、PNG ロゴ、関連バナー

## npm スクリプト

| コマンド | 内容 |
|----------|------|
| `npm run dev` | ローカル開発サーバー（`http://127.0.0.1:8790`） |
| `npm run sync:fruit-board` | 市場の果実速報を取得し `public/portal/data/fruit-board.json` を更新（大田は含まない） |
| `npm run sync:fruit-retail` | 小売価格動向のスナップショットを更新。「6.調査結果」の PDF をそのときのリンクから読む |
| `npm run deploy` / `npm run pages:deploy` | PDF 読み取り用ファイルを用意し、小売スナップショットを更新してから Pages へ手動デプロイ |

## ローカル開発

```powershell
npm install
npm run dev
```

ブラウザで以下を開いてください:

- http://127.0.0.1:8790/portal/
- http://127.0.0.1:8790/portal/lab/
- http://127.0.0.1:8790/portal/risk/
- http://127.0.0.1:8790/portal/grape-risk/
- http://127.0.0.1:8790/portal/peach-risk/
- http://127.0.0.1:8790/portal/spray/
- http://127.0.0.1:8790/portal/rac/

AI質問箱・果実園しごとノートをローカルで試す場合は `.dev.vars` に `GEMINI_API_KEY` / `GOOGLE_OAUTH_CLIENT_ID` が必要です。

> **注意**: Live Server 等の静的サーバーでは Pages Functions が動きません。必ず `npm run dev`（wrangler pages dev）を使い、`http://127.0.0.1:8790/portal/` から開いてください。

### wrangler レジストリエラー（Windows）

`ENOENT` が出る場合:

```powershell
New-Item -ItemType Directory -Force -Path "$env:APPDATA\xdg.config\.wrangler\registry\orchard"
```

## Cloudflare Pages へのデプロイ

GitHub リポジトリ: https://github.com/hitoshi4148/orchard  
本番 URL: https://orchard-aa7.pages.dev/portal/

### 現状

`orchard` プロジェクトは **Direct Upload（wrangler 手動デプロイ）** で作成されているため、**Git push だけでは本番は更新されません**（`wrangler pages project list` の Git Provider が `No`）。

手動デプロイ:

```powershell
npm run deploy
```

Secret の設定例:

```powershell
npm run secrets:pages
```

ローカル `.dev.vars` から `GEMINI_API_KEY` / `GEMINI_MODEL` / `GOOGLE_OAUTH_CLIENT_ID` を Production Secret に一括反映（値はログに出しません）。個別投入は `npx wrangler pages secret put …` でも可。

### push で自動デプロイする（推奨: ダッシュボードで Git 連携）

Wrangler CLI から Git 連携はできないため、Cloudflare ダッシュボードで接続します。

1. [Cloudflare Dashboard](https://dash.cloudflare.com/) → **Workers & Pages** → **orchard**
2. **Settings** → **Builds** → **Connect to Git**
3. GitHub を選び、リポジトリ **`hitoshi4148/orchard`** を接続
4. **Production branch**: `main`
5. ビルド設定:

   | 項目 | 値 |
   |------|-----|
   | Framework preset | None |
   | Build command | （空欄） |
   | Build output directory | `public` |
   | Root directory | `/` |

6. **Deploy command / Version command** は設定しない（空欄または `exit 0`）
7. 保存すると `main` の最新コミットから Production デプロイが走ります

**注意**

- **Build → Variables and secrets** はビルド用。`GEMINI_API_KEY` 等のランタイム Secret は **Settings → Variables and Secrets（Production）** に設定
- Git 連携後も緊急時は `npm run deploy` で手動デプロイ可能

### 関連: tool-portal（芝しごと）

fork 元の [tool-portal](https://github.com/hitoshi4148/tool-portal) は別 Pages プロジェクト（`tool-portal-9y2.pages.dev`）および `turf-tools.jp/portal/` で稼働しています。本リポジトリ `orchard` とは別管理です。

**境界の仕組み:** ルーターは [tool-portal](https://github.com/hitoshi4148/tool-portal) リポ。詳細は [docs/orchard-vs-turf-portal.md](docs/orchard-vs-turf-portal.md)。

## 外部 API の利用方針

ポータル TOP は **1 回の `/portal/api/dashboard` 呼び出し** で天気・病害リスク・GP をまとめて取得します。

### MET Norway（Locationforecast 2.0）

| 利用箇所 | 呼び出し回数 | 用途 |
|----------|--------------|------|
| `/portal/api/dashboard` | **1 回** | 48h 天気 + 72h 病害リスク + spray 用キャッシュ |
| `/portal/spray/` | 0〜1 回 | キャッシュがあれば省略 |

### NASA POWER

Pages Functions 上では `caches.default` に正規化済みの daily/hourly をキャッシュします（終了日が昨日より前なら TTL 7 日、それ以外は 3 時間。同一キーは in-flight 去重）。実装: `src/disease/nasa-power-cache.ts`

| 利用箇所 | 呼び出し回数 | 用途 |
|----------|--------------|------|
| Daily（統合） | **1 回** | GP 用の昨年月平均気温 + 病害用の過去日次 |
| Hourly | **1 回** | 病害リスク計算用の時間別気温・湿度 |
| Daily（GDD） | 満開日ごと | 摘果適時・収穫適時ゲージ（`/portal/api/gdd`） |

### その他

| サービス | 利用箇所 | 備考 |
|----------|----------|------|
| Nominatim (OSM) | `/portal/api/geocode` | 設定保存時・現在地取得時のみ |
| Google Gemini | `/portal/api/chat` | AI質問箱 |
| Google Drive / Sheets | 果実園しごとノート | ブラウザ内 OAuth（`drive.file`） |

### データフロー（ポータル TOP）

```
ブラウザ
  └─ GET /portal/api/dashboard?lat=&lon=&warmGrass=&coolGrass=
       ├─ MET Norway ............... 1 回 → 天気 + 病害 forecast + sprayForecast
       ├─ NASA POWER daily ......... 1 回 → GP + 病害 daily
       └─ NASA POWER hourly ........ 1 回 → 病害 hourly

  └─ GET /portal/api/gdd?... ....... 満開日ごと → DAFB / 収穫 GDD ゲージ

  └─ /portal/spray/ 遷移時 ........ sessionStorage キャッシュ → MET 再取得省略（条件付き）
```

## りんご・なし病害リスク予報の開発

UI: `/portal/risk/`（`public/portal/risk/`） · API: `GET /portal/api/orchard-risk` · コア: `src/orchard-risk/`

| 病害 | 6日間感染表 | 発病予測（onset） | 備考 |
|------|-------------|-------------------|------|
| りんご黒星 | **Mills × 子囊孢子（GDD + 降水放出 + 枯渇プール + 干期停止）+ 分生胞子** | Mills イベント由来 | `apple-scab-ascospore-season-pool.ts` 他 |
| りんご褐斑 | **予報二次（鈴木P2日次）** ※一次未推定時も P2、GDD 補正は一次後のみ | **P2 一次感染 + P3 GDD 159日℃**（開花始期必須） | `marssonina_onset=0` で onset のみ省略し高速化 |
| りんご他3病 | `diseases/apple-secondary.ts`（輪紋=季節モデル、他=季節補正） | 6日ピーク由来 | 品種係数・閾値: [`docs/heuristic-orchard-diseases.md`](docs/heuristic-orchard-diseases.md) |
| なし黒星 | **Duthie (2007) 動的**（Ishii 2003 発芽＋L(T)） | Duthie イベント由来 | `nashi-scab-duthie.ts` |
| なし赤星 | 春季降雨×濡れ（`apple-cedar-rust` 流用） | 6日ピーク由来 | `gymnosporangium_host=0` で 4% 抑制 |
| なし他3病 | `diseases/nashi-secondary.ts` | 6日ピーク由来 | 品種係数: `variety.ts` |
| ぶどう5病・もも5病 | `grape-models.ts` / `peach-models.ts` | 6日ピーク由来 | `/portal/grape-risk/`・`/portal/peach-risk/` UI から API 連携 |

### よく使うコマンド

```bash
npm run dev                    # Pages dev（ポート 8790）
npm run test:orchard-risk      # ユニット + NASA 統合（なし Duthie ゴールデン含む）
npm run test:orchard-risk-validation-report  # 検証レポートのみ（ライブ API 省略）
npm run orchard-risk:fetch -- --lat 36.39 --lon 139.06 --crop apple --bloom 2026-04-22
npm run orchard-risk:fetch -- --lat 36.39 --lon 139.06 --crop grape
npm run report:marssonina-phase2   # 弘前・標準地点の Phase2 比較レポート
npm run report:orchard-risk-validation   # ゴールデン + ライブ API 検証レポート（reports/…/output/）
```

CI（`.github/workflows/orchard-risk.yml`）: PR で `test:orchard-risk`、`main` push と週次で検証レポートを Artifact 保存。

なし黒星 Duthie 調査: [`docs/nashi-scab-duthie-research.md`](docs/nashi-scab-duthie-research.md)

`orchard-risk:fetch` は API と同じ `fetchOrchardRiskForecast` を Node から呼びます。`--out file.json` で UI 確認用のスナップショットを保存できます。

**主な利用地域は群馬県**（標準地点: 前橋 36.39/139.06）。検証ゴールデンは前橋・高崎・渋川・沼田＋弘前参照。

- **緑期日**（`green_tip` / Cookie `agromap_apple_green_tip_date`）: Green tip＝緑期確認日。黒星・子囊孢子 GDD の起点。リスク画面・API・Cookie（TOP には入力欄なし）
- **残病葉量**（`scab_inoculum=low|normal|high`）: 黒星・子囊孢子枯渇プール初期 60/100/130%。りんごリスク画面の localStorage
- 子囊孢子チューニングメモ: [`docs/apple-scab-ascospore-tuning.md`](docs/apple-scab-ascospore-tuning.md)
- **開花始期**（`bloom_start`）: 褐斑一次感染の起点。満開 Cookie または群馬目安（4/22）
- **中間宿主**（`gymnosporangium_host=0|1`）: なし赤星。なしのときリスク 4% に抑制

## プロジェクト構成

```
orchard/
├── public/
│   ├── index.html                # / → /portal/ リダイレクト
│   └── portal/
│       ├── index.html            # ポータル TOP
│       ├── portal.js / portal.css
│       ├── work-memo-ui.js       # 果実園しごとノート（Google Sheets / drive.file）
│       ├── fruit-market-ui.js    # 果物卸売相場（農水省 CSV）
│       ├── fruit-board-ui.js     # 市場の果実速報
│       ├── data/fruit-board.json # 果実速報スナップショット（大田なし）
│       ├── disease-risk-ui.js    # 病害リスク表示・判定ロジック（TOP/risk 共有）
│       ├── portal-title-logo.png
│       ├── spray/                # ピンポイント天気
│       ├── rac/                  # 楽RAC農薬ローテ
│       ├── risk/                 # 病害リスク予報（Leaflet 地図）
│       └── diagnosis/            # 病害画像診断AI（ONNX）
├── functions/portal/
│   ├── api/                      # Pages Functions（API）
│   │   ├── dashboard.ts
│   │   ├── weather.ts
│   │   ├── disease-risk.ts
│   │   ├── risk-map.ts
│   │   ├── growth-potential.ts
│   │   ├── gdd.ts
│   │   ├── chat.ts
│   │   ├── google-config.ts
│   │   ├── fruit-market.ts
│   │   ├── fruit-board.ts        # 市場の果実速報（ota は除外）
│   │   └── geocode.ts
│   └── spray/api/forecast.ts
├── src/
│   ├── portal/fetch-dashboard.ts
│   ├── advisor/                  # AI質問箱（Gemini）
│   ├── weather/
│   ├── orchard-risk/             # りんご・なし予報 API（褐斑 P2/P3 含む）
│   ├── disease/models/           # 果樹病害リスクモデル（5種）
│   ├── growth-potential/
│   ├── gdd/
│   ├── geocode/
│   ├── maff-market/              # 農水省卸売 CSV 取得・パース
│   └── spray/
├── wrangler.toml
├── .dev.vars.example
└── package.json
```

## 元アプリ・関連リポジトリ

| リポジトリ | 関係 |
|------------|------|
| [tool-portal](https://github.com/hitoshi4148/tool-portal) | fork 元（芝しごとポータル） |
| [spray-forecast](https://github.com/hitoshi4148/spray-forecast) | `/portal/spray/` の元 |
| [racrac](https://github.com/hitoshi4148/racrac) | `/portal/rac/` の元 |
| [ai_forecast](https://github.com/hitoshi4148/ai_forecast) | `/portal/risk/` の元（果樹向けモデルに差し替え済み） |
| [turf_advisor](https://github.com/hitoshi4148/turf_advisor) | AI質問箱を Cloudflare Functions に移植 |
| [agromap](https://github.com/hitoshi4148/agromap) | 満開日 Cookie 名のレガシー互換 |

ロジックは Python 版から TypeScript に移植済みです。

## ライセンス

MIT
