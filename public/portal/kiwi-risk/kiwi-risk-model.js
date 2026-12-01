/**
 * キウイ病害リスク予報 — 地点設定時は /portal/api/orchard-risk で感染危険を表示（簡易モデル）
 */
const KiwiRiskModel = (() => {
  const STORAGE_KEY = "kiwiRiskSettings";

  const RISK = {
    low: { label: "低", className: "risk-low" },
    medium: { label: "中", className: "risk-medium" },
    high: { label: "高", className: "risk-high" },
  };

  const VARIETIES = [
    "ヘイワード",
    "サンゴールド",
    "レインボーレッド",
    "早生品種",
    "その他",
  ];

  const CULTIVATION = [
    { id: "open", label: "露地栽培" },
    { id: "rain_shelter", label: "雨よけ栽培" },
    { id: "other", label: "その他" },
  ];

  const GROWTH_STAGES = [
    { id: "bud", label: "萌芽期" },
    { id: "leaf", label: "展葉期" },
    { id: "prebloom", label: "開花前" },
    { id: "bloom", label: "開花期" },
    { id: "petalfall", label: "落花期" },
    { id: "youngfruit", label: "幼果期" },
    { id: "fruitgrowth", label: "果実肥大期" },
    { id: "coloring", label: "着色期" },
    { id: "maturity", label: "成熟期" },
    { id: "postharvest", label: "収穫後" },
  ];

  const DISEASES = {
    "kiwi:bacterial_canker": {
      id: "kiwi:bacterial_canker",
      name: "細菌性潰瘍病（ウドミ病）",
      pathogen: "Pseudomonas syringae pv. actinidiae など",
      watchConditions: "春の降雨・霧・新梢・傷口",
      stageRelation: "展葉〜開花前が侵入の中心",
      summary:
        "新梢・枝幹の潰瘍と局所的な枯死。降雨期の侵入に注意（簡易警戒モデル・参考例）。",
    },
    "kiwi:gray_mold": {
      id: "kiwi:gray_mold",
      name: "灰色かび病",
      pathogen: "Botrytis cinerea",
      watchConditions: "開花期〜幼果の涼冷湿",
      stageRelation: "開花〜幼果期",
      summary: "花房・幼果・傷口の灰色カビ。開花前後の長雨に注意（参考例）。",
    },
    "kiwi:sclerotinia": {
      id: "kiwi:sclerotinia",
      name: "核菌病（花腐れ）",
      pathogen: "Sclerotinia sclerotiorum",
      watchConditions: "開花〜幼果の長時間濡れ",
      stageRelation: "開花期中心",
      summary: "花・若い組織の水浸状腐敗。冷たい長雨に注意（参考例）。",
    },
    "kiwi:leaf_blight": {
      id: "kiwi:leaf_blight",
      name: "葉枯病",
      pathogen: "Pseudomonas syringae pv. actinidiae など（葉斑系）",
      watchConditions: "夏期の高温多湿・冠内湿度",
      stageRelation: "展葉〜果実肥大期",
      summary: "葉の褐斑・枯れ。湿潤が続く夏に注意（参考例）。",
    },
    "kiwi:phytophthora": {
      id: "kiwi:phytophthora",
      name: "疫病（根腐・潰瘍）",
      pathogen: "Phytophthora 属",
      watchConditions: "梅雨〜夏の過湿・排水不良の代理",
      stageRelation: "全年（根域湿害）",
      summary: "根腐・幹基部潰瘍。長雨と土壌過湿に注意（気象のみの簡易目安）。",
    },
  };

  const DISEASE_ORDER = [
    "kiwi:bacterial_canker",
    "kiwi:gray_mold",
    "kiwi:sclerotinia",
    "kiwi:leaf_blight",
    "kiwi:phytophthora",
  ];

  const PRIOR_YEAR_STATUS = [{ id: "", label: "未使用" }];

  /** 生育ステージと病害の目安（表示用ガイド） */
  const STAGE_DISEASE_GUIDE = [
    {
      stage: "萌芽・展葉期",
      diseases: ["細菌性潰瘍病", "葉枯病"],
      note: "春の降雨・新梢の侵入に注意（参考例）",
    },
    {
      stage: "開花期",
      diseases: ["灰色かび病", "核菌病"],
      note: "花房の長雨・濡れ（参考例）",
    },
    {
      stage: "幼果〜肥大期",
      diseases: ["灰色かび病", "葉枯病", "疫病"],
      note: "湿潤と冠内湿度（参考例）",
    },
    {
      stage: "収穫期",
      diseases: ["葉枯病", "疫病"],
      note: "排水・過湿の管理イメージ（参考例）",
    },
  ];

  const ANNUAL_CALENDAR = [
    { month: 1, label: "1月", focus: "越冬・剪定" },
    { month: 2, label: "2月", focus: "剪定後の傷口" },
    { month: 3, label: "3月", focus: "萌芽" },
    { month: 4, label: "4月", focus: "ウドミ病・展葉" },
    { month: 5, label: "5月", focus: "開花・花腐病" },
    { month: 6, label: "6月", focus: "幼果・かび病" },
    { month: 7, label: "7月", focus: "葉枯・疫病" },
    { month: 8, label: "8月", focus: "葉枯・過湿" },
    { month: 9, label: "9月", focus: "収穫前" },
    { month: 10, label: "10月", focus: "収穫" },
    { month: 11, label: "11月", focus: "落葉" },
    { month: 12, label: "12月", focus: "—" },
  ];

  const DEFAULT_SETTINGS = {
    variety: "ヘイワード",
    cultivationId: "open",
    growthStageId: "bloom",
    priorYearStatusId: "",
  };

  function sharedLocationLabel() {
    if (typeof OrchardLocationCookie !== "undefined") {
      return OrchardLocationCookie.formatLabel();
    }
    return "未設定";
  }

  const MOCK_CURRENT = {
    "kiwi:bacterial_canker": {
      level: "high",
      reason: "春の降雨予想（参考例）",
      stageNote: "新梢期に注意（仮）",
    },
    "kiwi:gray_mold": {
      level: "medium",
      reason: "開花期の多湿（参考例）",
      stageNote: "開花期と現在ステージが一致（仮）",
    },
    "kiwi:sclerotinia": {
      level: "medium",
      reason: "涼冷湿の継続（参考例）",
      stageNote: "開花期（仮）",
    },
    "kiwi:leaf_blight": {
      level: "low",
      reason: "夏季以外の表示例（仮）",
      stageNote: "夏期に上昇しうる（仮）",
    },
    "kiwi:phytophthora": {
      level: "low",
      reason: "乾燥寄り（参考例）",
      stageNote: "長雨時に注意（仮）",
    },
  };

  const MOCK_INFECTION_GRID = {
    "kiwi:bacterial_canker": ["high", "high", "medium", "medium", "low", "low"],
    "kiwi:gray_mold": ["medium", "high", "medium", "low", "low", "medium"],
    "kiwi:sclerotinia": ["medium", "high", "high", "medium", "low", "low"],
    "kiwi:leaf_blight": ["low", "low", "medium", "medium", "high", "medium"],
    "kiwi:phytophthora": ["low", "low", "low", "medium", "medium", "high"],
  };

  const MOCK_DAY_DETAIL = {
    "kiwi:bacterial_canker": {
      highDays: "本日・1日先",
      tempNote: "16〜22℃（仮）",
      precipNote: "5〜12 mm/日",
      humidityNote: "湿度 82〜92%",
      wetNote: "推定葉面濡れ 7 h/日",
      windNote: "弱風（仮）",
      rationale: "【仮】春の降雨期のウドミ病警戒の参考表示。",
    },
    "kiwi:gray_mold": {
      highDays: "1日先",
      tempNote: "16〜20℃",
      precipNote: "3 mm",
      humidityNote: "88%",
      wetNote: "濡れ 8 h",
      windNote: "東 3 m/s",
      rationale: "【仮】開花期の灰色かび病参考例。",
    },
    "kiwi:sclerotinia": {
      highDays: "本日",
      tempNote: "14〜18℃",
      precipNote: "6 mm",
      humidityNote: "90%",
      wetNote: "濡れ 12 h",
      windNote: "静穏",
      rationale: "【仮】花腐れ型核菌病の参考例。",
    },
    "kiwi:leaf_blight": {
      highDays: "4日先",
      tempNote: "26〜30℃",
      precipNote: "4 mm",
      humidityNote: "78%",
      wetNote: "濡れ 5 h",
      windNote: "弱風",
      rationale: "【仮】夏期葉枯病の参考例。",
    },
    "kiwi:phytophthora": {
      highDays: "5日先",
      tempNote: "22〜26℃",
      precipNote: "15 mm",
      humidityNote: "95%",
      wetNote: "長時間濡れ（仮）",
      windNote: "—",
      rationale: "【仮】長雨時の根域過湿の代理指標。",
    },
  };

  const MOCK_ONSET = [
    {
      diseaseId: "kiwi:bacterial_canker",
      infectionWindow: "2026-04-20（仮）",
      onsetWindow: "2026-05-05 前後（仮）",
      confidence: "中",
      basis: "【仮】春の感染後の潰瘍イメージ。",
      insufficient: false,
    },
    {
      diseaseId: "kiwi:gray_mold",
      infectionWindow: "2026-05-12（仮）",
      onsetWindow: "2026-05-18 前後（仮）",
      confidence: "低",
      basis: "【仮】開花期感染の参考。",
      insufficient: false,
    },
    {
      diseaseId: "kiwi:sclerotinia",
      infectionWindow: "2026-05-08（仮）",
      onsetWindow: "2026-05-15 前後（仮）",
      confidence: "中",
      basis: "【仮】花腐れの潜伏期参考。",
      insufficient: false,
    },
    {
      diseaseId: "kiwi:leaf_blight",
      infectionWindow: "2026-07-01（仮）",
      onsetWindow: "2026-07-10 前後（仮）",
      confidence: "低",
      basis: "【仮】夏期葉枯の参考。",
      insufficient: false,
    },
    {
      diseaseId: "kiwi:phytophthora",
      infectionWindow: "—",
      onsetWindow: "予測データ不足",
      confidence: "—",
      basis: "土壌条件未入力のため簡易表示（参考例）。",
      insufficient: true,
    },
  ];

  const MOCK_HOURLY = (() => {
    const dirs = ["N", "NE", "E", "SE", "S", "SW", "W", "NW"];
    const rows = [];
    const base = new Date();
    base.setMinutes(0, 0, 0);
    for (let i = 0; i < 48; i++) {
      const t = new Date(base.getTime() + i * 3600000);
      const h = t.getHours();
      const temp = 12 + Math.sin((h / 24) * Math.PI * 2) * 6;
      const rh = 50 + (h >= 18 || h <= 5 ? 30 : 12);
      const precip = h === 11 || h === 12 ? 1.2 : h === 15 ? 0.4 : 0;
      const wet = precip > 0.1 || rh >= 90 ? 1 : rh >= 85 ? 0.5 : 0;
      const wind = 2 + (h === 13 ? 7 : h === 14 ? 8 : 1.5);
      const windDir = dirs[(h + i) % dirs.length];
      rows.push({
        time: t.toISOString(),
        label: `${h}:00`,
        temp: Math.round(temp * 10) / 10,
        precip,
        humidity: Math.round(rh),
        leafWetHours: wet,
        windSpeed: Math.round(wind * 10) / 10,
        windDir,
      });
    }
    return rows;
  })();

  const MOCK_TIPS = [
    "【仮】春の降雨が続く場合は細菌性潰瘍病（ウドミ病）の侵入に注意してください。",
    "【仮】開花期の長雨は灰色かび病・核菌病の警戒目安です。",
    "【仮】梅雨〜夏の過湿は疫病・葉枯病の参考条件です（防除指示ではありません）。",
  ];

  function loadSettings() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) {
        return { ...DEFAULT_SETTINGS, locationLabel: sharedLocationLabel() };
      }
      const parsed = JSON.parse(raw);
      const merged = { ...DEFAULT_SETTINGS, ...parsed };
      return { ...merged, locationLabel: sharedLocationLabel() };
    } catch {
      return { ...DEFAULT_SETTINGS, locationLabel: sharedLocationLabel() };
    }
  }

  function saveSettings(settings) {
    const prev = loadSettings();
    localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({
        variety: settings.variety || prev.variety,
        cultivationId: settings.cultivationId || prev.cultivationId,
        growthStageId: settings.growthStageId || prev.growthStageId,
        priorYearStatusId: settings.priorYearStatusId ?? prev.priorYearStatusId,
      })
    );
  }

  function saveGrowthStageId(growthStageId) {
    if (!GROWTH_STAGES.some((s) => s.id === growthStageId)) {
      return;
    }
    const prev = loadSettings();
    saveSettings({ ...prev, growthStageId });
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

  function getDayLabels() {
    return ["本日", "1日先", "2日先", "3日先", "4日先", "5日先"];
  }

  function buildViewState(selectedDiseaseId = DISEASE_ORDER[0]) {
    const settings = loadSettings();
    const stage =
      GROWTH_STAGES.find((s) => s.id === settings.growthStageId)?.label || "—";
    const cultivation =
      CULTIVATION.find((c) => c.id === settings.cultivationId)?.label || "—";
    const priorYear =
      PRIOR_YEAR_STATUS.find((p) => p.id === settings.priorYearStatusId)?.label ||
      PRIOR_YEAR_STATUS[0].label;

    const currentRisks = DISEASE_ORDER.map((id) => {
      const d = DISEASES[id];
      const cur = MOCK_CURRENT[id];
      return {
        ...d,
        level: cur.level,
        reason: cur.reason,
        stageNote: cur.stageNote,
        ...RISK[cur.level],
      };
    });

    const infectionMatrix = DISEASE_ORDER.map((id) => ({
      diseaseId: id,
      name: DISEASES[id].name,
      days: MOCK_INFECTION_GRID[id].map((level, i) => ({
        offset: i,
        label: getDayLabels()[i],
        level,
        ...RISK[level],
      })),
    }));

    const onset = MOCK_ONSET.map((row) => ({
      ...row,
      diseaseName: DISEASES[row.diseaseId]?.name || row.diseaseId,
    }));

    const selected = DISEASES[selectedDiseaseId] || DISEASES[DISEASE_ORDER[0]];
    const selectedDetail = MOCK_DAY_DETAIL[selectedDiseaseId] || {};

    return {
      settings,
      stageLabel: stage,
      cultivationLabel: cultivation,
      priorYearLabel: priorYear,
      isLive: false,
      fetchError: null,
      dataSourceLabel: "表示例（地点未設定・感染危険・発病予測は参考例）",
      updatedAt: new Date().toLocaleString("ja-JP", { timeZone: "Asia/Tokyo" }),
      currentRisks,
      infectionMatrix,
      onset,
      hourly: MOCK_HOURLY,
      tips: MOCK_TIPS,
      stageDiseaseGuide: STAGE_DISEASE_GUIDE,
      annualCalendar: ANNUAL_CALENDAR,
      selectedDiseaseId,
      selectedDisease: selected,
      selectedDetail,
      onsetTimelineDays: 20,
    };
  }

  async function buildViewStateLive(
    selectedDiseaseId = DISEASE_ORDER[0],
    options = {}
  ) {
    const base = buildViewState(selectedDiseaseId);
    const loc =
      typeof OrchardLocationCookie !== "undefined"
        ? OrchardLocationCookie.load()
        : { lat: "", lon: "" };
    const lat = parseFloat(String(loc.lat));
    const lon = parseFloat(String(loc.lon));
    if (Number.isNaN(lat) || Number.isNaN(lon)) {
      return {
        ...base,
        fetchError: "地点が未設定です。設定から緯度・経度を保存してください。",
      };
    }
    if (typeof OrchardRiskClient === "undefined") {
      return { ...base, fetchError: "orchard-risk-client.js が読み込まれていません。" };
    }
    try {
      const settings = loadSettings();
      const forecast = await OrchardRiskClient.fetchForecast({
        crop: "kiwi",
        lat,
        lon,
        variety: settings.variety,
        growthStageId: settings.growthStageId,
        priorYearStatusId: settings.priorYearStatusId || "",
        signal: options.signal,
      });
      return OrchardRiskClient.applyToCropViewState(
        base,
        forecast,
        DISEASE_ORDER,
        DISEASES,
        RISK
      );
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

  return {
    RISK,
    VARIETIES,
    CULTIVATION,
    GROWTH_STAGES,
    PRIOR_YEAR_STATUS,
    DISEASES,
    DISEASE_ORDER,
    loadSettings,
    saveSettings,
    saveGrowthStageId,
    saveSharedLocation,
    buildViewState,
    buildViewStateLive,
    getDayLabels,
  };
})();
