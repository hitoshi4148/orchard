/**
 * りんご / 日本なし 病害リスク — ページ固有設定（各 index.html から ORCHARD_POME_RISK_PAGE を定義して読み込む）
 */
(function () {
  const PAGE =
    window.ORCHARD_POME_RISK_PAGE ||
    ({
      cropId: "apple",
      title: "りんご病害リスク予報",
      subtitle:
        "天気のデータから「感染しそうな日」と「発病しそうな時期」をお知らせします",
      footerVersion: "りんご病害リスク UI v0.5.0",
      sibling: { href: "/portal/risk/nashi/", label: "日本なしの病害リスク予報へ" },
      settingsVariety: "apple",
    });

  window.OrchardPomeRiskPage = PAGE;
})();