/**
 * 病害リスク予報 — 地点は Lab / OrchardLocationCookie のみ編集、各画面⚙は表示＋誘導
 */
const OrchardRiskLocationUI = (function () {
  const LAB_HREF = "/portal/lab/";

  function escapeHtml(text) {
    const div = document.createElement("div");
    div.textContent = text ?? "";
    return div.innerHTML;
  }

  function formatLabel() {
    if (typeof OrchardLocationCookie !== "undefined") {
      return OrchardLocationCookie.formatLabel();
    }
    return "未設定";
  }

  function hasCoordinates() {
    if (typeof OrchardLocationCookie !== "undefined") {
      return OrchardLocationCookie.hasCoordinates();
    }
    return false;
  }

  function settingsBlockHtml() {
    const label = formatLabel();
    const unset = !hasCoordinates();
    return `<fieldset class="orchard-risk-loc-fieldset">
      <legend class="orchard-risk-loc-legend">地点（読み取り専用）</legend>
      <p class="orchard-risk-loc-label">${escapeHtml(label)}</p>
      ${
        unset
          ? '<p class="orchard-risk-loc-warn" role="status">地点が未設定です。気象連携の予報を表示するには Lab で設定してください。</p>'
          : ""
      }
      <p class="orchard-risk-loc-actions">
        <a class="orchard-risk-lab-link" href="${LAB_HREF}">果樹園しごとで地点を変更</a>
      </p>
      <p class="orchard-risk-loc-help apple-risk-fine-print">緯度・経度は Lab の ⚙ 設定と Cookie で共有されます。</p>
    </fieldset>`;
  }

  function metaLocationHtml() {
    const unset = !hasCoordinates();
    const label = formatLabel();
    if (unset) {
      return `<span class="orchard-risk-loc-meta orchard-risk-loc-meta--unset"><strong>地点:</strong> 未設定 — <a href="${LAB_HREF}">Lab で設定</a></span>`;
    }
    return `<span class="orchard-risk-loc-meta"><strong>地点:</strong> ${escapeHtml(label)}</span>`;
  }

  return {
    LAB_HREF,
    formatLabel,
    hasCoordinates,
    settingsBlockHtml,
    metaLocationHtml,
  };
})();