import { unzipSync, strFromU8 } from "fflate";
import {
  classifyFruit,
  cleanOrigin,
  cleanText,
  formatNum,
  groupLines,
  lineText,
  parseNum,
  parseWarekiDate,
  parseWesternDate,
  textInX,
  toneLabel,
} from "./text.mjs";

const UA = "orchard-local/0.1 (contact: hitoshi.yoshinobu@gmail.com)";

let extractPdfPages = async function extractPdfPagesUnconfigured() {
  throw new Error("PDF extractor is not configured");
};

export function setExtractPdfPages(fn) {
  extractPdfPages = fn;
}

export async function fetchBytes(url) {
  const response = await fetch(url, {
    headers: { "User-Agent": UA, Accept: "*/*" },
    signal: AbortSignal.timeout(25000),
  });
  if (!response.ok) {
    throw new Error(`HTTP ${response.status}`);
  }
  return new Uint8Array(await response.arrayBuffer());
}

export async function fetchHtml(url) {
  const response = await fetch(url, {
    headers: { "User-Agent": UA, Accept: "text/html" },
    signal: AbortSignal.timeout(25000),
  });
  if (!response.ok) {
    throw new Error(`HTTP ${response.status}`);
  }
  return response.text();
}

function row(partial) {
  return {
    fruitKey: partial.fruitKey,
    variety: partial.variety || "",
    origin: partial.origin || "",
    unitLabel: partial.unitLabel || "",
    tone: partial.tone || "",
    high: partial.high ?? null,
    mid: partial.mid ?? null,
    low: partial.low ?? null,
    arrivalText: partial.arrivalText || "",
  };
}

function baseMarket(partial) {
  return {
    id: partial.id,
    name: partial.name,
    period: partial.period,
    periodLabel: partial.periodLabel,
    targetDate: partial.targetDate || "",
    weather: partial.weather || "",
    tone: partial.tone || "",
    totalArrivalText: partial.totalArrivalText || "",
    fruitArrivalLabel: partial.fruitArrivalLabel || "入荷",
    fruitArrival: partial.fruitArrival || {},
    note: partial.note || "",
    sourceName: partial.sourceName,
    sourceUrl: partial.sourceUrl,
    quoteUrl: partial.quoteUrl || partial.sourceUrl,
    arrivalUrl: partial.arrivalUrl || "",
    status: partial.status || "ok",
    error: partial.error || "",
    rows: partial.rows || [],
  };
}

function failedMarket(id, name, sourceName, sourceUrl, error) {
  return baseMarket({
    id,
    name,
    period: "daily",
    periodLabel: "",
    sourceName,
    sourceUrl,
    status: "error",
    error: error instanceof Error ? error.message : String(error),
  });
}

const OTA_QUOTE_URL = "https://www.tokyo-seika.co.jp/corp/wp-content/uploads/2022/11/kajiso.pdf";
const OTA_ARRIVAL_URL = "https://www.tokyo-seika.co.jp/corp/wp-content/uploads/2022/01/kajinyuka.pdf";

function otaField(rel) {
  if (rel < 36) return "item";
  if (rel < 92) return "variety";
  if (rel < 135) return "origin";
  if (rel < 170) return "unit";
  if (rel < 200) return "high";
  if (rel < 235) return "mid";
  if (rel < 270) return "low";
  return "tone";
}

