(function (root) {
"use strict";
function f4(v) { return String(Number(Number(v).toPrecision(3))).replace("-", "\u2212"); }
var DEF = { pow: [0, 4], rec: [1, 4], sin: [0, Math.PI], tri: [0, 4], exp: [0, 4], t46: [1, 4], t47: [0, 8] };
var VIEW = { pow: [0, 8], rec: [0, 8], sin: [0, Math.PI], tri: [0, 8], exp: [0, 8], t46: [0, 8], t47: [0, 8] };
var META = [
  ["pow", "kx\u207f", "Illustration"],
  ["rec", "k/x\u207f", "Illustration"],
  ["sin", "k\u00b7sin x", "Illustration"],
  ["tri", "triangular", "Illustration"],
  ["exp", "k\u00b7e\u207b\u02e3", "Illustration"],
  ["t46", "4.6: (40 \u2212 t\u00b2)/99", "Worked example 4.6"],
  ["t47", "4.7: taxi", "Worked example 4.7"]
];
function gOf(S, x) {
  var n = S.n, a = S.a, b = S.b, peak;
  if (S.pre === "pow") return Math.pow(x, n);
  if (S.pre === "rec") return Math.pow(x, -n);
  if (S.pre === "sin") return Math.sin(x);
  if (S.pre === "exp") return Math.exp(-x);
  if (S.pre === "tri") {
    peak = a + S.c * (b - a);
    return x <= peak ? (x - a) / (peak - a) : (b - x) / (b - peak);
  }
  if (S.pre === "t46") return 40 - x * x;
  if (S.pre === "t47") return x < 5 ? x / 25 : x <= 7 ? 0.2 : (8 - x) / 5;
  return 0;
}
function model(S) {
  var a = S.a, b = S.b, N = 1000, h = (b - a) / N, xs = [], raw = [], i, x, I = 0, k, f, F, mu, e2;
  for (i = 0; i <= N; i++) { x = a + h * i; xs.push(x); raw.push(gOf(S, x)); }
  for (i = 1; i <= N; i++) I += (raw[i] + raw[i - 1]) * h / 2;
  k = 1 / I;
  f = raw.map(function (v) { return v * k; });
  F = [0];
  mu = 0;
  e2 = 0;
  for (i = 1; i <= N; i++) {
    F.push(F[i - 1] + (f[i] + f[i - 1]) * h / 2);
    mu += (xs[i] * f[i] + xs[i - 1] * f[i - 1]) * h / 2;
    e2 += (xs[i] * xs[i] * f[i] + xs[i - 1] * xs[i - 1] * f[i - 1]) * h / 2;
  }
  function q(p) {
    var lo = 0, hi = N, m, t;
    while (hi - lo > 1) { m = (lo + hi) >> 1; if (F[m] < p) lo = m; else hi = m; }
    t = (p - F[lo]) / ((F[hi] - F[lo]) || 1);
    return xs[lo] + t * h;
  }
  function Fx(x0) {
    var u = Math.min(N, Math.max(0, (x0 - a) / h)), i0 = Math.min(N - 1, Math.floor(u));
    return F[i0] + (u - i0) * (F[i0 + 1] - F[i0]);
  }
  return { a: a, b: b, xs: xs, f: f, F: F, k: k, mu: mu, e2: e2, v: e2 - mu * mu, q: q, Fx: Fx, N: N, fmax: Math.max.apply(null, f) };
}
function dom(S) { return f4(S.a) + " \u2264 x \u2264 " + f4(S.b); }
function fsLine(S, k) {
  if (S.pre === "pow") return "f(x) = " + f4(k) + "x^" + S.n + ", " + dom(S);
  if (S.pre === "rec") return "f(x) = " + f4(k) + "x^\u2212" + S.n + ", " + dom(S);
  if (S.pre === "sin") return "f(x) = " + f4(k) + " sin x, " + dom(S);
  if (S.pre === "exp") return "f(x) = " + f4(k) + "e^\u2212x, " + dom(S);
  if (S.pre === "tri") return "peak at x = " + f4(S.a + S.c * (S.b - S.a)) + ", " + dom(S) + "; k = " + f4(k);
  if (S.pre === "t46") return "f(t) = (40 \u2212 t\u00b2)/99, 1 \u2264 t \u2264 4; 0 otherwise";
  return "f(x) = x/25 (0 \u2264 x < 5), 1/5 (5 \u2264 x \u2264 7), (8 \u2212 x)/5 (7 < x \u2264 8); 0 otherwise";
}
function exact(S, p) {
  var n = S.n, a = S.a, b = S.b, A = f4(a), B = f4(b), P = f4(p), e, ae, be, ca, cb, ea, eb;
  if (S.pre === "pow") {
    e = n + 1; ae = Math.pow(a, e); be = Math.pow(b, e);
    return { F: "F(x) = (x^" + e + " \u2212 " + f4(ae) + ") / (" + f4(be) + " \u2212 " + f4(ae) + ")", m: "m^" + e + " = " + f4(ae) + " + " + P + "(" + f4(be) + " \u2212 " + f4(ae) + ") = " + f4(ae + p * (be - ae)) };
  }
  if (S.pre === "sin") {
    ca = Math.cos(a); cb = Math.cos(b);
    return { F: "F(x) = (" + f4(ca) + " \u2212 cos x) / (" + f4(ca) + " \u2212 (" + f4(cb) + "))", m: "cos m = " + f4(ca) + " \u2212 " + P + "(" + f4(ca - cb) + ") = " + f4(ca - p * (ca - cb)) };
  }
  if (S.pre === "exp") {
    ea = Math.exp(-a); eb = Math.exp(-b);
    return { F: "F(x) = (" + f4(ea) + " \u2212 e^\u2212x) / (" + f4(ea) + " \u2212 " + f4(eb) + ")", m: "e^\u2212m = " + f4(ea) + " \u2212 " + P + "(" + f4(ea - eb) + ") = " + f4(ea - p * (ea - eb)) };
  }
  if (S.pre === "rec") {
    if (n === 1) return { F: "F(x) = ln(x/" + A + ") / ln(" + B + "/" + A + ")", m: "ln(m/" + A + ") = " + P + "\u00b7ln(" + B + "/" + A + ")" };
    e = 1 - n; ae = Math.pow(a, e); be = Math.pow(b, e);
    return { F: "F(x) = (x^" + f4(e) + " \u2212 " + f4(ae) + ") / (" + f4(be) + " \u2212 " + f4(ae) + ")", m: "m^" + f4(e) + " = " + f4(ae) + " + " + P + "(" + f4(be) + " \u2212 " + f4(ae) + ") = " + f4(ae + p * (be - ae)) };
  }
  if (S.pre === "t46") return { F: "F(x) = (120x \u2212 x\u00b3 \u2212 119)/297", m: "120m \u2212 m\u00b3 \u2212 119 = " + f4(297 * p) };
  if (S.pre === "t47") {
    if (p <= 0.5) return { F: "F(x) = x\u00b2/50  (0 \u2264 x < 5)", m: "x\u00b2 = " + f4(50 * p) };
    if (p <= 0.9) return { F: "F(x) = 1/2 + (x \u2212 5)/5  (5 \u2264 x \u2264 7)", m: "x = 5 + 5(" + P + " \u2212 0.5) = " + f4(5 + 5 * (p - 0.5)) };
  }
  return { F: "F(x): integrate f over each piece in turn", m: "solve F(m) = " + P + " (using the relevant piece)" };
}
function lab(p) { return p === 0.25 ? "Q\u2081" : p === 0.5 ? "m" : p === 0.75 ? "Q\u2083" : "x"; }
var TB = {
  t46: [
    "Key Point 4.5: E(X) = \u222b x f(x) dx and Var(X) = \u222b x\u00b2 f(x) dx \u2212 {\u222b x f(x) dx}\u00b2.<br>Here f(t) = (40 \u2212 t\u00b2)/99 for 1 \u2264 t \u2264 4, so multiply each term by t, and by t\u00b2.",
    "E(T) = \u222b<sub>1</sub><sup>4</sup> (1/99)(40t \u2212 t\u00b3) dt = (1/99)[20t\u00b2 \u2212 t\u2074/4]<sub>1</sub><sup>4</sup><br>= (1/99)((20\u00d74\u00b2 \u2212 4\u2074/4) \u2212 (20 \u2212 1/4)) = <span class=\"res\">2 17/44</span> (\u2248 2.386)",
    "E(T\u00b2) = \u222b<sub>1</sub><sup>4</sup> (1/99)(40t\u00b2 \u2212 t\u2074) dt = (1/99)[40t\u00b3/3 \u2212 t\u2075/5]<sub>1</sub><sup>4</sup><br>= (1/99)((40/3 \u00d7 4\u00b3 \u2212 4\u2075/5) \u2212 (40/3 \u2212 1/5)) = <span class=\"res\">6 23/55</span>",
    "Var(T) = E(T\u00b2) \u2212 {E(T)}\u00b2 = 6 23/55 \u2212 (2 17/44)\u00b2 = <span class=\"res\">0.723</span> (3 s.f.)<br><span class=\"small\">As the variance is needed, keep E(T) as an exact fraction (or at least 4 s.f.) before squaring.</span>"
  ],
  t47: [
    "The taxi firm says that on average a taxi arrives within 5 minutes. \"Average\" means the mean, so calculate E(X) and compare it with 5.<br><span class=\"small\">The pdf is defined in parts: multiply each part by x, then integrate each part within its own limits.</span>",
    "E(X) = \u222b<sub>0</sub><sup>5</sup> x\u00b2/25 dx + \u222b<sub>5</sub><sup>7</sup> x/5 dx + \u222b<sub>7</sub><sup>8</sup> x(8 \u2212 x)/5 dx",
    "= [x\u00b3/75]<sub>0</sub><sup>5</sup> + [x\u00b2/10]<sub>5</sub><sup>7</sup> + (1/5)[4x\u00b2 \u2212 x\u00b3/3]<sub>7</sub><sup>8</sup><br>= (125/75 \u2212 0) + (49/10 \u2212 25/10) + (1/5)((256 \u2212 512/3) \u2212 (196 \u2212 343/3)) = <span class=\"res\">4.8</span>",
    "4.8 < 5, so the statement is true.",
    "Extension (variance). E(X\u00b2) = \u222b<sub>0</sub><sup>5</sup> x\u00b3/25 dx + \u222b<sub>5</sub><sup>7</sup> x\u00b2/5 dx + \u222b<sub>7</sub><sup>8</sup> x\u00b2(8 \u2212 x)/5 dx<br>= [x\u2074/100]<sub>0</sub><sup>5</sup> + [x\u00b3/15]<sub>5</sub><sup>7</sup> + (1/5)[8x\u00b3/3 \u2212 x\u2074/4]<sub>7</sub><sup>8</sup><br>= 25/4 + 218/15 + 323/60 = <span class=\"res\">157/6</span>",
    "Var(X) = E(X\u00b2) \u2212 {E(X)}\u00b2 = 157/6 \u2212 4.8\u00b2 = 469/150 = <span class=\"res\">3.13</span> (3 s.f.)<br>\u03c3 = \u221a3.127 = 1.77"
  ]
};
function steps(S, M) {
  var p = S.p, xm = M.q(p), L = lab(p), a = M.a, ex = exact(S, p), out = [], q1, q3, m, skew;
  if (S.mode === "e" && TB[S.pre]) return TB[S.pre].slice();
  out.push("Since f is a pdf, the total area is 1:<br>\u222b<sub>" + f4(a) + "</sub><sup>" + f4(M.b) + "</sup> f(x) dx = 1<br>Hence <span class=\"res\">k = " + f4(M.k) + "</span>.<br>" + fsLine(S, M.k));
  if (S.mode === "q") {
    out.push("The area from the lower limit " + f4(a) + " up to " + L + " is " + f4(p) + ", so F(" + L + ") = " + f4(p) + ":<br>\u222b<sub>" + f4(a) + "</sub><sup>" + L + "</sup> f(x) dx = " + f4(p));
    out.push("Integrate and apply the lower limit:<br>" + ex.F);
    out.push("Solve F(" + L + ") = " + f4(p) + ":<br>" + ex.m + "<br><span class=\"res\">" + L + " = " + f4(xm) + "</span>");
    q1 = M.q(0.25);
    q3 = M.q(0.75);
    out.push("Lower quartile Q\u2081 = " + f4(q1) + ", upper quartile Q\u2083 = " + f4(q3) + ".<br><span class=\"res\">Interquartile range = Q\u2083 \u2212 Q\u2081 = " + f4(q3 - q1) + "</span>");
  } else {
    m = M.q(0.5);
    out.push("E(X) = \u222b<sub>" + f4(a) + "</sub><sup>" + f4(M.b) + "</sup> x\u00b7f(x) dx<br><span class=\"res\">E(X) = " + f4(M.mu) + "</span><br><span class=\"small\">Weighted average: each x is weighted by f(x). This is the balance point of the graph.</span>");
    out.push("E(X\u00b2) = \u222b<sub>" + f4(a) + "</sub><sup>" + f4(M.b) + "</sup> x\u00b2\u00b7f(x) dx<br><span class=\"res\">E(X\u00b2) = " + f4(M.e2) + "</span><br><span class=\"small\">The same integral with x\u00b2 in place of x. This is not the variance yet.</span>");
    out.push("Var(X) = E(X\u00b2) \u2212 [E(X)]\u00b2<br>= " + f4(M.e2) + " \u2212 " + f4(M.mu * M.mu) + "<br><span class=\"res\">Var(X) = " + f4(M.v) + "</span>, \u03c3 = " + f4(Math.sqrt(M.v)) + "<br><span class=\"small\">Var is the mean squared distance from \u03bc. \u03c3 is in the same units as X.</span>");
    skew = Math.abs(M.mu - m) < 0.02 * (M.b - M.a) ? "Almost equal: the distribution is close to symmetrical." : M.mu > m ? "Mean > median: positive skew (long right tail)." : "Mean < median: negative skew (long left tail).";
    out.push("Compare: median = " + f4(m) + ", mean = " + f4(M.mu) + ". " + skew);
    out.push("Linear change Y = aX + b:<br>E(Y) = aE(X) + b = <span class=\"res\">" + f4(S.A * M.mu + S.B) + "</span><br>Var(Y) = a\u00b2Var(X) = <span class=\"res\">" + f4(S.A * S.A * M.v) + "</span><br>(b does not affect the variance)");
  }
  return out;
}
function stateFor(pre, mode) {
  var d = DEF[pre];
  return { pre: pre, mode: mode || "q", n: 2, a: d[0], b: d[1], c: 0.5, p: 0.5, step: 0, A: 2, B: 3, present: false };
}
var SHOW = {
  "S2-4.2-QC1-gen": { pre: "pow", n: 1, a: 0, b: 4, p: 0.5, mode: "q" },
  "S2-4.2-QC2-gen": { pre: "pow", n: 2, a: 0, b: 2, p: 0.5, mode: "q" },
  "S2-4.2-QC3-gen": { pre: "pow", n: 1, a: 0, b: 4, p: 0.25, mode: "q" },
  "S2-4.3-QC1-gen": { pre: "pow", n: 1, a: 0, b: 4, mode: "e" },
  "S2-4.3-QC2-gen": { pre: "pow", n: 1, a: 0, b: 4, mode: "e" },
  "S2-4.3-QC3-gen": { pre: "pow", n: 2, a: 0, b: 2, mode: "e" },
  "S2-4.3-QC4-gen": { pre: "pow", n: 2, a: 0, b: 2, mode: "e" },
  "S2-4.3-PP-9709-71-ON16-Q6ii": { pre: "pow", n: 3, a: 0, b: 3, mode: "e" }
};
var QUESTIONS = {
  "S2-4.2": ["S2-4.2-QC1-gen", "S2-4.2-QC2-gen", "S2-4.2-QC3-gen", "S2-4.2-QC4-gen", "S2-4.2-PP-9709-71-ON15-Q4", "S2-4.2-PP-9709-73-MJ15-Q7"],
  "S2-4.3": ["S2-4.3-QC1-gen", "S2-4.3-QC2-gen", "S2-4.3-QC3-gen", "S2-4.3-QC4-gen", "S2-4.3-PP-9709-71-ON16-Q6ii"]
};
var api = { f4: f4, g: gOf, model: model, exact: exact, steps: steps, fsLine: fsLine, lab: lab, stateFor: stateFor, TB: TB, DEF: DEF, SHOW: SHOW, QUESTIONS: QUESTIONS, META: META };
if (!root || !root.document) {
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
function btn(text, fn) {
  var b = el("button", "", text);
  b.type = "button";
  b.addEventListener("click", fn);
  return b;
}
function controlsOf(pre) {
  if (pre === "pow" || pre === "rec") return ["n", "a", "b"];
  if (pre === "sin" || pre === "exp") return ["a", "b"];
  if (pre === "tri") return ["a", "b", "c"];
  return [];
}
function rng(S, k) {
  var sn = S.pre === "sin";
  if (k === "n") return ["n", 0.5, 4, 0.5];
  if (k === "c") return ["peak position", 0.1, 0.9, 0.05];
  if (k === "a") return ["a (lower limit)", S.pre === "rec" ? 0.5 : 0, sn ? 3 : 7, sn ? "any" : 0.5];
  return ["b (upper limit)", sn ? 0.5 : 1, sn ? Math.PI : 8, sn ? "any" : 0.5];
}
function srcOf(pre) {
  var i;
  for (i = 0; i < META.length; i++) if (META[i][0] === pre) return META[i][2];
  return "";
}
function curveKey(M) {
  var a = M.a, b = M.b, out = [], i, x, u, j;
  for (i = 0; i <= 4; i++) {
    x = a + (b - a) * i / 4;
    u = (x - a) / (b - a) * M.N;
    j = Math.min(M.N - 1, Math.floor(u));
    out.push(f4(M.f[j] + (u - j) * (M.f[j + 1] - M.f[j])));
  }
  return out.join(",");
}
function powSup(s) {
  return String(s).replace(/\^(\u2212?[0-9A-Za-z.]+)/g, "<sup>$1</sup>");
}
function svgMarkup(S, M, lg, tall) {
  var W = 760, Lm = 50, Rm = 20, sw = lg ? 8 : 3, thin = lg ? 5 : 2, rad = lg ? 12 : 7, a = M.a, b = M.b, view = VIEW[S.pre], va = view[0], vb = view[1], ym = M.fmax * 1.18, q = S.mode === "q", xm = M.q(S.p), g = "", nt, i, x, xe, fill, q1, q3, md, mu, sd, lft, rgt, BW, w1, lo, hi, iw, iy;
  var axis = tall ? 500 : 260, curveH = tall ? 440 : 225, tickY = tall ? 570 : (lg ? 336 : (q ? 300 : 280)), qLab = tall ? 640 : (lg ? 392 : 283), iqrTop = tall ? 690 : (lg ? 412 : 300), iqrText = tall ? 750 : (lg ? 456 : 324);
  var cdfBase = tall ? 1160 : (lg ? 680 : 480), cdfSpan = tall ? 280 : 150, noteY = tall ? 860 : (lg ? 508 : 346), barY = tall ? 940 : (lg ? 556 : 384), barH = tall ? 70 : (lg ? 52 : 46);
  var sigY = tall ? 640 : (lg ? 400 : 296), sigText = tall ? 710 : (lg ? 448 : 322);
  function sx(v) { return Lm + (v - va) / (vb - va) * (W - Lm - Rm); }
  function sy(v) { return axis - v / ym * curveH; }
  function fx(v) {
    var u = (v - a) / (b - a) * M.N, j = Math.min(M.N - 1, Math.floor(u));
    return M.f[j] + (u - j) * (M.f[j + 1] - M.f[j]);
  }
  function path(fn, N) {
    var d = "", j, xx;
    N = N || 200;
    for (j = 0; j <= N; j++) { xx = a + (b - a) * j / N; d += (j ? "L" : "M") + sx(xx).toFixed(1) + " " + fn(xx).toFixed(1); }
    return d;
  }
  xe = q ? xm : b;
  fill = "M" + sx(a) + " " + axis;
  for (i = 0; i <= 120; i++) { x = a + (xe - a) * i / 120; fill += "L" + sx(x).toFixed(1) + " " + sy(fx(x)).toFixed(1); }
  fill += "L" + sx(xe) + " " + axis + "Z";
  g += '<path d="' + fill + '" fill="var(--acc)" fill-opacity="0.2"/>';
  g += '<path class="ms-crv-curve" d="' + path(function (v) { return sy(fx(v)); }) + '" fill="none" stroke="var(--acc)" stroke-width="' + sw + '"/>';
  g += '<line x1="' + Lm + '" y1="' + axis + '" x2="' + (W - Rm) + '" y2="' + axis + '" stroke="var(--ink)"/><line x1="' + Lm + '" y1="20" x2="' + Lm + '" y2="' + axis + '" stroke="var(--ink)"/>';
  nt = S.pre === "sin" ? 6 : 8;
  for (i = 0; i <= nt; i++) {
    x = va + (vb - va) * i / nt;
    g += '<line x1="' + sx(x) + '" y1="' + axis + '" x2="' + sx(x) + '" y2="' + (axis + 5) + '" stroke="var(--ink)"/><text class="mute" x="' + sx(x) + '" y="' + tickY + '" text-anchor="middle">' + f4(x) + "</text>";
  }
  g += '<text x="' + (Lm + 6) + '" y="22" class="mute">f(x)</text>';
  if (q) {
    q1 = M.q(0.25); q3 = M.q(0.75); md = M.q(0.5);
    g += '<text class="ms-crv-f" x="' + ((sx(xm) + sx(a)) / 2) + '" y="' + sy(fx(xm) / 2) + '" text-anchor="middle">' + f4(S.p) + "</text>";
    g += '<line x1="' + sx(xm) + '" y1="' + sy(fx(xm)) + '" x2="' + sx(xm) + '" y2="' + axis + '" stroke="var(--crv-m)" stroke-width="' + sw + '"/><circle cx="' + sx(xm) + '" cy="' + sy(fx(xm)) + '" r="' + rad + '" fill="var(--crv-m)"/>';
    g += '<text class="ms-crv-m" font-weight="700" x="' + sx(xm) + '" y="' + Math.max(lg ? 40 : 24, sy(fx(xm)) - (lg ? 28 : 12)) + '" text-anchor="middle">' + lab(S.p) + " = " + f4(xm) + "</text>";
    [["Q\u2081", q1], ["m", md], ["Q\u2083", q3]].forEach(function (pair) {
      g += '<line x1="' + sx(pair[1]) + '" y1="' + axis + '" x2="' + sx(pair[1]) + '" y2="' + (axis + (lg ? 16 : 10)) + '" stroke="var(--crv-m)" stroke-width="' + thin + '"/><text class="mute" x="' + sx(pair[1]) + '" y="' + qLab + '" text-anchor="middle">' + pair[0] + "</text>";
    });
    function sf(v) { return cdfBase - v * cdfSpan; }
    g += '<line x1="' + Lm + '" y1="' + cdfBase + '" x2="' + (W - Rm) + '" y2="' + cdfBase + '" stroke="var(--ink)"/><line x1="' + Lm + '" y1="' + (cdfBase - cdfSpan - 20) + '" x2="' + Lm + '" y2="' + cdfBase + '" stroke="var(--ink)"/>';
    g += '<text x="' + (Lm + 6) + '" y="' + (cdfBase - cdfSpan - 24) + '" class="mute">F(x)</text><text class="mute" x="' + (Lm - 6) + '" y="' + (sf(1) + 4) + '" text-anchor="end">1</text><text class="mute" x="' + (Lm - 6) + '" y="' + (cdfBase + 4) + '" text-anchor="end">0</text>';
    g += '<path d="' + path(function (v) { return sf(M.Fx(v)); }) + '" fill="none" stroke="var(--acc)" stroke-width="' + sw + '"/>';
    g += '<line x1="' + sx(va) + '" y1="' + cdfBase + '" x2="' + sx(a) + '" y2="' + cdfBase + '" stroke="var(--acc)" stroke-width="' + sw + '"/><line x1="' + sx(b) + '" y1="' + sf(1) + '" x2="' + sx(vb) + '" y2="' + sf(1) + '" stroke="var(--acc)" stroke-width="' + sw + '"/>';
    g += '<line x1="' + Lm + '" y1="' + sf(S.p) + '" x2="' + sx(xm) + '" y2="' + sf(S.p) + '" stroke="var(--crv-m)" stroke-dasharray="5 4" stroke-width="' + thin + '"/>';
    g += '<line x1="' + sx(xm) + '" y1="' + sf(S.p) + '" x2="' + sx(xm) + '" y2="' + cdfBase + '" stroke="var(--crv-m)" stroke-dasharray="5 4" stroke-width="' + thin + '"/><circle cx="' + sx(xm) + '" cy="' + sf(S.p) + '" r="' + (lg ? 10 : 6) + '" fill="var(--crv-m)"/>';
    g += '<text class="ms-crv-m" x="' + (Lm + 8) + '" y="' + (sf(S.p) - (lg ? 14 : 6)) + '">F = ' + f4(S.p) + "</text>";
    g += '<path d="M' + sx(q1) + " " + iqrTop + " V" + (iqrTop + 8) + " H" + sx(q3) + " V" + iqrTop + '" fill="none" stroke="var(--crv-mu)" stroke-width="' + thin + '"/>';
    g += '<text class="ms-crv-mu" x="' + ((sx(q1) + sx(q3)) / 2) + '" y="' + iqrText + '" text-anchor="middle">IQR = ' + f4(q3 - q1) + "</text>";
  } else {
    mu = M.mu; md = M.q(0.5); sd = Math.sqrt(M.v);
    g += '<line x1="' + sx(md) + '" y1="30" x2="' + sx(md) + '" y2="' + axis + '" stroke="var(--crv-m)" stroke-width="' + thin + '" stroke-dasharray="6 4"/>';
    g += '<text class="ms-crv-m" x="' + (sx(md) + (md > mu ? 6 : -6)) + '" y="46" text-anchor="' + (md > mu ? "start" : "end") + '">median ' + f4(md) + "</text>";
    g += '<line x1="' + sx(mu) + '" y1="30" x2="' + sx(mu) + '" y2="' + axis + '" stroke="var(--crv-mu)" stroke-width="' + sw + '"/><path d="M' + sx(mu) + " " + (axis + 2) + " l-12 20 h24z\" fill=\"var(--crv-mu)\"/>";
    g += '<text class="ms-crv-mu" font-weight="700" x="' + (sx(mu) + (md > mu ? -6 : 6)) + '" y="64" text-anchor="' + (md > mu ? "end" : "start") + '">E(X) = ' + f4(mu) + "</text>";
    lft = Math.max(a, mu - sd); rgt = Math.min(b, mu + sd);
    g += '<path d="M' + sx(lft) + " " + sigY + " V" + (sigY + 8) + " H" + sx(rgt) + " V" + sigY + '" fill="none" stroke="var(--ink)" stroke-width="' + thin + '"/>';
    g += '<text x="' + sx(mu) + '" y="' + sigText + '" text-anchor="middle">\u03bc \u00b1 \u03c3:  \u03c3 = ' + f4(sd) + "  (Var = " + f4(M.v) + ")</text>";
    g += '<text class="ms-crv-note" x="' + Lm + '" y="' + noteY + '">\u03c3 = \u221aVar(X) is in the same units as X, so it can be marked on the axis. Var(X) is in squared units.</text>';
    BW = W - Lm - Rm; w1 = BW * mu * mu / M.e2;
    g += '<text x="' + Lm + '" y="' + (barY - 16) + '" font-size="' + (lg ? 30 : 16) + '">E(X\u00b2) = \u03bc\u00b2 + Var</text>';
    g += '<rect x="' + Lm + '" y="' + barY + '" width="' + w1 + '" height="' + barH + '" fill="var(--acc)" opacity="0.85"/><rect x="' + (Lm + w1) + '" y="' + barY + '" width="' + (BW - w1) + '" height="' + barH + '" fill="var(--crv-mu)" opacity="0.9"/>';
    g += '<text class="ms-crv-w" font-weight="700" x="' + (Lm + w1 / 2) + '" y="' + (barY + barH / 2 + 6) + '" text-anchor="middle">\u03bc\u00b2 = ' + f4(mu * mu) + "</text>";
    if (BW - w1 > 90) g += '<text class="ms-crv-w" font-weight="700" x="' + (Lm + w1 + (BW - w1) / 2) + '" y="' + (barY + barH / 2 + 6) + '" text-anchor="middle">Var = ' + f4(M.v) + "</text>";
    g += '<text class="ms-crv-note" x="' + Lm + '" y="' + (barY + barH + 28) + '">Whole bar = E(X\u00b2) = ' + f4(M.e2) + ". The greater the spread, the larger the pink part.</text>";
  }
  g += '<line x1="' + sx(a) + '" y1="' + sy(fx(a)) + '" x2="' + sx(a) + '" y2="' + axis + '" stroke="var(--ink)" stroke-dasharray="3 3"/>';
  g += '<line x1="' + sx(b) + '" y1="' + sy(fx(b)) + '" x2="' + sx(b) + '" y2="' + axis + '" stroke="var(--ink)" stroke-dasharray="3 3"/>';
  g += '<text class="ms-crv-note" x="' + (sx(a) + 5) + '" y="' + (lg ? axis + 20 : axis - 8) + '">lower limit ' + f4(a) + '</text><text class="ms-crv-note" x="' + (sx(b) - 5) + '" y="' + (lg ? axis + 20 : axis - 8) + '" text-anchor="end">upper limit ' + f4(b) + "</text>";
  lo = f4(a); hi = q ? f4(xm) : f4(b); iw = Math.max(lo.length, hi.length) * (lg ? 16 : 7) + 4; iy = tall ? 1280 : (lg ? 740 : 514);
  g += '<text class="ms-crv-area" x="' + Lm + '" y="' + (iy + 6) + '" font-size="' + (lg ? 40 : 28) + '">\u222b</text>';
  g += '<text class="ms-crv-area" x="' + (Lm + (lg ? 28 : 14)) + '" y="' + (iy - (lg ? 16 : 8)) + '" font-size="' + (lg ? 22 : 12) + '">' + hi + '</text><text class="ms-crv-area" x="' + (Lm + (lg ? 28 : 14)) + '" y="' + (iy + (lg ? 22 : 12)) + '" font-size="' + (lg ? 22 : 12) + '">' + lo + "</text>";
  g += '<text class="ms-crv-area" x="' + (Lm + (lg ? 36 : 18) + iw) + '" y="' + (iy + 4) + '" font-size="' + (lg ? 28 : 16) + '">f(x) dx = ' + (q ? f4(S.p) : "1") + "  (" + (q ? "shaded area" : "total area") + ")</text>";
  return g;
}
function secOf(node) {
  var s = node.closest("[data-section]") || node.closest("[data-sec]");
  if (!s) return "";
  return s.getAttribute("data-section") || s.getAttribute("data-sec") || "";
}
function modeOf(node, sec) {
  var m = node.getAttribute("data-mode");
  if (m === "e" || m === "4.3") return "e";
  if (m === "q" || m === "4.2") return "q";
  return sec === "S2-4.3" ? "e" : "q";
}
function trimShow(box) {
  box.querySelectorAll("article.practice-card").forEach(function (card) {
    if (SHOW[card.getAttribute("data-task")]) return;
    card.querySelectorAll("button").forEach(function (b) {
      if (b.textContent === "Show on the widget") b.hidden = true;
    });
  });
}
function mount(host) {
  var sec = secOf(host);
  var S = stateFor("pow", modeOf(host, sec));
  S.src = "Illustration";
  S.edited = false;
  var M = model(S);
  var example = null;
  function snap() { return { pre: S.pre, n: S.n, a: S.a, b: S.b, c: S.c, p: S.p, A: S.A, B: S.B, src: S.src }; }
  example = snap();
  host.classList.add("ms-ch6");
  var head = el("div", "ms-ch6-h");
  var modes = el("div", "ms-crv-modes");
  var bq = btn("4.2 Median and percentiles", function () { setMode("q"); });
  var be = btn("4.3 Expectation and variance", function () { setMode("e"); });
  bq.setAttribute("aria-label", "4.2 Median and percentiles");
  be.setAttribute("aria-label", "4.3 Expectation and variance");
  modes.appendChild(bq);
  modes.appendChild(be);
  head.appendChild(el("span", "ms-crv-title", "Continuous random variables: median, quartiles, E(X), Var(X)"));
  head.appendChild(modes);
  var pres = el("div", "ms-crv-pres");
  pres.setAttribute("role", "group");
  pres.setAttribute("aria-label", "Probability density function");
  var presBtns = {};
  META.forEach(function (row) {
    if (row[0] === "t46") pres.appendChild(el("span", "ms-crv-tb", "Textbook examples:"));
    var b = el("button", "ms-crv-pre");
    b.type = "button";
    b.setAttribute("data-pre", row[0]);
    b.setAttribute("aria-label", row[1]);
    b.appendChild(el("span", "ms-crv-pname", row[1]));
    b.appendChild(el("span", "ms-crv-src", "Source: " + row[2]));
    b.addEventListener("click", function () { applyPreset(row[0]); });
    pres.appendChild(b);
    presBtns[row[0]] = b;
  });
  var grid = el("div", "ms-crv-grid");
  var card1 = el("div", "ms-ch6-card ms-ch6-plotcard");
  var svg = root.document.createElementNS(SVG_NS, "svg");
  svg.setAttribute("class", "ms-crv-svg");
  svg.setAttribute("viewBox", "0 0 760 540");
  svg.setAttribute("role", "img");
  svg.setAttribute("aria-label", "Graphs of the pdf and cdf");
  var ctl = el("div", "ms-crv-ctl");
  var hint = el("p", "ms-crv-hint");
  card1.appendChild(svg);
  card1.appendChild(ctl);
  card1.appendChild(hint);
  var card2 = el("div", "ms-ch6-card");
  var stepBtns = el("div", "ms-crv-stepbtns");
  var next = btn("Next step", function () { S.step++; render(); });
  var all = btn("Show all", function () { S.step = 99; render(); });
  var rst = btn("Hide solution", function () { S.step = 0; render(); });
  stepBtns.appendChild(next);
  stepBtns.appendChild(all);
  stepBtns.appendChild(rst);
  var ol = el("ol", "ms-crv-steps");
  var extra = el("div", "ms-crv-extra");
  card2.appendChild(stepBtns);
  card2.appendChild(ol);
  card2.appendChild(extra);
  grid.appendChild(card1);
  grid.appendChild(card2);
  var reset = btn("Reset to example", function () { restore(); });
  reset.className = "ms-crv-reset";
  var qs = el("details", "ms-crv-qs");
  host.appendChild(head);
  host.appendChild(pres);
  host.appendChild(reset);
  host.appendChild(grid);
  host.appendChild(qs);
  var aIn = null, bIn = null, down = false;
  function paintExtra(show) {
    if (!show) { extra.replaceChildren(); aIn = null; bIn = null; return; }
    if (aIn && extra.contains(aIn)) {
      if (root.document.activeElement !== aIn) aIn.value = String(S.A);
      if (root.document.activeElement !== bIn) bIn.value = String(S.B);
      return;
    }
    extra.replaceChildren();
    var row = el("div", "ms-crv-ab");
    function num(name, get, set) {
      var lab = el("label", "");
      lab.appendChild(el("span", "ms-crv-k", name));
      var input = root.document.createElement("input");
      input.type = "number";
      input.step = "1";
      input.className = "ms-crv-num";
      input.value = String(get());
      input.setAttribute("aria-label", name);
      input.addEventListener("input", function () {
        set(+input.value || 0);
        S.edited = true;
        render();
      });
      lab.appendChild(input);
      row.appendChild(lab);
      return input;
    }
    aIn = num("a", function () { return S.A; }, function (v) { S.A = v; });
    bIn = num("b", function () { return S.B; }, function (v) { S.B = v; });
    extra.appendChild(row);
  }
  function paintControls() {
    ctl.replaceChildren();
    controlsOf(S.pre).forEach(function (k) {
      var spec = rng(S, k);
      var lab = el("label", "");
      lab.appendChild(el("span", "ms-crv-k", spec[0]));
      var input = root.document.createElement("input");
      input.type = "range";
      input.min = String(spec[1]);
      input.max = String(spec[2]);
      input.step = String(spec[3]);
      input.value = String(S[k]);
      input.setAttribute("data-k", k);
      input.setAttribute("aria-label", spec[0]);
      var val = el("b", "ms-crv-val", f4(S[k]));
      input.addEventListener("input", function () {
        S[k] = +input.value;
        if (S.b - S.a < 0.4) { if (k === "a") S.a = S.b - 0.4; else S.b = S.a + 0.4; }
        S.edited = true;
        M = model(S);
        if (Math.abs(+input.value - S[k]) > 1e-9) paintControls();
        else val.textContent = f4(S[k]);
        render();
      });
      lab.appendChild(input);
      lab.appendChild(val);
      ctl.appendChild(lab);
    });
    if (S.mode !== "q") return;
    var labp = el("label", "");
    labp.appendChild(el("span", "ms-crv-k", "p"));
    var ps = root.document.createElement("input");
    ps.type = "range";
    ps.min = "0.01";
    ps.max = "0.99";
    ps.step = "0.01";
    ps.value = String(S.p);
    ps.setAttribute("data-k", "p");
    ps.setAttribute("aria-label", "p");
    var pv = el("b", "ms-crv-val", f4(S.p));
    ps.addEventListener("input", function () { setP(+ps.value); });
    labp.appendChild(ps);
    labp.appendChild(pv);
    ctl.appendChild(labp);
    var snaps = el("div", "ms-crv-snaps");
    [["0.25", "Q\u2081"], ["0.5", "Median"], ["0.75", "Q\u2083"]].forEach(function (pair) {
      snaps.appendChild(btn(pair[1], function () { setP(+pair[0]); }));
    });
    ctl.appendChild(snaps);
  }
  function setP(p) {
    S.p = Math.min(0.99, Math.max(0.01, p));
    S.edited = true;
    var ps = ctl.querySelector('[data-k="p"]');
    if (ps) { ps.value = String(S.p); ps.nextElementSibling.textContent = f4(S.p); }
    render();
  }
  function setMode(m) {
    S.mode = m;
    S.step = 0;
    paintControls();
    render();
  }
  function applyPreset(key) {
    S.pre = key;
    S.a = DEF[key][0];
    S.b = DEF[key][1];
    S.step = 0;
    S.edited = false;
    S.src = srcOf(key);
    example = snap();
    M = model(S);
    paintControls();
    render();
  }
  function restore() {
    S.pre = example.pre; S.n = example.n; S.a = example.a; S.b = example.b; S.c = example.c; S.p = example.p; S.A = example.A; S.B = example.B; S.src = example.src;
    S.edited = false;
    S.step = 0;
    M = model(S);
    paintControls();
    render();
  }
  function showTask(id) {
    var spec = SHOW[id];
    if (!spec) return;
    S.pre = spec.pre;
    S.n = spec.n;
    S.a = spec.a;
    S.b = spec.b;
    if (spec.c != null) S.c = spec.c;
    if (spec.p != null) S.p = spec.p;
    if (spec.mode) S.mode = spec.mode;
    S.step = 0;
    S.edited = false;
    S.src = id;
    example = snap();
    M = model(S);
    paintControls();
    render();
  }
  function render() {
    var st = steps(S, M), shown = S.present ? st.length : Math.min(S.step, st.length), i;
    ol.innerHTML = shown ? st.slice(0, shown).map(function (s, j) { return '<li class="' + (j === shown - 1 ? "new" : "") + '">' + powSup(s) + "</li>"; }).join("") : '<span class="empty">Solution hidden. Students attempt it first.</span>';
    next.disabled = shown >= st.length;
    stepBtns.hidden = !!S.present;
    paintExtra(S.mode === "e" && shown >= 6);
    var lg = root.matchMedia("(max-width: 599px)").matches;
    var tall = lg && !!S.present;
    svg.classList.toggle("ms-crv-lg", lg);
    svg.setAttribute("viewBox", "0 0 760 " + (tall ? 1360 : lg ? 800 : 540));
    svg.setAttribute("preserveAspectRatio", "xMidYMid meet");
    svg.innerHTML = svgMarkup(S, M, lg, tall);
    hint.textContent = S.mode === "q" ? "Drag the line on the upper graph or change p: the area to the left of the line equals p." : "The pink triangle is the balance point: the shape balances when the pivot is at E(X).";
    bq.setAttribute("aria-pressed", S.mode === "q" ? "true" : "false");
    be.setAttribute("aria-pressed", S.mode === "e" ? "true" : "false");
    for (i = 0; i < META.length; i++) presBtns[META[i][0]].setAttribute("aria-pressed", !S.edited && S.pre === META[i][0] && S.src === META[i][2] ? "true" : "false");
    reset.hidden = !S.edited;
    ctl.querySelectorAll("input[data-k]").forEach(function (input) {
      if (root.document.activeElement === input) return;
      var k = input.getAttribute("data-k"), val = k === "p" ? S.p : S[k];
      input.value = String(val);
      if (input.nextElementSibling) input.nextElementSibling.textContent = f4(+val);
    });
    host.setAttribute("data-ready", "1");
    host.setAttribute("data-mode", S.mode);
    host.setAttribute("data-pre", S.pre);
    host.setAttribute("data-k", f4(M.k));
    host.setAttribute("data-mu", f4(M.mu));
    host.setAttribute("data-var", f4(M.v));
    host.setAttribute("data-p", String(Math.round(S.p * 1000) / 1000));
    host.setAttribute("data-n", String(S.n));
    host.setAttribute("data-a", String(S.a));
    host.setAttribute("data-b", String(S.b));
    host.setAttribute("data-edited", S.edited ? "1" : "0");
    host.setAttribute("data-source", S.src || "");
    host.setAttribute("data-steps", String(shown));
    host.setAttribute("data-step-total", String(st.length));
    host.setAttribute("data-readout", S.mode === "q" ? lab(S.p) + " = " + f4(M.q(S.p)) : "E(X) = " + f4(M.mu));
    host.setAttribute("data-curve", curveKey(M));
  }
  function vxOf(clientX) {
    var r = svg.getBoundingClientRect(), s, off;
    if (!r.width || !r.height) return 0;
    var vb = svg.viewBox.baseVal, vw = vb && vb.width ? vb.width : 760, vh = vb && vb.height ? vb.height : 540;
    s = Math.min(r.width / vw, r.height / vh);
    off = (r.width - vw * s) / 2;
    return (clientX - r.left - off) / s;
  }
  function move(e) {
    if (!down || S.mode !== "q") return;
    var view = VIEW[S.pre], x = view[0] + (vxOf(e.clientX) - 50) / 690 * (view[1] - view[0]);
    setP(M.Fx(Math.min(M.b, Math.max(M.a, x))));
  }
  svg.addEventListener("pointerdown", function (e) {
    if (S.mode !== "q" || e.button) return;
    down = true;
    try { svg.setPointerCapture(e.pointerId); } catch (err) {}
    move(e);
    e.preventDefault();
  });
  svg.addEventListener("pointermove", move);
  svg.addEventListener("pointerup", function () { down = false; });
  svg.addEventListener("pointercancel", function () { down = false; });
  host.tabIndex = 0;
  host.addEventListener("keydown", function (e) {
    if (!e.target || e.target.tagName === "INPUT" || S.present) return;
    if (e.key === "ArrowRight") { S.step++; render(); }
    else if (e.key === "ArrowLeft") { S.step = 0; render(); }
  });
  paintControls();
  render();
  var mq = root.matchMedia("(max-width: 599px)");
  if (mq.addEventListener) mq.addEventListener("change", function () { render(); });
  if (root.msWidget && root.msWidget.armPresent) {
    root.msWidget.armPresent(host, { onChange: function (open) { S.present = !!open; render(); } });
  }
  if (root.msQBlock && root.msQBlock.mount && QUESTIONS[sec]) {
    root.msQBlock.mount(qs, sec, QUESTIONS[sec], function (id) { showTask(id); });
    var watch = new MutationObserver(function () { trimShow(qs); });
    watch.observe(qs, { childList: true, subtree: true });
  }
}
function register() {
  if (!root.msGraph || !root.msWidget || !root.msWidget.kinds) { setTimeout(register, 30); return; }
  var W = root.msWidget;
  if (W.kinds.__crv) { if (W.scan) W.scan(root.document); return; }
  W.kinds.__crv = true;
  W.kinds["crv-board"] = function (node) {
    if (!node || node.getAttribute("data-mounted") === "1" || !node.isConnected) return null;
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
