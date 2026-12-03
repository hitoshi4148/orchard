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
  ];

  const CULTIVATION_IDS = new Set(CULTIVATION.map((c) => c.id));

  function normalizeCultivationId(id) {
    if (id && CULTIVATION_IDS.has(id)) return id;
    return DEFAULT_SETTINGS.cultivationId;
  }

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
      name: "かいよう病（細菌性潰瘍）",
      pathogen: "Pseudomonas syringae pv. actinidiae（Psa）",
      watchConditions: "春の降雨・霧・新梢・傷口",
      stageRelation: "展葉〜開花前が侵入の中心",
      summary:
        "葉斑・新梢枯死・枝幹の樹液漏出。春の降雨期の侵入に注意（簡易警戒モデル・参考例）。",
    },
    "kiwi:fruit_soft_rot": {
      id: "kiwi:fruit_soft_rot",
      name: "果実軟腐病",
      pathogen: "Botryosphaeria dothidea など",
      watchConditions: "果実肥大期の降雨・冠内湿度",
      stageRelation: "落花後〜収穫前（6–7月が重点）",
      summary:
        "果実の軟化腐敗（樹上・貯蔵）。梅雨〜夏季の降雨飛散に注意（参考例）。",
    },
    "kiwi:gray_mold": {
      id: "kiwi:gray_mold",
      name: "灰色かび病",
      pathogen: "Botrytis cinerea",
      watchConditions: "開花期〜幼果の涼冷湿",
      stageRelation: "開花〜幼果期",
      summary: "花房・幼果・傷口の灰色カビ。開花前後の長雨に注意（参考例）。",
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
    "kiwi:fruit_soft_rot",
    "kiwi:gray_mold",
    "kiwi:phytophthora",
  ];

  /** 生育ステージと病害の目安（表示用ガイド） */
  const STAGE_DISEASE_GUIDE = [
    {
      stage: "萌芽・展葉期",
      diseases: ["かいよう病"],
      note: "春の降雨・新梢の侵入に注意（参考例）",
    },
    {
      stage: "開花期",
      diseases: ["かいよう病", "灰色かび病"],
      note: "花房の長雨・濡れ（参考例）",
    },
    {
      stage: "幼果〜肥大期",
      diseases: ["果実軟腐病", "灰色かび病", "疫病"],
      note: "湿潤と冠内湿度（参考例）",
    },
    {
      stage: "収穫期",
      diseases: ["果実軟腐病", "疫病"],
      note: "収穫前の降雨・排水（参考例）",
    },
  ];

  const ANNUAL_CALENDAR = [
    { month: 1, label: "1月", focus: "越冬・剪定" },
    { month: 2, label: "2月", focus: "剪定後の傷口" },
    { month: 3, label: "3月", focus: "萌芽" },
    { month: 4, label: "4月", focus: "かいよう病・展葉" },
    { month: 5, label: "5月", focus: "開花・かいよう・かび" },
    { month: 6, label: "6月", focus: "果実軟腐・かび病" },
    { month: 7, label: "7月", focus: "果実軟腐・疫病" },
    { month: 8, label: "8月", focus: "軟腐・過湿" },
    { month: 9, label: "9月", focus: "収穫前" },
    { month: 10, label: "10月", focus: "収穫" },
    { month: 11, label: "11月", focus: "落葉" },
    { month: 12, label: "12月", focus: "—" },
  ];

  const DEFAULT_SETTINGS = {
    variety: "ヘイワード",
    cultivationId: "open",
    growthStageId: "bloom",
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
    "kiwi:fruit_soft_rot": {
      level: "medium",
      reason: "果実肥大期の降雨予想（参考例）",
      stageNote: "6–7月に上昇しうる（仮）",
    },
    "kiwi:gray_mold": {
      level: "medium",
      reason: "開花期の多湿（参考例）",
      stageNote: "開花期と現在ステージが一致（仮）",
    },
    "kiwi:phytophthora": {
      level: "low",
      reason: "乾燥寄り（参考例）",
      stageNote: "長雨時に注意（仮）",
    },
  };

  const MOCK_INFECTION_GRID = {
    "kiwi:bacterial_canker": ["high", "high", "medium", "medium", "low", "low"],
    "kiwi:fruit_soft_rot": ["low", "low", "medium", "high", "high", "medium"],
    "kiwi:gray_mold": ["medium", "high", "medium", "low", "low", "medium"],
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
      rationale: "【仮】春の降雨期のかいよう病警戒の参考表示。",
    },
    "kiwi:fruit_soft_rot": {
      highDays: "3–4日先",
      tempNote: "22〜26℃",
      precipNote: "8 mm",
      humidityNote: "85%",
      wetNote: "濡れ 6 h",
      windNote: "弱風",
      rationale: "【仮】果実肥大期の果実軟腐病参考例。",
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
      diseaseId: "kiwi:fruit_soft_rot",
      infectionWindow: "2026-06-20（仮）",
      onsetWindow: "貯蔵期発病想定（仮）",
      confidence: "低",
      basis: "【仮】潜伏感染後の軟化イメージ。",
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
        dayOffset: Math.floor(i / 8),
      });
    }
    return rows;
  })();

  const MOCK_WEATHER_5D = getDayLabels().map((label, i) => ({
    dayOffset: i,
    label,
    avgTemp: 12 + i * 0.6,
    maxTemp: 16 + i,
    minTemp: 8 + i * 0.4,
    precipMm: i === 2 ? 5 : 0.3,
    humidityPct: 72 + i,
    leafWetHours: i === 2 ? 5 : 1.2,
  }));

  const MOCK_TIPS = [
    "【仮】春の降雨が続く場合はかいよう病の侵入に注意してください。",
    "【仮】開花期の長雨は灰色かび病の警戒目安です。",
    "【仮】梅雨〜夏の降雨は果実軟腐病・疫病の参考条件です（防除指示ではありません）。",
  ];

  function loadSettings() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) {
        return { ...DEFAULT_SETTINGS, locationLabel: sharedLocationLabel() };
      }
      const parsed = JSON.parse(raw);
      const merged = { ...DEFAULT_SETTINGS, ...parsed };
      merged.cultivationId = normalizeCultivationId(merged.cultivationId);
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
        cultivationId: normalizeCultivationId(
          settings.cultivationId || prev.cultivationId
        ),
        growthStageId: settings.growthStageId || prev.growthStageId,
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
      isLive: false,
      fetchError: null,
      dataSourceLabel: "表示例（地点未設定・感染危険・発病予測は参考例）",
      updatedAt: new Date().toLocaleString("ja-JP", { timeZone: "Asia/Tokyo" }),
      currentRisks,
      infectionMatrix,
      onset,
      hourly: MOCK_HOURLY,
      weather5d: MOCK_WEATHER_5D,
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