function parseOtaQuote(items) {
  const lines = groupLines(items);
  const joined = lines.map((line) => lineText(line)).join("\n");
  const targetDate = parseWesternDate(joined);
  const weatherMatch = joined.match(/天候([^)）\n]{1,8})/);
  const weather = weatherMatch ? cleanText(weatherMatch[1]) : "";
  const toneMatch = joined.match(/本日の市況（([^）]+)）/) || joined.match(/本日の市況([^\n（]{1,8})/);
  let tone = "";
  const toneLine = lines.find((line) => lineText(line).includes("本日の市況"));
  if (toneLine) {
    const raw = textInX(toneLine, 150, 240);
    tone = cleanText(raw).replace(/[()（）]/g, "");
  }
  if (!tone && toneMatch) tone = cleanText(toneMatch[1]);
  const totalMatch = joined.match(/総入荷量（?([\d,.]+)/);
  const total = totalMatch ? parseNum(totalMatch[1]) : null;
  const columns = [
    { x0: 30, x1: 340 },
    { x0: 340, x1: 650 },
    { x0: 650, x1: 980 },
  ];
  const rows = [];
  for (const column of columns) {
    let item = "";
    let variety = "";
    for (const line of lines) {
      if (line.y > 610 || line.y < 40) continue;
      const buckets = { item: "", variety: "", origin: "", unit: "", high: "", mid: "", low: "", tone: "" };
      for (const part of line.parts) {
        if (part.x < column.x0 || part.x >= column.x1) continue;
        buckets[otaField(part.x - column.x0)] += part.s;
      }
      const itemText = cleanText(buckets.item);
      const varietyText = cleanText(buckets.variety);
      if (itemText && itemText !== "かんきつ" && itemText !== "ほしがき") item = itemText;
      if (varietyText) variety = varietyText;
      const origin = cleanOrigin(buckets.origin);
      const high = parseNum(buckets.high);
      const mid = parseNum(buckets.mid);
      const low = parseNum(buckets.low);
      if (!origin || (high == null && mid == null && low == null)) continue;
      const name = variety || item;
      const fruitKey = classifyFruit(name) || classifyFruit(item);
      if (!fruitKey) continue;
      rows.push(row({
        fruitKey,
        variety: name,
        origin,
        unitLabel: cleanText(buckets.unit),
        tone: toneLabel(buckets.tone),
        high,
        mid,
        low,
      }));
    }
  }
  return {
    targetDate,
    weather,
    tone,
    totalArrivalText: total == null ? "" : `${formatNum(total)} t`,
    rows,
  };
}

function parseOtaArrivalSummary(items) {
  const lines = groupLines(items);
  const label = lines.find((line) => {
    const text = lineText(line);
    return text.includes("みかん") && text.includes("りんご") && text.includes("アールス") && !text.includes("│");
  });
  if (!label) return {};
  const numLine = lines
    .filter((line) => line.y < label.y && line.y > label.y - 22)
    .map((line) => ({
      line,
      nums: line.parts.map((part) => parseNum(part.s)).filter((n) => n != null && n >= 1),
    }))
    .filter((entry) => entry.nums.length >= 6)
    .sort((a, b) => b.line.y - a.line.y)[0];
  if (!numLine) return {};
  const nums = numLine.line.parts
    .map((part) => ({ x: part.x, n: parseNum(part.s) }))
    .filter((part) => part.n != null)
    .sort((a, b) => a.x - b.x)
    .map((part) => part.n);
  const keys = ["total", "mikan", "apple", "persimmon", "strawberry", "persimmonDried", "melon", "other"];
  const out = {};
  nums.forEach((n, index) => {
    if (keys[index]) out[keys[index]] = n;
  });
  return out;
}

function tonsText(value) {
  return value == null ? "" : `${formatNum(value)} t`;
}

export async function loadOta() {
  const sourceUrl = "https://www.tokyo-seika.co.jp/";
  try {
    const [quotePdf, arrivalPdf] = await Promise.all([
      fetchBytes(OTA_QUOTE_URL),
      fetchBytes(OTA_ARRIVAL_URL),
    ]);
    const quotePages = await extractPdfPages(quotePdf);
    const arrivalPages = await extractPdfPages(arrivalPdf);
    const quote = parseOtaQuote(quotePages[0] || []);
    const summary = parseOtaArrivalSummary(arrivalPages[0] || []);
    const fruitArrival = {
      mikan: tonsText(summary.mikan),
      apple: tonsText(summary.apple),
      persimmon: [tonsText(summary.persimmon), summary.persimmonDried != null ? `干し柿 ${tonsText(summary.persimmonDried)}` : ""]
        .filter(Boolean)
        .join("、"),
      strawberry: tonsText(summary.strawberry),
      melon: tonsText(summary.melon),
    };
    return baseMarket({
      id: "ota",
      name: "大田",
      period: "daily",
      periodLabel: "当日の朝の速報",
      targetDate: quote.targetDate,
      weather: quote.weather,
      tone: quote.tone,
      totalArrivalText: quote.totalArrivalText,
      fruitArrival,
      fruitArrivalLabel: "品目計",
      note: "相場は荷姿あたりの税込価格です。入荷は品目計で、産地ごとの数量は原表にあります。",
      sourceName: "東京青果（大田市場）",
      sourceUrl,
      quoteUrl: OTA_QUOTE_URL,
      arrivalUrl: OTA_ARRIVAL_URL,
      rows: quote.rows,
    });
  } catch (error) {
    return failedMarket("ota", "大田", "東京青果（大田市場）", sourceUrl, error);
  }
}

