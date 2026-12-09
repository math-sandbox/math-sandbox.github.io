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
  "S2-4.2": ["S2-4.2-PP-9709-71-ON15-Q4", "S2-4.2-PP-9709-73-MJ15-Q7"],
  "S2-4.3": ["S2-4.3-PP-9709-71-ON16-Q6ii"]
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
function tx(s) {
  s = String(s)
    .replace(/\u2212/g, "-").replace(/\u00d7/g, "\\times ").replace(/\u00b2/g, "^{2}").replace(/\u00b3/g, "^{3}")
    .replace(/\u2074/g, "^{4}").replace(/\u2075/g, "^{5}").replace(/\u00b7/g, "\\cdot ").replace(/\u2264/g, "\\le ")
    .replace(/</g, "\\lt ").replace(/\u2265/g, "\\ge ").replace(/\u2248/g, "\\approx ")
    .replace(/\u221a\s*([0-9.]+)/g, "\\sqrt{$1}").replace(/\u03c3/g, "\\sigma ").replace(/\u03bc/g, "\\mu ")
    .replace(/\u2081/g, "_{1}").replace(/\u2083/g, "_{3}").replace(/\u222b/g, "\\int ")
    .replace(/\^(\u2212?-?[A-Za-z0-9.]+)/g, "^{$1}");
  var slash = s.split(/\s\/\s/);
  if (slash.length === 2) return "\\dfrac{" + slash[0].trim() + "}{" + slash[1].trim() + "}";
  return s.replace(/(\d+)\s+(\d+)\/(\d+)/g, "$1\\tfrac{$2}{$3}").replace(/(\d+)\/(\d+)/g, "\\tfrac{$1}{$2}").replace(/\[/g, "\\left[").replace(/\]/g, "\\right]");
}
function proseHeavy(s) {
  return /\b(Since|Hence|area|from|the|lower|limit|up|Integrate|apply|Solve|using|relevant|piece|Lower|quartile|upper|Interquartile|range|Weighted|average|each|weighted|balance|point|graph|same|integral|place|variance|Compare|Almost|equal|distribution|close|symmetrical|Mean|median|positive|negative|skew|long|tail|Linear|change|does|not|affect|Key|Point|Here|multiply|term|Extension|statement|true|taxi|Average|means|calculate|compare|defined|parts|within|limits|needed|keep|exact|fraction|least|before|squaring|peak|otherwise|This|with|yet|Var is)\b/.test(s);
}
function mathWrap(plain) {
  var s = String(plain), tail = "", cut = s.match(/;\s*0 otherwise\s*$/);
  if (cut) { tail = s.slice(cut.index); s = s.slice(0, cut.index); }
  if (!s.trim()) return plain;
  if (!/[=∫^≤≥√₀-₉²³⁴⁵/]|\\int|_\{/.test(s)) return s + tail;
  if (proseHeavy(s)) {
    var out = s.replace(/\u222b(?:_\{[^}]*\}\^\{[^}]*\})?[^.;]*?(?:dx|dt)/g, function (bit) { return "\\(" + tx(bit) + "\\)"; });
    if (out === s) out = s.replace(/(Var\([^)]*\)|[FfEekKMmQqx](?:\([^)]*\))?(?:\^[\u2212\-0-9A-Za-z.]+)?)\s*=\s*[^:,]+/g, function (bit) {
      return eqLines(tx(bit.trim()));
    });
    return out + tail;
  }
  return eqLines(tx(s)) + tail;
}
function eqLines(tex) {
  var s = String(tex), dom = s.match(/,\s*(0\s*\\le[\s\S]*)$/), rest = "", html, parts, i;
  if (dom) { rest = dom[1]; s = s.slice(0, dom.index); }
  parts = s.split("=");
  if (parts.length < 2) html = "\\(" + s + "\\)";
  else {
    html = "\\(" + parts[0].trim() + " = " + parts[1].trim() + "\\)";
    for (i = 2; i < parts.length; i++) html += "<br>\\(= " + parts[i].trim() + "\\)";
  }
  if (rest) html += "<br>\\(" + rest.trim() + "\\)";
  return html;
}
function stepHtml(s) {
  var t = String(s).replace(/<sub>([^<]*)<\/sub><sup>([^<]*)<\/sup>/g, "_{$1}^{$2}");
  return t.split("<br>").map(function (part) {
    var bits = part.split(/(<span class="(?:res|small)">|<\/span>)/), inRes = false, inSmall = false, out = "";
    bits.forEach(function (b) {
      if (b === '<span class="res">') { inRes = true; out += b; return; }
      if (b === '<span class="small">') { inSmall = true; out += b; return; }
      if (b === "</span>") { inRes = false; inSmall = false; out += b; return; }
      if (inSmall) { out += b; return; }
      if (inRes) {
        if (/[∫^/]|_\{/.test(b)) out += "\\(" + tx(b) + "\\)";
        else if (/[A-Za-z]{8,}/.test(b)) out += b.replace(/=\s*.+$/, function (eq) { return "\\(" + tx(eq) + "\\)"; });
        else out += b;
        return;
      }
      out += mathWrap(b);
    });
    return out;
  }).join("<br>");
}
var KEY_Q = '<p><b>Theory 4.2: pdf, cdf, median and percentiles</b></p>'
  + '<p><b>pdf.</b> \\(f(x)\\ge 0\\) and the total area under \\(f\\) is 1: \\(\\displaystyle\\int_{a}^{b} f(x)\\,dx=1\\). The probability \\(P(c\\lt X\\lt d)\\) is the area under \\(f\\) between \\(c\\) and \\(d\\). For a continuous variable \\(P(X=c)=0\\), so \\(\\lt\\) and \\(\\le\\) give the same answer.</p>'
  + '<p><b>cdf.</b> \\(F(x)=P(X\\le x)=\\displaystyle\\int_{a}^{x} f(t)\\,dt\\): the area from the <i>lower limit a</i> (not necessarily 0) up to \\(x\\). \\(F\\) rises from 0 to 1 and \\(f(x)=F\'(x)\\).</p>'
  + '<div class="ms-crv-box"><b>Median m:</b> \\(F(m)=0.5\\), i.e. \\(\\displaystyle\\int_{a}^{m} f(x)\\,dx=0.5\\).<br><b>Quartiles:</b> \\(F(Q_{1})=0.25\\) and \\(F(Q_{3})=0.75\\). Interquartile range \\(=Q_{3}-Q_{1}\\).<br><b>Percentiles:</b> the \\(p\\)-th percentile is the value \\(x\\) with \\(F(x)=p/100\\).</div>'
  + '<p><b>Method.</b> (1) Find \\(k\\) from \\(\\int f=1\\). (2) Integrate from the lower limit to get \\(F(x)\\). (3) Set \\(F(x)=0.5\\), \\(0.25\\) or \\(0.75\\) and solve. (4) Check the answer lies between the lower and upper limits. For a piecewise pdf, use the piece in which \\(F\\) reaches that value.</p>';
var KEY_E = '<p><b>Theory 4.3: expectation and variance</b></p>'
  + '<p><b>Expectation \\(\\mu=E(X)\\).</b> Each value \\(x\\) is weighted by how likely it is: \\(E(X)=\\displaystyle\\int_{a}^{b} x f(x)\\,dx\\). This is the continuous version of the discrete mean \\(\\sum x\\cdot p\\), with \\(f(x)\\,dx\\) in the role of the probability. Geometrically it is the balance point of the shape under \\(f\\) (the pink triangle).</p>'
  + '<p><b>Piecewise pdf.</b> Multiply each part of \\(f(x)\\) by \\(x\\) (or \\(x^{2}\\)) and integrate each part within its own limits, then add the results. See the textbook example 4.7 (taxi).</p>'
  + '<p><b>Key Point 4.5.</b> \\(E(X)=\\displaystyle\\int_{-\\infty}^{\\infty} x f(x)\\,dx\\) and \\(\\mathrm{Var}(X)=\\int x^{2} f(x)\\,dx-\\{\\int x f(x)\\,dx\\}^{2}\\). Outside the stated interval \\(f(x)=0\\), so the limits reduce to the interval itself.</p>'
  + '<p><b>Expectation of a function.</b> \\(E(g(X))=\\int g(x) f(x)\\,dx\\). So \\(E(X^{2})=\\int x^{2} f(x)\\,dx\\). Careful: \\(E(X^{2})\\ne [E(X)]^{2}\\). They differ by exactly \\(\\mathrm{Var}(X)\\).</p>'
  + '<div class="ms-crv-box"><b>Variance:</b> \\(\\mathrm{Var}(X)=E[(X-\\mu)^{2}]=\\int (x-\\mu)^{2} f(x)\\,dx=E(X^{2})-[E(X)]^{2}\\).<br>Standard deviation \\(\\sigma=\\sqrt{\\mathrm{Var}(X)}\\).</div>'
  + '<p><b>Meaning.</b> \\(\\mathrm{Var}(X)\\) is the mean squared distance from \\(\\mu\\). Squaring stops positive and negative distances cancelling and makes big deviations count more. The units are squared (cm² if \\(X\\) is in cm), so \\(\\sigma\\) is used when you need a size in the original units. \\(\\mathrm{Var}(X)\\ge 0\\) always: a negative answer means an error in \\(E(X^{2})\\) or \\(\\mu^{2}\\).</p>'
  + '<p><b>Why \\(E(X^{2})-\\mu^{2}\\)?</b> \\((x-\\mu)^{2}=x^{2}-2\\mu x+\\mu^{2}\\), so \\(E[(X-\\mu)^{2}]=E(X^{2})-2\\mu\\cdot\\mu+\\mu^{2}=E(X^{2})-\\mu^{2}\\). In the bar chart \\(E(X^{2})\\) is split into \\(\\mu^{2}\\) (blue) and \\(\\mathrm{Var}(X)\\) (pink).</p>'
  + '<p><b>Linear change.</b> \\(E(aX+b)=aE(X)+b\\) and \\(\\mathrm{Var}(aX+b)=a^{2}\\mathrm{Var}(X)\\). Adding \\(b\\) shifts the graph and leaves the spread unchanged. Multiplying by \\(a\\) stretches the spread by \\(\\lvert a\\rvert\\), so the variance by \\(a^{2}\\).</p>'
  + '<p><b>Mean and median.</b> Symmetric pdf: mean = median. A long right tail pulls the mean above the median (positive skew), a long left tail pulls it below (negative skew). Try the triangular pdf and move the peak.</p>'
  + '<p><b>Common errors.</b> Giving \\(E(X^{2})\\) as the variance; forgetting to square \\(\\mu\\); using limits 0 to \\(\\infty\\) instead of \\(a\\) to \\(b\\); not finding \\(k\\) first.</p>';
function svgMarkup(S, M, lg) {
  var W = 760, Lm = 56, Rm = 16, sw = lg ? 7 : 2.5, thin = lg ? 4 : 1.6, rad = lg ? 11 : 6;
  var a = M.a, b = M.b, view = VIEW[S.pre], va = view[0], vb = view[1], ym = M.fmax * 1.18, q = S.mode === "q";
  var xm = M.q(S.p), g = "", i, x, xe, fill, q1, q3, md, mu, sd, lft, rgt, BW, w1, lo, hi;
  var axis = lg ? 700 : 250, curveH = lg ? 660 : 198, nt = S.pre === "sin" ? 6 : 8;
  function sx(v) { return Lm + (v - va) / (vb - va) * (W - Lm - Rm); }
  function sy(v) { return axis - v / ym * curveH; }
  function fx(v) {
    var u = (v - a) / (b - a) * M.N, j = Math.min(M.N - 1, Math.floor(u));
    return M.f[j] + (u - j) * (M.f[j + 1] - M.f[j]);
  }
  function path(fn, N) {
    var d = "", j, xx;
    N = N || 180;
    for (j = 0; j <= N; j++) { xx = a + (b - a) * j / N; d += (j ? "L" : "M") + sx(xx).toFixed(1) + " " + fn(xx).toFixed(1); }
    return d;
  }
  function esc(s) { return String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;"); }
  function note(x, y, w, h, t, cls) {
    return '<foreignObject x="' + x + '" y="' + y + '" width="' + w + '" height="' + h + '"><div class="' + (cls || "ms-crv-note") + '" xmlns="http://www.w3.org/1999/xhtml">' + esc(t) + "</div></foreignObject>";
  }
  xe = q ? xm : b;
  fill = "M" + sx(a).toFixed(1) + " " + axis;
  for (i = 0; i <= 100; i++) { x = a + (xe - a) * i / 100; fill += "L" + sx(x).toFixed(1) + " " + sy(fx(x)).toFixed(1); }
  fill += "L" + sx(xe).toFixed(1) + " " + axis + "Z";
  g += '<path d="' + fill + '" fill="var(--acc)" fill-opacity="0.2"/>';
  g += '<path class="ms-crv-curve" d="' + path(function (v) { return sy(fx(v)); }) + '" fill="none" stroke="var(--acc)" stroke-width="' + sw + '"/>';
  g += '<line x1="' + Lm + '" y1="' + axis + '" x2="' + (W - Rm) + '" y2="' + axis + '" stroke="var(--ink)"/>';
  g += '<line x1="' + Lm + '" y1="16" x2="' + Lm + '" y2="' + axis + '" stroke="var(--ink)"/>';
  g += '<text class="mute" x="' + (Lm + 8) + '" y="30">f(x)</text>';
  var tickY = axis + (lg ? 56 : 20);
  for (i = 0; i <= nt; i++) {
    x = va + (vb - va) * i / nt;
    g += '<line x1="' + sx(x).toFixed(1) + '" y1="' + axis + '" x2="' + sx(x).toFixed(1) + '" y2="' + (axis + 6) + '" stroke="var(--ink)"/>';
    g += '<text class="mute" x="' + sx(x).toFixed(1) + '" y="' + tickY + '" text-anchor="middle">' + f4(x) + "</text>";
  }
  g += '<line x1="' + sx(a).toFixed(1) + '" y1="' + sy(fx(a)).toFixed(1) + '" x2="' + sx(a).toFixed(1) + '" y2="' + axis + '" stroke="var(--ink)" stroke-dasharray="3 3"/>';
  g += '<line x1="' + sx(b).toFixed(1) + '" y1="' + sy(fx(b)).toFixed(1) + '" x2="' + sx(b).toFixed(1) + '" y2="' + axis + '" stroke="var(--ink)" stroke-dasharray="3 3"/>';
  function limitLine(y) {
    g += '<text class="ms-crv-limlab" x="' + (Lm + 2) + '" y="' + y + '">lower limit ' + f4(a) + "</text>";
    g += '<text class="ms-crv-limlab" x="' + (W - Rm - 2) + '" y="' + y + '" text-anchor="end">upper limit ' + f4(b) + "</text>";
  }
  var limY = tickY + (lg ? 52 : 40);
  if (lg) limitLine(limY);
  var below = lg ? limY + 16 : tickY + 8;
  if (q) {
    q1 = M.q(0.25); q3 = M.q(0.75); md = M.q(0.5);
    var side = Math.abs(sx(b) - sx(xm)) < Math.abs(sx(xm) - sx(a)) + 30 ? -1 : 1;
    var lx = sx(xm) + side * (lg ? 16 : 9);
    var ly = Math.max(lg ? 52 : 26, sy(fx(xm)) - (lg ? 18 : 12));
    g += '<text class="ms-crv-f" x="' + ((sx(a) + sx(xm)) / 2).toFixed(1) + '" y="' + Math.max(36, sy(fx(xm) / 2)).toFixed(1) + '" text-anchor="middle">' + f4(S.p) + "</text>";
    g += '<line x1="' + sx(xm).toFixed(1) + '" y1="' + sy(fx(xm)).toFixed(1) + '" x2="' + sx(xm).toFixed(1) + '" y2="' + axis + '" stroke="var(--crv-m)" stroke-width="' + sw + '"/>';
    g += '<circle cx="' + sx(xm).toFixed(1) + '" cy="' + sy(fx(xm)).toFixed(1) + '" r="' + rad + '" fill="var(--crv-m)"/>';
    g += '<text class="ms-crv-m ms-crv-b" x="' + lx.toFixed(1) + '" y="' + ly.toFixed(1) + '" text-anchor="' + (side > 0 ? "start" : "end") + '">' + lab(S.p) + " = " + f4(xm) + "</text>";
    var marks = [["Q\u2081", q1], ["m", md], ["Q\u2083", q3]];
    var read = "Q\u2081 = " + f4(q1) + "    m = " + f4(md) + "    Q\u2083 = " + f4(q3) + "    IQR = " + f4(q3 - q1);
    marks.forEach(function (pair) {
      g += '<line x1="' + sx(pair[1]).toFixed(1) + '" y1="' + axis + '" x2="' + sx(pair[1]).toFixed(1) + '" y2="' + (axis + (lg ? 16 : 10)) + '" stroke="var(--crv-m)" stroke-width="' + thin + '"/>';
    });
    var qBottom, cdfSpan, cdfBase;
    if (lg) {
      g += note(Lm, below, W - Lm - Rm, 108, read, "ms-crv-read");
      qBottom = below + 108;
      cdfSpan = 660;
      cdfBase = qBottom + 36 + cdfSpan;
    } else {
      var crowded = Math.abs(sx(q3) - sx(q1)) < 180;
      var qY = below + 28;
      marks.forEach(function (pair, idx) {
        var yy = qY + (crowded ? idx * 28 : 0);
        g += '<text class="mute" x="' + sx(pair[1]).toFixed(1) + '" y="' + yy + '" text-anchor="middle">' + pair[0] + "</text>";
      });
      qBottom = qY + (crowded ? 56 : 8);
      var iqrY = qBottom + 14;
      g += '<path d="M' + sx(q1).toFixed(1) + " " + iqrY + " V" + (iqrY + 10) + " H" + sx(q3).toFixed(1) + " V" + iqrY + '" fill="none" stroke="var(--crv-mu)" stroke-width="' + thin + '"/>';
      g += '<text class="ms-crv-mu" x="' + ((sx(q1) + sx(q3)) / 2).toFixed(1) + '" y="' + (iqrY + 40) + '" text-anchor="middle">IQR = ' + f4(q3 - q1) + "</text>";
      qBottom = iqrY + 44;
      limitLine(qBottom + 32);
      cdfSpan = 110;
      cdfBase = qBottom + 96 + cdfSpan;
    }
    function sf(v) { return cdfBase - v * cdfSpan; }
    g += '<line x1="' + Lm + '" y1="' + cdfBase + '" x2="' + (W - Rm) + '" y2="' + cdfBase + '" stroke="var(--ink)"/>';
    g += '<line x1="' + Lm + '" y1="' + (cdfBase - cdfSpan - 14) + '" x2="' + Lm + '" y2="' + cdfBase + '" stroke="var(--ink)"/>';
    g += '<text class="mute" x="' + (Lm + 8) + '" y="' + (cdfBase - cdfSpan - 20) + '">F(x)</text>';
    g += '<text class="mute" x="' + (Lm - 8) + '" y="' + (sf(1) + 4) + '" text-anchor="end">1</text>';
    g += '<text class="mute" x="' + (Lm - 8) + '" y="' + (cdfBase + (lg ? 28 : 14)) + '" text-anchor="end">0</text>';
    g += '<path d="' + path(function (v) { return sf(M.Fx(v)); }) + '" fill="none" stroke="var(--acc)" stroke-width="' + sw + '"/>';
    g += '<line x1="' + sx(Math.max(va, a)).toFixed(1) + '" y1="' + cdfBase + '" x2="' + sx(a).toFixed(1) + '" y2="' + cdfBase + '" stroke="var(--acc)" stroke-width="' + sw + '"/>';
    g += '<line x1="' + sx(b).toFixed(1) + '" y1="' + sf(1) + '" x2="' + sx(Math.min(vb, b + (vb - va) * 0.02)).toFixed(1) + '" y2="' + sf(1) + '" stroke="var(--acc)" stroke-width="' + sw + '"/>';
    g += '<line x1="' + Lm + '" y1="' + sf(S.p).toFixed(1) + '" x2="' + sx(xm).toFixed(1) + '" y2="' + sf(S.p).toFixed(1) + '" stroke="var(--crv-m)" stroke-dasharray="5 4" stroke-width="' + thin + '"/>';
    g += '<line x1="' + sx(xm).toFixed(1) + '" y1="' + sf(S.p).toFixed(1) + '" x2="' + sx(xm).toFixed(1) + '" y2="' + cdfBase + '" stroke="var(--crv-m)" stroke-dasharray="5 4" stroke-width="' + thin + '"/>';
    g += '<circle cx="' + sx(xm).toFixed(1) + '" cy="' + sf(S.p).toFixed(1) + '" r="' + (lg ? 9 : 5) + '" fill="var(--crv-m)"/>';
    g += '<text class="ms-crv-m" x="' + (Lm + 12) + '" y="' + (sf(S.p) - (lg ? 12 : 6)).toFixed(1) + '">F = ' + f4(S.p) + "</text>";
    below = cdfBase + (lg ? 40 : 26);
  } else {
    if (!lg) { limitLine(limY); below = limY + 24; }
    mu = M.mu; md = M.q(0.5); sd = Math.sqrt(Math.max(0, M.v));
    var medSide = md >= mu ? 1 : -1;
    g += '<line x1="' + sx(md).toFixed(1) + '" y1="34" x2="' + sx(md).toFixed(1) + '" y2="' + axis + '" stroke="var(--crv-m)" stroke-width="' + thin + '" stroke-dasharray="6 4"/>';
    g += '<text class="ms-crv-m" x="' + (sx(md) + medSide * (lg ? 18 : 10)).toFixed(1) + '" y="' + (lg ? 64 : 46) + '" text-anchor="' + (medSide > 0 ? "start" : "end") + '">median ' + f4(md) + "</text>";
    g += '<line x1="' + sx(mu).toFixed(1) + '" y1="34" x2="' + sx(mu).toFixed(1) + '" y2="' + axis + '" stroke="var(--crv-mu)" stroke-width="' + sw + '"/>';
    g += '<path d="M' + sx(mu).toFixed(1) + " " + (axis - 18) + ' l-9 -14 h18z" fill="var(--crv-mu)"/>';
    g += '<text class="ms-crv-mu ms-crv-b" x="' + (sx(mu) - medSide * (lg ? 18 : 10)).toFixed(1) + '" y="' + (lg ? 112 : 68) + '" text-anchor="' + (medSide > 0 ? "end" : "start") + '">E(X) = ' + f4(mu) + "</text>";
    lft = Math.max(a, mu - sd); rgt = Math.min(b, mu + sd);
    var sigY = below + (lg ? 24 : 36);
    g += '<path d="M' + sx(lft).toFixed(1) + " " + sigY + " V" + (sigY + 10) + " H" + sx(rgt).toFixed(1) + " V" + sigY + '" fill="none" stroke="var(--ink)" stroke-width="' + thin + '"/>';
    below = sigY + (lg ? 16 : 10);
  }
  return { g: g, H: below + (lg ? 24 : 1) };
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
  var foot = el("div", "ms-crv-foot");
  card1.appendChild(foot);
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
  var key = el("details", "ms-crv-key");
  key.appendChild(el("summary", "ms-q-sum", "Key ideas"));
  var keyBody = el("div", "ms-crv-keybody");
  key.appendChild(keyBody);
  var qs = el("details", "ms-crv-qs");
  host.appendChild(head);
  host.appendChild(pres);
  host.appendChild(reset);
  host.appendChild(grid);
  host.appendChild(key);
  host.appendChild(qs);
  function fitMath(node) {
    if (!node || !node.querySelectorAll) return;
    node.querySelectorAll("mjx-container").forEach(function (mj) {
      mj.style.removeProperty("max-width");
      mj.style.removeProperty("overflow");
      mj.style.removeProperty("overflow-x");
      mj.style.removeProperty("overflow-y");
      if (mj.style.display === "inline-block") mj.style.removeProperty("display");
      mj.removeAttribute("data-fit");
    });
    node.querySelectorAll("mjx-container").forEach(function (mj) {
      var host = mj.closest("li") || node;
      var edge = host.getBoundingClientRect().right - 1;
      function end() {
        var g = mj.querySelectorAll("mjx-c, mjx-utext");
        return (g.length ? g[g.length - 1] : mj).getBoundingClientRect().right;
      }
      if (edge > 40 && end() > edge) {
        var room = edge - mj.getBoundingClientRect().left;
        var step = Math.max(3, Math.min(9, Math.floor(room / (mj.getBoundingClientRect().width || 1) * 10)));
        mj.setAttribute("data-fit", String(step));
        if (end() > edge) mj.setAttribute("data-fit", "3");
      }
    });
  }
  function jax(nodes) {
    var p = root.msTypeset ? root.msTypeset(nodes) : (root.MathJax && root.MathJax.typesetPromise ? root.MathJax.typesetPromise(nodes) : null);
    if (p && p.then) p.then(function () {
      nodes.forEach(fitMath);
      if (root.requestAnimationFrame) root.requestAnimationFrame(function () { nodes.forEach(fitMath); });
    }, function () {});
    else nodes.forEach(fitMath);
  }
  function texNum(n) { return f4(n).replace(/\u2212/g, "-"); }
  function paintFoot() {
    foot.replaceChildren();
    foot.hidden = false;
    if (S.mode === "e") {
      var sd = Math.sqrt(Math.max(0, M.v));
      var pct = Math.max(8, Math.min(92, Math.round(100 * M.mu * M.mu / Math.max(M.e2, 1e-9))));
      foot.appendChild(el("p", "ms-crv-fline", "\u03bc \u00b1 \u03c3:  \u03c3 = " + f4(sd) + "  (Var = " + f4(M.v) + ")"));
      foot.appendChild(el("p", "ms-crv-fnote", "\u03c3 = \u221aVar(X) is in the same units as X, so it can be marked on the axis. Var(X) is in squared units."));
      foot.appendChild(el("p", "ms-crv-fline", "E(X\u00b2) = \u03bc\u00b2 + Var"));
      var table = el("table", "ms-crv-bar");
      var tr = root.document.createElement("tr");
      var ca = el("td", "ms-crv-ba", "\u03bc\u00b2 = " + f4(M.mu * M.mu));
      var cb = el("td", "ms-crv-bb", pct <= 86 ? "Var = " + f4(M.v) : "");
      ca.setAttribute("width", pct + "%");
      cb.setAttribute("width", (100 - pct) + "%");
      tr.appendChild(ca);
      tr.appendChild(cb);
      table.appendChild(tr);
      foot.appendChild(table);
      foot.appendChild(el("p", "ms-crv-fnote", "Whole bar = E(X\u00b2) = " + f4(M.e2) + ". The greater the spread, the larger the pink part."));
    }
    var hi = S.mode === "q" ? M.q(S.p) : M.b;
    var integ = el("p", "ms-crv-fint");
    integ.innerHTML = "\\(\\int_{" + texNum(M.a) + "}^{" + texNum(hi) + "} f(x)\\,dx = " + texNum(S.mode === "q" ? S.p : 1) + "\\) (" + (S.mode === "q" ? "shaded area" : "total area") + ")";
    foot.appendChild(integ);
    jax([foot]);
  }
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
    var st = steps(S, M), shown = Math.min(S.step, st.length), i, lin = -1;
    for (i = 0; i < st.length; i++) if (st[i].indexOf("Linear change") >= 0) lin = i;
    ol.innerHTML = shown ? st.slice(0, shown).map(function (s, j) { return '<li class="' + (j === shown - 1 ? "new" : "") + '">' + stepHtml(s) + "</li>"; }).join("") : '<span class="empty">Solution hidden. Students attempt it first.</span>';
    jax([ol]);
    paintFoot();
    next.disabled = shown >= st.length;
    paintExtra(lin >= 0 && shown > lin);
    if (keyBody.getAttribute("data-mode") !== S.mode) {
      keyBody.innerHTML = S.mode === "q" ? KEY_Q : KEY_E;
      keyBody.setAttribute("data-mode", S.mode);
      jax([keyBody]);
    }
    var lg = root.matchMedia("(max-width: 599px)").matches;
    var drawn = svgMarkup(S, M, lg);
    svg.classList.toggle("ms-crv-lg", lg);
    svg.setAttribute("viewBox", "0 0 760 " + drawn.H);
    svg.setAttribute("preserveAspectRatio", "xMidYMid meet");
    svg.innerHTML = drawn.g;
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
    var view = VIEW[S.pre], x = view[0] + (vxOf(e.clientX) - 56) / 688 * (view[1] - view[0]);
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
  function hotKey(e) {
    var t = e.target, tag = t && t.tagName;
    if (!t || tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT" || tag === "BUTTON" || tag === "SUMMARY" || tag === "A") return false;
    return t === host || host.contains(t) || host.matches(":hover");
  }
  root.document.addEventListener("keydown", function (e) {
    if (!hotKey(e)) return;
    var drag = S.mode === "q" && (svg.matches(":hover") || e.key === "ArrowUp" || e.key === "ArrowDown");
    if (drag && (e.key === "ArrowLeft" || e.key === "ArrowRight" || e.key === "ArrowUp" || e.key === "ArrowDown")) {
      e.preventDefault();
      setP(S.p + ((e.key === "ArrowRight" || e.key === "ArrowUp") ? 0.01 : -0.01));
      return;
    }
    if (e.key === " " || e.key === "ArrowRight") { e.preventDefault(); S.step++; render(); }
    else if (e.key === "ArrowLeft") { e.preventDefault(); S.step = 0; render(); }
  });
  paintControls();
  render();
  var mq = root.matchMedia("(max-width: 599px)");
  if (mq.addEventListener) mq.addEventListener("change", function () { render(); });
  if (root.msWidget && root.msWidget.armPresent) {
    root.msWidget.armPresent(host, { onChange: function (open) {
      if (open) { S._back = S.step; S.step = 99; }
      else if (S._back != null) { S.step = S._back; S._back = null; }
      S.present = !!open;
      render();
    } });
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
