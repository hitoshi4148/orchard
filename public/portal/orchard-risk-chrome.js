/**
 * 果樹病害リスク UI — 共通ヘッダー・セクション・文言（りんご・なし・もも・ぶどう／キウイ追加時は CROP_* を拡張）
 */
(function (global) {
  const CROP_EMOJI = {
    apple: "🍎",
    nashi: "🍐",
    peach: "🍑",
    grape: "🍇",
    kiwi: "🥝",
  };

  const CROP_NAV = [
    { id: "apple", href: "/portal/risk/", label: "りんご" },
    { id: "nashi", href: "/portal/risk/nashi/", label: "日本なし" },
    { id: "grape", href: "/portal/grape-risk/", label: "ぶどう" },
    { id: "peach", href: "/portal/peach-risk/", label: "もも" },
    { id: "kiwi", href: "/portal/kiwi-risk/", label: "キウイ" },
  ];

  const COPY = {
    demoBadge: "参考表示",
    demoParen: "（参考表示）",
    demoSectionSuffix: "・参考表示",
    fetching:
      "気象データを更新しています…（下記は直前の表示または参考表示です）",
    liveFetchTimeoutMs: 36_000,
    liveFetchTimeoutMessage:
      "気象データの取得がタイムアウトしました。再読み込みしてください。",
    infectionLead:
      "これから6日間、感染のリスクが高いかどうかを色で示します。表の病害名を押すと、下に参考写真と説明が常に表示されます。",
  };

  function pageConfig() {
    return (
      global.ORCHARD_RISK_PAGE ||
      global.OrchardPomeRiskPage ||
      global.ORCHARD_POME_RISK_PAGE || {
        cropId: "apple",
        title: "りんご病害リスク予報",
      }
    );
  }

  function escapeHtml(text) {
    const div = document.createElement("div");
    div.textContent = text ?? "";
    return div.innerHTML;
  }

  function displayText(text) {
    return typeof global.OrchardTermGlossary !== "undefined"
      ? global.OrchardTermGlossary.enrich(text ?? "")
      : escapeHtml(text);
  }

  /** 内部レベル caution / medium を CSS 用に正規化 */
  function riskCssClass(levelKey) {
    if (levelKey === "caution" || levelKey === "medium") return "risk-medium";
    if (levelKey === "high") return "risk-high";
    return "risk-low";
  }

  function riskPillFromMeta(meta) {
    if (!meta) return "";
    const cls = meta.className || riskCssClass(meta.levelKey);
    return `<span class="orchard-risk-pill ${escapeHtml(cls)}">${displayText(meta.label)}</span>`;
  }

  function riskPill(levelKey, riskTable) {
    const meta = riskTable?.[levelKey];
    if (!meta) return "";
    const cls = meta.className || riskCssClass(levelKey);
    return `<span class="orchard-risk-pill ${escapeHtml(cls)}">${displayText(meta.label)}</span>`;
  }

  function renderTitleHeading(titleText, cropId) {
    const title = escapeHtml(titleText);
    const emoji = CROP_EMOJI[cropId];
    if (!emoji) {
      return `<h1>${title}</h1>`;
    }
    return `<div class="orchard-risk-title-band">
      <div class="orchard-risk-title-row">
        <span class="orchard-risk-crop-mark orchard-risk-crop-mark--emoji" aria-hidden="true">${emoji}</span>
        <h1>${title}</h1>
      </div>
    </div>`;
  }

  /**
   * @param {{ id: string, title: string, titleSuffix?: string, lead?: string, leadClass?: string, body: string, variant?: string }} opts
   */
  function renderSection(opts) {
    const leadClass = opts.leadClass ? ` ${opts.leadClass}` : "";
    const variant = opts.variant ? ` orchard-risk-section--${opts.variant}` : "";
    const lead = opts.lead
      ? `<p class="orchard-risk-section__lead${leadClass}">${opts.lead}</p>`
      : "";
    const suffix = opts.titleSuffix ?? "";
    return `<section class="orchard-risk-section${variant}" aria-labelledby="${escapeHtml(opts.id)}">
      <h2 id="${escapeHtml(opts.id)}" class="orchard-risk-section__title">${displayText(opts.title)}${suffix}</h2>
      ${lead}
      ${opts.body ?? ""}
    </section>`;
  }

  function sectionTitleSuffix(isLive) {
    return isLive ? "" : COPY.demoSectionSuffix;
  }

  function demoBadge(label) {
    const text = label || COPY.demoBadge;
    return `<span class="orchard-risk-demo-badge">${displayText(text)}</span>`;
  }

  function renderHeaderBar({ title, cropId, settingsBtnId }) {
    const btnId = settingsBtnId ? ` id="${escapeHtml(settingsBtnId)}"` : "";
    return `<div class="orchard-risk-header-bar">
      <div class="orchard-risk-header-bar__intro">
        ${renderTitleHeading(title, cropId)}
      </div>
      <button type="button" class="settings-btn"${btnId} aria-label="設定">⚙ 設定</button>
    </div>`;
  }

  function renderMetaRow(innerHtml) {
    return `<div class="orchard-risk-meta">${innerHtml}</div>`;
  }

  function armLiveFetchTimeout(abortController, ms = COPY.liveFetchTimeoutMs) {
    return window.setTimeout(() => abortController.abort(), ms);
  }

  function isLiveFetchTimeout(abortError) {
    return abortError?.name === "AbortError";
  }

  function renderFetchingLoader() {
    return `<div class="portal-loader" role="status" aria-live="polite"><span class="portal-loader-ring" aria-hidden="true"></span><span class="portal-loader-label">${displayText(COPY.fetching)}</span></div>`;
  }

  function renderStatusBanners({ fetchError, liveFetchInProgress, fallbackNote }) {
    const note = fallbackNote || COPY.demoParen;
    if (fetchError) {
      return `<p class="orchard-risk-banner orchard-risk-banner--error" role="alert">${displayText(fetchError)}${escapeHtml(note)}</p>`;
    }
    if (liveFetchInProgress) {
      return renderFetchingLoader();
    }
    return "";
  }

  function renderFooterNavHtml(currentCropId) {
    const items = CROP_NAV.map((c) => {
      if (c.id === currentCropId) {
        return `<li><span aria-current="page">${escapeHtml(c.label)}</span></li>`;
      }
      return `<li><a href="${escapeHtml(c.href)}">${escapeHtml(c.label)}</a></li>`;
    }).join("");
    return `<nav class="orchard-risk-footer-nav" aria-label="他の果樹の病害リスク予報">
      <p class="orchard-risk-footer-nav-title">他の果樹の病害リスク予報</p>
      <ul class="orchard-risk-footer-nav-list">${items}</ul>
    </nav>`;
  }

  function bindSettingsModal({
    modal,
    backdrop,
    cancelBtn,
    saveBtn,
    openBtn,
    onOpen,
    onSave,
  }) {
    const open = () => {
      onOpen?.();
      modal?.classList.remove("hidden");
    };
    const close = () => modal?.classList.add("hidden");
    openBtn?.addEventListener("click", open);
    cancelBtn?.addEventListener("click", close);
    backdrop?.addEventListener("click", close);
    saveBtn?.addEventListener("click", () => {
      onSave?.();
      close();
    });
    return { open, close };
  }

  const OrchardRiskChrome = {
    CROP_EMOJI,
    CROP_NAV,
    COPY,
    pageConfig,
    escapeHtml,
    displayText,
    riskCssClass,
    riskPillFromMeta,
    riskPill,
    renderTitleHeading,
    renderSection,
    sectionTitleSuffix,
    demoBadge,
    renderHeaderBar,
    renderMetaRow,
    renderFetchingLoader,
    renderStatusBanners,
    armLiveFetchTimeout,
    isLiveFetchTimeout,
    renderFooterNavHtml,
    bindSettingsModal,
  };

  global.OrchardRiskChrome = OrchardRiskChrome;
})(typeof window !== "undefined" ? window : globalThis);