const TOYOSU_PAGE = "https://www.city-seika.com/today/";

function parseToyosu(items, targetDate) {
  const columns = [
    { name: [55, 155], origin: [155, 210], unit: [210, 248], pack: [248, 285], grade: [285, 328], tone: [328, 370], price: [370, 430] },
    { name: [420, 520], origin: [515, 575], unit: [570, 615], pack: [610, 645], grade: [640, 688], tone: [688, 730], price: [730, 830] },
  ];
  const lines = groupLines(items, 3);
  const rows = [];
  for (const column of columns) {
    let variety = "";
    let lastRow = null;
    let lastY = null;
    for (const line of lines) {
      if (line.y > 530 || line.y < 50) continue;
      const name = cleanText(textInX(line, column.name[0], column.name[1]));
      const origin = cleanOrigin(textInX(line, column.origin[0], column.origin[1]));
      const unit = cleanText(textInX(line, column.unit[0], column.unit[1]));
      const pack = cleanText(textInX(line, column.pack[0], column.pack[1]));
      const grade = cleanText(textInX(line, column.grade[0], column.grade[1]));
      const tone = toneLabel(textInX(line, column.tone[0], column.tone[1]));
      const price = parseNum(textInX(line, column.price[0], column.price[1]));
      if (name && name !== "〃") variety = name;
      if (!name && price == null && origin) {
        if (lastRow && lastY != null && lastY - line.y <= 12) {
          lastRow.origin = cleanOrigin(`${lastRow.origin}${origin}`);
        }
        continue;
      }
      const originText = origin;
      if (!variety || price == null) continue;
      const fruitKey = classifyFruit(variety);
      if (!fruitKey) continue;
      lastRow = row({
        fruitKey,
        variety,
        origin: originText,
        unitLabel: [unit ? `${unit}kg` : "", pack, grade].filter(Boolean).join(" "),
        tone,
        mid: price,
      });
      lastY = line.y;
      rows.push(lastRow);
    }
  }
  return baseMarket({
    id: "toyosu",
    name: "豊洲",
    period: "daily",
    periodLabel: "当日の相場",
    targetDate,
    note: "価格は税込の1本です。果実の入荷数量という独立した表は、このページにはありません。",
    sourceName: "東京シティ青果（豊洲市場）",
    sourceUrl: TOYOSU_PAGE,
    rows,
  });
}

export async function loadToyosu() {
  try {
    const html = await fetchHtml(TOYOSU_PAGE);
    const link = html.match(/href="([^"]*\/k\d{8}\.pdf)"/);
    if (!link) throw new Error("果実の相場表のリンクがありません");
    const pdfUrl = new URL(link[1], TOYOSU_PAGE).href;
    const targetDate = parseWarekiDate(html);
    const pages = await extractPdfPages(await fetchBytes(pdfUrl));
    return parseToyosu(pages[0] || [], targetDate);
  } catch (error) {
    return failedMarket("toyosu", "豊洲", "東京シティ青果（豊洲市場）", TOYOSU_PAGE, error);
  }
}

const SAPPORO_URL = "https://www.sapporo-market.gr.jp/kaisetsusya/seika/aggregate/before_result.php";

function cellText(td) {
  return td
    .replace(/<[^>]+>/g, "")
    .replace(/&nbsp;/gi, " ")
    .replace(/&amp;/g, "&")
    .replace(/\s+/g, " ")
    .trim();
}

function isBlankCell(value) {
  const compact = cleanText(value);
  return !compact || compact === "-" || compact === "−";
}

