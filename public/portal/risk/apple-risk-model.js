/**
 * りんご / 日本なし病害リスク予報 — 共有データモデル（cropId で切替）
 * 気象は共通、病害パラメータは cropId:diseaseKey で独立管理
 */
const OrchardRiskModel = (() => {
  const ORCHARD_PAGES_ORIGIN = "https://orchard-aa7.pages.dev";

  function jstTodayYmd() {
    return new Intl.DateTimeFormat("en-CA", {
      timeZone: "Asia/Tokyo",
    }).format(new Date());
  }

  function addDaysToYmd(dateStr, days) {
    const [year, month, day] = dateStr.split("-").map(Number);
    const date = new Date(Date.UTC(year, month - 1, day));
    date.setUTCDate(date.getUTCDate() + days);
    const pad = (value) => String(value).padStart(2, "0");
    return `${date.getUTCFullYear()}-${pad(date.getUTCMonth() + 1)}-${pad(date.getUTCDate())}`;
  }

  /** 感染・天気の列見出し（JST・月/日） */
  function formatForecastDayLabel(dateYmd, dayOffset) {
    if (dateYmd) {
      const parts = dateYmd.split("-");
      const month = parseInt(parts[1], 10);
      const day = parseInt(parts[2], 10);
      if (Number.isFinite(month) && Number.isFinite(day)) {
        return `${month}/${day}`;
      }
    }
    return dayOffset === 0 ? "本日" : `${dayOffset}日先`;
  }

  function enrichWeather5dForDisplay(rows) {
    if (!Array.isArray(rows) || !rows.length) {
      return rows;
    }
    const today = jstTodayYmd();
    return rows.map((day, i) => {
      const offset = day.dayOffset ?? i;
      const date = day.date || addDaysToYmd(today, offset);
      return {
        ...day,
        dayOffset: offset,
        date,
        label: formatForecastDayLabel(date, offset),
      };
    });
  }

  function resolveOrchardRiskApiUrl(pathAndQuery) {
    const url =
      pathAndQuery.startsWith("/") ? pathAndQuery : `/portal/api/${pathAndQuery}`;
    if (typeof location === "undefined") {
      return url;
    }
    if (location.hostname.endsWith("turf-tools.jp")) {
      return `${ORCHARD_PAGES_ORIGIN}${url}`;
    }
    return url;
  }

  const STORAGE_LOCATION = "orchardRiskLocation";
  const STORAGE_CROP = "orchardRiskCrop";
  const STORAGE_VARIETY_PREFIX = "orchardRiskVariety:";
  const STORAGE_STAGE_PREFIX = "orchardRiskStage:";
  const STORAGE_BLOOM_START_APPLE = "orchardRiskBloomStart:apple";
  /** 1 = 開花始期をユーザーが空にした（群馬目安・Cookie 自動補完を止める） */
  const STORAGE_BLOOM_START_NO_AUTO = "orchardRiskBloomStart:apple:noAuto";
  const STORAGE_GREEN_TIP_APPLE = "orchardRiskGreenTip:apple";
  /** 1 = 緑期日をユーザーが空にした（群馬目安・Cookie 自動補完を止める） */
  const STORAGE_GREEN_TIP_NO_AUTO = "orchardRiskGreenTip:apple:noAuto";
  const STORAGE_GYMNOS_HOST_NASHI = "orchardRiskGymnosporangiumHost:nashi";
  const STORAGE_SCAB_INOCULUM_APPLE = "orchardRiskScabInoculum:apple";
  const STORAGE_POME_SETTINGS = "orchardRiskPomeSettings";
  const LEGACY_STAGE_KEY = "appleRiskGrowthStage";
  const LEGACY_LOCATION_KEY = "appleRiskLocation";

  const POME_APPLE_VARIETIES = [
    "ふじ",
    "ぐんま名月",
    "あかぎ",
    "陽光",
    "おぜの紅",
    "紅鶴",
    "スリムレッド",
    "つがる",
    "王林",
  ];
  const POME_CULTIVATION = [
    { id: "open", label: "露地栽培" },
    { id: "house", label: "ハウス栽培" },
  ];

  const POME_CULTIVATION_DEFAULT_ID = "open";

  function normalizePomeCultivationId(id) {
    if (POME_CULTIVATION.some((c) => c.id === id)) return id;
    return POME_CULTIVATION_DEFAULT_ID;
  }

  function pomeCultivationLabel(id) {
    const found = POME_CULTIVATION.find((c) => c.id === normalizePomeCultivationId(id));
    return found?.label ?? POME_CULTIVATION[0].label;
  }

  const POME_NASHI_VARIETIES = [
    "幸水",
    "豊水",
    "あきづき",
    "新高",
    "群馬N2号",
    "二十世紀",
    "未指定",
  ];

  const RISK = {
    low: { label: "低", className: "risk-low" },
    caution: { label: "中", className: "risk-medium" },
    high: { label: "高", className: "risk-high" },
  };

  const GROWTH_STAGES = [
    { id: "bud", label: "発芽・展葉期" },
    { id: "bloom", label: "開花期" },
    { id: "petalfall", label: "落花期" },
    { id: "youngfruit", label: "幼果期" },
    { id: "fruitgrowth", label: "果実肥大期" },
    { id: "harvest", label: "収穫期" },
  ];

  const CROPS = {
    apple: {
      id: "apple",
      label: "りんご",
      varieties: POME_APPLE_VARIETIES,
      defaultVariety: "ふじ",
    },
    nashi: {
      id: "nashi",
      label: "日本なし",
      varieties: POME_NASHI_VARIETIES,
      defaultVariety: "幸水",
    },
  };

  /** @type {Record<string, object>} */
  const DISEASES = {
    "apple:scab": {
      id: "apple:scab",
      cropId: "apple",
      name: "黒星病",
      pathogen: "Venturia inaequalis",
      mainSeason: "展葉期〜幼果期",
      infectionTempC: "15〜20℃前後",
      wetHours: "連続葉面濡れ（Mills 改訂）",
      summary:
        "りんごの葉・果に黒褐色の斑点が出る病害。新梢展開期の濡れと適温が重なると感染が進みます。",
      watchPoint: "春の雨のあとは、新しい葉と小さな果を優先して見てください。",
      infectionFactors: [
        "降雨・霧雨による連続葉面濡れ",
        "15〜20℃前後の気温",
        "発芽〜幼果期の組織",
      ],
      onsetModel: {
        type: "mills",
        implemented: true,
        note: "Mills × 子囊孢子（GDD・降水放出・枯渇プール）+ 分生胞子。残病葉量は下の設定で初期プールを変更",
      },
    },
    "apple:marssonina": {
      id: "apple:marssonina",
      cropId: "apple",
      name: "褐斑病",
      pathogen: "Marssonina coronaria",
      mainSeason: "梅雨〜晩夏",
      infectionTempC: "25〜28℃前後",
      wetHours: "長時間の高湿・濡れ",
      summary: "りんご葉の褐色斑・早期落葉の原因となる病害。",
      watchPoint: "梅雨〜夏の雨あと、葉の茶色い斑点と落葉に注意してください。",
      infectionFactors: ["高湿", "展葉〜肥大期", "雨の多い日が続く時期"],
      onsetModel: {
        type: "gdd",
        baseTempC: 4.6,
        thresholdGddDayC: 159,
        implemented: true,
        note: "P2/P3 一次感染・GDD159 接続済（6日表は予報二次）",
      },
    },
    "apple:alternaria": {
      id: "apple:alternaria",
      cropId: "apple",
      name: "斑点落葉病",
      pathogen: "Alternaria alternata など",
      mainSeason: "夏〜秋",
      infectionTempC: "25〜30℃前後",
      wetHours: "傷口経由＋高湿",
      summary: "りんごの葉・果の斑点と落葉。株勢低下時に注意。",
      watchPoint: "長雨のあとの高温日は、葉と果の褐色の斑点を重点的に見てください。",
      infectionFactors: ["長雨後の高温", "傷ついた葉・果", "風害後"],
      onsetModel: {
        type: "seasonal",
        implemented: true,
        note: "夏期高温×濡れ（季節モデル）。発病は6日感染ピークからの簡易目安",
      },
    },
    "apple:anthracnose": {
      id: "apple:anthracnose",
      cropId: "apple",
      name: "炭疽病",
      pathogen: "Colletotrichum gloeosporioides など",
      mainSeason: "肥大期〜収穫期",
      infectionTempC: "22〜28℃",
      wetHours: "果実表面の湿潤",
      summary: "りんご果実の円形病斑。多雨期に発生しやすい。",
      watchPoint: "果実が大きくなる時期の雨のあとは、果面の円い褐斑を見てください。",
      infectionFactors: ["果実への雨水", "肥大〜収穫期", "軽微な果皮傷"],
      onsetModel: {
        type: "seasonal",
        implemented: true,
        note: "果実期暖湿（季節モデル）。発病は6日感染ピークからの簡易目安",
      },
    },
    "apple:blotch": {
      id: "apple:blotch",
      cropId: "apple",
      name: "輪紋病",
      pathogen: "Phlyctaena vagabunda など",
      mainSeason: "収穫期前後",
      infectionTempC: "20〜25℃",
      wetHours: "冠内の滞湿",
      summary: "りんご果実の同心円状斑点。",
      watchPoint: "収穫前の蒸し暑い日は、果面の輪状の斑と冠の通風を確認してください。",
      infectionFactors: ["収穫前の湿気", "冠内通風不良", "果皮の微細傷"],
      onsetModel: {
        type: "seasonal",
        implemented: true,
        note: "降雨飛散×季節（Botryosphaeria 系）。発病は6日感染ピークからの簡易目安",
      },
    },
    "apple:valsa_canker": {
      id: "apple:valsa_canker",
      cropId: "apple",
      name: "腐らん病（腐爛病）",
      pathogen: "Valsa ceratosperma",
      mainSeason: "晩秋〜早春（剪定期）",
      infectionTempC: "5〜22℃",
      wetHours: "降雨・高湿（傷口周辺）",
      summary:
        "枝幹や主幹の腐敗・かんじょく。剪定痕などから侵入し、春季に症状が目立つことがあります。",
      watchPoint:
        "剪定直後の雨の日は、切り口の保護と排水・通風を確認してください。11月〜6月は胞子飛散盛期です。",
      infectionFactors: [
        "剪定・暴風による傷口",
        "降雨に伴う胞子飛散",
        "低温〜涼冷時の湿潤",
      ],
      onsetModel: {
        type: "seasonal",
        implemented: true,
        note: "Valsa 気象モデル（胞子飛散×季節）。発病は感染ピークからの簡易目安",
      },
    },
    "nashi:scab": {
      id: "nashi:scab",
      cropId: "nashi",
      name: "黒星病",
      pathogen: "Venturia nashicola（ほか種差あり）",
      mainSeason: "展葉期〜幼果期",
      infectionTempC: "15〜22℃前後",
      wetHours: "Duthie 動的（発芽ロジスティック＋Ishii L(T)）",
      summary:
        "日本なしの葉・果に黒褐色星状斑。りんご黒星病とは病原・条件が異なります。",
      watchPoint: "展葉〜幼果期の雨のあとは、葉と小果の星形の斑を見てください。",
      infectionFactors: [
        "展葉期の長時間濡れ",
        "適温帯での降雨",
        "新葉・幼果",
      ],
      onsetModel: {
        type: "duthie",
        implemented: true,
        note: "Duthie (2007) 動的接続済（Ishii 2003 発芽式・感染 L(T)）",
      },
    },
    "nashi:red_spot": {
      id: "nashi:red_spot",
      cropId: "nashi",
      name: "赤星病",
      pathogen: "世代交代型（擬盤菌類）",
      mainSeason: "春〜初夏",
      infectionTempC: "15〜22℃",
      wetHours: "落葉上の子嚢盤発生と湿潤",
      summary: "日本なしの赤褐色星状斑。落葉管理と春の湿りが鍵。",
      watchPoint: "春先の雨のあとは、葉の赤褐色い星状の斑と前秋の落葉残りに注意してください。",
      infectionFactors: ["落葉残存", "春の多雨", "展葉期"],
      onsetModel: {
        type: "gymnosporangium",
        implemented: true,
        note: "春季降雨×濡れ継続。中間宿主（ビャクシン）の有無は下の設定で反映",
      },
    },
    "nashi:blotch": {
      id: "nashi:blotch",
      cropId: "nashi",
      name: "輪紋病",
      pathogen: "Phlyctaena piricola など",
      mainSeason: "収穫期前後",
      infectionTempC: "20〜26℃",
      wetHours: "果面の湿潤",
      summary: "日本なし果実の輪状病斑。りんご輪紋病とは別病原。",
      watchPoint: "熟り頃の雨のあとは、果面の輪状の病斑を確認してください。",
      infectionFactors: ["熟期の降雨", "果実の微小傷", "滞湿"],
      onsetModel: {
        type: "seasonal",
        implemented: true,
        note: "熟期の降雨×湿潤（季節モデル）",
      },
    },
    "nashi:black_spot": {
      id: "nashi:black_spot",
      cropId: "nashi",
      name: "黒斑病",
      pathogen: "Alternaria kikuchiana",
      mainSeason: "夏〜秋",
      infectionTempC: "25〜30℃",
      wetHours: "高湿＋葉・果への湿り",
      summary: "日本なしの黒色斑点と落葉。高温多雨期に注意。",
      watchPoint: "夏の蒸し暑い日続きは、葉の黒い斑点と早い落葉に注意してください。",
      infectionFactors: ["梅雨〜夏の高温多湿", "弱った葉", "通風不良"],
      onsetModel: {
        type: "seasonal",
        implemented: true,
        note: "夏期高温多湿（季節モデル）",
      },
    },
    "nashi:anthracnose": {
      id: "nashi:anthracnose",
      cropId: "nashi",
      name: "炭疽病",
      pathogen: "Colletotrichum 属",
      mainSeason: "肥大期〜熟期",
      infectionTempC: "22〜28℃",
      wetHours: "果面濡れ",
      summary: "日本なし果実の黒褐色病斑。収穫品質に影響。",
      watchPoint: "果実が盛んに大きくなる時期の雨のあとは、果面の黒褐色の斑を見てください。",
      infectionFactors: ["果実期の降雨", "冠内湿度", "軽傷"],
      onsetModel: {
        type: "seasonal",
        implemented: true,
        note: "果実期暖湿（季節モデル）",
      },
    },
    "nashi:valsa_canker": {
      id: "nashi:valsa_canker",
      cropId: "nashi",
      name: "腐らん病（腐爛病）",
      pathogen: "Valsa ceratosperma",
      mainSeason: "晩秋〜早春（剪定・更新期）",
      infectionTempC: "5〜22℃",
      wetHours: "降雨・高湿（傷口周辺）",
      summary:
        "枝幹の腐敗・かんじょく。剪定痕から侵入し、樹勢低下の原因になります。",
      watchPoint:
        "剪定後の雨の日は切り口処理を。なしも11月〜6月は胞子飛散が盛期です。",
      infectionFactors: ["剪定痕・折損", "降雨時の胞子飛散", "低温期の湿り"],
      onsetModel: {
        type: "seasonal",
        implemented: true,
        note: "Valsa 気象モデル。発病は感染ピークからの簡易目安",
      },
    },
  };

  const DISEASE_IDS_BY_CROP = {
    apple: [
      "apple:scab",
      "apple:marssonina",
      "apple:alternaria",
      "apple:anthracnose",
      "apple:blotch",
      "apple:valsa_canker",
    ],
    nashi: [
      "nashi:scab",
      "nashi:red_spot",
      "nashi:blotch",
      "nashi:black_spot",
      "nashi:anthracnose",
      "nashi:valsa_canker",
    ],
  };

  const MOCK_INFECTION = {
    apple: {
      "apple:scab": ["low", "low", "caution", "caution", "high", "high"],
      "apple:marssonina": ["low", "caution", "caution", "high", "high", "caution"],
      "apple:alternaria": ["low", "low", "low", "caution", "caution", "low"],
      "apple:anthracnose": ["low", "low", "low", "low", "caution", "caution"],
      "apple:blotch": ["low", "low", "low", "low", "low", "caution"],
      "apple:valsa_canker": ["caution", "caution", "low", "low", "low", "low"],
    },
    nashi: {
      "nashi:scab": ["caution", "caution", "high", "high", "caution", "low"],
      "nashi:red_spot": ["low", "low", "caution", "caution", "high", "caution"],
      "nashi:blotch": ["low", "low", "low", "low", "caution", "caution"],
      "nashi:black_spot": ["low", "caution", "caution", "high", "high", "high"],
      "nashi:anthracnose": ["low", "low", "low", "caution", "caution", "low"],
      "nashi:valsa_canker": ["caution", "low", "caution", "low", "low", "low"],
    },
  };

  const MOCK_RATIONALE = {
    "apple:scab":
      "今後3日間は気温が感染適温に近く、降雨による葉面濡れ時間の増加が予想されるため、りんご黒星病の感染危険度が高まっています。（デモ表示）",
    "apple:marssonina":
      "4日先から湿度上昇が続く見込みで、褐斑病の注意域が広がります。（デモ表示）",
    "apple:alternaria": "当面は乾燥寄りで、斑点落葉病のリスクは低めです。（デモ表示）",
    "apple:anthracnose": "5日先に果実期の湿潤が増す予想です。（デモ表示）",
    "apple:blotch": "収穫期前の滞湿に注意。（デモ表示）",
    "apple:valsa_canker":
      "剪定期前後の降雨と涼冷湿は、枝幹腐らん病の傷口感染に注意。（デモ表示）",
    "nashi:scab":
      "展葉期の濡れが続くと、日本なし黒星病（V. nashicola）の感染危険が上がります。りんご黒星病とは別判定です。（デモ表示）",
    "nashi:red_spot": "落葉由来の初侵染と春の湿りが重なる時期に注意。（デモ表示）",
    "nashi:blotch": "熟期の降雨が増えると輪紋病リスクが上がります。（デモ表示）",
    "nashi:black_spot": "高温多湿が続く日は黒斑病に注意。（デモ表示）",
    "nashi:anthracnose": "果実肥大期の降雨が鍵。（デモ表示）",
    "nashi:valsa_canker":
      "剪定・更新の傷口と冬雨が重なると腐らん病の感染目安が上がります。（デモ表示）",
  };

  const MOCK_ONSET = {
    apple: [
      {
        diseaseId: "apple:scab",
        estimatedInfectionDate: "2026-05-18",
        gddSinceInfectionDayC: 142,
        predictedOnsetWindow: "2026-05-28 〜 06-02",
        confidence: "中",
        note: "デモ表示 — 感染日は将来の気象連携で更新",
      },
      {
        diseaseId: "apple:marssonina",
        estimatedInfectionDate: "2026-06-22",
        gddSinceInfectionDayC: 88,
        predictedOnsetWindow: "2026-07-08 〜 07-15",
        confidence: "低",
        note: "表示例 — 気象連動時は P2/GDD に更新されます",
      },
      {
        diseaseId: "apple:alternaria",
        estimatedInfectionDate: "—",
        gddSinceInfectionDayC: null,
        predictedOnsetWindow: "20日以内の発病予測なし",
        confidence: "低",
        note: "デモ表示",
      },
      {
        diseaseId: "apple:anthracnose",
        estimatedInfectionDate: "2026-09-02",
        gddSinceInfectionDayC: null,
        predictedOnsetWindow: "2026-09-18 〜 09-25",
        confidence: "中",
        note: "デモ表示",
      },
      {
        diseaseId: "apple:blotch",
        estimatedInfectionDate: "2026-10-05",
        gddSinceInfectionDayC: null,
        predictedOnsetWindow: "2026-10-20 前後",
        confidence: "低",
        note: "デモ表示",
      },
      {
        diseaseId: "apple:valsa_canker",
        estimatedInfectionDate: "2025-12-08",
        gddSinceInfectionDayC: null,
        predictedOnsetWindow: "2026-03 〜 04（症状目安）",
        confidence: "中",
        note: "デモ表示 — 枝幹症状は感染からタイムラグあり",
      },
    ],
    nashi: [
      {
        diseaseId: "nashi:scab",
        estimatedInfectionDate: "2026-04-12",
        gddSinceInfectionDayC: null,
        predictedOnsetWindow: "2026-04-22 〜 04-28",
        confidence: "低",
        note: "表示例 — 気象連動時は Duthie モデルに更新されます",
      },
      {
        diseaseId: "nashi:red_spot",
        estimatedInfectionDate: "2026-05-05",
        gddSinceInfectionDayC: 96,
        predictedOnsetWindow: "2026-05-18 〜 05-24",
        confidence: "中",
        note: "デモ表示",
      },
      {
        diseaseId: "nashi:blotch",
        estimatedInfectionDate: "—",
        gddSinceInfectionDayC: null,
        predictedOnsetWindow: "該当なし",
        confidence: "低",
        note: "デモ表示",
      },
      {
        diseaseId: "nashi:black_spot",
        estimatedInfectionDate: "2026-08-01",
        gddSinceInfectionDayC: 120,
        predictedOnsetWindow: "2026-08-12 〜 08-20",
        confidence: "中",
        note: "デモ表示",
      },
      {
        diseaseId: "nashi:anthracnose",
        estimatedInfectionDate: "2026-09-10",
        gddSinceInfectionDayC: null,
        predictedOnsetWindow: "2026-09-22 前後",
        confidence: "低",
        note: "デモ表示",
      },
      {
        diseaseId: "nashi:valsa_canker",
        estimatedInfectionDate: "2025-11-20",
        gddSinceInfectionDayC: null,
        predictedOnsetWindow: "2026-02 〜 03（症状目安）",
        confidence: "中",
        note: "デモ表示",
      },
    ],
  };

  const MOCK_WEATHER_5D = [
    {
      dayOffset: 0,
      avgTemp: 18.2,
      maxTemp: 22.0,
      minTemp: 14.1,
      precipMm: 0.5,
      humidityPct: 68,
      leafWetHours: 2.5,
      leafWetIsEstimated: true,
    },
    {
      dayOffset: 1,
      avgTemp: 17.5,
      maxTemp: 20.5,
      minTemp: 13.8,
      precipMm: 8.2,
      humidityPct: 88,
      leafWetHours: 9.0,
      leafWetIsEstimated: true,
    },
    {
      dayOffset: 2,
      avgTemp: 16.8,
      maxTemp: 19.0,
      minTemp: 13.2,
      precipMm: 12.0,
      humidityPct: 92,
      leafWetHours: 11.5,
      leafWetIsEstimated: true,
    },
    {
      dayOffset: 3,
      avgTemp: 19.4,
      maxTemp: 23.5,
      minTemp: 14.5,
      precipMm: 3.0,
      humidityPct: 78,
      leafWetHours: 5.5,
      leafWetIsEstimated: true,
    },
    {
      dayOffset: 4,
      avgTemp: 21.0,
      maxTemp: 26.0,
      minTemp: 15.8,
      precipMm: 0.0,
      humidityPct: 62,
      leafWetHours: 1.0,
      leafWetIsEstimated: true,
    },
    {
      dayOffset: 5,
      avgTemp: 22.5,
      maxTemp: 27.5,
      minTemp: 16.5,
      precipMm: 0.2,
      humidityPct: 58,
      leafWetHours: 0.5,
      leafWetIsEstimated: true,
    },
  ];

  const DEFAULT_LOCATION = {
    prefecture: "群馬県",
    municipality: "前橋市",
    label: "群馬県 前橋市",
    lat: "36.39",
    lon: "139.06",
    source: "demo",
  };

  /** @type {{ id: string, label: string, lat: number, lon: number }[]} */
  const GUNMA_LOCATION_PRESETS = [
    { id: "maebashi", label: "前橋（標準）", lat: 36.39, lon: 139.06 },
    { id: "takasaki", label: "高崎", lat: 36.322, lon: 139.003 },
    { id: "shibukawa", label: "渋川・赤城南麓", lat: 36.489, lon: 139.007 },
    { id: "numata", label: "沼田", lat: 36.646, lon: 139.043 },
  ];

  const GUNMA_BBOX = {
    latMin: 36.0,
    latMax: 37.15,
    lonMin: 138.65,
    lonMax: 139.75,
  };

  function isGunmaOrchardLatLon(lat, lon) {
    const la = Number(lat);
    const lo = Number(lon);
    if (Number.isNaN(la) || Number.isNaN(lo)) return false;
    return (
      la >= GUNMA_BBOX.latMin &&
      la <= GUNMA_BBOX.latMax &&
      lo >= GUNMA_BBOX.lonMin &&
      lo <= GUNMA_BBOX.lonMax
    );
  }

  function gunmaTypicalBloomStartIso(year) {
    const y = Number(year);
    if (!Number.isFinite(y) || y < 2000) return "";
    return `${y}-04-22`;
  }

  function gunmaTypicalGreenTipIso(year) {
    const y = Number(year);
    if (!Number.isFinite(y) || y < 2000) return "";
    return `${y}-03-25`;
  }

  function isBloomAutoSuggestDisabled() {
    return localStorage.getItem(STORAGE_BLOOM_START_NO_AUTO) === "1";
  }

  function suggestBloomStartIfEmpty(lat, lon) {
    if (loadBloomStartApple()) return;
    if (isBloomAutoSuggestDisabled()) return;
    if (!isGunmaOrchardLatLon(lat, lon)) return;
    const y = new Date().getFullYear();
    saveBloomStartApple(gunmaTypicalBloomStartIso(y), { fromAuto: true });
  }

  function isGreenTipAutoSuggestDisabled() {
    return localStorage.getItem(STORAGE_GREEN_TIP_NO_AUTO) === "1";
  }

  function syncGreenTipFromPortalIfEmpty() {
    if (loadGreenTipApple()) return;
    if (isGreenTipAutoSuggestDisabled()) return;
    if (
      typeof OrchardPhenologyCookie === "undefined" ||
      !OrchardPhenologyCookie.readAppleGreenTip
    ) {
      return;
    }
    const fromCookie = OrchardPhenologyCookie.readAppleGreenTip();
    if (fromCookie) {
      saveGreenTipApple(fromCookie);
    }
  }

  function suggestGreenTipIfEmpty(lat, lon) {
    if (loadGreenTipApple()) return;
    if (isGreenTipAutoSuggestDisabled()) return;
    if (!isGunmaOrchardLatLon(lat, lon)) return;
    const y = new Date().getFullYear();
    saveGreenTipApple(gunmaTypicalGreenTipIso(y), { fromAuto: true });
  }

  function loadGreenTipApple() {
    const raw = localStorage.getItem(STORAGE_GREEN_TIP_APPLE);
    if (!raw) return "";
    const trimmed = String(raw).trim();
    return /^\d{4}-\d{2}-\d{2}$/.test(trimmed) ? trimmed : "";
  }

  function loadGymnosporangiumHostNashi() {
    const raw = localStorage.getItem(STORAGE_GYMNOS_HOST_NASHI);
    if (raw === "1") return true;
    if (raw === "0") return false;
    return null;
  }

  function loadScabInoculumApple() {
    const raw = localStorage.getItem(STORAGE_SCAB_INOCULUM_APPLE);
    if (raw === "low" || raw === "high") return raw;
    return "normal";
  }

  function saveScabInoculumApple(level) {
    if (level === "low" || level === "high" || level === "normal") {
      localStorage.setItem(STORAGE_SCAB_INOCULUM_APPLE, level);
      return;
    }
    localStorage.removeItem(STORAGE_SCAB_INOCULUM_APPLE);
  }

  function saveGymnosporangiumHostNashi(value) {
    if (value === true || value === "1") {
      localStorage.setItem(STORAGE_GYMNOS_HOST_NASHI, "1");
      return;
    }
    if (value === false || value === "0") {
      localStorage.setItem(STORAGE_GYMNOS_HOST_NASHI, "0");
      return;
    }
    localStorage.removeItem(STORAGE_GYMNOS_HOST_NASHI);
  }

  function saveGreenTipApple(dateStr, options = {}) {
    const trimmed = String(dateStr ?? "").trim();
    if (!trimmed) {
      localStorage.removeItem(STORAGE_GREEN_TIP_APPLE);
      localStorage.setItem(STORAGE_GREEN_TIP_NO_AUTO, "1");
      if (typeof OrchardPhenologyCookie !== "undefined" && OrchardPhenologyCookie.clearAppleGreenTip) {
        OrchardPhenologyCookie.clearAppleGreenTip();
      }
      return;
    }
    if (/^\d{4}-\d{2}-\d{2}$/.test(trimmed)) {
      localStorage.setItem(STORAGE_GREEN_TIP_APPLE, trimmed);
      if (!options.fromAuto) {
        localStorage.removeItem(STORAGE_GREEN_TIP_NO_AUTO);
      }
      if (typeof OrchardPhenologyCookie !== "undefined" && OrchardPhenologyCookie.writeAppleGreenTip) {
        OrchardPhenologyCookie.writeAppleGreenTip(trimmed);
      }
    }
  }

  function clearGreenTipApple() {
    saveGreenTipApple("");
  }

  function migrateLegacyStorage() {
    if (!localStorage.getItem(STORAGE_LOCATION) && localStorage.getItem(LEGACY_LOCATION_KEY)) {
      localStorage.setItem(STORAGE_LOCATION, localStorage.getItem(LEGACY_LOCATION_KEY));
    }
    if (!localStorage.getItem(`${STORAGE_STAGE_PREFIX}apple`) && localStorage.getItem(LEGACY_STAGE_KEY)) {
      localStorage.setItem(
        `${STORAGE_STAGE_PREFIX}apple`,
        localStorage.getItem(LEGACY_STAGE_KEY)
      );
    }
  }

  migrateLegacyStorage();

  function loadCropId() {
    const id = localStorage.getItem(STORAGE_CROP);
    return id === "nashi" ? "nashi" : "apple";
  }

  function saveCropId(cropId) {
    if (CROPS[cropId]) {
      localStorage.setItem(STORAGE_CROP, cropId);
    }
  }

  function loadVariety(cropId = loadCropId()) {
    const key = `${STORAGE_VARIETY_PREFIX}${cropId}`;
    const saved = localStorage.getItem(key);
    if (saved === "未指定") {
      localStorage.removeItem(key);
      return CROPS[cropId].defaultVariety;
    }
    if (saved && CROPS[cropId].varieties.includes(saved)) return saved;
    return CROPS[cropId].defaultVariety;
  }

  function saveVariety(cropId, variety) {
    if (CROPS[cropId]?.varieties.includes(variety)) {
      localStorage.setItem(`${STORAGE_VARIETY_PREFIX}${cropId}`, variety);
    }
  }

  function loadGrowthStageId(cropId = loadCropId()) {
    const saved = localStorage.getItem(`${STORAGE_STAGE_PREFIX}${cropId}`);
    if (saved && GROWTH_STAGES.some((s) => s.id === saved)) return saved;
    return cropId === "nashi" ? "youngfruit" : "fruitgrowth";
  }

  function saveGrowthStageId(cropId, stageId) {
    if (GROWTH_STAGES.some((s) => s.id === stageId)) {
      localStorage.setItem(`${STORAGE_STAGE_PREFIX}${cropId}`, stageId);
    }
  }

  function getDocumentCookie(name) {
    const match = document.cookie
      .split(";")
      .map((c) => c.trim())
      .find((c) => c.startsWith(`${name}=`));
    if (!match) return "";
    try {
      return decodeURIComponent(match.split("=").slice(1).join("=")).trim();
    } catch {
      return "";
    }
  }

  /** 果樹園しごとの満開日 Cookie → 開花始期（未入力時のみ） */
  function syncBloomStartFromPortalIfEmpty() {
    if (loadBloomStartApple()) return;
    if (isBloomAutoSuggestDisabled()) return;
    const variety = loadVariety("apple");
    const isFuji = /ふじ/.test(variety);
    const key = isFuji ? "agromap_warm_seeding_date" : "agromap_greenfield_date";
    const fromPortal = getDocumentCookie(key);
    if (/^\d{4}-\d{2}-\d{2}$/.test(fromPortal)) {
      saveBloomStartApple(fromPortal);
    }
  }

  function loadBloomStartApple() {
    const raw = localStorage.getItem(STORAGE_BLOOM_START_APPLE);
    if (!raw) return "";
    const trimmed = String(raw).trim();
    return /^\d{4}-\d{2}-\d{2}$/.test(trimmed) ? trimmed : "";
  }

  function saveBloomStartApple(dateStr, options = {}) {
    const trimmed = String(dateStr ?? "").trim();
    if (!trimmed) {
      localStorage.removeItem(STORAGE_BLOOM_START_APPLE);
      localStorage.setItem(STORAGE_BLOOM_START_NO_AUTO, "1");
      return;
    }
    if (/^\d{4}-\d{2}-\d{2}$/.test(trimmed)) {
      localStorage.setItem(STORAGE_BLOOM_START_APPLE, trimmed);
      if (!options.fromAuto) {
        localStorage.removeItem(STORAGE_BLOOM_START_NO_AUTO);
      }
    }
  }

  function clearBloomStartApple() {
    saveBloomStartApple("");
  }

  function marssoninaOnsetRowForClient(cropId) {
    if (cropId !== "apple") return null;
    const bloom = loadBloomStartApple();
    if (!bloom) {
      return {
        diseaseId: "apple:marssonina",
        estimatedInfectionDate: "—",
        gddSinceInfectionDayC: null,
        predictedOnsetWindow: "—",
        confidence: "低",
        note:
          "開花始期未設定 — 感染危険6日表は P2 日次（鈴木濡れ）で表示しています。一次感染の推定と発病予測（GDD）には開花始期の入力が必要です。",
        marssoninaStatus: "bloom_date_unset",
        bloomStart: null,
        isDemo: true,
      };
    }
    return {
      diseaseId: "apple:marssonina",
      estimatedInfectionDate: "—",
      gddSinceInfectionDayC: null,
      predictedOnsetWindow: "—",
      confidence: "低",
      note:
        "気象 API 未接続のデモ表示です。ネットワーク接続時はサーバーが一次感染・GDD（褐斑）を計算します。",
      marssoninaStatus: "onset_pending_model",
      bloomStart: bloom,
      isDemo: true,
    };
  }

  function applyMarssoninaOnsetClientRows(onset, cropId) {
    if (cropId !== "apple") return onset;
    const bloom = loadBloomStartApple();
    if (bloom) return onset;
    const replacement = marssoninaOnsetRowForClient(cropId);
    if (!replacement) return onset;
    return onset.map((row) => {
      if (row.diseaseId !== "apple:marssonina") return row;
      const disease = DISEASES[row.diseaseId];
      return {
        ...replacement,
        diseaseName: disease?.name || "褐斑病",
        disease,
      };
    });
  }

  function scabOnsetWhenGreenTipUnset() {
    return {
      diseaseId: "apple:scab",
      estimatedInfectionDate: "—",
      gddSinceInfectionDayC: null,
      predictedOnsetWindow: "—",
      confidence: "低",
      scabStatus: "green_tip_unset",
      note:
        "緑期日未設定 — 上の感染危険6日表は Mills 改訂で表示しています。子囊孢子 GDD と発病予測の起点には緑期日の入力が必要です。",
      isDemo: true,
    };
  }

  function applyAppleScabOnsetWhenGreenTipUnset(onset, cropId) {
    if (cropId !== "apple") return onset;
    if (loadGreenTipApple()) return onset;
    const replacement = scabOnsetWhenGreenTipUnset();
    return onset.map((row) => {
      if (row.diseaseId !== "apple:scab") return row;
      const disease = DISEASES[row.diseaseId];
      return {
        ...replacement,
        diseaseName: disease?.name || "黒星病",
        disease,
      };
    });
  }

  function applyApplePhenologyOnsetOverrides(onset, cropId) {
    let next = applyMarssoninaOnsetClientRows(onset, cropId);
    next = applyAppleScabOnsetWhenGreenTipUnset(next, cropId);
    return next;
  }

  function loadPomeSettings() {
    const defaults = {
      cultivationId: POME_CULTIVATION_DEFAULT_ID,
      appleVariety: "ふじ",
      nashiVariety: "幸水",
    };
    try {
      const raw = localStorage.getItem(STORAGE_POME_SETTINGS);
      if (!raw) return defaults;
      const parsed = { ...defaults, ...JSON.parse(raw) };
      parsed.cultivationId = normalizePomeCultivationId(parsed.cultivationId);
      if (parsed.appleVariety === "未指定" || !POME_APPLE_VARIETIES.includes(parsed.appleVariety)) {
        parsed.appleVariety = defaults.appleVariety;
      }
      return parsed;
    } catch {
      return defaults;
    }
  }

  function savePomeSettings(partial) {
    const next = { ...loadPomeSettings(), ...partial };
    localStorage.setItem(STORAGE_POME_SETTINGS, JSON.stringify(next));
    if (partial.appleVariety && CROPS.apple.varieties.includes(partial.appleVariety)) {
      localStorage.setItem(`${STORAGE_VARIETY_PREFIX}apple`, partial.appleVariety);
    }
    if (partial.nashiVariety && CROPS.nashi.varieties.includes(partial.nashiVariety)) {
      localStorage.setItem(`${STORAGE_VARIETY_PREFIX}nashi`, partial.nashiVariety);
    }
  }

  function loadCultivationId() {
    return loadPomeSettings().cultivationId;
  }

  function loadLocation() {
    if (typeof OrchardLocationCookie !== "undefined") {
      const loc = OrchardLocationCookie.load();
      if (OrchardLocationCookie.hasCoordinates(loc)) {
        return {
          prefecture: "",
          municipality: "",
          label: OrchardLocationCookie.formatLabel(loc),
          lat: loc.lat,
          lon: loc.lon,
          source: "orchardLocation",
        };
      }
    }
    try {
      const raw = localStorage.getItem(STORAGE_LOCATION);
      if (!raw) return { ...DEFAULT_LOCATION };
      const parsed = JSON.parse(raw);
      return {
        prefecture: parsed.prefecture || "",
        municipality: parsed.municipality || "",
        label:
          parsed.label ||
          `${parsed.prefecture || ""} ${parsed.municipality || ""}`.trim(),
        lat: parsed.lat || DEFAULT_LOCATION.lat,
        lon: parsed.lon || DEFAULT_LOCATION.lon,
        source: parsed.source || "user",
      };
    } catch {
      return { ...DEFAULT_LOCATION };
    }
  }

  function saveSharedLocation(lat, lon, locationName = "") {
    if (typeof OrchardLocationCookie === "undefined") {
      return false;
    }
    OrchardLocationCookie.save({
      lat: String(lat).trim(),
      lon: String(lon).trim(),
      locationName: String(locationName || "").trim(),
    });
    return true;
  }

  function tryLoadPortalLocation() {
    if (typeof OrchardLocationCookie === "undefined") {
      return null;
    }
    const loc = OrchardLocationCookie.load();
    if (!OrchardLocationCookie.hasCoordinates(loc)) {
      return null;
    }
    return {
      prefecture: "",
      municipality: "",
      label: OrchardLocationCookie.formatLabel(loc),
      lat: loc.lat,
      lon: loc.lon,
      source: "orchardLocation",
    };
  }

  function getDiseasesForCrop(cropId) {
    return DISEASE_IDS_BY_CROP[cropId].map((id) => DISEASES[id]);
  }

  function dayLabelsFromLevels(levels, weather5d) {
    const wx = enrichWeather5dForDisplay(weather5d || []);
    return levels.map((level, i) => {
      const date = wx[i]?.date;
      return {
        offset: i,
        date,
        label: formatForecastDayLabel(date, i),
        level,
        ...RISK[level],
      };
    });
  }

  function applyServerForecast(baseDashboard, forecast) {
    if (!forecast || forecast.cropId !== baseDashboard.cropId) {
      return baseDashboard;
    }

    const diseases = getDiseasesForCrop(baseDashboard.cropId);
    const weather5d = enrichWeather5dForDisplay(
      forecast.weather5d || baseDashboard.weather5d
    );
    const infectionByDisease = diseases.map((d) => {
      const levels =
        forecast.infectionByDiseaseId?.[d.id] || MOCK_INFECTION[baseDashboard.cropId][d.id];
      const isDemo = (forecast.demoDiseaseIds || []).includes(d.id);
      const modelStatus = forecast.modelStatusByDisease?.[d.id] || "demo";
      let rationale = forecast.rationales?.[d.id] || MOCK_RATIONALE[d.id];
      if (
        isDemo &&
        modelStatus !== "mills" &&
        modelStatus !== "duthie" &&
        modelStatus !== "gdd" &&
        modelStatus !== "gymnosporangium" &&
        modelStatus !== "seasonal"
      ) {
        rationale += " 【警戒の目安（簡易）— 確定的な予測ではありません】";
      }
      return {
        ...d,
        days: dayLabelsFromLevels(levels, weather5d),
        rationale,
        modelStatus,
        liveData:
          !isDemo ||
          modelStatus === "mills" ||
          modelStatus === "duthie" ||
          modelStatus === "gdd" ||
          modelStatus === "gymnosporangium" ||
          modelStatus === "seasonal",
      };
    });

    let onset = (forecast.onset || MOCK_ONSET[baseDashboard.cropId]).map((row) => {
      const disease = DISEASES[row.diseaseId];
      const serverDemo = row.isDemo === true;
      return {
        ...row,
        diseaseName: disease?.name || row.diseaseId,
        disease,
        isDemo: serverDemo,
        liveData:
          !serverDemo ||
          row.modelStatus === "mills" ||
          row.modelStatus === "gdd" ||
          row.modelStatus === "gymnosporangium" ||
          row.modelStatus === "seasonal" ||
          row.isDemo === false,
      };
  });
  onset = applyApplePhenologyOnsetOverrides(onset, baseDashboard.cropId);

    return {
      ...baseDashboard,
      variety: forecast.variety || baseDashboard.variety,
      varietyFactor: forecast.varietyFactor,
      bloomStartApple:
        baseDashboard.cropId === "apple"
          ? (forecast.bloomStart ?? (loadBloomStartApple() || null))
          : null,
      greenTipApple:
        baseDashboard.cropId === "apple"
          ? (forecast.greenTipDate ?? (loadGreenTipApple() || null))
          : null,
      scabInoculumApple:
        baseDashboard.cropId === "apple"
          ? (forecast.scabInoculumLevel ?? loadScabInoculumApple())
          : null,
      ascosporePool:
        baseDashboard.cropId === "apple" ? forecast.ascosporePool ?? null : null,
      gymnosporangiumHostNearby:
        baseDashboard.cropId === "nashi"
          ? (forecast.gymnosporangiumHostNearby ??
            loadGymnosporangiumHostNashi())
          : null,
      dataSource: "live",
      dataSourceLabel: forecast.dataSourceLabel || baseDashboard.dataSourceLabel,
      updatedAt: forecast.updatedAt || baseDashboard.updatedAt,
      infectionByDisease,
      onset,
      weather5d,
      fetchError: null,
    };
  }

  function parseOrchardRiskJson(text) {
    const trimmed = text.trim();
    if (!trimmed.startsWith("{") && !trimmed.startsWith("[")) {
      return null;
    }
    try {
      return JSON.parse(trimmed);
    } catch {
      return null;
    }
  }

  function orchardRiskHttpErrorMessage(text, status) {
    const trimmed = text.trim();
    if (trimmed.includes("error code: 1027")) {
      return "無料枠（1日のリクエスト数）を超えました";
    }
    if (trimmed.includes("error code: 1102")) {
      return "サーバー処理時間の上限に達しました。数十秒待ってから再読み込みしてください。";
    }
    const head = trimmed.slice(0, 64).toLowerCase();
    if (head.startsWith("<!doctype") || head.startsWith("<html")) {
      if (typeof location !== "undefined" && /turf-tools\.jp$/i.test(location.hostname)) {
        return "この URL では病害リスク API が利用できません。https://orchard-aa7.pages.dev/portal/risk/ から開いてください。";
      }
      const onOrchardHost =
        typeof location !== "undefined" &&
        (location.hostname.endsWith("orchard-aa7.pages.dev") ||
          location.hostname === "localhost" ||
          location.hostname === "127.0.0.1");
      if (onOrchardHost) {
        return `気象 API が一時的に応答できませんでした（HTTP ${status}）。混雑や処理上限の可能性があります。30秒ほど待って再読み込みしてください。`;
      }
      return `気象 API が一時的に応答できませんでした（HTTP ${status}）。${ORCHARD_PAGES_ORIGIN}/portal/risk/ から開き直すか、数十秒後に再読み込みしてください。`;
    }
    if (trimmed) {
      return trimmed.length > 160 ? `${trimmed.slice(0, 160)}…` : trimmed;
    }
    return `気象 API エラー（HTTP ${status}）`;
  }

  async function fetchServerForecast(cropId = loadCropId(), options = {}) {
    if (cropId === "apple") {
      syncBloomStartFromPortalIfEmpty();
      syncGreenTipFromPortalIfEmpty();
    }
    const loc = loadLocation();
    if (cropId === "apple") {
      suggestBloomStartIfEmpty(loc.lat, loc.lon);
      suggestGreenTipIfEmpty(loc.lat, loc.lon);
    }
    const lat = parseFloat(String(loc.lat));
    const lon = parseFloat(String(loc.lon));
    if (Number.isNaN(lat) || Number.isNaN(lon)) {
      throw new Error("予報地点の緯度・経度が未設定です");
    }
    const params = new URLSearchParams({
      lat: String(lat),
      lon: String(lon),
      crop: cropId,
      variety: loadVariety(cropId),
      growth_stage: loadGrowthStageId(cropId),
    });
    if (cropId === "apple") {
      const bloom = loadBloomStartApple();
      if (bloom) {
        params.set("bloom_start", bloom);
      }
      const greenTip = loadGreenTipApple();
      if (greenTip) {
        params.set("green_tip", greenTip);
      }
      const inoculum = loadScabInoculumApple();
      if (inoculum && inoculum !== "normal") {
        params.set("scab_inoculum", inoculum);
      }
    }
    if (cropId === "nashi") {
      const host = loadGymnosporangiumHostNashi();
      if (host === true) {
        params.set("gymnosporangium_host", "1");
      } else if (host === false) {
        params.set("gymnosporangium_host", "0");
      }
    }
    if (options.marssoninaOnset !== true) {
      params.set("marssonina_onset", "0");
    }
    const url = resolveOrchardRiskApiUrl(
      `/portal/api/orchard-risk?${params.toString()}`
    );
    const retryable = new Set([502, 503, 504, 520, 524, 525]);
    let lastError = null;
    for (let attempt = 0; attempt <= 1; attempt += 1) {
      if (options.signal?.aborted) {
        throw new DOMException("Aborted", "AbortError");
      }
      const res = await fetch(url, { signal: options.signal });
      const text = await res.text();
      const json = parseOrchardRiskJson(text);
      if (json && typeof json === "object" && "success" in json) {
        if (json.success && json.forecast) {
          return json.forecast;
        }
        const apiError = new Error(
          json.error || "気象 API の取得に失敗しました"
        );
        if (retryable.has(res.status) && attempt < 1) {
          lastError = apiError;
          await new Promise((r) => setTimeout(r, 1200 * 2 ** attempt));
          if (options.signal?.aborted) {
            throw new DOMException("Aborted", "AbortError");
          }
          continue;
        }
        throw apiError;
      }
      if (text.includes("error code: 1027")) {
        throw new Error(orchardRiskHttpErrorMessage(text, res.status));
      }
      if (text.includes("error code: 1102")) {
        if (attempt < 1) {
          lastError = new Error(orchardRiskHttpErrorMessage(text, res.status));
          await new Promise((r) => setTimeout(r, 2000 * 2 ** attempt));
          if (options.signal?.aborted) {
            throw new DOMException("Aborted", "AbortError");
          }
          continue;
        }
        throw new Error(orchardRiskHttpErrorMessage(text, res.status));
      }
      if (retryable.has(res.status)) {
        lastError = new Error(orchardRiskHttpErrorMessage(text, res.status));
        if (attempt < 1) {
          await new Promise((r) => setTimeout(r, 1200 * 2 ** attempt));
          if (options.signal?.aborted) {
            throw new DOMException("Aborted", "AbortError");
          }
          continue;
        }
        throw lastError;
      }
      if (!res.ok) {
        throw new Error(orchardRiskHttpErrorMessage(text, res.status));
      }
      throw new Error("気象 API の応答が不正です。しばらく待って再試行してください。");
    }
    throw lastError ?? new Error("気象 API の取得に失敗しました");
  }

  async function buildDashboardLive(
    cropId = loadCropId(),
    onPartial = null,
    options = {}
  ) {
    const base = buildDashboard(cropId);
    try {
      const forecast = await fetchServerForecast(cropId, {
        marssoninaOnset: false,
        signal: options.signal,
      });
      let merged = applyServerForecast(base, forecast);
      if (typeof onPartial === "function") {
        onPartial(merged);
      }
      const wantMarssoninaDetail =
        cropId === "apple" && Boolean(loadBloomStartApple());
      if (wantMarssoninaDetail) {
        void fetchServerForecast(cropId, { marssoninaOnset: true })
          .then((fullForecast) => {
            const full = applyServerForecast(base, fullForecast);
            if (typeof onPartial === "function") {
              onPartial(full);
            }
          })
          .catch((detailErr) => {
            if (typeof onPartial === "function") {
              onPartial({
                ...merged,
                marssoninaDetailPending: true,
                marssoninaDetailError:
                  detailErr instanceof Error ? detailErr.message : String(detailErr),
              });
            }
          });
      }
      return merged;
    } catch (err) {
      if (err?.name === "AbortError") {
        throw err;
      }
      return {
        ...base,
        fetchError: err instanceof Error ? err.message : String(err),
      };
    }
  }

  function buildDashboard(cropId = loadCropId()) {
    const crop = CROPS[cropId];
    const updatedAt = new Date().toLocaleString("ja-JP", {
      timeZone: "Asia/Tokyo",
      year: "numeric",
      month: "numeric",
      day: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });

    const infectionGrid = MOCK_INFECTION[cropId];
    const diseases = getDiseasesForCrop(cropId);
    const weather5d = enrichWeather5dForDisplay(MOCK_WEATHER_5D);

    const infectionByDisease = diseases.map((d) => ({
      ...d,
      days: dayLabelsFromLevels(infectionGrid[d.id], weather5d),
      rationale: MOCK_RATIONALE[d.id],
    }));

    let onset = MOCK_ONSET[cropId].map((row) => {
      const disease = DISEASES[row.diseaseId];
      return {
        ...row,
        diseaseName: disease?.name || row.diseaseId,
        disease,
      };
    });
    onset = applyApplePhenologyOnsetOverrides(onset, cropId);

    return {
      cropId,
      cropLabel: crop.label,
      variety: loadVariety(cropId),
      bloomStartApple: cropId === "apple" ? loadBloomStartApple() || null : null,
      greenTipApple: cropId === "apple" ? loadGreenTipApple() || null : null,
      scabInoculumApple: cropId === "apple" ? loadScabInoculumApple() : null,
      gymnosporangiumHostNearby:
        cropId === "nashi" ? loadGymnosporangiumHostNashi() : null,
      varieties: crop.varieties,
      dataSource: "demo",
      dataSourceLabel: `デモ表示（${crop.label}・気象 API 未接続）`,
      updatedAt,
      location: loadLocation(),
      cultivationId: loadCultivationId(),
      growthStageId: loadGrowthStageId(cropId),
      growthStages: GROWTH_STAGES,
      infectionByDisease,
      onset,
      onsetTimelineDays: 20,
      weather5d,
    };
  }

  return {
    CROPS,
    GROWTH_STAGES,
    RISK,
    DISEASES,
    loadCropId,
    saveCropId,
    loadVariety,
    saveVariety,
    loadLocation,
    saveSharedLocation,
    loadPomeSettings,
    savePomeSettings,
    loadCultivationId,
    POME_CULTIVATION,
    pomeCultivationLabel,
    POME_APPLE_VARIETIES,
    POME_NASHI_VARIETIES,
    loadGrowthStageId,
    saveGrowthStageId,
    loadBloomStartApple,
    saveBloomStartApple,
    clearBloomStartApple,
    loadGreenTipApple,
    saveGreenTipApple,
    clearGreenTipApple,
    loadScabInoculumApple,
    saveScabInoculumApple,
    loadGymnosporangiumHostNashi,
    saveGymnosporangiumHostNashi,
    syncBloomStartFromPortalIfEmpty,
    syncGreenTipFromPortalIfEmpty,
    suggestBloomStartIfEmpty,
    GUNMA_LOCATION_PRESETS,
    isGunmaOrchardLatLon,
    tryLoadPortalLocation,
    buildDashboard,
    buildDashboardLive,
    applyServerForecast,
    fetchServerForecast,
  };
})();

/** @deprecated 互換エイリアス */
const AppleRiskModel = OrchardRiskModel;
