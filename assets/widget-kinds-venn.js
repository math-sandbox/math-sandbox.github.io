(function (root) {
"use strict";
var E = root.msExact;
if (!E && typeof require === "function") E = require("./widget-exact.js");
var Q = E.Q, Z = Q.make(0), ONE = Q.make(1);
function asQ(v) {
  if (v && v.length === 2 && typeof v[0] === "bigint") return v;
  return Q.parse(String(v == null ? "" : v).trim().replace(/\s+/g, ""));
}
function in01(q) { return q && Q.cmp(q, Z) >= 0 && Q.cmp(q, ONE) <= 0; }
function whole(q) { return q && q[1] === 1n && q[0] >= 0n; }
function texName(s) {
  var t = String(s == null ? "" : s).replace(/[\u0000-\u001f\\{}$&#%_^~]/g, "").replace(/\s+/g, " ").trim();
  if (!t) t = "A";
  if (/^[A-Za-z][0-9]*$/.test(t)) return t;
  return "\\text{" + t + "}";
}
function namesOf(spec) {
  var a = String((spec && spec.names && spec.names[0]) || "").trim() || "A";
  var b = String((spec && spec.names && spec.names[1]) || "").trim() || "B";
  var ac = String((spec && spec.compA) || "").trim() || a + "'";
  var bc = String((spec && spec.compB) || "").trim() || b + "'";
  return { a: a, b: b, ac: ac, bc: bc };
}
function formatSf3(x) {
  if (!isFinite(x)) return "";
  if (x === 0) return "0";
  var neg = x < 0, ax = Math.abs(x);
  var s = ax < 1 ? ax.toFixed(3) : String(Number(ax.toPrecision(3)));
  return (neg ? "-" : "") + s;
}
function oneDp(q) { return q && (q[1] === 1n || q[1] === 2n || q[1] === 5n || q[1] === 10n); }
function showQ(q) {
  if (!q) return "";
  var s = Q.str(q);
  if (oneDp(q)) return s;
  return s + " \u2248 " + formatSf3(Number(q[0]) / Number(q[1]));
}
function rawTex(n, d) {
  var q = Q.make(n, d);
  if (q[0] === BigInt(n) && q[1] === BigInt(d)) return Q.tex(q);
  return "\\dfrac{" + n + "}{" + d + "}=" + Q.tex(q);
}
function PP(inner) { return "\\mathrm{P}(" + inner + ")"; }
function methodLines(m, nm) {
  var A = texName(nm.a), B = texName(nm.b), Ac = texName(nm.ac), Bc = texName(nm.bc);
  var lines = [];
  if (m.partial) {
    lines.push(PP(A + "\\cap " + B) + "=" + Q.tex(m.ab));
    lines.push(PP(B) + "=" + Q.tex(m.pB));
    lines.push(PP(Ac + "\\cap " + B) + "=" + PP(B) + "-" + PP(A + "\\cap " + B));
    lines.push("=" + Q.tex(m.pB) + "-" + Q.tex(m.ab) + "=" + Q.tex(m.nab));
    if (m.pAgB) {
      lines.push(PP(A + "\\mid " + B) + "=" + PP(A + "\\cap " + B) + "/" + PP(B));
      lines.push("=" + Q.tex(m.pAgB));
    }
    return lines;
  }
  if (m.counts) {
    lines.push(PP(A) + "=" + rawTex(m.nA, m.n));
    lines.push(PP(B) + "=" + rawTex(m.nB, m.n));
    lines.push(PP(A + "\\cap " + B) + "=" + rawTex(m.nAB, m.n));
  } else if (m.mode === "cond") {
    if (m.given === "B") {
      lines.push(PP(A + "\\cap " + B) + "=");
      lines.push(Q.tex(m.pB) + "\\times" + Q.tex(m.pAgB) + "=" + Q.tex(m.ab));
      lines.push(PP(A + "\\cap " + Bc) + "=");
      lines.push(Q.tex(m.pBc) + "\\times" + Q.tex(m.pAgBc) + "=" + Q.tex(m.anb));
      lines.push(PP(A) + "=" + Q.tex(m.ab) + "+" + Q.tex(m.anb) + "=" + Q.tex(m.pA));
    } else {
      lines.push(PP(A + "\\cap " + B) + "=");
      lines.push(Q.tex(m.pA) + "\\times" + Q.tex(m.pBgA) + "=" + Q.tex(m.ab));
      lines.push(PP(Ac + "\\cap " + B) + "=");
      lines.push(Q.tex(m.pAc) + "\\times" + Q.tex(m.pBgAc) + "=" + Q.tex(m.nab));
      lines.push(PP(B) + "=" + Q.tex(m.ab) + "+" + Q.tex(m.nab) + "=" + Q.tex(m.pB));
    }
  } else {
    lines.push(PP(A) + "=" + Q.tex(m.pA));
    lines.push(PP(B) + "=" + Q.tex(m.pB));
    lines.push(PP(A + "\\cap " + B) + "=" + Q.tex(m.ab));
  }
  lines.push(PP(A) + PP(B) + "=");
  lines.push(Q.tex(m.pA) + "\\times" + Q.tex(m.pB) + "=" + Q.tex(m.prod));
  lines.push(PP(A + "\\cup " + B) + "=");
  lines.push(Q.tex(m.pA) + "+" + Q.tex(m.pB) + "-" + (Q.is0(m.ab) ? "0" : Q.tex(m.ab)) + "=" + Q.tex(m.pUnion));
  if (m.pAgB) {
    lines.push(PP(A + "\\mid " + B) + "=");
    lines.push(Q.tex(m.ab) + "\\div " + Q.tex(m.pB) + "=" + Q.tex(m.pAgB));
  } else lines.push(PP(B) + "=0\\text{, so }" + PP(A + "\\mid " + B) + "\\text{ is not defined}");
  if (m.pBgA) {
    lines.push(PP(B + "\\mid " + A) + "=");
    lines.push(Q.tex(m.ab) + "\\div " + Q.tex(m.pA) + "=" + Q.tex(m.pBgA));
  }
  if (m.complement) {
    if (m.pAcgB) lines.push(PP(Ac + "\\mid " + B) + "=" + Q.tex(m.pAcgB));
    if (m.pAgBc) lines.push(PP(A + "\\mid " + Bc) + "=" + Q.tex(m.pAgBc));
    if (m.pBcgA) lines.push(PP(Bc + "\\mid " + A) + "=" + Q.tex(m.pBcgA));
  }
  return lines;
}
function badges(m, nm) {
  var A = nm.a, B = nm.b, cap = "P(" + A + " \u2229 " + B + ")", prod = "P(" + A + ")P(" + B + ")";
  if (m.partial) return { indep: "", me: "", agB: m.pAgB ? "P(" + A + " | " + B + ") = " + Q.str(m.pAgB) : "" };
  var indep, me;
  if (m.indep) {
    indep = "Independent, because " + cap + " = " + prod + " = " + Q.str(m.ab);
    if (m.pAgB) indep += " (P(" + A + " | " + B + ") = P(" + A + ") = " + Q.str(m.pA) + ")";
  } else {
    indep = "Not independent, because " + cap + " = " + Q.str(m.ab) + " \u2260 " + prod + " = " + Q.str(m.prod);
    if (m.pAgB) indep += " (P(" + A + " | " + B + ") = " + Q.str(m.pAgB) + " \u2260 P(" + A + ") = " + Q.str(m.pA) + ")";
  }
  if (m.me) {
    me = "Mutually exclusive, because " + cap + " = 0";
    if (Q.cmp(m.pA, Z) > 0 && Q.cmp(m.pB, Z) > 0) me += " Mutually exclusive events with positive probabilities cannot be independent, because " + cap + " = 0 while " + prod + " > 0.";
  } else me = "Not mutually exclusive, because " + cap + " = " + Q.str(m.ab) + " \u2260 0";
  var agB = m.pAgB ? "P(" + A + " | " + B + ") = " + showQ(m.pAgB) : "P(" + B + ") = 0, so P(" + A + " | " + B + ") is not defined";
  return { indep: indep, me: me, agB: agB };
}
function finish(cells, spec, counts) {
  var ab = cells.ab, anb = cells.anb, nab = cells.nab, nanb = cells.nanb, partial = !!cells.partial;
  var pA = partial ? null : Q.add(ab, anb), pB = Q.add(ab, nab), pAc = partial ? null : Q.add(nab, nanb), pBc = partial ? null : Q.add(anb, nanb);
  var pUnion = partial ? null : Q.sub(Q.add(pA, pB), ab);
  var prod = pA ? Q.mul(pA, pB) : null;
  var pAgB = Q.is0(pB) ? null : Q.div(ab, pB);
  var pBgA = pA && !Q.is0(pA) ? Q.div(ab, pA) : null;
  var pAcgB = pAc && pB && !Q.is0(pB) ? Q.div(nab, pB) : null;
  var pAgBc = pA && pBc && !Q.is0(pBc) ? Q.div(anb, pBc) : null;
  var pBcgA = pA && !Q.is0(pA) ? Q.div(anb, pA) : null;
  var pBgAc = pAc && !Q.is0(pAc) ? Q.div(nab, pAc) : null;
  var m = {
    ab: ab, anb: anb, nab: nab, nanb: nanb, partial: partial,
    pA: pA, pB: pB, pAB: ab, pAc: pAc, pBc: pBc, pUnion: pUnion, prod: prod,
    pAgB: pAgB, pBgA: pBgA, pAcgB: pAcgB, pAgBc: pAgBc, pBcgA: pBcgA, pBgAc: pBgAc,
    indep: !partial && pA && Q.eq(ab, prod), me: !partial && Q.is0(ab),
    exactly: partial ? null : Q.add(anb, nab),
    mode: spec.mode, given: spec.given, complement: !!spec.complement, counts: counts || null, error: ""
  };
  if (counts) { m.n = counts.n; m.nA = counts.nA; m.nB = counts.nB; m.nAB = counts.nAB; m.cells = counts.cells; }
  var nm = namesOf(spec);
  m.method = methodLines(m, nm);
  m.badges = badges(m, nm);
  m.nm = nm;
  return m;
}
function jointsFromAB(pA, pB, pAB) {
  if (!in01(pA) || !in01(pB) || !in01(pAB)) return { error: "Probabilities must be between 0 and 1" };
  if (Q.cmp(pAB, pA) > 0 || Q.cmp(pAB, pB) > 0) return { error: "P(A\u2229B) cannot exceed min(P(A), P(B))" };
  var union = Q.sub(Q.add(pA, pB), pAB);
  if (Q.cmp(union, ONE) > 0) return { error: "P(A)+P(B)\u2212P(A\u2229B) cannot exceed 1" };
  var anb = Q.sub(pA, pAB), nab = Q.sub(pB, pAB), nanb = Q.sub(ONE, union);
  if (Q.cmp(anb, Z) < 0 || Q.cmp(nab, Z) < 0 || Q.cmp(nanb, Z) < 0) return { error: "Those values do not fill a 2\u00d72 table" };
  return { ab: pAB, anb: anb, nab: nab, nanb: nanb };
}
function solve(spec) {
  spec = spec || {};
  var mode = spec.mode || "probs";
  if (spec.partial || (mode === "cond" && spec.pA === "" && spec.pAB != null && spec.pB != null)) {
    var pAB = asQ(spec.pAB), pB = asQ(spec.pB);
    if (!pAB || !pB) return { error: "Enter P(A\u2229B) and P(B)" };
    if (!in01(pAB) || !in01(pB)) return { error: "Probabilities must be between 0 and 1" };
    if (Q.cmp(pAB, pB) > 0) return { error: "P(A\u2229B) cannot exceed P(B)" };
    return finish({ ab: pAB, anb: null, nab: Q.sub(pB, pAB), nanb: null, partial: true }, spec, null);
  }
  if (mode === "counts") {
    var n, nA, nB, nAB, cells;
    if (spec.cells) {
      cells = spec.cells.map(function (x) { return typeof x === "number" ? x : (whole(asQ(x)) ? Number(asQ(x)[0]) : NaN); });
      if (cells.some(function (x) { return !isFinite(x) || x < 0 || x !== Math.floor(x); })) return { error: "Cells must be whole numbers \u2265 0" };
      n = cells[0] + cells[1] + cells[2] + cells[3];
      nA = cells[0] + cells[1];
      nB = cells[0] + cells[2];
      nAB = cells[0];
    } else {
      function cnt(v, lab) {
        var q = asQ(v);
        if (!whole(q)) return { error: "Enter a whole number for " + lab };
        return Number(q[0]);
      }
      n = cnt(spec.n, "n"); if (n.error) return n;
      nA = cnt(spec.nA, "n(A)"); if (nA.error) return nA;
      nB = cnt(spec.nB, "n(B)"); if (nB.error) return nB;
      nAB = cnt(spec.nAB, "n(A\u2229B)"); if (nAB.error) return nAB;
    }
    if (!(n > 0)) return { error: "n must be greater than 0" };
    if (n > 10000) return { error: "n is at most 10000" };
    if (nAB > nA || nAB > nB) return { error: "n(A\u2229B) cannot exceed n(A) or n(B)" };
    if (nA > n || nB > n) return { error: "n(A) and n(B) cannot exceed n" };
    var anb = nA - nAB, nab = nB - nAB, nanb = n - nA - nB + nAB;
    if (anb < 0 || nab < 0 || nanb < 0) return { error: "Those counts do not fill a 2\u00d72 table" };
    cells = [nAB, anb, nab, nanb];
    var j = jointsFromAB(Q.make(nA, n), Q.make(nB, n), Q.make(nAB, n));
    if (j.error) return j;
    return finish(j, spec, { n: n, nA: nA, nB: nB, nAB: nAB, cells: cells });
  }
  if (mode === "cond") {
    var given = spec.given === "B" ? "B" : "A";
    if (given === "B") {
      var pB2 = asQ(spec.pB), pAgB = asQ(spec.pAgB), pAgBc = asQ(spec.pAgBc);
      if (!pB2 || !pAgB || !pAgBc) return { error: "Enter P(B), P(A|B) and P(A|B')" };
      if (!in01(pB2) || !in01(pAgB) || !in01(pAgBc)) return { error: "Probabilities must be between 0 and 1" };
      var pBc = Q.sub(ONE, pB2);
      return finish({ ab: Q.mul(pB2, pAgB), anb: Q.mul(pBc, pAgBc), nab: Q.mul(pB2, Q.sub(ONE, pAgB)), nanb: Q.mul(pBc, Q.sub(ONE, pAgBc)) }, spec, null);
    }
    var pA = asQ(spec.pA), pBgA = asQ(spec.pBgA), pBgAc = asQ(spec.pBgAc);
    if (!pA || !pBgA || !pBgAc) return { error: "Enter P(A), P(B|A) and P(B|A')" };
    if (!in01(pA) || !in01(pBgA) || !in01(pBgAc)) return { error: "Probabilities must be between 0 and 1" };
    var pAc = Q.sub(ONE, pA);
    return finish({ ab: Q.mul(pA, pBgA), anb: Q.mul(pA, Q.sub(ONE, pBgA)), nab: Q.mul(pAc, pBgAc), nanb: Q.mul(pAc, Q.sub(ONE, pBgAc)) }, spec, null);
  }
  var a = asQ(spec.pA), b = asQ(spec.pB), ab = asQ(spec.pAB);
  if (!a || !b || !ab) return { error: "Enter P(A), P(B) and P(A\u2229B)" };
  var j2 = jointsFromAB(a, b, ab);
  if (j2.error) return j2;
  return finish(j2, spec, null);
}

var PRESETS = {
  "S1-4.3": [
    { id: "we3", label: "Worked example 3", src: "S1-4.3 Worked example 3", mode: "counts", names: ["Male", "Music"], n: 80, nA: 40, nB: 30, nAB: 15, cells: [15, 25, 15, 25] },
    { id: "me", label: "Mutually exclusive", src: "S1-4.3 [OWN]", mode: "probs", names: ["A", "B"], pA: "3/10", pB: "1/2", pAB: "0" }
  ],
  "S1-4.5": [
    { id: "we3", label: "Worked example 3", src: "S1-4.5 Worked example 3", mode: "cond", given: "A", names: ["Bus", "Late"], compA: "Walk", pA: "13/20", pBgA: "2/25", pBgAc: "1/5" },
    { id: "we1", label: "Worked example 1", src: "S1-4.5 Worked example 1", mode: "probs", names: ["A", "B"], pA: "1/3", pB: "1/2", pAB: "1/6" },
    { id: "we5", label: "Worked example 5", src: "S1-4.5 Worked example 5", mode: "cond", given: "A", names: ["Cycle", "Delayed"], compA: "Walk", pA: "2/5", pBgA: "1/50", pBgAc: "1/20" }
  ]
};
var SHOW = {
  "S1-4.3-QC1-gen": { mode: "probs", names: ["A", "B"], pA: "2/5", pB: "1/2", pAB: "1/5", src: "S1-4.3-QC1-gen", label: "Quick check 1" },
  "S1-4.3-QC2-gen": { mode: "probs", names: ["L1", "L2"], pA: "1/5", pB: "1/5", pAB: "1/25", src: "S1-4.3-QC2-gen", label: "Quick check 2" },
  "S1-4.3-QC3-gen": { mode: "probs", names: ["A", "B"], pA: "1/2", pB: "2/5", pAB: "1/5", src: "S1-4.3-QC3-gen", label: "Quick check 3" },
  "S1-4.3-QC4-gen": { mode: "probs", names: ["A", "B"], pA: "1/2", pB: "1/2", pAB: "1/4", src: "S1-4.3-QC4-gen", label: "Quick check 4" },
  "S1-4.3-PP-9709-63-ON11-Q2ii": { mode: "counts", names: ["M", "W"], n: 30, nA: 18, nB: 16, nAB: 13, cells: [13, 5, 3, 9], src: "S1-4.3-PP-9709-63-ON11-Q2ii", label: "Past paper ON11 Q2ii" },
  "S1-4.3-PP-9709-63-MJ13-Q1": { mode: "counts", names: ["Q", "S"], n: 36, nA: 4, nB: 18, nAB: 2, src: "S1-4.3-PP-9709-63-MJ13-Q1", label: "Past paper MJ13 Q1" },
  "S1-4.3-PP-9709-61-MJ15-Q3": { mode: "counts", names: ["A", "B"], n: 36, nA: 16, nB: 27, nAB: 12, src: "S1-4.3-PP-9709-61-MJ15-Q3", label: "Past paper MJ15 Q3" },
  "S1-4.5-QC1-gen": { mode: "cond", partial: true, names: ["A", "B"], pAB: "6/25", pB: "3/5", src: "S1-4.5-QC1-gen", label: "Quick check 1" },
  "S1-4.5-QC2-gen": { mode: "cond", given: "A", names: ["R1", "R2"], pA: "2/5", pBgA: "1/3", pBgAc: "4/9", src: "S1-4.5-QC2-gen", label: "Quick check 2" },
  "S1-4.5-QC3-gen": { mode: "cond", given: "A", names: ["Card", "Receipt"], compA: "Cash", pA: "2/5", pBgA: "2/25", pBgAc: "3/100", src: "S1-4.5-QC3-gen", label: "Quick check 3" },
  "S1-4.5-QC4-gen": { mode: "cond", given: "A", names: ["Walk", "Late"], compA: "Cycle", pA: "7/10", pBgA: "1/10", pBgAc: "1/50", src: "S1-4.5-QC4-gen", label: "Quick check 4" },
  "S1-4.5-PP-9709-63-MJ13-Q5a": { mode: "cond", given: "A", names: ["F", "S"], pA: "3/10", pBgA: "3/5", pBgAc: "3/20", src: "S1-4.5-PP-9709-63-MJ13-Q5a", label: "Past paper MJ13 Q5a" },
  "S1-4.5-PP-9709-61-MJ15-Q4": { mode: "cond", given: "A", names: ["F", "V"], pA: "3/20", pBgA: "19/25", pBgAc: "1/10", src: "S1-4.5-PP-9709-61-MJ15-Q4", label: "Past paper MJ15 Q4" }
};
var QUESTIONS = {
  "S1-4.3": ["S1-4.3-QC1-gen", "S1-4.3-QC2-gen", "S1-4.3-QC3-gen", "S1-4.3-QC4-gen", "S1-4.3-PP-9709-63-ON11-Q2ii", "S1-4.3-PP-9709-63-MJ13-Q1", "S1-4.3-PP-9709-61-MJ15-Q3"],
  "S1-4.5": ["S1-4.5-QC1-gen", "S1-4.5-QC2-gen", "S1-4.5-QC3-gen", "S1-4.5-QC4-gen", "S1-4.5-PP-9709-63-MJ13-Q5a", "S1-4.5-PP-9709-61-MJ15-Q4"]
};
var api = { solve: solve, methodLines: methodLines, badges: badges, presets: PRESETS, show: SHOW, questions: QUESTIONS, formatSf3: formatSf3, namesOf: namesOf, Q: Q };
root.msVenn = api;
if (!root.document) {
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  return;
}

var SVG_NS = "http://www.w3.org/2000/svg";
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
function ns(name, attrs) {
  var node = root.document.createElementNS(SVG_NS, name);
  Object.keys(attrs || {}).forEach(function (k) {
    if (attrs[k] != null) node.setAttribute(k, String(attrs[k]));
  });
  return node;
}
function fitMath(node) {
  if (!node || !node.querySelectorAll) return;
  var steps = ["9", "8", "7", "6"];
  node.querySelectorAll(".ms-venn-line > mjx-container").forEach(function (mjx) {
    var room = mjx.closest(".ms-venn-line") || mjx.parentElement;
    if (!room) return;
    mjx.removeAttribute("data-fit");
    var limit = Math.max(0, room.clientWidth || room.getBoundingClientRect().width);
    var i;
    for (i = 0; i < steps.length; i++) {
      if (mjx.getBoundingClientRect().width <= limit + 1) return;
      mjx.setAttribute("data-fit", steps[i]);
    }
  });
}
function jax(node) {
  var p = root.msTypeset ? root.msTypeset([node]) : (root.MathJax && root.MathJax.typesetPromise ? root.MathJax.typesetPromise([node]) : null);
  function go() {
    function pass() { fitMath(node.closest ? (node.closest("[data-widget]") || node) : node); }
    if (root.requestAnimationFrame) root.requestAnimationFrame(function () { root.requestAnimationFrame(pass); });
    else pass();
  }
  if (p && p.then) p.then(go, go);
  else go();
}
function sectionId(node) {
  var n = node.closest("[data-section]") || node.closest("[data-sec]");
  return n ? (n.getAttribute("data-section") || n.getAttribute("data-sec") || "") : "";
}
function field(lab, aria, onIn) {
  var wrap = el("label", "ms-venn-field");
  var cap = el("span", "ms-venn-flab", lab);
  var inp = root.document.createElement("input");
  inp.type = "text";
  inp.inputMode = "decimal";
  inp.autocomplete = "off";
  inp.setAttribute("aria-label", aria);
  inp.addEventListener("input", function () { onIn(inp); });
  wrap.appendChild(cap);
  wrap.appendChild(inp);
  wrap._inp = inp;
  wrap._lab = cap;
  return wrap;
}

function mount(host) {
  var sec = sectionId(host) || "S1-4.3";
  var list = PRESETS[sec] || PRESETS["S1-4.3"];
  var state = { mode: list[0].mode, given: "A", partial: false, names: ["A", "B"], compA: "", compB: "", presetA: "", presetB: "", n: "80", nA: "40", nB: "30", nAB: "15", cells: ["15", "25", "15", "25"], pA: "", pB: "", pAB: "", pBgA: "", pBgAc: "", pAgB: "", pAgBc: "", complement: false, pin: null, edited: false, src: "", srcKey: "", last: "margins" };
  host.classList.add("ms-ch6");
  host.tabIndex = 0;
  var head = el("p", "ms-ch6-h", "Venn diagram and two-way table");
  var modes = el("div", "ms-ch6-seg");
  modes.setAttribute("role", "group");
  modes.setAttribute("aria-label", "Input mode");
  var modeBtns = [
    { id: "counts", lab: "Counts" },
    { id: "probs", lab: "Probabilities" },
    { id: "cond", lab: "Conditional / two-stage" }
  ].map(function (m) {
    var b = btn(m.lab, function () { state.mode = m.id; if (m.id !== "cond") state.partial = false; state.edited = true; render(); }, m.lab);
    b.setAttribute("data-mode", m.id);
    modes.appendChild(b);
    return b;
  });
  var nameRow = el("div", "ms-venn-names");
  var fNA = field("Event A", "Name of first event", function (inp) { state.names[0] = inp.value; state.edited = true; render(); });
  var fNB = field("Event B", "Name of second event", function (inp) { state.names[1] = inp.value; state.edited = true; render(); });
  nameRow.appendChild(fNA);
  nameRow.appendChild(fNB);
  var pres = el("div", "ms-venn-pres");
  var reset = btn("Reset to example", function () { apply(state.example, false); }, "Reset to example");
  reset.className = "ms-venn-reset";
  var src = el("p", "ms-venn-src", "");
  var err = el("p", "ms-ch6-err", "");
  var countBox = el("div", "ms-venn-counts");
  var fN = field("n", "Total n", function (inp) { state.n = inp.value; state.last = "margins"; state.edited = true; render(); });
  var fNA2 = field("n(A)", "n(A)", function (inp) { state.nA = inp.value; state.last = "margins"; state.edited = true; render(); });
  var fNB2 = field("n(B)", "n(B)", function (inp) { state.nB = inp.value; state.last = "margins"; state.edited = true; render(); });
  var fNAB = field("n(A\u2229B)", "n(A and B)", function (inp) { state.nAB = inp.value; state.last = "margins"; state.edited = true; render(); });
  countBox.appendChild(fN);
  countBox.appendChild(fNA2);
  countBox.appendChild(fNB2);
  countBox.appendChild(fNAB);
  var probBox = el("div", "ms-venn-probs");
  var fPA = field("P(A)", "P(A)", function (inp) { state.pA = inp.value; state.edited = true; render(); });
  var fPB = field("P(B)", "P(B)", function (inp) { state.pB = inp.value; state.edited = true; render(); });
  var fPAB = field("P(A\u2229B)", "P(A and B)", function (inp) { state.pAB = inp.value; state.edited = true; render(); });
  probBox.appendChild(fPA);
  probBox.appendChild(fPB);
  probBox.appendChild(fPAB);
  var condBox = el("div", "ms-venn-cond");
  var givenSeg = el("div", "ms-ch6-seg");
  givenSeg.setAttribute("aria-label", "Two-stage given event");
  var gA = btn("From A", function () { state.given = "A"; state.partial = false; state.edited = true; render(); }, "From A");
  var gB = btn("From B", function () { state.given = "B"; state.partial = false; state.edited = true; render(); }, "From B");
  givenSeg.appendChild(gA);
  givenSeg.appendChild(gB);
  var fCA = field("P(A)", "P(A) two-stage", function (inp) { state.pA = inp.value; state.partial = false; state.edited = true; render(); });
  var fCBgA = field("P(B|A)", "P(B given A)", function (inp) { state.pBgA = inp.value; state.partial = false; state.edited = true; render(); });
  var fCBgAc = field("P(B|A')", "P(B given not A)", function (inp) { state.pBgAc = inp.value; state.partial = false; state.edited = true; render(); });
  var fCB = field("P(B)", "P(B) two-stage", function (inp) { state.pB = inp.value; state.partial = false; state.edited = true; render(); });
  var fCAgB = field("P(A|B)", "P(A given B)", function (inp) { state.pAgB = inp.value; state.partial = false; state.edited = true; render(); });
  var fCAgBc = field("P(A|B')", "P(A given not B)", function (inp) { state.pAgBc = inp.value; state.partial = false; state.edited = true; render(); });
  var partBox = el("div", "ms-venn-part");
  var fPAB2 = field("P(A\u2229B)", "P(A and B) partial", function (inp) { state.pAB = inp.value; state.partial = true; state.edited = true; render(); });
  var fPB2 = field("P(B)", "P(B) partial", function (inp) { state.pB = inp.value; state.partial = true; state.edited = true; render(); });
  partBox.appendChild(fPAB2);
  partBox.appendChild(fPB2);
  condBox.appendChild(givenSeg);
  condBox.appendChild(fCA);
  condBox.appendChild(fCBgA);
  condBox.appendChild(fCBgAc);
  condBox.appendChild(fCB);
  condBox.appendChild(fCAgB);
  condBox.appendChild(fCAgBc);
  condBox.appendChild(partBox);
  var compLab = el("label", "ms-ch6-chk");
  var compIn = root.document.createElement("input");
  compIn.type = "checkbox";
  compIn.setAttribute("aria-label", "Complement view");
  compIn.addEventListener("change", function () { state.complement = compIn.checked; render(); });
  compLab.appendChild(compIn);
  compLab.appendChild(el("span", "", "Complement view"));
  var stage = el("div", "ms-venn-stage");
  var svg = ns("svg", { class: "ms-venn-svg", viewBox: "0 0 360 200", role: "img", "aria-label": "Venn diagram of two events" });
  var space = ns("rect", { class: "ms-venn-space", x: "16", y: "16", width: "328", height: "168", rx: "4" });
  var pOut = ns("path", { class: "ms-venn-reg", "data-cell": "nanb", "fill-rule": "evenodd", d: "M16 16H344V184H16Z M60 108A68 68 0 1 0 196 108A68 68 0 1 0 60 108 M164 108A68 68 0 1 0 300 108A68 68 0 1 0 164 108" });
  var pAnb = ns("path", { class: "ms-venn-reg", "data-cell": "anb", d: "M180 64.182A68 68 0 1 0 180 151.818A68 68 0 0 0 180 64.182Z" });
  var pNab = ns("path", { class: "ms-venn-reg", "data-cell": "nab", d: "M180 64.182A68 68 0 1 1 180 151.818A68 68 0 0 1 180 64.182Z" });
  var pAb = ns("path", { class: "ms-venn-reg", "data-cell": "ab", d: "M180 64.182A68 68 0 0 1 180 151.818A68 68 0 0 1 180 64.182Z" });
  var cA = ns("circle", { class: "ms-venn-circ", cx: "128", cy: "108", r: "68" });
  var cB = ns("circle", { class: "ms-venn-circ", cx: "232", cy: "108", r: "68" });
  function hit(cell, x, y) {
    var c = ns("circle", { class: "ms-venn-hit", "data-cell": cell, cx: String(x), cy: String(y), r: "18" });
    c.setAttribute("tabindex", "0");
    c.setAttribute("role", "button");
    return c;
  }
  var hAnb = hit("anb", 100, 108), hAb = hit("ab", 180, 108), hNab = hit("nab", 260, 108), hOut = hit("nanb", 40, 164);
  var tAnb = ns("text", { class: "ms-venn-val", "data-lab": "anb", x: "100", y: "108", "text-anchor": "middle" });
  var tAb = ns("text", { class: "ms-venn-val", "data-lab": "ab", x: "180", y: "112", "text-anchor": "middle" });
  var tNab = ns("text", { class: "ms-venn-val", "data-lab": "nab", x: "260", y: "108", "text-anchor": "middle" });
  var tOut = ns("text", { class: "ms-venn-val", "data-lab": "nanb", x: "22", y: "174", "text-anchor": "start" });
  var tA = ns("text", { class: "ms-venn-en", "data-lab": "A", x: "100", y: "32", "text-anchor": "middle" });
  var tB = ns("text", { class: "ms-venn-en", "data-lab": "B", x: "260", y: "32", "text-anchor": "middle" });
  var tE = ns("text", { class: "ms-venn-en", x: "26", y: "32" });
  tE.textContent = "\u2130";
  [space, pOut, pAnb, pNab, pAb, cA, cB, hAnb, hAb, hNab, hOut, tAnb, tAb, tNab, tOut, tA, tB, tE].forEach(function (n) { svg.appendChild(n); });
  function pinCell(cell) { state.pin = cell; paintOut(); }
  svg.addEventListener("click", function (e) {
    var cell = e.target && e.target.getAttribute && e.target.getAttribute("data-cell");
    if (cell) pinCell(cell);
  });
  svg.addEventListener("keydown", function (e) {
    if (e.key !== "Enter" && e.key !== " ") return;
    var cell = e.target && e.target.getAttribute && e.target.getAttribute("data-cell");
    if (!cell) return;
    e.preventDefault();
    pinCell(cell);
  });
  var tbl = el("table", "ms-venn-tbl");
  tbl.setAttribute("aria-label", "Two-way table");
  var thead = el("thead");
  var hr = el("tr");
  hr.appendChild(el("th", "", ""));
  var thB = el("th", "ms-venn-bh", "B");
  var thBc = el("th", "ms-venn-bch", "B'");
  hr.appendChild(thB);
  hr.appendChild(thBc);
  hr.appendChild(el("th", "", "Total"));
  thead.appendChild(hr);
  tbl.appendChild(thead);
  var tb = el("tbody");
  var cellIn = {};
  var cellOut = {};
  function tdCell(key, aria) {
    var td = el("td", "");
    td.setAttribute("data-cell", key);
    var inp = root.document.createElement("input");
    inp.type = "text";
    inp.inputMode = "decimal";
    inp.autocomplete = "off";
    inp.setAttribute("aria-label", aria);
    inp.addEventListener("input", function () {
      var map = { ab: 0, anb: 1, nab: 2, nanb: 3 };
      state.cells[map[key]] = inp.value;
      state.last = "cells";
      state.edited = true;
      render();
    });
    var sp = el("span", "ms-venn-cell-out", "");
    td.appendChild(inp);
    td.appendChild(sp);
    td.addEventListener("click", function () { pinCell(key); });
    cellIn[key] = inp;
    cellOut[key] = sp;
    return td;
  }
  function tot(key) {
    var td = el("td", "ms-venn-tot");
    td.setAttribute("data-cell", key);
    var sp = el("span", "ms-venn-cell-out", "");
    td.appendChild(sp);
    td.addEventListener("click", function () { pinCell(key); });
    cellOut[key] = sp;
    return td;
  }
  var rA = el("tr"), thA = el("th", "ms-venn-ah", "A");
  rA.appendChild(thA);
  rA.appendChild(tdCell("ab", "Cell A and B"));
  rA.appendChild(tdCell("anb", "Cell A and not B"));
  rA.appendChild(tot("a"));
  var rAc = el("tr"), thAc = el("th", "ms-venn-ach", "A'");
  rAc.appendChild(thAc);
  rAc.appendChild(tdCell("nab", "Cell not A and B"));
  rAc.appendChild(tdCell("nanb", "Cell not A and not B"));
  rAc.appendChild(tot("ac"));
  var rT = el("tr");
  rT.appendChild(el("th", "", "Total"));
  rT.appendChild(tot("b"));
  rT.appendChild(tot("bc"));
  rT.appendChild(tot("n"));
  tb.appendChild(rA);
  tb.appendChild(rAc);
  tb.appendChild(rT);
  tbl.appendChild(tb);
  stage.appendChild(svg);
  stage.appendChild(tbl);
  var read = el("div", "ms-venn-read");
  var pinBox = el("p", "ms-venn-pin", "");
  var badgeI = el("p", "ms-venn-badge ms-venn-indep", "");
  var badgeM = el("p", "ms-venn-badge ms-venn-me", "");
  var badges = el("div", "ms-venn-badges");
  badges.appendChild(badgeI);
  badges.appendChild(badgeM);
  var formula = el("div", "ms-ch6-formula");
  formula.setAttribute("aria-live", "polite");
  var qs = el("details", "ms-venn-qs");
  var ctl = el("div", "ms-venn-ctl");
  [nameRow, pres, reset, src, countBox, probBox, condBox, compLab, err].forEach(function (n) { ctl.appendChild(n); });
  host.appendChild(head);
  host.appendChild(modes);
  host.appendChild(ctl);
  host.appendChild(stage);
  host.appendChild(read);
  host.appendChild(pinBox);
  host.appendChild(badges);
  host.appendChild(formula);
  host.appendChild(qs);
  var lastOk = null;
  function nmNow() {
    var a = String(state.names[0] || "").trim() || "A";
    var b = String(state.names[1] || "").trim() || "B";
    var ac = state.compA && a === state.presetA ? state.compA : a + "'";
    var bc = state.compB && b === state.presetB ? state.compB : b + "'";
    return { a: a, b: b, ac: ac, bc: bc };
  }
  function specNow() {
    var nm = nmNow();
    var spec = { mode: state.mode, given: state.given, partial: state.partial, complement: state.complement, names: [nm.a, nm.b], compA: nm.ac, compB: nm.bc };
    if (state.mode === "counts") {
      if (state.last === "cells") spec.cells = state.cells.slice();
      else { spec.n = state.n; spec.nA = state.nA; spec.nB = state.nB; spec.nAB = state.nAB; }
    } else if (state.mode === "cond" && state.partial) {
      spec.partial = true; spec.pAB = state.pAB; spec.pB = state.pB;
    } else if (state.mode === "cond" && state.given === "B") {
      spec.pB = state.pB; spec.pAgB = state.pAgB; spec.pAgBc = state.pAgBc;
    } else if (state.mode === "cond") {
      spec.pA = state.pA; spec.pBgA = state.pBgA; spec.pBgAc = state.pBgAc;
    } else {
      spec.pA = state.pA; spec.pB = state.pB; spec.pAB = state.pAB;
    }
    return spec;
  }
  function setIfFree(inp, v) {
    if (root.document.activeElement !== inp) inp.value = v == null ? "" : String(v);
  }
  function cellLabel(m, key) {
    if (!m || m.error) return "";
    if (m.partial && (key === "anb" || key === "nanb" || key === "bc" || key === "a" || key === "ac" || key === "n")) return "not given";
    if (m.counts) {
      var c = { ab: m.cells[0], anb: m.cells[1], nab: m.cells[2], nanb: m.cells[3], a: m.nA, ac: m.n - m.nA, b: m.nB, bc: m.n - m.nB, n: m.n };
      return String(c[key]);
    }
    var map = { ab: m.ab, anb: m.anb, nab: m.nab, nanb: m.nanb, a: m.pA, ac: m.pAc, b: m.pB, bc: m.pBc, n: ONE };
    return map[key] ? Q.str(map[key]) : "";
  }
  function pinText(m, nm) {
    if (!state.pin || !m || m.error) return "";
    var key = state.pin;
    var labels = { ab: nm.a + " \u2229 " + nm.b, anb: nm.a + " \u2229 " + nm.bc, nab: nm.ac + " \u2229 " + nm.b, nanb: nm.ac + " \u2229 " + nm.bc, a: nm.a, ac: nm.ac, b: nm.b, bc: nm.bc, n: "sample space" };
    var lab = labels[key] || key;
    if (m.partial && (key === "anb" || key === "nanb" || key === "a" || key === "ac" || key === "bc" || key === "n")) return "P(" + lab + ") is not given";
    if (m.counts && key in { ab: 1, anb: 1, nab: 1, nanb: 1, a: 1, ac: 1, b: 1, bc: 1, n: 1 }) {
      var nval = { ab: m.nAB, anb: m.cells[1], nab: m.cells[2], nanb: m.cells[3], a: m.nA, ac: m.n - m.nA, b: m.nB, bc: m.n - m.nB, n: m.n }[key];
      return "P(" + lab + ") = " + nval + "/" + m.n + (Q.make(nval, m.n) && Q.str(Q.make(nval, m.n)) !== nval + "/" + m.n ? " = " + showQ(Q.make(nval, m.n)) : "");
    }
    var q = { ab: m.ab, anb: m.anb, nab: m.nab, nanb: m.nanb, a: m.pA, ac: m.pAc, b: m.pB, bc: m.pBc, n: ONE }[key];
    return q ? "P(" + lab + ") = " + showQ(q) : "";
  }
  function paintPresets() {
    pres.textContent = "";
    list.forEach(function (p) {
      var b = btn("", function () { apply(p, false); }, p.label);
      b.className = "ms-venn-pre";
      b.appendChild(el("span", "ms-venn-pname", p.label));
      b.appendChild(el("span", "ms-venn-psrc", "Source: " + p.src));
      b.setAttribute("aria-pressed", !state.edited && state.srcKey === (p.id || p.src) ? "true" : "false");
      pres.appendChild(b);
    });
  }
  function paintOut() {
    var spec = specNow();
    var m = solve(spec);
    var nm = nmNow();
    err.textContent = m.error || "";
    if (!m.error) lastOk = m;
    var use = m.error ? lastOk : m;
    reset.hidden = !state.edited;
    src.textContent = state.src ? "Source: " + state.src : "";
    var live = root.document.activeElement;
    function labP(node, t) { if (node._lab) node._lab.textContent = t; }
    labP(fNA, "Event " + nm.a);
    labP(fNB, "Event " + nm.b);
    labP(fNA2, "n(" + nm.a + ")");
    labP(fNB2, "n(" + nm.b + ")");
    labP(fNAB, "n(" + nm.a + " \u2229 " + nm.b + ")");
    labP(fPA, "P(" + nm.a + ")");
    labP(fPB, "P(" + nm.b + ")");
    labP(fPAB, "P(" + nm.a + " \u2229 " + nm.b + ")");
    labP(fCA, "P(" + nm.a + ")");
    labP(fCBgA, "P(" + nm.b + " | " + nm.a + ")");
    labP(fCBgAc, "P(" + nm.b + " | " + nm.ac + ")");
    labP(fCB, "P(" + nm.b + ")");
    labP(fCAgB, "P(" + nm.a + " | " + nm.b + ")");
    labP(fCAgBc, "P(" + nm.a + " | " + nm.bc + ")");
    labP(fPAB2, "P(" + nm.a + " \u2229 " + nm.b + ")");
    labP(fPB2, "P(" + nm.b + ")");
    gA.textContent = "From " + nm.a;
    gB.textContent = "From " + nm.b;
    gA.setAttribute("aria-label", "From " + nm.a);
    gB.setAttribute("aria-label", "From " + nm.b);
    thB.textContent = nm.b;
    thBc.textContent = nm.bc;
    thA.textContent = nm.a;
    thAc.textContent = nm.ac;
    tA.textContent = nm.a;
    tB.textContent = nm.b;
    if (use && !use.error) {
      if (state.mode === "counts" && use.counts && state.last === "cells") {
        setIfFree(fN._inp, String(use.n));
        setIfFree(fNA2._inp, String(use.nA));
        setIfFree(fNB2._inp, String(use.nB));
        setIfFree(fNAB._inp, String(use.nAB));
      }
      if (state.mode === "counts" && use.counts && state.last === "margins") {
        ["ab", "anb", "nab", "nanb"].forEach(function (k, i) { setIfFree(cellIn[k], String(use.cells[i])); });
      }
      if (use.pA) setIfFree(fPA._inp, Q.str(use.pA));
      if (use.pB) setIfFree(fPB._inp, Q.str(use.pB));
      if (use.ab) setIfFree(fPAB._inp, Q.str(use.ab));
      if (use.pA) setIfFree(fCA._inp, Q.str(use.pA));
      if (use.pBgA) setIfFree(fCBgA._inp, Q.str(use.pBgA));
      if (use.pBgAc) setIfFree(fCBgAc._inp, Q.str(use.pBgAc));
      if (use.pB) setIfFree(fCB._inp, Q.str(use.pB));
      if (use.pAgB) setIfFree(fCAgB._inp, Q.str(use.pAgB));
      if (use.pAgBc) setIfFree(fCAgBc._inp, Q.str(use.pAgBc));
    }
    ["ab", "anb", "nab", "nanb", "a", "ac", "b", "bc", "n"].forEach(function (k) {
      var txt = use ? cellLabel(use, k) : "";
      if (cellOut[k]) cellOut[k].textContent = txt;
      var on = state.pin === k;
      var node = tbl.querySelector('[data-cell="' + k + '"]');
      if (node) node.classList.toggle("ms-venn-on", on);
    });
    var miss = !!(use && use.partial);
    function vtxt(node, key) {
      var t = use ? cellLabel(use, key) : "";
      node.textContent = t;
      if (key === "anb") {
        node.setAttribute("x", t === "not given" ? "108" : "100");
        node.setAttribute("y", t === "not given" ? "100" : "108");
      }
    }
    vtxt(tAb, "ab");
    vtxt(tAnb, "anb");
    vtxt(tNab, "nab");
    vtxt(tOut, "nanb");
    [pAb, pAnb, pNab, pOut, hAb, hAnb, hNab, hOut].forEach(function (n) {
      var k = n.getAttribute("data-cell");
      n.classList.toggle("ms-venn-on", state.pin === k);
      n.classList.toggle("ms-venn-miss", miss && (k === "anb" || k === "nanb"));
    });
    hAb.setAttribute("aria-label", nm.a + " and " + nm.b);
    hAnb.setAttribute("aria-label", nm.a + " not " + nm.b);
    hNab.setAttribute("aria-label", nm.ac + " and " + nm.b);
    hOut.setAttribute("aria-label", "outside " + nm.a + " and " + nm.b);
    read.textContent = "";
    if (use && !use.error) {
      function line(lab, q, extra) {
        var p = el("p", "ms-venn-rl");
        p.textContent = extra || (q ? lab + " = " + showQ(q) : lab);
        read.appendChild(p);
      }
      if (use.partial) {
        line("P(" + nm.a + " \u2229 " + nm.b + ")", use.ab);
        line("P(" + nm.b + ")", use.pB);
        line("P(" + nm.ac + " \u2229 " + nm.b + ")", use.nab);
        line(use.badges.agB);
        line("P(" + nm.a + ") is not given");
      } else {
        line("P(" + nm.a + ")", use.pA);
        line("P(" + nm.b + ")", use.pB);
        line("P(" + nm.a + " \u2229 " + nm.b + ")", use.ab);
        line("P(" + nm.a + " \u222a " + nm.b + ") = P(" + nm.a + ")+P(" + nm.b + ")\u2212P(" + nm.a + " \u2229 " + nm.b + ")", use.pUnion);
        line(use.badges.agB);
        if (use.pBgA) line("P(" + nm.b + " | " + nm.a + ")", use.pBgA);
        if (state.complement) {
          if (use.pAcgB) line("P(" + nm.ac + " | " + nm.b + ")", use.pAcgB);
          if (use.pAgBc) line("P(" + nm.a + " | " + nm.bc + ")", use.pAgBc);
          if (use.pBcgA) line("P(" + nm.bc + " | " + nm.a + ")", use.pBcgA);
        }
      }
    }
    pinBox.textContent = use ? pinText(use, nm) : "";
    badgeI.textContent = use && use.badges ? use.badges.indep : "";
    badgeM.textContent = use && use.badges ? use.badges.me : "";
    badgeI.hidden = !badgeI.textContent;
    badgeM.hidden = !badgeM.textContent;
    formula.textContent = "";
    var meth = (use && use.method) || [];
    meth.forEach(function (tx) {
      var d = el("div", "ms-venn-line");
      d.textContent = "\\(" + tx + "\\)";
      formula.appendChild(d);
    });
    formula.setAttribute("data-method", meth.join("|"));
    jax(formula);
    jax(read);
    host.setAttribute("data-ready", "1");
    host.setAttribute("data-mode", state.mode);
    host.setAttribute("data-source", state.src || "");
    host.setAttribute("data-edited", state.edited ? "1" : "0");
    host.setAttribute("data-partial", state.partial ? "1" : "0");
    host.setAttribute("data-pin", state.pin || "");
    host.setAttribute("data-err", m.error || "");
    host.setAttribute("data-indep", use && use.indep ? "1" : "0");
    host.setAttribute("data-me", use && use.me ? "1" : "0");
    host.setAttribute("data-pa", use && use.pA ? Q.str(use.pA) : "");
    host.setAttribute("data-pb", use && use.pB ? Q.str(use.pB) : "");
    host.setAttribute("data-pab", use && use.ab ? Q.str(use.ab) : "");
    host.setAttribute("data-union", use && use.pUnion ? Q.str(use.pUnion) : "");
    host.setAttribute("data-agb", use && use.pAgB ? Q.str(use.pAgB) : "");
    host.setAttribute("data-bga", use && use.pBgA ? Q.str(use.pBgA) : "");
    void live;
  }
  function render() {
    modeBtns.forEach(function (b) { b.setAttribute("aria-pressed", b.getAttribute("data-mode") === state.mode ? "true" : "false"); });
    gA.setAttribute("aria-pressed", state.given === "A" && !state.partial ? "true" : "false");
    gB.setAttribute("aria-pressed", state.given === "B" && !state.partial ? "true" : "false");
    countBox.hidden = state.mode !== "counts";
    probBox.hidden = state.mode !== "probs";
    condBox.hidden = state.mode !== "cond";
    partBox.hidden = !(state.mode === "cond" && state.partial);
    fCA.hidden = !(state.mode === "cond" && !state.partial && state.given === "A");
    fCBgA.hidden = fCA.hidden;
    fCBgAc.hidden = fCA.hidden;
    fCB.hidden = !(state.mode === "cond" && !state.partial && state.given === "B");
    fCAgB.hidden = fCB.hidden;
    fCAgBc.hidden = fCB.hidden;
    givenSeg.hidden = !(state.mode === "cond" && !state.partial);
    ["ab", "anb", "nab", "nanb"].forEach(function (k) { cellIn[k].hidden = state.mode !== "counts"; cellOut[k].hidden = state.mode === "counts"; });
    setIfFree(fNA._inp, state.names[0]);
    setIfFree(fNB._inp, state.names[1]);
    setIfFree(fN._inp, state.n);
    setIfFree(fNA2._inp, state.nA);
    setIfFree(fNB2._inp, state.nB);
    setIfFree(fNAB._inp, state.nAB);
    setIfFree(fPA._inp, state.pA);
    setIfFree(fPB._inp, state.pB);
    setIfFree(fPAB._inp, state.pAB);
    setIfFree(fCA._inp, state.pA);
    setIfFree(fCBgA._inp, state.pBgA);
    setIfFree(fCBgAc._inp, state.pBgAc);
    setIfFree(fCB._inp, state.pB);
    setIfFree(fCAgB._inp, state.pAgB);
    setIfFree(fCAgBc._inp, state.pAgBc);
    setIfFree(fPAB2._inp, state.pAB);
    setIfFree(fPB2._inp, state.pB);
    ["ab", "anb", "nab", "nanb"].forEach(function (k, i) { setIfFree(cellIn[k], state.cells[i]); });
    compIn.checked = state.complement;
    paintPresets();
    paintOut();
  }
  function apply(p, fromShow) {
    state.mode = p.mode || "probs";
    state.given = p.given || "A";
    state.partial = !!p.partial;
    state.names = (p.names || ["A", "B"]).slice();
    state.compA = p.compA || "";
    state.compB = p.compB || "";
    state.presetA = state.names[0];
    state.presetB = state.names[1];
    state.n = p.n != null ? String(p.n) : "";
    state.nA = p.nA != null ? String(p.nA) : "";
    state.nB = p.nB != null ? String(p.nB) : "";
    state.nAB = p.nAB != null ? String(p.nAB) : "";
    state.cells = (p.cells || ["", "", "", ""]).map(String);
    state.pA = p.pA != null ? String(p.pA) : "";
    state.pB = p.pB != null ? String(p.pB) : "";
    state.pAB = p.pAB != null ? String(p.pAB) : "";
    state.pBgA = p.pBgA != null ? String(p.pBgA) : "";
    state.pBgAc = p.pBgAc != null ? String(p.pBgAc) : "";
    state.pAgB = p.pAgB != null ? String(p.pAgB) : "";
    state.pAgBc = p.pAgBc != null ? String(p.pAgBc) : "";
    state.last = p.cells ? "cells" : "margins";
    state.src = p.src || "";
    state.srcKey = p.id || p.src || "";
    state.edited = !!fromShow;
    state.pin = null;
    if (!fromShow) state.example = p;
    var got = solve(p);
    if (!got.error && got.counts && !p.cells) state.cells = got.cells.map(String);
    render();
  }
  apply(list[0], false);
  var fitLock = 0;
  function refit() {
    if (fitLock === 1) { fitLock = 2; return; }
    fitLock = 1;
    function go() {
      fitMath(host);
      if (fitLock === 2) { fitLock = 0; refit(); } else fitLock = 0;
    }
    if (root.requestAnimationFrame) root.requestAnimationFrame(function () { root.requestAnimationFrame(go); });
    else go();
  }
  if (root.msWidget && root.msWidget.armPresent) {
    root.msWidget.armPresent(host, { onChange: function (open) {
      host.classList.toggle("ms-present", !!open);
      refit();
      if (root.setTimeout) root.setTimeout(refit, 150);
    } });
  }
  if (root.addEventListener) root.addEventListener("resize", refit);
  if (root.ResizeObserver) new root.ResizeObserver(function () { refit(); }).observe(host);
  if (root.msQBlock && root.msQBlock.mount && QUESTIONS[sec]) {
    root.msQBlock.mount(qs, sec, QUESTIONS[sec], function (id) {
      var spec = SHOW[id];
      if (spec) apply(spec, true);
    });
  }
}

function register() {
  if (!root.msWidget || !root.msWidget.kinds) { setTimeout(register, 30); return; }
  var W = root.msWidget;
  if (W.kinds.__venn) { if (W.scan) W.scan(root.document); return; }
  W.kinds.__venn = true;
  W.kinds["venn-twoway"] = function (node) {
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
