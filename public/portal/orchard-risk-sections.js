/**
 * 果樹5作物 — 感染表・病害詳細・気象グラフ・くわしい説明の共通ブロック
 */
(function (global) {
  const DETAIL_HOST_ID = "orchard-risk-disease-detail";

  const DEFAULT_TOGGLES = Object.freeze({
    temp: true,
    precip: true,
    humidity: true,
    wet: true,
    wind: false,
  });
  const SVG_NS = "http://www.w3.org/2000/svg";
  const CHART_REVEAL_MS = 720;
  const CHART_CONCEAL_MS = 420;
  let pendingChartRevealKey = null;
  let chartClipSeq = 0;
  let chartToggleGeneration = 0;

  function chrome() {
    return global.OrchardRiskChrome;
  }

  function displayText(text) {
    const C = chrome();
    return C ? C.displayText(text) : String(text ?? "");
  }

  function escapeHtml(text) {
    const C = chrome();
    return C ? C.escapeHtml(text) : String(text ?? "");
  }

  function formatNum(value, digits = 1) {
    const n = Number(value);
    if (!Number.isFinite(n)) return "—";
    return n.toFixed(digits);
  }

  function jstTodayYmd() {
    return new Intl.DateTimeFormat("en-CA", {
      timeZone: "Asia/Tokyo",
    }).format(new Date());
  }

  function addDaysYmd(ymd, days) {
    const [year, month, day] = String(ymd).split("-").map(Number);
    const date = new Date(Date.UTC(year, month - 1, day));
    date.setUTCDate(date.getUTCDate() + days);
    const pad = (value) => String(value).padStart(2, "0");
    return `${date.getUTCFullYear()}-${pad(date.getUTCMonth() + 1)}-${pad(date.getUTCDate())}`;
  }

  function monthDayFromYmd(value) {
    const match = String(value ?? "").match(/(\d{4})-(\d{1,2})-(\d{1,2})/);
    if (!match) return "";
    return `${Number(match[2])}/${Number(match[3])}`;
  }

  /** 気象グラフ・6日表の横軸。本日 / N日先 ではなく月/日に揃える */
  function forecastAxisLabel(day, index) {
    const fromDate = monthDayFromYmd(day?.date || day?.time);
    if (fromDate) return fromDate;
    const existing = String(day?.label ?? "").trim();
    const asDate = existing.match(/^(\d{1,2})\/(\d{1,2})$/);
    if (asDate) return `${Number(asDate[1])}/${Number(asDate[2])}`;
    const relative = existing.match(/^(?:本日|(\d+)日先)/);
    const offset = relative
      ? relative[1]
        ? Number(relative[1])
        : 0
      : Number.isFinite(Number(day?.dayOffset))
        ? Number(day.dayOffset)
        : Number.isFinite(Number(day?.offset))
          ? Number(day.offset)
          : index;
    return monthDayFromYmd(addDaysYmd(jstTodayYmd(), offset));
  }

  function aggregateDailyFromHourly(hourly) {
    const buckets = new Map();
    for (const pt of hourly || []) {
      const k = pt.dayOffset ?? 0;
      const b =
        buckets.get(k) || {
          dayOffset: k,
          label: pt.label?.split(" ")[0] || `${k}日先`,
          temps: [],
          precip: 0,
          humidity: [],
          leafWetHours: 0,
        };
      if (typeof pt.temp === "number") b.temps.push(pt.temp);
      if (typeof pt.precip === "number") b.precip += pt.precip;
      if (typeof pt.humidity === "number") b.humidity.push(pt.humidity);
      if (typeof pt.leafWetHours === "number") b.leafWetHours += pt.leafWetHours;
      buckets.set(k, b);
    }
    return [...buckets.values()]
      .sort((a, b) => a.dayOffset - b.dayOffset)
      .map((b) => ({
        label: b.label,
        avgTemp:
          b.temps.length ? b.temps.reduce((s, v) => s + v, 0) / b.temps.length : null,
        maxTemp: b.temps.length ? Math.max(...b.temps) : null,
        minTemp: b.temps.length ? Math.min(...b.temps) : null,
        precipMm: b.precip,
        humidityPct: b.humidity.length
          ? b.humidity.reduce((s, v) => s + v, 0) / b.humidity.length
          : null,
        leafWetHours: b.leafWetHours,
      }));
  }

  function normalizeDailySeries(weather5d, hourly) {
    if (Array.isArray(weather5d) && weather5d.length) return weather5d;
    const agg = aggregateDailyFromHourly(hourly);
    return agg.length ? agg : [];
  }

  function renderInfectionSection({
    matrix,
    selectedDiseaseId,
    isLive,
    riskTable,
    footnotesHtml = "",
    cellHtml,
  }) {
    const C = chrome();
    if (!matrix?.length) return "";
    const suffix = C?.sectionTitleSuffix(isLive) ?? "";
    const days = matrix[0].days || [];
    const header = days
      .map((d, i) => `<th>${displayText(forecastAxisLabel(d, i))}</th>`)
      .join("");
    const rows = matrix
      .map((row) => {
        const cells = row.days
          .map((d) => {
            const inner = cellHtml
              ? cellHtml(d, row)
              : C?.riskPill(d.level, riskTable) || "";
            return `<td>${inner}</td>`;
          })
          .join("");
        const sel = row.diseaseId === selectedDiseaseId ? " is-selected" : "";
        return `<tr class="orchard-risk-infection-row${sel}" data-disease-id="${escapeHtml(row.diseaseId)}">
          <td><button type="button" class="orchard-risk-disease-link orchard-risk-disease-pick" data-disease-id="${escapeHtml(row.diseaseId)}">${displayText(row.name)}</button></td>
          ${cells}
        </tr>`;
      })
      .join("");

    const lead = C?.COPY?.infectionLead || "";
    return C.renderSection({
      id: "infection-heading",
      title: "感染リスク予報（今後6日）",
      titleSuffix: suffix,
      lead,
      leadClass: "orchard-infection-lead",
      body: `
        <div class="orchard-risk-heat-legend" aria-hidden="true">
          <span><i class="dot risk-low"></i>低</span>
          <span><i class="dot risk-medium"></i>中</span>
          <span><i class="dot risk-high"></i>高</span>
        </div>
        <div class="orchard-risk-table-wrap">
          <table class="orchard-risk-infection-table">
            <thead><tr><th>病害名</th>${header}</tr></thead>
            <tbody>${rows}</tbody>
          </table>
        </div>
        ${footnotesHtml}
        <div id="${DETAIL_HOST_ID}" class="orchard-risk-disease-detail-host" role="region" aria-live="polite"></div>`,
    });
  }

  function weatherListHtml(selectedDetail, windEmphasis) {
    if (!selectedDetail) return "";
    const items = [
      selectedDetail.highDays != null
        ? `<li><strong>感染リスクが高まる日:</strong> ${displayText(selectedDetail.highDays || "—")}</li>`
        : "",
      `<li><strong>気温:</strong> ${displayText(selectedDetail.tempNote || "—")}</li>`,
      `<li><strong>降水量:</strong> ${displayText(selectedDetail.precipNote || "—")}</li>`,
      `<li><strong>相対湿度:</strong> ${displayText(selectedDetail.humidityNote || "—")}</li>`,
      `<li><strong>${displayText("推定葉面濡れ")}:</strong> ${displayText(selectedDetail.wetNote || "—")}</li>`,
      selectedDetail.windNote
        ? `<li class="${windEmphasis ? "orchard-risk-wind-emphasis" : ""}"><strong>風速・風向:</strong> ${displayText(selectedDetail.windNote)}</li>`
        : "",
    ]
      .filter(Boolean)
      .join("");
    if (!items) return "";
    return `<ul class="orchard-risk-detail-weather">${items}</ul>`;
  }

  function renderDiseaseDetailPanel(opts) {
    const C = chrome();
    const diseaseId = opts.diseaseId;
    const name = opts.name || diseaseId;
    const badge =
      opts.isLive === false
        ? ` ${C?.demoBadge() || ""}`
        : opts.demoBadgeHtml || "";
    const todayPill =
      opts.level && opts.riskTable
        ? C?.riskPill(opts.level, opts.riskTable)
        : opts.todayLevelHtml || "";
    const photos =
      typeof global.OrchardDiseaseSamplePhotos !== "undefined"
        ? global.OrchardDiseaseSamplePhotos.renderHtml(diseaseId, opts.photoOptions || {})
        : "";
    const watch = opts.watchPoint || opts.summary || "";
    const factors = Array.isArray(opts.infectionFactors)
      ? `<p class="orchard-risk-detail-subhead">そろっていると感染しやすい条件</p><ul class="orchard-risk-detail-factors">${opts.infectionFactors.map((f) => `<li>${displayText(f)}</li>`).join("")}</ul>`
      : "";
    const dlRows = [];
    if (opts.pathogen) {
      dlRows.push(`<div><dt>病原</dt><dd>${displayText(opts.pathogen)}</dd></div>`);
    }
    if (opts.watchConditions) {
      dlRows.push(
        `<div><dt>感染に関係する気象</dt><dd>${displayText(opts.watchConditions)}</dd></div>`
      );
    }
    if (opts.mainSeason) {
      dlRows.push(
        `<div><dt>いちばん気をつける時期</dt><dd>${displayText(opts.mainSeason)}</dd></div>`
      );
    }
    if (opts.infectionTempC) {
      dlRows.push(
        `<div><dt>感染しやすい気温の目安</dt><dd>${displayText(opts.infectionTempC)}</dd></div>`
      );
    }
    if (opts.wetHours) {
      dlRows.push(
        `<div><dt>葉や果が濡れる時間</dt><dd>${displayText(opts.wetHours)}</dd></div>`
      );
    }
    const dl =
      dlRows.length
        ? `<dl class="orchard-risk-detail-dl">${dlRows.join("")}</dl>`
        : "";

    return `<article class="orchard-risk-disease-detail" aria-labelledby="orchard-risk-disease-detail-title">
      <h3 id="orchard-risk-disease-detail-title" class="orchard-risk-disease-detail__title">${displayText(name)}${badge}${todayPill ? ` <span class="orchard-risk-detail-today">本日: ${todayPill}</span>` : ""}</h3>
      ${watch ? `<p class="orchard-risk-detail-lead">${displayText(watch)}</p>` : ""}
      ${photos}
      ${dl}
      ${factors}
      ${weatherListHtml(opts.selectedDetail, opts.windEmphasis)}
      ${opts.rationale ? `<p class="orchard-risk-detail-rationale"><strong>今回の予測の根拠:</strong> ${displayText(opts.rationale)}</p>` : ""}
      ${opts.extraHtml || ""}
    </article>`;
  }

  function paintDiseaseDetailHost(root, html) {
    const host = root?.querySelector(`#${DETAIL_HOST_ID}`);
    if (!host) return;
    host.innerHTML = html;
    global.OrchardDiseaseSamplePhotos?.bindFallback(host);
  }

  function bindInfectionDiseasePick(root, onPick) {
    root?.querySelectorAll(".orchard-risk-disease-pick, .orchard-risk-infection-row").forEach((el) => {
      const id = el.getAttribute("data-disease-id");
      if (!id) return;
      const pick = (e) => {
        if (el.tagName === "TR" && e?.target?.closest?.(".orchard-risk-disease-pick")) return;
        if (el.classList.contains("orchard-risk-disease-pick")) e?.preventDefault?.();
        onPick(id);
      };
      el.addEventListener("click", pick);
      el.addEventListener("keydown", (e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          onPick(id);
        }
      });
    });
  }

  function renderDailyChart(daily, toggles, toggleHostId) {
    if (!daily.length) {
      return `<p class="orchard-risk-muted">気象グラフを表示できるデータがありません。</p>`;
    }
    const w = 640;
    const h = 220;
    const pad = { l: 40, r: 12, t: 16, b: 28 };
    const innerW = w - pad.l - pad.r;
    const innerH = h - pad.t - pad.b;
    const temps = daily.map((d) => Number(d.avgTemp)).filter(Number.isFinite);
    const maxT = Math.max(...temps, 1);
    const minT = Math.min(...temps, 0);
    const maxPrecip = Math.max(...daily.map((d) => Number(d.precipMm) || 0), 0.1);

    function x(i) {
      return pad.l + (i / Math.max(daily.length - 1, 1)) * innerW;
    }
    function yTemp(v) {
      return pad.t + innerH - ((v - minT) / (maxT - minT || 1)) * innerH * 0.85;
    }
    function yHum(v) {
      return pad.t + innerH - (v / 100) * innerH * 0.85;
    }

    const tempLine =
      toggles.temp && temps.length
        ? `<path d="${daily
            .map((d, i) => {
              const v = Number(d.avgTemp);
              if (!Number.isFinite(v)) return "";
              return `${i === 0 ? "M" : "L"}${x(i).toFixed(1)},${yTemp(v).toFixed(1)}`;
            })
            .filter(Boolean)
            .join(" ")}" fill="none" stroke="#15803d" stroke-width="2" />`
        : "";
    const humLine =
      toggles.humidity
        ? `<path d="${daily
            .map((d, i) => {
              const v = Number(d.humidityPct);
              if (!Number.isFinite(v)) return "";
              return `${i === 0 ? "M" : "L"}${x(i).toFixed(1)},${yHum(v).toFixed(1)}`;
            })
            .filter(Boolean)
            .join(" ")}" fill="none" stroke="#2563eb" stroke-width="1.5" stroke-dasharray="4 3" />`
        : "";

    const precipBars = toggles.precip
      ? daily
          .map((d, i) => {
            const p = Number(d.precipMm) || 0;
            if (p <= 0) return "";
            const barH = Math.min(48, (p / maxPrecip) * 48);
            return `<rect class="orchard-risk-chart-precip" x="${x(i) - 5}" y="${pad.t + innerH - barH}" width="10" height="${barH}" />`;
          })
          .join("")
      : "";

    const wetBars = toggles.wet
      ? daily
          .map((d, i) => {
            const wet = Number(d.leafWetHours) || 0;
            if (wet <= 0) return "";
            const barH = Math.min(32, wet * 4);
            return `<rect class="orchard-risk-chart-wet" x="${x(i) - 3}" y="${pad.t + innerH - barH}" width="6" height="${barH}" />`;
          })
          .join("")
      : "";

    const seriesGroup = (key, markup) =>
      markup
        ? `<g class="orchard-risk-chart-series" data-chart-series="${key}">${markup}</g>`
        : "";

    const ticks = daily
      .map(
        (d, i) =>
          `<text x="${x(i)}" y="${h - 6}" text-anchor="middle" class="orchard-risk-chart-tick">${displayText(forecastAxisLabel(d, i))}</text>`
      )
      .join("");

    const toggleChk = (key, label) =>
      `<label class="orchard-risk-chart-toggle"><input type="checkbox" data-chart-toggle="${key}"${toggles[key] ? " checked" : ""}> ${displayText(label)}</label>`;

    const hostId = toggleHostId || "orchard-risk-chart-toggles";
    return `
      <div class="orchard-risk-chart-toggles" id="${escapeHtml(hostId)}">
        ${toggleChk("temp", "気温")}
        ${toggleChk("precip", "降水量")}
        ${toggleChk("humidity", "湿度")}
        ${toggleChk("wet", "推定葉面濡れ")}
        ${toggleChk("wind", "風速（※日次未対応・表で確認）")}
      </div>
      <div class="orchard-risk-chart-wrap">
        <svg class="orchard-risk-chart" viewBox="0 0 ${w} ${h}" role="img" aria-label="6日間の気象推移グラフ">
          <rect x="${pad.l}" y="${pad.t}" width="${innerW}" height="${innerH}" fill="#f9fafb" stroke="#e5e7eb" />
          ${seriesGroup("precip", precipBars)}
          ${seriesGroup("wet", wetBars)}
          ${seriesGroup("temp", tempLine)}
          ${seriesGroup("humidity", humLine)}
          ${ticks}
        </svg>
      </div>
      <p class="orchard-risk-chart-hint">${displayText("※ 葉面濡れは MET Norway 予報と履歴からの推定値です。風は感染詳細または下の数値表で確認してください。")}</p>`;
  }

  function renderPomeNumericWeatherTable(cols, extraRowsHtml = "", footnoteHtml = "") {
    if (!cols?.length) {
      return `<p class="orchard-risk-muted">気象表を表示できるデータがありません。</p>`;
    }
    const dayHeaders = cols
      .map((c, i) => `<th scope="col">${displayText(forecastAxisLabel(c, i))}</th>`)
      .join("");
    const row = (label, getter) =>
      `<tr>
        <th scope="row">${displayText(label)}</th>
        ${cols.map((c) => `<td>${getter(c)}</td>`).join("")}
      </tr>`;
    return `<div class="orchard-risk-table-wrap orchard-risk-weather-table-wrap">
      <table class="orchard-risk-weather-table">
        <thead>
          <tr>
            <th scope="col" class="orchard-risk-weather-table-corner"></th>
            ${dayHeaders}
          </tr>
        </thead>
        <tbody>
          ${row("平均気温", (c) => `${formatNum(c.avgTemp)}℃`)}
          ${row("最高", (c) => `${formatNum(c.maxTemp)}℃`)}
          ${row("最低", (c) => `${formatNum(c.minTemp)}℃`)}
          ${row("降水量", (c) => `${formatNum(c.precipMm)}mm`)}
          ${row("湿度", (c) => {
            const n = Number(c.humidityPct);
            return Number.isFinite(n) ? `${Math.round(n)}%` : "—";
          })}
          ${row("葉面濡れ", (c) => `${formatNum(c.leafWetHours)}h`)}
          ${extraRowsHtml}
        </tbody>
      </table>
    </div>
    ${footnoteHtml}`;
  }

  function renderWeatherSection({
    weather5d,
    hourly,
    isLive,
    numericTableHtml,
    toggles,
    toggleHostId,
  }) {
    const C = chrome();
    const daily = normalizeDailySeries(weather5d, hourly);
    const suffix = C?.sectionTitleSuffix(isLive) ?? "";
    const chart = renderDailyChart(daily, toggles, toggleHostId);
    const table =
      numericTableHtml
        ? `<details class="orchard-risk-weather-table-details">
            <summary>数値で見る（6日表）</summary>
            ${numericTableHtml}
          </details>`
        : "";
    return C.renderSection({
      id: "weather-heading",
      title: "気象データの推移（6日間）",
      titleSuffix: suffix,
      lead: "表示項目を切り替えて感染危険との関係を確認できます。",
      body: `${chart}${table}`,
    });
  }

  function renderDeepSection({ tips, stageGuideHtml, collapsibleHtml, isLive }) {
    const C = chrome();
    const suffix = C?.sectionTitleSuffix(isLive) ?? "";
    const focus =
      tips?.length
        ? `<ul class="orchard-risk-focus-points">${tips.map((t) => `<li>${displayText(t)}</li>`).join("")}</ul>`
        : "";
    return C.renderSection({
      id: "rationale-heading",
      title: "くわしい説明",
      titleSuffix: suffix,
      lead: "注目ポイントと、病害・モデルのくわしい説明です。",
      body: `${focus}${stageGuideHtml || ""}${collapsibleHtml || ""}`,
    });
  }

  function chartPrefersReducedMotion() {
    return window.matchMedia?.("(prefers-reduced-motion: reduce)").matches === true;
  }

  function attachSeriesClip(group, width) {
    const svg = group.ownerSVGElement;
    const vb = svg?.viewBox?.baseVal;
    if (!svg || !vb) return null;
    const id = `orchard-risk-chart-clip-${++chartClipSeq}`;
    const clip = document.createElementNS(SVG_NS, "clipPath");
    clip.setAttribute("id", id);
    clip.setAttribute("clipPathUnits", "userSpaceOnUse");
    const rect = document.createElementNS(SVG_NS, "rect");
    rect.setAttribute("x", "0");
    rect.setAttribute("y", "0");
    rect.setAttribute("width", String(width));
    rect.setAttribute("height", String(vb.height || 220));
    clip.appendChild(rect);
    let defs = svg.querySelector("defs");
    if (!defs) {
      defs = document.createElementNS(SVG_NS, "defs");
      svg.insertBefore(defs, svg.firstChild);
    }
    defs.appendChild(clip);
    group.setAttribute("clip-path", `url(#${id})`);
    return {
      rect,
      fullW: vb.width || 640,
      cleanup() {
        group.removeAttribute("clip-path");
        clip.remove();
      },
    };
  }

  function animateClipWidth(rect, from, to, durationMs) {
    return new Promise((resolve) => {
      const start = performance.now();
      const frame = (now) => {
        const t = Math.min(1, (now - start) / durationMs);
        const eased = 1 - (1 - t) ** 3;
        rect.setAttribute("width", String(from + (to - from) * eased));
        if (t < 1) {
          requestAnimationFrame(frame);
          return;
        }
        resolve();
      };
      requestAnimationFrame(frame);
    });
  }

  function revealChartSeries(root, key) {
    if (!key || chartPrefersReducedMotion()) return;
    const group = root?.querySelector(`[data-chart-series="${key}"]`);
    if (!group) return;
    const clip = attachSeriesClip(group, 0);
    if (!clip) return;
    animateClipWidth(clip.rect, 0, clip.fullW, CHART_REVEAL_MS).then(() => {
      clip.cleanup();
    });
  }

  function concealChartSeries(root, key) {
    if (!key || chartPrefersReducedMotion()) return Promise.resolve();
    const group = root?.querySelector(`[data-chart-series="${key}"]`);
    if (!group) return Promise.resolve();
    const clip = attachSeriesClip(group, group.ownerSVGElement?.viewBox?.baseVal?.width || 640);
    if (!clip) return Promise.resolve();
    return animateClipWidth(clip.rect, clip.fullW, 0, CHART_CONCEAL_MS).then(() => {
      clip.cleanup();
    });
  }

  function bindChartToggles(root, toggles, onChange) {
    const revealKey = pendingChartRevealKey;
    pendingChartRevealKey = null;
    revealChartSeries(root, revealKey);

    root
      ?.querySelectorAll("[data-chart-toggle]")
      .forEach((input) => {
        input.addEventListener("change", () => {
          const key = input.getAttribute("data-chart-toggle");
          if (!key || key === "wind") return;
          const generation = ++chartToggleGeneration;
          const show = input.checked;
          toggles[key] = show;
          if (!show) {
            concealChartSeries(root, key).then(() => {
              if (generation !== chartToggleGeneration) return;
              onChange?.();
            });
            return;
          }
          pendingChartRevealKey = key;
          onChange?.();
        });
      });
  }

  function highlightInfectionRow(root, diseaseId) {
    root?.querySelectorAll(".orchard-risk-infection-row").forEach((tr) => {
      tr.classList.toggle("is-selected", tr.getAttribute("data-disease-id") === diseaseId);
    });
  }

  const OrchardRiskSections = {
    DETAIL_HOST_ID,
    DEFAULT_TOGGLES,
    aggregateDailyFromHourly,
    normalizeDailySeries,
    renderInfectionSection,
    renderDiseaseDetailPanel,
    paintDiseaseDetailHost,
    bindInfectionDiseasePick,
    highlightInfectionRow,
    renderWeatherSection,
    renderPomeNumericWeatherTable,
    renderDeepSection,
    renderDailyChart,
    bindChartToggles,
    weatherListHtml,
  };

  global.OrchardRiskSections = OrchardRiskSections;
})(typeof window !== "undefined" ? window : globalThis);