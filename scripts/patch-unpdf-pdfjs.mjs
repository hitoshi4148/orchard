/**
 * esbuild lowers class static blocks and runs them before the class binding
 * exists, so `this` / the class variable is undefined in workerd.
 * Move those initializers to after the class declaration.
 */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const sourcePath = path.join(root, "node_modules/unpdf/dist/pdfjs.mjs");
const outPath = path.join(root, "src/maff-retail-kajyu/vendor/pdfjs.mjs");

function declarationEnd(source, from) {
  let depth = 0;
  let quote = null;
  for (let i = from; i < source.length; i++) {
    const ch = source[i];
    const prev = source[i - 1];
    if (quote) {
      if (ch === quote && prev !== "\\") quote = null;
      continue;
    }
    if (ch === "'" || ch === '"' || ch === "`") {
      quote = ch;
      continue;
    }
    if (ch === "{" || ch === "(" || ch === "[") depth++;
    else if (ch === "}" || ch === ")" || ch === "]") depth--;
    else if (ch === ";" && depth === 0) return i;
  }
  throw new Error("declaration end not found");
}

function classEnd(source, classStart) {
  const open = source.indexOf("{", classStart);
  let depth = 0;
  let quote = null;
  for (let i = open; i < source.length; i++) {
    const ch = source[i];
    const prev = source[i - 1];
    if (quote) {
      if (ch === quote && prev !== "\\") quote = null;
      continue;
    }
    if (ch === "'" || ch === '"' || ch === "`") {
      quote = ch;
      continue;
    }
    if (ch === "{") depth++;
    else if (ch === "}") {
      depth--;
      if (depth === 0) return i;
    }
  }
  throw new Error("class end not found");
}

let source = fs.readFileSync(sourcePath, "utf8");

const workerBlock =
  "static{typeof window>`u`&&!e&&typeof self<`u`&&typeof self.postMessage==`function`&&`onmessage`in self&&this.initializeFromPort(self)}";
if (!source.includes(workerBlock)) {
  throw new Error("WorkerMessageHandler static block not found");
}
source = source.replace(workerBlock, "");

const workerClass = source.indexOf("WorkerMessageHandler=class{");
if (workerClass < 0) throw new Error("WorkerMessageHandler class not found");
const workerEnd = classEnd(source, workerClass);
source =
  source.slice(0, workerEnd + 1) +
  ";typeof window>`u`&&!e&&typeof self<`u`&&typeof self.postMessage==`function`&&`onmessage`in self&&WorkerMessageHandler.initializeFromPort(self)" +
  source.slice(workerEnd + 1);

const pdfBlockStart = source.indexOf("static{Oo&&");
if (pdfBlockStart < 0) throw new Error("PDFWorker static block not found");
const pdfBlockEnd = classEnd(source, pdfBlockStart);
const pdfBlock = source.slice(pdfBlockStart, pdfBlockEnd + 1);
if (!pdfBlock.includes("this._isSameOrigin")) {
  throw new Error("PDFWorker static block changed");
}
source = source.slice(0, pdfBlockStart) + source.slice(pdfBlockEnd + 1);

const pdfClass = source.indexOf("qs=class PDFWorker");
if (pdfClass < 0) throw new Error("PDFWorker class not found");
const pdfEnd = classEnd(source, pdfClass);
// PDFWorker is one declarator in a let/var list, so assignments cannot be
// inserted beside it. Put them after that declaration statement.
const statementEnd = declarationEnd(source, pdfEnd + 1);
const afterClass =
  "qs._isSameOrigin=(e,t)=>{let n=URL.parse(e);if(!n?.origin||n.origin===`null`)return!1;let r=new URL(t,n);return n.origin===r.origin};" +
  "qs._createCDNWrapper=e=>{let t=`await import(\"${e}\");`;return URL.createObjectURL(new Blob([t],{type:`text/javascript`}))};" +
  "Oo&&(GlobalWorkerOptions.workerSrc||=`./pdf.worker.mjs`);";
source = source.slice(0, statementEnd + 1) + afterClass + source.slice(statementEnd + 1);

if (source.includes("this._isSameOrigin") || source.includes("this.initializeFromPort")) {
  throw new Error("static this references remain");
}

fs.mkdirSync(path.dirname(outPath), { recursive: true });
fs.writeFileSync(outPath, source);
console.log("wrote", outPath, source.length);