export async function loadSapporo() {
  try {
    const html = await fetchHtml(SAPPORO_URL);
    const dateMatch = html.match(/＜(\d{4}年\d{1,2}月\d{1,2}日)/);
    const targetDate = dateMatch ? parseWesternDate(dateMatch[1]) : "";
    const totalMatch = html.match(/果物<\/td>\s*<td[^>]*>\s*([\d.]+)/);
    const fruitStart = html.indexOf("＜果実＞");
    if (fruitStart < 0) throw new Error("果実の表がありません");
    const fruitHtml = html.slice(fruitStart);
    const end = fruitHtml.indexOf("</table>");
    const table = end > 0 ? fruitHtml.slice(0, end) : fruitHtml;
    const rows = [];
    let variety = "";
    for (const match of table.matchAll(/<tr[^>]*>([\s\S]*?)<\/tr>/g)) {
      const cells = [...match[1].matchAll(/<td([^>]*)>([\s\S]*?)<\/td>/g)].map((td) => cellText(td[2]));
      if (cells.length < 10) continue;
      if (cells[0].includes("主要な品目") || cells[0].includes("高値")) continue;
      if (!isBlankCell(cells[0])) variety = cleanText(cells[0]);
      const fruitKey = classifyFruit(variety);
      if (!fruitKey) continue;
      const qty = parseNum(cells[2]);
      const high = parseNum(cells[7]);
      const mid = parseNum(cells[8]);
      const low = parseNum(cells[9]);
      if (qty == null && high == null && mid == null && low == null) continue;
      const grade = [cells[5], cells[6]].map((value) => cleanText(value)).filter(Boolean).join(" ");
      rows.push(row({
        fruitKey,
        variety,
        origin: cleanOrigin(cells[3]),
        unitLabel: cells[4] ? `${cleanText(cells[4])}kg` : "",
        tone: [cleanText(cells[1]), grade].filter(Boolean).join(" "),
        high,
        mid,
        low,
        arrivalText: qty == null ? "" : `${formatNum(qty)} t`,
      }));
    }
    return baseMarket({
      id: "sapporo",
      name: "札幌",
      period: "daily",
      periodLabel: "前日の実績",
      targetDate,
      totalArrivalText: totalMatch ? `${formatNum(parseNum(totalMatch[1]))} t` : "",
      note: "高値・中値・安値は荷姿あたりです。市況の列は取引方法と等級・階級です。",
      sourceName: "札幌市中央卸売市場",
      sourceUrl: SAPPORO_URL,
      rows,
    });
  } catch (error) {
    return failedMarket("sapporo", "札幌", "札幌市中央卸売市場", SAPPORO_URL, error);
  }
}

const YOKOHAMA_PAGE = "https://www.yokohama-marunaka.co.jp/group/yms/introduction.html";
const YOKOHAMA_PRICE = "https://www.yokohama-marunaka.co.jp/Portals/0/ann/WholeSalePrice.pdf";
const YOKOHAMA_PLAN = "https://www.yokohama-marunaka.co.jp/Portals/0/ann/EstimatedWholeSaleQuantity.pdf";

function parseYokohamaPrice(items) {
  const lines = groupLines(items);
  const joined = lines.map((line) => lineText(line)).join("\n");
  const targetDate = parseWarekiDate(joined);
  const totalMatch = joined.match(/果実\s*([\d,.]+)\s*トン/);
  const rows = [];
  let variety = "";
  let sawFruit = false;
  for (const line of lines) {
    const marker = cleanText(textInX(line, 480, 560));
    if (marker === "果実") {
      sawFruit = true;
      continue;
    }
    if (!sawFruit) continue;
    if (line.y > 540) continue;
    const name = cleanText(textInX(line, 490, 590));
    const qty = parseNum(textInX(line, 590, 645));
    const unit = cleanText(textInX(line, 645, 678));
    const origin = cleanOrigin(textInX(line, 678, 740));
    const high = parseNum(textInX(line, 735, 792));
    const mid = parseNum(textInX(line, 792, 845));
    const low = parseNum(textInX(line, 845, 920));
    if (name && name !== "品目" && name !== "販売数量") variety = name;
    const fruitKey = classifyFruit(variety);
    if (!fruitKey || !origin) continue;
    if (high == null && mid == null && low == null && qty == null) continue;
    rows.push(row({
      fruitKey,
      variety,
      origin,
      unitLabel: unit,
      tone: "相対",
      high,
      mid,
      low,
      arrivalText: qty == null ? "" : `${formatNum(qty)} t`,
    }));
  }
  return {
    targetDate,
    totalArrivalText: totalMatch ? `${formatNum(parseNum(totalMatch[1]))} t` : "",
    rows,
  };
}

