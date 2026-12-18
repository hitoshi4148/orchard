document.addEventListener("DOMContentLoaded", () => {
  const Chrome = window.OrchardRiskChrome;
  const Sections = window.OrchardRiskSections;
  const PAGE = Chrome.pageConfig();
  const escapeHtml = Chrome.escapeHtml;
  const displayText = Chrome.displayText;
  const demoSuffix = Chrome.sectionTitleSuffix;

  const root = document.getElementById("peach-risk-root");
  let selectedDiseaseId = PeachRiskModel.DISEASE_ORDER[0];
  const chartToggles = { ...Sections.DEFAULT_TOGGLES };

  function riskPill(level) {
    return Chrome.riskPill(level, PeachRiskModel.RISK);
  }

  function onsetCardBadge(state, item) {
    if (!state.isLive) {
      return ` ${Chrome.demoBadge()}`;
    }
    if (item.insufficient) {
      return item.isDemo
        ? ' <span class="peach-risk-demo-badge">モデル未接続</span>'
        : "";
    }
    if (item.liveData && !item.isDemo && item.modelStatus === "gdd") {
      return ' <span class="peach-risk-onset-gdd-badge">GDD目安</span>';
    }
    if (item.liveData && !item.isDemo) {
      return ' <span class="peach-risk-onset-live-badge">潜伏期目安</span>';
    }
    if (item.isDemo) {
      return ' <span class="peach-risk-demo-badge">モデル未接続</span>';
    }
    return "";
  }

  function renderOnset(state) {
    const infectionDt =
      state.isLive && !state.onset?.every((o) => o.insufficient)
        ? "感染危険ピーク（目安）"
        : "感染が想定された時期";
    const cards = state.onset
      .map((item) => {
        if (item.insufficient) {
          const detail = item.basis
            ? Sections.renderOnsetDetail(
                item.diseaseId || item.diseaseName,
                `<p class="orchard-risk-onset-detail-note">${displayText(Sections.readableOnsetNote(item.basis))}</p>`
              )
            : "";
          return `<article class="peach-onset-card peach-onset-card--na">
            <h3>${displayText(item.diseaseName)}${onsetCardBadge(state, item)}</h3>
            <p class="peach-onset-insufficient">予測データ不足</p>
            ${detail}
          </article>`;
        }
        const confLevel =
          item.confidence === "高" ? "high" : item.confidence === "中" ? "medium" : "low";
        const infectionLabel =
          state.isLive && item.liveData ? "感染危険ピーク（目安）" : infectionDt;
        return `<article class="peach-onset-card">
          <h3>${displayText(item.diseaseName)}${onsetCardBadge(state, item)}</h3>
          <dl class="peach-risk-dl peach-onset-dl">
            <dt>${displayText(infectionLabel)}</dt><dd>${displayText(item.infectionWindow)}</dd>
            <dt>発病時期（推定）</dt><dd>${displayText(item.onsetWindow)}</dd>
            <dt>確度</dt><dd>${riskPill(confLevel)} <span class="peach-muted">（感染危険度とは別）</span></dd>
          </dl>
          ${Sections.renderOnsetDetail(
            item.diseaseId || item.diseaseName,
            `${
              item.gddSinceInfectionDayC != null
                ? `<dl class="orchard-risk-onset-detail-dl"><dt>簡易積算（感染日以降）</dt><dd>${displayText(String(item.gddSinceInfectionDayC))} 日℃</dd></dl>`
                : ""
            }${
              item.basis
                ? `<p class="orchard-risk-onset-detail-note">${displayText(Sections.readableOnsetNote(item.basis))}</p>`
                : ""
            }`
          )}
        </article>`;
      })
      .join("");

    const highlights = [2, 3, 7, 8, 12, 15, 16, 19];
    const segs = Array.from({ length: state.onsetTimelineDays }, (_, i) => {
      const day = i + 1;
      const on = highlights.includes(day);
      return `<span class="peach-timeline-seg${on ? " has-event" : ""}">${day % 5 === 0 ? day : ""}</span>`;
    }).join("");

    return `<section class="orchard-risk-section peach-risk-panel peach-risk-panel--focus" aria-labelledby="onset-heading">
      <h2 id="onset-heading" class="peach-risk-panel-title">発病の目安${state.isLive ? "" : "（参考表示）"}</h2>
      <p class="peach-risk-lead">${state.isLive ? "感染危険ピーク日と文献ベースの潜伏期／簡易 GDD による目安です。詳しい根拠は各カードの「詳細」で確認できます。" : "地点未設定時は表示例です。詳しい根拠は各カードの「詳細」で確認できます。"}</p>
      <div class="peach-onset-grid">${cards}</div>
      ${state.isLive ? "" : `<div class="peach-timeline" aria-label="20日間タイムライン（表示例）">
        <div class="peach-timeline-bar">${segs}</div>
        <p class="peach-muted">黄: 発病ウィンドウの重なりイメージ（表示例）</p>
      </div>`}
    </section>`;
  }

  function renderStageGuide(state) {
    const guideRows = state.stageDiseaseGuide
      .map(
        (g) => `<tr>
        <th scope="row">${displayText(g.stage)}</th>
        <td>${displayText(g.diseases.join("、"))}</td>
        <td class="peach-muted">${displayText(g.note)}</td>
      </tr>`
      )
      .join("");

    const calCells = state.annualCalendar
      .map(
        (m) => `<div class="peach-annual-cell">
        <strong>${displayText(m.label)}</strong>
        <span>${displayText(m.focus)}</span>
      </div>`
      )
      .join("");

    return `<details class="peach-risk-rationale-block">
      <summary class="peach-risk-rationale-summary">生育ステージと病害の関係（目安）</summary>
      <p class="peach-muted">地域・品種・栽培方式で調整できる構造を想定した初期ガイドです。</p>
      <div class="peach-risk-table-wrap">
        <table class="peach-risk-table">
          <thead><tr><th>時期</th><th>注意病害</th><th>備考</th></tr></thead>
          <tbody>${guideRows}</tbody>
        </table>
      </div>
      <h3 class="peach-subheading">年間カレンダー（簡易）</h3>
      <div class="peach-annual-grid">${calCells}</div>
    </details>`;
  }

  function renderGrowthStages(state) {
    const currentId = state.settings.growthStageId;
    const buttons = PeachRiskModel.GROWTH_STAGES.map((stage) => {
      const current = stage.id === currentId;
      return `<button type="button" class="peach-risk-stage${
        current ? " is-current" : ""
      }" data-stage-id="${escapeHtml(stage.id)}"${
        current ? ' aria-current="step"' : ""
      }>${displayText(stage.label)}</button>`;
    }).join("");
    return `<div class="peach-risk-header-stages" aria-labelledby="peach-stage-heading">
      <h2 id="peach-stage-heading" class="peach-risk-header-stages-title">生育ステージ</h2>
      <p class="peach-muted peach-risk-stages-lead">いまの時期に合わせて選ぶと、黒星・灰星・せん孔などの係数が変わります。選択を変えると予報を再取得します。</p>
      <div class="peach-risk-stages" role="group" aria-label="生育ステージ">${buttons}</div>
    </div>`;
  }

  function bindStageButtons() {
    root.querySelectorAll(".peach-risk-stage").forEach((btn) => {
      btn.addEventListener("click", () => {
        const id = btn.getAttribute("data-stage-id");
        if (!id) return;
        PeachRiskModel.saveGrowthStageId(id);
        queueMicrotask(() => render());
      });
    });
  }

  let renderSeq = 0;
  let renderAbort = null;
  let lastPaintedState = null;

  function paintState(state) {
    lastPaintedState = OrchardRiskPerennialUi.paintPerennialCropPage({
      root,
      Chrome,
      Sections,
      state,
      Model: PeachRiskModel,
      PAGE,
      cropId: "peach",
      chartToggles,
      selectedDiseaseId,
      settingsBtnId: "peach-risk-settings-btn",
      renderGrowthStages,
      renderOnset,
      stageGuideHtml: renderStageGuide,
      headerExtrasBeforeMeta: (merged) =>
        merged.isLive && merged.priorYearInfectionNote
          ? `<p class="orchard-risk-note peach-prior-year-note" role="status">${displayText(merged.priorYearInfectionNote)}</p>`
          : "",
      headerMetaHtml: (merged) => `
          ${
            typeof OrchardRiskLocationUI !== "undefined"
              ? OrchardRiskLocationUI.metaLocationHtml()
              : `<span><strong>地点:</strong> ${escapeHtml(merged.settings.locationLabel)}</span>`
          }
          <span><strong>品種:</strong> ${escapeHtml(merged.settings.variety)}${
            merged.isLive && merged.varietyFactor != null && merged.varietyFactor !== 1
              ? `（基準係数 ×${Number(merged.varietyFactor).toFixed(2)}）`
              : ""
          }</span>
          <span><strong>栽培方式:</strong> ${escapeHtml(merged.cultivationLabel)}</span>
          <span><strong>生育:</strong> ${escapeHtml(merged.stageLabel)}</span>
          <span><strong>昨年発生:</strong> ${escapeHtml(merged.priorYearLabel)}</span>
          <span><strong>更新:</strong> ${escapeHtml(merged.updatedAt)}（表示時刻・JST）${
            merged.dataSourceLabel ? ` · ${escapeHtml(merged.dataSourceLabel)}` : ""
          }</span>`,
      onPickDisease: (id) => {
        selectedDiseaseId = id;
        queueMicrotask(() => render());
      },
      onChartToggle: () => {
        if (lastPaintedState) paintState(lastPaintedState);
      },
    });
    selectedDiseaseId = lastPaintedState.selectedDiseaseId;
    bindStageButtons();
  }

  async function render() {
    const seq = ++renderSeq;
    if (renderAbort) {
      renderAbort.abort();
    }
    renderAbort = new AbortController();
    const { signal } = renderAbort;
    const timeoutId = Chrome.armLiveFetchTimeout(renderAbort);

    const placeholder =
      lastPaintedState
        ? { ...lastPaintedState, liveFetchInProgress: true }
        : {
            ...PeachRiskModel.buildViewState(selectedDiseaseId),
            liveFetchInProgress: true,
          };
    if (seq === renderSeq) {
      try {
        paintState(placeholder);
      } catch {
        root.innerHTML = Chrome.renderFetchingLoader();
      }
    }

    try {
      const state = await PeachRiskModel.buildViewStateLive(
        selectedDiseaseId,
        { signal }
      );
      if (seq !== renderSeq) return;
      paintState(state);
    } catch (err) {
      if (seq !== renderSeq) return;
      if (Chrome.isLiveFetchTimeout(err)) {
        paintState({
          ...PeachRiskModel.buildViewState(selectedDiseaseId),
          fetchError: Chrome.COPY.liveFetchTimeoutMessage,
        });
        return;
      }
      if (err?.name === "AbortError") return;
      try {
        paintState({
          ...PeachRiskModel.buildViewState(selectedDiseaseId),
          fetchError: err instanceof Error ? err.message : String(err),
        });
      } catch (paintErr) {
        root.innerHTML = `<p class="peach-risk-error" role="alert">${escapeHtml(
          paintErr instanceof Error ? paintErr.message : String(paintErr)
        )}</p>`;
      }
    } finally {
      window.clearTimeout(timeoutId);
    }
  }

  const settingsModal = document.getElementById("peach-risk-settings-modal");
  const settingsBackdrop = document.getElementById("peach-risk-modal-backdrop");

  function openPeachSettingsModal() {
    const s = PeachRiskModel.loadSettings();
    const locHost = document.getElementById("orchard-risk-location-settings");
    if (locHost && typeof OrchardRiskLocationUI !== "undefined") {
      locHost.innerHTML = OrchardRiskLocationUI.settingsBlockHtml();
    }
    document.getElementById("peach-variety").innerHTML = PeachRiskModel.VARIETIES.map(
      (v) =>
        `<option value="${escapeHtml(v)}"${v === s.variety ? " selected" : ""}>${displayText(v)}</option>`
    ).join("");
    document.getElementById("peach-cultivation-radios").innerHTML = (
      PeachRiskModel.CULTIVATION || []
    )
      .map(
        (opt) =>
          `<label class="peach-risk-cultivation-option"><input type="radio" name="peachCultivation" value="${escapeHtml(opt.id)}"${opt.id === s.cultivationId ? " checked" : ""}><span>${displayText(opt.label)}</span></label>`
      )
      .join("");
    document.getElementById("peach-growth-stage").innerHTML =
      PeachRiskModel.GROWTH_STAGES.map(
        (st) =>
          `<option value="${escapeHtml(st.id)}"${st.id === s.growthStageId ? " selected" : ""}>${displayText(st.label)}</option>`
      ).join("");
    document.getElementById("peach-prior-year-radios").innerHTML = (
      PeachRiskModel.PRIOR_YEAR_STATUS || []
    )
      .map((opt) => {
        const checked =
          opt.id === s.priorYearStatusId ||
          (!s.priorYearStatusId && opt.id === "");
        return `<label class="peach-risk-cultivation-option"><input type="radio" name="peachPriorYear" value="${escapeHtml(opt.id)}"${checked ? " checked" : ""}><span>${displayText(opt.label)}</span></label>`;
      })
      .join("");
    settingsModal?.classList.remove("hidden");
  }

  function closePeachSettingsModal() {
    settingsModal?.classList.add("hidden");
  }

  function savePeachSettings() {
    const prev = PeachRiskModel.loadSettings();
    PeachRiskModel.saveSettings({
      variety: document.getElementById("peach-variety").value,
      cultivationId:
        document.querySelector('input[name="peachCultivation"]:checked')?.value ||
        "unspecified",
      growthStageId:
        document.getElementById("peach-growth-stage")?.value || prev.growthStageId,
      priorYearStatusId:
        document.querySelector('input[name="peachPriorYear"]:checked')?.value ?? "",
    });
    closePeachSettingsModal();
    render();
  }

  document.addEventListener("click", (e) => {
    if (e.target.id === "peach-risk-settings-btn") {
      openPeachSettingsModal();
    }
  });
  document.getElementById("peach-settings-save")?.addEventListener("click", savePeachSettings);
  document.getElementById("peach-settings-cancel")?.addEventListener("click", closePeachSettingsModal);
  settingsBackdrop?.addEventListener("click", closePeachSettingsModal);

  render();
});
