/**
 * りんご / 日本なし 病害リスク — ページ固有設定（各 index.html から ORCHARD_POME_RISK_PAGE を定義して読み込む）
 */
(function () {
  const PAGE =
    window.ORCHARD_POME_RISK_PAGE ||
    ({
      cropId: "apple",
      title: "りんご病害リスク予報",
      footerVersion: "りんご病害リスク UI v0.5.0",
      settingsVariety: "apple",
    });

  window.OrchardPomeRiskPage = PAGE;
  window.ORCHARD_RISK_PAGE = PAGE;
})();