function parseYokohamaPlan(items) {
  const lines = groupLines(items);
  const joined = lines.map((line) => lineText(line)).join("\n");
  const targetDate = parseWesternDate(joined);
  const fruitArrival = {};
  const names = [
    ["mikan", "みかん"],
    ["apple", "りんご"],
    ["strawberry", "いちご"],
    ["melon", "アールス"],
    ["pear", "なし"],
    ["grape", "ぶどう"],
    ["persimmon", "柿"],
    ["kiwi", "キウイ"],
    ["peach", "もも"],
  ];
  for (const line of lines) {
    const name = cleanText(textInX(line, 290, 390));
    const qty = parseNum(textInX(line, 490, 560));
    if (!name || qty == null) continue;
    const hit = names.find((entry) => name.includes(entry[1]));
    if (!hit || fruitArrival[hit[0]]) continue;
    fruitArrival[hit[0]] = `${formatNum(qty)} t`;
  }
  return { targetDate, fruitArrival };
}

export async function loadYokohama() {
  try {
    const [pricePdf, planPdf] = await Promise.all([
      fetchBytes(YOKOHAMA_PRICE),
      fetchBytes(YOKOHAMA_PLAN),
    ]);
    const pricePages = await extractPdfPages(pricePdf);
    const planPages = await extractPdfPages(planPdf);
    const priceItems = pricePages.find((items) => items.some((item) => item.s.includes("相対売"))) || pricePages[1] || [];
    const planItems = planPages.find((items) => items.some((item) => String(item.s).includes("相対"))) || planPages[1] || [];
    const price = parseYokohamaPrice(priceItems);
    const plan = parseYokohamaPlan(planItems);
    const planNote = plan.targetDate && plan.targetDate !== price.targetDate
      ? `価格と販売数量は${price.targetDate || "価格表の日付"}の相対売です。見出しの予定は${plan.targetDate}の相対予定数量です。`
      : "価格と販売数量は相対売です。";
    return baseMarket({
      id: "yokohama",
      name: "横浜中央",
      period: "daily",
      periodLabel: "相対売の実績",
      targetDate: price.targetDate,
      totalArrivalText: price.totalArrivalText,
      fruitArrival: plan.fruitArrival,
      fruitArrivalLabel: "予定（相対）",
      note: `${planNote} 市のページは卸の公表資料へ案内しています。`,
      sourceName: "横浜丸中青果（横浜市中央卸売市場本場）",
      sourceUrl: YOKOHAMA_PAGE,
      quoteUrl: YOKOHAMA_PRICE,
      arrivalUrl: YOKOHAMA_PLAN,
      rows: price.rows,
    });
  } catch (error) {
    return failedMarket("yokohama", "横浜中央", "横浜丸中青果（横浜市中央卸売市場本場）", YOKOHAMA_PAGE, error);
  }
}

const KYOTO_INDEX = "https://www.city.kyoto.lg.jp/sankan/page/0000350833.html";

function kyotoReportLinks(html) {
  const links = [...html.matchAll(/<a href="(https:\/\/www\.city\.kyoto\.lg\.jp\/sankan\/page\/\d+\.html)">月報青果部（令和\d+（(\d{4})）年(\d{1,2})月）/g)];
  links.sort((a, b) => Number(a[2]) * 12 + Number(a[3]) - (Number(b[2]) * 12 + Number(b[3])));
  return links;
}

export async function probeFruitBoardSources() {
  const [toyosuHtml, sapporoHtml, priceHead, planHead, kyotoHtml] = await Promise.all([
    fetchHtml(TOYOSU_PAGE),
    fetchHtml(SAPPORO_URL),
    fetch(YOKOHAMA_PRICE, {
      method: "HEAD",
      headers: { "User-Agent": UA },
      signal: AbortSignal.timeout(25000),
    }),
    fetch(YOKOHAMA_PLAN, {
      method: "HEAD",
      headers: { "User-Agent": UA },
      signal: AbortSignal.timeout(25000),
    }),
    fetchHtml(KYOTO_INDEX),
  ]);
  const toyosu = toyosuHtml.match(/\/k(\d{8})\.pdf/)?.[1] || "";
  if (!toyosu) throw new Error("豊洲の相場表を確認できません");
  const sapporo = sapporoHtml.match(/＜(\d{4}年\d{1,2}月\d{1,2}日)/)?.[1] || "";
  if (!sapporo) throw new Error("札幌の日付を確認できません");
  if (!priceHead.ok || !planHead.ok) throw new Error("横浜の原表を確認できません");
  const yokohama = [
    priceHead.headers.get("etag") || priceHead.headers.get("last-modified") || "",
    planHead.headers.get("etag") || planHead.headers.get("last-modified") || "",
  ].join("|");
  const kyoto = kyotoReportLinks(kyotoHtml).at(-1)?.[1] || "";
  if (!kyoto) throw new Error("京都の月報を確認できません");
  return `toyosu:${toyosu}\nsapporo:${sapporo}\nyokohama:${yokohama}\nkyoto:${kyoto}`;
}

