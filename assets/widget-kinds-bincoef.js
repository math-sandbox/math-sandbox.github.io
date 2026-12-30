(function (root) {
"use strict";
var E = root.msExact;
if (!E && typeof require === "function") E = require("./widget-exact.js");
var Q = E.Q, ZERO = Q.make(0), ONE = Q.make(1);

function comb(n, r) {
  n = n | 0; r = r | 0;
  if (r < 0 || n < 0 || r > n) return 0;
  if (r > n - r) r = n - r;
  var c = 1, i;
  for (i = 1; i <= r; i++) c = c * (n - r + i) / i;
  return Math.round(c);
}
function qStr(q) { return q ? Q.str(q) : "0"; }
function qTex(q) { return q ? Q.tex(q) : "0"; }
function factorTex(q) {
  if (!q) return "0";
  if (Q.cmp(q, ZERO) < 0) return "(" + qTex(q) + ")";
  return qTex(q);
}
function iroot(n, m) {
  n = BigInt(n); m = m | 0;
  if (n < 0n || m <= 0) return null;
  if (m === 1) return n;
  if (n === 0n) return 0n;
  function ip(b, e) {
    var r = 1n, x = b, k = e;
    while (k) { if (k % 2 === 1) r *= x; k = Math.floor(k / 2); if (k) x *= x; }
    return r;
  }
  var lo = 1n, hi = n, mid, p;
  while (lo <= hi) {
    mid = (lo + hi) / 2n;
    p = ip(mid, m);
    if (p === n) return mid;
    if (p < n) lo = mid + 1n;
    else hi = mid - 1n;
  }
  return null;
}
function sparseMul(A, B) {
  var out = {}, pa, pb, keysA = Object.keys(A), keysB = Object.keys(B), i, j;
  for (i = 0; i < keysA.length; i++) {
    pa = +keysA[i];
    if (Q.is0(A[pa])) continue;
    for (j = 0; j < keysB.length; j++) {
      pb = +keysB[j];
      out[pa + pb] = Q.add(out[pa + pb] || ZERO, Q.mul(A[pa], B[pb]));
    }
  }
  return out;
}
function expandPoly(a, p, b, q, n) {
  var factor = {}, poly = { 0: ONE }, i;
  factor[p] = Q.make(a);
  factor[q] = Q.add(factor[q] || ZERO, Q.make(b));
  for (i = 0; i < n; i++) poly = sparseMul(poly, factor);
  return poly;
}
function termDisp(coef, exp) {
  var c = Q.cmp(coef, ZERO), abs = c < 0 ? Q.neg(coef) : coef, body;
  if (exp === 0) body = qTex(abs);
  else if (exp > 0) {
    var xs = exp === 1 ? "x" : "x^{" + exp + "}";
    body = Q.eq(abs, ONE) ? xs : qTex(abs) + xs;
  } else {
    var den = exp === -1 ? "x" : "x^{" + (-exp) + "}";
    body = Q.eq(abs, ONE) ? "\\dfrac{1}{" + den + "}" : "\\dfrac{" + qTex(abs) + "}{" + den + "}";
  }
  if (c < 0) body = "-" + body;
  if (Q.is0(coef)) body = "0";
  return { exp: exp, coef: coef, tex: body, sign: c };
}
function expansionList(poly) {
  return Object.keys(poly).map(Number).sort(function (x, y) { return y - x; })
    .filter(function (k) { return !Q.is0(poly[k]); })
    .map(function (k) { return termDisp(poly[k], k); });
}
function cancelFrac(n, r) {
  var rr = r > n - r ? n - r : r, num = [], den = [], i;
  if (rr === 0) return { frac: "1", val: 1 };
  if (rr === 1) return { frac: String(n), val: n };
  for (i = 0; i < rr; i++) num.push(String(n - i));
  for (i = rr; i >= 1; i--) den.push(String(i));
  return { frac: "\\dfrac{" + num.join("\\times") + "}{" + den.join("\\times") + "}", val: comb(n, rr) };
}
function cancelTex(n, r) {
  var c = cancelFrac(n, r);
  return c.frac === String(c.val) ? String(c.val) : c.frac + "=" + c.val;
}
function findR(p, q, n, k) {
  if (q === p) {
    if (k === p * n) return { r: 0, all: true };
    return { r: null };
  }
  var num = k - p * n, den = q - p;
  if (num % den !== 0) return { r: null };
  var r = num / den;
  if (!Number.isInteger(r) || r < 0 || r > n) return { r: null };
  return { r: r };
}
function piece(c, name) {
  if (c === 0) return "";
  if (!name) return String(c);
  if (c === 1) return name;
  if (c === -1) return "-" + name;
  return String(c) + name;
}
function joinPieces(items) {
  var out = "";
  items.forEach(function (s) {
    if (!s) return;
    if (!out) out = s.charAt(0) === "+" ? s.slice(1) : s;
    else if (s.charAt(0) === "-") out += s;
    else out += "+" + s;
  });
  return out || "0";
}
function powerEq(p, n, q, k) {
  return joinPieces([piece(p * n, ""), piece(-p, "r"), piece(q, "r")]) + "=" + k;
}
function mono(c, e) {
  if (e === 0) return String(c);
  if (e > 0) {
    var xs = e === 1 ? "x" : "x^{" + e + "}";
    if (c === 1) return xs;
    if (c === -1) return "-" + xs;
    return String(c) + xs;
  }
  var den = e === -1 ? "x" : "x^{" + (-e) + "}";
  if (c === 1) return "\\dfrac{1}{" + den + "}";
  if (c === -1) return "-\\dfrac{1}{" + den + "}";
  if (c < 0) return "-\\dfrac{" + (-c) + "}{" + den + "}";
  return "\\dfrac{" + c + "}{" + den + "}";
}
function asPow(base, exp) {
  if (base === "x") return "x^{" + exp + "}";
  var wrap = base.indexOf("\\dfrac") >= 0 ? "\\left(" + base + "\\right)" : "(" + base + ")";
  return wrap + "^{" + exp + "}";
}
function bracketTex(a, p, b, q) {
  var A = mono(a, p), B = mono(b, q), second;
  if (B.charAt(0) === "-") second = B;
  else second = "+" + B;
  var inner = A + second;
  if (inner.indexOf("\\dfrac") >= 0) return "\\left(" + inner + "\\right)";
  return "(" + inner + ")";
}
function intNthRoot(val, m) {
  m = m | 0;
  if (m <= 0) return { roots: [], note: "no real value" };
  if (val < 0 && (m % 2 === 0)) return { roots: [], note: "no real value" };
  var sign = val < 0 ? -1 : 1, r = iroot(Math.abs(val), m);
  if (r == null) return { roots: [], note: "no real value" };
  var n = Number(r) * sign;
  if (val > 0 && m % 2 === 0 && n !== 0) return { roots: [n, -n] };
  return { roots: [n] };
}
function pmTex(tex) { return "\\pm" + tex; }
function solveRoots(mult, power, given) {
  var q = Q.div(Q.make(given), Q.make(mult));
  if (!q) return { none: true };
  var negQ = Q.cmp(q, ZERO) < 0;
  if (negQ && (power % 2 === 0)) return { none: true };
  if (power === 1) return { tex: qTex(q), values: [q], pm: false };
  var abs = negQ ? Q.neg(q) : q;
  var rn = iroot(abs[0], power), rd = iroot(abs[1], power);
  if (rn != null && rd != null) {
    var val = Q.make(negQ ? -rn : rn, rd);
    if (power % 2 === 0) return { tex: pmTex(qTex(Q.make(rn, rd))), values: [Q.make(rn, rd), Q.make(-rn, rd)], pm: true };
    return { tex: qTex(val), values: [val], pm: false };
  }
  if (power === 2) {
    var s = E.sqrtSimp(abs);
    if (!s) return { none: true };
    return { tex: pmTex(s.tex), values: null, pm: true, surd: s.tex };
  }
  var body = "\\sqrt[" + power + "]{" + qTex(abs) + "}";
  if (negQ) return { tex: "-" + body, values: null, pm: false };
  if (power % 2 === 0) return { tex: pmTex(body), values: null, pm: true };
  return { tex: body, values: null, pm: false };
}
function solveFindN(N) {
  N = N | 0;
  var disc = 1 + 8 * N, s = Math.round(Math.sqrt(disc));
  if (s * s !== disc) return { error: "no integer n", method: ["\\text{no integer }n"] };
  var nPos = (1 + s) / 2, nNeg = (1 - s) / 2;
  var method = [
    "\\dfrac{n(n-1)}{2}=" + N,
    "n^{2}-n-" + (2 * N) + "=0",
    "n=" + nPos + "\\text{ (}n=" + nNeg + "\\text{ rejected)}"
  ];
  if (!Number.isInteger(nPos) || nPos <= 0) return { error: "no positive integer n", method: method, rejected: nNeg };
  return { n: nPos, rejected: nNeg, given: N, answer: nPos, method: method };
}
function solveFindConst(spec) {
  var mult = spec.mult, power = spec.power | 0, given = spec.given, name = spec.name || "a";
  if (mult === 0) return { error: "no real value", method: ["\\text{no real value}"] };
  var method = [];
  var left = String(mult) + name + (power === 1 ? "" : "^{" + power + "}") + "=" + given;
  method.push(left);
  var roots = solveRoots(mult, power, given);
  if (roots.none) {
    method.push("\\text{no real value}");
    return { error: "no real value", method: method };
  }
  if (power !== 1) {
    var q = Q.div(Q.make(given), Q.make(mult));
    method.push(name + "^{" + power + "}=" + qTex(q));
  }
  method.push(name + "=" + roots.tex);
  var out = { value: roots.values && roots.values[0] ? Number(qStr(roots.values[0])) : null, values: roots.values, name: name, method: method, answer: null };
  if (spec.then && roots.values && roots.values[0]) {
    var v = roots.values[0];
    var nxt = Q.mul(Q.make(spec.then.mult), Q.pow(v, spec.then.power | 0));
    method.push(String(spec.then.mult) + "\\times" + factorTex(v) + "^{" + spec.then.power + "}=" + qTex(nxt));
    out.next = Number(qStr(nxt));
    out.answer = out.next;
    out.value = Number(qStr(v));
  } else if (roots.values && roots.values[0] && !roots.pm) {
    out.answer = Number(qStr(roots.values[0]));
  } else {
    out.answer = roots.tex;
  }
  return out;
}
function solveEval(n, r) {
  n = n | 0; r = r | 0;
  if (r < 0 || r > n || n < 0 || n > 12) return { error: "n outside 0–12", method: [] };
  var c = comb(n, r), method = [], use = r > n - r ? n - r : r, cf = cancelFrac(n, r);
  if (r !== use) method.push("\\binom{" + n + "}{" + r + "}=\\binom{" + n + "}{" + use + "}");
  method.push("\\binom{" + n + "}{" + use + "}=" + cf.frac);
  if (cf.frac !== String(cf.val)) method.push("=" + cf.val);
  return { n: n, r: r, coef: c, answer: c, method: method, binom: c };
}
function solveCoef(spec) {
  var a = spec.a, p = spec.p, b = spec.b, q = spec.q, n = spec.n;
  var target = spec.target || "k";
  var k = target === "indep" ? 0 : spec.k;
  if (!Number.isInteger(n) || n < 1 || n > 12) return { error: "n must be an integer 1–12", method: [] };
  if (!Number.isInteger(a) || a === 0 || a < -9 || a > 9) return { error: "a must be a nonzero integer −9 to 9", method: [] };
  if (!Number.isInteger(b) || b === 0 || b < -9 || b > 9) return { error: "b must be a nonzero integer −9 to 9", method: [] };
  if (!Number.isInteger(p) || p < -2 || p > 3) return { error: "p out of range", method: [] };
  if (!Number.isInteger(q) || q < -3 || q > 3) return { error: "q out of range", method: [] };
  if (!Number.isInteger(k) || k < -12 || k > 12) return { error: "k must be an integer −12 to 12", method: [] };
  if (p === q) return { error: "Both terms have the same power of x — combine like terms first.", method: [] };
  var poly = expandPoly(a, p, b, q, n);
  var terms = expansionList(poly);
  var method = [];
  var A = (a === 1 && p === 0) ? "" : asPow(mono(a, p), n + "-r");
  var B = (b === 1 && q === 0) ? "" : asPow(mono(b, q), "r");
  if (B.indexOf("dfrac") >= 0) {
    method.push("\\text{General term: }\\binom{" + n + "}{r}" + A);
    method.push("\\times" + B);
  } else method.push("\\text{General term: }\\binom{" + n + "}{r}" + A + B);
  method.push(target === "indep" ? "\\text{Power of }x\\text{ is zero}" : "\\text{Power of }x\\text{ is }" + k);
  var eq = powerEq(p, n, q, k);
  var fr = findR(p, q, n, k);
  if (fr.r == null && !fr.all) {
    method.push(eq);
    method.push("\\text{no such term}");
    return {
      a: a, p: p, b: b, q: q, n: n, k: k, target: target,
      r: null, coef: null, answer: null, noTerm: true,
      method: method, terms: terms, poly: poly, highlightExp: k
    };
  }
  var r = fr.all ? 0 : fr.r;
  if (eq !== "r=" + r) method.push(eq);
  method.push("r=" + r);
  var cQ = Q.make(comb(n, r));
  var aQ = Q.pow(Q.make(a), n - r);
  var bQ = Q.pow(Q.make(b), r);
  var coefQ = Q.mul(cQ, Q.mul(aQ, bQ));
  var xs = k === 0 ? "" : (k === 1 ? "x" : "x^{" + k + "}");
  var term = "\\binom{" + n + "}{" + r + "}";
  if (a !== 1) term += asPow(String(a), String(n - r));
  if (b !== 1) term += asPow(String(b), String(r));
  term += xs;
  method.push(term);
  var bits = [cQ, aQ, bQ].filter(function (q) { return q && !Q.eq(q, ONE); });
  if (!bits.length) bits = [ONE];
  method.push("=" + bits.map(factorTex).join("\\times"));
  method.push("=" + qTex(coefQ));
  return {
    a: a, p: p, b: b, q: q, n: n, k: k, target: target,
    r: r, coef: Number(qStr(coefQ)), answer: Number(qStr(coefQ)), coefQ: coefQ,
    method: method, terms: terms, poly: poly, highlightExp: k
  };
}
function solve(spec) {
  spec = spec || {};
  if (spec.mode === "eval" || spec.eval) return solveEval(spec.n, spec.r);
  if (spec.mode === "findN" || spec.findN) return solveFindN(spec.given != null ? spec.given : spec.V);
  if (spec.mode === "findConst" || spec.find) return solveFindConst(spec.find || spec);
  return solveCoef(spec);
}

var PRESETS = {
  "P1-6.2": [
    {
      id: "we1", label: "Worked example 1", src: "P1-6.2 Worked example 1",
      text: "Find the coefficient of \\(x^3\\) in the expansion of \\((2+x)^7\\).",
      tab: "coef", a: 2, p: 0, b: 1, q: 1, n: 7, target: "k", k: 3
    },
    {
      id: "we2", label: "Worked example 2", src: "P1-6.2 Worked example 2",
      text: "Find the term independent of \\(x\\) in the expansion of \\(\\left(x+\\dfrac{2}{x}\\right)^6\\).",
      tab: "coef", a: 1, p: 1, b: 2, q: -1, n: 6, target: "indep", k: 0
    },
    {
      id: "qc1", label: "Quick check 1", src: "P1-6.2 Quick check 1",
      text: "Evaluate \\(\\dbinom{7}{3}\\).",
      tab: "pascal", mode: "eval", n: 7, r: 3
    },
    {
      id: "qc2", label: "Quick check 2", src: "P1-6.2 Quick check 2",
      text: "Find the coefficient of \\(x^3\\) in the expansion of \\((1-2x)^6\\).",
      tab: "coef", a: 1, p: 0, b: -2, q: 1, n: 6, target: "k", k: 3
    },
    {
      id: "qc3", label: "Quick check 3", src: "P1-6.2 Quick check 3",
      text: "The coefficient of \\(x^2\\) in the expansion of \\((1+x)^n\\), where \\(n\\) is a positive integer, is 28. Find \\(n\\).",
      tab: "coef", mode: "findN", given: 28, n: 8
    },
    {
      id: "pp1", label: "Past paper ON10", src: "Past paper 9709/11/O/N/10 Q2",
      text: "In the expansion of \\((1+ax)^6\\), where \\(a\\) is a constant, the coefficient of \\(x\\) is \\(-30\\). Find the coefficient of \\(x^3\\). [4]",
      tab: "coef", mode: "findConst",
      find: { mult: 6, power: 1, given: -30, name: "a", then: { mult: 20, power: 3 } }
    },
    {
      id: "pp2", label: "Past paper FM19", src: "Past paper 9709/12/F/M/19 Q1",
      text: "The coefficient of \\(x^3\\) in the expansion of \\((1-px)^5\\) is \\(-2160\\). Find the value of the constant \\(p\\). [3]",
      tab: "coef", mode: "findConst",
      find: { mult: -10, power: 3, given: -2160, name: "p" }
    }
  ]
};
var SHOW = {
  "P1-6.2-QC1-gen": {
    tab: "pascal", mode: "eval", n: 7, r: 3,
    src: "P1-6.2 Quick check 1", label: "Quick check 1",
    text: "Evaluate \\(\\dbinom{7}{3}\\)."
  },
  "P1-6.2-QC2-gen": {
    tab: "coef", a: 1, p: 0, b: -2, q: 1, n: 6, target: "k", k: 3,
    src: "P1-6.2 Quick check 2", label: "Quick check 2",
    text: "Find the coefficient of \\(x^3\\) in the expansion of \\((1-2x)^6\\)."
  },
  "P1-6.2-QC3-gen": {
    tab: "coef", mode: "findN", given: 28, n: 8,
    src: "P1-6.2 Quick check 3", label: "Quick check 3",
    text: "The coefficient of \\(x^2\\) in the expansion of \\((1+x)^n\\), where \\(n\\) is a positive integer, is 28. Find \\(n\\)."
  },
  "P1-6.2-PP-9709-11-ON10-Q2": {
    tab: "coef", mode: "findConst",
    find: { mult: 6, power: 1, given: -30, name: "a", then: { mult: 20, power: 3 } },
    src: "Past paper 9709/11/O/N/10 Q2", label: "Past paper ON10",
    text: "In the expansion of \\((1+ax)^6\\), where \\(a\\) is a constant, the coefficient of \\(x\\) is \\(-30\\). Find the coefficient of \\(x^3\\). [4]"
  },
  "P1-6.2-PP-9709-12-FM19-Q1": {
    tab: "coef", mode: "findConst",
    find: { mult: -10, power: 3, given: -2160, name: "p" },
    src: "Past paper 9709/12/F/M/19 Q1", label: "Past paper FM19",
    text: "The coefficient of \\(x^3\\) in the expansion of \\((1-px)^5\\) is \\(-2160\\). Find the value of the constant \\(p\\). [3]"
  }
};
var QUESTIONS = {
  "P1-6.2": ["P1-6.2-QC1-gen", "P1-6.2-QC2-gen", "P1-6.2-QC3-gen", "P1-6.2-PP-9709-11-ON10-Q2", "P1-6.2-PP-9709-12-FM19-Q1"]
};

var api = {
  solve: solve, comb: comb, expandPoly: expandPoly, expansionList: expansionList,
  findR: findR, cancelTex: cancelTex, intNthRoot: intNthRoot, powerEq: powerEq,
  bracketTex: bracketTex, mono: mono, asPow: asPow, presets: PRESETS, show: SHOW,
  questions: QUESTIONS, Q: Q, solveRoots: solveRoots
};
root.msBinCoef = api;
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
function jax(node) {
  var p = root.msTypeset ? root.msTypeset([node]) : (root.MathJax && root.MathJax.typesetPromise ? root.MathJax.typesetPromise([node]) : null);
  function go() { fitMath(node.closest ? (node.closest("[data-widget]") || node) : node); }
  if (p && p.then) p.then(go, go);
  else go();
}
function fitMath(node) {
  if (!node || !node.querySelectorAll) return;
  var steps = ["9", "8", "7", "6", "5", "4"];
  node.querySelectorAll(".ms-bc-line > mjx-container, .ms-bc-quote > mjx-container, .ms-bc-note > mjx-container, .ms-bc-term > mjx-container").forEach(function (mjx) {
    var room = mjx.parentElement;
    if (!room) return;
    mjx.removeAttribute("data-fit");
    var i;
    for (i = 0; i < steps.length; i++) {
      if (mjx.getBoundingClientRect().right <= room.getBoundingClientRect().right + 1) return;
      mjx.setAttribute("data-fit", steps[i]);
    }
  });
}
function sectionId(node) {
  var n = node.closest("[data-section]") || node.closest("[data-sec]");
  return n ? (n.getAttribute("data-section") || n.getAttribute("data-sec") || "") : "";
}
function stepper(aria, onSet) {
  var wrap = el("label", "ms-bc-field");
  wrap.appendChild(el("span", "ms-bc-flab", aria));
  var row = el("div", "ms-bc-step");
  var minus = btn("\u2212", function () { onSet("dec", inp); }, aria + " decrease");
  var inp = root.document.createElement("input");
  inp.type = "text";
  inp.inputMode = "numeric";
  inp.autocomplete = "off";
  inp.setAttribute("aria-label", aria);
  inp.addEventListener("input", function () { onSet("type", inp); });
  var plus = btn("+", function () { onSet("inc", inp); }, aria + " increase");
  row.appendChild(minus);
  row.appendChild(inp);
  row.appendChild(plus);
  wrap.appendChild(row);
  wrap._inp = inp;
  return wrap;
}
function setIfFree(inp, v) {
  if (root.document.activeElement !== inp) inp.value = v == null ? "" : String(v);
}
function strictInt(s) {
  var t = String(s == null ? "" : s).trim();
  if (!/^-?\d+$/.test(t)) return null;
  return parseInt(t, 10);
}

function mount(host) {
  var sec = sectionId(host) || "P1-6.2";
  var list = PRESETS[sec] || PRESETS["P1-6.2"];
  var coef = { a: 2, p: 0, b: 1, q: 1, n: 7, k: 3, target: "k", mode: "coef", find: null, given: 28, src: "", quote: "", example: null, edited: false };
  var pas = { n: 7, r: 3, src: "", quote: "", example: null, edited: false };
  var state = { tab: "coef" };
  host.classList.add("ms-ch6");
  host.tabIndex = 0;
  var head = el("p", "ms-ch6-h", "Binomial coefficient");
  var tabs = el("div", "ms-ch6-seg");
  tabs.setAttribute("role", "group");
  tabs.setAttribute("aria-label", "Tab");
  var tabCoef = btn("Coefficient", function () { state.tab = "coef"; render(); }, "Coefficient");
  var tabPas = btn("Pascal row", function () { state.tab = "pascal"; render(); }, "Pascal row");
  function cur() { return state.tab === "pascal" ? pas : coef; }
  tabs.appendChild(tabCoef);
  tabs.appendChild(tabPas);
  var pres = el("div", "ms-bc-pres");
  pres.setAttribute("role", "group");
  pres.setAttribute("aria-label", "Examples");
  var preBtns = list.map(function (p) {
    var b = btn("", function () { apply(p, false); }, p.label);
    b.className = "ms-bc-pre";
    b.appendChild(el("span", "ms-bc-pname", p.label));
    b.appendChild(el("span", "ms-bc-psrc", "Source: " + p.src));
    pres.appendChild(b);
    return b;
  });
  var editedLab = el("span", "ms-bc-edited", "edited");
  var reset = btn("Reset to example", function () { if (cur().example) apply(cur().example, false); }, "Reset to example");
  reset.className = "ms-bc-reset";
  var src = el("p", "ms-bc-src", "");
  var quote = el("p", "ms-bc-quote", "");
  var err = el("p", "ms-ch6-err", "");
  var paneCoef = el("div", "ms-bc-coef");
  function bumpCoef(key, lo, hi, how, inp) {
    coef.mode = "coef";
    coef.find = null;
    if (how === "type") {
      coef[key + "Raw"] = inp.value;
      coef.edited = true;
      render();
      return;
    }
    var cur = strictInt(inp.value);
    if (cur == null) cur = coef[key];
    var v = how === "dec" ? cur - 1 : cur + 1;
    if (v < lo) v = lo;
    if (v > hi) v = hi;
    if ((key === "a" || key === "b") && v === 0) v = how === "dec" ? -1 : 1;
    coef[key] = v;
    coef[key + "Raw"] = String(v);
    coef.edited = true;
    render();
  }
  var aStep = stepper("First coefficient a", function (how, inp) { bumpCoef("a", -9, 9, how, inp); });
  var pStep = stepper("First power p", function (how, inp) { bumpCoef("p", -2, 3, how, inp); });
  var bStep = stepper("Second coefficient b", function (how, inp) { bumpCoef("b", -9, 9, how, inp); });
  var qStep = stepper("Second power q", function (how, inp) { bumpCoef("q", -3, 3, how, inp); });
  var nStep = stepper("Power n", function (how, inp) { bumpCoef("n", 1, 12, how, inp); });
  var kStep = stepper("Power of x, k", function (how, inp) { bumpCoef("k", -12, 12, how, inp); });
  var tgt = el("div", "ms-bc-chips");
  tgt.setAttribute("role", "group");
  tgt.setAttribute("aria-label", "Target");
  function kChipText(k) {
    k = k | 0;
    if (k === 1) return "coefficient of x";
    if (k === 0) return "coefficient of x\u2070";
    var s = String(Math.abs(k)), sup = "", i, d = "\u2070\u00B9\u00B2\u00B3\u2074\u2075\u2076\u2077\u2078\u2079";
    for (i = 0; i < s.length; i++) sup += d[s.charAt(i) | 0];
    return "coefficient of x" + (k < 0 ? "\u207B" : "") + sup;
  }
  var chipK = btn(kChipText(3), function () { coef.target = "k"; coef.mode = "coef"; coef.find = null; coef.edited = true; render(); }, "coefficient of x^k");
  var chipI = btn("term independent of x", function () { coef.target = "indep"; coef.k = 0; coef.kRaw = "0"; coef.mode = "coef"; coef.find = null; coef.edited = true; render(); }, "term independent of x");
  chipK.className = "ms-bc-chip";
  chipI.className = "ms-bc-chip";
  tgt.appendChild(chipK);
  tgt.appendChild(chipI);
  var fields = el("div", "ms-bc-fields");
  [aStep, pStep, bStep, qStep, nStep, kStep].forEach(function (f) { fields.appendChild(f); });
  paneCoef.appendChild(fields);
  paneCoef.appendChild(tgt);
  var panePas = el("div", "ms-bc-pas");
  panePas.hidden = true;
  var pasN = stepper("Row n", function (how, inp) {
    if (how === "type") {
      pas.nRaw = inp.value;
      pas.edited = true;
      render();
      return;
    }
    var now = strictInt(inp.value);
    if (now == null) now = pas.n;
    var v = how === "dec" ? now - 1 : now + 1;
    if (v < 0) v = 0;
    if (v > 12) v = 12;
    pas.n = v;
    pas.nRaw = String(v);
    if (pas.r > v) pas.r = v;
    pas.edited = true;
    render();
  });
  panePas.appendChild(pasN);
  var stage = el("div", "ms-bc-stage");
  var strip = el("div", "ms-bc-strip");
  var triangle = el("div", "ms-bc-tri");
  var note = el("p", "ms-bc-note", "");
  stage.appendChild(strip);
  stage.appendChild(triangle);
  stage.appendChild(note);
  var formula = el("div", "ms-ch6-formula ms-bc-method");
  var qs = el("details", "ms-bc-qs");
  var ctl = el("div", "ms-bc-ctl");
  ctl.appendChild(tabs);
  ctl.appendChild(pres);
  ctl.appendChild(editedLab);
  ctl.appendChild(reset);
  ctl.appendChild(src);
  ctl.appendChild(quote);
  ctl.appendChild(err);
  ctl.appendChild(paneCoef);
  ctl.appendChild(panePas);
  host.appendChild(head);
  host.appendChild(ctl);
  host.appendChild(stage);
  host.appendChild(formula);
  host.appendChild(qs);

  function coefSpec() {
    var n = coef.nRaw != null ? strictInt(coef.nRaw) : coef.n;
    var k = coef.kRaw != null ? strictInt(coef.kRaw) : coef.k;
    var a = coef.aRaw != null ? strictInt(coef.aRaw) : coef.a;
    var p = coef.pRaw != null ? strictInt(coef.pRaw) : coef.p;
    var b = coef.bRaw != null ? strictInt(coef.bRaw) : coef.b;
    var q = coef.qRaw != null ? strictInt(coef.qRaw) : coef.q;
    if (coef.mode === "findN") return { mode: "findN", given: coef.given };
    if (coef.mode === "findConst" && coef.find) return { mode: "findConst", find: coef.find };
    if (n == null || n < 1 || n > 12) return { error: "n must be an integer 1–12" };
    if (a == null || a === 0 || a < -9 || a > 9) return { error: "a must be a nonzero integer −9 to 9" };
    if (b == null || b === 0 || b < -9 || b > 9) return { error: "b must be a nonzero integer −9 to 9" };
    if (p == null || p < -2 || p > 3) return { error: "p must be an integer −2 to 3" };
    if (q == null || q < -3 || q > 3) return { error: "q must be an integer −3 to 3" };
    if (coef.target !== "indep" && (k == null || k < -12 || k > 12)) return { error: "k must be an integer −12 to 12" };
    if (p === q) return { error: "Both terms have the same power of x — combine like terms first." };
    return { a: a, p: p, b: b, q: q, n: n, target: coef.target, k: coef.target === "indep" ? 0 : k };
  }
  function pasSpec() {
    var n = pas.nRaw != null ? strictInt(pas.nRaw) : pas.n;
    var r = pas.r;
    if (n == null || n < 0 || n > 12) return { error: "n must be an integer 0–12" };
    if (r < 0 || r > n) r = n;
    return { mode: "eval", n: n, r: r };
  }
  function apply(spec, fromShow) {
    state.tab = spec.tab || "coef";
    var slot = (spec.tab === "pascal" || spec.mode === "eval") ? pas : coef;
    slot.src = spec.src || "";
    slot.quote = spec.text || "";
    slot.example = spec;
    slot.edited = false;
    if (slot === pas) {
      pas.n = spec.n; pas.r = spec.r; pas.nRaw = String(spec.n);
    } else {
      coef.mode = spec.mode || "coef";
      coef.find = spec.find || null;
      coef.given = spec.given != null ? spec.given : 28;
      if (spec.a != null) coef.a = spec.a;
      if (spec.p != null) coef.p = spec.p;
      if (spec.b != null) coef.b = spec.b;
      if (spec.q != null) coef.q = spec.q;
      if (spec.n != null) coef.n = spec.n;
      if (spec.k != null) coef.k = spec.k;
      if (spec.target) coef.target = spec.target;
      ["a", "p", "b", "q", "n", "k"].forEach(function (key) { coef[key + "Raw"] = String(coef[key]); });
    }
    render();
  }
  function pascalCompact() {
    var present = host.classList.contains("ms-present-live") || host.classList.contains("ms-present-fallback") || host.getAttribute("data-present") === "1";
    var gap = 2, comfortable = present ? 52 : 36;
    var inner = Math.max(40, (stage.getBoundingClientRect().width || 0) - 4);
    return inner < 13 * comfortable + 12 * gap;
  }
  function paintCell(rn, rk, on, pick) {
    var cell = btn(String(comb(rn, rk)), function () {
      pas.n = rn; pas.r = rk; pas.nRaw = String(rn);
      state.tab = "pascal";
      pas.edited = true;
      render();
    }, "binomial " + rn + " C " + rk);
    cell.className = "ms-bc-cell" + (on ? " on" : "") + (pick ? " pick" : "");
    return cell;
  }
  function paintTriangle() {
    triangle.textContent = "";
    var nHi = pas.nRaw != null && strictInt(pas.nRaw) != null ? strictInt(pas.nRaw) : pas.n;
    if (nHi == null || nHi < 0) nHi = 0;
    if (nHi > 12) nHi = 12;
    var rHi = pas.r;
    var compact = pascalCompact();
    host.setAttribute("data-pascal", compact ? "list" : "tri");
    triangle.className = compact ? "ms-bc-tri ms-bc-list" : "ms-bc-tri";
    var rr, kk, row;
    if (compact) {
      var lab = el("p", "ms-bc-rowlab");
      lab.textContent = "\\(\\text{Row }" + nHi + ":\\ \\binom{" + nHi + "}{0}\\dots\\binom{" + nHi + "}{" + nHi + "}\\)";
      triangle.appendChild(lab);
      jax(lab);
      row = el("div", "ms-bc-trow wrap hi");
      for (kk = 0; kk <= nHi; kk++) row.appendChild(paintCell(nHi, kk, true, kk === rHi));
      triangle.appendChild(row);
      return;
    }
    for (rr = 0; rr <= 12; rr++) {
      row = el("div", "ms-bc-trow");
      if (rr === nHi) row.classList.add("hi");
      for (kk = 0; kk <= rr; kk++) row.appendChild(paintCell(rr, kk, rr === nHi, rr === nHi && kk === rHi));
      triangle.appendChild(row);
    }
  }
  function paintStrip(m) {
    strip.textContent = "";
    if (!m || !m.terms) return;
    m.terms.forEach(function (t, i) {
      var tex = t.tex;
      if (i && t.sign >= 0) tex = "+" + tex;
      var bit = el("span", "ms-bc-term");
      bit.textContent = "\\(" + tex + "\\)";
      if (m.highlightExp === t.exp) bit.classList.add("on");
      strip.appendChild(bit);
    });
    jax(strip);
  }
  function render() {
    var raw, m;
    if (state.tab === "pascal") {
      raw = pasSpec();
      m = raw.error ? { error: raw.error, method: [] } : solve(raw);
    } else {
      raw = coefSpec();
      m = raw.error ? { error: raw.error, method: [] } : solve(raw);
    }
    host.setAttribute("data-ready", "1");
    host.setAttribute("data-tab", state.tab);
    host.setAttribute("data-source", cur().src || "");
    host.setAttribute("data-edited", cur().edited ? "1" : "0");
    host.setAttribute("data-mode", state.tab === "pascal" ? "eval" : (coef.mode || "coef"));
    host.setAttribute("data-n", String(state.tab === "pascal" ? (raw.n != null ? raw.n : "") : (raw.n != null ? raw.n : coef.n)));
    host.setAttribute("data-r", String(state.tab === "pascal" ? (raw.r != null ? raw.r : pas.r) : (m.r != null ? m.r : "")));
    host.setAttribute("data-k", String(coef.target === "indep" ? 0 : (raw.k != null ? raw.k : coef.k)));
    host.setAttribute("data-a", String(raw.a != null ? raw.a : coef.a));
    host.setAttribute("data-b", String(raw.b != null ? raw.b : coef.b));
    host.setAttribute("data-p", String(raw.p != null ? raw.p : coef.p));
    host.setAttribute("data-q", String(raw.q != null ? raw.q : coef.q));
    host.setAttribute("data-answer", m.error ? "" : (m.answer != null ? String(m.answer) : (m.noTerm ? "none" : "")));
    host.setAttribute("data-coef", m.coef != null ? String(m.coef) : "");
    host.setAttribute("data-err", m.error || "");
    tabCoef.setAttribute("aria-pressed", state.tab === "coef" ? "true" : "false");
    tabPas.setAttribute("aria-pressed", state.tab === "pascal" ? "true" : "false");
    chipK.setAttribute("aria-pressed", coef.target === "k" ? "true" : "false");
    chipI.setAttribute("aria-pressed", coef.target === "indep" ? "true" : "false");
    preBtns.forEach(function (b, i) {
      var on = cur().example === list[i] && !cur().edited && state.tab === (list[i].tab || "coef");
      b.setAttribute("aria-pressed", on ? "true" : "false");
    });
    editedLab.hidden = !cur().edited;
    reset.hidden = !cur().edited || !cur().example;
    src.textContent = cur().src ? "Source: " + cur().src : "";
    quote.textContent = cur().quote || "";
    if (cur().quote) jax(quote);
    var kk = coef.target === "indep" ? 0 : (strictInt(coef.kRaw) != null ? strictInt(coef.kRaw) : coef.k);
    var kLab = kChipText(kk);
    chipK.textContent = kLab;
    chipK.setAttribute("aria-label", kLab);
    err.textContent = m.error || "";
    err.hidden = !m.error;
    var special = state.tab === "coef" && (coef.mode === "findN" || coef.mode === "findConst");
    paneCoef.hidden = state.tab !== "coef" || special;
    panePas.hidden = state.tab !== "pascal";
    fields.hidden = special;
    tgt.hidden = special;
    kStep.hidden = coef.target === "indep" || special;
    setIfFree(aStep._inp, coef.aRaw != null ? coef.aRaw : coef.a);
    setIfFree(pStep._inp, coef.pRaw != null ? coef.pRaw : coef.p);
    setIfFree(bStep._inp, coef.bRaw != null ? coef.bRaw : coef.b);
    setIfFree(qStep._inp, coef.qRaw != null ? coef.qRaw : coef.q);
    setIfFree(nStep._inp, coef.nRaw != null ? coef.nRaw : coef.n);
    setIfFree(kStep._inp, coef.kRaw != null ? coef.kRaw : coef.k);
    setIfFree(pasN._inp, pas.nRaw != null ? pas.nRaw : pas.n);
    var showTri = state.tab === "pascal" && !m.error;
    var showStrip = state.tab === "coef" && !special && !m.error && m.terms;
    strip.hidden = !showStrip;
    triangle.hidden = !showTri;
    note.hidden = false;
    stage.hidden = !showTri && !showStrip;
    if (showTri) paintTriangle();
    else if (showStrip) paintStrip(m);
    if (state.tab === "pascal") {
      var nn = raw.n != null ? raw.n : pas.n;
      note.textContent = host.getAttribute("data-pascal") === "list"
        ? "Click an entry for the factorial form."
        : "Row " + nn + " highlighted. Click an entry for the factorial form.";
    }
    else if (m.error) note.textContent = "";
    else if (m.noTerm) note.textContent = "No term with the required power of x.";
    else if (special) note.textContent = "";
    else {
      note.textContent = "\\(\\text{Expansion of }" + bracketTex(raw.a, raw.p, raw.b, raw.q) + "^{" + raw.n + "}\\). Target term highlighted.";
      jax(note);
    }
    formula.textContent = "";
    var meth = (m && m.method) || [];
    meth.forEach(function (tx) {
      var d = el("div", "ms-bc-line");
      d.textContent = "\\(" + tx + "\\)";
      formula.appendChild(d);
    });
    formula.setAttribute("data-method", meth.join("|"));
    if (meth.length) jax(formula);
    if (root.requestAnimationFrame) root.requestAnimationFrame(function () { root.requestAnimationFrame(refit); });
    else refit();
  }
  function refit() { fitMath(host); if (state.tab === "pascal") paintTriangle(); }

  apply(list[0], false);
  if (root.msWidget && root.msWidget.armPresent) {
    root.msWidget.armPresent(host, { onChange: function () {
      host.classList.toggle("ms-present", host.getAttribute("data-present") === "1");
      if (root.requestAnimationFrame) root.requestAnimationFrame(function () { root.requestAnimationFrame(refit); });
      else refit();
    } });
  }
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
  if (W.kinds.__bincoef) { if (W.scan) W.scan(root.document); return; }
  W.kinds.__bincoef = true;
  W.kinds["binomial-coefficient"] = function (node) {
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
})(typeof globalThis !== "undefined" ? globalThis : this);
