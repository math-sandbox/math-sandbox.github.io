(function (root) {
"use strict";
var E = root.msExact;
if (!E && typeof require === "function") E = require("./widget-exact.js");
var ML = root.msMathLayout;
if (!ML && typeof require === "function") ML = require("./ms-mathlayout.js");
var Q = E.Q, Z = Q.make(0), ONE = Q.make(1);

function comb(n, r) {
  n = n | 0; r = r | 0;
  if (r < 0 || n < 0 || r > n) return 0n;
  if (r > n - r) r = n - r;
  var c = 1n, i;
  for (i = 1; i <= r; i++) c = c * BigInt(n - r + i) / BigInt(i);
  return c;
}
function combN(n, r) { return Number(comb(n, r)); }
function gcdB(a, b) {
  a = a < 0n ? -a : a; b = b < 0n ? -b : b;
  while (b) { var t = a % b; a = b; b = t; }
  return a || 1n;
}
function formatSf3(x) {
  if (!isFinite(x)) return "";
  if (x === 0) return "0";
  var neg = x < 0, ax = Math.abs(x);
  var s = ax.toPrecision(3);
  if (/e/i.test(s)) s = s.replace(/e\+/i, "e");
  return (neg ? "-" : "") + s;
}
function formatDp(x, dp) {
  if (!isFinite(x)) return "";
  var s = Number(x).toFixed(dp);
  if (/\./.test(s)) s = s.replace(/0+$/, "").replace(/\.$/, "");
  return s === "-0" ? "0" : s;
}
function decStr(q) {
  if (!q) return "";
  if (q[1] === 1n) return q[0].toString();
  var t = q[1];
  while (t % 2n === 0n) t /= 2n;
  while (t % 5n === 0n) t /= 5n;
  if (t !== 1n) return "";
  var v = Number(q[0]) / Number(q[1]), places = 0, dd = q[1];
  while (dd > 1n && places < 12) {
    if (dd % 10n === 0n) { dd /= 10n; places++; }
    else if (dd % 2n === 0n) { dd /= 2n; places++; }
    else if (dd % 5n === 0n) { dd /= 5n; places++; }
    else break;
  }
  return v.toFixed(places);
}
function isFracInput(s) { return /^\s*[+-]?\d+\s*\/\s*\d+\s*$/.test(String(s || "")); }
function parseIntStrict(s) {
  var t = String(s == null ? "" : s).trim();
  if (!/^[+-]?\d+$/.test(t)) return null;
  return parseInt(t, 10);
}
function qn(q) { return q ? Number(q[0]) / Number(q[1]) : NaN; }
function powShown(base, exp) {
  if (exp === 0) return "1";
  if (exp === 1) return base;
  var needs = /\\dfrac|\\frac|^-/.test(base);
  var b = needs ? "\\left(" + base + "\\right)" : base;
  var e = String(exp);
  return b + "^" + (e.length > 1 || needs ? "{" + e + "}" : e);
}
function pDisp(pQ, pRaw, pFrac) {
  if (pFrac) return Q.tex(pQ);
  var t = String(pRaw == null ? "" : pRaw).trim();
  if (/^\d*\.?\d+$/.test(t)) return t;
  return decStr(pQ) || String(qn(pQ));
}
function qDisp(qQ, pFrac) {
  if (pFrac) return Q.tex(qQ);
  return decStr(qQ) || formatDp(qn(qQ), 8);
}
function texLen(s) {
  return String(s || "").replace(/\\[a-zA-Z]+/g, "X").replace(/[{}]/g, "").length;
}
function termBitList(n, k, pT, qT) {
  var c = combN(n, k), bits = [];
  if (c !== 1) bits.push(String(c));
  if (k !== 0) bits.push(powShown(pT, k));
  if (n - k !== 0) bits.push(powShown(qT, n - k));
  return bits.length ? bits : ["1"];
}
function termBits(n, k, pT, qT) { return termBitList(n, k, pT, qT).join("\\times"); }
function pushJoin(method, lhs, parts, glue) {
  glue = glue || "+";
  var acc = lhs + "=", i;
  for (i = 0; i < parts.length; i++) {
    var piece = (i ? glue : "") + parts[i];
    if (i && texLen(acc + piece) > 26) {
      method.push(acc);
      acc = glue + parts[i];
    } else acc += piece;
  }
  if (acc && acc !== lhs + "=") method.push(acc);
}
function termQ(n, k, pQ) {
  var qQ = Q.sub(ONE, pQ);
  return Q.mul(Q.make(comb(n, k)), Q.mul(Q.pow(pQ, k), Q.pow(qQ, n - k)));
}
function termNum(n, k, p) { return combN(n, k) * Math.pow(p, k) * Math.pow(1 - p, n - k); }
function opTex(op) {
  if (op === "ge") return "\\ge ";
  if (op === "gt") return ">";
  if (op === "le") return "\\le ";
  if (op === "lt") return "<";
  return "=";
}
function eventName(op, r) { return "P(X" + opTex(op) + r + ")"; }
function eventRange(n, op, r) {
  var lo, hi;
  if (op === "eq") { lo = r; hi = r; }
  else if (op === "le") { lo = 0; hi = r; }
  else if (op === "lt") { lo = 0; hi = r - 1; }
  else if (op === "ge") { lo = r; hi = n; }
  else { lo = r + 1; hi = n; }
  if (lo < 0) lo = 0;
  if (hi > n) hi = n;
  if (hi < lo) return { lo: 0, hi: -1, empty: true, full: false };
  return { lo: lo, hi: hi, empty: false, full: lo === 0 && hi === n };
}
function parseN(s) {
  var t = String(s == null ? "" : s).trim();
  if (!t) return { error: "Enter n and p." };
  if (!/^\d+$/.test(t)) return { error: "n must be a whole number from 1 to 30." };
  var n = parseInt(t, 10);
  if (n < 1 || n > 30) return { error: "n must be a whole number from 1 to 30." };
  return { n: n };
}
function parseP(s) {
  var t = String(s == null ? "" : s).trim();
  if (!t) return { error: "Enter n and p." };
  var q = Q.parse(t);
  if (!q) return { error: "Enter p as a decimal or a fraction." };
  var v = qn(q);
  if (!(v > 0 && v < 1)) return { error: "p must be between 0 and 1 exclusive." };
  return { pQ: q, pNum: v, pFrac: isFracInput(t), pRaw: t };
}
function parseR(s) {
  var t = String(s == null ? "" : s).trim();
  if (!t) return { error: "Enter r." };
  if (!/^[+-]?\d+$/.test(t)) return { error: "r must be an integer." };
  return { r: parseInt(t, 10) };
}

function solveProb(spec) {
  var nn = parseN(spec.n), pp = parseP(spec.p), rr = parseR(spec.r), op = spec.op || "eq";
  if (nn.error) return { error: nn.error, tab: "prob", method: [] };
  if (pp.error) return { error: pp.error, tab: "prob", method: [] };
  if (rr.error) return { error: rr.error, tab: "prob", method: [] };
  var n = nn.n, pQ = pp.pQ, pNum = pp.pNum, pFrac = pp.pFrac, r = rr.r, qQ = Q.sub(ONE, pQ);
  var pT = pDisp(pQ, pp.pRaw, pFrac), qT = qDisp(qQ, pFrac);
  var rng = eventRange(n, op, r), method = [], i, k, dist = [];
  var hit = {}, comp = {};
  for (k = 0; k <= n; k++) {
    var tq = termQ(n, k, pQ), tn = termNum(n, k, pNum);
    dist.push({ k: k, pQ: tq, pNum: tn, hit: false, complement: false });
  }
  if (rng.empty) {
    method.push(eventName(op, r) + "=0");
    return packProb(n, pQ, pNum, pFrac, r, op, dist, hit, comp, false, Z, 0, "0", method, spec);
  }
  if (rng.full) {
    for (k = 0; k <= n; k++) { dist[k].hit = true; hit[k] = true; }
    method.push(eventName(op, r) + "=1");
    return packProb(n, pQ, pNum, pFrac, r, op, dist, hit, comp, false, ONE, 1, "1", method, spec);
  }
  var nHit = rng.hi - rng.lo + 1, nEx = n + 1 - nHit, useComp = nEx > 0 && nEx < nHit;
  var eventQ = Z, eventNum = 0, ks = [], ex = [];
  for (k = 0; k <= n; k++) {
    if (k >= rng.lo && k <= rng.hi) {
      dist[k].hit = true; hit[k] = true; ks.push(k);
      eventQ = Q.add(eventQ, dist[k].pQ); eventNum += dist[k].pNum;
    } else if (useComp) { dist[k].complement = true; comp[k] = true; ex.push(k); }
  }
  if (useComp) {
    for (i = 0; i < ex.length; i++) method.push("P(X=" + ex[i] + ")=" + termBits(n, ex[i], pT, qT));
    if (ex.length === 1) method.push(eventName(op, r) + "=1-P(X=" + ex[0] + ")");
    else {
      var names = ex.map(function (kk) { return "P(X=" + kk + ")"; });
      var acc = eventName(op, r) + "=1-(" + names[0], j;
      for (j = 1; j < names.length; j++) {
        var piece = "+" + names[j];
        if (texLen(acc + piece + ")") > 26) {
          method.push(acc);
          acc = piece;
        } else acc += piece;
      }
      method.push(acc + ")");
    }
  } else {
    for (i = 0; i < ks.length; i++) method.push("P(X=" + ks[i] + ")=" + termBits(n, ks[i], pT, qT));
    if (!(ks.length === 1 && op === "eq")) pushJoin(method, eventName(op, r), ks.map(function (kk) { return "P(X=" + kk + ")"; }), "+");
  }
  if (pFrac && eventQ && eventQ[1] !== 1n) method.push("=" + Q.tex(eventQ));
  else if (pFrac && eventQ && eventQ[1] === 1n) method.push("=" + eventQ[0].toString());
  var sf = formatSf3(eventNum);
  var exact = pFrac ? Q.tex(eventQ) : "";
  if (sf && sf !== exact && sf !== (eventQ && eventQ[1] === 1n ? eventQ[0].toString() : "")) method.push(sf + "\\text{ (3 s.f.)}");
  return packProb(n, pQ, pNum, pFrac, r, op, dist, hit, comp, useComp, eventQ, eventNum, sf, method, spec);
}
function packProb(n, pQ, pNum, pFrac, r, op, dist, hit, comp, useComp, eventQ, eventNum, sf, method, spec) {
  if (spec.method && spec.method.length) method = spec.method.slice();
  var meanQ = Q.mul(Q.make(n), pQ), varQ = Q.mul(meanQ, Q.sub(ONE, pQ));
  var summary = [eventName(op, r) + "=" + (pFrac ? Q.tex(eventQ) : sf)];
  if (pFrac && sf && Q.tex(eventQ) !== sf) summary.push(sf + "\\text{ (3 s.f.)}");
  return {
    error: "", tab: "prob", n: n, pQ: pQ, pNum: pNum, pFrac: pFrac, r: r, op: op,
    dist: dist, hit: hit, complement: comp, useComplement: useComp,
    eventQ: eventQ, eventNum: eventNum, eventSf: sf, eventTex: pFrac ? Q.tex(eventQ) : sf,
    meanQ: meanQ, meanNum: qn(meanQ), varQ: varQ, varNum: qn(varQ), varSf: formatSf3(qn(varQ)),
    np: qn(meanQ), method: method, summary: summary, answer: pFrac ? Q.str(eventQ) : sf, answerSf: sf,
    locked: !!spec.locked
  };
}
function solveMean(spec) {
  var nn = parseN(spec.n), pp = parseP(spec.p);
  if (nn.error) return { error: nn.error, tab: "mean", method: [] };
  if (pp.error) return { error: pp.error, tab: "mean", method: [] };
  var n = nn.n, pQ = pp.pQ, pNum = pp.pNum, pFrac = pp.pFrac, qQ = Q.sub(ONE, pQ);
  var pT = pDisp(pQ, pp.pRaw, pFrac), qT = qDisp(qQ, pFrac);
  var meanQ = Q.mul(Q.make(n), pQ), varQ = Q.mul(meanQ, qQ);
  var meanN = qn(meanQ), varN = qn(varQ), varSf = formatSf3(varN);
  var meanT = pFrac ? Q.tex(meanQ) : (decStr(meanQ) || formatDp(meanN, 8));
  var method = [
    "E(X)=" + n + "\\times" + pT,
    "=" + meanT,
    "\\mathrm{Var}(X)=" + meanT + "\\times" + qT
  ];
  if (pFrac) method.push("=" + Q.tex(varQ));
  if (!pFrac) {
    var vd = decStr(varQ) || formatDp(varN, 8);
    method.push("=" + vd);
  }
  if (pFrac && varSf && Q.tex(varQ) !== varSf) method.push(varSf + "\\text{ (3 s.f.)}");
  if (spec.method && spec.method.length) method = spec.method.slice();
  var dist = [], k;
  for (k = 0; k <= n; k++) dist.push({ k: k, pQ: termQ(n, k, pQ), pNum: termNum(n, k, pNum), hit: false, complement: false });
  var summary = ["E(X)=" + meanT, "\\mathrm{Var}(X)=" + (pFrac ? Q.tex(varQ) : varSf)];
  if (pFrac && varSf && Q.tex(varQ) !== varSf) summary.push(varSf + "\\text{ (3 s.f.)}");
  return {
    error: "", tab: "mean", n: n, pQ: pQ, pNum: pNum, pFrac: pFrac, r: spec.r, op: spec.op,
    dist: dist, hit: {}, complement: {}, useComplement: false,
    meanQ: meanQ, meanNum: meanN, varQ: varQ, varNum: varN, varSf: varSf,
    np: meanN, method: method, summary: summary,
    answer: pFrac ? Q.str(meanQ) + "," + Q.str(varQ) : formatSf3(meanN) + "," + varSf,
    answerSf: varSf, locked: !!spec.locked
  };
}
function solve(spec) {
  spec = spec || {};
  var tab = spec.tab || "prob";
  if (tab === "mean") return solveMean(spec);
  return solveProb(spec);
}

var TWE1 = "\\(X\\sim\\mathrm{B}(8, 0.25)\\). Find \\(P(X\\le 2)\\).";
var TWE2 = "A fair die is rolled 30 times. \\(X\\) is the number of sixes. Find \\(E(X)\\) and \\(\\mathrm{Var}(X)\\).";
var TON14 = "The number of books read by members of a book club each year has the binomial distribution \\(\\mathrm{B}(12, 0.7)\\). (i) State the greatest number of books that could be read by a member of the book club in a particular year and find the probability that a member reads this number of books. [2] (ii) Find the probability that a member reads fewer than 10 books in a particular year. [3]";
var TFM22 = "In a certain country, the probability of more than 10 cm of rain on any particular day is 0.18, independently of the weather on any other day. (a) Find the probability that in any randomly chosen 7-day period, more than 2 days have more than 10 cm of rain. [3] (b) For 3 randomly chosen 7-day periods, find the probability that exactly two of these periods have at least one day with more than 10 cm of rain. [3]";
var TQC1 = "\\(X\\sim\\mathrm{B}(6, 0.3)\\). Find \\(P(X=2)\\).";
var TQC2 = "\\(X\\sim\\mathrm{B}(5, 0.2)\\). Find \\(P(X\\ge 1)\\).";
var TQC3 = "\\(X\\sim\\mathrm{B}(20, 0.3)\\). Find \\(\\mathrm{Var}(X)\\).";

var MWE1 = [
  "P(X=0)=0.75^8=0.10011",
  "P(X=1)=8\\times0.25\\times0.75^7=0.26697",
  "and P(X=2)=28\\times0.25^2\\times0.75^6=0.31146",
  "P(X\\le 2)=0.10011+0.26697",
  "+0.31146=0.679",
  "Answer: 0.679\\text{ (3 s.f.)}"
];
var MWE2 = [
  "X\\sim\\mathrm{B}\\bigl(30, \\tfrac{1}{6}\\bigr)",
  "E(X)=30\\times\\dfrac{1}{6}=5",
  "\\mathrm{Var}(X)=5\\times\\dfrac{5}{6}=4.17\\text{ (3 s.f.)}",
  "Answer: E(X)=5, \\mathrm{Var}(X)=\\dfrac{25}{6}"
];
var MON14 = [
  "(i) Greatest number is 12.",
  "(i) P(12)=0.7^{12}=0.0138",
  "(ii) P(X<10)=1-P(10, 11, 12)",
  "(ii) =1-{}^{12}C_{10}",
  "(0.7)^{10}(0.3)^2",
  "-12(0.7)^{11}(0.3)",
  "-(0.7)^{12}=1-0.2528",
  "(ii) =0.747"
];
var MFM22 = [
  "(a) P(X>2)=1-\\bigl({}^7C_0\\,0.18^0\\,0.82^7",
  "+{}^7C_1\\,0.18^1\\,0.82^6",
  "+{}^7C_2\\,0.18^2\\,0.82^5\\bigr)",
  "(a) =1-(0.249285",
  "+0.383048+0.252251)",
  "=1-0.88458",
  "(a) =0.115",
  "(b) P(\\text{at least 1 day})=1-0.82^7",
  "=0.7507",
  "(b) P(\\text{exactly 2 periods})=0.7507^2",
  "\\times(1-0.7507)\\times 3",
  "(b) =0.421"
];
var MQC1 = [
  "P(X=2)={}^6C_2\\times0.3^2\\times0.7^4",
  "=15\\times0.09\\times0.2401",
  "Answer: 0.324\\text{ (3 s.f.)}"
];
var MQC2 = [
  "P(X=0)=0.8^5=0.32768",
  "P(X\\ge 1)=1-0.32768",
  "Answer: 0.672\\text{ (3 s.f.)}"
];
var MQC3 = [
  "np=6",
  "npq=6\\times0.7",
  "Answer: 4.2"
];

var PRESETS = [
  { id: "we1", label: "Worked example 1", src: "S1-7.1 Worked example 1", text: TWE1, tab: "prob", n: "8", p: "0.25", op: "le", r: "2", method: MWE1 },
  { id: "we2", label: "Worked example 2", src: "S1-7.1 Worked example 2", text: TWE2, tab: "mean", n: "30", p: "1/6", method: MWE2 },
  { id: "on14", label: "Past paper ON14", src: "Past paper 9709/63/O/N/14 Q3", text: TON14, tab: "prob", n: "12", p: "0.7", op: "lt", r: "10", locked: true, method: MON14 },
  { id: "fm22", label: "Past paper FM22", src: "Past paper 9709/52/F/M/22 Q2", text: TFM22, tab: "prob", n: "7", p: "0.18", op: "gt", r: "2", locked: true, method: MFM22 },
  { id: "qc1", label: "Quick check 1", src: "S1-7.1 Quick check 1", text: TQC1, tab: "prob", n: "6", p: "0.3", op: "eq", r: "2", method: MQC1 },
  { id: "qc2", label: "Quick check 2", src: "S1-7.1 Quick check 2", text: TQC2, tab: "prob", n: "5", p: "0.2", op: "ge", r: "1", method: MQC2 },
  { id: "qc3", label: "Quick check 3", src: "S1-7.1 Quick check 3", text: TQC3, tab: "mean", n: "20", p: "0.3", method: MQC3 }
];
var SHOW = {
  "S1-7.1-QC1-gen": Object.assign({}, PRESETS[4], { n: 6, p: 0.3 }),
  "S1-7.1-QC2-gen": Object.assign({}, PRESETS[5], { n: 5, p: 0.2 }),
  "S1-7.1-QC3-gen": Object.assign({}, PRESETS[6], { n: 20, p: 0.3 }),
  "S1-7.1-PP-9709-63-ON14-Q3": PRESETS[2],
  "S1-7.1-PP-9709-52-FM22-Q2": PRESETS[3]
};
var QUESTIONS = {
  "S1-7.1": ["S1-7.1-QC1-gen", "S1-7.1-QC2-gen", "S1-7.1-QC3-gen", "S1-7.1-PP-9709-63-ON14-Q3", "S1-7.1-PP-9709-52-FM22-Q2"]
};
var api = {
  solve: solve, comb: comb, combN: combN, formatSf3: formatSf3, formatDp: formatDp,
  termNum: termNum, termQ: termQ, eventRange: eventRange, presets: PRESETS, show: SHOW,
  questions: QUESTIONS, Q: Q, opTex: opTex, eventName: eventName
};
root.msBinomDist = api;
if (typeof module !== "undefined" && module.exports) module.exports = api;
if (!root.document) return;

function el(tag, cls, text) {
  var n = root.document.createElement(tag);
  if (cls) n.className = cls;
  if (text != null) n.textContent = text;
  return n;
}
function btn(text, fn, label) {
  var b = el("button", "", text);
  b.type = "button";
  if (label) b.setAttribute("aria-label", label);
  if (fn) b.addEventListener("click", fn);
  return b;
}
function svgEl(tag, attrs) {
  var n = root.document.createElementNS("http://www.w3.org/2000/svg", tag);
  Object.keys(attrs || {}).forEach(function (k) { n.setAttribute(k, String(attrs[k])); });
  return n;
}
function jax(node) {
  var p = root.msTypeset ? root.msTypeset([node]) : (root.MathJax && root.MathJax.typesetPromise ? root.MathJax.typesetPromise([node]) : null);
  function go() { fitMath(node.closest ? (node.closest("[data-widget]") || node) : node); }
  if (p && p.then) p.then(go, go);
  else go();
}
function typesetNode(node) {
  var p = root.msTypeset ? root.msTypeset([node]) : (root.MathJax && root.MathJax.typesetPromise ? root.MathJax.typesetPromise([node]) : null);
  if (p && p.then) return p;
  return Promise.resolve();
}
function isMathLine(tx) {
  if (/Greatest number|Enter |must be|between 0|^Answer:/.test(tx)) return false;
  return /\\|=|\^|\{|P\(|E\(|Var|np|\\mathrm|\\times|\\le|\\ge/.test(tx);
}
function appendMath(d, tex) {
  var s = el("span", "ms-bd-math");
  s.textContent = "\\(" + tex + "\\)";
  d.appendChild(s);
}
function bdRender(d, row) {
  var raw = String(row || ""), m, ans, and;
  ans = raw.match(/^Answer:\s*(.*)$/);
  if (ans) {
    appendMath(d, "\\text{Answer: }" + (ans[1] || ""));
    return;
  }
  and = raw.match(/^and\s+(.*)$/);
  if (and && isMathLine(and[1])) {
    appendMath(d, "\\text{and }" + and[1]);
    return;
  }
  m = raw.match(/^(\([ivx]+\)|\([a-z]\))\s+(.*)$/);
  if (m && isMathLine(m[2])) {
    appendMath(d, "\\text{" + m[1] + "}\\ " + m[2]);
    return;
  }
  if (isMathLine(raw) || /^[+\-\u2212=]/.test(raw)) d.textContent = "\\(" + raw + "\\)";
  else d.textContent = raw;
}
function bdOpts() {
  return {
    lineClass: "ms-ml-line",
    genKey: "_gen",
    trackLaying: true,
    trackSrc: true,
    markLaid: true,
    overflow: "line",
    includeOffset: true,
    split: { extra: "set", seps2: "+-\u2212" },
    renderRow: bdRender,
    typeset: typesetNode,
    fit: { steps: ["9", "8", "7", "6", "5", "4"], measure: "natural", contentRoom: true, includeOffset: true }
  };
}
function layoutBox(box, sources) { return ML.layout(box, sources, bdOpts()); }
function fitMath(node) {
  ML.fitMath(node, { steps: ["9", "8", "7", "6", "5", "4"], measure: "natural", contentRoom: true, includeOffset: true });
}
function sectionId(node) {
  var n = node.closest("[data-section]") || node.closest("[data-sec]");
  return n ? (n.getAttribute("data-section") || n.getAttribute("data-sec") || "") : "";
}
function setIfFree(inp, v) {
  if (root.document.activeElement !== inp) inp.value = v == null ? "" : String(v);
}
function stepper(aria, onSet) {
  var wrap = el("label", "ms-bd-field");
  wrap.appendChild(el("span", "ms-bd-flab", aria));
  var row = el("div", "ms-bd-step");
  var minus = btn("\u2212", function () { onSet("dec", inp); }, aria + " decrease");
  var inp = root.document.createElement("input");
  inp.type = "text";
  inp.inputMode = "decimal";
  inp.autocomplete = "off";
  inp.setAttribute("aria-label", aria);
  inp.addEventListener("input", function () { onSet("type", inp); });
  var plus = btn("+", function () { onSet("inc", inp); }, aria + " increase");
  row.appendChild(minus); row.appendChild(inp); row.appendChild(plus);
  wrap.appendChild(row);
  wrap._inp = inp; wrap._minus = minus; wrap._plus = plus;
  return wrap;
}
function textField(lab, aria, onIn) {
  var wrap = el("label", "ms-bd-field");
  wrap.appendChild(el("span", "ms-bd-flab", lab));
  var inp = root.document.createElement("input");
  inp.type = "text";
  inp.autocomplete = "off";
  inp.setAttribute("aria-label", aria);
  inp.addEventListener("input", function () { onIn(inp); });
  wrap.appendChild(inp);
  wrap._inp = inp;
  return wrap;
}
function blankMeta() { return { src: "", srcKey: "", quote: "", example: null, edited: false, locked: false }; }

function mount(host) {
  var sec = sectionId(host) || "S1-7.1";
  var p0 = PRESETS[0], m0 = PRESETS[1];
  var state = {
    tab: "prob",
    prob: { n: "8", p: "0.25", op: "le", r: "2" },
    mean: { n: "30", p: "1/6" },
    probMeta: blankMeta(), meanMeta: blankMeta()
  };
  host.classList.add("ms-ch6");
  host.tabIndex = 0;
  var head = el("p", "ms-ch6-h", "Binomial distribution");
  var tabs = el("div", "ms-ch6-seg");
  tabs.setAttribute("role", "group");
  tabs.setAttribute("aria-label", "Tab");
  function metaNow() { return state.tab === "prob" ? state.probMeta : state.meanMeta; }
  function bagNow() { return state.tab === "prob" ? state.prob : state.mean; }
  function switchTab(t) { state.tab = t; render(); }
  var tabP = btn("Probabilities", function () { switchTab("prob"); }, "Probabilities");
  var tabM = btn("Mean and variance", function () { switchTab("mean"); }, "Mean and variance");
  tabs.appendChild(tabP); tabs.appendChild(tabM);
  var pres = el("div", "ms-bd-pres");
  pres.setAttribute("role", "group");
  pres.setAttribute("aria-label", "Examples");
  var preBtns = PRESETS.map(function (p) {
    var b = btn("", function () { apply(p); }, p.label);
    b.className = "ms-bd-pre";
    b.setAttribute("data-tab", p.tab);
    b.setAttribute("data-id", p.id);
    b.setAttribute("aria-label", p.src);
    b.appendChild(el("span", "ms-bd-pname", p.label));
    b.appendChild(el("span", "ms-bd-psrc", "Source: " + p.src));
    pres.appendChild(b);
    return b;
  });
  var editedLab = el("span", "ms-bd-edited", "edited");
  var reset = btn("Reset to example", function () { var m = metaNow(); if (m.example) apply(m.example); }, "Reset to example");
  reset.className = "ms-bd-reset";
  var src = el("p", "ms-bd-src", "");
  var quote = el("p", "ms-bd-quote", "");
  var err = el("p", "ms-ch6-err", "");
  var paneP = el("div", "ms-bd-prob");
  var nP = stepper("n", function (how, inp) { bump("prob", "n", 1, 30, how, inp); });
  var pP = textField("p", "p", function (inp) { state.prob.p = inp.value; metaNow().edited = true; paint(); });
  var chipsE = el("div", "ms-bd-chips");
  chipsE.setAttribute("role", "group");
  chipsE.setAttribute("aria-label", "Event");
  var OPS = [["eq", "= r"], ["le", "\u2264 r"], ["lt", "< r"], ["ge", "\u2265 r"], ["gt", "> r"]];
  var opBtns = OPS.map(function (o) {
    var b = btn(o[1], function () { state.prob.op = o[0]; metaNow().edited = true; render(); }, o[1]);
    b.className = "ms-bd-chip";
    b.setAttribute("data-op", o[0]);
    chipsE.appendChild(b);
    return b;
  });
  var rP = stepper("r", function (how, inp) { bump("prob", "r", 0, 30, how, inp); });
  paneP.appendChild(nP); paneP.appendChild(pP); paneP.appendChild(chipsE); paneP.appendChild(rP);
  var paneM = el("div", "ms-bd-mean");
  paneM.hidden = true;
  var nM = stepper("n", function (how, inp) { bump("mean", "n", 1, 30, how, inp); });
  var pM = textField("p", "p (mean)", function (inp) { state.mean.p = inp.value; metaNow().edited = true; paint(); });
  paneM.appendChild(nM); paneM.appendChild(pM);
  var stage = el("div", "ms-bd-stage");
  var cap = el("p", "ms-bd-cap", "");
  var svg = svgEl("svg", { class: "ms-bd-svg", viewBox: "0 0 320 200", role: "img", "aria-label": "Bar chart of P(X = k)" });
  stage.appendChild(cap); stage.appendChild(svg);
  var sum = el("div", "ms-ml ms-bd-sum");
  var formula = el("div", "ms-ch6-formula ms-ml ms-bd-method");
  var qs = el("details", "ms-bd-qs");
  var ctl = el("div", "ms-bd-ctl");
  ctl.appendChild(tabs); ctl.appendChild(pres); ctl.appendChild(editedLab); ctl.appendChild(reset);
  ctl.appendChild(src); ctl.appendChild(quote); ctl.appendChild(err); ctl.appendChild(paneP); ctl.appendChild(paneM);
  host.appendChild(head); host.appendChild(ctl); host.appendChild(stage); host.appendChild(sum); host.appendChild(formula); host.appendChild(qs);

  function bump(side, key, lo, hi, how, inp) {
    var bag = side === "prob" ? state.prob : state.mean;
    var typed = parseIntStrict(inp.value);
    if (how === "type") {
      bag[key] = inp.value;
      metaNow().edited = true;
      paint();
      return;
    }
    var v = typed != null ? typed : parseInt(bag[key], 10);
    if (!isFinite(v)) v = lo;
    if (how === "dec") v = v - 1;
    if (how === "inc") v = v + 1;
    if (v < lo) v = lo;
    if (v > hi) v = hi;
    bag[key] = String(v);
    metaNow().edited = true;
    render();
  }
  function specNow() {
    if (state.tab === "mean") {
      var mm = state.meanMeta;
      return { tab: "mean", n: state.mean.n, p: state.mean.p, locked: !mm.edited && mm.locked, method: !mm.edited && mm.example && mm.example.method };
    }
    var pm = state.probMeta;
    return { tab: "prob", n: state.prob.n, p: state.prob.p, op: state.prob.op, r: state.prob.r, locked: !pm.edited && pm.locked, method: !pm.edited && pm.example && pm.example.method };
  }
  function writeMeta(p) {
    var m = p.tab === "mean" ? state.meanMeta : state.probMeta;
    m.example = p;
    m.src = p.src || "";
    m.srcKey = p.id || "";
    m.quote = p.text || "";
    m.edited = false;
    m.locked = !!p.locked;
  }
  function apply(p) {
    if (p.tab) state.tab = p.tab;
    writeMeta(p);
    if (p.tab === "mean") {
      if (p.n != null) state.mean.n = String(p.n);
      if (p.p != null) state.mean.p = String(p.p);
    } else {
      if (p.n != null) state.prob.n = String(p.n);
      if (p.p != null) state.prob.p = String(p.p);
      if (p.op) state.prob.op = p.op;
      if (p.r != null) state.prob.r = String(p.r);
    }
    render();
  }
  function paintChart(m) {
    while (svg.firstChild) svg.removeChild(svg.firstChild);
    var W = 320, H = 200, L = 36, R = 308, T = 28, B = 158;
    svg.setAttribute("viewBox", "0 0 " + W + " " + H);
    svg.appendChild(svgEl("line", { x1: L, y1: B, x2: R, y2: B, stroke: "#1a1a1a", "stroke-width": "1.2" }));
    svg.appendChild(svgEl("line", { x1: L, y1: B, x2: L, y2: T, stroke: "#1a1a1a", "stroke-width": "1.2" }));
    function txt(x, y, s, extra) {
      var t = svgEl("text", Object.assign({ x: x, y: y, "font-size": "10", "font-family": "sans-serif", fill: "#334155" }, extra || {}));
      t.textContent = s;
      svg.appendChild(t);
      return t;
    }
    txt(L - 4, T + 4, "1", { "text-anchor": "end" });
    txt(L - 4, (T + B) / 2 + 4, "0.5", { "text-anchor": "end" });
    txt(L - 4, B + 4, "0", { "text-anchor": "end" });
    txt((L + R) / 2, 14, "P(X = k)", { "text-anchor": "middle", "font-size": "11" });
    var dist = (m && m.dist) || [], n = dist.length ? dist.length - 1 : 0, i;
    if (!dist.length) return;
    var ymax = 1, bw = (R - L) / (n + 1);
    function X(k) { return L + (k + 0.5) * bw; }
    function Y(v) { var p = v; if (p < 0) p = 0; if (p > ymax) p = ymax; return B - p * (B - T) / ymax; }
    var step = 1;
    while (step * bw < 14 && step < n) step++;
    for (i = 0; i <= n; i++) {
      var pv = dist[i].pNum, y = Y(pv), h = B - y;
      if (h < 0) { y = B; h = 0; }
      var col = dist[i].hit ? "#0b5cab" : (dist[i].complement ? "#c2410c" : "#64748b");
      svg.appendChild(svgEl("rect", { x: X(i) - bw * 0.32, y: y, width: Math.max(0.8, bw * 0.64), height: h, fill: col, "fill-opacity": "0.45", stroke: col }));
      if (i === 0 || i === n || i % step === 0) txt(X(i), B + 14, String(i), { "text-anchor": "middle" });
    }
    txt((L + R) / 2, H - 4, "k", { "text-anchor": "middle", "font-style": "italic" });
    if (m && m.np != null && isFinite(m.np)) {
      var nx = L + (m.np + 0.5) * bw;
      if (m.np >= 0 && m.np <= n) {
        svg.appendChild(svgEl("line", { x1: nx, y1: T, x2: nx, y2: B, stroke: "#0f766e", "stroke-width": "1.4", "stroke-dasharray": "4 3" }));
        var labX = nx + 8;
        if (labX > R - 12) labX = nx - 8;
        txt(labX, T + 2, "np", { "text-anchor": labX < nx ? "end" : "start", fill: "#0f766e", "font-size": "11" });
      }
    }
  }
  function paint() {
    var spec = specNow();
    var m = solve(spec);
    var meta = metaNow();
    var locked = !!(spec.locked && !meta.edited);
    err.textContent = (m && m.error) || "";
    src.textContent = meta.src ? "Source: " + meta.src : "";
    quote.textContent = meta.quote || "";
    if (meta.quote) jax(quote);
    editedLab.hidden = !meta.edited;
    reset.hidden = !meta.edited || !meta.example;
    setIfFree(nP._inp, state.prob.n);
    setIfFree(pP._inp, state.prob.p);
    setIfFree(rP._inp, state.prob.r);
    setIfFree(nM._inp, state.mean.n);
    setIfFree(pM._inp, state.mean.p);
    paneP.hidden = state.tab !== "prob";
    paneM.hidden = state.tab !== "mean";
    tabP.setAttribute("aria-pressed", state.tab === "prob" ? "true" : "false");
    tabM.setAttribute("aria-pressed", state.tab === "mean" ? "true" : "false");
    opBtns.forEach(function (b) {
      b.setAttribute("aria-pressed", state.prob.op === b.getAttribute("data-op") ? "true" : "false");
      b.disabled = locked && state.tab === "prob";
    });
    nP._inp.disabled = locked && state.tab === "prob";
    pP._inp.disabled = locked && state.tab === "prob";
    rP._inp.disabled = locked && state.tab === "prob";
    nP._minus.disabled = locked && state.tab === "prob";
    nP._plus.disabled = locked && state.tab === "prob";
    rP._minus.disabled = locked && state.tab === "prob";
    rP._plus.disabled = locked && state.tab === "prob";
    nM._inp.disabled = locked && state.tab === "mean";
    pM._inp.disabled = locked && state.tab === "mean";
    nM._minus.disabled = locked && state.tab === "mean";
    nM._plus.disabled = locked && state.tab === "mean";
    preBtns.forEach(function (b, ix) {
      var p = PRESETS[ix];
      b.hidden = p.tab !== state.tab;
      b.setAttribute("aria-pressed", !meta.edited && meta.srcKey === p.id ? "true" : "false");
    });
    var capT = "Bar chart of P(X = k). Dashed line at np.";
    if (state.tab === "prob" && m && m.useComplement) capT = "Bar chart of P(X = k). Highlighted bars are the event. Second colour: complement. Dashed line at np.";
    else if (state.tab === "prob") capT = "Bar chart of P(X = k). Highlighted bars are the event. Dashed line at np.";
    cap.textContent = capT;
    svg.setAttribute("aria-label", capT);
    if (m && !m.error) paintChart(m);
    else { while (svg.firstChild) svg.removeChild(svg.firstChild); }
    var meth = (m && m.method) || [];
    formula.setAttribute("data-method", meth.join("|"));
    formula._src = meth;
    if (meth.length) layoutBox(formula, meth);
    else { formula.textContent = ""; formula.setAttribute("data-laid", "1"); }
    var bits = (m && !m.error && m.summary) || [];
    sum._src = bits;
    if (bits.length) layoutBox(sum, bits);
    else { sum.textContent = ""; sum.setAttribute("data-laid", "1"); }
    host.setAttribute("data-ready", "1");
    host.setAttribute("data-tab", state.tab);
    host.setAttribute("data-source", meta.src || "");
    host.setAttribute("data-edited", meta.edited ? "1" : "0");
    host.setAttribute("data-readonly", locked ? "1" : "0");
    host.setAttribute("data-n", state.tab === "prob" ? String(state.prob.n) : String(state.mean.n));
    host.setAttribute("data-p", state.tab === "prob" ? String(state.prob.p) : String(state.mean.p));
    host.setAttribute("data-r", String(state.prob.r));
    host.setAttribute("data-op", state.prob.op);
    host.setAttribute("data-answer", (m && !m.error && m.answer) || "");
    host.setAttribute("data-sf", (m && !m.error && m.answerSf) || "");
    host.setAttribute("data-ex", m && !m.error && m.meanNum != null ? String(m.meanNum) : "");
    host.setAttribute("data-var", m && !m.error && m.varSf ? String(m.varSf) : "");
    host.setAttribute("data-np", m && !m.error && m.np != null ? String(m.np) : "");
    host.setAttribute("data-err", (m && m.error) || "");
    host.setAttribute("data-quote", meta.quote || "");
    host.setAttribute("data-cap", cap.textContent || "");
    host.setAttribute("data-complement", m && m.useComplement ? "1" : "0");
    if (root.requestAnimationFrame) root.requestAnimationFrame(function () { root.requestAnimationFrame(refit); });
    else refit();
  }
  function render() { paint(); }
  var laying = false, lastW = 0, lastP = "", pendingRefit = false;
  function refit() {
    var w = Math.round(host.getBoundingClientRect().width);
    var p = host.getAttribute("data-present") || "0";
    fitMath(host);
    if (laying || formula._laying || sum._laying) { pendingRefit = true; return; }
    if (w === lastW && p === lastP) return;
    if (!formula._src && !sum._src) return;
    lastW = w;
    lastP = p;
    laying = true;
    var jobs = [];
    if (formula._src && formula._src.length) jobs.push(layoutBox(formula, formula._src));
    if (sum._src && sum._src.length) jobs.push(layoutBox(sum, sum._src));
    Promise.all(jobs).then(function () {
      laying = false;
      fitMath(host);
      if (pendingRefit) { pendingRefit = false; refit(); }
    }, function () { laying = false; });
  }

  writeMeta(p0);
  writeMeta(m0);
  apply(p0);
  if (root.msWidget && root.msWidget.armPresent) {
    root.msWidget.armPresent(host, { onChange: function () {
      host.classList.toggle("ms-present", host.getAttribute("data-present") === "1");
      if (root.requestAnimationFrame) root.requestAnimationFrame(function () { root.requestAnimationFrame(refit); });
      else refit();
    } });
  }
  ML.watch(host, refit);
  if (root.msQBlock && root.msQBlock.mount && QUESTIONS[sec]) {
    root.msQBlock.mount(qs, sec, QUESTIONS[sec], function (id) {
      var spec = SHOW[id];
      if (spec) apply(spec);
    });
  }
}

function register() {
  if (!root.msWidget || !root.msWidget.kinds) { setTimeout(register, 30); return; }
  var W = root.msWidget;
  if (W.kinds.__binomdist) { if (W.scan) W.scan(root.document); return; }
  W.kinds.__binomdist = true;
  W.kinds["binomial-distribution"] = function (node) {
    if (!node || node.getAttribute("data-mounted") === "1") return null;
    node.setAttribute("data-mounted", "1");
    node.querySelectorAll(".ms-widget-fallback").forEach(function (f) { f.hidden = true; });
    mount(node);
    return null;
  };
  if (W.scan) W.scan(root.document);
}
if (root.document.readyState === "loading") root.document.addEventListener("DOMContentLoaded", register);
else register();
})(typeof window !== "undefined" ? window : global);