function sharedStrings(xml) {
  const values = [];
  for (const match of xml.matchAll(/<si\b[^>]*>([\s\S]*?)<\/si>/g)) {
    const text = match[1].match(/<t[^>]*>([\s\S]*?)<\/t>/);
    values.push(text ? text[1] : "");
  }
  return values;
}

function parseKyotoSheet(buffer) {
  const files = unzipSync(buffer);
  const strings = sharedStrings(strFromU8(files["xl/sharedStrings.xml"]));
  const sheet = strFromU8(files["xl/worksheets/sheet1.xml"]);
  const rows = [];
  let variety = "";
  let title = "";
  for (const rowMatch of sheet.matchAll(/<row\b[^>]*>([\s\S]*?)<\/row>/g)) {
    const cells = {};
    for (const cell of rowMatch[1].matchAll(/<c r="([A-Z]+)\d+"([^>]*)>(?:<v>([\s\S]*?)<\/v>)?/g)) {
      const column = cell[1];
      const attrs = cell[2] || "";
      let value = cell[3] || "";
      if (attrs.includes('t="s"')) value = strings[Number(value)] || "";
      cells[column] = value;
    }
    if (cells.A && String(cells.A).startsWith("月報")) title = cleanText(cells.A);
    const itemRaw = cleanText(cells.A || "").replace(/^\d+/, "");
    if (itemRaw && itemRaw !== "品目" && itemRaw !== "総計" && !itemRaw.startsWith("月報")) variety = itemRaw;
    const originRaw = cleanText(cells.B || "").replace(/^\d+/, "");
    if (!variety || !originRaw || originRaw === "産地") continue;
    const fruitKey = classifyFruit(variety);
    if (!fruitKey) continue;
    const qty = parseNum(cells.C);
    const avg = parseNum(cells.E);
    if (qty == null && avg == null) continue;
    rows.push(row({
      fruitKey,
      variety,
      origin: cleanOrigin(originRaw),
      unitLabel: "kg",
      tone: "",
      mid: avg == null ? null : Math.round(avg),
      arrivalText: qty == null ? "" : `${formatNum(qty)} kg`,
    }));
  }
  const month = title.match(/令和0*(\d+)年0*(\d+)月/);
  const targetDate = month ? `${2018 + Number(month[1])}-${String(month[2]).padStart(2, "0")}` : "";
  return { targetDate, title, rows };
}

export async function loadKyoto() {
  try {
    const indexHtml = await fetchHtml(KYOTO_INDEX);
    const latest = kyotoReportLinks(indexHtml).at(-1);
    if (!latest) throw new Error("月報の一覧がありません");
    const pageHtml = await fetchHtml(latest[1]);
    const file = pageHtml.match(/href="(\.\/cmsfiles[^"]*hinmokukajitu[^"]+\.xlsx)"/);
    if (!file) throw new Error("果実の月報ファイルがありません");
    const baseTag = pageHtml.match(/<base href="([^"]+)"/i);
    const xlsxUrl = new URL(file[1], baseTag ? baseTag[1] : latest[1]).href;
    const parsed = parseKyotoSheet(await fetchBytes(xlsxUrl));
    return baseMarket({
      id: "kyoto",
      name: "京都中央",
      period: "monthly",
      periodLabel: "月次",
      targetDate: parsed.targetDate,
      note: "日次の果実相場表は市のサイトに見当たらないため、月報の果実入荷です。中値の列は月間平均単価（円/kg）です。",
      sourceName: "京都市中央卸売市場第一市場",
      sourceUrl: latest[1],
      quoteUrl: xlsxUrl,
      arrivalUrl: xlsxUrl,
      rows: parsed.rows,
    });
  } catch (error) {
    return failedMarket("kyoto", "京都中央", "京都市中央卸売市場第一市場", KYOTO_INDEX, error);
  }
}
