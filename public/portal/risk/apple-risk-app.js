document.addEventListener("DOMContentLoaded", () => {
  const Model = typeof OrchardRiskModel !== "undefined" ? OrchardRiskModel : AppleRiskModel;
  const PAGE =
    window.OrchardPomeRiskPage ||
    window.ORCHARD_POME_RISK_PAGE || {
      cropId: "apple",
      title: "りんご病害リスク予報",
      settingsVariety: "apple",
    };

  function pageCropId() {
    return PAGE.cropId === "nashi" ? "nashi" : "apple";
  }

  const Chrome = window.OrchardRiskChrome;
  const Sections = window.OrchardRiskSections;
  const escapeHtml = Chrome.escapeHtml;
  const displayText = Chrome.displayText;

  let selectedDiseaseId = null;
  const chartToggles = { ...Sections.DEFAULT_TOGGLES };

  const root = document.getElementById("apple-risk-root");
  const modal = document.getElementById("apple-risk-settings-modal");
  const modalBackdrop = document.getElementById("apple-risk-modal-backdrop");
  const modalCancel = document.getElementById("apple-risk-modal-cancel");
  const modalSave = document.getElementById("apple-risk-modal-save");
  const stageSelect = document.getElementById("apple-risk-stage-select");

  /** `change` は月選択・↑↓でも発火するため、blur / Enter 時だけ保存する */
  function bindNativeDateInputCommit(input, onCommit) {
    if (!input) return;
    let baseline = input.value;
    input.addEventListener("focus", () => {
      baseline = input.value;
    });
    const tryCommit = () => {
      const next = input.value ?? "";
      if (next === baseline) return;
      baseline = next;
      onCommit(next);
    };
    input.addEventListener("blur", tryCommit);
    input.addEventListener("change", () => {
      window.setTimeout(() => {
        if (document.activeElement !== input) {
          tryCommit();
        }
      }, 0);
    });
    input.addEventListener("keydown", (e) => {
      if (e.key === "Enter") {
        tryCommit();
      }
    });
  }

  function getDetailsHost() {
    return root?.querySelector(`#${Sections.DETAIL_HOST_ID}`);
  }

  function renderRiskPill(levelKey) {
    return Chrome.riskPill(levelKey, Model.RISK);
  }

  function isGreenTipUnsetForPrediction(dashboard) {
    if (dashboard.cropId !== "apple") return false;
    const g = (dashboard.greenTipApple || Model.loadGreenTipApple() || "").trim();
    return !g;
  }

  function isBloomUnsetForPrediction(dashboard) {
    if (dashboard.cropId !== "apple") return false;
    const b = (dashboard.bloomStartApple || Model.loadBloomStartApple() || "").trim();
    return !b;
  }

  function renderPhenologySettingsNudge(message) {
    return `<p class="apple-risk-settings-nudge" role="status">${displayText(message)} <button type="button" class="apple-risk-inline-settings" data-open-risk-settings>⚙ 設定を開く</button></p>`;
  }

  function renderPageTitleHeading(titleText) {
    return Chrome.renderTitleHeading(titleText, pageCropId());
  }

  function renderInfectionPhenologyFootnotes(dashboard) {
    if (dashboard.cropId !== "apple") return "";
    const items = [];
    if (isGreenTipUnsetForPrediction(dashboard)) {
      items.push(
        `<li><strong>黒星病</strong> — 緑期日が未設定のため、下の発病目安の GDD 起点は表示できません。感染リスクの色は気象のみの目安です。</li>`
      );
    }
    if (isBloomUnsetForPrediction(dashboard)) {
      items.push(
        `<li><strong>褐斑病</strong> — 開花始期が未設定のため、一次感染・GDD 発病予測は表示できません。感染リスクの色は P2 濡れの目安です。</li>`
      );
    }
    if (!items.length) return "";
    return `<div class="apple-risk-phenology-footnotes" role="region" aria-label="物候未設定の影響">
      <p class="apple-risk-phenology-footnotes-title">物候未設定の影響</p>
      <ul>${items.join("")}</ul>
      ${renderPhenologySettingsNudge("⚙ から緑期日・開花始期を入力すると、該当する予測が有効になります。")}
    </div>`;
  }

  function renderVarietyDisplay(dashboard) {
    return `<span class="apple-risk-variety-display"><strong>品種:</strong> ${escapeHtml(dashboard.variety)}</span>`;
  }

  function infectionMatrixFromDashboard(dashboard) {
    return dashboard.infectionByDisease.map((d) => ({
      diseaseId: d.id,
      name: d.name,
      days: d.days,
    }));
  }

  function weatherDetailForDisease(dashboard, disease) {
    const w0 = dashboard.weather5d?.[0];
    if (!w0 || !disease?.days) return null;
    const highDays =
      disease.days
        .filter((d) => d.level === "high" || d.level === "caution")
        .map((d) => d.label)
        .join("・") || "—";
    const wind =
      w0.maxWindMs != null
        ? `最大 ${formatWeatherNum(w0.maxWindMs)} m/s${w0.maxWindCompass ? `・${w0.maxWindCompass}風` : ""}（MET 予報）`
        : "—（風データなし）";
    return {
      highDays,
      tempNote: `${formatWeatherNum(w0.minTemp)}〜${formatWeatherNum(w0.maxTemp)}℃`,
      precipNote: `${formatWeatherNum(w0.precipMm)} mm/日`,
      humidityNote: `相対湿度 ${Math.round(Number(w0.humidityPct)) || "—"}%`,
      wetNote: `推定葉面濡れ ${formatWeatherNum(w0.leafWetHours)} h/日`,
      windNote: wind,
    };
  }

  function paintDiseaseDetailPanel(dashboard) {
    const disease = dashboard.infectionByDisease.find(
      (d) => d.id === selectedDiseaseId
    );
    if (!disease) return;
    const today = disease.days?.[0];
    const level = today?.level;
    const extra = `${renderOnsetModelNote(disease)}
      <p class="apple-risk-fine-print">${displayText(disease.summary)}</p>`;
    const html = Sections.renderDiseaseDetailPanel({
      diseaseId: disease.id,
      name: disease.name,
      isLive: dashboard.dataSource === "live",
      level,
      riskTable: {
        low: { label: "低", className: "risk-low" },
        medium: { label: "中", className: "risk-medium" },
        caution: { label: "中", className: "risk-medium" },
        high: { label: "高", className: "risk-high" },
      },
      watchPoint: disease.watchPoint || disease.summary,
      pathogen: disease.pathogen,
      mainSeason: disease.mainSeason,
      infectionTempC: disease.infectionTempC,
      wetHours: disease.wetHours,
      infectionFactors: disease.infectionFactors,
      selectedDetail: weatherDetailForDisease(dashboard, disease),
      rationale: disease.rationale,
      photoOptions: {
        figureClass: "apple-risk-sample-photo",
        captionClass: "apple-risk-sample-caption",
        creditClass: "apple-risk-fine-print apple-risk-sample-credit",
      },
      extraHtml: extra,
    });
    Sections.paintDiseaseDetailHost(root, html);
  }

  function detailTips(dashboard) {
    return (dashboard.infectionByDisease || [])
      .map((d) => {
        const point = String(d.watchPoint || d.summary || "").trim();
        const name = String(d.name || "").trim();
        if (name && point) return `${name} — ${point}`;
        return name || point;
      })
      .filter(Boolean);
  }

  function formatWeatherNum(value, digits = 1) {
    const n = Number(value);
    if (!Number.isFinite(n)) return "—";
    return n.toFixed(digits);
  }

  function renderWeather(dashboard) {
    const cols = Array.isArray(dashboard.weather5d) ? dashboard.weather5d : [];
    if (!cols.length) {
      return `<p class="apple-risk-fetch-warn" role="status">気象表を表示できるデータがありません。</p>`;
    }
    const headers = cols
      .map((c) => `<div class="apple-risk-weather-head">${displayText(c.label)}</div>`)
      .join("");

    const row = (label, getter) =>
      `<div class="apple-risk-weather-row">
        <div class="label">${displayText(label)}</div>
        ${cols.map((c) => `<div class="apple-risk-weather-cell">${getter(c)}</div>`).join("")}
      </div>`;

    const marssoninaGddRow =
      dashboard.cropId === "apple" &&
      !isBloomUnsetForPrediction(dashboard) &&
      cols.some((c) => typeof c.marssoninaGddDayC === "number")
        ? row("褐斑GDD", (c) =>
            typeof c.marssoninaGddDayC === "number"
              ? `${Math.round(c.marssoninaGddDayC)}日℃`
              : "—"
          )
        : "";

  const marssoninaGddNudge =
    dashboard.cropId === "apple" && isBloomUnsetForPrediction(dashboard)
      ? renderPhenologySettingsNudge(
          "開花始期が未設定のため、褐斑 GDD 積算行は表示していません。"
        )
      : "";

    return `<div class="apple-risk-weather-grid">
      <div class="apple-risk-weather-row">${'<div class="label"></div>'}${headers}</div>
      ${row("平均気温", (c) => `${formatWeatherNum(c.avgTemp)}℃`)}
      ${row("最高", (c) => `${formatWeatherNum(c.maxTemp)}℃`)}
      ${row("最低", (c) => `${formatWeatherNum(c.minTemp)}℃`)}
      ${row("降水量", (c) => `${formatWeatherNum(c.precipMm)}mm`)}
      ${row("湿度", (c) => {
        const n = Number(c.humidityPct);
        return Number.isFinite(n) ? `${Math.round(n)}%` : "—";
      })}
      ${row("葉面濡れ", (c) => `${formatWeatherNum(c.leafWetHours)}h`)}
      ${marssoninaGddRow}
    </div>
    ${marssoninaGddNudge}
    <p class="apple-risk-wet-est" style="margin-top:8px">${displayText("※ 葉面濡れ時間は MET Norway 予報と履歴からの推定値です（実測ではありません）。")}</p>`;
  }

  function onsetLeadText(dashboard) {
    if (dashboard.fetchError) {
      return "いまは気象データが取れないため、下の発病目安は参考表示です。";
    }
    if (dashboard.dataSource === "live") {
      return "すでに感染したあとの「発病しそうな時期」の目安です。詳しい計算は各カードの「詳細」で確認できます。";
    }
    return "発病時期の参考表示です（気象とつながっていません）。";
  }

  function renderStatusBanner(dashboard) {
    let banner = Chrome.renderStatusBanners({
      fetchError:
        dashboard.fetchError && !dashboard.liveFetchInProgress
          ? `気象データを取得できませんでした: ${dashboard.fetchError}`
          : "",
      liveFetchInProgress: dashboard.liveFetchInProgress && !dashboard.fetchError,
      fallbackNote: "（下記は参考表示にフォールバック）",
    });
    if (dashboard.marssoninaDetailPending && dashboard.marssoninaDetailError) {
      banner += `<p class="apple-risk-fetch-warn" role="status">褐斑の一次感染・GDD 詳細は取得できませんでした（${escapeHtml(dashboard.marssoninaDetailError)}）。6日表とその他病害は気象連携の表示です。</p>`;
    }
    return banner;
  }

  function renderOnset(dashboard) {
    const cards = dashboard.onset
      .map((item) => {
        const confClass =
          item.confidence === "高"
            ? "risk-high"
            : item.confidence === "中"
              ? "risk-medium"
              : "risk-low";
        const isScabGreenTipUnset =
          item.diseaseId === "apple:scab" &&
          (item.scabStatus === "green_tip_unset" || isGreenTipUnsetForPrediction(dashboard));
        const isMarssoninaUnset =
          item.diseaseId === "apple:marssonina" &&
          (item.marssoninaStatus === "bloom_date_unset" || isBloomUnsetForPrediction(dashboard));
        const isMarssoninaPending =
          item.diseaseId === "apple:marssonina" &&
          item.marssoninaStatus === "onset_pending_model";
        const isMarssoninaCandidate =
          item.diseaseId === "apple:marssonina" &&
          item.marssoninaStatus === "primary_infection_estimated";
        const isMarssoninaPartialRef =
          item.diseaseId === "apple:marssonina" &&
          item.marssoninaStatus === "partial_infection_reference";
        const isMarssoninaNoData =
          item.diseaseId === "apple:marssonina" &&
          (item.marssoninaStatus === "insufficient_weather" ||
            item.marssoninaStatus === "insufficient_weather_coverage");
        const primary = item.primaryInfection;
        const estimateTag =
          isMarssoninaUnset ||
          isMarssoninaPending ||
          isMarssoninaCandidate ||
          isMarssoninaPartialRef
            ? ""
            : item.isDemo
              ? Chrome.demoBadge() + " "
              : "";
        const scabNudge = isScabGreenTipUnset
          ? renderPhenologySettingsNudge(
              "緑期日を設定すると、子囊孢子 GDD と発病時期の推定を表示できます。"
            )
          : "";
        const marssoninaNudge =
          isMarssoninaUnset && !isMarssoninaPending
            ? renderPhenologySettingsNudge(
                "開花始期を設定すると、一次感染の推定と発病予測（GDD）を表示できます。"
              )
            : "";
        const statusBadge = isScabGreenTipUnset
          ? '<span class="apple-risk-estimate-badge">緑期日未設定</span> '
          : isMarssoninaUnset
          ? '<span class="apple-risk-estimate-badge">未計算</span> '
          : isMarssoninaPending
            ? '<span class="apple-risk-estimate-badge">接続待ち</span> '
            : isMarssoninaCandidate
              ? '<span class="apple-risk-estimate-badge">一次感染開始日（推定）</span> '
              : isMarssoninaPartialRef
                ? '<span class="apple-risk-estimate-badge">取得範囲内の感染候補（参考）</span> '
              : isMarssoninaNoData
                ? '<span class="apple-risk-estimate-badge">予測データ不足</span> '
                : item.marssoninaStatus === "no_infection_event"
                  ? '<span class="apple-risk-estimate-badge">候補なし</span> '
                  : "";
        const infectionLabel = isMarssoninaCandidate
          ? "一次感染開始日（推定）"
          : isMarssoninaPartialRef
            ? "取得範囲内の候補日（参考）"
            : "推定感染日";
        const wetRuleNote =
          primary?.wetnessRule === "precip_0.5mm_suzuki_phase2"
            ? "・降水後2h／20時以降は翌7時までの簡易延長（二次文献ベース・未検証含む）"
            : "";
        const wetDetail =
          primary &&
          `<dt>降水日・濡れ</dt><dd>${displayText(
            `時別 0.5 mm 以上 ${primary.precipWetHourCount ?? primary.wetDurationHours} 時間／合計濡れ ${primary.wetDurationHours} 時間（${Sections.readableOnsetNote(primary.periodStart)}〜${Sections.readableOnsetNote(primary.periodEnd)}・平均 ${primary.wetAvgTempC}℃・NASA POWER 格子${wetRuleNote}）`
          )}</dd>`;
        const coverageDetail =
          item.marssoninaNasaWindow
            ? item.weatherCoverage === "partial"
              ? `<dt>気象探索</dt><dd>${displayText(
                  `一部のみ（${item.marssoninaNasaWindow.fetchStart}〜${item.marssoninaNasaWindow.fetchEnd}・${item.marssoninaNasaWindow.hourlyCount} 件）`
                )}</dd>`
              : `<dt>気象探索</dt><dd>${displayText(
                  `${item.marssoninaNasaWindow.fetchStart}〜${item.marssoninaNasaWindow.fetchEnd}（${item.marssoninaNasaWindow.hourlyCount} 件・全期間）`
                )}</dd>`
            : "";
        const gdd = item.marssoninaGdd;
        const gddDetail = gdd
          ? `<dt>基準 / 目安</dt><dd>${gdd.baseTempC}℃ / ${gdd.thresholdDayC} 日℃（猫塚 2023 参考・未検証）</dd>
            <dt>159日℃ 到達</dt><dd>${displayText(gdd.thresholdStatusLabel)}</dd>
            <dt>実測積算期間</dt><dd>${displayText(gdd.measuredPeriodStart)}〜${escapeHtml(gdd.measuredPeriodEnd)}（${gdd.measuredGddDayC} 日℃）</dd>
            <dt>予報積算期間</dt><dd>${
              gdd.forecastPeriodStart
                ? `${escapeHtml(gdd.forecastPeriodStart)}〜${escapeHtml(gdd.forecastPeriodEnd)}（+${gdd.forecastGddDayC} 日℃）`
                : "—"
            }</dd>
            <dt>欠測日数</dt><dd>${gdd.missingDailyCount} 日（0℃ 扱いなし）</dd>
            <dt>データ品質</dt><dd>${displayText(gdd.dataQuality)}</dd>
            <dt>モデル信頼度</dt><dd>${displayText(gdd.modelConfidence)}</dd>`
          : "";
        const confidenceRow =
          isMarssoninaUnset || isMarssoninaNoData
            ? ""
            : `<dt>表示上の確度</dt><dd><span class="apple-risk-pill ${confClass}" style="display:inline">${displayText(item.confidence)}</span> <span class="apple-risk-wet-est">（感染危険度とは別指標）</span></dd>`;
        const pool = dashboard.ascosporePool;
        const poolCarryNote =
          pool?.dailyCarryInApplied && pool.hourlyWindowStart
            ? `（${pool.hourlyWindowStart}〜の時別＋それ以前は日次近似で繰越）`
            : pool?.offSeasonDepletedShortcut
              ? "（期外・枯渇済み近似）"
              : "";
        const ascosporePoolRow =
          item.diseaseId === "apple:scab" && pool && !isScabGreenTipUnset
            ? `<dt>${displayText("子囊孢子枯渇プール")}</dt><dd>${displayText(
                `残 ${pool.remainingPercent}%（初期 ${pool.initialPoolPercent}%・累積放出 ${pool.cumulativeReleasedPercent}%・降雨 ${pool.rainEventsProcessed} 回・基準日 ${pool.date}）${poolCarryNote}`
              )}</dd>`
            : "";
        const accumulationRow =
          item.gddSinceInfectionDayC != null
            ? `<dt>感染後積算</dt><dd>${item.gddSinceInfectionDayC} 日℃</dd>`
            : isMarssoninaPartialRef
              ? `<dt>感染後積算</dt><dd>未計算</dd>`
              : "";
        const onsetWindowText = isMarssoninaPartialRef
          ? "まだ出していません"
          : item.predictedOnsetWindow;
        const caveat = isMarssoninaPartialRef
          ? `<p class="orchard-risk-onset-caveat">${displayText("正式な一次感染日ではありません。気象が一部のみです。")}</p>`
          : "";
        const detailRows = [
          wetDetail || "",
          coverageDetail,
          ascosporePoolRow,
          item.gddSinceInfectionDayC != null
            ? `<dt>感染後積算の起算</dt><dd>${displayText("実測・一次感染開始日を含む")}</dd>`
            : "",
          gddDetail,
        ]
          .filter(Boolean)
          .join("");
        const detailNoteText = (() => {
          const note = Sections.readableOnsetNote(item.note || "").trim();
          if (!note) return "";
          if (!primary) return note;
          return note
            .split("。")
            .map((part) => part.trim())
            .filter((part) => part && !part.includes("濡れ"))
            .map((part) => `${part}。`)
            .join("");
        })();
        const detailNote = detailNoteText
          ? `<p class="orchard-risk-onset-detail-note">${displayText(detailNoteText)}</p>`
          : "";
        const detailHtml =
          detailRows || detailNote
            ? Sections.renderOnsetDetail(
                item.diseaseId,
                `${detailRows ? `<dl class="orchard-risk-onset-detail-dl">${detailRows}</dl>` : ""}${detailNote}`
              )
            : "";
        return `<article class="apple-risk-onset-card${
          isMarssoninaUnset || isScabGreenTipUnset ? " apple-risk-onset-card--unset" : ""
        }">
          <h3 class="apple-risk-onset-title">${statusBadge}${estimateTag}${displayText(item.diseaseName)}</h3>
          ${scabNudge}${marssoninaNudge}
          <dl class="apple-risk-onset-dl">
            <dt>${displayText(infectionLabel)}</dt><dd class="apple-risk-onset-value">${displayText(item.estimatedInfectionDate)}</dd>
            ${accumulationRow}
            <dt>発病時期（推定）</dt><dd class="apple-risk-onset-value">${displayText(onsetWindowText)}</dd>
            ${confidenceRow}
          </dl>
          ${caveat}
          ${detailHtml}
        </article>`;
      })
      .join("");

    const highlightDays = new Set([8, 9, 10, 14, 15, 18]);
    const segs = Array.from({ length: dashboard.onsetTimelineDays }, (_, i) => {
      const day = i + 1;
      const has = highlightDays.has(day);
      return `<div class="apple-risk-timeline-seg${has ? " has-event" : ""}" title="${day}日目">${
        day % 5 === 0 ? day : ""
      }</div>`;
    }).join("");

    if (dashboard.dataSource === "live") {
      return cards;
    }
    return `${cards}
    <div class="apple-risk-timeline">
      <strong>20日間の発病予測タイムライン（表示例）</strong>
      <div class="apple-risk-timeline-bar" aria-hidden="true">${segs}</div>
      <p class="apple-risk-timeline-legend">黄色: 発病ウィンドウが重なる日（気象未連携時の表示例）</p>
    </div>`;
  }

  function renderGymnosporangiumHostField(dashboard) {
    if (dashboard.cropId !== "nashi") return "";
    const host = dashboard.gymnosporangiumHostNearby;
    const unknownChecked = host !== true && host !== false;
    const yesChecked = host === true;
    const noChecked = host === false;
    return `<div class="apple-risk-phenology-fields">
      <fieldset class="apple-risk-bloom-field apple-risk-host-fieldset">
        <legend class="apple-risk-bloom-label">赤星病 — 中間宿主（ビャクシン類）</legend>
        <div class="apple-risk-host-options" role="radiogroup" aria-label="ビャクシン類の有無">
          <label class="apple-risk-host-option">
            <input type="radio" name="apple-risk-gymno-host" value="" ${unknownChecked ? "checked" : ""}>
            未設定（気象のみ）
          </label>
          <label class="apple-risk-host-option">
            <input type="radio" name="apple-risk-gymno-host" value="1" ${yesChecked ? "checked" : ""}>
            あり（圃場おおよそ 1–2km 以内）
          </label>
          <label class="apple-risk-host-option">
            <input type="radio" name="apple-risk-gymno-host" value="0" ${noChecked ? "checked" : ""}>
            なし
          </label>
        </div>
        <p class="apple-risk-fine-print apple-risk-bloom-help">「なし」を選ぶと、赤星のリスク表示を抑えます（周辺にビャクシンがない想定）。</p>
      </fieldset>
    </div>`;
  }

  function renderScabInoculumField(dashboard) {
    if (dashboard.cropId !== "apple") return "";
    const level = dashboard.scabInoculumApple || Model.loadScabInoculumApple();
    return `<fieldset class="apple-risk-bloom-field apple-risk-host-fieldset">
        <legend class="apple-risk-bloom-label">${displayText("黒星病 — 圃場残病葉（子囊孢子プール初期）")}</legend>
        <div class="apple-risk-host-options" role="radiogroup" aria-label="残病葉量">
          <label class="apple-risk-host-option">
            <input type="radio" name="apple-risk-scab-inoculum" value="low" ${level === "low" ? "checked" : ""}>
            少ない（落下葉処理良好・60%）
          </label>
          <label class="apple-risk-host-option">
            <input type="radio" name="apple-risk-scab-inoculum" value="normal" ${level === "normal" ? "checked" : ""}>
            標準（100%）
          </label>
          <label class="apple-risk-host-option">
            <input type="radio" name="apple-risk-scab-inoculum" value="high" ${level === "high" ? "checked" : ""}>
            多い（前作事象あり・130%）
          </label>
        </div>
        <p class="apple-risk-fine-print apple-risk-bloom-help">前作の残り病葉の多さの目安です（詳細な残病率の計測ではありません）。</p>
      </fieldset>`;
  }

  function renderBloomStartField(dashboard) {
    if (dashboard.cropId !== "apple") return "";
    const bloom = dashboard.bloomStartApple || Model.loadBloomStartApple() || "";
    const greenTip =
      dashboard.greenTipApple || Model.loadGreenTipApple() || "";
    return `<div class="apple-risk-phenology-fields">
      <div class="apple-risk-bloom-field">
        <label class="apple-risk-bloom-label" for="apple-risk-green-tip">${displayText("緑期日（黒星・子囊孢子 GDD 起点）")}</label>
        <div class="apple-risk-bloom-row">
          <input type="date" id="apple-risk-green-tip" class="apple-risk-bloom-input" value="${escapeHtml(greenTip)}">
          <button type="button" class="apple-risk-bloom-clear-btn" id="apple-risk-green-tip-clear">クリア</button>
        </div>
        <p class="apple-risk-fine-print apple-risk-bloom-help">芽が緑色に見え始めた日を入れてください（黒星の予測に使います）。空のままにしたら自動では入れません。</p>
      </div>
      ${renderScabInoculumField(dashboard)}
      <div class="apple-risk-bloom-field">
        <label class="apple-risk-bloom-label" for="apple-risk-bloom-start">開花始期（褐斑一次感染の起点）</label>
        <div class="apple-risk-bloom-row">
          <input type="date" id="apple-risk-bloom-start" class="apple-risk-bloom-input" value="${escapeHtml(bloom)}">
          <button type="button" class="apple-risk-bloom-clear-btn" id="apple-risk-bloom-clear">クリア</button>
        </div>
        <p class="apple-risk-fine-print apple-risk-bloom-help">花が開き始めた日を入れてください（褐斑の詳しい予測に使います）。群馬では例年4月下旬が目安です。</p>
      </div>
      <p class="apple-risk-fine-print apple-risk-bloom-help">日付を選んだら下の「保存」で反映されます。</p>
    </div>`;
  }

  function renderPhenologyMetaChip(dashboard) {
    if (dashboard.cropId === "apple") {
      const gt = dashboard.greenTipApple || Model.loadGreenTipApple() || "";
      const bl = dashboard.bloomStartApple || Model.loadBloomStartApple() || "";
      const gtLabel = gt || "未設定";
      const blLabel = bl || "未設定";
      return `<span class="apple-risk-phenology-meta"><strong>予測の前提:</strong> 緑期 ${escapeHtml(gtLabel)} · 開花 ${escapeHtml(blLabel)} <button type="button" class="apple-risk-inline-settings" data-open-risk-settings>⚙ 設定</button></span>`;
    }
    if (dashboard.cropId === "nashi") {
      const host = dashboard.gymnosporangiumHostNearby;
      let hostLabel = "未設定（気象のみ）";
      if (host === true) hostLabel = "ビャクシンあり";
      if (host === false) hostLabel = "ビャクシンなし";
      return `<span class="apple-risk-phenology-meta"><strong>赤星:</strong> ${escapeHtml(hostLabel)} <button type="button" class="apple-risk-inline-settings" data-open-risk-settings>⚙ 設定</button></span>`;
    }
    return "";
  }

  function renderStages(dashboard) {
    return dashboard.growthStages
      .map((stage) => {
        const current = stage.id === dashboard.growthStageId;
        return `<button type="button" class="apple-risk-stage${current ? " is-current" : ""}" data-stage-id="${stage.id}"${
          current ? ' aria-current="step"' : ""
        }>${displayText(stage.label)}</button>`;
      })
      .join("");
  }

  function renderOnsetModelNote(disease) {
    const m = disease.onsetModel;
    if (!m) return "";
    if (m.type === "gdd") {
      return `<p class="apple-risk-fine-print model-note">【技術メモ】発病モデル（GDD・${m.implemented ? "接続済" : "未接続"}）基準 ${m.baseTempC}℃／閾値 ${m.thresholdGddDayC} 日℃ — ${displayText(m.note)}</p>`;
    }
    if (m.type === "duthie") {
      return `<p class="apple-risk-fine-print model-note">【技術メモ】Duthie モデル（${m.implemented ? "接続済" : "未接続"}）— ${displayText(m.note)}</p>`;
    }
    if (m.type === "gymnosporangium") {
      return `<p class="apple-risk-fine-print model-note">【技術メモ】赤星・宿主モデル（${m.implemented ? "接続済" : "未接続"}）— ${displayText(m.note)}</p>`;
    }
    if (m.type === "seasonal") {
      return `<p class="apple-risk-fine-print model-note">【技術メモ】季節×気象（${m.implemented ? "接続済" : "簡易"}）— ${displayText(m.note || "")}</p>`;
    }
    return `<p class="apple-risk-fine-print model-note">【技術メモ】感染モデル（${displayText(m.type)}）— ${displayText(m.note || "")}</p>`;
  }

  function renderWeatherNumericTable(dashboard) {
    const cols = Array.isArray(dashboard.weather5d) ? dashboard.weather5d : [];
    const marssoninaGddRow =
      dashboard.cropId === "apple" &&
      !isBloomUnsetForPrediction(dashboard) &&
      cols.some((c) => typeof c.marssoninaGddDayC === "number")
        ? (c) =>
            typeof c.marssoninaGddDayC === "number"
              ? `${Math.round(c.marssoninaGddDayC)}日℃`
              : "—"
        : null;
    const extraRowsHtml =
      marssoninaGddRow && dashboard.cropId === "apple"
        ? `<tr>
        <th scope="row">褐斑GDD</th>
        ${cols
          .map((c) =>
            typeof c.marssoninaGddDayC === "number"
              ? `<td>${Math.round(c.marssoninaGddDayC)}日℃</td>`
              : "<td>—</td>"
          )
          .join("")}
      </tr>`
        : "";
    const foot =
      dashboard.cropId === "apple" && isBloomUnsetForPrediction(dashboard)
        ? renderPhenologySettingsNudge(
            "開花始期が未設定のため、褐斑 GDD 積算行は数値表に表示していません。"
          )
        : "";
    return Sections.renderPomeNumericWeatherTable(cols, extraRowsHtml, foot);
  }

  function paintDashboard(dashboard) {
    lastRenderedDashboard = dashboard;
    const loc = dashboard.location;
    const stage =
      dashboard.growthStages.find((s) => s.id === dashboard.growthStageId)?.label ||
      "—";
    const cultivationLabel = Model.pomeCultivationLabel(dashboard.cultivationId);
    if (
      !selectedDiseaseId ||
      !dashboard.infectionByDisease.some((d) => d.id === selectedDiseaseId)
    ) {
      selectedDiseaseId = dashboard.infectionByDisease[0]?.id ?? null;
    }
  const isLive = dashboard.dataSource === "live";
    root.innerHTML = `
      <header class="orchard-risk-header apple-risk-header">
        ${Chrome.renderHeaderBar({
          title: PAGE.title || `${dashboard.cropLabel}病害リスク予報`,
          cropId: pageCropId(),
          settingsBtnId: "apple-risk-settings-btn",
        })}
        ${renderStatusBanner(dashboard)}
        <div class="orchard-risk-meta apple-risk-meta">
          ${renderVarietyDisplay(dashboard)}
          ${
            typeof OrchardRiskLocationUI !== "undefined"
              ? OrchardRiskLocationUI.metaLocationHtml()
              : `<span><strong>地点:</strong> ${escapeHtml(loc.label || `${loc.prefecture} ${loc.municipality}`)}</span>`
          }
          ${renderPhenologyMetaChip(dashboard)}
          <span><strong>栽培方式:</strong> ${escapeHtml(cultivationLabel)}</span>
          <span class="apple-risk-stage-emphasis"><strong>現在の生育ステージ:</strong> ${escapeHtml(stage)}</span>
          <span><strong>更新:</strong> ${escapeHtml(dashboard.updatedAt)}（JST）${
            dashboard.dataSourceLabel
              ? ` · ${escapeHtml(dashboard.dataSourceLabel)}`
              : ""
          }</span>
          ${
            dashboard.dataSource === "live" && dashboard.varietyFactor != null && dashboard.varietyFactor !== 1
              ? `<span><strong>品種係数（基準）:</strong> ×${Number(dashboard.varietyFactor).toFixed(2)}</span>`
              : ""
          }
        </div>
        <div class="apple-risk-header-stages" aria-labelledby="stage-heading">
          <h2 id="stage-heading" class="apple-risk-header-stages-title">生育ステージ</h2>
          <p class="apple-risk-fine-print apple-risk-header-stages-lead">いまの時期に合わせて、生育ステージを選択してください。選び直すと、下の感染・発病の目安が更新されます。</p>
          <div class="apple-risk-stages" id="apple-risk-stages">${renderStages(dashboard)}</div>
        </div>
      </header>

      ${Sections.renderInfectionSection({
        matrix: infectionMatrixFromDashboard(dashboard),
        selectedDiseaseId,
        isLive,
        footnotesHtml: renderInfectionPhenologyFootnotes(dashboard),
        cellHtml: (d) => renderRiskPill(d.level),
      })}

      <section class="orchard-risk-section apple-risk-section" aria-labelledby="onset-heading">
        <h2 id="onset-heading">発病の目安</h2>
        <p class="apple-risk-section-lead">${displayText(onsetLeadText(dashboard))}</p>
        <div class="apple-risk-onset-list">${renderOnset(dashboard)}</div>
      </section>

      ${Sections.renderWeatherSection({
        weather5d: dashboard.weather5d,
        isLive,
        numericTableHtml: renderWeatherNumericTable(dashboard),
        toggles: chartToggles,
      })}

      ${Sections.renderDeepSection({
        tips: detailTips(dashboard),
        isLive,
      })}
    `;

    paintDiseaseDetailPanel(dashboard);

    document
      .getElementById("apple-risk-settings-btn")
      ?.addEventListener("click", openSettingsModal);

    Sections.bindInfectionDiseasePick(root, (id) => {
      selectedDiseaseId = id;
      Sections.highlightInfectionRow(root, id);
      paintDiseaseDetailPanel(lastRenderedDashboard || dashboard);
    });

    Sections.bindChartToggles(root, chartToggles, () => {
      if (lastRenderedDashboard) {
        paintDashboard(lastRenderedDashboard);
      }
    });
    Sections.bindOnsetDetails(root);

    root.querySelectorAll(".apple-risk-stage").forEach((btn) => {
      btn.addEventListener("click", () => {
        if (isRefreshInFlight()) return;
        const id = btn.getAttribute("data-stage-id");
        Model.saveGrowthStageId(dashboard.cropId, id);
        refreshDashboard(dashboard.cropId);
      });
    });

  }

  function render(dashboard) {
    const safeDashboard = {
      ...dashboard,
      liveFetchInProgress: Boolean(dashboard.liveFetchInProgress),
    };
    try {
      paintDashboard(safeDashboard);
    } catch (err) {
      const message = err instanceof Error ? err.message : String(err);
      try {
        paintDashboard({
          ...Model.buildDashboard(dashboard.cropId || pageCropId()),
          liveFetchInProgress: false,
          fetchError: `画面描画エラー: ${message}`,
        });
      } catch {
        root.innerHTML =
          '<p class="apple-risk-fetch-error" role="alert">画面を更新できませんでした。再読み込みしてください。</p>';
      }
    }
  }

  let refreshSeq = 0;
  let refreshAbort = null;
  let phenologyRefreshTimer = null;
  let lastRenderedDashboard = null;
  const LIVE_FETCH_TIMEOUT_MS = Chrome.COPY.liveFetchTimeoutMs;

  function isRefreshInFlight() {
    return root.getAttribute("aria-busy") === "true";
  }

  function schedulePhenologyRefresh(cropId) {
    window.clearTimeout(phenologyRefreshTimer);
    phenologyRefreshTimer = window.setTimeout(() => {
      refreshDashboard(cropId);
    }, 400);
  }

  async function refreshDashboard(cropId = pageCropId()) {
    const seq = ++refreshSeq;
    window.clearTimeout(phenologyRefreshTimer);
    if (refreshAbort) {
      refreshAbort.abort();
    }
    refreshAbort = new AbortController();
    const { signal } = refreshAbort;
    const timeoutId = Chrome.armLiveFetchTimeout(refreshAbort, LIVE_FETCH_TIMEOUT_MS);

    root.setAttribute("aria-busy", "true");

    const refreshPlaceholder =
      lastRenderedDashboard && lastRenderedDashboard.cropId === cropId
        ? { ...lastRenderedDashboard, liveFetchInProgress: true, fetchError: null }
        : { ...Model.buildDashboard(cropId), liveFetchInProgress: true, fetchError: null };
    if (seq === refreshSeq) {
      render(refreshPlaceholder);
    }

    try {
      const dashboard = await Model.buildDashboardLive(
        cropId,
        (partial) => {
          if (seq !== refreshSeq) return;
          render({ ...partial, liveFetchInProgress: false });
        },
        { signal }
      );
      if (seq !== refreshSeq) return;
      render({ ...dashboard, liveFetchInProgress: false });
    } catch (err) {
      if (seq !== refreshSeq) {
        return;
      }
      if (err?.name === "AbortError") {
        render({
          ...(lastRenderedDashboard && lastRenderedDashboard.cropId === cropId
            ? lastRenderedDashboard
            : Model.buildDashboard(cropId)),
          liveFetchInProgress: false,
          fetchError: Chrome.COPY.liveFetchTimeoutMessage,
        });
        return;
      }
      render({
        ...Model.buildDashboard(cropId),
        liveFetchInProgress: false,
        fetchError: err instanceof Error ? err.message : String(err),
      });
    } finally {
      window.clearTimeout(timeoutId);
      if (seq === refreshSeq) {
        root.removeAttribute("aria-busy");
      }
    }
  }

  function fillSelectOptions(selectEl, options, selected) {
    if (!selectEl) return;
    selectEl.innerHTML = options
      .map(
        (v) =>
          `<option value="${escapeHtml(v)}"${v === selected ? " selected" : ""}>${displayText(v)}</option>`
      )
      .join("");
  }

  function fillCultivationRadios(selectedId) {
    const host = document.getElementById("pome-cultivation-radios");
    if (!host || !Array.isArray(Model.POME_CULTIVATION)) return;
    host.innerHTML = Model.POME_CULTIVATION.map(
      (opt) =>
        `<label class="apple-risk-cultivation-option"><input type="radio" name="pomeCultivation" value="${escapeHtml(opt.id)}"${opt.id === selectedId ? " checked" : ""}><span>${displayText(opt.label)}</span></label>`
    ).join("");
  }

  function fillModalPhenology(dashboard) {
    const host = document.getElementById("apple-risk-modal-phenology");
    if (!host) return;
    if (pageCropId() === "apple") {
      host.innerHTML = renderBloomStartField(dashboard);
    } else {
      host.innerHTML = renderGymnosporangiumHostField(dashboard);
    }
  }

  function savePhenologyFromModal() {
    if (pageCropId() === "apple") {
      const gtInput = document.getElementById("apple-risk-green-tip");
      if (gtInput) {
        const v = gtInput.value.trim();
        if (v) Model.saveGreenTipApple(v);
        else Model.clearGreenTipApple();
      }
      const bloomInput = document.getElementById("apple-risk-bloom-start");
      if (bloomInput) {
        const v = bloomInput.value.trim();
        if (v) Model.saveBloomStartApple(v);
        else Model.clearBloomStartApple();
      }
      const scab = modal?.querySelector('input[name="apple-risk-scab-inoculum"]:checked');
      if (scab) Model.saveScabInoculumApple(scab.value);
    } else {
      const gym = modal?.querySelector('input[name="apple-risk-gymno-host"]:checked');
      if (gym) {
        const v = gym.value;
        if (v === "1") Model.saveGymnosporangiumHostNashi(true);
        else if (v === "0") Model.saveGymnosporangiumHostNashi(false);
        else Model.saveGymnosporangiumHostNashi(null);
      }
    }
  }

  function openSettingsModal() {
    const pome = Model.loadPomeSettings();
    const locHost = document.getElementById("orchard-risk-location-settings");
    if (locHost && typeof OrchardRiskLocationUI !== "undefined") {
      locHost.innerHTML = OrchardRiskLocationUI.settingsBlockHtml();
    }
    const dash = lastRenderedDashboard || Model.buildDashboard(pageCropId());
    fillModalPhenology(dash);
    const appleSelect = document.getElementById("pome-apple-variety");
    const nashiSelect = document.getElementById("pome-nashi-variety");
    if (appleSelect) {
      fillSelectOptions(appleSelect, Model.POME_APPLE_VARIETIES, pome.appleVariety);
    }
    if (nashiSelect) {
      fillSelectOptions(nashiSelect, Model.POME_NASHI_VARIETIES, pome.nashiVariety);
    }
    fillCultivationRadios(pome.cultivationId);
    modal?.classList.remove("hidden");
  }

  function closeSettingsModal() {
    modal?.classList.add("hidden");
  }

  function saveSettingsFromModal() {
    const cultivationId =
      document.querySelector('input[name="pomeCultivation"]:checked')?.value ||
      Model.POME_CULTIVATION[0]?.id ||
      "open";
    const pomePatch = { cultivationId };
    const appleSelect = document.getElementById("pome-apple-variety");
    const nashiSelect = document.getElementById("pome-nashi-variety");
    if (appleSelect) {
      pomePatch.appleVariety = appleSelect.value;
    }
    if (nashiSelect) {
      pomePatch.nashiVariety = nashiSelect.value;
    }
    Model.savePomeSettings(pomePatch);
    savePhenologyFromModal();
    closeSettingsModal();
    refreshDashboard(pageCropId());
  }

  const portalLoc = Model.tryLoadPortalLocation();
  if (portalLoc && Model.loadLocation().source === "demo") {
    Model.saveSharedLocation(portalLoc.lat, portalLoc.lon, portalLoc.label);
  }

  root?.addEventListener("click", (e) => {
    if (e.target.closest("[data-open-risk-settings]")) {
      e.preventDefault();
      openSettingsModal();
    }
  });

  modal?.addEventListener("click", (e) => {
    if (e.target.id === "apple-risk-green-tip-clear") {
      const input = document.getElementById("apple-risk-green-tip");
      if (input) input.value = "";
    }
    if (e.target.id === "apple-risk-bloom-clear") {
      const input = document.getElementById("apple-risk-bloom-start");
      if (input) input.value = "";
    }
  });

  if (stageSelect) {
    const cropId = pageCropId();
    Model.GROWTH_STAGES.forEach((s) => {
      const opt = document.createElement("option");
      opt.value = s.id;
      opt.textContent = s.label;
      if (s.id === Model.loadGrowthStageId(cropId)) opt.selected = true;
      stageSelect.appendChild(opt);
    });
    stageSelect.addEventListener("change", () => {
      Model.saveGrowthStageId(cropId, stageSelect.value);
      refreshDashboard(cropId);
    });
  }

  modalBackdrop?.addEventListener("click", closeSettingsModal);
  modalCancel?.addEventListener("click", closeSettingsModal);
  modalSave?.addEventListener("click", () => {
    saveSettingsFromModal();
  });

  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape") closeSettingsModal();
  });

  Model.saveCropId(pageCropId());
  refreshDashboard(pageCropId());
});
