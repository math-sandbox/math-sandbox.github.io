(function (root) {
"use strict";
var E = root.msExact;
if (!E && typeof require === "function") E = require("./widget-exact.js");
var Q = E.Q, P = E.poly, ONE = Q.make(1), Z = Q.make(0);
function igcd(a, b) {
  a = a < 0n ? -a : a;
  b = b < 0n ? -b : b;
  while (b) { var t = a % b; a = b; b = t; }
  return a || 1n;
}
function qn(q) { return Number(q[0]) / Number(q[1]); }
function qOf(v) {
  if (v && typeof v[0] === "bigint") return v;
  var q = Q.parse(String(v == null ? "" : v).replace(/\s+/g, ""));
  if (q) return q;
  var n = Number(v);
  if (!isFinite(n)) return null;
  if (Number.isInteger(n)) return Q.make(n);
  return Q.parse(String(n));
}
function d1n(n, v) { return "\\dfrac{\\mathrm{d}" + n + "}{\\mathrm{d}" + v + "}"; }
function d2n(n, v) { return "\\dfrac{\\mathrm{d}^{2}" + n + "}{\\mathrm{d}" + v + "^{2}}"; }
function polyTex(p, v) {
  var out = "", i, c, sign, body, xt;
  p = P.trim(p);
  for (i = (p.length || 0) - 1; i >= 0; i--) {
    c = P.coef(p, i);
    if (Q.is0(c)) continue;
    sign = c[0] < 0n ? -1 : 1;
    if (sign < 0) c = Q.neg(c);
    xt = i === 0 ? "" : i === 1 ? v : v + "^{" + i + "}";
    if (i === 0) body = Q.tex(c);
    else if (Q.eq(c, ONE)) body = xt;
    else if (c[1] === 1n) body = c[0].toString() + xt;
    else body = Q.tex(c) + xt;
    if (!out) out = (sign < 0 ? "-" : "") + body;
    else out += (sign < 0 ? "-" : "+") + body;
  }
  return out || "0";
}
function sRed(a, b, d, c) {
  if (c < 0n) { a = -a; b = -b; c = -c; }
  var g = igcd(igcd(a < 0n ? -a : a, b < 0n ? -b : b), c);
  return { a: a / g, b: b / g, d: d, c: c / g };
}
function sFromQ(q, d) { return { a: q[0], b: 0n, d: d || 0n, c: q[1] }; }
function sAdd(u, v) {
  var d = u.d || v.d;
  return sRed(u.a * v.c + v.a * u.c, u.b * v.c + v.b * u.c, d, u.c * v.c);
}
function sMul(u, v) {
  var d = u.d || v.d;
  return sRed(u.a * v.a + d * u.b * v.b, u.a * v.b + u.b * v.a, d, u.c * v.c);
}
function sTex(s) {
  var a = s.a, b = s.b, d = s.d, c = s.c, core, bs, ds;
  if (b === 0n) return Q.tex(Q.make(a, c));
  ds = "\\sqrt{" + d.toString() + "}";
  if (b === 1n) bs = ds;
  else if (b === -1n) bs = "-" + ds;
  else bs = b.toString() + ds;
  if (a === 0n) core = bs;
  else core = Q.tex(Q.make(a, 1)) + (b < 0n ? "" : "+") + bs;
  if (c === 1n) return core;
  if (a === 0n && b < 0n) return "-" + "\\dfrac{" + (b === -1n ? ds : (-b).toString() + ds) + "}{" + c.toString() + "}";
  return "\\dfrac{" + core + "}{" + c.toString() + "}";
}
function sNum(s) { return (Number(s.a) + Number(s.b) * Math.sqrt(Number(s.d))) / Number(s.c); }
function polyAtSurd(p, s) {
  var r = sFromQ(Z, s.d), i;
  for (i = (p.length || 0) - 1; i >= 0; i--) r = sAdd(sMul(r, s), sFromQ(P.coef(p, i), s.d));
  return r;
}
function polyFn(p) {
  return function (x) {
    var r = 0, i;
    for (i = (p.length || 0) - 1; i >= 0; i--) r = r * x + qn(P.coef(p, i));
    return r;
  };
}
function factors(n) {
  n = n < 0n ? -n : n;
  var out = [1n], i;
  if (!n) return [0n, 1n];
  for (i = 2n; i * i <= n; i++) if (n % i === 0n) { out.push(i); if (i * i !== n) out.push(n / i); }
  if (n > 1n) out.push(n);
  return out;
}
function cands(p) {
  p = P.trim(p);
  var lo = P.coef(p, 0), hi = P.coef(p, p.length - 1), a = factors(lo[0]), b = factors(hi[0]), out = [], i, j, s;
  out.push(Z);
  for (i = 0; i < a.length; i++) for (j = 0; j < b.length; j++) {
    if (!b[j]) continue;
    for (s = 1; s >= -1; s -= 2) out.push(Q.make(a[i] * BigInt(s) * hi[1], b[j] * lo[1]));
  }
  return out;
}
function peel(p) {
  var roots = [], rem = P.trim(p), g = 0, hit, i, r;
  while (P.deg(rem) >= 1 && g++ < 8) {
    if (Q.is0(P.coef(rem, 0))) { roots.push(Z); rem = rem.slice(1); continue; }
    hit = null;
    r = cands(rem);
    for (i = 0; i < r.length; i++) if (Q.is0(P.eval(rem, r[i]))) { hit = r[i]; break; }
    if (!hit) break;
    roots.push(hit);
    rem = P.divmod(rem, [Q.neg(hit), ONE]).q;
  }
  return { roots: roots, rem: P.trim(rem) };
}
function quadRoots(p) {
  p = P.trim(p);
  if (P.deg(p) !== 2) return [];
  var a = P.coef(p, 2), b = P.coef(p, 1), c = P.coef(p, 0);
  var disc = Q.sub(Q.mul(b, b), Q.mul(Q.make(4), Q.mul(a, c)));
  if (disc[0] < 0n) return [];
  var twoA = Q.mul(Q.make(2), a), negB = Q.neg(b);
  if (Q.is0(disc)) {
    var x = Q.div(negB, twoA);
    return [{ kind: "q", q: x, tex: Q.tex(x), num: qn(x) }];
  }
  var sq = E.sqrtSimp(disc);
  if (sq.b === 1n) {
    var rt = Q.make(sq.a, sq.c);
    var x1 = Q.div(Q.add(negB, rt), twoA), x2 = Q.div(Q.sub(negB, rt), twoA);
    return [{ kind: "q", q: x1, tex: Q.tex(x1), num: qn(x1) }, { kind: "q", q: x2, tex: Q.tex(x2), num: qn(x2) }];
  }
  var mid = Q.mul(negB, Q.make(sq.c)), den = Q.mul(twoA, Q.make(sq.c)), pm = sq.a;
  function one(sign) {
    var A = mid[0] * den[1], B = BigInt(sign) * pm * den[1] * mid[1], C = den[0] * mid[1], D = sq.b;
    var g = igcd(igcd(A < 0n ? -A : A, B < 0n ? -B : B), C < 0n ? -C : C);
    A /= g; B /= g; C /= g;
    if (C < 0n) { A = -A; B = -B; C = -C; }
    var sur = { a: A, b: B, d: D, c: C };
    return { kind: "surd", s: sur, tex: sTex(sur), num: sNum(sur) };
  }
  return [one(1), one(-1)];
}
function linRoot(p) {
  p = P.trim(p);
  if (P.deg(p) !== 1) return [];
  var x = Q.div(Q.neg(P.coef(p, 0)), P.coef(p, 1));
  return [{ kind: "q", q: x, tex: Q.tex(x), num: qn(x) }];
}
function contentQ(p) {
  p = P.trim(p);
  if (!p.length) return ONE;
  var g = p[0][0] < 0n ? -p[0][0] : p[0][0], i, l = 1n;
  for (i = 0; i < p.length; i++) {
    g = igcd(g, p[i][0] < 0n ? -p[i][0] : p[i][0]);
    l = l / igcd(l, p[i][1]) * p[i][1];
  }
  if (p[p.length - 1][0] < 0n) g = -g;
  return Q.make(g, l);
}
function factorTex(p, v) {
  var peeled = peel(p), rem = peeled.rem, roots = peeled.roots, lead, i, t, k, m, groups = {}, keys, parts = [];
  if (P.deg(rem) === 2) {
    lead = contentQ(rem);
    rem = P.scale(rem, Q.div(ONE, lead));
    t = (Q.eq(lead, ONE) ? "" : Q.eq(lead, Q.make(-1)) ? "-" : Q.tex(lead)) + (Q.eq(lead, ONE) || Q.eq(lead, Q.make(-1)) ? "" : "") + "(" + polyTex(rem, v) + ")";
    if (Q.eq(lead, ONE)) t = "(" + polyTex(rem, v) + ")";
    else if (Q.eq(lead, Q.make(-1))) t = "-(" + polyTex(rem, v) + ")";
    else t = Q.tex(lead) + "(" + polyTex(rem, v) + ")";
    for (i = 0; i < roots.length; i++) {
      k = Q.str(roots[i]);
      groups[k] = (groups[k] || 0) + 1;
    }
    keys = Object.keys(groups);
    for (i = 0; i < keys.length; i++) {
      m = groups[keys[i]];
      parts.push(linFac(qOf(keys[i]), m, v));
    }
    return (parts.join("") + t) || polyTex(p, v);
  }
  if (P.deg(rem) > 2) return polyTex(p, v);
  lead = rem.length ? P.coef(rem, 0) : ONE;
  for (i = 0; i < roots.length; i++) {
    k = Q.str(roots[i]);
    groups[k] = (groups[k] || 0) + 1;
  }
  keys = Object.keys(groups);
  for (i = 0; i < keys.length; i++) parts.push(linFac(qOf(keys[i]), groups[keys[i]], v));
  if (Q.eq(lead, ONE)) return parts.join("") || "1";
  if (Q.eq(lead, Q.make(-1))) return "-" + parts.join("");
  return Q.tex(lead) + parts.join("");
}
function linFac(r, m, v) {
  var pow = m === 1 ? "" : "^{" + m + "}";
  if (Q.is0(r)) return v + pow;
  var body = Q.eq(r, ONE) ? v + "-1" : r[0] < 0n ? v + "+" + Q.tex(Q.neg(r)) : v + "-" + Q.tex(r);
  return "(" + body + ")" + pow;
}
function solveEq(p, v) {
  var peeled = peel(p), out = [], i, r, rem = peeled.rem;
  for (i = 0; i < peeled.roots.length; i++) {
    r = peeled.roots[i];
    out.push({ kind: "q", q: r, tex: Q.tex(r), num: qn(r) });
  }
  if (P.deg(rem) === 2) out = out.concat(quadRoots(rem));
  else if (P.deg(rem) === 1) out = out.concat(linRoot(rem));
  var seen = {};
  return out.filter(function (x) {
    var k = x.tex;
    if (seen[k]) return false;
    seen[k] = 1;
    return true;
  });
}
function inside(x, dom) {
  if (!dom || dom.all) return true;
  if (dom.pos) return x > 0;
  if (dom.lo != null && (dom.loOpen ? !(x > dom.lo) : x < dom.lo - 1e-12)) return false;
  if (dom.hi != null && (dom.hiOpen ? !(x < dom.hi) : x > dom.hi + 1e-12)) return false;
  return true;
}
function d1Sign(d1f, x) {
  var e = 1e-4, L = d1f(x - e), R = d1f(x + e);
  var sL = L > 1e-9 ? 1 : L < -1e-9 ? -1 : 0;
  var sR = R > 1e-9 ? 1 : R < -1e-9 ? -1 : 0;
  if (sL > 0 && sR < 0) return "maximum";
  if (sL < 0 && sR > 0) return "minimum";
  return "none";
}
function natureOf(d2v, d1f, x) {
  if (d2v != null && Math.abs(d2v) > 1e-9) return d2v < 0 ? "maximum" : "minimum";
  return d1Sign(d1f, x);
}
function natTex(n) {
  if (n === "maximum") return "maximum";
  if (n === "minimum") return "minimum";
  return "not a local maximum or minimum";
}
function signCmp(tex, v) {
  if (!(Math.abs(v) > 1e-12)) return tex + "=0";
  return tex + (v < 0 ? " < 0" : " > 0");
}
function icbrt(q) {
  if (!q || q[0] < 0n) return null;
  var n = Number(q[0]), d = Number(q[1]);
  var rn = Math.round(Math.cbrt(n)), rd = Math.round(Math.cbrt(d));
  if (rn * rn * rn === n && rd * rd * rd === d) return Q.make(rn, rd);
  return null;
}
function powTex(q, e) {
  var t = Q.tex(q);
  if (t.indexOf("\\dfrac") >= 0 || t.indexOf("\\frac") >= 0) return "\\left(" + t + "\\right)^{" + e + "}";
  return t + "^{" + e + "}";
}
function cbrtTex(q) { return powTex(q, "1/3"); }
function dp2(v) {
  if (!isFinite(v)) return "";
  return String(Math.round(Number(v) * 100) / 100);
}
function empty(err) {
  return { error: err, lines: [err.replace(/\\/g, "")], stats: [], ends: [], f: function () { return NaN; } };
}

function solvePoly(spec) {
  var p = P.trim((spec.p || []).map(function (c) { return qOf(c); }));
  var v = spec.v || "x", obj = spec.obj || "y";
  var deg = P.deg(p);
  if (deg <= 1) return empty("a linear function has no stationary point");
  var d1 = P.deriv(p), d2 = P.deriv(d1);
  var roots = solveEq(d1, v);
  var d1f = polyFn(d1), f = polyFn(p);
  var dom = spec.domain || { all: true };
  if (dom.lo != null && dom.hi != null && !(dom.hi > dom.lo)) return empty("empty interval");
  var stats = [], i, rt, xv, yv, yTex, d2s, d2num, nat, inD;
  for (i = 0; i < roots.length; i++) {
    rt = roots[i];
    xv = rt.num;
    if (rt.kind === "surd") {
      var ys = polyAtSurd(p, rt.s);
      yv = sNum(ys);
      yTex = sTex(ys);
      d2s = polyAtSurd(d2, rt.s);
      d2num = sNum(d2s);
    } else {
      var yq = P.eval(p, rt.q);
      yv = qn(yq);
      yTex = Q.tex(yq);
      var d2q = P.eval(d2, rt.q);
      d2s = { tex: Q.tex(d2q) };
      d2num = qn(d2q);
    }
    nat = natureOf(d2num, d1f, xv);
    inD = inside(xv, dom);
    stats.push({
      x: xv, y: yv, xTex: rt.tex, yTex: yTex, yPlot: yv, nature: nat, inDomain: inD,
      d2Tex: rt.kind === "surd" ? sTex(d2s) : d2s.tex, d2: d2num, d1Sign: d1Sign(d1f, xv)
    });
  }
  var ends = [], loN = dom.lo, hiN = dom.hi;
  if (!dom.loOpen && !dom.hiOpen && !dom.all && !dom.pos && loN != null && hiN != null) {
    [loN, hiN].forEach(function (x) {
      var y = f(x);
      ends.push({ x: x, y: y, xTex: Q.tex(qOf(spec.loTex || x) || Q.make(Math.round(x * 1e6), 1000000)), yTex: Q.tex(P.eval(p, qOf(x) || Q.make(Math.round(x)))) });
    });
  }
  if (spec.endExact) ends = spec.endExact;
  var lines = spec.lines ? spec.lines(p, d1, d2, stats, ends) : defaultLines(spec, p, d1, d2, stats, ends, v, obj, f, d1f);
  var inS = stats.filter(function (s) { return s.inDomain; });
  var primary = inS[0] || stats[0];
  return {
    error: "",
    lines: lines,
    objTex: spec.objTex || (obj + "=" + polyTex(p, v)),
    domainTex: spec.domainTex || "",
    varName: v,
    objName: obj,
    f: f,
    yLabel: spec.yLabel || obj,
    scalePi: false,
    domain: dom,
    stats: stats,
    ends: ends,
    x: primary && primary.inDomain ? primary.x : (inS[0] ? inS[0].x : (primary ? primary.x : 0)),
    y: primary && primary.inDomain ? primary.y : (inS[0] ? inS[0].y : 0),
    d2: primary ? primary.d2 : 0,
    nature: primary ? primary.nature : "",
    sketch: spec.sketch || null,
    sketchVals: spec.sketchVals || null,
    marker: spec.marker,
    p: p
  };
}
function defaultLines(spec, p, d1, d2, stats, ends, v, obj, f, d1f) {
  var lines = [], d1t = spec.d1Tex || factorTex(d1, v), d2t = spec.d2Tex || polyTex(d2, v);
  var roots = stats.map(function (s) { return s.xTex; });
  lines.push(obj + "=" + (spec.objTexBody || polyTex(p, v)));
  lines.push(d1n(obj, v) + "=" + d1t);
  lines.push(d1t + "=0");
  if (roots.length) lines.push("\\Rightarrow " + roots.map(function (x) { return v + "=" + x; }).join("\\text{ or }"));
  stats.forEach(function (s) {
    if (!s.inDomain) {
      lines.push(v + "=" + s.xTex + "\\text{ is outside the domain}");
      return;
    }
    lines.push(obj + "(" + s.xTex + ")=" + s.yTex);
    if (Math.abs(s.d2) < 1e-9) {
      lines.push(d2n(obj, v) + "=" + s.d2Tex);
      if (s.nature === "none") {
        lines.push(d1n(obj, v) + "\\text{ does not change sign}");
        lines.push("\\text{not a local maximum or minimum}");
      } else lines.push(d1n(obj, v) + "\\text{ changes sign, }" + natTex(s.nature));
    } else {
      lines.push(d2n(obj, v) + "=" + s.d2Tex + (s.d2 < 0 ? " < 0" : " > 0") + "\\text{, }" + natTex(s.nature));
    }
  });
  if (ends.length) {
    lines.push(ends.map(function (e) { return obj + "(" + e.xTex + ")=" + e.yTex; }).join(",\\ "));
    var vals = stats.filter(function (s) { return s.inDomain; }).map(function (s) { return s; }).concat(ends.map(function (e) { return { x: e.x, y: e.y, xTex: e.xTex, yTex: e.yTex }; }));
    var best = vals[0], j;
    for (j = 1; j < vals.length; j++) if (vals[j].y > best.y + 1e-12) best = vals[j];
    var dtex = spec.domainTex || "";
    lines.push("\\text{greatest value on }" + dtex + "\\text{ is }" + (best.yTex || String(best.y)) + "\\text{ at }" + v + "=" + best.xTex);
  } else if (spec.globalMax && stats[0] && stats[0].nature === "maximum") {
    lines.push("\\text{greatest value }" + stats[0].yTex);
  }
  return lines;
}

function solveHeight() {
  var p = [Z, Q.make(7), Q.make(-5)];
  var t = Q.make(7, 10), h = Q.make(49, 20);
  return solvePoly({
    p: p, v: "t", obj: "h",
    domain: { lo: 0, hi: 7 / 5, loOpen: false, hiOpen: false },
    domainTex: "0\\leqslant t\\leqslant\\dfrac{7}{5}",
    d1Tex: "7-10t",
    objTex: "h=7t-5t^{2}",
    endExact: [
      { x: 0, y: 0, xTex: "0", yTex: "0" },
      { x: 7 / 5, y: 0, xTex: "\\dfrac{7}{5}", yTex: "0" }
    ],
    lines: function () {
      return [
        "h=7t-5t^{2}",
        d1n("h", "t") + "=7-10t",
        "7-10t=0 \\Rightarrow t=\\dfrac{7}{10}",
        "h=\\dfrac{49}{20}",
        d2n("h", "t") + "=-10 < 0\\text{, maximum}",
        "h(0)=0,\\ h\\!\\left(\\dfrac{7}{5}\\right)=0",
        "\\text{greatest height }\\dfrac{49}{20}"
      ];
    }
  });
}
function solveProfit() {
  var p = [Z, Q.make(45), Q.make(-12), ONE];
  return solvePoly({
    p: p, v: "d", obj: "p",
    domain: { lo: 0, hi: 4, loOpen: false, hiOpen: false },
    domainTex: "[0,4]",
    d1Tex: "3(d-3)(d-5)",
    objTex: "p=d^{3}-12d^{2}+45d",
    endExact: [
      { x: 0, y: 0, xTex: "0", yTex: "0" },
      { x: 4, y: 52, xTex: "4", yTex: "52" }
    ],
    lines: function (pp, d1, d2, stats, ends) {
      return [
        "p=d^{3}-12d^{2}+45d",
        d1n("p", "d") + "=3(d-3)(d-5)",
        "3(d-3)(d-5)=0",
        "\\Rightarrow d=3\\text{ or }d=5",
        "d=5\\text{ is outside the domain}",
        "0\\leqslant d\\leqslant 4",
        "p(3)=54",
        d2n("p", "d") + "=6(d-4)",
        "\\text{at }d=3,\\ 6(3-4)=-6 < 0\\text{, maximum}",
        "p(0)=0,\\ p(4)=52",
        "\\text{greatest value on }[0,4]\\text{ is }54\\text{ at }d=3"
      ];
    }
  });
}
function solveBoxPlan() {
  var p = [Z, Q.make(2), Q.make(-6), Q.make(4)];
  return solvePoly({
    p: p, v: "x", obj: "V",
    domain: { lo: 0, hi: 0.5, loOpen: true, hiOpen: true },
    domainTex: "0<x<\\dfrac{1}{2}",
    d1Tex: "2(6x^{2}-6x+1)",
    objTex: "V=x(2-2x)(1-2x)",
    lines: function (pp, d1, d2, stats) {
      var inn = stats.filter(function (s) { return s.inDomain; })[0];
      var out = stats.filter(function (s) { return !s.inDomain; })[0];
      return [
        "V=x(2-2x)(1-2x)",
        "V=4x^{3}-6x^{2}+2x",
        d1n("V", "x") + "=2(6x^{2}-6x+1)",
        "2(6x^{2}-6x+1)=0",
        "\\Rightarrow x=\\dfrac{3-\\sqrt{3}}{6}\\text{ or }x=\\dfrac{3+\\sqrt{3}}{6}",
        out ? "x=\\dfrac{3+\\sqrt{3}}{6}\\text{ is outside the domain}" : "",
        out ? "0<x<\\dfrac{1}{2}" : "",
        "V=\\dfrac{\\sqrt{3}}{9}",
        d2n("V", "x") + "=-4\\sqrt{3} < 0\\text{, maximum}"
      ].filter(Boolean);
    }
  });
}
function solveExit() {
  var p = [Z, Q.make(6), Q.make(-1)];
  return solvePoly({
    p: p, v: "x", obj: "y",
    domain: { all: true },
    globalMax: true,
    objTex: "y=6x-x^{2}",
    lines: function () {
      return [
        "y=6x-x^{2}",
        d1n("y", "x") + "=6-2x",
        "6-2x=0 \\Rightarrow x=3",
        "y=9",
        d2n("y", "x") + "=-2 < 0\\text{, maximum}",
        "\\text{greatest value }9"
      ];
    }
  });
}
function solveBox(Lraw) {
  var L = qOf(Lraw);
  if (!L || L[0] <= 0n) return empty("L must be positive");
  var x = Q.div(L, Q.make(6));
  var V = Q.div(Q.mul(Q.make(2), Q.pow(L, 3)), Q.make(27));
  var d2 = Q.mul(Q.make(-4), L);
  var p = [Z, Q.mul(L, L), Q.mul(Q.make(-4), L), Q.make(4)];
  var Lh = qn(L) / 2;
  return solvePoly({
    p: p, v: "x", obj: "V",
    domain: { lo: 0, hi: Lh, loOpen: true, hiOpen: true },
    domainTex: "0<x<\\dfrac{L}{2}",
    objTex: "V=x(L-2x)^{2}",
    sketch: "box",
    sketchVals: { L: qn(L), x: qn(x), cut: qn(x) },
    lines: function () {
      return [
        "V=x(L-2x)^{2}",
        d1n("V", "x") + "=(L-2x)(L-6x)",
        "(L-2x)(L-6x)=0",
        "\\Rightarrow x=\\dfrac{L}{2}\\text{ or }x=\\dfrac{L}{6}",
        "x=\\dfrac{L}{2}\\text{ is not in the domain}",
        "0<x<\\dfrac{L}{2}",
        "x=\\dfrac{L}{6}=" + Q.tex(x),
        "V=\\dfrac{2L^{3}}{27}=" + Q.tex(V),
        d2n("V", "x") + "=-4L=" + Q.tex(d2) + " < 0\\text{, maximum}"
      ];
    }
  });
}
function solveFence(Praw) {
  var Pv = qOf(Praw);
  if (!Pv || Pv[0] <= 0n) return empty("P must be positive");
  var x = Q.div(Pv, Q.make(4));
  var along = Q.div(Pv, Q.make(2));
  var A = Q.div(Q.pow(Pv, 2), Q.make(8));
  var p = [Z, Pv, Q.make(-2)];
  var Ph = qn(Pv) / 2;
  var res = solvePoly({
    p: p, v: "x", obj: "A",
    domain: { lo: 0, hi: Ph, loOpen: true, hiOpen: true },
    domainTex: "0<x<\\dfrac{P}{2}",
    objTex: "A=x(P-2x)",
    sketch: "fence",
    sketchVals: { P: qn(Pv), x: qn(x), along: qn(along) },
    lines: function () {
      return [
        "A=x(P-2x)",
        d1n("A", "x") + "=P-4x",
        "P-4x=0 \\Rightarrow x=\\dfrac{P}{4}=" + Q.tex(x),
        "\\text{length along the wall }=\\dfrac{P}{2}=" + Q.tex(along),
        "A=\\dfrac{P^{2}}{8}=" + Q.tex(A),
        d2n("A", "x") + "=-4 < 0\\text{, maximum}"
      ];
    }
  });
  res.along = qn(along);
  res.A = qn(A);
  return res;
}
function solveCan(kraw, open) {
  var k = qOf(kraw);
  if (!k || k[0] <= 0n) return empty("k must be positive");
  var kn = qn(k), ktex = Q.tex(k);
  var cube = open ? k : Q.div(k, Q.make(2));
  var rInt = icbrt(cube);
  var rTex, rNum, hNum, hTex, sCoef, sTexv, rel;
  if (rInt) {
    rTex = Q.tex(rInt);
    rNum = qn(rInt);
    hNum = kn / (rNum * rNum);
    hTex = Q.tex(Q.div(k, Q.pow(rInt, 2)));
    sCoef = open ? 3 * rNum * rNum : 6 * rNum * rNum;
    sTexv = Q.tex(Q.make(Math.round(sCoef))) + "\\pi";
  } else {
    rTex = cbrtTex(cube);
    rNum = Math.cbrt(qn(cube));
    hNum = kn / (rNum * rNum);
    hTex = open ? rTex : "\\dfrac{" + ktex + "}{r^{2}}";
    sCoef = open ? 3 * Math.pow(kn, 2 / 3) : 6 * Math.pow(qn(cube), 2 / 3);
    sTexv = (open ? "3\\pi " : "6\\pi ") + powTex(open ? k : cube, "2/3");
  }
  rel = open ? "h=r" : "h=2r";
  var d2pi = open ? 6 : 12;
  var f = function (r) {
    if (!(r > 0)) return NaN;
    return open ? r * r + 2 * kn / r : 2 * r * r + 2 * kn / r;
  };
  var lines = open ? [
    "S=\\pi r^{2}+\\dfrac{2k\\pi}{r}",
    d1n("S", "r") + "=2\\pi r-\\dfrac{2k\\pi}{r^{2}}=0",
    "\\Rightarrow r^{3}=" + ktex,
    "r=" + rTex,
    "h=" + hTex,
    "S=" + sTexv,
    d2n("S", "r") + "=" + d2pi + "\\pi > 0\\text{, minimum}",
    rel
  ] : [
    "S=2\\pi r^{2}+\\dfrac{2k\\pi}{r}",
    d1n("S", "r") + "=4\\pi r-\\dfrac{2k\\pi}{r^{2}}=0",
    "\\Rightarrow r^{3}=\\dfrac{k}{2}",
    "r=" + rTex,
    "h=" + hTex,
    "S=" + sTexv,
    d2n("S", "r") + "=" + d2pi + "\\pi > 0\\text{, minimum}",
    rel
  ];
  return {
    error: "",
    lines: lines,
    objTex: open ? "S=\\pi r^{2}+\\dfrac{2k\\pi}{r}" : "S=2\\pi r^{2}+\\dfrac{2k\\pi}{r}",
    domainTex: "r>0",
    varName: "r",
    objName: "S",
    f: f,
    yLabel: "S / \u03c0",
    scalePi: true,
    domain: { lo: 0, hi: null, loOpen: true, pos: true },
    stats: [{ x: rNum, y: sCoef, xTex: rTex, yTex: sTexv, yPlot: sCoef, nature: "minimum", inDomain: rNum > 0, d2Tex: d2pi + "\\pi", d2: d2pi * Math.PI }],
    ends: [],
    x: rNum,
    y: sCoef,
    r: rNum,
    h: hNum,
    S: sCoef,
    d2: d2pi * Math.PI,
    nature: "minimum",
    sketch: "can",
    sketchVals: { r: rNum, h: hNum, open: !!open, k: kn },
    open: !!open,
    k: kn
  };
}
function solveFree(spec) {
  var coeffs = (spec.coeffs || [0, 0, 1, 0, 0]).map(function (c) { return qOf(c) || Z; });
  while (coeffs.length < 5) coeffs.push(Z);
  coeffs = coeffs.slice(0, 5);
  var p = P.trim(coeffs);
  if (spec.a != null && spec.a !== "" && spec.b != null && spec.b !== "") {
    var a = qOf(spec.a), b = qOf(spec.b);
    if (!a || !b) return empty("empty interval");
    if (!(qn(b) > qn(a))) return empty("empty interval");
    return solvePoly({
      p: p, v: "x", obj: "y",
      domain: { lo: qn(a), hi: qn(b), loOpen: false, hiOpen: false },
      domainTex: "[" + Q.tex(a) + "," + Q.tex(b) + "]",
      marker: spec.marker,
      endExact: [
        { x: qn(a), y: polyFn(p)(qn(a)), xTex: Q.tex(a), yTex: Q.tex(P.eval(p, a)) },
        { x: qn(b), y: polyFn(p)(qn(b)), xTex: Q.tex(b), yTex: Q.tex(P.eval(p, b)) }
      ]
    });
  }
  var res = solvePoly({ p: p, v: "x", obj: "y", domain: { all: true }, marker: spec.marker, globalMax: P.deg(p) === 2 && P.coef(p, 2)[0] < 0n });
  if (spec.marker != null && isFinite(spec.marker)) res.marker = spec.marker;
  return res;
}

function solve(spec) {
  spec = spec || {};
  var k = spec.kind;
  if (k === "height") return solveHeight();
  if (k === "profit") return solveProfit();
  if (k === "box-plan") return solveBoxPlan();
  if (k === "exit") return solveExit();
  if (k === "box") return solveBox(spec.L);
  if (k === "fence") return solveFence(spec.P);
  if (k === "can") return solveCan(spec.k, spec.open);
  if (k === "free") return solveFree(spec);
  return empty("unknown");
}

var PRESETS = [
  { id: "height", kind: "height", label: "Height h = 7t \u2212 5t\u00b2", source: "Exercise 18.15 Q3", stem: "Height h = 7t \u2212 5t\u00b2.", domain: "0 \u2264 t \u2264 7/5" },
  { id: "profit", kind: "profit", label: "p = d\u00b3 \u2212 12d\u00b2 + 45d", source: "Exercise 18.15 Q4", stem: "For the first four days, p = d\u00b3 \u2212 12d\u00b2 + 45d.", domain: "0 \u2264 d \u2264 4" },
  { id: "box-plan", kind: "box-plan", label: "Open box V = x(2 \u2212 2x)(1 \u2212 2x)", source: "Exercise 18.15 Q5", stem: "Open box V = x(2 \u2212 2x)(1 \u2212 2x).", domain: "0 < x < 1/2" },
  { id: "exit", kind: "exit", label: "Exit ticket y = 6x \u2212 x\u00b2", source: "Lesson exit ticket", stem: "Exit ticket y = 6x \u2212 x\u00b2.", domain: "all real x" },
  { id: "box", kind: "box", label: "Open square box", source: "Optimisation context", stem: "Open square box V = x(L \u2212 2x)\u00b2.", domain: "0 < x < L/2", L: "12" },
  { id: "fence", kind: "fence", label: "Fence against a wall", source: "Optimisation context", stem: "Fence against a wall A = x(P \u2212 2x).", domain: "0 < x < P/2", P: "24" },
  { id: "can", kind: "can", label: "Cylinder can", source: "Optimisation context", stem: "Cylinder can, fixed volume V = k\u03c0.", domain: "r > 0", k: "54", open: false },
  { id: "free", kind: "free", label: "Free curve", source: "Free curve", stem: "Enter a polynomial y = a\u2084 x\u2074 + a\u2083 x\u00b3 + a\u2082 x\u00b2 + a\u2081 x + a\u2080.", domain: "optional [a, b]", coeffs: ["0", "0", "1", "0", "0"] }
];
var SHOW = {
  "IGCSE-18.7-QC1-gen": { kind: "free", coeffs: ["0", "-6", "0", "1", "0"], marker: 1 },
  "IGCSE-18.7-QC2-gen": { kind: "free", coeffs: ["0", "-6", "0", "1", "0"], marker: 2 },
  "IGCSE-18.7-QC3-gen": { kind: "free", coeffs: ["1", "-4", "1", "0", "0"] },
  "IGCSE-18.7-PP-0580-42-MJ20-Q10": { kind: "free", coeffs: ["0", "0", "0", "-4", "1"] },
  "IGCSE-18.7-PP-0580-41-ON20-Q10": { kind: "free", coeffs: ["-4", "3", "1", "0", "0"] },
  "IGCSE-18.7-PP-0580-41-MJ21-Q7": { kind: "free", coeffs: ["6", "0", "-4", "2", "0"] }
};
var QUESTIONS = ["IGCSE-18.7-QC1-gen", "IGCSE-18.7-QC2-gen", "IGCSE-18.7-QC3-gen", "IGCSE-18.7-PP-0580-42-MJ20-Q10", "IGCSE-18.7-PP-0580-41-ON20-Q10", "IGCSE-18.7-PP-0580-41-MJ21-Q7"];
var api = { solve: solve, presets: PRESETS, show: SHOW, questions: QUESTIONS, Q: Q, polyTex: polyTex, factorTex: factorTex };
root.msOpt = api;
if (!root.document) {
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  return;
}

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
  b.addEventListener("click", fn);
  return b;
}
function fitLines(node) {
  if (!node || !node.querySelectorAll) return;
  node.querySelectorAll(".ms-opt-line").forEach(function (line) {
    var mjx = line.querySelector("mjx-container");
    if (!mjx) return;
    mjx.removeAttribute("data-fit");
    var steps = ["9", "8", "7", "6", "5", "4", "3"], i;
    for (i = 0; i < steps.length; i++) {
      if (mjx.getBoundingClientRect().right <= line.getBoundingClientRect().right + 1) return;
      mjx.setAttribute("data-fit", steps[i]);
    }
  });
}
function jax(node) {
  var p = root.msTypeset ? root.msTypeset([node]) : (root.MathJax && root.MathJax.typesetPromise ? root.MathJax.typesetPromise([node]) : null);
  function go() {
    if (root.requestAnimationFrame) root.requestAnimationFrame(function () { fitLines(node); });
    else fitLines(node);
  }
  if (p && p.then) p.then(go, go);
  else go();
}
var SVG_NS = "http://www.w3.org/2000/svg";
function svgEl(tag, attrs) {
  var n = root.document.createElementNS(SVG_NS, tag);
  Object.keys(attrs || {}).forEach(function (k) { if (attrs[k] != null) n.setAttribute(k, String(attrs[k])); });
  return n;
}
function svgTxt(x, y, s, extra) {
  var t = svgEl("text", Object.assign({ x: x, y: y, "font-size": "13", "font-family": "system-ui,sans-serif" }, extra || {}));
  t.textContent = s;
  return t;
}

function mount(host) {
  var state = { id: "height", kind: "height", L: "12", P: "24", k: "54", open: false, coeffs: ["0", "0", "1", "0", "0"], a: "", b: "", useI: false, edited: false, marker: null, example: null };
  host.classList.add("ms-ch6");
  var head = el("div", "ms-ch6-h", "Optimisation in context");
  var chips = el("div", "ms-opt-chips");
  chips.setAttribute("role", "group");
  chips.setAttribute("aria-label", "Context");
  var chipBtns = {};
  PRESETS.forEach(function (p) {
    var b = el("button", "ms-opt-chip");
    b.type = "button";
    b.setAttribute("aria-label", p.label);
    b.appendChild(el("span", "ms-opt-cname", p.label));
    b.addEventListener("click", function () { applyPreset(p, false); });
    chips.appendChild(b);
    chipBtns[p.id] = b;
  });
  var reset = btn("Reset to example", function () { if (state.example) applyState(state.example, false); }, "Reset to example");
  reset.className = "ms-opt-reset";
  reset.hidden = true;
  var stem = el("p", "ms-opt-stem");
  var src = el("p", "ms-opt-src");
  var domain = el("p", "ms-opt-dom");
  var obj = el("div", "ms-opt-obj");
  var params = el("div", "ms-opt-params");
  var sketchWrap = el("div", "ms-opt-sketch");
  var svg = svgEl("svg", { class: "ms-opt-svg", viewBox: "0 0 320 220", role: "img", "aria-label": "Geometry sketch" });
  sketchWrap.appendChild(svg);
  var plotCard = el("div", "ms-ch6-plotcard");
  var tools = el("div", "ms-ch6-tools");
  var snaps = el("div", "ms-opt-snaps");
  snaps.setAttribute("role", "group");
  snaps.setAttribute("aria-label", "Stationary point(s)");
  snaps.appendChild(el("span", "ms-opt-k", "Stationary point(s)"));
  var cv = el("div", "ms-ch6-cv");
  var canvas = root.document.createElement("canvas");
  canvas.setAttribute("aria-label", "Graph of the objective");
  cv.appendChild(canvas);
  var read = el("p", "ms-opt-read");
  tools.appendChild(snaps);
  plotCard.appendChild(tools);
  plotCard.appendChild(cv);
  plotCard.appendChild(read);
  var method = el("div", "ms-opt-method");
  method.setAttribute("aria-live", "polite");
  var err = el("p", "ms-opt-err");
  var qs = el("details", "ms-opt-qs");
  host.appendChild(head);
  host.appendChild(chips);
  host.appendChild(reset);
  host.appendChild(stem);
  host.appendChild(src);
  host.appendChild(domain);
  host.appendChild(params);
  host.appendChild(obj);
  host.appendChild(sketchWrap);
  host.appendChild(plotCard);
  host.appendChild(err);
  host.appendChild(method);
  host.appendChild(qs);
  var view = { res: null };
  var G = root.msGraph, COL = G.COL, Plot = G.Plot;
  function draw(c, plot) {
    var res = view.res;
    if (!res || res.error || !res.f) return;
    var dom = res.domain || {};
    var lo = dom.pos ? 0 : (dom.lo != null && isFinite(dom.lo) ? dom.lo : plot.x(0));
    var hi = dom.hi != null && isFinite(dom.hi) ? dom.hi : plot.x(plot.w);
    if (dom.all) { lo = plot.x(0); hi = plot.x(plot.w); }
    c.save();
    c.fillStyle = "rgba(37,99,235,.12)";
    var X0 = plot.X(lo), X1 = plot.X(hi);
    c.fillRect(Math.min(X0, X1), 0, Math.abs(X1 - X0), plot.h);
    c.restore();
    plot.curve(res.f, COL.navy, 2.6);
    (res.stats || []).forEach(function (s) {
      if (!s.inDomain || !isFinite(s.x) || !isFinite(s.yPlot != null ? s.yPlot : s.y)) return;
      var yy = s.yPlot != null ? s.yPlot : s.y;
      plot.vline(s.x, plot.y(plot.h), plot.y(0), COL.red, [4, 3], 1.4);
      plot.dot(s.x, yy, 5, s.nature === "maximum" ? COL.red : s.nature === "minimum" ? COL.teal : COL.ink);
    });
    if (!dom.loOpen && !dom.hiOpen && !dom.all && !dom.pos) {
      (res.ends || []).forEach(function (e) {
        if (isFinite(e.x) && isFinite(e.y)) plot.dot(e.x, e.y, 5, COL.amber);
      });
    }
    var mx = state.mx, my = res.f(mx);
    if (isFinite(mx) && isFinite(my)) {
      plot.vline(mx, plot.y(plot.h), plot.y(0), COL.amber, [], 1.2);
      plot.dot(mx, my, 7, COL.gold);
    }
  }
  var plot = new Plot(canvas, draw, {
    hit: function (px, py) {
      var res = view.res;
      if (!res || !res.f) return null;
      var x = plot.x(px), y = plot.y(py), yy = res.f(state.mx);
      if (Math.abs(px - plot.X(state.mx)) < 14 || (isFinite(yy) && Math.hypot(px - plot.X(state.mx), py - plot.Y(yy)) < 16)) {
        return { move: function (nx) { setMarker(nx); } };
      }
      return null;
    },
    cursor: "ew-resize"
  });
  function setMarker(x) {
    var res = view.res;
    if (!res) return;
    var dom = res.domain || {};
    if (dom.pos && !(x > 0.05)) x = 0.05;
    if (dom.lo != null && isFinite(dom.lo)) x = Math.max(x, dom.loOpen ? dom.lo + 1e-4 : dom.lo);
    if (dom.hi != null && isFinite(dom.hi)) x = Math.min(x, dom.hiOpen ? dom.hi - 1e-4 : dom.hi);
    state.mx = x;
    paintRead();
    plot.requestRender();
  }
  function paintRead() {
    var res = view.res;
    if (!res || !res.f) { read.textContent = ""; return; }
    var y = res.f(state.mx);
    var xs = G.nice(state.mx), ys = G.nice(y);
    read.textContent = res.scalePi ? (res.varName + " = " + xs + ",  " + res.objName + " / \u03c0 = " + ys) : (res.varName + " = " + xs + ",  " + res.objName + " = " + ys);
  }
  function specNow() {
    if (state.kind === "box") return { kind: "box", L: state.L };
    if (state.kind === "fence") return { kind: "fence", P: state.P };
    if (state.kind === "can") return { kind: "can", k: state.k, open: state.open };
    if (state.kind === "free") return { kind: "free", coeffs: state.coeffs.slice(), a: state.useI ? state.a : "", b: state.useI ? state.b : "", marker: state.marker };
    return { kind: state.kind };
  }
  function snapState() {
    return { id: state.id, kind: state.kind, L: state.L, P: state.P, k: state.k, open: state.open, coeffs: state.coeffs.slice(), a: state.a, b: state.b, useI: state.useI, marker: state.marker };
  }
  function applyPreset(p, fromShow) {
    state.id = p.id;
    state.kind = p.kind;
    state.L = p.L || "12";
    state.P = p.P || "24";
    state.k = p.k || (p.open ? "27" : "54");
    state.open = !!p.open;
    state.coeffs = (p.coeffs || ["0", "0", "1", "0", "0"]).slice();
    state.a = p.a || "";
    state.b = p.b || "";
    state.useI = !!(p.a || p.b);
    state.marker = p.marker;
    state.edited = !!fromShow;
    if (!fromShow) state.example = snapState();
    render();
  }
  function applyState(s, edited) {
    state.id = s.id;
    state.kind = s.kind;
    state.L = s.L;
    state.P = s.P;
    state.k = s.k;
    state.open = s.open;
    state.coeffs = s.coeffs.slice();
    state.a = s.a;
    state.b = s.b;
    state.useI = s.useI;
    state.marker = s.marker;
    state.edited = !!edited;
    render();
  }
  function stepper(lab, aria, val, set, lo, hi) {
    var row = el("div", "ms-opt-step");
    row.appendChild(el("span", "ms-opt-k", lab));
    var inp = root.document.createElement("input");
    inp.type = "text";
    inp.inputMode = "decimal";
    inp.value = val;
    inp.setAttribute("aria-label", aria);
    inp.autocomplete = "off";
    var minus = btn("\u2212", function () {
      var q = qOf(inp.value) || Z;
      var n = Q.add(q, Q.make(-1));
      if (qn(n) < lo) n = Q.make(lo);
      var s = Q.str(n);
      set(s);
      inp.value = s;
      state.edited = true;
      paintOut();
    }, "Decrease " + aria);
    var plus = btn("+", function () {
      var q = qOf(inp.value) || Z;
      var n = Q.add(q, ONE);
      if (qn(n) > hi) n = Q.make(hi);
      var s = Q.str(n);
      set(s);
      inp.value = s;
      state.edited = true;
      paintOut();
    }, "Increase " + aria);
    inp.addEventListener("input", function () {
      set(inp.value);
      state.edited = true;
      paintOut();
    });
    row.appendChild(minus);
    row.appendChild(inp);
    row.appendChild(plus);
    return row;
  }
  function paintParams() {
    params.replaceChildren();
    if (state.kind === "box") params.appendChild(stepper("L", "L", state.L, function (v) { state.L = v; }, 1, 200));
    else if (state.kind === "fence") params.appendChild(stepper("P", "P", state.P, function (v) { state.P = v; }, 1, 200));
    else if (state.kind === "can") {
      params.appendChild(stepper("k", "k", state.k, function (v) { state.k = v; }, 1, 200));
      var lab = el("label", "ms-opt-tog");
      var ck = root.document.createElement("input");
      ck.type = "checkbox";
      ck.checked = state.open;
      ck.setAttribute("aria-label", "Open can (no lid)");
      ck.addEventListener("change", function () {
        state.open = ck.checked;
        state.k = state.open ? "27" : "54";
        state.edited = true;
        render();
      });
      lab.appendChild(ck);
      lab.appendChild(el("span", "", "Open can (no lid)"));
      params.appendChild(lab);
    } else if (state.kind === "free") {
      var names = ["a0", "a1", "a2", "a3", "a4"];
      names.forEach(function (nm, i) {
        params.appendChild(stepper(nm, nm, state.coeffs[i], function (v) { state.coeffs[i] = v; }, -200, 200));
      });
      var ilab = el("label", "ms-opt-tog");
      var ick = root.document.createElement("input");
      ick.type = "checkbox";
      ick.checked = state.useI;
      ick.setAttribute("aria-label", "Closed interval");
      ick.addEventListener("change", function () { state.useI = ick.checked; state.edited = true; render(); });
      ilab.appendChild(ick);
      ilab.appendChild(el("span", "", "Closed interval [a, b]"));
      params.appendChild(ilab);
      if (state.useI) {
        params.appendChild(stepper("a", "interval a", state.a || "0", function (v) { state.a = v; }, -200, 200));
        params.appendChild(stepper("b", "interval b", state.b || "1", function (v) { state.b = v; }, -200, 200));
      }
    }
  }
  function paintSketch(res) {
    while (svg.firstChild) svg.removeChild(svg.firstChild);
    var sk = res && res.sketch;
    sketchWrap.hidden = !sk;
    if (!sk) return;
    svg.setAttribute("aria-label", sk === "box" ? "Box net" : sk === "fence" ? "Fence plan" : "Cylinder can");
    if (sk === "box") drawBox(res.sketchVals);
    else if (sk === "fence") drawFence(res.sketchVals);
    else drawCan(res.sketchVals);
  }
  function drawBox(v) {
    var L = v.L || 12, x = Math.max(0.5, Math.min(v.x || L / 6, L / 2 - 0.01));
    var S = 168, ox = 76, oy = 16, u = S / L, c = Math.max(18, x * u);
    svg.appendChild(svgEl("rect", { x: ox, y: oy, width: S, height: S, fill: "#eff6ff", stroke: "#1d4ed8", "stroke-width": "2" }));
    [[ox, oy], [ox + S - c, oy], [ox, oy + S - c], [ox + S - c, oy + S - c]].forEach(function (p) {
      svg.appendChild(svgEl("rect", { x: p[0], y: p[1], width: c, height: c, fill: "#fecaca", stroke: "#b91c1c", "stroke-width": "1.8" }));
    });
    svg.appendChild(svgTxt(ox + S / 2, oy + S + 20, "L = " + G.nice(L), { "text-anchor": "middle" }));
    svg.appendChild(svgTxt(ox + c / 2, oy + c / 2 + 4, "x", { "text-anchor": "middle", "font-size": "12", fill: "#991b1b" }));
    svg.appendChild(svgTxt(ox + S + 8, oy + 14, "x = " + G.nice(x), { "text-anchor": "start", fill: "#991b1b", "font-size": "12" }));
  }
  function drawFence(v) {
    var Pv = v.P || 24, x = v.x || Pv / 4, along = v.along || Pv / 2;
    var wallY = 36, left = 40, W = 240, maxD = 140, d = Math.max(24, Math.min(maxD, maxD * (2 * x / Pv)));
    var w = Math.max(30, W * (along / Pv));
    var bx = left + (W - w) / 2;
    svg.appendChild(svgEl("line", { x1: left, y1: wallY, x2: left + W, y2: wallY, stroke: "#111827", "stroke-width": "6" }));
    svg.appendChild(svgTxt(left + W / 2, 22, "wall", { "text-anchor": "middle" }));
    svg.appendChild(svgEl("rect", { x: bx, y: wallY, width: w, height: d, fill: "#ecfdf5", stroke: "#047857", "stroke-width": "2" }));
    svg.appendChild(svgTxt(bx - 8, wallY + d / 2, "x = " + G.nice(x), { "text-anchor": "end" }));
    svg.appendChild(svgTxt(bx + w + 8, wallY + d / 2, "x = " + G.nice(x), { "text-anchor": "start" }));
    svg.appendChild(svgTxt(bx + w / 2, wallY + d + 18, "P \u2212 2x = " + G.nice(along), { "text-anchor": "middle" }));
  }
  function drawCan(v) {
    var r = v.r || 3, h = v.h || 6, open = !!v.open;
    var cx = 58, cy = 118, R = 34, H = Math.max(48, Math.min(120, 20 * h / Math.max(r, 0.4)));
    var rx = 110, top = 40 + Math.max(0, 120 - H) / 2;
    svg.appendChild(svgEl("circle", { cx: cx, cy: cy, r: R, fill: "#e0f2fe", stroke: "#0369a1", "stroke-width": "2" }));
    svg.appendChild(svgEl("line", { x1: cx, y1: cy, x2: cx + R, y2: cy, stroke: "#b91c1c", "stroke-width": "1.8" }));
    svg.appendChild(svgTxt(cx, cy + R + 16, "r = " + dp2(r), { "text-anchor": "middle", fill: "#b91c1c", "font-size": "13" }));
    svg.appendChild(svgEl("rect", { x: rx, y: top, width: 120, height: H, fill: "#f8fafc", stroke: "#0369a1", "stroke-width": "2" }));
    svg.appendChild(svgEl("ellipse", { cx: rx + 60, cy: top + H, rx: 60, ry: 12, fill: "#e0f2fe", stroke: "#0369a1", "stroke-width": "2" }));
    if (open) {
      svg.appendChild(svgEl("ellipse", { cx: rx + 60, cy: top, rx: 60, ry: 12, fill: "#fff", stroke: "#0369a1", "stroke-width": "2", "stroke-dasharray": "5 4" }));
    } else {
      svg.appendChild(svgEl("ellipse", { cx: rx + 60, cy: top, rx: 60, ry: 12, fill: "#bae6fd", stroke: "#0369a1", "stroke-width": "2" }));
      svg.appendChild(svgTxt(rx + 60, top - 10, "lid", { "text-anchor": "middle", "font-size": "12" }));
    }
    svg.appendChild(svgTxt(rx + 128, top + H / 2, "h = " + dp2(h), { "text-anchor": "start", "font-size": "13" }));
  }
  function fitView(res) {
    var xs = [], ys = [], i, t, y, lo, hi, pad;
    var dom = res.domain || {};
    if (dom.all) {
      (res.stats || []).forEach(function (s) { if (isFinite(s.x)) xs.push(s.x); });
      if (state.mx != null) xs.push(state.mx);
      if (!xs.length) xs.push(0, 4);
      lo = Math.min.apply(null, xs) - 2;
      hi = Math.max.apply(null, xs) + 2;
    } else if (dom.pos) {
      lo = 0.15;
      hi = Math.max(8, (res.x || 3) * 3);
    } else {
      lo = (dom.lo != null ? dom.lo : 0) - (dom.loOpen ? 0.05 : 0.15) * Math.max(1, (dom.hi || 1) - (dom.lo || 0));
      hi = (dom.hi != null ? dom.hi : 4) + (dom.hiOpen ? 0.05 : 0.15) * Math.max(1, (dom.hi || 1) - (dom.lo || 0));
    }
    for (i = 0; i <= 80; i++) {
      t = lo + (hi - lo) * i / 80;
      y = res.f(t);
      if (isFinite(y) && Math.abs(y) < 1e6) ys.push(y);
    }
    (res.stats || []).forEach(function (s) { if (s.inDomain && isFinite(s.yPlot != null ? s.yPlot : s.y)) ys.push(s.yPlot != null ? s.yPlot : s.y); });
    (res.ends || []).forEach(function (e) { if (isFinite(e.y)) ys.push(e.y); });
    if (!ys.length) ys = [-2, 8];
    var ymin = Math.min.apply(null, ys), ymax = Math.max.apply(null, ys);
    if (!(ymax > ymin)) { ymin -= 2; ymax += 2; }
    pad = 0.22 * (ymax - ymin) + 0.8;
    plot.setRange(lo, hi, ymin - pad, ymax + pad);
  }
  function paintMethod(res) {
    method.replaceChildren();
    (res.lines || []).forEach(function (tex) {
      var line = el("div", "ms-opt-line");
      line.setAttribute("data-tex", tex);
      line.textContent = "\\(" + tex + "\\)";
      method.appendChild(line);
    });
    jax(method);
  }
  function paintSnaps(res) {
    snaps.replaceChildren();
    snaps.appendChild(el("span", "ms-opt-k", "Stationary point(s)"));
    (res.stats || []).filter(function (s) { return s.inDomain; }).forEach(function (s, i) {
      var lab = "Stationary point " + (i + 1);
      var b = btn(lab, function () { setMarker(s.x); }, lab);
      snaps.appendChild(b);
    });
  }
  function paintOut() {
    reset.hidden = !state.edited;
    var res = solve(specNow());
    view.res = res;
    plot.opts.xName = res.varName || "x";
    plot.opts.yName = res.scalePi ? "S/\u03c0" : (res.objName || "y");
    err.textContent = res.error || "";
    domain.textContent = res.error ? "" : ("Variable " + (res.varName || "x") + (res.domainTex ? ", domain " : "") );
    domain.hidden = !!res.error;
    if (!res.error && res.domainTex) {
      domain.textContent = "";
      var dlab = el("span", "", "Variable " + res.varName + ", domain ");
      var dmath = el("span", "ms-opt-dmath");
      dmath.textContent = "\\(" + res.domainTex + "\\)";
      domain.appendChild(dlab);
      domain.appendChild(dmath);
      jax(domain);
    }
    obj.textContent = "";
    if (!res.error && res.objTex) {
      obj.textContent = "\\(" + res.objTex + "\\)";
      jax(obj);
    }
    paintSketch(res);
    paintMethod(res);
    paintSnaps(res);
    var mx = state.marker != null && isFinite(state.marker) ? state.marker : (res.x != null ? res.x : 0);
    state.mx = mx;
    paintRead();
    if (!res.error) fitView(res);
    else plot.requestRender();
    var inn = (res.stats || []).filter(function (s) { return s.inDomain; })[0];
    host.setAttribute("data-ready", "1");
    host.setAttribute("data-chip", state.id);
    host.setAttribute("data-edited", state.edited ? "1" : "0");
    host.setAttribute("data-err", res.error || "");
    host.setAttribute("data-x", inn ? String(inn.x) : (res.x != null ? String(res.x) : ""));
    host.setAttribute("data-v", inn ? String(inn.y) : (res.y != null ? String(res.y) : ""));
    host.setAttribute("data-r", res.r != null ? String(res.r) : "");
    host.setAttribute("data-h", res.h != null ? String(res.h) : "");
    host.setAttribute("data-open", state.open ? "1" : "0");
    host.setAttribute("data-rel", res.lines && res.lines.indexOf("h=r") >= 0 ? "h=r" : (res.lines && res.lines.indexOf("h=2r") >= 0 ? "h=2r" : ""));
    host.setAttribute("data-method", (res.lines || []).join("|"));
  }
  function render() {
    var pre = PRESETS.filter(function (p) { return p.id === state.id; })[0] || PRESETS[0];
    Object.keys(chipBtns).forEach(function (id) { chipBtns[id].setAttribute("aria-pressed", id === state.id ? "true" : "false"); });
    stem.textContent = pre.stem;
    src.textContent = "Source: " + pre.source;
    paintParams();
    paintOut();
  }
  applyPreset(PRESETS[0], false);
  if (root.msWidget && root.msWidget.armPresent) {
    root.msWidget.armPresent(host, { onChange: function () { plot.resize(); plot.requestRender(); } });
  }
  if (root.msQBlock && root.msQBlock.mount) {
    root.msQBlock.mount(qs, "IGCSE-18.7", QUESTIONS, function (id) {
      var spec = SHOW[id];
      if (!spec) return;
      applyPreset({ id: "free", kind: "free", label: "Free curve", source: "Free curve", stem: PRESETS[7].stem, coeffs: spec.coeffs, marker: spec.marker }, true);
    });
  }
}

function register() {
  if (!root.msGraph || !root.msWidget || !root.msWidget.kinds) { setTimeout(register, 30); return; }
  var W = root.msWidget;
  if (W.kinds.__opt) { if (W.scan) W.scan(root.document); return; }
  W.kinds.__opt = true;
  W.kinds["context-optimise"] = function (node) {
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
