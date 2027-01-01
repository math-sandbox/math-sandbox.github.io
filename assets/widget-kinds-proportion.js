(function (root) {
"use strict";
var ML = root.msMathLayout;
if (!ML && typeof require === "function") ML = require("./ms-mathlayout.js");

function parsePos(s) {
  var t = String(s == null ? "" : s).trim();
  if (!t) return { empty: true };
  if (!/^[+]?(?:\d+\.?\d*|\.\d+)$/.test(t)) return { bad: true };
  var n = Number(t);
  if (!isFinite(n)) return { bad: true };
  if (n <= 0) return { nonpos: true, n: n, raw: t };
  return { n: n, raw: t, float: /\./.test(t) };
}
function parseAny(s) {
  var t = String(s == null ? "" : s).trim();
  if (!t) return { empty: true };
  if (!/^[+-]?(?:\d+\.?\d*|\.\d+)$/.test(t)) return { bad: true };
  var n = Number(t);
  if (!isFinite(n)) return { bad: true };
  return { n: n, raw: t, float: /\./.test(t) };
}
function gcd(a, b) {
  a = Math.abs(a); b = Math.abs(b);
  while (b) { var t = a % b; a = b; b = t; }
  return a || 1;
}
function nearInt(n) { return Math.abs(n - Math.round(n)) < 1e-12; }
function formatSf(n, sf) {
  if (!isFinite(n)) return "";
  if (n === 0) return "0";
  var neg = n < 0, ax = Math.abs(n);
  if (nearInt(ax) && ax < 1e12) return (neg ? "-" : "") + String(Math.round(ax));
  var s = ax.toPrecision(sf == null ? 3 : sf);
  if (/e/i.test(s)) s = ax.toPrecision(Math.max(sf == null ? 3 : sf, 6));
  return (neg ? "-" : "") + s;
}
function formatDp(n, dp) {
  if (!isFinite(n)) return "";
  var neg = n < 0, ax = Math.abs(n);
  return (neg ? "-" : "") + ax.toFixed(dp);
}
function fmtDec(n) {
  return formatSf(n, 4);
}
function signedAdd(left, rightNum, rightTex) {
  var t = rightTex != null ? String(rightTex) : formatSf(rightNum, 4);
  if (!(rightNum < 0)) return left + "+" + t.replace(/^\+/, "");
  return left + "+" + t.replace(/^-/, "");
}
function signedSub(left, rightNum, rightTex) {
  var t = rightTex != null ? String(rightTex) : formatSf(rightNum, 4);
  if (rightNum < 0) return left + "+" + t.replace(/^-/, "");
  return left + "-" + t.replace(/^\+/, "");
}
function ratTex(n, allowFrac) {
  if (!isFinite(n)) return "";
  if (nearInt(n)) return String(Math.round(n));
  if (allowFrac) {
    var neg = n < 0; n = Math.abs(n);
    var bestD = 1, bestN = Math.round(n), bestErr = Math.abs(n - bestN);
    var d, num, err;
    for (d = 1; d <= 10000; d++) {
      num = Math.round(n * d);
      err = Math.abs(n * d - num);
      if (err < 1e-9) { bestD = d; bestN = num; bestErr = 0; break; }
      if (err < bestErr) { bestErr = err; bestD = d; bestN = num; }
    }
    if (bestErr < 1e-9 && bestD > 1) {
      var g = gcd(bestN, bestD);
      bestN /= g; bestD /= g;
      return (neg ? "-" : "") + "\\dfrac{" + bestN + "}{" + bestD + "}";
    }
  }
  return formatSf(n, 4);
}
function numTex(n, raw) {
  if (raw != null && String(raw).trim() !== "" && /\./.test(String(raw))) return String(raw).trim();
  return formatSf(n, 4);
}
function rounded(n, tex) {
  if (tex == null || /dfrac|frac/.test(tex)) return false;
  var v = Number(tex);
  if (!isFinite(v)) return false;
  return Math.abs(n - v) > 1e-9 * Math.max(1, Math.abs(n));
}
function eqJoin(left, right, n, forceApprox) {
  return left + (forceApprox || rounded(n, right) ? "\\approx " : "=") + right;
}
function allInt(vals) {
  return vals.every(function (v) { return v && !v.float && nearInt(v.n); });
}
function timesTex(a, b) { return a + "\\times " + b; }
function powTex(v, power) {
  if (power === "1") return v;
  if (power === "2") return v + "^2";
  if (power === "3") return v + "^3";
  return "\\sqrt{" + v + "}";
}
function fOf(x, power) {
  if (power === "1") return x;
  if (power === "2") return x * x;
  if (power === "3") return x * x * x;
  return Math.sqrt(x);
}
function powerOk(x, power, inverse) {
  if (!(x > 0)) return false;
  if ((inverse || power === "sqrt") && x <= 0) return false;
  return true;
}
function eqName(yv, xv, inverse, power) {
  var body = powTex(xv, power);
  if (inverse) return yv + "=\\dfrac{k}{" + (power === "1" ? xv : body) + "}";
  return yv + "=k" + (power === "1" ? xv : body);
}
function formWithK(yv, xv, kTex, inverse, power, k) {
  var body = powTex(xv, power);
  var op = (k != null && rounded(k, kTex)) ? "\\approx " : "=";
  if (inverse) return yv + op + "\\dfrac{" + kTex + "}{" + (power === "1" ? xv : body) + "}";
  if (power === "1") return yv + op + kTex + xv;
  return yv + op + kTex + "\\times " + body;
}

function solveDirect(spec) {
  var a1 = parsePos(spec.a1), b1 = parsePos(spec.b1), a2 = parsePos(spec.a2);
  if (a1.empty || b1.empty || a2.empty) return { error: "Enter positive values for both quantities." };
  if (a1.bad || b1.bad || a2.bad) return { error: "Use positive numbers only." };
  if (a1.nonpos || b1.nonpos || a2.nonpos) return { error: "Quantities must be greater than zero." };
  var unit = b1.n / a1.n, ans = unit * a2.n;
  var ints = allInt([a1, b1, a2]);
  var a1t = numTex(a1.n, a1.raw), b1t = numTex(b1.n, b1.raw), a2t = numTex(a2.n, a2.raw);
  var ut = ratTex(unit, ints), at = ratTex(ans, ints);
  var useUnit = nearInt(unit) || /dfrac/.test(ut);
  var method = [
    eqJoin("\\dfrac{" + b1t + "}{" + a1t + "}", ut, unit),
    useUnit ? eqJoin(timesTex(ut, a2t), at, ans, rounded(unit, ut)) : eqJoin("\\dfrac{" + b1t + "\\times" + a2t + "}{" + a1t + "}", at, ans)
  ];
  return {
    family: "direct", a1: a1.n, b1: b1.n, a2: a2.n, unit: unit, answer: ans,
    answerStr: at, unitStr: ut, method: method,
    table: { kind: "direct", rows: [
      { q1: a1t, q2: b1t, one: ut },
      { q1: a2t, q2: at, one: ut }
    ] }
  };
}

function solveInverse(spec) {
  var a1 = parsePos(spec.a1), b1 = parsePos(spec.b1), a2 = parsePos(spec.a2);
  if (a1.empty || b1.empty || a2.empty) return { error: "Enter positive values for both quantities." };
  if (a1.bad || b1.bad || a2.bad) return { error: "Use positive numbers only." };
  if (a1.nonpos || b1.nonpos || a2.nonpos) return { error: "Quantities must be greater than zero." };
  var prod = a1.n * b1.n, ans = prod / a2.n;
  var ints = allInt([a1, b1, a2]);
  var a1t = numTex(a1.n, a1.raw), b1t = numTex(b1.n, b1.raw), a2t = numTex(a2.n, a2.raw);
  var pt = ratTex(prod, ints), at = ratTex(ans, ints);
  var useProd = nearInt(prod) || /dfrac/.test(pt);
  var method = [
    eqJoin(timesTex(a1t, b1t), pt, prod),
    useProd ? eqJoin(pt + "\\div" + a2t, at, ans, rounded(prod, pt)) : eqJoin("\\dfrac{" + a1t + "\\times" + b1t + "}{" + a2t + "}", at, ans)
  ];
  return {
    family: "inverse", a1: a1.n, b1: b1.n, a2: a2.n, product: prod, answer: ans,
    answerStr: at, productStr: pt, method: method,
    table: { kind: "inverse", rows: [
      { q1: a1t, q2: b1t, one: pt },
      { q1: a2t, q2: at, one: pt }
    ] }
  };
}

function solveFormula(spec) {
  var inverse = !!spec.inverse;
  var power = spec.power || "1";
  var yv = spec.yVar || "y", xv = spec.xVar || "x";
  var x1 = parsePos(spec.x1), y1 = parsePos(spec.y1);
  var findFormula = !!spec.findFormula;
  var x2 = findFormula ? null : parsePos(spec.x2);
  if (x1.empty || y1.empty || (!findFormula && x2 && x2.empty)) return { error: "Enter positive values for x and y." };
  if (x1.bad || y1.bad || (!findFormula && x2 && x2.bad)) return { error: "Use positive numbers only." };
  if (x1.nonpos || y1.nonpos || (!findFormula && x2 && x2.nonpos)) return { error: "Quantities must be greater than zero." };
  if (!powerOk(x1.n, power, inverse)) return { error: "x must be greater than zero for this form." };
  if (!findFormula && x2 && !powerOk(x2.n, power, inverse)) return { error: "x must be greater than zero for this form." };
  var f1 = fOf(x1.n, power);
  if (!isFinite(f1) || f1 === 0) return { error: "x must be greater than zero for this form." };
  var k = inverse ? y1.n * f1 : y1.n / f1;
  var ints = allInt([x1, y1].concat(findFormula ? [] : [x2]));
  var kTex = ratTex(k, ints);
  var x1t = numTex(x1.n, x1.raw), y1t = numTex(y1.n, y1.raw);
  var f1t = ratTex(f1, ints);
  var method = [eqName(yv, xv, inverse, power)];
  if (inverse) {
    method.push(y1t + "=\\dfrac{k}{" + powTex(x1t, power) + "}");
    if (power === "1") method.push(eqJoin("k=" + timesTex(x1t, y1t), kTex, k));
    else if (power === "sqrt") method.push(eqJoin("k=" + timesTex(y1t, f1t), kTex, k));
    else method.push(eqJoin("k=" + timesTex(y1t, powTex(x1t, power)), kTex, k));
  } else if (power === "1") {
    method.push(y1t + "=k\\times " + x1t);
    method.push(eqJoin("k", kTex, k));
  } else {
    method.push(y1t + (rounded(f1, f1t) ? "\\approx " : "=") + f1t + "k");
    method.push(eqJoin("k", kTex, k));
  }
  var formula = formWithK(yv, xv, kTex, inverse, power, k);
  method.push(formula);
  var ans = null, ansStr = null, x2n = null, y2n = null;
  if (findFormula) {
    ansStr = formula;
  } else {
    x2n = x2.n;
    var f2 = fOf(x2n, power);
    y2n = inverse ? k / f2 : k * f2;
    ans = y2n;
    ansStr = ratTex(y2n, ints);
    var x2t = numTex(x2.n, x2.raw);
    var kRound = rounded(k, kTex);
    var subOp = kRound ? "\\approx " : "=";
    if (inverse) method.push(eqJoin(yv + subOp + "\\dfrac{" + kTex + "}{" + powTex(x2t, power) + "}", ansStr, y2n, kRound));
    else if (power === "1") method.push(eqJoin(yv + subOp + timesTex(kTex, x2t), ansStr, y2n, kRound));
    else method.push(eqJoin(yv + subOp + timesTex(kTex, powTex(x2t, power)), ansStr, y2n, kRound));
  }
  return {
    family: "formula", inverse: inverse, power: power, x1: x1.n, y1: y1.n, x2: x2n, y2: y2n,
    k: k, kStr: kTex, answer: ans, answerStr: ansStr, findFormula: findFormula,
    yVar: yv, xVar: xv, formula: formula, method: method,
    graph: { inverse: inverse, power: power, k: k, x1: x1.n, y1: y1.n, x2: x2n, y2: y2n, shift: spec.shift || 0 }
  };
}

function solve(spec) {
  spec = spec || {};
  var computed;
  if (spec.family === "inverse") computed = solveInverse(spec);
  else if (spec.family === "formula") computed = solveFormula(spec);
  else computed = solveDirect(spec);
  if (spec.method && spec.method.length && !spec.forceGen) {
    if (computed.error && !spec.locked) return computed;
    return Object.assign({}, computed.error ? {} : computed, {
      locked: !!spec.locked,
      method: spec.method.slice(),
      answerStr: spec.answerStr || (computed.answerStr || ""),
      table: spec.table || computed.table || null,
      graph: spec.graph || computed.graph || null,
      items: spec.items || null,
      error: spec.locked ? null : computed.error
    });
  }
  return computed;
}

var M215 = {
  we1: [
    "\\text{Fuel per km }=\\dfrac{18}{240}=0.075\\text{ litres}",
    "0.075\\times400=30\\text{ litres}",
    "\\text{Answer: 30 litres}"
  ],
  we2: [
    "\\text{Total cost }=30\\times24=720\\text{ dollars}",
    "720\\div40=18\\text{ dollars each}",
    "\\text{Answer: 18 dollars}"
  ],
  on12: [
    "\\dfrac{300\\times12}{20}",
    "=180\\text{ g}"
  ],
  on22: [
    "\\text{Ribbon costs }2.4\\times0.85=2.04\\text{ dollars.}",
    "\\text{Fabric costs }33.48-2.04=31.44\\text{ dollars}",
    "\\text{for }4.8\\text{ m, so}",
    "\\text{1 m costs }31.44\\div4.8.",
    "=6.55\\text{ dollars}"
  ],
  qc1: [
    "\\text{One cake needs }300\\div20=15\\text{ g.}",
    "15\\times12",
    "\\text{Answer: 180 g}"
  ],
  qc2: [
    "\\text{Total work }=6\\times10=60\\text{ builder-days}",
    "60\\div4",
    "\\text{Answer: 15 days}"
  ],
  qc3: [
    "\\text{Ribbon costs }2\\times85=170\\text{ cents.}",
    "\\text{Fabric: }(3420-170)\\div5=650\\text{ cents}",
    "\\text{Answer: 6.50 dollars}"
  ]
};
var M216 = {
  we1: [
    "y=kx^3\\text{, so }24=8k\\text{ and }k=3.",
    "y=3\\times3^3=81",
    "\\text{Answer: }81"
  ],
  we2: [
    "t=\\dfrac{k}{\\sqrt{d}}\\text{, so }8=\\dfrac{k}{3}\\text{ and }k=24.",
    "t=\\dfrac{24}{\\sqrt{36}}=4",
    "\\text{Answer: }4"
  ],
  mj20: [
    "m=\\dfrac{k}{(p-1)^2}",
    "5=\\dfrac{k}{3^2}\\text{, so }k=45\\text{, and }m=\\dfrac{45}{5^2}",
    "m=1.8"
  ],
  on23: [
    "x=\\dfrac{k}{\\sqrt{w}}\\text{ and }3=\\dfrac{k}{\\sqrt{16}}\\text{, so }k=12.",
    "x=\\dfrac{12}{\\sqrt{w}}"
  ],
  qc1: [
    "20=4k\\text{, so }k=5.",
    "y=5\\times25",
    "\\text{Answer: }125"
  ],
  qc2: [
    "k=4\\times9=36",
    "y=\\dfrac{36}{6}",
    "\\text{Answer: }6"
  ],
  qc3: [
    "k=5\\times9=45",
    "y=\\dfrac{45}{25}",
    "\\text{Answer: }1.8"
  ]
};

var T215 = {
  we1: "A car uses 18 litres of fuel to travel 240 km. How much fuel does it use to travel 400 km?",
  we2: "A coach trip costs each of 30 passengers 24 dollars. The total cost is shared equally. How much would each person pay if 40 passengers went?",
  on12: "Jamie needs 300 g of flour to make 20 cakes. How much flour does he need to make 12 cakes? [2]",
  on22: "Jenna buys 2.4 m of ribbon and 4.8 m of fabric. The total cost is $33.48 . Ribbon costs $0.85 per metre. Find the cost of 1 m of fabric. [3]",
  qc1: "Jamie needs 300 g of flour to make 20 cakes. How much flour does he need to make 12 cakes?",
  qc2: "It takes 6 builders 10 days to build a wall. How many days would it take 4 builders, working at the same rate?",
  qc3: "Jo buys 2 m of ribbon and 5 m of fabric for a total of 3420 cents. Ribbon costs 85 cents per metre. Find the cost, in dollars, of 1 m of fabric."
};
var T216 = {
  we1: "\\(y\\) is directly proportional to the cube of \\(x\\). When \\(x=2\\), \\(y=24\\). Find \\(y\\) when \\(x=3\\).",
  we2: "\\(t\\) is inversely proportional to the square root of \\(d\\). When \\(d=9\\), \\(t=8\\). Find \\(t\\) when \\(d=36\\).",
  mj20: "\\(m\\) is inversely proportional to the square of \\((p-1)\\). When \\(p=4\\), \\(m=5\\). Find \\(m\\) when \\(p=6\\). [3]",
  on23: "\\(x\\) is inversely proportional to the square root of \\(w\\). When \\(w=16\\), \\(x=3\\). Find \\(x\\) in terms of \\(w\\). [2]",
  qc1: "\\(y\\) is directly proportional to \\(x^2\\). When \\(x=2\\), \\(y=20\\). Find \\(y\\) when \\(x=5\\).",
  qc2: "\\(y\\) is inversely proportional to \\(x\\). When \\(x=4\\), \\(y=9\\). Find \\(y\\) when \\(x=6\\).",
  qc3: "\\(y\\) is inversely proportional to the square of \\(x\\). When \\(x=3\\), \\(y=5\\). Find \\(y\\) when \\(x=5\\)."
};

var DI_PRESETS = [
  { id: "we1", label: "Worked example 1", src: "IGCSE-21.5 Worked example 1", text: T215.we1, tab: "di", family: "direct", a1: "240", b1: "18", a2: "400", method: M215.we1, answerStr: "30", q1Name: "Distance (km)", q2Name: "Fuel (litres)" },
  { id: "we2", label: "Worked example 2", src: "IGCSE-21.5 Worked example 2", text: T215.we2, tab: "di", family: "inverse", a1: "30", b1: "24", a2: "40", method: M215.we2, answerStr: "18", q1Name: "Passengers", q2Name: "Cost each (dollars)" },
  { id: "on12", label: "Past paper ON12", src: "Past paper 0580/23/O/N/12 Q3 / IGCSE-21.5-PP-0580-23-ON12-Q3", text: T215.on12, tab: "di", family: "direct", a1: "20", b1: "300", a2: "12", method: M215.on12, answerStr: "180", q1Name: "Cakes", q2Name: "Flour (g)" },
  { id: "on22", label: "Past paper ON22", src: "Past paper 0580/22/O/N/22 Q5 / IGCSE-21.5-PP-0580-22-ON22-Q5", text: T215.on22, tab: "di", family: "direct", locked: true, method: M215.on22, answerStr: "6.55",
    items: [{ name: "Ribbon", len: "2.4", rate: "0.85", cost: "2.04" }, { name: "Fabric", len: "4.8", rate: "6.55", cost: "31.44" }],
    a1: "2.4", b1: "0.85", a2: "4.8", q1Name: "Length (m)", q2Name: "Cost (dollars)" },
  { id: "qc1", label: "Quick check 1", src: "IGCSE-21.5 Quick check 1 / IGCSE-21.5-QC1-gen", text: T215.qc1, tab: "di", family: "direct", a1: "20", b1: "300", a2: "12", method: M215.qc1, answerStr: "180", q1Name: "Cakes", q2Name: "Flour (g)", n1: 20, q: 300, n2: 12 },
  { id: "qc2", label: "Quick check 2", src: "IGCSE-21.5 Quick check 2 / IGCSE-21.5-QC2-gen", text: T215.qc2, tab: "di", family: "inverse", a1: "6", b1: "10", a2: "4", method: M215.qc2, answerStr: "15", q1Name: "Builders", q2Name: "Days", w1: 6, d: 10, w2: 4 },
  { id: "qc3", label: "Quick check 3", src: "IGCSE-21.5 Quick check 3 / IGCSE-21.5-QC3-gen", text: T215.qc3, tab: "di", family: "direct", locked: true, method: M215.qc3, answerStr: "6.50",
    items: [{ name: "Ribbon", len: "2", rate: "0.85", cost: "1.70" }, { name: "Fabric", len: "5", rate: "6.50", cost: "32.50" }],
    a1: "2", b1: "0.85", a2: "5", q1Name: "Length (m)", q2Name: "Cost (dollars)", p: 85, m: 2, n: 5, f: 650 }
];

var FORM_PRESETS = [
  { id: "we1", label: "Worked example 1", src: "IGCSE-21.6 Worked example 1", text: T216.we1, tab: "form", family: "formula", inverse: false, power: "3", x1: "2", y1: "24", x2: "3", yVar: "y", xVar: "x", method: M216.we1, answerStr: "81" },
  { id: "we2", label: "Worked example 2", src: "IGCSE-21.6 Worked example 2", text: T216.we2, tab: "form", family: "formula", inverse: true, power: "sqrt", x1: "9", y1: "8", x2: "36", yVar: "t", xVar: "d", method: M216.we2, answerStr: "4" },
  { id: "mj20", label: "Past paper MJ20", src: "Past paper 0580/21/M/J/20 Q16 / IGCSE-21.6-PP-0580-21-MJ20-Q16", text: T216.mj20, tab: "form", family: "formula", locked: true, inverse: true, power: "2", x1: "4", y1: "5", x2: "6", yVar: "m", xVar: "p", shift: 1, method: M216.mj20, answerStr: "1.8",
    graph: { inverse: true, power: "2", k: 45, x1: 4, y1: 5, x2: 6, y2: 1.8, shift: 1 } },
  { id: "on23", label: "Past paper ON23", src: "Past paper 0580/22/O/N/23 Q22 / IGCSE-21.6-PP-0580-22-ON23-Q22", text: T216.on23, tab: "form", family: "formula", inverse: true, power: "sqrt", x1: "16", y1: "3", findFormula: true, yVar: "x", xVar: "w", method: M216.on23, answerStr: "x=\\dfrac{12}{\\sqrt{w}}" },
  { id: "qc1", label: "Quick check 1", src: "IGCSE-21.6 Quick check 1 / IGCSE-21.6-QC1-gen", text: T216.qc1, tab: "form", family: "formula", inverse: false, power: "2", x1: "2", y1: "20", x2: "5", method: M216.qc1, answerStr: "125", x1n: 2, y1n: 20, x2n: 5 },
  { id: "qc2", label: "Quick check 2", src: "IGCSE-21.6 Quick check 2 / IGCSE-21.6-QC2-gen", text: T216.qc2, tab: "form", family: "formula", inverse: true, power: "1", x1: "4", y1: "9", x2: "6", method: M216.qc2, answerStr: "6" },
  { id: "qc3", label: "Quick check 3", src: "IGCSE-21.6 Quick check 3 / IGCSE-21.6-QC3-gen", text: T216.qc3, tab: "form", family: "formula", inverse: true, power: "2", x1: "3", y1: "5", x2: "5", method: M216.qc3, answerStr: "1.8" }
];

var PRESETS = {
  "IGCSE-21.5": DI_PRESETS,
  "IGCSE-21.6": FORM_PRESETS,
  di: DI_PRESETS,
  form: FORM_PRESETS
};

var SHOW = {
  "IGCSE-21.5-QC1-gen": Object.assign({}, DI_PRESETS[4], { n1: 20, q: 300, n2: 12 }),
  "IGCSE-21.5-QC2-gen": Object.assign({}, DI_PRESETS[5], { w1: 6, d: 10, w2: 4 }),
  "IGCSE-21.5-QC3-gen": Object.assign({}, DI_PRESETS[6], { p: 85, m: 2, n: 5, f: 650 }),
  "IGCSE-21.5-PP-0580-23-ON12-Q3": DI_PRESETS[2],
  "IGCSE-21.5-PP-0580-22-ON22-Q5": DI_PRESETS[3],
  "IGCSE-21.6-QC1-gen": Object.assign({}, FORM_PRESETS[4], { x1: 2, y1: 20, x2: 5 }),
  "IGCSE-21.6-QC2-gen": Object.assign({}, FORM_PRESETS[5], { x1: 4, y1: 9, x2: 6 }),
  "IGCSE-21.6-QC3-gen": Object.assign({}, FORM_PRESETS[6], { x1: 3, y1: 5, x2: 5 }),
  "IGCSE-21.6-PP-0580-21-MJ20-Q16": FORM_PRESETS[2],
  "IGCSE-21.6-PP-0580-22-ON23-Q22": FORM_PRESETS[3]
};

var QUESTIONS = {
  "IGCSE-21.5": ["IGCSE-21.5-QC1-gen", "IGCSE-21.5-QC2-gen", "IGCSE-21.5-QC3-gen", "IGCSE-21.5-PP-0580-23-ON12-Q3", "IGCSE-21.5-PP-0580-22-ON22-Q5"],
  "IGCSE-21.6": ["IGCSE-21.6-QC1-gen", "IGCSE-21.6-QC2-gen", "IGCSE-21.6-QC3-gen", "IGCSE-21.6-PP-0580-21-MJ20-Q16", "IGCSE-21.6-PP-0580-22-ON23-Q22"]
};

var api = {
  solve: solve, parsePos: parsePos, fmtDec: fmtDec, formatSf: formatSf, formatDp: formatDp,
  numTex: numTex, ratTex: ratTex, rounded: rounded, signedAdd: signedAdd, signedSub: signedSub, fOf: fOf,
  presets: PRESETS, show: SHOW, questions: QUESTIONS, methods215: M215, methods216: M216
};
root.msProportion = api;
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
function setIfFree(inp, v) {
  if (root.document.activeElement !== inp) inp.value = v == null ? "" : String(v);
}
function field(aria, onInput) {
  var lab = el("label", "ms-pr-field");
  lab.appendChild(el("span", "ms-pr-flab", aria));
  var inp = root.document.createElement("input");
  inp.type = "text";
  inp.inputMode = "decimal";
  inp.autocomplete = "off";
  inp.setAttribute("aria-label", aria);
  inp.addEventListener("input", function () { onInput(inp); });
  lab.appendChild(inp);
  lab._inp = inp;
  return lab;
}
function typesetNode(node) {
  var p = root.msTypeset ? root.msTypeset([node]) : (root.MathJax && root.MathJax.typesetPromise ? root.MathJax.typesetPromise([node]) : null);
  if (p && p.then) return p;
  return Promise.resolve();
}
function isMathLine(row) {
  return /\\[a-zA-Z]|[_^]|\{|\}|[=+\-\u2212\u00d7\u00f7]/.test(row) || /\\dfrac|\\frac|\\times|\\div|\\sqrt|\\text/.test(row);
}
function prRender(d, row) {
  d.textContent = isMathLine(row) || /^[+\-\u2212=]/.test(row) ? "\\(" + row + "\\)" : row;
}
function prOpts() {
  return {
    lineClass: "ms-pr-line",
    genKey: "_gen",
    trackLaying: true,
    trackSrc: true,
    markLaid: true,
    overflow: "line",
    includeOffset: true,
    split: { extra: "display", seps2: "+-\u2212" },
    maxLevel: 2,
    renderRow: prRender,
    typeset: typesetNode,
    fit: { steps: ["9"], measure: "natural", contentRoom: true, includeOffset: true }
  };
}
function layoutBox(box, sources) {
  return ML.layout(box, sources, prOpts());
}
function fitMath(node) {
  ML.fitMath(node, { steps: ["9", "8", "7", "6", "5", "4"], measure: "natural", contentRoom: true, includeOffset: true });
}
function sectionId(node) {
  var n = node.closest("[data-section]") || node.closest("[data-sec]");
  return n ? (n.getAttribute("data-section") || n.getAttribute("data-sec") || "") : "";
}

function mount(host) {
  var sec = sectionId(host) || "IGCSE-21.5";
  var list = PRESETS[sec] || PRESETS["IGCSE-21.5"];
  var initTab = sec === "IGCSE-21.6" ? "form" : "di";
  var di = {
    family: "direct", a1: "240", b1: "18", a2: "400", locked: false,
    src: "", quote: "", example: null, edited: false, method: null, answerStr: "",
    q1Name: "Quantity 1", q2Name: "Quantity 2", items: null
  };
  var form = {
    family: "formula", inverse: false, power: "3", x1: "2", y1: "24", x2: "3",
    findFormula: false, yVar: "y", xVar: "x", locked: false, shift: 0,
    src: "", quote: "", example: null, edited: false, method: null, answerStr: "", graph: null
  };
  var state = { tab: initTab };
  function cur() { return state.tab === "form" ? form : di; }

  host.classList.add("ms-ch6");
  host.tabIndex = 0;
  var head = el("p", "ms-ch6-h", "Proportion");
  var tabs = el("div", "ms-ch6-seg");
  tabs.setAttribute("role", "group");
  tabs.setAttribute("aria-label", "Tab");
  var tabDi = btn("Direct and inverse", function () { state.tab = "di"; render(); }, "Direct and inverse");
  var tabForm = btn("Proportion formulae", function () { state.tab = "form"; render(); }, "Proportion formulae");
  tabs.appendChild(tabDi);
  tabs.appendChild(tabForm);

  var pres = el("div", "ms-pr-pres");
  pres.setAttribute("role", "group");
  pres.setAttribute("aria-label", "Examples");
  var preBtns = [];
  function rebuildPres() {
    while (pres.firstChild) pres.removeChild(pres.firstChild);
    preBtns = (PRESETS[state.tab] || list).map(function (p) {
      var b = btn("", function () { apply(p); }, p.label);
      b.className = "ms-pr-pre";
      b.setAttribute("data-id", p.id);
      b.appendChild(el("span", "ms-pr-pname", p.label));
      b.appendChild(el("span", "ms-pr-psrc", "Source: " + p.src));
      pres.appendChild(b);
      return b;
    });
  }
  rebuildPres();

  var editedLab = el("span", "ms-pr-edited", "edited");
  var reset = btn("Reset to example", function () { if (cur().example) apply(cur().example); }, "Reset to example");
  reset.className = "ms-pr-reset";
  var src = el("p", "ms-pr-src", "");
  var quote = el("p", "ms-pr-quote", "");
  var err = el("p", "ms-ch6-err", "");

  function mark(slot) {
    if (slot.locked) return;
    slot.edited = true;
    slot.method = null;
    slot.src = slot.src && slot.src.indexOf("Custom") === 0 ? slot.src : "Custom";
    slot.quote = "";
    if (slot === form) form.shift = 0;
    editedLab.hidden = false;
    reset.hidden = !slot.example;
    src.textContent = slot.src ? "Source: " + slot.src : "";
    quote.textContent = "";
    preBtns.forEach(function (b) { b.setAttribute("aria-pressed", "false"); });
    renderOut();
  }

  var paneDi = el("div", "ms-pr-pane");
  var famChips = el("div", "ms-pr-chips");
  famChips.setAttribute("role", "group");
  famChips.setAttribute("aria-label", "Proportion type");
  var chipDir = btn("Direct (unitary)", function () { di.family = "direct"; di.locked = false; mark(di); writeInputs(); render(); }, "Direct (unitary)");
  var chipInv = btn("Inverse (product)", function () { di.family = "inverse"; di.locked = false; mark(di); writeInputs(); render(); }, "Inverse (product)");
  chipDir.className = "ms-pr-chip";
  chipInv.className = "ms-pr-chip";
  famChips.appendChild(chipDir);
  famChips.appendChild(chipInv);
  var fA1 = field("Quantity 1 (given)", function (inp) { di.a1 = inp.value; mark(di); });
  var fB1 = field("Quantity 2 (given)", function (inp) { di.b1 = inp.value; mark(di); });
  var fA2 = field("Quantity 1 (find for)", function (inp) { di.a2 = inp.value; mark(di); });
  var diFields = el("div", "ms-pr-fields");
  [fA1, fB1, fA2].forEach(function (f) { diFields.appendChild(f); });
  paneDi.appendChild(famChips);
  paneDi.appendChild(diFields);

  var paneForm = el("div", "ms-pr-pane");
  paneForm.hidden = true;
  var dirChips = el("div", "ms-pr-chips");
  dirChips.setAttribute("role", "group");
  dirChips.setAttribute("aria-label", "Direct or inverse");
  var chipFDir = btn("Direct", function () { form.inverse = false; form.locked = false; mark(form); render(); }, "Direct proportion");
  var chipFInv = btn("Inverse", function () { form.inverse = true; form.locked = false; mark(form); render(); }, "Inverse proportion");
  chipFDir.className = "ms-pr-chip";
  chipFInv.className = "ms-pr-chip";
  dirChips.appendChild(chipFDir);
  dirChips.appendChild(chipFInv);
  var powChips = el("div", "ms-pr-chips");
  powChips.setAttribute("role", "group");
  powChips.setAttribute("aria-label", "Power");
  function setPow(p) { form.power = p; form.locked = false; mark(form); render(); }
  var chipP1 = btn("x", function () { setPow("1"); }, "power x");
  var chipP2 = btn("x\u00b2", function () { setPow("2"); }, "power x squared");
  var chipP3 = btn("x\u00b3", function () { setPow("3"); }, "power x cubed");
  var chipPs = btn("\u221ax", function () { setPow("sqrt"); }, "power square root of x");
  [chipP1, chipP2, chipP3, chipPs].forEach(function (c) { c.className = "ms-pr-chip"; powChips.appendChild(c); });
  var goalChips = el("div", "ms-pr-chips");
  goalChips.setAttribute("role", "group");
  goalChips.setAttribute("aria-label", "Find");
  var chipVal = btn("Find y at x\u2082", function () { form.findFormula = false; form.locked = false; mark(form); writeInputs(); render(); }, "Find y at x2");
  var chipForm = btn("y in terms of x", function () { form.findFormula = true; form.locked = false; mark(form); writeInputs(); render(); }, "y in terms of x");
  chipVal.className = "ms-pr-chip";
  chipForm.className = "ms-pr-chip";
  goalChips.appendChild(chipVal);
  goalChips.appendChild(chipForm);
  var fX1 = field("x\u2081", function (inp) { form.x1 = inp.value; mark(form); });
  var fY1 = field("y\u2081", function (inp) { form.y1 = inp.value; mark(form); });
  var fX2 = field("x\u2082", function (inp) { form.x2 = inp.value; mark(form); });
  var formFields = el("div", "ms-pr-fields");
  [fX1, fY1, fX2].forEach(function (f) { formFields.appendChild(f); });
  paneForm.appendChild(dirChips);
  paneForm.appendChild(powChips);
  paneForm.appendChild(goalChips);
  paneForm.appendChild(formFields);

  var stage = el("div", "ms-pr-stage");
  var tableWrap = el("div", "ms-pr-table");
  var table = el("table", "ms-pr-vt");
  tableWrap.appendChild(table);
  var plotHost = el("div", "ms-pr-plot");
  var canvas = root.document.createElement("canvas");
  canvas.setAttribute("aria-label", "Proportion graph");
  plotHost.appendChild(canvas);
  var cap = el("p", "ms-pr-cap", "");
  stage.appendChild(tableWrap);
  stage.appendChild(plotHost);
  stage.appendChild(cap);

  var method = el("div", "ms-ch6-formula ms-pr-method ms-ml");
  var sum = el("p", "ms-pr-sum", "");
  var qs = el("details", "ms-pr-qs");
  var ctl = el("div", "ms-pr-ctl");
  ctl.appendChild(tabs);
  ctl.appendChild(pres);
  ctl.appendChild(editedLab);
  ctl.appendChild(reset);
  ctl.appendChild(src);
  ctl.appendChild(quote);
  ctl.appendChild(err);
  ctl.appendChild(paneDi);
  ctl.appendChild(paneForm);
  host.appendChild(head);
  host.appendChild(ctl);
  host.appendChild(stage);
  host.appendChild(method);
  host.appendChild(sum);
  host.appendChild(qs);

  var view = { m: null };
  var plot = root.msGraph && root.msGraph.Plot ? new root.msGraph.Plot(canvas, draw, { xName: "x", yName: "y", cursor: "default", bare: true }) : null;

  function yFn(g, x) {
    var u = x - (g.shift || 0);
    if (u <= 0 && (g.inverse || g.power === "sqrt")) return NaN;
    var f = fOf(u, g.power);
    return g.inverse ? g.k / f : g.k * f;
  }
  function placeLabel(c, p, text, x, y, prefer) {
    var px = p.X(x), py = p.Y(y), ox = 8, oy = prefer === "below" ? 14 : -8;
    if (px > p.w - 60) ox = -8;
    if (py < 20) oy = 14;
    if (py > p.h - 20) oy = -8;
    p.text(text, px + ox, py + oy, "#0f172a", ox < 0 ? "right" : "left", 12, false);
  }
  function draw(c, p) {
    var m = view.m, g = m && (m.graph || (m.locked && m.graph));
    if (!g || g.k == null) return;
    var xs = [g.x1];
    if (g.x2 != null) xs.push(g.x2);
    var pad = Math.max(1, Math.max.apply(null, xs) * 0.35);
    var xMax = Math.max.apply(null, xs) + pad;
    var xMin = g.inverse || g.power === "sqrt" ? Math.max(0.05, Math.min.apply(null, xs) * 0.35) : 0;
    if (g.shift) { xMin = Math.max(0.05, xMin); }
    function f(x) { return yFn(g, x); }
    var ys = xs.map(function (x) { return f(x); }).filter(isFinite);
    var yMax = Math.max.apply(null, ys.concat([f((xMin + xMax) / 2)])) * 1.25;
    var yMin = Math.min(0, Math.min.apply(null, ys) * 1.1);
    if (!(yMax > yMin)) { yMin = 0; yMax = 1; }
    p.setRange(xMin, xMax, yMin, yMax);
    p.curve(f, "#1d4ed8", 2.2, []);
    p.dot(g.x1, g.y1, 5, "#b45309", "#fff", false);
    placeLabel(c, p, "(" + fmtDec(g.x1) + ", " + fmtDec(g.y1) + ")", g.x1, g.y1, "above");
    if (g.x2 != null && g.y2 != null) {
      p.dot(g.x2, g.y2, 5, "#15803d", "#fff", false);
      placeLabel(c, p, "(" + fmtDec(g.x2) + ", " + fmtDec(g.y2) + ")", g.x2, g.y2, "below");
    }
    var d1 = Math.abs(p.Y(g.y1) - p.Y(f(g.x1)));
    var d2 = g.x2 != null && g.y2 != null ? Math.abs(p.Y(g.y2) - p.Y(f(g.x2))) : 0;
    host.setAttribute("data-dpx", String(Math.max(d1, d2)));
    host.setAttribute("data-pt1", fmtDec(g.x1) + "," + fmtDec(g.y1) + "," + fmtDec(f(g.x1)));
    if (g.x2 != null) host.setAttribute("data-pt2", fmtDec(g.x2) + "," + fmtDec(g.y2) + "," + fmtDec(f(g.x2)));
  }

  function fillTable(m, slot) {
    while (table.firstChild) table.removeChild(table.firstChild);
    var thead = el("thead"), hr = el("tr"), body = el("tbody");
    function td(v) {
      var n = el("td", "");
      var s = v == null ? "" : String(v);
      n.textContent = /\\/.test(s) ? "\\(" + s + "\\)" : s;
      return n;
    }
    if (slot.items && slot.items.length) {
      ["Item", "Length", "Per unit", "Cost"].forEach(function (h) { hr.appendChild(el("th", "", h)); });
      thead.appendChild(hr);
      table.appendChild(thead);
      slot.items.forEach(function (it) {
        var r = el("tr");
        [it.name, it.len, it.rate, it.cost].forEach(function (v) { r.appendChild(td(v)); });
        body.appendChild(r);
      });
      table.appendChild(body);
      typesetNode(table).then(function () { fitMath(host); });
      return;
    }
    var oneLab = (m && m.family === "inverse") ? "Product" : "One unit";
    [slot.q1Name || "Quantity 1", slot.q2Name || "Quantity 2", oneLab].forEach(function (h) { hr.appendChild(el("th", "", h)); });
    thead.appendChild(hr);
    table.appendChild(thead);
    var rows = (m && m.table && m.table.rows) || [];
    if (!rows.length && !m.error) {
      rows = [
        { q1: slot.a1 || "", q2: slot.b1 || "", one: "" },
        { q1: slot.a2 || "", q2: "", one: "" }
      ];
    }
    rows.forEach(function (row) {
      var r = el("tr");
      [row.q1, row.q2, row.one].forEach(function (v) { r.appendChild(td(v)); });
      body.appendChild(r);
    });
    table.appendChild(body);
    typesetNode(table).then(function () { fitMath(host); });
  }

  function specNow() {
    var slot = cur();
    if (state.tab === "form") {
      return {
        family: "formula", inverse: slot.inverse, power: slot.power,
        x1: slot.x1, y1: slot.y1, x2: slot.x2, findFormula: slot.findFormula,
        yVar: slot.yVar || "y", xVar: slot.xVar || "x", shift: slot.shift || 0,
        locked: slot.locked, method: (!slot.edited && slot.method) ? slot.method : null,
        answerStr: slot.answerStr, graph: slot.edited ? null : slot.graph
      };
    }
    return {
      family: slot.family, a1: slot.a1, b1: slot.b1, a2: slot.a2,
      locked: slot.locked, method: (!slot.edited && slot.method) ? slot.method : null,
      answerStr: slot.answerStr, items: slot.items, table: null
    };
  }

  function writeInputs() {
    var locked = !!cur().locked;
    [fA1._inp, fB1._inp, fA2._inp, fX1._inp, fY1._inp, fX2._inp].forEach(function (inp) { inp.disabled = locked; });
    setIfFree(fA1._inp, di.a1);
    setIfFree(fB1._inp, di.b1);
    setIfFree(fA2._inp, di.a2);
    setIfFree(fX1._inp, form.x1);
    setIfFree(fY1._inp, form.y1);
    setIfFree(fX2._inp, form.x2);
    fX2.hidden = !!form.findFormula;
  }

  function apply(p, fromShow) {
    var slot = p.tab === "form" ? form : di;
    state.tab = p.tab || state.tab;
    slot.example = p;
    slot.edited = false;
    slot.locked = !!p.locked;
    slot.src = p.src || "";
    slot.quote = p.text || "";
    slot.method = p.method ? p.method.slice() : null;
    slot.answerStr = p.answerStr || "";
    slot.items = p.items || null;
    if (p.tab === "form" || p.family === "formula") {
      form.family = "formula";
      form.inverse = !!p.inverse;
      form.power = p.power || "1";
      form.x1 = p.x1 != null ? String(p.x1) : form.x1;
      form.y1 = p.y1 != null ? String(p.y1) : form.y1;
      form.x2 = p.x2 != null ? String(p.x2) : form.x2;
      form.findFormula = !!p.findFormula;
      form.yVar = p.yVar || "y";
      form.xVar = p.xVar || "x";
      form.shift = p.shift || 0;
      form.graph = p.graph || null;
    } else {
      di.family = p.family || "direct";
      di.a1 = p.a1 != null ? String(p.a1) : di.a1;
      di.b1 = p.b1 != null ? String(p.b1) : di.b1;
      di.a2 = p.a2 != null ? String(p.a2) : di.a2;
      di.q1Name = p.q1Name || "Quantity 1";
      di.q2Name = p.q2Name || "Quantity 2";
      if (p.n1 != null) di.n1 = p.n1;
      if (p.q != null) di.q = p.q;
      if (p.n2 != null) di.n2 = p.n2;
      if (p.w1 != null) di.w1 = p.w1;
      if (p.d != null) di.d = p.d;
      if (p.w2 != null) di.w2 = p.w2;
      if (p.p != null) di.p = p.p;
      if (p.m != null) di.m = p.m;
      if (p.n != null) di.n = p.n;
      if (p.f != null) di.f = p.f;
    }
    rebuildPres();
    writeInputs();
    render();
    if (fromShow && stage.scrollIntoView) stage.scrollIntoView({ block: "nearest" });
  }

  function renderOut() {
    var slot = cur();
    var spec = specNow();
    var m = solve(spec);
    if (spec.locked && spec.graph) m.graph = spec.graph;
    if (spec.locked && !m.graph && state.tab === "form") {
      var free = solve(Object.assign({}, spec, { locked: false, method: null }));
      if (!free.error) m.graph = free.graph;
    }
    if (spec.locked && state.tab === "di" && !m.table && !slot.items) {
      var freeDi = solve(Object.assign({}, spec, { locked: false, method: null }));
      if (!freeDi.error) m.table = freeDi.table;
    }
    view.m = m;
    err.textContent = m.error || "";
    host.setAttribute("data-err", m.error || "");
    host.setAttribute("data-ready", "1");
    host.setAttribute("data-tab", state.tab);
    host.setAttribute("data-family", state.tab === "form" ? "formula" : (slot.family || ""));
    host.setAttribute("data-locked", slot.locked ? "1" : "0");
    host.setAttribute("data-edited", slot.edited ? "1" : "0");
    host.setAttribute("data-source", slot.src || "");
    host.setAttribute("data-quote", slot.quote || "");
    host.setAttribute("data-a1", state.tab === "di" ? String(slot.a1 || "") : String(form.x1 || ""));
    host.setAttribute("data-b1", state.tab === "di" ? String(slot.b1 || "") : String(form.y1 || ""));
    host.setAttribute("data-a2", state.tab === "di" ? String(slot.a2 || "") : String(form.x2 || ""));
    host.setAttribute("data-n1", slot.n1 != null ? String(slot.n1) : (state.tab === "di" ? String(slot.a1 || "") : ""));
    host.setAttribute("data-q", slot.q != null ? String(slot.q) : (state.tab === "di" ? String(slot.b1 || "") : ""));
    host.setAttribute("data-n2", slot.n2 != null ? String(slot.n2) : (state.tab === "di" ? String(slot.a2 || "") : ""));
    host.setAttribute("data-w1", slot.w1 != null ? String(slot.w1) : "");
    host.setAttribute("data-d", slot.d != null ? String(slot.d) : "");
    host.setAttribute("data-w2", slot.w2 != null ? String(slot.w2) : "");
    host.setAttribute("data-p", slot.p != null ? String(slot.p) : "");
    host.setAttribute("data-m", slot.m != null ? String(slot.m) : "");
    host.setAttribute("data-n", slot.n != null ? String(slot.n) : "");
    host.setAttribute("data-f", slot.f != null ? String(slot.f) : "");
    host.setAttribute("data-x1", state.tab === "form" ? String(form.x1 || "") : "");
    host.setAttribute("data-y1", state.tab === "form" ? String(form.y1 || "") : "");
    host.setAttribute("data-x2", state.tab === "form" ? String(form.x2 || "") : "");
    host.setAttribute("data-power", form.power || "");
    host.setAttribute("data-inverse", form.inverse ? "1" : "0");
    host.setAttribute("data-ans", m.answerStr || "");
    if (state.tab === "di") {
      tableWrap.hidden = false;
      plotHost.hidden = true;
      fillTable(m, slot);
      cap.textContent = slot.family === "inverse" ? "Inverse proportion: product stays constant." : "Direct proportion: value for one unit, then multiply.";
    } else {
      tableWrap.hidden = true;
      plotHost.hidden = false;
      cap.textContent = form.findFormula ? "Graph of the proportion formula." : "Given point and new point on y = k · f(x).";
      if (plot) {
        plot.resize();
        plot.requestRender();
      }
    }
    var lines = m.error ? [] : (m.method || []);
    method._src = lines;
    method.setAttribute("data-method", lines.join("|"));
    method.setAttribute("data-laid", "0");
    layoutBox(method, lines).then(function () {
      method.setAttribute("data-laid", "1");
      fitMath(host);
    });
    sum.textContent = "";
    if (!m.error && m.answerStr) {
      if (/\\/.test(m.answerStr)) {
        sum.textContent = "\\(" + m.answerStr + "\\)";
        typesetNode(sum).then(function () { fitMath(host); });
      } else sum.textContent = "Answer: " + (m.answer != null && rounded(m.answer, m.answerStr) ? "≈ " : "") + m.answerStr;
    }
  }

  function render() {
    var slot = cur();
    paneDi.hidden = state.tab !== "di";
    paneForm.hidden = state.tab !== "form";
    tabDi.setAttribute("aria-pressed", state.tab === "di" ? "true" : "false");
    tabForm.setAttribute("aria-pressed", state.tab === "form" ? "true" : "false");
    chipDir.setAttribute("aria-pressed", di.family === "direct" ? "true" : "false");
    chipInv.setAttribute("aria-pressed", di.family === "inverse" ? "true" : "false");
    chipFDir.setAttribute("aria-pressed", !form.inverse ? "true" : "false");
    chipFInv.setAttribute("aria-pressed", form.inverse ? "true" : "false");
    chipP1.setAttribute("aria-pressed", form.power === "1" ? "true" : "false");
    chipP2.setAttribute("aria-pressed", form.power === "2" ? "true" : "false");
    chipP3.setAttribute("aria-pressed", form.power === "3" ? "true" : "false");
    chipPs.setAttribute("aria-pressed", form.power === "sqrt" ? "true" : "false");
    chipVal.setAttribute("aria-pressed", !form.findFormula ? "true" : "false");
    chipForm.setAttribute("aria-pressed", form.findFormula ? "true" : "false");
    editedLab.hidden = !slot.edited;
    reset.hidden = !slot.edited || !slot.example;
    src.textContent = slot.src ? "Source: " + slot.src : "";
    quote.textContent = "";
    if (slot.quote) {
      quote.textContent = slot.quote;
      typesetNode(quote);
    }
    preBtns.forEach(function (b) {
      var id = b.getAttribute("data-id");
      b.setAttribute("aria-pressed", slot.example && slot.example.id === id && !slot.edited ? "true" : "false");
    });
    writeInputs();
    renderOut();
  }

  var laying = false, lastW = 0, lastP = "", pendingRefit = false;
  function refit() {
    var w = Math.round(host.getBoundingClientRect().width);
    var p = host.getAttribute("data-present") || "0";
    if (plot) plot.resize();
    fitMath(host);
    if (laying || method._laying) { pendingRefit = true; return; }
    if (w === lastW && p === lastP) return;
    if (!method._src || !method._src.length) return;
    lastW = w;
    lastP = p;
    laying = true;
    layoutBox(method, method._src).then(function () {
      laying = false;
      method.setAttribute("data-laid", "1");
      fitMath(host);
      if (pendingRefit) { pendingRefit = false; refit(); }
    }, function () { laying = false; });
  }

  apply((PRESETS[initTab] || list)[0]);
  if (root.msWidget && root.msWidget.armPresent) {
    root.msWidget.armPresent(host, { onChange: function () {
      refit();
      if (root.requestAnimationFrame) root.requestAnimationFrame(function () { root.requestAnimationFrame(refit); });
      else refit();
      if (root.setTimeout) root.setTimeout(refit, 80);
    } });
  }
  ML.watch(host, refit);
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
  if (!root.msWidget || !root.msWidget.kinds || !root.msGraph) { setTimeout(register, 30); return; }
  var W = root.msWidget;
  if (W.kinds.__proportion) { if (W.scan) W.scan(root.document); return; }
  W.kinds.__proportion = true;
  W.kinds.proportion = function (node) {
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
