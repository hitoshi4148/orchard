(function () {
  const API = "/portal/api/fruit-board";

  const state = {
    marketId: "toyosu",
    fruit: "apple",
    dataset: null,
  };

  function activeFruit() {
    const button = document.querySelector(".fruit-market-fruit-btn.is-active");
    return button ? button.getAttribute("data-fruit-key") || "apple" : state.fruit;
  }

  function currentMarket() {
    if (!state.dataset) return null;
    return (state.dataset.markets || []).find((market) => market.id === state.marketId) || null;
  }

  function formatPrice(value) {
    if (value == null || value === "") return "—";
    return `${Number(value).toLocaleString("ja-JP")}円`;
  }

  function setMessage(text, isError) {
    const el = document.getElementById("fruit-board-message");
    if (!el) return;
    el.textContent = text || "";
    el.classList.toggle("hidden", !text);
    el.classList.toggle("error", Boolean(isError && text));
  }

  function render() {
    const market = currentMarket();
    const meta = document.getElementById("fruit-board-meta");
    const area = document.getElementById("fruit-board-table");
    const source = document.getElementById("fruit-board-source");
    if (!market || !meta || !area || !source) return;

    meta.hidden = false;
    if (market.status === "error") {
      meta.textContent = market.name;
      area.innerHTML = "";
      source.innerHTML = "";
      setMessage(`${market.name}の表を取得できませんでした。${market.error || ""}`, true);
      return;
    }

    const fruitArrival = (market.fruitArrival && market.fruitArrival[state.fruit]) || "";
    const bits = [
      market.targetDate ? `対象 ${market.targetDate}` : "",
      market.periodLabel || "",
      market.weather ? `天候 ${market.weather}` : "",
      market.tone ? `市況 ${market.tone}` : "",
      market.totalArrivalText ? `果実の総入荷 ${market.totalArrivalText}` : "",
      fruitArrival ? `${market.fruitArrivalLabel || "入荷"} ${fruitArrival}` : "",
    ].filter(Boolean);
    meta.textContent = bits.join("　");

    const rows = (market.rows || []).filter((row) => row.fruitKey === state.fruit);
    if (!rows.length) {
      area.innerHTML = `<p class="fruit-board-empty">この市場の表に、選んだ果物はありません。</p>`;
    } else {
      const body = rows.map((row) => `<tr>
        <td>${escapeHtml(row.variety)}</td>
        <td>${escapeHtml(row.origin)}</td>
        <td>${escapeHtml(row.unitLabel)}</td>
        <td>${escapeHtml(row.tone)}</td>
        <td class="num">${formatPrice(row.high)}</td>
        <td class="num">${formatPrice(row.mid)}</td>
        <td class="num">${formatPrice(row.low)}</td>
        <td class="num">${escapeHtml(row.arrivalText || "—")}</td>
      </tr>`).join("");
      const midLabel = market.period === "monthly" ? "平均単価" : "中値";
      area.innerHTML = `<div class="fruit-board-table-wrap">
        <table class="fruit-board-table">
          <thead>
            <tr>
              <th>品種</th><th>産地</th><th>荷姿</th><th>市況</th>
              <th>高値</th><th>${midLabel}</th><th>安値</th><th>入荷</th>
            </tr>
          </thead>
          <tbody>${body}</tbody>
        </table>
      </div>`;
    }

    const links = [
      market.quoteUrl ? `<a href="${escapeAttr(market.quoteUrl)}" target="_blank" rel="noopener noreferrer">相場の原表</a>` : "",
      market.arrivalUrl && market.arrivalUrl !== market.quoteUrl
        ? `<a href="${escapeAttr(market.arrivalUrl)}" target="_blank" rel="noopener noreferrer">入荷の原表</a>`
        : "",
      market.sourceUrl ? `<a href="${escapeAttr(market.sourceUrl)}" target="_blank" rel="noopener noreferrer">${escapeHtml(market.sourceName || "出典")}</a>` : "",
    ].filter(Boolean);
    source.innerHTML = `${links.join(" · ")}${market.note ? `。${escapeHtml(market.note)}` : ""}`;
    setMessage("", false);
  }

  function escapeHtml(value) {
    return String(value || "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;");
  }

  function escapeAttr(value) {
    return escapeHtml(value).replace(/"/g, "&quot;");
  }

  async function load() {
    const loading = document.getElementById("fruit-board-loading");
    if (loading) loading.classList.remove("hidden");
    setMessage("", false);
    try {
      const response = await fetch(API);
      const data = await response.json();
      if (!response.ok || !data.success) {
        throw new Error(data.error || "市場速報を取得できませんでした");
      }
      const markets = (data.markets || []).filter((market) => market.id !== "ota");
      state.dataset = { ...data, markets };
      if (!markets.some((market) => market.id === state.marketId)) {
        state.marketId = "toyosu";
      }
      state.fruit = activeFruit();
      render();
    } catch (error) {
      setMessage(error.message || "市場速報を取得できませんでした", true);
    } finally {
      if (loading) loading.classList.add("hidden");
    }
  }

  function bind() {
    document.querySelectorAll("[name=fruit-board-market]").forEach((input) => {
      input.addEventListener("change", () => {
        if (input.disabled || !input.checked) return;
        state.marketId = input.value;
        render();
      });
    });
    document.querySelectorAll("[data-fruit-key]").forEach((button) => {
      button.addEventListener("click", () => {
        state.fruit = button.getAttribute("data-fruit-key") || "apple";
        render();
      });
    });
  }

  function boot() {
    if (!document.getElementById("fruit-board-section")) return;
    bind();
    load();
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", boot);
  } else {
    boot();
  }
})();
