document.addEventListener("DOMContentLoaded", () => {
  const Chrome = window.OrchardRiskChrome;
  const Sections = window.OrchardRiskSections;
  const PAGE = Chrome.pageConfig();
  const escapeHtml = Chrome.escapeHtml;
  const displayText = Chrome.displayText;
  const demoSuffix = Chrome.sectionTitleSuffix;

  const root = document.getElementById("grape-risk-root");
  let selectedDiseaseId = GrapeRiskModel.DISEASE_ORDER[0];
  const chartToggles = { ...Sections.DEFAULT_TOGGLES };

  function riskPill(level) {
    return Chrome.riskPill(level, GrapeRiskModel.RISK);
  }

  function onsetCardBadge(state, item) {
    if (!state.isLive) {
      return ` ${Chrome.demoBadge()}`;
    }
    if (item.insufficient) {
      return item.isDemo
        ? ' <span class="grape-risk-demo-badge">モデル未接続</span>'
        : "";
    }
    if (item.liveData && !item.isDemo && item.modelStatus === "gdd") {
      return ' <span class="grape-risk-onset-gdd-badge">GDD目安</span>';
    }
    if (item.liveData && !item.isDemo) {
      return ' <span class="grape-risk-onset-live-badge">潜伏期目安</span>';
    }
    if (item.isDemo) {
      return ' <span class="grape-risk-demo-badge">モデル未接続</span>';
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
          return `<article class="grape-onset-card grape-onset-card--na">
            <h3>${displayText(item.diseaseName)}${onsetCardBadge(state, item)}</h3>
            <p class="grape-onset-insufficient">予測データ不足</p>
            ${detail}
          </article>`;
        }
        const confLevel =
          item.confidence === "高"
            ? "high"
            : item.confidence === "中"
              ? "medium"
              : "low";
        const infectionLabel =
          state.isLive && item.liveData ? "感染危険ピーク（目安）" : infectionDt;
        return `<article class="grape-onset-card">
          <h3>${displayText(item.diseaseName)}${onsetCardBadge(state, item)}</h3>
          <dl class="grape-risk-dl grape-onset-dl">
            <dt>${displayText(infectionLabel)}</dt><dd>${displayText(item.infectionWindow)}</dd>
            <dt>発病時期（推定）</dt><dd>${displayText(item.onsetWindow)}</dd>
            <dt>確度</dt><dd>${riskPill(confLevel)} <span class="grape-muted">${displayText("（感染危険度とは別）")}</span></dd>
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

    const highlights = [3, 4, 5, 11, 12, 16, 17, 18];
    const segs = Array.from({ length: state.onsetTimelineDays }, (_, i) => {
      const day = i + 1;
      const on = highlights.includes(day);
      return `<a href="#" class="grape-timeline-seg${on ? " has-event" : ""}" data-day="${day}" tabindex="-1" aria-hidden="true">${day % 5 === 0 ? day : ""}</a>`;
    }).join("");

    return `<section class="orchard-risk-section grape-risk-panel grape-risk-panel--focus" aria-labelledby="onset-heading">
      <h2 id="onset-heading" class="grape-risk-panel-title">発病の目安${state.isLive ? "" : "（参考表示）"}</h2>
      <p class="grape-risk-lead">${state.isLive ? "感染危険ピーク日と文献ベースの潜伏期／簡易 GDD による目安です。晩腐病は感染と果実症状のタイムラグに注意。詳しい根拠は各カードの「詳細」で確認できます。" : "地点未設定時は表示例です。詳しい根拠は各カードの「詳細」で確認できます。"}</p>
      <div class="grape-onset-grid">${cards}</div>
      ${
        state.isLive
          ? ""
          : `<div class="grape-timeline" aria-label="20日間タイムライン（表示例）">
        <div class="grape-timeline-bar">${segs}</div>
        <p class="grape-muted">黄: 発病ウィンドウの重なりイメージ（表示例）</p>
      </div>`
      }
    </section>`;
  }

  function renderGrowthStages(state) {
    const currentId = state.settings.growthStageId;
    const buttons = GrapeRiskModel.GROWTH_STAGES.map((stage) => {
      const current = stage.id === currentId;
      return `<button type="button" class="grape-risk-stage${
        current ? " is-current" : ""
      }" data-stage-id="${escapeHtml(stage.id)}"${
        current ? ' aria-current="step"' : ""
      }>${displayText(stage.label)}</button>`;
    }).join("");
    return `<div class="grape-risk-header-stages" aria-labelledby="grape-stage-heading">
      <h2 id="grape-stage-heading" class="grape-risk-header-stages-title">生育ステージ</h2>
      <p class="grape-muted grape-risk-stages-lead">いまの時期に合わせて選ぶと、灰色かび・黒とうなどの係数が変わります。選択を変えると予報を再取得します。</p>
      <div class="grape-risk-stages" role="group" aria-label="生育ステージ">${buttons}</div>
    </div>`;
  }

  function bindStageButtons() {
    root.querySelectorAll(".grape-risk-stage").forEach((btn) => {
      btn.addEventListener("click", () => {
        const id = btn.getAttribute("data-stage-id");
        if (!id) return;
        GrapeRiskModel.saveGrowthStageId(id);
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
      Model: GrapeRiskModel,
      PAGE,
      cropId: "grape",
      chartToggles,
      selectedDiseaseId,
      settingsBtnId: "grape-risk-settings-btn",
      renderGrowthStages,
      renderOnset,
      headerExtrasBeforeMeta: (merged) =>
        merged.isLive && merged.grapeCultivationInfectionNote
          ? `<p class="orchard-risk-note grape-cultivation-note" role="status">${displayText(merged.grapeCultivationInfectionNote)}</p>`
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
            ...GrapeRiskModel.buildViewState(selectedDiseaseId),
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
      const state = await GrapeRiskModel.buildViewStateLive(
        selectedDiseaseId,
        { signal }
      );
      if (seq !== renderSeq) return;
      paintState(state);
    } catch (err) {
      if (seq !== renderSeq) return;
      if (Chrome.isLiveFetchTimeout(err)) {
        paintState({
          ...GrapeRiskModel.buildViewState(selectedDiseaseId),
          fetchError: Chrome.COPY.liveFetchTimeoutMessage,
        });
        return;
      }
      if (err?.name === "AbortError") return;
      try {
        paintState({
          ...GrapeRiskModel.buildViewState(selectedDiseaseId),
          fetchError: err instanceof Error ? err.message : String(err),
        });
      } catch (paintErr) {
        root.innerHTML = `<p class="grape-risk-error" role="alert">${escapeHtml(
          paintErr instanceof Error ? paintErr.message : String(paintErr)
        )}</p>`;
      }
    } finally {
      window.clearTimeout(timeoutId);
    }
  }

  const settingsModal = document.getElementById("grape-risk-settings-modal");
  const settingsBackdrop = document.getElementById("grape-risk-modal-backdrop");

  function openGrapeSettingsModal() {
    const s = GrapeRiskModel.loadSettings();
    const locHost = document.getElementById("orchard-risk-location-settings");
    if (locHost && typeof OrchardRiskLocationUI !== "undefined") {
      locHost.innerHTML = OrchardRiskLocationUI.settingsBlockHtml();
    }
    const varietyEl = document.getElementById("grape-variety");
    varietyEl.innerHTML = GrapeRiskModel.VARIETIES.map(
      (v) =>
        `<option value="${escapeHtml(v)}"${v === s.variety ? " selected" : ""}>${displayText(v)}</option>`
    ).join("");
    const cultHost = document.getElementById("grape-cultivation-radios");
    cultHost.innerHTML = (GrapeRiskModel.CULTIVATION || []).map(
      (opt) =>
        `<label class="grape-risk-cultivation-option"><input type="radio" name="grapeCultivation" value="${escapeHtml(opt.id)}"${opt.id === s.cultivationId ? " checked" : ""}><span>${displayText(opt.label)}</span></label>`
    ).join("");
    document.getElementById("grape-growth-stage").innerHTML =
      GrapeRiskModel.GROWTH_STAGES.map(
        (st) =>
          `<option value="${escapeHtml(st.id)}"${st.id === s.growthStageId ? " selected" : ""}>${displayText(st.label)}</option>`
      ).join("");
    settingsModal?.classList.remove("hidden");
  }

  function closeGrapeSettingsModal() {
    settingsModal?.classList.add("hidden");
  }

  function saveGrapeSettings() {
    GrapeRiskModel.saveSettings({
      variety: document.getElementById("grape-variety").value,
      cultivationId:
        document.querySelector('input[name="grapeCultivation"]:checked')?.value ||
        "unspecified",
      growthStageId:
        document.getElementById("grape-growth-stage")?.value ||
        GrapeRiskModel.loadSettings().growthStageId,
    });
    closeGrapeSettingsModal();
    render();
  }

  document.addEventListener("click", (e) => {
    if (e.target.id === "grape-risk-settings-btn") {
      openGrapeSettingsModal();
    }
  });
  document.getElementById("grape-settings-save")?.addEventListener("click", saveGrapeSettings);
  document.getElementById("grape-settings-cancel")?.addEventListener("click", closeGrapeSettingsModal);
  settingsBackdrop?.addEventListener("click", closeGrapeSettingsModal);
  render();
});
