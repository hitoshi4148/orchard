/**
 * もも・ぶどう・キウイ — 統一セクション描画ヘルパー
 */
(function (global) {
  function paintPerennialCropPage(ctx) {
    const {
      root,
      Chrome,
      Sections,
      state,
      Model,
      PAGE,
      cropId,
      chartToggles,
      renderGrowthStages,
      renderOnset,
      stageGuideHtml,
      headerMetaHtml,
      headerExtrasBeforeMeta = "",
      headerExtrasAfterMeta = "",
    } = ctx;

    const merged = {
      ...state,
      selectedDiseaseId: ctx.selectedDiseaseId || state.selectedDiseaseId,
    };

    const errBanner = Chrome.renderStatusBanners({
      fetchError: merged.fetchError ? Chrome.displayText(merged.fetchError) : "",
      liveFetchInProgress: merged.liveFetchInProgress,
      fallbackNote: "（参考表示にフォールバック）",
    });

    function riskPill(level) {
      return Chrome.riskPill(level, Model.RISK);
    }

    const infectionSection = Sections.renderInfectionSection({
      matrix: merged.infectionMatrix,
      selectedDiseaseId: merged.selectedDiseaseId,
      isLive: merged.isLive,
      riskTable: Model.RISK,
      cellHtml: (day, row) =>
        `<span title="${Chrome.escapeHtml(row.name)} ${Chrome.escapeHtml(day.label)}: ${Model.RISK[day.level].label}">${riskPill(day.level)}</span>`,
    });

    const weatherSection = Sections.renderWeatherSection({
      weather5d: merged.weather5d || merged.weatherDaily,
      hourly: merged.hourly,
      isLive: merged.isLive,
      toggles: chartToggles,
    });

    const deepSection = Sections.renderDeepSection({
      tips: merged.tips,
      stageGuideHtml: stageGuideHtml ? stageGuideHtml(merged) : "",
      isLive: merged.isLive,
    });

    function headerExtraHtml(value) {
      return typeof value === "function" ? value(merged) : value || "";
    }

    root.innerHTML = `
      <header class="orchard-risk-header">
        ${Chrome.renderHeaderBar({
          title: PAGE.title,
          cropId,
          settingsBtnId: ctx.settingsBtnId,
        })}
        ${errBanner}
        ${headerExtraHtml(headerExtrasBeforeMeta)}
        <div class="orchard-risk-meta">${headerMetaHtml(merged)}</div>
        ${headerExtraHtml(headerExtrasAfterMeta)}
        ${renderGrowthStages(merged)}
      </header>
      ${infectionSection}
      ${renderOnset(merged)}
      ${weatherSection}
      ${deepSection}
    `;

    const d = merged.selectedDisease;
    const level = merged.currentRisks?.find((r) => r.id === d.id)?.level;
    const detailHtml = Sections.renderDiseaseDetailPanel({
      diseaseId: d.id,
      name: d.name,
      isLive: merged.isLive,
      level,
      riskTable: Model.RISK,
      summary: d.summary,
      pathogen: d.pathogen,
      watchConditions: d.watchConditions,
      selectedDetail: merged.selectedDetail,
      windEmphasis:
        d.id === "peach:bacterial_shot_hole" ||
        d.id === "kiwi:bacterial_canker",
      rationale: merged.selectedDetail?.rationale || "",
      extraHtml: d.stageRelation
        ? `<p class="orchard-risk-muted"><strong>注意すべき生育ステージ:</strong> ${Chrome.displayText(d.stageRelation)}</p>`
        : "",
    });
    Sections.paintDiseaseDetailHost(root, detailHtml);

    Sections.bindInfectionDiseasePick(root, (id) => {
      ctx.onPickDisease(id);
    });
    Sections.bindChartToggles(root, chartToggles, () => {
      ctx.onChartToggle();
    });
    Sections.bindOnsetDetails(root);

    return merged;
  }

  global.OrchardRiskPerennialUi = { paintPerennialCropPage };
})(typeof window !== "undefined" ? window : globalThis);