/**
 * 果樹5作物 — 感染表・病害詳細・気象グラフ・くわしい説明の共通ブロック
 */
(function (global) {
  const DETAIL_HOST_ID = "orchard-risk-disease-detail";

  const DEFAULT_TOGGLES = Object.freeze({
    temp: true,
    precip: true,
    humidity: true,
    wet: false,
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
    const h = 234;
    const pad = { l: 52, r: 52, t: 16, b: 42 };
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

    function lineMarkup(readValue, yOf, stroke, strokeWidth, dash, dotClass) {
      let started = false;
      const commands = [];
      const dots = [];
      daily.forEach((d, i) => {
        const v = readValue(d);
        if (!Number.isFinite(v)) return;
        const px = x(i).toFixed(1);
        const py = yOf(v).toFixed(1);
        commands.push(`${started ? "L" : "M"}${px},${py}`);
        started = true;
        dots.push(
          `<circle class="orchard-risk-chart-dot ${dotClass}" cx="${px}" cy="${py}" r="4.2" />`
        );
      });
      if (!commands.length) return "";
      const dashAttr = dash ? ` stroke-dasharray="${dash}"` : "";
      return `<path d="${commands.join(" ")}" fill="none" stroke="${stroke}" stroke-width="${strokeWidth}" stroke-linecap="round" stroke-linejoin="round"${dashAttr} />${dots.join("")}`;
    }

    const tempMarkup =
      toggles.temp && temps.length
        ? lineMarkup((d) => Number(d.avgTemp), yTemp, "#15803d", 2.8, "", "orchard-risk-chart-dot--temp")
        : "";
    const humMarkup = toggles.humidity
      ? lineMarkup(
          (d) => Number(d.humidityPct),
          yHum,
          "#2563eb",
          2.2,
          "5 3",
          "orchard-risk-chart-dot--hum"
        )
      : "";

    const precipBars = toggles.precip
      ? daily
          .map((d, i) => {
            const p = Number(d.precipMm) || 0;
            if (p <= 0) return "";
            const barH = Math.min(48, (p / maxPrecip) * 48);
            return `<rect class="orchard-risk-chart-precip" x="${x(i) - 16}" y="${pad.t + innerH - barH}" width="32" height="${barH}" rx="2" />`;
          })
          .join("")
      : "";

    const wetBars = toggles.wet
      ? daily
          .map((d, i) => {
            const wet = Number(d.leafWetHours) || 0;
            if (wet <= 0) return "";
            const barH = Math.min(32, wet * 4);
            return `<rect class="orchard-risk-chart-wet" x="${x(i) - 10}" y="${pad.t + innerH - barH}" width="20" height="${barH}" rx="2" />`;
          })
          .join("")
      : "";

    const seriesGroup = (key, markup) =>
      markup
        ? `<g class="orchard-risk-chart-series" data-chart-series="${key}" data-chart-motion="${key === "precip" || key === "wet" ? "rise" : "draw"}">${markup}</g>`
        : "";

    const tipLines = (d) => {
      const lines = [];
      if (toggles.temp) lines.push(`気温 ${formatNum(d.avgTemp)}℃`);
      if (toggles.precip) lines.push(`降水量 ${formatNum(d.precipMm)}mm`);
      if (toggles.humidity) {
        const n = Number(d.humidityPct);
        lines.push(`湿度 ${Number.isFinite(n) ? `${Math.round(n)}%` : "—"}`);
      }
      if (toggles.wet) lines.push(`推定葉面濡れ ${formatNum(d.leafWetHours)}h`);
      return lines;
    };
    const hits = daily
      .map((d, i) => {
        const left = i === 0 ? pad.l : (x(i - 1) + x(i)) / 2;
        const right = i === daily.length - 1 ? pad.l + innerW : (x(i) + x(i + 1)) / 2;
        const body = tipLines(d).map((line) => escapeHtml(line)).join("&#10;");
        return `<rect class="orchard-risk-chart-hit" data-chart-day="${i}" data-tip-title="${escapeHtml(forecastAxisLabel(d, i))}" data-tip-body="${body}" x="${left.toFixed(1)}" y="${pad.t}" width="${Math.max(right - left, 1).toFixed(1)}" height="${innerH}" />`;
      })
      .join("");

    const ticks = daily
      .map(
        (d, i) =>
          `<text x="${x(i)}" y="${h - 12}" text-anchor="middle" class="orchard-risk-chart-tick">${displayText(forecastAxisLabel(d, i))}</text>`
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
        <span class="orchard-risk-wet-help">
          <label class="orchard-risk-chart-toggle"><input type="checkbox" data-chart-toggle="wet"${toggles.wet ? " checked" : ""} aria-describedby="orchard-risk-wet-logic"> ${displayText("推定葉面濡れ")}</label>
          <span class="orchard-risk-wet-help-tip" id="orchard-risk-wet-logic" role="tooltip">
            <strong>${displayText("濡れ時間の数え方")}</strong>
            <span>${displayText("1時間ごとに、次のどちらかなら濡れているとみなします。")}</span>
            <span>${displayText("・降水量が 0.1 mm 以上")}</span>
            <span>${displayText("・相対湿度が 90% 以上")}</span>
            <span>${displayText("その日に当てはまる時間の数を、濡れ時間（時間）として出します。気温か湿度が無い時間は数えません。葉のセンサーでの実測ではありません。")}</span>
          </span>
        </span>
        ${toggleChk("wind", "風速（※日次未対応・表で確認）")}
      </div>
      <div class="orchard-risk-chart-wrap">
        <svg class="orchard-risk-chart" viewBox="0 0 ${w} ${h}" role="img" aria-label="6日間の気象推移グラフ">
          <rect x="${pad.l}" y="${pad.t}" width="${innerW}" height="${innerH}" fill="#f9fafb" stroke="#e5e7eb" />
          <rect class="orchard-risk-chart-hover" x="${pad.l}" y="${pad.t}" width="0" height="${innerH}" />
          ${seriesGroup("precip", precipBars)}
          ${seriesGroup("wet", wetBars)}
          ${seriesGroup("temp", tempMarkup)}
          ${seriesGroup("humidity", humMarkup)}
          ${ticks}
          ${hits}
        </svg>
        <div class="orchard-risk-chart-tip" hidden></div>
      </div>
      <p class="orchard-risk-chart-hint">${displayText("※ ")}<strong>${displayText("葉面濡れは MET Norway 予報と履歴からの推定値です。")}</strong>${displayText("風は感染詳細または下の数値表で確認してください。")}</p>`;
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

  function attachBarClip(group, shown) {
    const svg = group.ownerSVGElement;
    const vb = svg?.viewBox?.baseVal;
    if (!svg || !vb) return null;
    const fullH = vb.height || 220;
    const fullW = vb.width || 640;
    const id = `orchard-risk-chart-clip-${++chartClipSeq}`;
    const clip = document.createElementNS(SVG_NS, "clipPath");
    clip.setAttribute("id", id);
    clip.setAttribute("clipPathUnits", "userSpaceOnUse");
    const rect = document.createElementNS(SVG_NS, "rect");
    rect.setAttribute("x", "0");
    rect.setAttribute("width", String(fullW));
    clip.appendChild(rect);
    let defs = svg.querySelector("defs");
    if (!defs) {
      defs = document.createElementNS(SVG_NS, "defs");
      svg.insertBefore(defs, svg.firstChild);
    }
    defs.appendChild(clip);
    group.setAttribute("clip-path", `url(#${id})`);
    const setShown = (value) => {
      const height = Math.max(0, Math.min(1, value)) * fullH;
      rect.setAttribute("height", String(height));
      rect.setAttribute("y", String(fullH - height));
    };
    setShown(shown);
    return {
      setShown,
      cleanup() {
        group.removeAttribute("clip-path");
        clip.remove();
      },
    };
  }

  function animateBarShown(clip, from, to, durationMs) {
    return new Promise((resolve) => {
      const start = performance.now();
      const frame = (now) => {
        const t = Math.min(1, (now - start) / durationMs);
        const eased = 1 - (1 - t) ** 3;
        clip.setShown(from + (to - from) * eased);
        if (t < 1) {
          requestAnimationFrame(frame);
          return;
        }
        resolve();
      };
      requestAnimationFrame(frame);
    });
  }

  function seriesRises(group) {
    return group?.getAttribute("data-chart-motion") === "rise";
  }

  function revealChartSeries(root, key) {
    if (!key || chartPrefersReducedMotion()) return;
    const group = root?.querySelector(`[data-chart-series="${key}"]`);
    if (!group) return;
    if (seriesRises(group)) {
      const clip = attachBarClip(group, 0);
      if (!clip) return;
      animateBarShown(clip, 0, 1, CHART_REVEAL_MS).then(() => {
        clip.cleanup();
      });
      return;
    }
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
    if (seriesRises(group)) {
      const clip = attachBarClip(group, 1);
      if (!clip) return Promise.resolve();
      return animateBarShown(clip, 1, 0, CHART_CONCEAL_MS).then(() => {
        clip.cleanup();
      });
    }
    const clip = attachSeriesClip(group, group.ownerSVGElement?.viewBox?.baseVal?.width || 640);
    if (!clip) return Promise.resolve();
    return animateClipWidth(clip.rect, clip.fullW, 0, CHART_CONCEAL_MS).then(() => {
      clip.cleanup();
    });
  }

  let chartTickFitListening = false;

  function fitChartTickSize(svg) {
    if (!svg) return;
    const cssW = svg.getBoundingClientRect().width;
    if (!cssW) return;
    const viewW = svg.viewBox?.baseVal?.width || 640;
    const tip = svg.closest(".orchard-risk-chart-wrap")?.querySelector(".orchard-risk-chart-tip");
    const targetPx = tip ? parseFloat(getComputedStyle(tip).fontSize) : 12.48;
    if (!Number.isFinite(targetPx) || targetPx <= 0) return;
    const userPx = targetPx * (viewW / cssW);
    svg.querySelectorAll(".orchard-risk-chart-tick").forEach((tick) => {
      tick.style.fontSize = `${userPx}px`;
    });
  }

  function fitAllChartTicks() {
    document.querySelectorAll(".orchard-risk-chart").forEach(fitChartTickSize);
  }

  function bindChartTickSize() {
    fitAllChartTicks();
    if (chartTickFitListening) return;
    chartTickFitListening = true;
    window.addEventListener("resize", fitAllChartTicks);
  }

  function bindChartHover(root) {
    const wrap = root?.querySelector(".orchard-risk-chart-wrap");
    const svg = wrap?.querySelector(".orchard-risk-chart");
    const tip = wrap?.querySelector(".orchard-risk-chart-tip");
    const hover = svg?.querySelector(".orchard-risk-chart-hover");
    if (!wrap || !svg || !tip) return;
    bindChartTickSize();

    const hide = () => {
      tip.hidden = true;
      tip.textContent = "";
      if (hover) hover.setAttribute("width", "0");
    };

    svg.addEventListener("pointermove", (event) => {
      const hit = event.target?.closest?.("[data-chart-day]");
      if (!hit || !svg.contains(hit)) {
        hide();
        return;
      }
      const title = hit.getAttribute("data-tip-title") || "";
      const body = hit.getAttribute("data-tip-body") || "";
      tip.textContent = [title, body].filter(Boolean).join("\n");
      tip.hidden = false;
      const wrapRect = wrap.getBoundingClientRect();
      const tipRect = tip.getBoundingClientRect();
      let left = event.clientX - wrapRect.left + 14;
      let top = event.clientY - wrapRect.top + 14;
      if (left + tipRect.width > wrapRect.width - 4) {
        left = event.clientX - wrapRect.left - tipRect.width - 14;
      }
      if (top + tipRect.height > wrapRect.height - 4) {
        top = Math.max(4, event.clientY - wrapRect.top - tipRect.height - 10);
      }
      tip.style.left = `${Math.max(4, left)}px`;
      tip.style.top = `${Math.max(4, top)}px`;
      if (hover) {
        hover.setAttribute("x", hit.getAttribute("x") || "0");
        hover.setAttribute("width", hit.getAttribute("width") || "0");
      }
    });
    svg.addEventListener("pointerleave", hide);
  }

  function bindChartToggles(root, toggles, onChange) {
    const revealKey = pendingChartRevealKey;
    pendingChartRevealKey = null;
    revealChartSeries(root, revealKey);
    bindChartHover(root);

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

  function readableOnsetNote(note) {
    return String(note ?? "").replace(
      /(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})(?::\d{2})?(?:[+-]\d{2}:\d{2})?/g,
      (_, _year, month, day, hour) => `${Number(month)}月${Number(day)}日 ${Number(hour)}時`
    );
  }

  function renderOnsetDetail(id, bodyHtml) {
    const safeId = String(id || "item").replace(/[^a-zA-Z0-9_-]/g, "-");
    const panelId = `orchard-risk-onset-detail-${safeId}`;
    if (!String(bodyHtml || "").trim()) return "";
    return `<div class="orchard-risk-onset-detail">
      <button type="button" class="orchard-risk-onset-detail-btn" aria-expanded="false" aria-controls="${panelId}">詳細</button>
      <div class="orchard-risk-onset-detail-panel" id="${panelId}" hidden>${bodyHtml}</div>
    </div>`;
  }

  function bindOnsetDetails(root) {
    if (!root || root.dataset.onsetDetailBound === "1") return;
    root.dataset.onsetDetailBound = "1";

    const wraps = () => [...root.querySelectorAll(".orchard-risk-onset-detail")];

    function setOpen(wrap, open, pinned) {
      const btn = wrap.querySelector(".orchard-risk-onset-detail-btn");
      const panel = wrap.querySelector(".orchard-risk-onset-detail-panel");
      wrap.classList.toggle("is-open", open);
      wrap.classList.toggle("is-pinned", open && pinned);
      if (btn) btn.setAttribute("aria-expanded", open ? "true" : "false");
      if (!panel) return;
      panel.hidden = !open;
      if (!open) {
        panel.style.left = "";
        panel.style.right = "";
        return;
      }
      panel.style.left = "0";
      panel.style.right = "auto";
      const rect = panel.getBoundingClientRect();
      if (rect.right > window.innerWidth - 8) {
        panel.style.left = "auto";
        panel.style.right = "0";
      }
    }

    function closeAll(except) {
      wraps().forEach((wrap) => {
        if (wrap !== except) setOpen(wrap, false, false);
      });
    }

    root.addEventListener("pointerover", (event) => {
      const wrap = event.target.closest?.(".orchard-risk-onset-detail");
      if (!wrap || !root.contains(wrap) || wrap.classList.contains("is-pinned")) return;
      closeAll(wrap);
      setOpen(wrap, true, false);
    });

    root.addEventListener("pointerout", (event) => {
      const wrap = event.target.closest?.(".orchard-risk-onset-detail");
      if (!wrap || !root.contains(wrap) || wrap.classList.contains("is-pinned")) return;
      const next = event.relatedTarget;
      if (next && wrap.contains(next)) return;
      setOpen(wrap, false, false);
    });

    root.addEventListener("focusin", (event) => {
      const wrap = event.target.closest?.(".orchard-risk-onset-detail");
      if (!wrap || !root.contains(wrap)) return;
      closeAll(wrap);
      setOpen(wrap, true, wrap.classList.contains("is-pinned"));
    });

    root.addEventListener("focusout", (event) => {
      const wrap = event.target.closest?.(".orchard-risk-onset-detail");
      if (!wrap || !root.contains(wrap) || wrap.classList.contains("is-pinned")) return;
      const next = event.relatedTarget;
      if (next && wrap.contains(next)) return;
      setOpen(wrap, false, false);
    });

    root.addEventListener("click", (event) => {
      const btn = event.target.closest?.(".orchard-risk-onset-detail-btn");
      if (btn && root.contains(btn)) {
        event.preventDefault();
        const wrap = btn.closest(".orchard-risk-onset-detail");
        const pinned = wrap.classList.contains("is-pinned");
        closeAll(wrap);
        setOpen(wrap, !pinned, !pinned);
        return;
      }
      if (!event.target.closest?.(".orchard-risk-onset-detail")) closeAll();
    });

    root.addEventListener("keydown", (event) => {
      if (event.key !== "Escape") return;
      closeAll();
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
    readableOnsetNote,
    renderOnsetDetail,
    bindOnsetDetails,
  };

  global.OrchardRiskSections = OrchardRiskSections;
})(typeof window !== "undefined" ? window : globalThis);