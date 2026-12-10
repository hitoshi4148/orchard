const PREFS = [
  "北海道", "青森", "岩手", "宮城", "秋田", "山形", "福島", "茨城", "栃木", "群馬",
  "埼玉", "千葉", "東京", "神奈川", "新潟", "富山", "石川", "福井", "山梨", "長野",
  "岐阜", "静岡", "愛知", "三重", "滋賀", "京都", "大阪", "兵庫", "奈良", "和歌山",
  "鳥取", "島根", "岡山", "広島", "山口", "徳島", "香川", "愛媛", "高知", "福岡",
  "佐賀", "長崎", "熊本", "大分", "宮崎", "鹿児島", "沖縄",
];

export function cleanText(value) {
  return String(value || "")
    .replace(/[│|]/g, "")
    .replace(/\s+/g, "")
    .replace(/　/g, "")
    .trim();
}

export function cleanOrigin(value) {
  const compact = cleanText(value).replace(/県$|府$|都$/, "");
  if (!compact) return "";
  const hit = PREFS.find((name) => compact.startsWith(name) || name.startsWith(compact));
  if (hit && compact.length <= hit.length + 1) return hit;
  return compact;
}

export function parseNum(value) {
  const compact = String(value || "")
    .replace(/[,\s　]/g, "")
    .replace(/[−－ー―]/g, "-");
  if (!compact || compact === "-") return null;
  const match = compact.match(/-?\d+(?:\.\d+)?/);
  if (!match) return null;
  const n = Number(match[0]);
  return Number.isFinite(n) ? n : null;
}

export function formatNum(value) {
  if (value == null || Number.isNaN(value)) return "";
  const rounded = Math.round(value * 10) / 10;
  return rounded.toLocaleString("ja-JP");
}

const TONE_KEYS = ["○＃", "○#", "△＃", "△#", "⇗", "↗", "↘", "⇘", "→", "＃", "#", "○", "△"];
const TONE_LABEL = {
  "○＃": "強保合い",
  "○#": "強保合い",
  "△＃": "弱保合い",
  "△#": "弱保合い",
  "＃": "保合い",
  "#": "保合い",
  "○": "強い",
  "△": "弱い",
  "→": "保合",
  "↗": "強保合",
  "⇗": "強い",
  "↘": "弱保合",
  "⇘": "弱い",
};

export function toneLabel(value) {
  const compact = cleanText(value);
  if (!compact || compact === "-") return "";
  for (const key of TONE_KEYS) {
    if (compact.includes(key)) return TONE_LABEL[key];
  }
  return compact;
}

export function classifyFruit(value) {
  const s = cleanText(value);
  if (!s) return null;
  if (/いちご|苺|とちおとめ|とちあいか|あまおう|紅ほっぺ|きらぴ香|さぬきひめ|ゆうべに|スカイベリー|いちごさん|ゆめのか/.test(s)) {
    return "strawberry";
  }
  if (/キウイ|キーウィ|キウィ/.test(s)) return "kiwi";
  if (/メロン|アールス|クインシー|アンデス/.test(s)) return "melon";
  if (/柿|かき|富有|平核無|刀根|次郎|あんぽ|市田|ほしがき|干柿|干し柿/.test(s)) return "persimmon";
  if (/ぶどう|ブドウ|シャイン|マスカット|巨峰|ピオーネ|ナガノパープル|デラウェア|クイーンルージュ|藤稔|ベリー/.test(s)) {
    return "grape";
  }
  if (/ラ・フランス|ル・レクチェ|梨|幸水|豊水|新高|二十世紀|南水|あきづき|にっこり|西洋なし|日本なし|なし/.test(s)) {
    return "pear";
  }
  if (/りんご|リンゴ|ふじ|サンふじ|王林|ジョナ|紅玉|シナノ|つがる|津軽|陸奥|世界一|はるか|冬恋|トキ|名月|秋映|富士/.test(s)) {
    return "apple";
  }
  if (/みかん|ミカン/.test(s)) return "mikan";
  if (/すもも|プルーン|ネクタリン/.test(s)) return null;
  if (/もも|桃/.test(s)) return "peach";
  return null;
}

export function pad2(value) {
  return String(value).padStart(2, "0");
}

export function isoDate(year, month, day) {
  return `${year}-${pad2(month)}-${pad2(day)}`;
}

export function parseWarekiDate(value) {
  const match = String(value || "").match(/令和0*(\d+)年0*(\d+)月0*(\d+)日/);
  if (!match) return "";
  return isoDate(2018 + Number(match[1]), match[2], match[3]);
}

export function parseWesternDate(value) {
  const match = String(value || "").match(/(\d{4})年0*(\d{1,2})月0*(\d{1,2})日/);
  if (!match) return "";
  return isoDate(match[1], match[2], match[3]);
}

export function groupLines(items, tolerance = 2) {
  const lines = [];
  for (const item of items) {
    const s = String(item.s || "").trim();
    if (!s) continue;
    let line = lines.find((entry) => Math.abs(entry.y - item.y) <= tolerance);
    if (!line) {
      line = { y: item.y, parts: [] };
      lines.push(line);
    }
    line.parts.push({ x: item.x, s });
  }
  for (const line of lines) {
    line.parts.sort((a, b) => a.x - b.x);
  }
  lines.sort((a, b) => b.y - a.y);
  return lines;
}

export function textInX(line, min, max) {
  return line.parts
    .filter((part) => part.x >= min && part.x < max)
    .map((part) => part.s)
    .join("");
}

export function lineText(line) {
  return line.parts.map((part) => part.s).join("");
}
