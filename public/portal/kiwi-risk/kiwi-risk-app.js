document.addEventListener("DOMContentLoaded", () => {
  const Chrome = window.OrchardRiskChrome;
  const Sections = window.OrchardRiskSections;
  const PAGE = Chrome.pageConfig();
  const escapeHtml = Chrome.escapeHtml;
  const displayText = Chrome.displayText;
  const demoSuffix = Chrome.sectionTitleSuffix;

  const root = document.getElementById("kiwi-risk-root");
  let selectedDiseaseId = KiwiRiskModel.DISEASE_ORDER[0];
  const chartToggles = { ...Sections.DEFAULT_TOGGLES };

  function riskPill(level) {
    return Chrome.riskPill(level, KiwiRiskModel.RISK);
  }

  function onsetCardBadge(state, item) {
    if (!state.isLive) {
      return ` ${Chrome.demoBadge()}`;
    }
    if (item.insufficient) {
      return item.isDemo
        ? ' <span class="kiwi-risk-demo-badge">モデル未接続</span>'
        : "";
    }
    if (item.liveData && !item.isDemo && item.modelStatus === "gdd") {
      return ' <span class="kiwi-risk-onset-gdd-badge">GDD目安</span>';
    }
    if (item.liveData && !item.isDemo) {
      return ' <span class="kiwi-risk-onset-live-badge">潜伏期目安</span>';
    }
    if (item.isDemo) {
      return ' <span class="kiwi-risk-demo-badge">モデル未接続</span>';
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
          return `<article class="kiwi-onset-card kiwi-onset-card--na">
            <h3>${displayText(item.diseaseName)}${onsetCardBadge(state, item)}</h3>
            <p class="kiwi-onset-insufficient">予測データ不足</p>
            ${detail}
          </article>`;
        }
        const confLevel =
          item.confidence === "高" ? "high" : item.confidence === "中" ? "medium" : "low";
        const infectionLabel =
          state.isLive && item.liveData ? "感染危険ピーク（目安）" : infectionDt;
        return `<article class="kiwi-onset-card">
          <h3>${displayText(item.diseaseName)}${onsetCardBadge(state, item)}</h3>
          <dl class="kiwi-risk-dl kiwi-onset-dl">
            <dt>${displayText(infectionLabel)}</dt><dd>${displayText(item.infectionWindow)}</dd>
            <dt>発病時期（推定）</dt><dd>${displayText(item.onsetWindow)}</dd>
            <dt>確度</dt><dd>${riskPill(confLevel)} <span class="kiwi-muted">（感染危険度とは別）</span></dd>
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
      return `<span class="kiwi-timeline-seg${on ? " has-event" : ""}">${day % 5 === 0 ? day : ""}</span>`;
    }).join("");

    return `<section class="orchard-risk-section kiwi-risk-panel kiwi-risk-panel--focus" aria-labelledby="onset-heading">
      <h2 id="onset-heading" class="kiwi-risk-panel-title">発病の目安${state.isLive ? "" : "（参考表示）"}</h2>
      <p class="kiwi-risk-lead">${state.isLive ? "感染危険ピーク日と文献ベースの潜伏期／簡易 GDD による目安です。詳しい根拠は各カードの「詳細」で確認できます。" : "地点未設定時は表示例です。詳しい根拠は各カードの「詳細」で確認できます。"}</p>
      <div class="kiwi-onset-grid">${cards}</div>
      ${state.isLive ? "" : `<div class="kiwi-timeline" aria-label="20日間タイムライン（表示例）">
        <div class="kiwi-timeline-bar">${segs}</div>
        <p class="kiwi-muted">黄: 発病ウィンドウの重なりイメージ（表示例）</p>
      </div>`}
    </section>`;
  }

  function renderStageGuide(state) {
    const guideRows = state.stageDiseaseGuide
      .map(
        (g) => `<tr>
        <th scope="row">${displayText(g.stage)}</th>
        <td>${displayText(g.diseases.join("、"))}</td>
        <td class="kiwi-muted">${displayText(g.note)}</td>
      </tr>`
      )
      .join("");

    const calCells = state.annualCalendar
      .map(
        (m) => `<div class="kiwi-annual-cell">
        <strong>${displayText(m.label)}</strong>
        <span>${displayText(m.focus)}</span>
      </div>`
      )
      .join("");

    return `<details class="kiwi-risk-rationale-block">
      <summary class="kiwi-risk-rationale-summary">生育ステージと病害の関係（目安）</summary>
      <p class="kiwi-muted">地域・品種・栽培方式で調整できる構造を想定した初期ガイドです。</p>
      <div class="kiwi-risk-table-wrap">
        <table class="kiwi-risk-table">
          <thead><tr><th>時期</th><th>注意病害</th><th>備考</th></tr></thead>
          <tbody>${guideRows}</tbody>
        </table>
      </div>
      <h3 class="kiwi-subheading">年間カレンダー（簡易）</h3>
      <div class="kiwi-annual-grid">${calCells}</div>
    </details>`;
  }

  function renderGrowthStages(state) {
    const currentId = state.settings.growthStageId;
    const buttons = KiwiRiskModel.GROWTH_STAGES.map((stage) => {
      const current = stage.id === currentId;
      return `<button type="button" class="kiwi-risk-stage${
        current ? " is-current" : ""
      }" data-stage-id="${escapeHtml(stage.id)}"${
        current ? ' aria-current="step"' : ""
      }>${displayText(stage.label)}</button>`;
    }).join("");
    return `<div class="kiwi-risk-header-stages" aria-labelledby="kiwi-stage-heading">
      <h2 id="kiwi-stage-heading" class="kiwi-risk-header-stages-title">生育ステージ</h2>
      <p class="kiwi-muted kiwi-risk-stages-lead">いまの時期に合わせて選ぶと、黒星・灰星・せん孔などの係数が変わります。選択を変えると予報を再取得します。</p>
      <div class="kiwi-risk-stages" role="group" aria-label="生育ステージ">${buttons}</div>
    </div>`;
  }

  function bindStageButtons() {
    root.querySelectorAll(".kiwi-risk-stage").forEach((btn) => {
      btn.addEventListener("click", () => {
        const id = btn.getAttribute("data-stage-id");
        if (!id) return;
        KiwiRiskModel.saveGrowthStageId(id);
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
      Model: KiwiRiskModel,
      PAGE,
      cropId: "kiwi",
      chartToggles,
      selectedDiseaseId,
      settingsBtnId: "kiwi-risk-settings-btn",
      renderGrowthStages,
      renderOnset,
      stageGuideHtml: renderStageGuide,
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
            ...KiwiRiskModel.buildViewState(selectedDiseaseId),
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
      const state = await KiwiRiskModel.buildViewStateLive(
        selectedDiseaseId,
        { signal }
      );
      if (seq !== renderSeq) return;
      paintState(state);
    } catch (err) {
      if (seq !== renderSeq) return;
      if (Chrome.isLiveFetchTimeout(err)) {
        paintState({
          ...KiwiRiskModel.buildViewState(selectedDiseaseId),
          fetchError: Chrome.COPY.liveFetchTimeoutMessage,
        });
        return;
      }
      if (err?.name === "AbortError") return;
      try {
        paintState({
          ...KiwiRiskModel.buildViewState(selectedDiseaseId),
          fetchError: err instanceof Error ? err.message : String(err),
        });
      } catch (paintErr) {
        root.innerHTML = `<p class="kiwi-risk-error" role="alert">${escapeHtml(
          paintErr instanceof Error ? paintErr.message : String(paintErr)
        )}</p>`;
      }
    } finally {
      window.clearTimeout(timeoutId);
    }
  }

  const settingsModal = document.getElementById("kiwi-risk-settings-modal");
  const settingsBackdrop = document.getElementById("kiwi-risk-modal-backdrop");

  function openkiwiSettingsModal() {
    const s = KiwiRiskModel.loadSettings();
    const locHost = document.getElementById("orchard-risk-location-settings");
    if (locHost && typeof OrchardRiskLocationUI !== "undefined") {
      locHost.innerHTML = OrchardRiskLocationUI.settingsBlockHtml();
    }
    document.getElementById("kiwi-variety").innerHTML = KiwiRiskModel.VARIETIES.map(
      (v) =>
        `<option value="${escapeHtml(v)}"${v === s.variety ? " selected" : ""}>${displayText(v)}</option>`
    ).join("");
    document.getElementById("kiwi-cultivation-radios").innerHTML = (
      KiwiRiskModel.CULTIVATION || []
    )
      .map(
        (opt) =>
          `<label class="kiwi-risk-cultivation-option"><input type="radio" name="kiwiCultivation" value="${escapeHtml(opt.id)}"${opt.id === s.cultivationId ? " checked" : ""}><span>${displayText(opt.label)}</span></label>`
      )
      .join("");
    document.getElementById("kiwi-growth-stage").innerHTML =
      KiwiRiskModel.GROWTH_STAGES.map(
        (st) =>
          `<option value="${escapeHtml(st.id)}"${st.id === s.growthStageId ? " selected" : ""}>${displayText(st.label)}</option>`
      ).join("");
    settingsModal?.classList.remove("hidden");
  }

  function closekiwiSettingsModal() {
    settingsModal?.classList.add("hidden");
  }

  function savekiwiSettings() {
    const prev = KiwiRiskModel.loadSettings();
    KiwiRiskModel.saveSettings({
      variety: document.getElementById("kiwi-variety").value,
      cultivationId:
        document.querySelector('input[name="kiwiCultivation"]:checked')?.value ||
        "unspecified",
      growthStageId:
        document.getElementById("kiwi-growth-stage")?.value || prev.growthStageId,
    });
    closekiwiSettingsModal();
    render();
  }

  document.addEventListener("click", (e) => {
    if (e.target.id === "kiwi-risk-settings-btn") {
      openkiwiSettingsModal();
    }
  });
  document.getElementById("kiwi-settings-save")?.addEventListener("click", savekiwiSettings);
  document.getElementById("kiwi-settings-cancel")?.addEventListener("click", closekiwiSettingsModal);
  settingsBackdrop?.addEventListener("click", closekiwiSettingsModal);

  render();
});
