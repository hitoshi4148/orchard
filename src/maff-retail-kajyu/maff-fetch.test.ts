import assert from "node:assert/strict";
import test from "node:test";
import { latestKajyuPdfUrlFromHtml } from "./maff-fetch.ts";

const pageUrl = "https://www.maff.go.jp/j/zyukyu/anpo/kouri/kouri/kajyu.html";

test("uses the PDF href published under 6.調査結果", () => {
  const html = `
    <p>その<span>調査結果は、翌週火曜日に公表します。</span></p>
    <h2>6.調査結果</h2>
    <ul><li><a href="./attach/pdf/kajyu-42.pdf">令和8年12月7日の週</a></li></ul>
  `;
  assert.equal(
    latestKajyuPdfUrlFromHtml(html, pageUrl),
    "https://www.maff.go.jp/j/zyukyu/anpo/kouri/kouri/attach/pdf/kajyu-42.pdf"
  );
});

test("does not keep an older PDF name when the survey link changes", () => {
  const html = `
    <h2>6.調査結果</h2>
    <a href="./attach/pdf/kajyu-43.pdf">next</a>
    <p>archived kajyu-42.pdf</p>
  `;
  assert.equal(
    latestKajyuPdfUrlFromHtml(html, pageUrl),
    "https://www.maff.go.jp/j/zyukyu/anpo/kouri/kouri/attach/pdf/kajyu-43.pdf"
  );
});
