(function (root) {
"use strict";
var E = root.msExact;
if (!E && typeof require === "function") E = require("./widget-exact.js");
var Q = E.Q, ZERO = Q.make(0), ONE = Q.make(1), NEG1 = Q.make(-1);
var PI = Math.PI;
var TANB = { "pi/6": PI / 6, "pi/4": PI / 4, "pi/3": PI / 3 };
var TANBTEX = { "pi/6": "\\dfrac{\\pi}{6}", "pi/4": "\\dfrac{\\pi}{4}", "pi/3": "\\dfrac{\\pi}{3}" };

function formatSf3(x) {
  if (!isFinite(x)) return "";
  if (x === 0) return "0";
  var s = Number(x).toPrecision(3);
  if (/e/i.test(s)) return s.replace(/e\+/i, "e").replace(/e/i, "e");
  return String(Number(s));
}
function toQ(v) {
  if (v == null || v === "") return null;
  if (Array.isArray(v) && typeof v[0] === "bigint") return v;
  if (typeof v === "number") {
    if (!Number.isFinite(v)) return null;
    if (Number.isInteger(v)) return Q.make(v);
    return null;
  }
  var s = String(v).trim().replace(/\s+/g, "");
  if (!s || /[.]/.test(s)) return null;
  return Q.parse(s);
}
function qn(q) { return q ? Number(q[0]) / Number(q[1]) : NaN; }
function absQ(q) { return q && Q.cmp(q, ZERO) < 0 ? Q.neg(q) : q; }
function brNeg(q) { return q && Q.cmp(q, ZERO) < 0 ? "\\left(" + Q.tex(q) + "\\right)" : Q.tex(q); }
function leadTex(q) {
  if (!q) return "";
  if (Q.cmp(q, ZERO) < 0) {
    var a = Q.neg(q);
    return a[1] === 1n ? "-" + a[0].toString() : "-\\dfrac{" + a[0].toString() + "}{" + a[1].toString() + "}";
  }
  return Q.tex(q);
}
function wrapSub(tex) {
  if (!tex) return "0";
  if (tex.charAt(0) === "-") return "\\left(" + tex + "\\right)";
  return tex;
}
function parseLim(v) {
  if (v == null || v === "") return null;
  if (v && v.s3) return v;
  if (Array.isArray(v) && typeof v[0] === "bigint") return v;
  var s = String(v).trim().replace(/\s+/g, "").replace(/√/g, "sqrt").replace(/\\sqrt\{3\}/g, "sqrt3");
  if (s === "sqrt3") return { s3: true, q: ONE };
  if (s === "-sqrt3") return { s3: true, q: NEG1 };
  if (s === "2sqrt3") return { s3: true, q: Q.make(2) };
  if (s === "-2sqrt3") return { s3: true, q: Q.make(-2) };
  return toQ(v);
}
function limN(L) {
  if (!L) return NaN;
  if (L.s3) return qn(L.q) * Math.sqrt(3);
  return qn(L);
}
function limTex(L) {
  if (!L) return "";
  if (L.s3) {
    if (Q.eq(L.q, ONE)) return "\\sqrt{3}";
    if (Q.eq(L.q, NEG1)) return "-\\sqrt{3}";
    return leadTex(L.q) + "\\sqrt{3}";
  }
  return Q.tex(L);
}
function limShow(v) {
  if (v == null || v === "") return "";
  var L = parseLim(v);
  if (L && L.s3) return (Q.eq(L.q, ONE) ? "" : Q.eq(L.q, NEG1) ? "-" : Q.str(L.q)) + "\u221a3";
  return String(v);
}
function tanBShow(tanB) {
  if (tanB === "pi/6") return "\u03c0/6";
  if (tanB === "pi/4") return "\u03c0/4";
  return "\u03c0/3";
}
function mulLim(q, L) {
  if (!q || !L) return null;
  if (L.s3) return { s3: true, q: Q.mul(q, L.q) };
  return Q.mul(q, L);
}
function divLim(L, q) {
  if (!L || !q || Q.is0(q)) return null;
  if (L.s3) return { s3: true, q: Q.div(L.q, q) };
  return Q.div(L, q);
}
function argAtan(m, b, L) { return divLim(mulLim(m, L), b); }
function intFull(lo, hi, integrand) {
  return "\\int_{" + lo + "}^{" + hi + "}" + (integrand || "") + "\\,\\mathrm{d}x";
}
function revNote(p, q, integrand) {
  return limN(q) < limN(p) ? "\\text{upper limit < lower limit, so the integral is negative of }" + intFull(limTex(q), limTex(p), integrand) : "";
}
function splitTop(tex, seps) {
  var rows = [], buf = "", depth = 0, i, ch, prev, cmd;
  for (i = 0; i < tex.length; i++) {
    ch = tex.charAt(i);
    if (ch === "\\") {
      cmd = tex.slice(i).match(/^\\(?:left|right|lvert|rvert|bigl|bigr|Bigl|Bigr|vert)\b|^\\[|\\]/);
      if (cmd) {
        if (/^\\(?:left|lvert|bigl|Bigl|vert|\[)$/.test(cmd[0]) || cmd[0] === "\\lvert") depth++;
        else if (/^\\(?:right|rvert|bigr|Bigr|vert|\\])$/.test(cmd[0])) depth = Math.max(0, depth - 1);
        buf += cmd[0];
        i += cmd[0].length - 1;
        continue;
      }
    }
    if (ch === "{" || ch === "(" || ch === "[") depth++;
    else if (ch === "}" || ch === ")" || ch === "]") depth = Math.max(0, depth - 1);
    prev = buf.replace(/\s+$/g, "").slice(-1);
    if (depth === 0 && seps.indexOf(ch) >= 0 && buf && !(ch === "-" && (!prev || "+-=(,\\".indexOf(prev) >= 0))) {
      rows.push(buf);
      buf = ch;
    } else buf += ch;
  }
  if (buf) rows.push(buf);
  return rows.length ? rows : [tex];
}
function splitRows(tex, level) {
  var parts = [String(tex || "")], out = [], i, bits, j;
  if (level >= 1) {
    for (i = 0; i < parts.length; i++) {
      bits = splitTop(parts[i], "=");
      for (j = 0; j < bits.length; j++) out.push(bits[j]);
    }
    parts = out;
    out = [];
  }
  if (level >= 2) {
    for (i = 0; i < parts.length; i++) {
      bits = splitTop(parts[i], "+-");
      for (j = 0; j < bits.length; j++) out.push(bits[j]);
    }
    parts = out;
    out = [];
  }
  return parts;
}
function xoaSimp(a) {
  var n = a[0], d = a[1];
  var num = n * d, denC = n * n, denX = d * d;
  var g = num < 0n ? -num : num;
  function gcdB(x, y) { x = x < 0n ? -x : x; y = y < 0n ? -y : y; while (y) { var t = x % y; x = y; y = t; } return x || 1n; }
  g = gcdB(g, gcdB(denC, denX));
  num /= g; denC /= g; denX /= g;
  var den = (denC === 1n ? "1" : denC.toString()) + (denX === 1n ? "+x^{2}" : "+" + denX.toString() + "x^{2}");
  var neg = num < 0n;
  var nn = (neg ? -num : num).toString();
  return (neg ? "-" : "") + "\\dfrac{" + nn + "}{" + den + "}";
}
function plusQ(q) {
  if (!q || Q.is0(q)) return "";
  return Q.cmp(q, ZERO) < 0 ? Q.tex(q) : "+" + Q.tex(q);
}
function coefPrefix(q) {
  if (!q || Q.eq(q, ONE)) return "";
  if (Q.eq(q, NEG1)) return "-";
  return Q.tex(q);
}
function kTimes(k, body) {
  if (Q.eq(k, ONE)) return body;
  if (Q.eq(k, NEG1)) return "(-" + body + ")";
  return brNeg(k) + body;
}
function kTimesFrac(k, frac) {
  if (Q.eq(k, ONE)) return frac;
  if (Q.eq(k, NEG1)) return "-" + frac;
  return Q.tex(k) + "\\times" + frac;
}
function kxInner(k) { return kTimes(k, "x"); }
function tanInv(arg) { return arg === "x" ? "\\tan^{-1}x" : "\\tan^{-1}\\left(" + arg + "\\right)"; }
function argMxB(m, b) {
  var r = Q.div(m, b);
  if (!r) return "x";
  if (Q.eq(r, ONE)) return "x";
  if (Q.eq(r, NEG1)) return "-x";
  if (r[1] === 1n) return (Q.cmp(r, ZERO) < 0 ? "\\left(" + Q.tex(r) + "\\right)" : Q.tex(r)) + "x";
  var n = r[0].toString(), d = r[1].toString();
  if (r[0] < 0n) n = (-r[0]).toString();
  var core = r[0] === 1n || r[0] === -1n ? "\\dfrac{x}{" + d + "}" : "\\dfrac{" + n + "x}{" + d + "}";
  return r[0] < 0n ? "-" + core : core;
}
function denAtan(b, m) {
  var b2 = Q.mul(b, b), m2 = Q.mul(m, m);
  if (Q.eq(m2, ONE)) return Q.tex(b2) + "+x^{2}";
  return Q.tex(b2) + "+" + Q.tex(m2) + "x^{2}";
}
function integTex(c, b, m) {
  var den = denAtan(b, m);
  return Q.eq(c, ONE) ? "\\dfrac{1}{" + den + "}" : "\\dfrac{" + Q.tex(c) + "}{" + den + "}";
}
function lnArg(q) {
  if (!q || Q.cmp(q, ZERO) <= 0) return "";
  if (q[1] === 1n) return q[0].toString();
  return Q.tex(q);
}
function kLn(k, r) {
  if (!k || !r || Q.cmp(r, ZERO) <= 0) return { error: "The logarithm is not defined." };
  if (Q.is0(k) || Q.eq(r, ONE)) return { tex: "0", exact: "0", val: 0, sf: "0", k: k, r: r };
  var kk = k, rr = r;
  if (Q.cmp(rr, ONE) < 0) { kk = Q.neg(kk); rr = Q.div(ONE, rr); }
  var val = qn(kk) * Math.log(qn(rr));
  var arg = lnArg(rr), tex;
  if (Q.eq(kk, ONE)) tex = "\\ln" + (rr[1] === 1n ? arg : arg);
  else if (Q.eq(kk, NEG1)) tex = "-\\ln" + arg;
  else tex = Q.tex(kk) + "\\ln" + arg;
  if (Q.eq(kk, ONE) && rr[1] === 1n) tex = "\\ln" + arg;
  if (Q.eq(kk, NEG1) && rr[1] === 1n) tex = "-\\ln" + arg;
  return { tex: tex, exact: tex, val: val, sf: formatSf3(val), k: kk, r: rr };
}
function atanPi(arg) {
  if (!arg) return null;
  if (arg.s3) {
    var c = arg.q;
    if (Q.eq(c, ONE)) return { k: Q.make(1, 3), tex: "\\dfrac{\\pi}{3}" };
    if (Q.eq(c, NEG1)) return { k: Q.make(-1, 3), tex: "-\\dfrac{\\pi}{3}" };
    if (Q.eq(c, Q.make(1, 3))) return { k: Q.make(1, 6), tex: "\\dfrac{\\pi}{6}" };
    if (Q.eq(c, Q.make(-1, 3))) return { k: Q.make(-1, 6), tex: "-\\dfrac{\\pi}{6}" };
    return null;
  }
  if (Q.is0(arg)) return { k: ZERO, tex: "0" };
  if (Q.eq(arg, ONE)) return { k: Q.make(1, 4), tex: "\\dfrac{\\pi}{4}" };
  if (Q.eq(arg, NEG1)) return { k: Q.make(-1, 4), tex: "-\\dfrac{\\pi}{4}" };
  var sq = Q.mul(arg, arg);
  if (Q.eq(sq, Q.make(3))) return Q.cmp(arg, ZERO) > 0 ? { k: Q.make(1, 3), tex: "\\dfrac{\\pi}{3}" } : { k: Q.make(-1, 3), tex: "-\\dfrac{\\pi}{3}" };
  if (Q.eq(sq, Q.make(1, 3))) return Q.cmp(arg, ZERO) > 0 ? { k: Q.make(1, 6), tex: "\\dfrac{\\pi}{6}" } : { k: Q.make(-1, 6), tex: "-\\dfrac{\\pi}{6}" };
  return null;
}
function argTex(arg) {
  if (!arg) return "0";
  if (arg.s3) return limTex(arg);
  if (arg[1] === 1n) return Q.tex(arg);
  return Q.tex(arg);
}
function tanInvArg(arg) {
  if (!arg || (!arg.s3 && Q.is0(arg))) return "\\tan^{-1}0";
  if (!arg.s3 && arg[1] === 1n && Q.cmp(arg, ZERO) > 0) return "\\tan^{-1}" + arg[0].toString();
  return tanInv(argTex(arg));
}
function defAtanTex(coef, argQ, argP) {
  var tq = tanInvArg(argQ), tp = tanInvArg(argP);
  var p0 = !argP || (!argP.s3 && Q.is0(argP));
  var q0 = !argQ || (!argQ.s3 && Q.is0(argQ));
  if (p0) {
    if (Q.eq(coef, ONE)) return tq;
    if (Q.eq(coef, NEG1)) return "-" + tq;
    return coefPrefix(coef) + tq;
  }
  if (q0) {
    var pos = defAtanTex(coef, argP, null);
    return pos.charAt(0) === "-" ? pos.slice(1) : "-" + pos;
  }
  return coefPrefix(coef) + "\\bigl(" + tq + "-" + wrapSub(tp) + "\\bigr)";
}
function hitsZeroQuad(c, p, q) {
  var lo = Math.min(p, q), hi = Math.max(p, q), cn = qn(c);
  if (!isFinite(cn) || !isFinite(lo) || !isFinite(hi)) return true;
  if (cn > 1e-12) return false;
  if (Math.abs(cn) <= 1e-12) return lo <= 0 && 0 <= hi;
  var s = Math.sqrt(-cn);
  return (lo - 1e-12 <= s && s <= hi + 1e-12) || (lo - 1e-12 <= -s && -s <= hi + 1e-12);
}
function hitsZeroCube(c, p, q) {
  var lo = Math.min(p, q), hi = Math.max(p, q), cn = qn(c);
  if (!isFinite(cn) || !isFinite(lo) || !isFinite(hi)) return true;
  var r = -Math.cbrt(cn);
  return lo - 1e-12 <= r && r <= hi + 1e-12;
}
function finish(o) {
  o.method = o.method || [];
  if (o.error) return o;
  if (o.sf == null && o.val != null && isFinite(o.val)) o.sf = formatSf3(o.val);
  return o;
}

function kxNum(k) {
  if (Q.cmp(k, ZERO) < 0) return "-" + (Q.eq(Q.neg(k), ONE) ? "" : Q.tex(Q.neg(k)));
  return Q.tex(k);
}
function kx2Num(twoK) {
  if (Q.eq(twoK, ONE)) return "x";
  if (Q.eq(twoK, NEG1)) return "-x";
  if (Q.cmp(twoK, ZERO) < 0) return "-" + Q.tex(Q.neg(twoK)) + "x";
  return Q.tex(twoK) + "x";
}
function leadFrac(numQ, denTex) {
  if (Q.cmp(numQ, ZERO) < 0) return "-\\dfrac{" + Q.tex(Q.neg(numQ)) + "}{" + denTex + "}";
  return "\\dfrac{" + Q.tex(numQ) + "}{" + denTex + "}";
}
function solveDiffKx(k, c) {
  if (!k) return finish({ error: "Enter k as an integer or a fraction a/b." });
  if (Q.is0(k)) return finish({ error: "k must not be 0." });
  var k2 = Q.mul(k, k);
  var deriv = leadFrac(k, "1+" + Q.tex(k2) + "x^{2}");
  var method = [
    "\\dfrac{\\mathrm{d}y}{\\mathrm{d}x}=" + leadFrac(k, "1+(" + kxInner(k) + ")^{2}"),
    "=" + deriv
  ];
  var out = { tab: "diff", form: "kx", method: method, deriv: deriv, exact: deriv, answer: deriv };
  if (!c) return finish(out);
  var den = Q.add(ONE, Q.mul(k2, Q.mul(c, c)));
  var raw = Q.div(k, den);
  var shown = leadFrac(k, Q.tex(den));
  method.push("\\text{At }x=" + Q.tex(c) + ":");
  var shownK = (k[1] !== 1n || den[1] !== 1n) ? leadTex(raw) : shown;
  method.push(shownK);
  if (leadTex(raw) !== shownK) method.push("=" + leadTex(raw));
  var val = qn(raw);
  method.push("\\approx " + formatSf3(val));
  out.grad = Q.str(raw);
  out.exact = leadTex(raw);
  out.answer = Q.str(raw);
  out.val = val;
  out.sf = formatSf3(val);
  out.gQ = raw;
  return finish(out);
}
function solveDiffXoa(a, c) {
  if (!a) return finish({ error: "Enter a as an integer or a fraction a/b." });
  if (Q.is0(a)) return finish({ error: "a must not be 0." });
  var a2 = Q.mul(a, a);
  var deriv = xoaSimp(a);
  var method;
  if (a[1] !== 1n) {
    method = ["\\dfrac{\\mathrm{d}y}{\\mathrm{d}x}=" + deriv];
  } else {
    method = [
      "\\dfrac{\\mathrm{d}y}{\\mathrm{d}x}=\\dfrac{1}{" + brNeg(a) + "}\\times\\dfrac{" + Q.tex(a2) + "}{" + Q.tex(a2) + "+x^{2}}",
      "=" + deriv
    ];
  }
  var out = { tab: "diff", form: "xoa", method: method, deriv: deriv, exact: deriv, answer: deriv };
  if (!c) return finish(out);
  var den = Q.add(a2, Q.mul(c, c));
  var raw = Q.div(a, den);
  method.push("\\text{At }x=" + Q.tex(c) + ":");
  var shown = (a[1] !== 1n || den[1] !== 1n) ? leadTex(raw) : leadFrac(a, Q.tex(den));
  method.push(shown);
  if (leadTex(raw) !== shown) method.push("=" + leadTex(raw));
  var val = qn(raw);
  method.push("\\approx " + formatSf3(val));
  out.grad = Q.str(raw);
  out.exact = leadTex(raw);
  out.answer = Q.str(raw);
  out.val = val;
  out.sf = formatSf3(val);
  out.gQ = raw;
  return finish(out);
}
function solveDiffKx2(k, c) {
  if (!k) return finish({ error: "Enter k as an integer or a fraction a/b." });
  if (Q.is0(k)) return finish({ error: "k must not be 0." });
  var twoK = Q.mul(Q.make(2), k);
  var k2 = Q.mul(k, k);
  var num = kx2Num(twoK);
  var body = num.charAt(0) === "-" ? num.slice(1) : num;
  var sign = num.charAt(0) === "-" ? "-" : "";
  var deriv = sign + "\\dfrac{" + body + "}{1+" + Q.tex(k2) + "x^{4}}";
  var method = [
    "\\dfrac{\\mathrm{d}y}{\\mathrm{d}x}=" + sign + "\\dfrac{" + body + "}{1+(" + kTimes(k, "x^{2}") + ")^{2}}",
    "=" + deriv
  ];
  var out = { tab: "diff", form: "kx2", method: method, deriv: deriv, exact: deriv, answer: deriv };
  if (!c) return finish(out);
  var nG = Q.mul(twoK, c);
  var den = Q.add(ONE, Q.mul(k2, Q.pow(c, 4)));
  var raw = Q.div(nG, den);
  method.push("\\text{At }x=" + Q.tex(c) + ":");
  var shown = (nG[1] !== 1n || den[1] !== 1n) ? leadTex(raw) : leadFrac(nG, Q.tex(den));
  method.push(shown);
  if (leadTex(raw) !== shown) method.push("=" + leadTex(raw));
  var val = qn(raw);
  method.push("\\approx " + formatSf3(val));
  out.grad = Q.str(raw);
  out.exact = leadTex(raw);
  out.answer = Q.str(raw);
  out.val = val;
  out.sf = formatSf3(val);
  out.gQ = raw;
  return finish(out);
}
function solveAtan(c, b, m, p, q) {
  if (!c) return finish({ error: "Enter c as an integer or a fraction a/b." });
  if (!b) return finish({ error: "Enter b as an integer or a fraction a/b." });
  if (!m) return finish({ error: "Enter m as an integer or a fraction a/b." });
  if (Q.is0(c)) return finish({ error: "c must not be 0." });
  if (Q.is0(b)) return finish({ error: "b must not be 0." });
  if (Q.is0(m)) return finish({ error: "m must not be 0." });
  var coef = Q.div(c, Q.mul(b, m));
  var method = [];
  var antiCore = coefPrefix(coef) + tanInv(argMxB(m, b)) + "+c";
  if (Q.eq(m, ONE)) {
    method.push("a=" + Q.tex(b));
    method.push(antiCore);
  } else {
    method.push("\\int " + integTex(c, b, m) + "\\,\\mathrm{d}x");
    method.push("=" + antiCore);
  }
  var anti = antiCore;
  var out = { tab: "rec", form: "atan", method: method, exact: anti, answer: anti, anti: anti, c: c, b: b, m: m, coef: coef };
  if (p == null && q == null) return finish(out);
  if (p == null || q == null) return finish({ error: "Enter both limits or leave both blank." });
  var note = revNote(p, q, integTex(c, b, m));
  if (note) method.push(note);
  var argP = argAtan(m, b, p), argQ = argAtan(m, b, q);
  var sp = atanPi(argP), sq = atanPi(argQ);
  method.push("\\text{From }" + limTex(p) + "\\text{ to }" + limTex(q) + ":");
  if (sp && sq) {
    method.push(coefPrefix(coef) + "\\bigl(" + sq.tex + "-" + wrapSub(sp.tex) + "\\bigr)");
    var kPi = Q.mul(coef, Q.sub(sq.k, sp.k));
    method.push("=" + leadTex(kPi) + "\\pi");
    method.push("k=" + leadTex(kPi));
    var val = qn(kPi) * PI;
    out.k = Q.str(kPi);
    out.kQ = kPi;
    out.exact = leadTex(kPi) + "\\pi";
    out.answer = Q.str(kPi) + " pi";
    out.val = val;
    out.sf = formatSf3(val);
    out.p = p;
    out.q = q;
    return finish(out);
  }
  var exactDef = defAtanTex(coef, argQ, argP);
  method.push(exactDef);
  var val2 = qn(coef) * (Math.atan(limN(argQ)) - Math.atan(limN(argP)));
  method.push("\\approx " + formatSf3(val2));
  out.exact = exactDef;
  out.answer = exactDef;
  out.val = val2;
  out.sf = formatSf3(val2);
  out.p = p;
  out.q = q;
  return finish(out);
}
function solveQuad(a, c, p, q) {
  if (!a) return finish({ error: "Enter the numerator coefficient a." });
  if (Q.is0(a)) return finish({ error: "a must not be 0." });
  if (!c) return finish({ error: "Enter c as an integer or a fraction a/b." });
  var k = Q.div(a, Q.make(2));
  var fx = "x^{2}" + plusQ(c);
  var method, anti;
  if (Q.eq(k, ONE)) {
    method = ["f'(x)=2x\\text{ matches the numerator}", "\\ln\\lvert " + fx + "\\rvert+c"];
    anti = "\\ln\\lvert " + fx + "\\rvert+c";
  } else {
    method = [
      "f(x)=" + fx + ",\\ f'(x)=2x",
      "\\dfrac{" + (Q.eq(a, ONE) ? "x" : Q.tex(a) + "x") + "}{" + fx + "}=" + kTimesFrac(k, "\\dfrac{2x}{" + fx + "}"),
      coefPrefix(k) + "\\ln\\lvert " + fx + "\\rvert+c"
    ];
    anti = coefPrefix(k) + "\\ln\\lvert " + fx + "\\rvert+c";
  }
  var out = { tab: "rec", form: "quad", method: method, exact: anti, answer: anti, anti: anti };
  if (p == null && q == null) return finish(out);
  if (p == null || q == null) return finish({ error: "Enter both limits or leave both blank." });
  var note = revNote(p, q, "\\dfrac{" + (Q.eq(a, ONE) ? "x" : Q.tex(a) + "x") + "}{x^{2}" + plusQ(c) + "}");
  if (note) method.push(note);
  if (hitsZeroQuad(c, limN(p), limN(q))) return finish({ error: "f(x)=x\u00b2+c is zero or changes sign on [p, q]." });
  var fp = Q.add(Q.mul(p, p), c), fq = Q.add(Q.mul(q, q), c);
  var r = Q.div(absQ(fq), absQ(fp));
  var ln = kLn(k, r);
  if (ln.error) return finish({ error: ln.error });
  method.push("\\text{From }" + limTex(p) + "\\text{ to }" + limTex(q) + ":");
  if (Q.eq(absQ(fp), ONE)) method.push(coefPrefix(k) + "\\ln" + lnArg(absQ(fq)));
  else method.push(coefPrefix(k) + "\\ln\\left\\lvert\\dfrac{" + Q.tex(fq) + "}{" + Q.tex(fp) + "}\\right\\rvert");
  if (method[method.length - 1] !== ln.tex) method.push("=" + ln.tex);
  method.push("\\approx " + ln.sf);
  out.exact = ln.tex;
  out.answer = ln.tex;
  out.val = ln.val;
  out.sf = ln.sf;
  out.p = p;
  out.q = q;
  return finish(out);
}
function solveCube(a, c, p, q) {
  if (!a) return finish({ error: "Enter the numerator coefficient a." });
  if (Q.is0(a)) return finish({ error: "a must not be 0." });
  if (!c) return finish({ error: "Enter c as an integer or a fraction a/b." });
  var k = Q.div(a, Q.make(3));
  var fx = "x^{3}" + plusQ(c);
  var method, anti;
  if (Q.eq(k, ONE)) {
    method = ["f'(x)=3x^{2}\\text{ matches the numerator}", "\\ln\\lvert " + fx + "\\rvert+c"];
    anti = "\\ln\\lvert " + fx + "\\rvert+c";
  } else {
    method = [
      "f(x)=" + fx + ",\\ f'(x)=3x^{2}",
      "\\dfrac{" + (Q.eq(a, ONE) ? "x^{2}" : Q.tex(a) + "x^{2}") + "}{" + fx + "}=" + kTimesFrac(k, "\\dfrac{3x^{2}}{" + fx + "}"),
      coefPrefix(k) + "\\ln\\lvert " + fx + "\\rvert+c"
    ];
    anti = coefPrefix(k) + "\\ln\\lvert " + fx + "\\rvert+c";
  }
  var out = { tab: "rec", form: "cube", method: method, exact: anti, answer: anti, anti: anti };
  if (p == null && q == null) return finish(out);
  if (p == null || q == null) return finish({ error: "Enter both limits or leave both blank." });
  var noteC = revNote(p, q, "\\dfrac{" + (Q.eq(a, ONE) ? "x^{2}" : Q.tex(a) + "x^{2}") + "}{x^{3}" + plusQ(c) + "}");
  if (noteC) method.push(noteC);
  if (hitsZeroCube(c, limN(p), limN(q))) return finish({ error: "f(x)=x\u00b3+c is zero or changes sign on [p, q]." });
  var fp = Q.add(Q.pow(p, 3), c), fq = Q.add(Q.pow(q, 3), c);
  var r = Q.div(absQ(fq), absQ(fp));
  var ln = kLn(k, r);
  if (ln.error) return finish({ error: ln.error });
  method.push("\\text{From }" + limTex(p) + "\\text{ to }" + limTex(q) + ":");
  if (Q.eq(absQ(fp), ONE)) method.push(coefPrefix(k) + "\\ln" + lnArg(absQ(fq)));
  else method.push(coefPrefix(k) + "\\ln\\left\\lvert\\dfrac{" + Q.tex(fq) + "}{" + Q.tex(fp) + "}\\right\\rvert");
  if (method[method.length - 1] !== ln.tex) method.push("=" + ln.tex);
  method.push("\\approx " + ln.sf);
  out.exact = ln.tex;
  out.answer = ln.tex;
  out.val = ln.val;
  out.sf = ln.sf;
  out.p = p;
  out.q = q;
  return finish(out);
}
function tanExact(tanB, rev) {
  if (tanB === "pi/6") return rev ? "-\\dfrac{1}{2}\\ln\\dfrac{4}{3}" : "\\dfrac{1}{2}\\ln\\dfrac{4}{3}";
  if (tanB === "pi/4") return rev ? "-\\dfrac{1}{2}\\ln2" : "\\dfrac{1}{2}\\ln2";
  return rev ? "-\\ln2" : "\\ln2";
}
function tanVal(tanB) {
  if (tanB === "pi/6") return 0.5 * Math.log(4 / 3);
  if (tanB === "pi/4") return 0.5 * Math.log(2);
  return Math.log(2);
}
function tanLimN(v) {
  if (v == null || v === "") return NaN;
  if (typeof v === "number") return v;
  var s = String(v).trim().replace(/\s+/g, "");
  if (s === "0") return 0;
  if (TANB[s]) return TANB[s];
  if (s === "\u03c0/6" || s === "pi/6") return PI / 6;
  if (s === "\u03c0/4" || s === "pi/4") return PI / 4;
  if (s === "\u03c0/3" || s === "pi/3") return PI / 3;
  var L = parseLim(v);
  return L ? limN(L) : NaN;
}
function solveTan(tanB, p, q) {
  tanB = tanB || "pi/3";
  if (!TANB[tanB] && p == null) return finish({ error: "Upper limit b is π/6, π/4 or π/3." });
  var rev = false, fromT = "0", toT = TANBTEX[tanB] || TANBTEX["pi/3"];
  if (p != null && q != null) {
    var pn = tanLimN(p), qn0 = tanLimN(q);
    if (isFinite(pn) && isFinite(qn0) && qn0 < pn) { rev = true; fromT = TANBTEX[tanB] || TANBTEX["pi/3"]; toT = "0"; }
  }
  var method = [
    "\\tan x=\\dfrac{\\sin x}{\\cos x}",
    "\\int\\tan x\\,\\mathrm{d}x=-\\ln\\lvert\\cos x\\rvert+c"
  ];
  if (rev) method.push("\\text{upper limit < lower limit, so the integral is negative of }" + intFull("0", TANBTEX[tanB] || "", "\\tan x"));
  method.push("\\text{From }" + fromT + "\\text{ to }" + toT + ":");
  var exact, val = tanVal(tanB);
  if (tanB === "pi/6") {
    method.push(rev ? "\\ln\\dfrac{\\sqrt{3}}{2}-\\ln 1" : "-\\ln\\dfrac{\\sqrt{3}}{2}+\\ln 1");
    method.push("=" + tanExact(tanB, rev));
    exact = tanExact(tanB, rev);
  } else if (tanB === "pi/4") {
    method.push(rev ? "\\ln\\dfrac{1}{\\sqrt{2}}-\\ln 1" : "-\\ln\\dfrac{1}{\\sqrt{2}}+\\ln 1");
    method.push("=" + tanExact(tanB, rev));
    exact = tanExact(tanB, rev);
  } else {
    method.push(rev ? "\\ln\\dfrac{1}{2}-\\ln 1" : "-\\ln\\dfrac{1}{2}+\\ln 1");
    method.push("=" + tanExact(tanB, rev));
    exact = tanExact(tanB, rev);
  }
  if (rev) val = -val;
  method.push("\\approx " + formatSf3(val));
  return finish({ tab: "rec", form: "tan", method: method, exact: exact, answer: exact, val: val, sf: formatSf3(val), tanB: tanB, p: rev ? TANB[tanB] : 0, q: rev ? 0 : TANB[tanB] });
}

var LOCKED = {
  prodx2: {
    method: [
      "\\text{Product rule: }\\dfrac{\\mathrm{d}y}{\\mathrm{d}x}=2x\\tan^{-1}x+x^2\\times\\dfrac{1}{1+x^2}",
      "=2x\\tan^{-1}x+\\dfrac{x^2}{1+x^2}",
      "\\text{At }x=1:\\ 2\\times\\dfrac{\\pi}{4}+\\dfrac{1}{2}=\\dfrac{\\pi}{2}+\\dfrac{1}{2}"
    ],
    exact: "\\dfrac{\\pi}{2}+\\dfrac{1}{2}", answer: "pi/2+1/2", val: PI / 2 + 0.5, deriv: "2x\\tan^{-1}x+\\dfrac{x^{2}}{1+x^{2}}"
  },
  mj20: {
    method: [
      "\\text{(a) Product rule: }\\dfrac{\\mathrm{d}y}{\\mathrm{d}x}=\\tan^{-1}\\left(\\frac{1}{2}x\\right)+x\\times\\dfrac{\\mathrm{d}}{\\mathrm{d}x}\\tan^{-1}\\left(\\frac{1}{2}x\\right)",
      "\\text{(a) }\\dfrac{\\mathrm{d}}{\\mathrm{d}x}\\tan^{-1}\\left(\\frac{1}{2}x\\right)=\\dfrac{1/2}{1+x^2/4}=\\dfrac{2}{4+x^2}",
      "\\text{(a) }\\dfrac{\\mathrm{d}y}{\\mathrm{d}x}=\\tan^{-1}\\left(\\frac{1}{2}x\\right)+\\dfrac{2x}{x^2+4}",
      "\\text{(b) At }x=2:\\ y=2\\tan^{-1}1=\\frac{1}{2}\\pi",
      "\\text{(b) Gradient at }x=2\\text{ is }\\frac{1}{4}\\pi+\\frac{4}{8}=\\frac{1}{4}\\pi+\\frac{1}{2}\\text{. Tangent: }y-\\frac{1}{2}\\pi=\\left(\\frac{1}{4}\\pi+\\frac{1}{2}\\right)(x-2)\\text{; put }x=0.",
      "\\text{(b) }p=\\frac{1}{2}\\pi-\\frac{1}{2}\\pi-1=-1"
    ],
    exact: "-1", answer: "-1", val: -1, pVal: "-1", deriv: "\\tan^{-1}\\left(\\frac{1}{2}x\\right)+\\dfrac{2x}{x^{2}+4}"
  },
  we183: {
    method: [
      "\\text{The derivative of }x^2+3x+1\\text{ is }2x+3\\text{, and }4x+6=2(2x+3)\\text{.}",
      "2\\ln\\lvert x^2+3x+1\\rvert+c"
    ],
    exact: "2\\ln\\lvert x^{2}+3x+1\\rvert+c", answer: "2 ln|x^2+3x+1|+c", anti: "2\\ln\\lvert x^{2}+3x+1\\rvert+c"
  },
  on24: {
    method: [
      "\\text{(a) The quotient is of the form }x^2+k\\text{.}",
      "\\text{(a) Quotient }x^2-4",
      "\\text{(a) Remainder }32\\text{, so }\\dfrac{x^4+16}{x^2+4}=x^2-4+\\dfrac{32}{x^2+4}",
      "\\text{(b) }\\displaystyle\\int(x^2-4)\\,\\mathrm{d}x=\\frac{1}{3}x^3-4x",
      "\\text{(b) }\\displaystyle\\int\\frac{32}{x^2+4}\\,\\mathrm{d}x\\text{ is of the form }p\\tan^{-1}(qx)",
      "\\text{(b) }=16\\tan^{-1}\\left(\\frac{1}{2}x\\right)",
      "\\text{(b) Limits: }\\left(8\\sqrt{3}-8\\sqrt{3}+16\\times\\frac{\\pi}{3}\\right)-\\left(\\frac{8}{3}-8+16\\times\\frac{\\pi}{4}\\right)",
      "\\text{(b) }=\\frac{16\\pi}{3}-4\\pi+\\frac{16}{3}=\\frac{4}{3}\\pi+\\frac{16}{3}=\\frac{4}{3}(\\pi+4)"
    ],
    exact: "\\dfrac{4}{3}(\\pi+4)", answer: "4(pi+4)/3", val: 4 * PI / 3 + 16 / 3, quotient: "x^2-4", remainder: "32"
  },
  on22: {
    method: [
      "\\text{(a) }\\dfrac{A}{3-x}+\\dfrac{Bx+C}{1+3x^2}",
      "\\text{(a) }5-x+6x^2=A(1+3x^2)+(Bx+C)(3-x)\\text{; use a correct method to find a constant.}",
      "\\text{(a) }A=2",
      "\\text{(a) }B=0",
      "\\text{(a) }C=1\\text{, so }\\mathrm{f}(x)=\\dfrac{2}{3-x}+\\dfrac{1}{1+3x^2}",
      "\\text{(b) }\\displaystyle\\int\\frac{2}{3-x}\\,\\mathrm{d}x=-2\\ln(3-x)",
      "\\text{(b) }\\displaystyle\\int\\frac{1}{1+3x^2}\\,\\mathrm{d}x\\text{ is of the form }b\\tan^{-1}(\\sqrt{3}x)",
      "\\text{(b) }=\\dfrac{1}{\\sqrt{3}}\\tan^{-1}(\\sqrt{3}x)",
      "\\text{(b) Limits: }-2\\ln2+2\\ln3+\\dfrac{1}{\\sqrt{3}}\\times\\dfrac{\\pi}{3}",
      "\\text{(b) }=2\\ln\\dfrac{3}{2}+\\dfrac{\\pi}{3\\sqrt{3}}"
    ],
    exact: "2\\ln\\dfrac{3}{2}+\\dfrac{\\pi}{3\\sqrt{3}}", answer: "2 ln(3/2)+pi/(3 sqrt 3)", val: 2 * Math.log(1.5) + PI / (3 * Math.sqrt(3)), pf: "2/(3-x)+1/(1+3x^2)"
  },
  mj18: {
    method: [
      "\\text{(i) Use }\\sin2x=2\\sin x\\cos x\\text{ and }\\cos2x=1-2\\sin^2x\\text{: }\\dfrac{2\\sin x-2\\sin x\\cos x}{2\\sin^2x}",
      "\\text{(i) }=\\dfrac{1-\\cos x}{\\sin x}",
      "\\text{(i) Multiply top and bottom by }1+\\cos x\\text{: }\\dfrac{(1-\\cos x)(1+\\cos x)}{\\sin x(1+\\cos x)}=\\dfrac{\\sin^2x}{\\sin x(1+\\cos x)}",
      "\\text{(i) }=\\dfrac{\\sin x}{1+\\cos x}",
      "\\text{(ii) The integral is of the form }a\\ln(1+\\cos x)",
      "\\text{(ii) }-\\ln(1+\\cos x)",
      "\\text{(ii) }-\\ln\\left(1+\\cos\\frac{\\pi}{2}\\right)+\\ln\\left(1+\\cos\\frac{\\pi}{3}\\right)=-\\ln1+\\ln\\frac{3}{2}",
      "\\text{(ii) }=\\ln\\dfrac{3}{2}"
    ],
    exact: "\\ln\\dfrac{3}{2}", answer: "ln(3/2)", val: Math.log(1.5)
  },
  on18: {
    method: [
      "\\text{(i) Use the quotient rule (or the product rule).}",
      "\\text{(i) }\\dfrac{\\mathrm{d}y}{\\mathrm{d}x}=\\dfrac{-3\\sin x(2+\\sin x)-3\\cos^2x}{(2+\\sin x)^2}",
      "\\text{(i) Equate the numerator to zero: }-6\\sin x-3\\sin^2x-3\\cos^2x=0",
      "\\text{(i) Use }\\cos^2x+\\sin^2x=1\\text{: }-6\\sin x-3=0\\text{, so }\\sin x=-\\frac{1}{2}",
      "\\text{(i) }x=-\\frac{1}{6}\\pi",
      "\\text{(i) }y=\\dfrac{3\\times\\frac{\\sqrt{3}}{2}}{3/2}=\\sqrt{3}",
      "\\text{(ii) The integral is of the form }k\\ln(2+\\sin x)",
      "\\text{(ii) }3\\ln(2+\\sin a)-3\\ln2=1",
      "\\text{(ii) }2+\\sin a=2\\mathrm{e}^{1/3}\\text{, so }a=\\sin^{-1}\\bigl(2(\\mathrm{e}^{1/3}-1)\\bigr)",
      "\\text{(ii) }a=0.913"
    ],
    exact: "0.913", answer: "0.913", val: 0.913, sf: "0.913", point: "(-pi/6, sqrt 3)"
  }
};

function solve(spec) {
  spec = spec || {};
  if (spec.error) return finish({ error: spec.error });
  if (spec.locked && spec.form && LOCKED[spec.form]) {
    var L = LOCKED[spec.form];
    var o = { tab: spec.tab, form: spec.form, locked: true, method: L.method.slice(), exact: L.exact, answer: L.answer, deriv: L.deriv, anti: L.anti, val: L.val, k: L.k, pVal: L.pVal, pf: L.pf, quotient: L.quotient, remainder: L.remainder, point: L.point };
    if (L.sf) o.sf = L.sf;
    return finish(o);
  }
  var tab = spec.tab || (spec.form === "kx" || spec.form === "xoa" || spec.form === "kx2" ? "diff" : "rec");
  var form = spec.form;
  var k = toQ(spec.k), a = toQ(spec.a), c = toQ(spec.c), b = toQ(spec.b), m = toQ(spec.m);
  var p = spec.p == null || spec.p === "" ? null : parseLim(spec.p);
  var q = spec.q == null || spec.q === "" ? null : parseLim(spec.q);
  if (spec.p != null && spec.p !== "" && !p && spec.form !== "tan") return finish({ error: "p must be an integer or a fraction a/b." });
  if (spec.q != null && spec.q !== "" && !q && spec.form !== "tan") return finish({ error: "q must be an integer or a fraction a/b." });
  if (tab === "diff") {
    if (form === "xoa") return solveDiffXoa(a, c);
    if (form === "kx2") return solveDiffKx2(k, c);
    return solveDiffKx(k, c);
  }
  if (form === "quad" || form === "cube") {
    if ((p && p.s3) || (q && q.s3)) return finish({ error: "p and q must be integers or fractions a/b." });
    if (form === "quad") return solveQuad(a, c, p, q);
    return solveCube(a, c, p, q);
  }
  if (form === "tan") return solveTan(spec.tanB, spec.p, spec.q);
  return solveAtan(c, b, m, p, q);
}

function yAt(spec, x) {
  var form = spec.form, k = qn(toQ(spec.k)), a = qn(toQ(spec.a)), c = qn(toQ(spec.c)), b = qn(toQ(spec.b)), m = qn(toQ(spec.m));
  if (form === "kx") return Math.atan(k * x);
  if (form === "xoa") return Math.atan(x / a);
  if (form === "kx2") return Math.atan(k * x * x);
  if (form === "prodx2") return x * x * Math.atan(x);
  if (form === "mj20") return x * Math.atan(x / 2);
  if (form === "on18") return 3 * Math.cos(x) / (2 + Math.sin(x));
  return fAt(spec, x);
}
function fAt(spec, x) {
  var form = spec.form, k = qn(toQ(spec.k)), a = qn(toQ(spec.a)), c = qn(toQ(spec.c)), b = qn(toQ(spec.b)), m = qn(toQ(spec.m));
  if (form === "kx") return k / (1 + k * k * x * x);
  if (form === "xoa") return a / (a * a + x * x);
  if (form === "kx2") return 2 * k * x / (1 + k * k * x * x * x * x);
  if (form === "prodx2") return 2 * x * Math.atan(x) + x * x / (1 + x * x);
  if (form === "mj20") return Math.atan(x / 2) + 2 * x / (x * x + 4);
  if (form === "atan") return c / (b * b + m * m * x * x);
  if (form === "quad") return a * x / (x * x + c);
  if (form === "cube") return a * x * x / (x * x * x + c);
  if (form === "tan") return Math.tan(x);
  if (form === "we183") return (4 * x + 6) / (x * x + 3 * x + 1);
  if (form === "on24") return (x * x * x * x + 16) / (x * x + 4);
  if (form === "on22") return (5 - x + 6 * x * x) / ((3 - x) * (1 + 3 * x * x));
  if (form === "mj18") return Math.sin(x) / (1 + Math.cos(x));
  if (form === "on18") return 3 * Math.cos(x) / (2 + Math.sin(x));
  return NaN;
}
function FAt(spec, x) {
  var form = spec.form, k = qn(toQ(spec.k)), a = qn(toQ(spec.a)), c = qn(toQ(spec.c)), b = qn(toQ(spec.b)), m = qn(toQ(spec.m));
  if (form === "atan") return (c / (b * m)) * Math.atan(m * x / b);
  if (form === "quad") return (a / 2) * Math.log(Math.abs(x * x + c));
  if (form === "cube") return (a / 3) * Math.log(Math.abs(x * x * x + c));
  if (form === "tan") return -Math.log(Math.abs(Math.cos(x)));
  if (form === "we183") return 2 * Math.log(Math.abs(x * x + 3 * x + 1));
  if (form === "kx" || form === "xoa" || form === "kx2" || form === "prodx2" || form === "mj20") return yAt(spec, x);
  if (form === "on24") return x * x * x / 3 - 4 * x + 16 * Math.atan(x / 2);
  if (form === "on22") return -2 * Math.log(Math.abs(3 - x)) + Math.atan(Math.sqrt(3) * x) / Math.sqrt(3);
  if (form === "mj18") return -Math.log(Math.abs(1 + Math.cos(x)));
  if (form === "on18") return 3 * Math.log(Math.abs(2 + Math.sin(x)));
  return NaN;
}
function capRev(spec) {
  var p = parseLim(spec.p), q = parseLim(spec.q);
  if (!p || !q || !(limN(q) < limN(p))) return "";
  var integ = "";
  if (spec.form === "atan") {
    var c = toQ(spec.c), b = toQ(spec.b), m = toQ(spec.m);
    if (c && b && m) integ = integTex(c, b, m);
  } else if (spec.form === "quad") {
    var aq = toQ(spec.a), cq = toQ(spec.c);
    if (aq && cq) integ = "\\dfrac{" + (Q.eq(aq, ONE) ? "x" : Q.tex(aq) + "x") + "}{x^{2}" + plusQ(cq) + "}";
  } else if (spec.form === "cube") {
    var ac = toQ(spec.a), cc = toQ(spec.c);
    if (ac && cc) integ = "\\dfrac{" + (Q.eq(ac, ONE) ? "x^{2}" : Q.tex(ac) + "x^{2}") + "}{x^{3}" + plusQ(cc) + "}";
  }
  return " Upper limit < lower limit, so the integral is negative of \\(" + intFull(limTex(q), limTex(p), integ) + "\\).";
}
function captionOf(spec, m) {
  if (m && m.error) return "";
  var form = spec.form;
  if (form === "kx") return spec.c != null && spec.c !== "" ? "y = tan\u207b\u00b9(" + String(spec.k) + "x) with the tangent at x = " + String(spec.c) : "y = tan\u207b\u00b9(" + String(spec.k) + "x)";
  if (form === "xoa") {
    var aq = toQ(spec.a);
    var arg = "x/" + String(spec.a);
    if (aq && aq[1] !== 1n) {
      var recip = Q.div(Q.make(aq[1]), Q.make(aq[0] < 0n ? -aq[0] : aq[0]));
      arg = (aq[0] < 0n ? "-" : "") + (Q.eq(recip, ONE) ? "x" : Q.eq(recip[1], 1n) ? recip[0].toString() + "x" : "\\dfrac{" + recip[0].toString() + "x}{" + recip[1].toString() + "}");
      arg = "\\(" + "\\tan^{-1}\\left(" + arg + "\\right)" + "\\)";
      return spec.c != null && spec.c !== "" ? "y = " + arg + " with the tangent at x = " + String(spec.c) : "y = " + arg;
    }
    return spec.c != null && spec.c !== "" ? "y = tan\u207b\u00b9(" + arg + ") with the tangent at x = " + String(spec.c) : "y = tan\u207b\u00b9(" + arg + ")";
  }
  if (form === "kx2") return spec.c != null && spec.c !== "" ? "y = tan\u207b\u00b9(" + String(spec.k) + "x\u00b2) with the tangent at x = " + String(spec.c) : "y = tan\u207b\u00b9(" + String(spec.k) + "x\u00b2)";
  if (form === "prodx2") return "y = x\u00b2 tan\u207b\u00b9 x with the tangent at x = 1";
  if (form === "mj20") return "y = x tan\u207b\u00b9(x/2) with the tangent at x = 2";
  if (form === "atan") {
    if (spec.p != null && spec.p !== "" && spec.q != null && spec.q !== "") return "Integrand on \\([" + limTex(parseLim(spec.p)) + ", " + limTex(parseLim(spec.q)) + "]\\) with the area shaded." + capRev(spec);
    return "Integrand y = c / (b\u00b2 + m\u00b2 x\u00b2)";
  }
  if (form === "quad") {
    if (spec.p != null && spec.p !== "" && spec.q != null && spec.q !== "") return "Integrand ax/(x\u00b2 + c) on \\([" + limTex(parseLim(spec.p)) + ", " + limTex(parseLim(spec.q)) + "]\\) with the area shaded." + capRev(spec);
    return "Integrand y = ax / (x\u00b2 + c)";
  }
  if (form === "cube") {
    if (spec.p != null && spec.p !== "" && spec.q != null && spec.q !== "") return "Integrand ax\u00b2/(x\u00b3 + c) on \\([" + limTex(parseLim(spec.p)) + ", " + limTex(parseLim(spec.q)) + "]\\) with the area shaded." + capRev(spec);
    return "Integrand y = ax\u00b2 / (x\u00b3 + c)";
  }
  if (form === "tan") {
    var revT = spec.p != null && spec.q != null && Number(spec.q) === 0 && spec.p !== 0 && spec.p !== "0";
    if (revT) return "Integrand tan x on \\([" + (TANBTEX[spec.tanB] || "\\dfrac{\\pi}{3}") + ", 0]\\) with the area shaded. Upper limit < lower limit, so the integral is negative of \\(" + intFull("0", TANBTEX[spec.tanB] || "\\dfrac{\\pi}{3}", "\\tan x") + "\\).";
    return "Integrand tan x on \\([0, " + (TANBTEX[spec.tanB] || "\\dfrac{\\pi}{3}") + "]\\) with the area shaded";
  }
  if (form === "we183") return "Integrand (4x + 6)/(x\u00b2 + 3x + 1)";
  if (form === "on24") return "Integrand (x\u2074 + 16)/(x\u00b2 + 4) on \\([2, 2\\sqrt{3}]\\) with the area shaded";
  if (form === "on22") return "Integrand f(x) on [0, 1] with the area shaded";
  if (form === "mj18") return "Integrand sin x / (1 + cos x) on \\([\\dfrac{\\pi}{3}, \\dfrac{\\pi}{2}]\\) with the area shaded";
  if (form === "on18") return "y = 3 cos x / (2 + sin x) on \\([-\\dfrac{\\pi}{2}, \\dfrac{\\pi}{2}]\\)";
  return "";
}

var TXT = {
  we11: "Differentiate \\(y=\\tan^{-1}(3x)\\).",
  we12: "Find the exact gradient of the curve \\(y=x^2\\tan^{-1}x\\) at the point where \\(x=1\\).",
  mj20: "The equation of a curve is \\(y=x\\tan^{-1}\\left(\\frac{1}{2}x\\right)\\). (a) Find \\(\\dfrac{\\mathrm{d}y}{\\mathrm{d}x}\\). [3] (b) The tangent to the curve at the point where \\(x=2\\) meets the \\(y\\)-axis at the point with coordinates \\((0,p)\\). Find \\(p\\). [3]",
  qc11: "Find the gradient of the curve \\(y=\\tan^{-1}(2x)\\) at the point where \\(x=1\\).",
  qc12: "Find the gradient of the curve \\(y=\\tan^{-1}\\left(\\dfrac{x}{3}\\right)\\) at the point where \\(x=4\\).",
  qc13: "Find the gradient of the curve \\(y=\\tan^{-1}(2x^2)\\) at the point where \\(x=1\\).",
  we21: "Find \\(\\displaystyle\\int\\frac{1}{9+x^2}\\,\\mathrm{d}x\\).",
  we22: "Find the exact value of \\(\\displaystyle\\int_0^{2/3}\\frac{1}{4+9x^2}\\,\\mathrm{d}x\\).",
  on24: "(a) Find the quotient and remainder when \\(x^4+16\\) is divided by \\(x^2+4\\). [3] (b) Hence show that \\(\\displaystyle\\int_2^{2\\sqrt{3}}\\frac{x^4+16}{x^2+4}\\,\\mathrm{d}x=\\frac{4}{3}(\\pi+4)\\). [5]",
  on22: "Let \\(\\mathrm{f}(x)=\\dfrac{5-x+6x^2}{(3-x)(1+3x^2)}\\). (a) Express \\(\\mathrm{f}(x)\\) in partial fractions. [5] (b) Find the exact value of \\(\\displaystyle\\int_0^1\\mathrm{f}(x)\\,\\mathrm{d}x\\), simplifying your answer. [5]",
  qc21: "Show that \\(\\displaystyle\\int_0^2\\frac{1}{4+x^2}\\,\\mathrm{d}x=k\\pi\\) and find the value of \\(k\\).",
  qc22: "Find the exact value of \\(\\displaystyle\\int_0^3\\frac{6}{9+x^2}\\,\\mathrm{d}x\\) in the form \\(k\\pi\\), and give the value of \\(k\\).",
  qc23: "Let \\(m=3\\) and \\(n=2\\). Find the exact value of \\(\\displaystyle\\int_0^{n/m}\\frac{1}{4+9x^2}\\,\\mathrm{d}x\\) in the form \\(k\\pi\\), and give the value of \\(k\\).",
  we31: "Find \\(\\displaystyle\\int\\frac{4x+6}{x^2+3x+1}\\,\\mathrm{d}x\\).",
  we32: "Find the exact value of \\(\\displaystyle\\int_0^{\\pi/3}\\tan x\\,\\mathrm{d}x\\).",
  mj18: "(i) Show that \\(\\dfrac{2\\sin x-\\sin2x}{1-\\cos2x}\\equiv\\dfrac{\\sin x}{1+\\cos x}\\). [4] (ii) Hence, showing all necessary working, find \\(\\displaystyle\\int_{\\frac{1}{3}\\pi}^{\\frac{1}{2}\\pi}\\frac{2\\sin x-\\sin2x}{1-\\cos2x}\\,\\mathrm{d}x\\), giving your answer in the form \\(\\ln k\\). [4]",
  on18: "A curve has equation \\(y=\\dfrac{3\\cos x}{2+\\sin x}\\), for \\(-\\frac{1}{2}\\pi\\le x\\le\\frac{1}{2}\\pi\\). (i) Find the exact coordinates of the stationary point of the curve. [6] (ii) The constant \\(a\\) is such that \\(\\displaystyle\\int_0^a\\frac{3\\cos x}{2+\\sin x}\\,\\mathrm{d}x=1\\). Find the value of \\(a\\), giving your answer correct to 3 significant figures. [4]",
  qc31: "Find the value of \\(\\displaystyle\\int_0^2\\frac{2x}{x^2+1}\\,\\mathrm{d}x\\), giving your answer correct to 3 significant figures.",
  qc32: "Find the value of \\(\\displaystyle\\int_0^3\\frac{x}{x^2+1}\\,\\mathrm{d}x\\), giving your answer correct to 3 significant figures.",
  qc33: "Find the value of \\(\\displaystyle\\int_0^2\\frac{6x^2}{x^3+1}\\,\\mathrm{d}x\\), giving your answer correct to 3 significant figures."
};

var PRESETS = {
  "P23-8.1": [
    { id: "we11", label: "Worked example 1", src: "P23-8.1 Worked example 1", text: TXT.we11, tab: "diff", form: "kx", k: 3 },
    { id: "we12", label: "Worked example 2", src: "P23-8.1 Worked example 2", text: TXT.we12, tab: "diff", form: "prodx2", locked: true, c: 1 },
    { id: "mj20", label: "Past paper MJ20", src: "Past paper 9709/33/M/J/20 Q4", text: TXT.mj20, tab: "diff", form: "mj20", locked: true, c: 2, a: 2 },
    { id: "qc11", label: "Quick check 1", src: "P23-8.1 Quick check 1", text: TXT.qc11, tab: "diff", form: "kx", k: 2, c: 1 },
    { id: "qc12", label: "Quick check 2", src: "P23-8.1 Quick check 2", text: TXT.qc12, tab: "diff", form: "xoa", a: 3, c: 4 },
    { id: "qc13", label: "Quick check 3", src: "P23-8.1 Quick check 3", text: TXT.qc13, tab: "diff", form: "kx2", k: 2, c: 1 }
  ],
  "P23-8.2": [
    { id: "we21", label: "Worked example 1", src: "P23-8.2 Worked example 1", text: TXT.we21, tab: "rec", form: "atan", c: 1, b: 3, m: 1 },
    { id: "we22", label: "Worked example 2", src: "P23-8.2 Worked example 2", text: TXT.we22, tab: "rec", form: "atan", c: 1, b: 2, m: 3, p: 0, q: "2/3" },
    { id: "on24", label: "Past paper ON24", src: "Past paper 9709/33/O/N/24 Q9", text: TXT.on24, tab: "rec", form: "on24", locked: true, p: 2, q: "2\u221a3" },
    { id: "on22", label: "Past paper ON22", src: "Past paper 9709/33/O/N/22 Q11", text: TXT.on22, tab: "rec", form: "on22", locked: true, p: 0, q: 1 },
    { id: "qc21", label: "Quick check 1", src: "P23-8.2 Quick check 1", text: TXT.qc21, tab: "rec", form: "atan", c: 1, b: 2, m: 1, p: 0, q: 2 },
    { id: "qc22", label: "Quick check 2", src: "P23-8.2 Quick check 2", text: TXT.qc22, tab: "rec", form: "atan", c: 6, b: 3, m: 1, p: 0, q: 3 },
    { id: "qc23", label: "Quick check 3", src: "P23-8.2 Quick check 3", text: TXT.qc23, tab: "rec", form: "atan", c: 1, b: 2, m: 3, n: 2, p: 0, q: "2/3" }
  ],
  "P23-8.3": [
    { id: "we31", label: "Worked example 1", src: "P23-8.3 Worked example 1", text: TXT.we31, tab: "rec", form: "we183", locked: true },
    { id: "we32", label: "Worked example 2", src: "P23-8.3 Worked example 2", text: TXT.we32, tab: "rec", form: "tan", tanB: "pi/3" },
    { id: "mj18", label: "Past paper MJ18", src: "Past paper 9709/32/M/J/18 Q4", text: TXT.mj18, tab: "rec", form: "mj18", locked: true },
    { id: "on18", label: "Past paper ON18", src: "Past paper 9709/32/O/N/18 Q7", text: TXT.on18, tab: "rec", form: "on18", locked: true },
    { id: "qc31", label: "Quick check 1", src: "P23-8.3 Quick check 1", text: TXT.qc31, tab: "rec", form: "quad", a: 2, c: 1, p: 0, q: 2 },
    { id: "qc32", label: "Quick check 2", src: "P23-8.3 Quick check 2", text: TXT.qc32, tab: "rec", form: "quad", a: 1, c: 1, p: 0, q: 3 },
    { id: "qc33", label: "Quick check 3", src: "P23-8.3 Quick check 3", text: TXT.qc33, tab: "rec", form: "cube", a: 6, c: 1, p: 0, q: 2 }
  ]
};
var SHOW = {
  "P23-8.1-QC1-gen": { tab: "diff", form: "kx", k: 2, c: 1, src: "P23-8.1 Quick check 1", label: "Quick check 1", text: TXT.qc11 },
  "P23-8.1-QC2-gen": { tab: "diff", form: "xoa", a: 3, c: 4, b: 4, src: "P23-8.1 Quick check 2", label: "Quick check 2", text: TXT.qc12 },
  "P23-8.1-QC3-gen": { tab: "diff", form: "kx2", k: 2, c: 1, src: "P23-8.1 Quick check 3", label: "Quick check 3", text: TXT.qc13 },
  "P23-8.1-PP-9709-33-MJ20-Q4": { tab: "diff", form: "mj20", locked: true, c: 2, a: 2, src: "Past paper 9709/33/M/J/20 Q4", label: "Past paper MJ20", text: TXT.mj20 },
  "P23-8.2-QC1-gen": { tab: "rec", form: "atan", c: 1, b: 2, m: 1, p: 0, q: 2, a: 2, src: "P23-8.2 Quick check 1", label: "Quick check 1", text: TXT.qc21 },
  "P23-8.2-QC2-gen": { tab: "rec", form: "atan", c: 6, b: 3, m: 1, p: 0, q: 3, src: "P23-8.2 Quick check 2", label: "Quick check 2", text: TXT.qc22 },
  "P23-8.2-QC3-gen": { tab: "rec", form: "atan", c: 1, b: 2, m: 3, n: 2, p: 0, q: "2/3", src: "P23-8.2 Quick check 3", label: "Quick check 3", text: TXT.qc23 },
  "P23-8.2-PP-9709-33-ON24-Q9": { tab: "rec", form: "on24", locked: true, p: 2, q: "2\u221a3", src: "Past paper 9709/33/O/N/24 Q9", label: "Past paper ON24", text: TXT.on24 },
  "P23-8.2-PP-9709-33-ON22-Q11": { tab: "rec", form: "on22", locked: true, p: 0, q: 1, src: "Past paper 9709/33/O/N/22 Q11", label: "Past paper ON22", text: TXT.on22 },
  "P23-8.3-QC1-gen": { tab: "rec", form: "quad", a: 2, c: 1, p: 0, q: 2, src: "P23-8.3 Quick check 1", label: "Quick check 1", text: TXT.qc31 },
  "P23-8.3-QC2-gen": { tab: "rec", form: "quad", a: 1, c: 1, p: 0, q: 3, src: "P23-8.3 Quick check 2", label: "Quick check 2", text: TXT.qc32 },
  "P23-8.3-QC3-gen": { tab: "rec", form: "cube", a: 6, c: 1, p: 0, q: 2, src: "P23-8.3 Quick check 3", label: "Quick check 3", text: TXT.qc33 },
  "P23-8.3-PP-9709-32-MJ18-Q4": { tab: "rec", form: "mj18", locked: true, src: "Past paper 9709/32/M/J/18 Q4", label: "Past paper MJ18", text: TXT.mj18 },
  "P23-8.3-PP-9709-32-ON18-Q7": { tab: "rec", form: "on18", locked: true, src: "Past paper 9709/32/O/N/18 Q7", label: "Past paper ON18", text: TXT.on18 }
};
var QUESTIONS = {
  "P23-8.1": ["P23-8.1-QC1-gen", "P23-8.1-QC2-gen", "P23-8.1-QC3-gen", "P23-8.1-PP-9709-33-MJ20-Q4"],
  "P23-8.2": ["P23-8.2-QC1-gen", "P23-8.2-QC2-gen", "P23-8.2-QC3-gen", "P23-8.2-PP-9709-33-ON24-Q9", "P23-8.2-PP-9709-33-ON22-Q11"],
  "P23-8.3": ["P23-8.3-QC1-gen", "P23-8.3-QC2-gen", "P23-8.3-QC3-gen", "P23-8.3-PP-9709-32-MJ18-Q4", "P23-8.3-PP-9709-32-ON18-Q7"]
};

var api = {
  solve: solve, formatSf3: formatSf3, toQ: toQ, parseLim: parseLim, splitRows: splitRows, atanPi: atanPi, kLn: kLn,
  yAt: yAt, fAt: fAt, FAt: FAt, captionOf: captionOf,
  presets: PRESETS, show: SHOW, questions: QUESTIONS, locked: LOCKED, txt: TXT, Q: Q
};
root.msIntegMethods = api;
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
  if (p && p.then) return p.then(go, go);
  go();
  return Promise.resolve();
}
function mjxNatural(mjx) {
  var fit = mjx.getAttribute("data-fit");
  mjx.removeAttribute("data-fit");
  var w = Math.max(mjx.scrollWidth, Math.ceil(mjx.getBoundingClientRect().width));
  if (fit) mjx.setAttribute("data-fit", fit);
  return w;
}
function lineOverflows(line, box) {
  var room = box.clientWidth;
  var nodes = line.querySelectorAll("mjx-container");
  var i;
  if (!nodes.length) return line.scrollWidth > room + 1;
  for (i = 0; i < nodes.length; i++) {
    if (mjxNatural(nodes[i]) > room + 1) return true;
  }
  return false;
}
function revParts(tx) {
  var mark = "\\text{upper limit < lower limit, so the integral is negative of }";
  if (String(tx).indexOf(mark) !== 0) return null;
  return { text: "upper limit < lower limit, so the integral is negative of ", math: tx.slice(mark.length) };
}
function fillMixed(line, tex) {
  var re = /\\text\{([^{}]*)\}/g, last = 0, m, span;
  line.textContent = "";
  while ((m = re.exec(tex))) {
    if (m.index > last) {
      span = el("span", "ms-im-math");
      span.textContent = "\\(" + tex.slice(last, m.index) + "\\)";
      line.appendChild(span);
    }
    line.appendChild(root.document.createTextNode(m[1]));
    last = m.index + m[0].length;
  }
  if (last < tex.length) {
    span = el("span", "ms-im-math");
    span.textContent = "\\(" + tex.slice(last) + "\\)";
    line.appendChild(span);
  }
}
function fillMethod(formula, meth, levels, mixed) {
  formula.textContent = "";
  meth.forEach(function (tx, idx) {
    splitRows(tx, levels[idx] || 0).forEach(function (row) {
      var d = el("div", "ms-im-line");
      var rev = revParts(row);
      d.setAttribute("data-src", String(idx));
      d.setAttribute("data-row", row);
      if (rev) {
        d.appendChild(root.document.createTextNode(rev.text));
        var s = el("span", "ms-im-math");
        s.textContent = "\\(" + rev.math + "\\)";
        d.appendChild(s);
      } else if (mixed && mixed[idx]) fillMixed(d, row);
      else d.textContent = "\\(" + row + "\\)";
      formula.appendChild(d);
    });
  });
}
function layoutMethod(formula, meth) {
  var levels = meth.map(function () { return 0; });
  var mixed = meth.map(function () { return false; });
  function pass() {
    fillMethod(formula, meth, levels, mixed);
    return jax(formula).then(function () {
      var lines = formula.querySelectorAll(".ms-im-line");
      var changed = false, i, idx;
      for (i = 0; i < lines.length; i++) {
        if (!lineOverflows(lines[i], formula)) continue;
        idx = Number(lines[i].getAttribute("data-src"));
        if (levels[idx] < 2) {
          levels[idx] += 1;
          changed = true;
        } else if (!mixed[idx] && !revParts(meth[idx])) {
          mixed[idx] = true;
          changed = true;
        }
      }
      if (changed) return pass();
      fitMath(formula.closest("[data-widget]") || formula);
      formula.setAttribute("data-laid", "1");
    });
  }
  return pass();
}
function fitMath(node) {
  if (!node || !node.querySelectorAll) return;
  var steps = ["9", "8", "7", "6", "5", "4"];
  node.querySelectorAll("mjx-container").forEach(function (mjx) {
    var room = mjx.parentElement;
    if (!room) return;
    mjx.removeAttribute("data-fit");
    var i, limit = room.clientWidth || room.getBoundingClientRect().width;
    for (i = 0; i < steps.length; i++) {
      if (mjx.scrollWidth <= limit + 1) return;
      mjx.setAttribute("data-fit", steps[i]);
    }
  });
}
function sectionId(node) {
  var n = node.closest("[data-section]") || node.closest("[data-sec]");
  return n ? (n.getAttribute("data-section") || n.getAttribute("data-sec") || "") : "";
}
function field(lab, aria, onIn) {
  var wrap = el("label", "ms-im-field");
  wrap.appendChild(el("span", "ms-im-flab", lab));
  var inp = root.document.createElement("input");
  inp.type = "text";
  inp.autocomplete = "off";
  inp.inputMode = "text";
  inp.setAttribute("aria-label", aria);
  inp.addEventListener("input", function () { onIn(inp); });
  wrap.appendChild(inp);
  wrap._inp = inp;
  return wrap;
}
function setIfFree(inp, v) {
  if (root.document.activeElement !== inp) inp.value = v == null ? "" : String(v);
}

function mount(host) {
  var sec = sectionId(host) || "P23-8.1";
  var list = PRESETS[sec] || PRESETS["P23-8.1"];
  var startTab = sec === "P23-8.1" ? "diff" : "rec";
  var diff = { form: "kx", k: "3", a: "3", c: "", src: "", quote: "", example: null, edited: false, locked: false };
  var rec = { form: "atan", c: "1", b: "3", m: "1", a: "2", p: "", q: "", tanB: "pi/3", src: "", quote: "", example: null, edited: false, locked: false };
  var state = { tab: startTab };
  function cur() { return state.tab === "diff" ? diff : rec; }
  host.classList.add("ms-ch6");
  host.tabIndex = 0;
  var head = el("p", "ms-ch6-h", "Integration methods");
  var tabs = el("div", "ms-ch6-seg");
  tabs.setAttribute("role", "group");
  tabs.setAttribute("aria-label", "Tab");
  var tabDiff = btn("Differentiate tan\u207b\u00b9", function () { state.tab = "diff"; render(); }, "Differentiate tan\u207b\u00b9");
  var tabRec = btn("Recognise", function () { state.tab = "rec"; render(); }, "Recognise");
  tabs.appendChild(tabDiff);
  tabs.appendChild(tabRec);
  var pres = el("div", "ms-im-pres");
  pres.setAttribute("role", "group");
  pres.setAttribute("aria-label", "Examples");
  var preBtns = list.map(function (p) {
    var b = btn("", function () { apply(p); }, p.label);
    b.className = "ms-im-pre";
    b.appendChild(el("span", "ms-im-pname", p.label));
    b.appendChild(el("span", "ms-im-psrc", "Source: " + p.src));
    pres.appendChild(b);
    return b;
  });
  var editedLab = el("span", "ms-im-edited", "edited");
  var reset = btn("Reset to example", function () { if (cur().example) apply(cur().example); }, "Reset to example");
  reset.className = "ms-im-reset";
  var src = el("p", "ms-im-src", "");
  var quote = el("p", "ms-im-quote", "");
  var err = el("p", "ms-ch6-err", "");
  var chipsD = el("div", "ms-im-chips");
  chipsD.setAttribute("role", "group");
  chipsD.setAttribute("aria-label", "Differentiate form");
  function markCustom(slot) {
    slot.locked = false;
    slot.edited = true;
    slot.src = "Custom";
    slot.quote = "";
  }
  var chipKx = btn("tan\u207b\u00b9(kx)", function () { diff.form = "kx"; markCustom(diff); render(); }, "tan\u207b\u00b9(kx)");
  var chipXoa = btn("tan\u207b\u00b9(x/a)", function () { diff.form = "xoa"; markCustom(diff); render(); }, "tan\u207b\u00b9(x/a)");
  var chipKx2 = btn("tan\u207b\u00b9(kx\u00b2)", function () { diff.form = "kx2"; markCustom(diff); render(); }, "tan\u207b\u00b9(kx\u00b2)");
  [chipKx, chipXoa, chipKx2].forEach(function (c) { c.className = "ms-im-chip"; chipsD.appendChild(c); });
  var chipsR = el("div", "ms-im-chips");
  chipsR.setAttribute("role", "group");
  chipsR.setAttribute("aria-label", "Recognise form");
  var chipAtan = btn("c/(b\u00b2 + m\u00b2x\u00b2)", function () { rec.form = "atan"; markCustom(rec); render(); }, "c/(b\u00b2 + m\u00b2x\u00b2)");
  var chipQuad = btn("ax/(x\u00b2 + c)", function () { rec.form = "quad"; markCustom(rec); render(); }, "ax/(x\u00b2 + c)");
  var chipCube = btn("ax\u00b2/(x\u00b3 + c)", function () { rec.form = "cube"; markCustom(rec); render(); }, "ax\u00b2/(x\u00b3 + c)");
  var chipTan = btn("tan x", function () { rec.form = "tan"; markCustom(rec); render(); }, "tan x");
  [chipAtan, chipQuad, chipCube, chipTan].forEach(function (c) { c.className = "ms-im-chip"; chipsR.appendChild(c); });
  var paneD = el("div", "ms-im-diff");
  var kF = field("k", "k", function (inp) { diff.k = inp.value; markCustom(diff); render(); });
  var aDF = field("a", "a (inside tan\u207b\u00b9(x/a))", function (inp) { diff.a = inp.value; markCustom(diff); render(); });
  var cDF = field("x = c", "x = c", function (inp) { diff.c = inp.value; markCustom(diff); render(); });
  paneD.appendChild(chipsD);
  paneD.appendChild(kF);
  paneD.appendChild(aDF);
  paneD.appendChild(cDF);
  var paneR = el("div", "ms-im-rec");
  var cRF = field("c", "c", function (inp) { rec.c = inp.value; markCustom(rec); render(); });
  var bF = field("b", "b", function (inp) { rec.b = inp.value; markCustom(rec); render(); });
  var mF = field("m", "m", function (inp) { rec.m = inp.value; markCustom(rec); render(); });
  var aRF = field("a (numerator)", "a (numerator)", function (inp) { rec.a = inp.value; markCustom(rec); render(); });
  var pF = field("lower limit p", "lower limit p", function (inp) { rec.p = inp.value; markCustom(rec); render(); });
  var qF = field("upper limit q", "upper limit q", function (inp) { rec.q = inp.value; markCustom(rec); render(); });
  var tanChips = el("div", "ms-im-chips");
  tanChips.setAttribute("role", "group");
  tanChips.setAttribute("aria-label", "Upper limit b");
  var t6 = btn("b = \u03c0/6", function () { rec.tanB = "pi/6"; markCustom(rec); render(); }, "b = \u03c0/6");
  var t4 = btn("b = \u03c0/4", function () { rec.tanB = "pi/4"; markCustom(rec); render(); }, "b = \u03c0/4");
  var t3 = btn("b = \u03c0/3", function () { rec.tanB = "pi/3"; markCustom(rec); render(); }, "b = \u03c0/3");
  [t6, t4, t3].forEach(function (c) { c.className = "ms-im-chip"; tanChips.appendChild(c); });
  paneR.appendChild(chipsR);
  paneR.appendChild(cRF);
  paneR.appendChild(bF);
  paneR.appendChild(mF);
  paneR.appendChild(aRF);
  paneR.appendChild(pF);
  paneR.appendChild(qF);
  paneR.appendChild(tanChips);
  var stage = el("div", "ms-im-stage");
  var cv = el("div", "ms-ch6-cv");
  var canvas = root.document.createElement("canvas");
  cv.appendChild(canvas);
  stage.appendChild(cv);
  var note = el("p", "ms-im-note", "");
  var formula = el("div", "ms-ch6-formula ms-im-method");
  formula.setAttribute("aria-live", "polite");
  var sum = el("div", "ms-im-sum", "");
  var qs = el("details", "ms-im-qs");
  var ctl = el("div", "ms-im-ctl");
  [pres, editedLab, reset, src, quote, paneD, paneR, err].forEach(function (n) { ctl.appendChild(n); });
  host.appendChild(head);
  host.appendChild(tabs);
  host.appendChild(ctl);
  host.appendChild(stage);
  host.appendChild(note);
  host.appendChild(formula);
  host.appendChild(sum);
  host.appendChild(qs);
  var plot = new root.msGraph.Plot(canvas, draw, {});
  var view = { spec: { form: "kx", k: 3 }, m: null };

  function specNow() {
    if (state.tab === "diff") {
      return { tab: "diff", form: diff.form, k: diff.k, a: diff.a, c: diff.c === "" ? null : diff.c, locked: diff.locked };
    }
    return { tab: "rec", form: rec.form, c: rec.c, b: rec.b, m: rec.m, a: rec.a, p: rec.form === "tan" || rec.p === "" ? null : rec.p, q: rec.form === "tan" || rec.q === "" ? null : rec.q, tanB: rec.tanB, locked: rec.locked };
  }
  function apply(p) {
    state.tab = p.tab || startTab;
    var slot = p.tab === "rec" ? rec : diff;
    slot.form = p.form;
    slot.locked = !!p.locked;
    slot.src = p.src || "";
    slot.quote = p.text || "";
    slot.example = p;
    slot.edited = false;
    if (slot === diff) {
      if (p.k != null) slot.k = String(p.k);
      if (p.a != null) slot.a = String(p.a);
      slot.c = p.c == null ? "" : String(p.c);
    } else {
      if (p.c != null) slot.c = String(p.c);
      if (p.b != null) slot.b = String(p.b);
      if (p.m != null) slot.m = String(p.m);
      if (p.a != null) slot.a = String(p.a);
      slot.p = p.p == null ? "" : limShow(p.p);
      slot.q = p.q == null ? "" : limShow(p.q);
      if (p.tanB) slot.tanB = p.tanB;
    }
    render();
  }
  function lims(spec) {
    var form = spec.form;
    if (form === "tan") return [0, TANB[spec.tanB] || PI / 3];
    if (form === "mj18") return [PI / 3, PI / 2];
    if (form === "on24") return [2, 2 * Math.sqrt(3)];
    if (form === "on22") return [0, 1];
    if (form === "on18") return [-PI / 2, PI / 2];
    if (form === "we183") return [-1.5, 1.5];
    var p = spec.p == null || spec.p === "" ? null : parseLim(spec.p);
    var q = spec.q == null || spec.q === "" ? null : parseLim(spec.q);
    if (p && q) {
      var a = limN(p), b = limN(q);
      if (b < a) { var t = a; a = b; b = t; }
      return [a, b];
    }
    if (form === "kx" || form === "xoa" || form === "kx2" || form === "prodx2" || form === "mj20") {
      var cx = spec.c == null || spec.c === "" ? 0 : qn(toQ(spec.c));
      if (!isFinite(cx)) cx = 0;
      return [Math.min(-2, cx - 1.5), Math.max(2, cx + 1.5)];
    }
    return [-2, 2];
  }
  function draw(c, p) {
    var spec = view.spec, m = view.m;
    if (!spec) return;
    var f = function (x) { return (spec.tab === "diff" || spec.form === "prodx2" || spec.form === "mj20" || spec.form === "on18") ? yAt(spec, x) : fAt(spec, x); };
    var L = lims(spec);
    var shadeOn = spec.tab === "rec" && spec.form !== "we183" && spec.form !== "on18" && ((spec.p != null && spec.p !== "" && spec.q != null && spec.q !== "") || spec.form === "tan" || spec.form === "on24" || spec.form === "on22" || spec.form === "mj18");
    if (shadeOn && m && !m.error) {
      var x0 = L[0], x1 = L[1], i, n = 90, x, y;
      c.beginPath();
      c.moveTo(p.X(x0), p.Y(0));
      for (i = 0; i <= n; i++) {
        x = x0 + (x1 - x0) * i / n;
        y = fAt(spec, x);
        if (!isFinite(y) || Math.abs(y) > 40) continue;
        c.lineTo(p.X(x), p.Y(y));
      }
      c.lineTo(p.X(x1), p.Y(0));
      c.closePath();
      c.fillStyle = "rgba(37,99,235,0.22)";
      c.fill();
    }
    p.curve(f, "#1d4ed8", 2.2, []);
    if ((spec.tab === "diff" || spec.form === "prodx2" || spec.form === "mj20") && spec.c != null && spec.c !== "" && m && !m.error) {
      var cx = spec.form === "prodx2" ? 1 : spec.form === "mj20" ? 2 : qn(toQ(spec.c));
      var y0 = yAt(spec, cx), g = fAt(spec, cx);
      if (isFinite(cx) && isFinite(y0) && isFinite(g)) {
        p.curve(function (x) { return y0 + g * (x - cx); }, "#b45309", 1.6, [5, 4]);
        p.dot(cx, y0, 5, "#b45309");
      }
    }
    if (spec.form === "on18") p.dot(-PI / 6, Math.sqrt(3), 5, "#b45309");
  }
  function setView(spec, m) {
    view.spec = spec;
    view.m = m;
    var L = lims(spec);
    var pad = (L[1] - L[0]) * 0.28 || 1;
    var x0 = L[0] - pad, x1 = L[1] + pad;
    var ys = [], x, y, fn = (spec.tab === "diff" || spec.form === "prodx2" || spec.form === "mj20" || spec.form === "on18") ? yAt : fAt;
    for (x = x0; x <= x1; x += (x1 - x0) / 40) {
      y = fn(spec, x);
      if (isFinite(y) && Math.abs(y) < 30) ys.push(y);
    }
    var lo = ys.length ? Math.min.apply(null, ys) : -1, hi = ys.length ? Math.max.apply(null, ys) : 1;
    if (lo > 0) lo = 0;
    if (hi < 0) hi = 0;
    var yp = (hi - lo) * 0.22 || 0.8;
    plot.setRange(x0, x1, lo - yp, hi + yp);
  }
  function render() {
    tabDiff.setAttribute("aria-pressed", state.tab === "diff" ? "true" : "false");
    tabRec.setAttribute("aria-pressed", state.tab === "rec" ? "true" : "false");
    paneD.hidden = state.tab !== "diff";
    paneR.hidden = state.tab !== "rec";
    var dForm = diff.form, rForm = rec.form, roD = !!diff.locked, roR = !!rec.locked;
    chipKx.setAttribute("aria-pressed", dForm === "kx" ? "true" : "false");
    chipXoa.setAttribute("aria-pressed", dForm === "xoa" ? "true" : "false");
    chipKx2.setAttribute("aria-pressed", dForm === "kx2" ? "true" : "false");
    chipAtan.setAttribute("aria-pressed", rForm === "atan" ? "true" : "false");
    chipQuad.setAttribute("aria-pressed", rForm === "quad" ? "true" : "false");
    chipCube.setAttribute("aria-pressed", rForm === "cube" ? "true" : "false");
    chipTan.setAttribute("aria-pressed", rForm === "tan" ? "true" : "false");
    t6.setAttribute("aria-pressed", rec.tanB === "pi/6" ? "true" : "false");
    t4.setAttribute("aria-pressed", rec.tanB === "pi/4" ? "true" : "false");
    t3.setAttribute("aria-pressed", rec.tanB === "pi/3" ? "true" : "false");
    kF.hidden = dForm !== "kx" && dForm !== "kx2";
    aDF.hidden = dForm !== "xoa";
    cDF.hidden = false;
    var atanOn = rForm === "atan", logOn = rForm === "quad" || rForm === "cube", tanOn = rForm === "tan";
    cRF.hidden = !(atanOn || logOn);
    bF.hidden = !atanOn;
    mF.hidden = !atanOn;
    aRF.hidden = !logOn;
    pF.hidden = tanOn;
    qF.hidden = tanOn;
    tanChips.hidden = !tanOn;
    [chipKx, chipXoa, chipKx2].forEach(function (b) { b.disabled = roD; });
    [chipAtan, chipQuad, chipCube, chipTan, t6, t4, t3].forEach(function (b) { b.disabled = roR; });
    kF._inp.disabled = roD;
    aDF._inp.disabled = roD;
    cDF._inp.disabled = roD;
    cRF._inp.disabled = roR;
    bF._inp.disabled = roR;
    mF._inp.disabled = roR;
    aRF._inp.disabled = roR;
    pF._inp.disabled = roR;
    qF._inp.disabled = roR;
    preBtns.forEach(function (b, i) {
      b.setAttribute("aria-pressed", !cur().edited && cur().example === list[i] ? "true" : "false");
    });
    reset.hidden = !cur().edited;
    editedLab.hidden = !cur().edited;
    src.textContent = cur().src ? "Source: " + cur().src : "";
    quote.textContent = cur().quote || "";
    quote.hidden = !cur().quote;
    if (cur().quote) jax(quote);
    setIfFree(kF._inp, diff.k);
    setIfFree(aDF._inp, diff.a);
    setIfFree(cDF._inp, diff.c);
    setIfFree(cRF._inp, rec.c);
    setIfFree(bF._inp, rec.b);
    setIfFree(mF._inp, rec.m);
    setIfFree(aRF._inp, rec.a);
    setIfFree(pF._inp, rec.p);
    setIfFree(qF._inp, rec.q);
    var spec = specNow();
    var m = solve(spec);
    err.textContent = m.error || "";
    err.hidden = !m.error;
    note.textContent = captionOf(spec, m);
    if (note.textContent.indexOf("\\(") >= 0) jax(note);
    formula.textContent = "";
    var meth = (m && m.method) || [];
    formula.setAttribute("data-method", meth.join("|"));
    formula.setAttribute("data-laid", "0");
    formula._meth = meth;
    laying = true;
    layoutMethod(formula, meth).then(function () {
      laying = false;
      lastW = Math.round(host.getBoundingClientRect().width);
      host.setAttribute("data-laid-present", host.getAttribute("data-present") || "0");
      fitMath(host);
    }, function () { laying = false; });
    sum.textContent = "";
    if (m && !m.error && m.exact) {
      var s1 = el("div", "ms-im-sline");
      s1.textContent = "\\(" + m.exact + "\\)";
      sum.appendChild(s1);
      if (m.sf && String(m.exact).indexOf(m.sf) < 0) {
        var s2 = el("div", "ms-im-sline");
        s2.textContent = "\\(\\approx " + m.sf + "\\)";
        sum.appendChild(s2);
      }
      jax(sum);
    }
    setView(spec, m);
    host.setAttribute("data-ready", "1");
    host.setAttribute("data-tab", state.tab);
    host.setAttribute("data-form", spec.form || "");
    host.setAttribute("data-source", cur().src || "");
    host.setAttribute("data-edited", cur().edited ? "1" : "0");
    host.setAttribute("data-readonly", spec.locked ? "1" : "0");
    host.setAttribute("data-answer", m && m.answer ? String(m.answer) : "");
    host.setAttribute("data-exact", m && m.exact ? String(m.exact) : "");
    host.setAttribute("data-sf", m && m.sf ? m.sf : "");
    host.setAttribute("data-k", m && m.k ? String(m.k) : "");
    host.setAttribute("data-grad", m && m.grad ? m.grad : "");
    host.setAttribute("data-err", m.error || "");
    host.setAttribute("data-caption", note.textContent || "");
    host.setAttribute("data-quote", quote.textContent || "");
    host.setAttribute("data-n", rec.n != null ? String(rec.n) : "");
    host.setAttribute("data-c", state.tab === "diff" ? String(diff.c) : String(rec.c));
    host.setAttribute("data-a", state.tab === "diff" ? String(diff.a) : String(rec.a));
    host.setAttribute("data-b", String(rec.b));
    host.setAttribute("data-m", String(rec.m));
    host.setAttribute("data-p", String(rec.p));
    host.setAttribute("data-q", String(rec.q));
    host.setAttribute("data-tanb", rec.tanB || "");
    host.setAttribute("data-kk", String(diff.k));
  }
  var laying = false, lastW = 0;
  apply(list[0]);
  function refit() {
    if (plot && plot.resize) plot.resize();
    fitMath(host);
    var w = Math.round(host.getBoundingClientRect().width);
    if (laying || !formula._meth) return;
    if (w === lastW && host.getAttribute("data-present") === (host.getAttribute("data-laid-present") || "0")) return;
    lastW = w;
    host.setAttribute("data-laid-present", host.getAttribute("data-present") || "0");
    laying = true;
    formula.setAttribute("data-laid", "0");
    layoutMethod(formula, formula._meth).then(function () {
      laying = false;
      fitMath(host);
      if (note.textContent.indexOf("\\(") >= 0) jax(note);
    }, function () { laying = false; });
  }
  if (root.msWidget && root.msWidget.armPresent) {
    root.msWidget.armPresent(host, { onChange: function () {
      host.classList.toggle("ms-present", host.getAttribute("data-present") === "1");
      if (root.requestAnimationFrame) root.requestAnimationFrame(function () { root.requestAnimationFrame(refit); });
      else refit();
    } });
  }
  if (root.addEventListener) root.addEventListener("resize", refit);
  if (root.ResizeObserver) new root.ResizeObserver(function () { refit(); }).observe(host);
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
  if (W.kinds.__integmethods) { if (W.scan) W.scan(root.document); return; }
  W.kinds.__integmethods = true;
  W.kinds["integration-methods"] = function (node) {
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
