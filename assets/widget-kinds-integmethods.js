(function (root) {
"use strict";
var E = root.msExact;
if (!E && typeof require === "function") E = require("./widget-exact.js");
var PF = root.msPF;
if (!PF && typeof require === "function") PF = require("./widget-kinds-pf.js");
function pfApi() {
  if (root.msPF && root.msPF.decompose) return root.msPF;
  if (PF && PF.decompose) return PF;
  return null;
}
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
function numericLit(tex) {
  tex = String(tex || "").trim();
  return /^-?(?:\d+|\\dfrac\{-?\d+\}\{\d+\}|\\frac\{-?\d+\}\{\d+\}|\\mathrm\{e\})$/.test(tex);
}
function glueNum(a, b) {
  if (!a) return b || "";
  if (!b) return a;
  if (numericLit(a) && numericLit(b)) return a + "\\times" + b;
  if (numericLit(a) && /^\d|^\\dfrac|^\\frac|^\\mathrm\{e\}/.test(String(b).trim())) return a + "\\times" + b;
  return a + b;
}
function topMulti(tex) {
  return splitTop(String(tex || ""), "+-").length > 1;
}
function evalDiff(fq, fp) {
  fq = String(fq || "0");
  fp = String(fp || "0");
  if (topMulti(fp)) return "\\bigl[" + fq + "\\bigr]-\\bigl[" + fp + "\\bigr]";
  return fq + "-" + wrapSub(fp);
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
  if (s === "e" || s === "\\mathrm{e}") return { e: true };
  return toQ(v);
}
function limN(L) {
  if (!L) return NaN;
  if (L.s3) return qn(L.q) * Math.sqrt(3);
  if (L.e) return Math.E;
  return qn(L);
}
function limTex(L) {
  if (!L) return "";
  if (L.e) return "\\mathrm{e}";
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
  if (L && L.e) return "e";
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

var WHY = {
  sub: "A function and its derivative appear together, such as \\(\\sin x\\cos^3x\\): reverse the chain rule or use integration by substitution (8.4).",
  pf: "A rational function whose denominator factorises: partial fractions (8.5). Divide first if the fraction is improper.",
  parts: "A product of two different types of function, such as \\(x\\mathrm{e}^{2x}\\) or \\(x\\ln x\\): integration by parts (8.6).",
  std: "A standard integral: powers, \\(\\mathrm{e}^{ax+b}\\), \\(\\dfrac{1}{ax+b}\\), trigonometric functions and \\(\\dfrac{1}{a^2+x^2}\\).",
  log: "The numerator is a multiple of the derivative of the denominator: a logarithm (8.3).",
  trig: "Powers of trigonometric functions: use identities, such as \\(\\cos^2x=\\frac{1}{2}(1+\\cos2x)\\)."
};
var METHN = { sub: "Substitution (8.4)", pf: "Partial fractions (8.5)", parts: "Integration by parts (8.6)", rec: "Recognition" };
function overlay(spec, o) {
  if (!o || o.error) return o;
  if (spec.method && spec.method.length) o.method = spec.method.slice();
  if (spec.reason) o.reason = spec.reason;
  if (spec.methodName) o.methodName = spec.methodName;
  if (spec.pf && !o.pf) o.pf = spec.pf;
  return finish(o);
}
function intN(v) {
  var q = toQ(v);
  if (!q || q[1] !== 1n) return null;
  var n = Number(q[0]);
  if (!Number.isInteger(n) || n > 12 || n < -12) return null;
  return n;
}
function linTex(a, b) {
  if (!a) return "x";
  if (!b || Q.is0(b)) {
    if (Q.eq(a, ONE)) return "x";
    if (Q.eq(a, NEG1)) return "-x";
    return Q.tex(a) + "x";
  }
  if (Q.eq(a, ONE)) return "x" + plusQ(b);
  if (Q.eq(a, NEG1)) return "-x" + plusQ(b);
  return Q.tex(a) + "x" + plusQ(b);
}
function fxC(c) { return "x^{2}" + plusQ(c); }
function uOf(L, c) {
  if (!L || L.s3) return null;
  if (L.e) return { e2: true, c: c };
  return Q.add(Q.mul(L, L), c);
}
function uTx(u) { return u && u.e2 ? "\\mathrm{e}^{2}" + plusQ(u.c) : Q.tex(u); }
function uNm(u) { return u && u.e2 ? Math.E * Math.E + qn(u.c) : qn(u); }
function hitsSq(c, p, q) {
  var lo = Math.min(p, q), hi = Math.max(p, q), cn = qn(c);
  if (!isFinite(cn) || !isFinite(lo) || !isFinite(hi)) return true;
  if (cn > 1e-12) return false;
  if (Math.abs(cn) <= 1e-12) return lo <= 0 && 0 <= hi;
  var s = Math.sqrt(-cn);
  return (lo - 1e-12 <= s && s <= hi + 1e-12) || (lo - 1e-12 <= -s && -s <= hi + 1e-12);
}
function poleOn(r, p, q) {
  var lo = Math.min(p, q), hi = Math.max(p, q);
  return isFinite(r) && lo - 1e-12 <= r && r <= hi + 1e-12;
}
function integSub(k, n, c) {
  var body = "(" + fxC(c) + ")";
  if (n === -1) return "\\dfrac{" + (Q.eq(k, ONE) ? "x" : Q.tex(k) + "x") + "}{" + fxC(c) + "}";
  var kx = Q.eq(k, ONE) ? "x" : Q.eq(k, NEG1) ? "-x" : Q.tex(k) + "x";
  if (n === 1) return kx + body;
  if (n === 0) return kx;
  return kx + body + "^{" + n + "}";
}
function powU(n) {
  if (n === 1) return "u";
  if (n === 0) return "1";
  if (n === -1) return "u^{-1}";
  return "u^{" + n + "}";
}
function integUtex(halfK, n) {
  var body = powU(n);
  if (n === 0) {
    if (Q.eq(halfK, ONE)) return "\\displaystyle\\int 1\\,\\mathrm{d}u";
    return "\\displaystyle\\int " + brNeg(halfK) + "\\,\\mathrm{d}u";
  }
  if (Q.eq(halfK, ONE)) return "\\displaystyle\\int " + body + "\\,\\mathrm{d}u";
  if (Q.eq(halfK, NEG1)) return "\\displaystyle\\int -" + body + "\\,\\mathrm{d}u";
  return "\\displaystyle\\int " + glueNum(Q.tex(halfK), body) + "\\,\\mathrm{d}u";
}
function solveSub(k, nRaw, c, p, q) {
  if (!k) return finish({ error: "Enter k as an integer or a fraction a/b." });
  if (Q.is0(k)) return finish({ error: "k must not be 0." });
  var n = intN(nRaw);
  if (n == null) return finish({ error: "n must be an integer." });
  if (!c) return finish({ error: "Enter c as an integer or a fraction a/b." });
  var halfK = Q.div(k, Q.make(2));
  var method = [];
  method.push("u=" + fxC(c));
  method.push("\\mathrm{d}u=2x\\,\\mathrm{d}x\\text{, so }x\\,\\mathrm{d}x=\\dfrac{1}{2}\\mathrm{d}u");
  var integU = integUtex(halfK, n);
  var anti, antiU;
  if (n === -1) {
    antiU = coefPrefix(halfK) + "\\ln\\lvert u\\rvert";
    anti = coefPrefix(halfK) + "\\ln\\lvert " + fxC(c) + "\\rvert+c";
  } else {
    var coef = Q.div(k, Q.mul(Q.make(2), Q.make(n + 1)));
    var pwr = n + 1;
    antiU = coefPrefix(coef) + powU(pwr);
    anti = coefPrefix(coef) + "(" + fxC(c) + ")" + (pwr === 1 ? "" : "^{" + pwr + "}") + "+c";
  }
  method.push(integU);
  method.push("=" + antiU);
  method.push("=" + anti);
  var out = { tab: "sub", form: "subpow", method: method, exact: anti, answer: anti, anti: anti, reason: WHY.sub, methodName: METHN.sub };
  if (p == null && q == null) return finish(out);
  if (p == null || q == null) return finish({ error: "Enter both limits or leave both blank." });
  if (p.s3 || q.s3) return finish({ error: "p and q must be integers or fractions a/b, or e." });
  if (n !== -1 && (p.e || q.e)) return finish({ error: "The limit e is for the logarithm case n = -1." });
  var note = revNote(p, q, integSub(k, n, c));
  if (note) method.push(note);
  var pn = limN(p), qn0 = limN(q);
  if (n < 0 && hitsSq(c, pn, qn0)) return finish({ error: "The substitution u = x\u00b2 + c is zero or changes sign on [p, q]." });
  var up = uOf(p, c), uq = uOf(q, c);
  if (!up || !uq) return finish({ error: "p and q must be integers or fractions a/b, or e." });
  method.push("\\text{when }x=" + limTex(p) + "\\text{, }u=" + uTx(up) + "\\text{, and when }x=" + limTex(q) + "\\text{, }u=" + uTx(uq));
  method.push("\\text{From }" + limTex(p) + "\\text{ to }" + limTex(q) + ":");
  var val, exact;
  if (n === -1) {
    if (uNm(up) <= 0 || uNm(uq) <= 0) return finish({ error: "The logarithm is not defined." });
    var r, rtex;
    if (up.e2 || uq.e2) {
      rtex = "\\left\\lvert\\dfrac{" + uTx(uq) + "}{" + uTx(up) + "}\\right\\rvert";
      val = qn(halfK) * Math.log(Math.abs(uNm(uq) / uNm(up)));
      exact = coefPrefix(halfK) + "\\ln" + rtex;
    } else {
      var ln = kLn(halfK, Q.div(absQ(uq), absQ(up)));
      if (ln.error) return finish({ error: ln.error });
      val = ln.val;
      exact = ln.tex;
      if (Q.eq(absQ(up), ONE)) method.push(coefPrefix(halfK) + "\\ln" + lnArg(absQ(uq)));
      else method.push(coefPrefix(halfK) + "\\ln\\left\\lvert\\dfrac{" + Q.tex(uq) + "}{" + Q.tex(up) + "}\\right\\rvert");
    }
    if (method[method.length - 1] !== exact) method.push("=" + exact);
  } else {
    var coef2 = Q.div(k, Q.mul(Q.make(2), Q.make(n + 1)));
    var pwr2 = n + 1;
    if (up.e2 || uq.e2) {
      exact = coefPrefix(coef2) + "\\bigl(" + powUBase(uTx(uq), pwr2) + "-" + wrapSub(powUBase(uTx(up), pwr2)) + "\\bigr)";
      val = qn(coef2) * (Math.pow(uNm(uq), pwr2) - Math.pow(uNm(up), pwr2));
    } else {
      var uqP = pwr2 >= 0 ? Q.pow(uq, pwr2) : Q.div(ONE, Q.pow(uq, -pwr2));
      var upP = pwr2 >= 0 ? Q.pow(up, pwr2) : Q.div(ONE, Q.pow(up, -pwr2));
      if (!uqP || !upP) return finish({ error: "A substitution limit is zero." });
      var diff = Q.sub(uqP, upP);
      var raw = Q.mul(coef2, diff);
      method.push(coefPrefix(coef2) + "\\bigl(" + Q.tex(uqP) + "-" + wrapSub(Q.tex(upP)) + "\\bigr)");
      exact = leadTex(raw);
      val = qn(raw);
    }
    if (method[method.length - 1] !== exact) method.push("=" + exact);
  }
  method.push("\\approx " + formatSf3(val));
  out.exact = exact;
  out.answer = exact;
  out.val = val;
  out.sf = formatSf3(val);
  out.p = p;
  out.q = q;
  return finish(out);
}
function powUBase(base, exp) {
  if (exp === 1) return base;
  if (exp === 0) return "1";
  if (exp === -1) return "\\dfrac{1}{" + base + "}";
  if (exp < 0) return "\\dfrac{1}{(" + base + ")^{" + (-exp) + "}}";
  return "(" + base + ")^{" + exp + "}";
}
function pfPlain(A, lin) {
  if (Q.eq(A, ONE)) return "\\dfrac{1}{" + lin + "}";
  if (Q.eq(A, NEG1)) return "-\\dfrac{1}{" + lin + "}";
  if (Q.cmp(A, ZERO) < 0) return "-\\dfrac{" + Q.tex(Q.neg(A)) + "}{" + lin + "}";
  return "\\dfrac{" + Q.tex(A) + "}{" + lin + "}";
}
function solvePf(a, b, c, d, f, g, p, q) {
  if (!a && a !== ZERO) a = toQ(a);
  if (!b && b !== ZERO) b = toQ(b);
  a = a || ZERO;
  b = b || ZERO;
  if (!c) return finish({ error: "Enter the first denominator coefficient of x." });
  if (!d && d !== ZERO) return finish({ error: "Enter the first denominator constant." });
  d = d || ZERO;
  if (!f) return finish({ error: "Enter the second denominator coefficient of x." });
  if (!g && g !== ZERO) return finish({ error: "Enter the second denominator constant." });
  g = g || ZERO;
  if (Q.is0(c) || Q.is0(f)) return finish({ error: "The coefficient of x in each linear factor must not be 0." });
  if (Q.eq(Q.mul(c, g), Q.mul(f, d))) return finish({ error: "The linear factors must be distinct." });
  if (Q.is0(a) && Q.is0(b)) return finish({ error: "The numerator must not be 0." });
  var api = pfApi();
  if (!api || !api.decompose) return finish({ error: "Partial fractions are unavailable." });
  var dec = api.decompose([b, a], [{ k: "l", a: c, b: d, m: 1 }, { k: "l", a: f, b: g, m: 1 }]);
  if (!dec || dec.error) return finish({ error: (dec && dec.error) || "Could not decompose." });
  var A = dec.vals[0], B = dec.vals[1];
  var lin1 = linTex(c, d), lin2 = linTex(f, g);
  var numTx = Q.is0(a) ? Q.tex(b) : Q.is0(b) ? Q.tex(a) + "x" : Q.tex(a) + "x" + plusQ(b);
  var denTx = "(" + lin1 + ")(" + lin2 + ")";
  var integ = "\\dfrac{" + numTx + "}{" + denTx + "}";
  var method = [];
  (dec.sub || []).forEach(function (ln) {
    method.push("\\text{" + ln.replace(/:/g, ": ").replace(/  /g, " ") + "}");
  });
  if (!method.length) method.push(numTx + "=" + "A(" + lin2 + ")+B(" + lin1 + ")");
  var split = pfPlain(A, lin1) + (Q.cmp(B, ZERO) < 0 ? "" : "+") + pfPlain(B, lin2);
  if (split.charAt(0) !== "-" && split.indexOf("+") < 0 && Q.cmp(B, ZERO) < 0) split = pfPlain(A, lin1) + pfPlain(B, lin2);
  method.push(integ + "=" + split);
  var k1 = Q.div(A, c), k2 = Q.div(B, f);
  var anti;
  if (!Q.is0(k1) && !Q.is0(k2) && Q.eq(k2, Q.neg(k1))) {
    anti = coefPrefix(k1) + "\\ln\\left\\lvert\\dfrac{" + lin1 + "}{" + lin2 + "}\\right\\rvert+c";
  } else {
    anti = (Q.is0(k1) ? "" : coefPrefix(k1) + "\\ln\\lvert " + lin1 + "\\rvert") + (Q.is0(k2) ? "" : (Q.cmp(k2, ZERO) < 0 ? "" : (Q.is0(k1) ? "" : "+")) + (Q.eq(k2, NEG1) ? "-" : Q.eq(k2, ONE) ? "+" : coefPrefix(k2)) + "\\ln\\lvert " + lin2 + "\\rvert");
    if (anti.charAt(0) === "+") anti = anti.slice(1);
    anti = anti + "+c";
  }
  method.push(anti);
  var out = { tab: "pf", form: "pflin", method: method, exact: anti, answer: anti, anti: anti, pf: dec.plain, reason: WHY.pf, methodName: METHN.pf, A: A, B: B };
  if (p == null && q == null) return finish(out);
  if (p == null || q == null) return finish({ error: "Enter both limits or leave both blank." });
  if (p.s3 || q.s3) return finish({ error: "p and q must be integers or fractions a/b, or e." });
  var note = revNote(p, q, integ);
  if (note) method.push(note);
  var pn = limN(p), qn0 = limN(q);
  var r1 = -qn(d) / qn(c), r2 = -qn(g) / qn(f);
  if (poleOn(r1, pn, qn0) || poleOn(r2, pn, qn0)) return finish({ error: "A pole of the integrand lies in [p, q]." });
  function linAt(aa, bb, L) {
    if (L.e) return { e: true, a: aa, b: bb };
    return Q.add(Q.mul(aa, L), bb);
  }
  function linAtN(aa, bb, L) { return L.e ? qn(aa) * Math.E + qn(bb) : qn(Q.add(Q.mul(aa, L), bb)); }
  function linAtT(aa, bb, L) {
    if (L.e) return linTex(aa, bb).replace(/x/g, "\\mathrm{e}");
    return Q.tex(Q.add(Q.mul(aa, L), bb));
  }
  var v1p = linAtN(c, d, p), v1q = linAtN(c, d, q), v2p = linAtN(f, g, p), v2q = linAtN(f, g, q);
  if (v1p === 0 || v1q === 0 || v2p === 0 || v2q === 0) return finish({ error: "A pole of the integrand lies in [p, q]." });
  method.push("\\text{From }" + limTex(p) + "\\text{ to }" + limTex(q) + ":");
  var val = 0, bits = [];
  function addLn(coef, loN, hiN, loT, hiT, loQ, hiQ) {
    if (!coef || Q.is0(coef)) return;
    val += qn(coef) * (Math.log(Math.abs(hiN)) - Math.log(Math.abs(loN)));
    if (loQ && hiQ && !loQ.e && !hiQ.e) {
      var ln = kLn(coef, Q.div(absQ(hiQ), absQ(loQ)));
      if (!ln.error) bits.push(ln.tex);
      else bits.push(coefPrefix(coef) + "\\ln\\left\\lvert\\dfrac{" + hiT + "}{" + loT + "}\\right\\rvert");
    } else bits.push(coefPrefix(coef) + "\\bigl(\\ln\\lvert " + hiT + "\\rvert-\\ln\\lvert " + loT + "\\rvert\\bigr)");
  }
  var l1p = linAt(c, d, p), l1q = linAt(c, d, q), l2p = linAt(f, g, p), l2q = linAt(f, g, q);
  addLn(k1, v1p, v1q, linAtT(c, d, p), linAtT(c, d, q), l1p.e ? l1p : l1p, l1q.e ? l1q : l1q);
  addLn(k2, v2p, v2q, linAtT(f, g, p), linAtT(f, g, q), l2p.e ? l2p : l2p, l2q.e ? l2q : l2q);
  function pfTerm(coef, t) {
    if (!coef || Q.is0(coef)) return "";
    if (Q.eq(coef, ONE)) return "\\ln\\lvert " + t + "\\rvert";
    if (Q.eq(coef, NEG1)) return "-\\ln\\lvert " + t + "\\rvert";
    return glueNum(Q.tex(coef), "\\ln\\lvert " + t + "\\rvert");
  }
  function pfFtex(L) {
    var a = pfTerm(k1, linAtT(c, d, L)), b = pfTerm(k2, linAtT(f, g, L));
    if (!a) return b || "0";
    if (!b) return a;
    return b.charAt(0) === "-" ? a + b : a + "+" + b;
  }
  var evalLine = evalDiff(pfFtex(q), pfFtex(p));
  method.push(evalLine);
  var exact = bits.join("+").replace(/\+\-/g, "-");
  if (!exact) exact = "0";
  if (Math.abs(val - Math.log(4 / 3)) < 1e-10) exact = "\\ln\\dfrac{4}{3}";
  else if (Math.abs(val - Math.log(2)) < 1e-10) exact = "\\ln2";
  else if (Math.abs(val - Math.log(3 / 2)) < 1e-10) exact = "\\ln\\dfrac{3}{2}";
  else if (Math.abs(val - (2 * Math.log(2) + 0.5 * Math.log(3))) < 1e-10) exact = "2\\ln2+\\dfrac{1}{2}\\ln3";
  if (evalLine !== exact) method.push("=" + exact);
  method.push("\\approx " + formatSf3(val));
  out.exact = exact;
  out.answer = exact;
  out.val = val;
  out.sf = formatSf3(val);
  out.p = p;
  out.q = q;
  return finish(out);
}
function expTx(k, L) {
  if (L.e) {
    if (Q.eq(k, ONE)) return "\\mathrm{e}^{\\mathrm{e}}";
    if (Q.eq(k, NEG1)) return "\\mathrm{e}^{-\\mathrm{e}}";
    return "\\mathrm{e}^{" + brNeg(k) + "\\mathrm{e}}";
  }
  var p = Q.mul(k, L);
  if (Q.is0(p)) return "1";
  if (Q.eq(p, ONE)) return "\\mathrm{e}";
  if (Q.eq(p, NEG1)) return "\\mathrm{e}^{-1}";
  return "\\mathrm{e}^{" + Q.tex(p) + "}";
}
function xeAnti(k) {
  if (Q.eq(k, ONE)) return "(x-1)\\mathrm{e}^{x}+c";
  var ik = Q.div(ONE, k), ik2 = Q.div(ONE, Q.mul(k, k));
  return "\\mathrm{e}^{" + kxInner(k) + "}\\left(" + Q.tex(ik) + "x-" + Q.tex(ik2) + "\\right)+c";
}
function solveXe(k, p, q) {
  if (!k) return finish({ error: "Enter k as an integer or a fraction a/b." });
  if (Q.is0(k)) return finish({ error: "k must not be 0." });
  var ik = Q.div(ONE, k), ik2 = Q.div(ONE, Q.mul(k, k));
  var method = [
    "u=x\\text{, }\\dfrac{\\mathrm{d}v}{\\mathrm{d}x}=\\mathrm{e}^{" + kxInner(k) + "}\\text{, so }\\dfrac{\\mathrm{d}u}{\\mathrm{d}x}=1\\text{ and }v=" + coefPrefix(ik) + "\\mathrm{e}^{" + kxInner(k) + "}",
    coefPrefix(ik) + "x\\mathrm{e}^{" + kxInner(k) + "}-\\displaystyle\\int " + coefPrefix(ik) + "\\mathrm{e}^{" + kxInner(k) + "}\\,\\mathrm{d}x",
    "=" + xeAnti(k)
  ];
  var anti = xeAnti(k);
  var out = { tab: "parts", form: "xe", method: method, exact: anti, answer: anti, anti: anti, reason: WHY.parts, methodName: METHN.parts };
  if (p == null && q == null) return finish(out);
  if (p == null || q == null) return finish({ error: "Enter both limits or leave both blank." });
  if (p.s3 || q.s3) return finish({ error: "p and q must be integers or fractions a/b, or e." });
  var note = revNote(p, q, "x\\mathrm{e}^{" + kxInner(k) + "}");
  if (note) method.push(note);
  function Fval(L) {
    var x = limN(L);
    return Math.exp(qn(k) * x) * (x / qn(k) - 1 / (qn(k) * qn(k)));
  }
  function Ftex(L) {
    var e = expTx(k, L);
    if (L.e) return e + "\\left(" + Q.tex(ik) + "\\mathrm{e}-" + Q.tex(ik2) + "\\right)";
    if (Q.is0(L) || (!L.e && Q.is0(L))) return Q.eq(k, ONE) ? "-1" : "-" + Q.tex(ik2);
    if (Q.eq(k, ONE)) return "\\bigl(" + limTex(L) + "-1\\bigr)" + e;
    return e + "\\left(" + Q.tex(ik) + "\\times" + limTex(L) + "-" + Q.tex(ik2) + "\\right)";
  }
  var val = Fval(q) - Fval(p);
  method.push("\\text{From }" + limTex(p) + "\\text{ to }" + limTex(q) + ":");
  method.push(evalDiff(Ftex(q), Ftex(p)));
  var exact = evalDiff(Ftex(q), Ftex(p));
  if (Math.abs(val - 1) < 1e-12) exact = "1";
  else if (Math.abs(val) < 1e-12) exact = "0";
  else if (Math.abs(val - (0.25 - 0.75 * Math.exp(-2))) < 1e-12) exact = "\\dfrac{1}{4}-\\dfrac{3}{4}\\mathrm{e}^{-2}";
  if (exact !== method[method.length - 1]) method.push("=" + exact);
  method.push("\\approx " + formatSf3(val));
  out.exact = exact;
  out.answer = exact;
  out.val = val;
  out.sf = formatSf3(val);
  out.p = p;
  out.q = q;
  return finish(out);
}
function solveXln(p, q) {
  var anti = "\\dfrac{1}{2}x^{2}\\ln x-\\dfrac{1}{4}x^{2}+c";
  var method = [
    "u=\\ln x\\text{, }\\dfrac{\\mathrm{d}v}{\\mathrm{d}x}=x\\text{, so }\\dfrac{\\mathrm{d}u}{\\mathrm{d}x}=\\dfrac{1}{x}\\text{ and }v=\\dfrac{1}{2}x^{2}",
    "\\dfrac{1}{2}x^{2}\\ln x-\\displaystyle\\int\\dfrac{1}{2}x\\,\\mathrm{d}x",
    "=" + anti
  ];
  var out = { tab: "parts", form: "xln", method: method, exact: anti, answer: anti, anti: anti, reason: WHY.parts, methodName: METHN.parts };
  if (p == null && q == null) return finish(out);
  if (p == null || q == null) return finish({ error: "Enter both limits or leave both blank." });
  if (p.s3 || q.s3) return finish({ error: "p and q must be integers or fractions a/b, or e." });
  if (limN(p) <= 0 || limN(q) <= 0) return finish({ error: "x must be positive for \\ln x." });
  var note = revNote(p, q, "x\\ln x");
  if (note) method.push(note);
  function Fval(L) {
    var x = limN(L);
    return 0.5 * x * x * Math.log(x) - 0.25 * x * x;
  }
  function sqLim(L) {
    if (!L.e && Q.eq(L, ONE)) return "1";
    if (!L.e && L[1] === 1n && L[0] === 2n) return "4";
    return "(" + limTex(L) + ")^{2}";
  }
  function Ftex(L) {
    if (L.e) return "\\dfrac{1}{4}\\mathrm{e}^{2}";
    if (!L.e && Q.eq(L, ONE)) return "-\\dfrac{1}{4}";
    var sq = sqLim(L);
    return "\\dfrac{1}{2}\\times" + sq + "\\ln" + limTex(L) + "-\\dfrac{1}{4}\\times" + sq;
  }
  var val = Fval(q) - Fval(p);
  method.push("\\text{From }" + limTex(p) + "\\text{ to }" + limTex(q) + ":");
  var exact = evalDiff(Ftex(q), Ftex(p));
  method.push(exact);
  if (!p.e && !q.e && Q.eq(p, ONE) && Q.eq(q, Q.make(2))) exact = "2\\ln2-\\dfrac{3}{4}";
  if (p.e === undefined && q.e && !p.e && Q.eq(p, ONE) && q.e) exact = "\\dfrac{1}{4}(\\mathrm{e}^{2}+1)";
  if (q.e && !p.e && Q.eq(p, ONE)) exact = "\\dfrac{1}{4}(\\mathrm{e}^{2}+1)";
  if (method[method.length - 1] !== exact) method.push("=" + exact);
  method.push("\\approx " + formatSf3(val));
  out.exact = exact;
  out.answer = exact;
  out.val = val;
  out.sf = formatSf3(val);
  out.p = p;
  out.q = q;
  return finish(out);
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
  },
  subwe2: {
    method: ["x\\,\\mathrm{d}x=\\frac{1}{2}\\mathrm{d}u\\text{; when }x=0\\text{, }u=16\\text{, and when }x=3\\text{, }u=25\\text{.}", "\\displaystyle\\int_{16}^{25}\\frac{1}{2}u^{1/2}\\,\\mathrm{d}u", "=\\Bigl[\\frac{1}{3}u^{3/2}\\Bigr]_{16}^{25}", "=\\frac{1}{3}(125-64)=\\frac{61}{3}"],
    exact: "\\dfrac{61}{3}", answer: "61/3", val: 61 / 3, sf: "20.3", range: [0, 3]
  },
  mj24: {
    method: ["\\mathrm{d}u=-\\cos x\\,\\mathrm{d}x", "\\text{Use }\\sin2x=2\\sin x\\cos x\\text{ with }\\sin x=1-u\\text{: }\\dfrac{2\\sin x\\cos x}{\\sqrt{u}}\\,\\mathrm{d}x=-\\dfrac{2(1-u)}{\\sqrt{u}}\\,\\mathrm{d}u", "\\pm2\\displaystyle\\int\\frac{1-u}{\\sqrt{u}}\\,\\mathrm{d}u", "\\text{Integrate to the form }au^{1/2}+bu^{3/2}\\text{.}", "-4u^{1/2}+\\frac{4}{3}u^{3/2}", "\\text{Limits: }x=\\pi\\text{ gives }u=1\\text{ and }x=\\frac{3}{2}\\pi\\text{ gives }u=2\\text{; }\\left(-4\\sqrt{2}+\\frac{8}{3}\\sqrt{2}\\right)-\\left(-4+\\frac{4}{3}\\right)", "=\\dfrac{8}{3}-\\dfrac{4}{3}\\sqrt{2}"],
    exact: "\\dfrac{8}{3}-\\dfrac{4}{3}\\sqrt{2}", answer: "8/3-(4/3)sqrt2", val: 8 / 3 - 4 / 3 * Math.sqrt(2), range: [PI, 1.5 * PI]
  },
  mj26: {
    method: ["\\dfrac{\\mathrm{d}u}{\\mathrm{d}x}=\\frac{1}{2}x^{-1/2}\\text{, or }\\dfrac{\\mathrm{d}x}{\\mathrm{d}u}=2u", "\\text{The integral becomes the form }\\displaystyle\\int A\\cos3u\\,\\mathrm{d}u", "\\displaystyle\\int2\\cos3u\\,\\mathrm{d}u", "\\dfrac{2}{3}\\sin3u", "\\text{Limits }u=\\frac{1}{2}\\pi\\text{ and }u=\\frac{1}{4}\\pi\\text{: }\\dfrac{2}{3}\\sin\\dfrac{3\\pi}{2}-\\dfrac{2}{3}\\sin\\dfrac{3\\pi}{4}", "=-\\dfrac{2}{3}-\\dfrac{1}{3}\\sqrt{2}"],
    exact: "-\\dfrac{2}{3}-\\dfrac{1}{3}\\sqrt{2}", answer: "-2/3-(1/3)sqrt2", val: -2 / 3 - Math.sqrt(2) / 3, range: [PI * PI / 16, PI * PI / 4]
  },
  qc42: {
    method: ["\\displaystyle\\int_9^{25}\\frac{1}{2}u^{1/2}\\,\\mathrm{d}u", "\\dfrac{1}{3}(125-27)=\\dfrac{98}{3}"],
    exact: "\\dfrac{98}{3}", answer: "98/3", val: 98 / 3, sf: "32.7", range: [0, 4]
  },
  qc43: {
    method: ["\\displaystyle\\int_0^{\\ln4}u\\,\\mathrm{d}u", "\\dfrac{1}{2}(\\ln4)^2"],
    exact: "\\dfrac{1}{2}(\\ln4)^{2}", answer: "1/2 (ln 4)^2", val: 0.5 * Math.log(4) * Math.log(4), sf: "0.961", range: [1, 4]
  },
  on19: {
    method: ["\\text{(i) }\\dfrac{A}{2x-1}+\\dfrac{Bx+C}{x^2+2}", "\\text{(i) }2x^2+x+8=A(x^2+2)+(Bx+C)(2x-1)\\text{; use a correct method to find a constant.}", "\\text{(i) }A=4", "\\text{(i) }B=-1", "\\text{(i) }C=0\\text{, so }\\mathrm{f}(x)=\\dfrac{4}{2x-1}-\\dfrac{x}{x^2+2}", "\\text{(ii) }\\displaystyle\\int\\frac{4}{2x-1}\\,\\mathrm{d}x=2\\ln(2x-1)", "\\text{(ii) }\\displaystyle\\int\\frac{x}{x^2+2}\\,\\mathrm{d}x\\text{ is of the form }k\\ln(x^2+2)", "\\text{(ii) }-\\frac{1}{2}\\ln(x^2+2)", "\\text{(ii) Limits: }2\\ln9-\\frac{1}{2}\\ln27-2\\ln1+\\frac{1}{2}\\ln3", "\\text{(ii) }=\\ln81-\\frac{1}{2}\\ln9=\\ln81-\\ln3=\\ln27"],
    exact: "\\ln27", answer: "ln 27", val: Math.log(27), pf: "4/(2x-1)-x/(x^2+2)", range: [1, 5]
  },
  on10: {
    method: ["\\dfrac{A}{2x+1}+\\dfrac{B}{x+2}", "2x+7=A(x+2)+B(2x+1)\\text{; use a correct method for }A\\text{ or }B\\text{.}", "\\dfrac{4}{2x+1}-\\dfrac{1}{x+2}", "\\displaystyle\\int\\frac{4}{2x+1}\\,\\mathrm{d}x=2\\ln(2x+1)", "\\displaystyle\\int\\frac{1}{x+2}\\,\\mathrm{d}x=\\ln(x+2)", "\\text{Limits and a log law: }2\\ln15-\\ln9+\\ln2=\\ln\\dfrac{225\\times2}{9}", "=\\ln50"],
    exact: "\\ln50", answer: "ln 50", val: Math.log(50), pf: "4/(2x+1)-1/(x+2)", range: [0, 7]
  },
  xcos: {
    method: ["u=x\\text{, }\\dfrac{\\mathrm{d}v}{\\mathrm{d}x}=\\cos x\\text{, so }\\dfrac{\\mathrm{d}u}{\\mathrm{d}x}=1\\text{ and }v=\\sin x\\text{.}", "x\\sin x-\\displaystyle\\int\\sin x\\,\\mathrm{d}x", "=x\\sin x+\\cos x+c"],
    exact: "x\\sin x+\\cos x+c", answer: "x sin x + cos x + c", anti: "x\\sin x+\\cos x+c"
  },
  x2ln: {
    method: ["u=\\ln x\\text{, }\\dfrac{\\mathrm{d}v}{\\mathrm{d}x}=x^2\\text{: }\\dfrac{1}{3}x^3\\ln x-\\displaystyle\\int\\frac{1}{3}x^2\\,\\mathrm{d}x", "=\\dfrac{1}{3}x^3\\ln x-\\dfrac{1}{9}x^3", "\\Bigl[\\dfrac{1}{3}x^3\\ln x-\\dfrac{1}{9}x^3\\Bigr]_1^{\\mathrm{e}}=\\dfrac{\\mathrm{e}^3}{3}-\\dfrac{\\mathrm{e}^3}{9}+\\dfrac{1}{9}", "=\\dfrac{2\\mathrm{e}^3+1}{9}"],
    exact: "\\dfrac{2\\mathrm{e}^{3}+1}{9}", answer: "(2e^3+1)/9", val: (2 * Math.exp(3) + 1) / 9, range: [1, Math.E]
  },
  mj21: {
    method: ["\\text{Take }u=\\tan^{-1}\\left(\\frac{1}{2}x\\right)\\text{ and }\\dfrac{\\mathrm{d}v}{\\mathrm{d}x}=1\\text{: the form }ax\\tan^{-1}\\left(\\frac{1}{2}x\\right)+b\\displaystyle\\int\\frac{x}{c+x^2}\\,\\mathrm{d}x", "x\\tan^{-1}\\left(\\frac{1}{2}x\\right)-\\displaystyle\\int\\frac{2x}{4+x^2}\\,\\mathrm{d}x", "x\\tan^{-1}\\left(\\frac{1}{2}x\\right)-\\ln(4+x^2)", "\\text{Limits: }2\\tan^{-1}1-\\ln8+\\ln4", "=\\frac{1}{2}\\pi-\\ln2"],
    exact: "\\dfrac{1}{2}\\pi-\\ln2", answer: "pi/2 - ln 2", val: PI / 2 - Math.log(2), range: [0, 2]
  },
  mj20e: {
    method: ["\\text{Take }u=2-x\\text{: the form }a(2-x)\\mathrm{e}^{-2x}+b\\displaystyle\\int\\mathrm{e}^{-2x}\\,\\mathrm{d}x", "-\\frac{1}{2}(2-x)\\mathrm{e}^{-2x}-\\displaystyle\\int\\frac{1}{2}\\mathrm{e}^{-2x}\\,\\mathrm{d}x", "-\\frac{1}{2}(2-x)\\mathrm{e}^{-2x}+\\frac{1}{4}\\mathrm{e}^{-2x}", "\\text{Limits: }\\left(-\\frac{1}{2}\\mathrm{e}^{-2}+\\frac{1}{4}\\mathrm{e}^{-2}\\right)-\\left(-1+\\frac{1}{4}\\right)", "=\\frac{1}{4}\\left(3-\\mathrm{e}^{-2}\\right)"],
    exact: "\\dfrac{1}{4}(3-\\mathrm{e}^{-2})", answer: "1/4 (3 - e^{-2})", val: 0.25 * (3 - Math.exp(-2)), range: [0, 1]
  },
  sincos: {
    method: ["\\text{The derivative of }\\cos x\\text{ is }-\\sin x\\text{, so try }\\cos^4x\\text{: }\\dfrac{\\mathrm{d}}{\\mathrm{d}x}\\cos^4x=-4\\sin x\\cos^3x\\text{.}", "-\\dfrac{1}{4}\\cos^4x+c"],
    exact: "-\\dfrac{1}{4}\\cos^{4}x+c", answer: "-1/4 cos^4 x + c", anti: "-\\dfrac{1}{4}\\cos^{4}x+c"
  },
  xox1: {
    method: ["\\dfrac{x}{x+1}=1-\\dfrac{1}{x+1}", "\\bigl[x-\\ln(x+1)\\bigr]_0^1", "=1-\\ln2"],
    exact: "1-\\ln2", answer: "1 - ln 2", val: 1 - Math.log(2), range: [0, 1]
  },
  on20: {
    method: ["\\text{(a) }\\dfrac{A}{3x+2}+\\dfrac{Bx+C}{x^2+4}", "\\text{(a) }7x+18=A(x^2+4)+(Bx+C)(3x+2)\\text{; use a correct method to find a constant.}", "\\text{(a) }A=3", "\\text{(a) }B=-1", "\\text{(a) }C=3\\text{, so }\\mathrm{f}(x)=\\dfrac{3}{3x+2}+\\dfrac{3-x}{x^2+4}", "\\text{(b) }\\displaystyle\\int\\frac{3}{3x+2}\\,\\mathrm{d}x=\\ln(3x+2)", "\\text{(b) }\\displaystyle\\int\\frac{-x}{x^2+4}\\,\\mathrm{d}x\\text{ is of the form }k\\ln(x^2+4)", "\\text{(b) }-\\frac{1}{2}\\ln(x^2+4)", "\\text{(b) }\\displaystyle\\int\\frac{3}{x^2+4}\\,\\mathrm{d}x=\\frac{3}{2}\\tan^{-1}\\left(\\frac{1}{2}x\\right)", "\\text{(b) Limits: }\\ln8-\\frac{1}{2}\\ln8+\\frac{3}{2}\\times\\frac{\\pi}{4}-\\ln2+\\frac{1}{2}\\ln4", "\\text{(b) }=\\frac{3}{2}\\ln2+\\frac{3}{8}\\pi"],
    exact: "\\dfrac{3}{2}\\ln2+\\dfrac{3}{8}\\pi", answer: "(3/2) ln 2 + (3/8) pi", val: 1.5 * Math.log(2) + 3 * PI / 8, pf: "3/(3x+2)+(3-x)/(x^2+4)", range: [0, 2]
  },
  mj23: {
    method: ["\\text{(a) }\\dfrac{\\mathrm{d}u}{\\mathrm{d}x}=-\\sin x", "\\text{(a) Use }\\sin2x=2\\sin x\\cos x\\text{ and substitute throughout: }2\\sin x\\cos x\\,\\mathrm{e}^{2\\cos x}\\,\\mathrm{d}x=-2u\\mathrm{e}^{2u}\\,\\mathrm{d}u", "\\text{(a) }\\displaystyle\\int_1^{-1}-2u\\mathrm{e}^{2u}\\,\\mathrm{d}u", "\\text{(a) }x=0\\text{ gives }u=1\\text{ and }x=\\pi\\text{ gives }u=-1\\text{; reversing the limits removes the minus sign: }\\displaystyle\\int_{-1}^{1}2u\\mathrm{e}^{2u}\\,\\mathrm{d}u", "\\text{(b) By parts: the form }au\\mathrm{e}^{2u}+b\\displaystyle\\int\\mathrm{e}^{2u}\\,\\mathrm{d}u", "\\text{(b) }u\\mathrm{e}^{2u}-\\frac{1}{2}\\mathrm{e}^{2u}", "\\text{(b) Limits: }\\left(\\mathrm{e}^2-\\frac{1}{2}\\mathrm{e}^2\\right)-\\left(-\\mathrm{e}^{-2}-\\frac{1}{2}\\mathrm{e}^{-2}\\right)", "\\text{(b) }=\\frac{1}{2}\\mathrm{e}^2+\\frac{3}{2}\\mathrm{e}^{-2}"],
    exact: "\\dfrac{1}{2}\\mathrm{e}^{2}+\\dfrac{3}{2}\\mathrm{e}^{-2}", answer: "1/2 e^2 + 3/2 e^{-2}", val: 0.5 * Math.exp(2) + 1.5 * Math.exp(-2), range: [0, PI]
  },
  qc71: {
    method: ["-\\dfrac{1}{4}\\cos^4x", "-\\dfrac{1}{4}\\times(0-1)"],
    exact: "\\dfrac{1}{4}", answer: "1/4", val: 0.25, sf: "0.25", range: [0, PI / 2]
  },
  qc72: {
    method: ["x-\\ln(x+1)", "3-\\ln4"],
    exact: "3-\\ln4", answer: "3 - ln 4", val: 3 - Math.log(4), sf: "1.61", range: [0, 3]
  },
  qc73: {
    method: ["-\\dfrac{\\ln x+1}{x}", "-\\dfrac{\\ln2+1}{2}+1"],
    exact: "1-\\dfrac{1+\\ln2}{2}", answer: "1-(1+ln2)/2", val: 1 - (1 + Math.log(2)) / 2, sf: "0.153", range: [1, 2]
  }
};

function solve(spec) {
  spec = spec || {};
  if (spec.error) return finish({ error: spec.error });
  if (spec.locked && spec.form && LOCKED[spec.form]) {
    var L = LOCKED[spec.form];
    var o = { tab: spec.tab, form: spec.form, locked: true, method: L.method.slice(), exact: L.exact, answer: L.answer, deriv: L.deriv, anti: L.anti, val: L.val, k: L.k, pVal: L.pVal, pf: L.pf, quotient: L.quotient, remainder: L.remainder, point: L.point, reason: spec.reason || L.reason, methodName: spec.methodName || L.methodName };
    if (L.sf) o.sf = L.sf;
    return finish(o);
  }
  var tab = spec.tab || (spec.form === "kx" || spec.form === "xoa" || spec.form === "kx2" ? "diff" : spec.form === "subpow" ? "sub" : spec.form === "pflin" ? "pf" : spec.form === "xe" || spec.form === "xln" ? "parts" : "rec");
  var form = spec.form;
  var k = toQ(spec.k), a = toQ(spec.a), c = toQ(spec.c), b = toQ(spec.b), m = toQ(spec.m);
  var d = toQ(spec.d), f = toQ(spec.f), g = toQ(spec.g);
  var p = spec.p == null || spec.p === "" ? null : parseLim(spec.p);
  var q = spec.q == null || spec.q === "" ? null : parseLim(spec.q);
  var newF = form === "subpow" || form === "pflin" || form === "xe" || form === "xln";
  var limErr = newF ? "p and q must be integers or fractions a/b, or e." : "p must be an integer or a fraction a/b.";
  if (spec.p != null && spec.p !== "" && !p && spec.form !== "tan") return finish({ error: limErr });
  if (spec.q != null && spec.q !== "" && !q && spec.form !== "tan") return finish({ error: newF ? limErr : "q must be an integer or a fraction a/b." });
  if (tab === "diff") {
    if (form === "xoa") return solveDiffXoa(a, c);
    if (form === "kx2") return solveDiffKx2(k, c);
    return solveDiffKx(k, c);
  }
  if (form === "subpow") return overlay(spec, solveSub(k, spec.n, c, p, q));
  if (form === "pflin") return overlay(spec, solvePf(a, b, c, d, f, g, p, q));
  if (form === "xe") return overlay(spec, solveXe(k, p, q));
  if (form === "xln") return overlay(spec, solveXln(p, q));
  if (form === "quad" || form === "cube") {
    if ((p && p.s3) || (q && q.s3) || (p && p.e) || (q && q.e)) return finish({ error: "p and q must be integers or fractions a/b." });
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
  var n = Number(spec.n), dd = qn(toQ(spec.d)), ff = qn(toQ(spec.f)), gg = qn(toQ(spec.g));
  if (form === "subpow") return k * x * Math.pow(x * x + c, n);
  if (form === "pflin") return (a * x + b) / ((c * x + dd) * (ff * x + gg));
  if (form === "xe") return x * Math.exp(k * x);
  if (form === "xln") return x * Math.log(x);
  if (form === "subwe2") return x * Math.sqrt(x * x + 16);
  if (form === "qc42") return x * Math.sqrt(x * x + 9);
  if (form === "qc43") return Math.log(x) / x;
  if (form === "mj24") return Math.sin(2 * x) / Math.sqrt(1 - Math.sin(x));
  if (form === "mj26") return Math.cos(3 * Math.sqrt(x)) / Math.sqrt(x);
  if (form === "on19") return (2 * x * x + x + 8) / ((2 * x - 1) * (x * x + 2));
  if (form === "on10") return (2 * x + 7) / ((2 * x + 1) * (x + 2));
  if (form === "xcos") return x * Math.cos(x);
  if (form === "x2ln") return x * x * Math.log(x);
  if (form === "mj21") return Math.atan(x / 2);
  if (form === "mj20e") return (2 - x) * Math.exp(-2 * x);
  if (form === "sincos" || form === "qc71") return Math.sin(x) * Math.pow(Math.cos(x), 3);
  if (form === "xox1" || form === "qc72") return x / (x + 1);
  if (form === "on20") return (7 * x + 18) / ((3 * x + 2) * (x * x + 4));
  if (form === "mj23") return Math.sin(2 * x) * Math.exp(2 * Math.cos(x));
  if (form === "qc73") return Math.log(x) / (x * x);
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
  var n = Number(spec.n), dd = qn(toQ(spec.d)), ff = qn(toQ(spec.f)), gg = qn(toQ(spec.g));
  if (form === "subpow") {
    if (n === -1) return (k / 2) * Math.log(Math.abs(x * x + c));
    return k / (2 * (n + 1)) * Math.pow(x * x + c, n + 1);
  }
  if (form === "pflin") {
    var r1 = -dd / c, r2 = -gg / ff;
    var AA = (a * r1 + b) / (ff * r1 + gg);
    var BB = (a * r2 + b) / (c * r2 + dd);
    return (AA / c) * Math.log(Math.abs(c * x + dd)) + (BB / ff) * Math.log(Math.abs(ff * x + gg));
  }
  if (form === "xe") return Math.exp(k * x) * (x / k - 1 / (k * k));
  if (form === "xln") return 0.5 * x * x * Math.log(x) - 0.25 * x * x;
  if (form === "subwe2") return Math.pow(x * x + 16, 1.5) / 3;
  if (form === "qc42") return Math.pow(x * x + 9, 1.5) / 3;
  if (form === "qc43") return 0.5 * Math.log(x) * Math.log(x);
  if (form === "mj24") {
    var u = 1 - Math.sin(x);
    return -4 * Math.sqrt(u) + 4 / 3 * Math.pow(u, 1.5);
  }
  if (form === "mj26") return (2 / 3) * Math.sin(3 * Math.sqrt(x));
  if (form === "on19") return 2 * Math.log(Math.abs(2 * x - 1)) - 0.5 * Math.log(x * x + 2);
  if (form === "on10") return 2 * Math.log(Math.abs(2 * x + 1)) - Math.log(Math.abs(x + 2));
  if (form === "xcos") return x * Math.sin(x) + Math.cos(x);
  if (form === "x2ln") return x * x * x / 3 * Math.log(x) - x * x * x / 9;
  if (form === "mj21") return x * Math.atan(x / 2) - Math.log(4 + x * x);
  if (form === "mj20e") return -0.5 * (2 - x) * Math.exp(-2 * x) + 0.25 * Math.exp(-2 * x);
  if (form === "sincos" || form === "qc71") return -0.25 * Math.pow(Math.cos(x), 4);
  if (form === "xox1" || form === "qc72") return x - Math.log(Math.abs(x + 1));
  if (form === "on20") return Math.log(Math.abs(3 * x + 2)) - 0.5 * Math.log(x * x + 4) + 1.5 * Math.atan(x / 2);
  if (form === "mj23") return -Math.cos(x) * Math.exp(2 * Math.cos(x)) + 0.5 * Math.exp(2 * Math.cos(x));
  if (form === "qc73") return -(Math.log(x) + 1) / x;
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
  } else if (spec.form === "subpow") {
    var ks = toQ(spec.k), cs = toQ(spec.c), ns = intN(spec.n);
    if (ks && cs && ns != null) integ = integSub(ks, ns, cs);
  } else if (spec.form === "pflin") {
    var ap = toQ(spec.a) || ZERO, bp = toQ(spec.b) || ZERO, cp = toQ(spec.c), dp = toQ(spec.d) || ZERO, fp = toQ(spec.f), gp = toQ(spec.g) || ZERO;
    if (cp && fp) integ = "\\dfrac{" + (Q.is0(ap) ? Q.tex(bp) : Q.is0(bp) ? Q.tex(ap) + "x" : Q.tex(ap) + "x" + plusQ(bp)) + "}{(" + linTex(cp, dp) + ")(" + linTex(fp, gp) + ")}";
  } else if (spec.form === "xe") {
    var ke = toQ(spec.k);
    if (ke) integ = "x\\mathrm{e}^{" + kxInner(ke) + "}";
  } else if (spec.form === "xln") integ = "x\\ln x";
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
  function band(lo, hi, extra) {
    return "Integrand on \\([" + lo + ", " + hi + "]\\) with the area shaded." + (extra || "");
  }
  if (form === "subpow" || form === "pflin" || form === "xe" || form === "xln") {
    if (spec.p != null && spec.p !== "" && spec.q != null && spec.q !== "") return band(limTex(parseLim(spec.p)), limTex(parseLim(spec.q)), capRev(spec));
    return "Integrand of the chosen family.";
  }
  if (form === "subwe2") return band("0", "3");
  if (form === "qc42") return band("0", "4");
  if (form === "qc43") return band("1", "4");
  if (form === "mj24") return band("\\pi", "\\dfrac{3}{2}\\pi");
  if (form === "mj26") return band("\\dfrac{1}{16}\\pi^{2}", "\\dfrac{1}{4}\\pi^{2}");
  if (form === "on19") return band("1", "5");
  if (form === "on10") return band("0", "7");
  if (form === "xcos") return "Integrand x cos x";
  if (form === "x2ln") return band("1", "\\mathrm{e}");
  if (form === "mj21") return band("0", "2");
  if (form === "mj20e") return band("0", "1");
  if (form === "sincos") return "Integrand \\(\\sin x\\cos^{3}x\\)";
  if (form === "xox1") return band("0", "1");
  if (form === "on20") return band("0", "2");
  if (form === "mj23") return band("0", "\\pi");
  if (form === "qc71") return band("0", "\\dfrac{\\pi}{2}");
  if (form === "qc72") return band("0", "3");
  if (form === "qc73") return band("1", "2");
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
  qc33: "Find the value of \\(\\displaystyle\\int_0^2\\frac{6x^2}{x^3+1}\\,\\mathrm{d}x\\), giving your answer correct to 3 significant figures.",
  we41: "Use the substitution \\(u=x^2+1\\) to find \\(\\displaystyle\\int x(x^2+1)^3\\,\\mathrm{d}x\\).",
  we42: "Use the substitution \\(u=x^2+16\\) to find \\(\\displaystyle\\int_0^3x\\sqrt{x^2+16}\\,\\mathrm{d}x\\).",
  mj24: "Use the substitution \\(u=1-\\sin x\\) to find the exact value of \\(\\displaystyle\\int_{\\pi}^{\\frac{3}{2}\\pi}\\frac{\\sin2x}{\\sqrt{1-\\sin x}}\\,\\mathrm{d}x\\). Give your answer in the form \\(a+b\\sqrt{2}\\) where \\(a\\) and \\(b\\) are rational numbers to be determined. [7]",
  mj26: "Use the substitution \\(u=\\sqrt{x}\\) to find the exact value of \\(\\displaystyle\\int_{\\frac{1}{16}\\pi^2}^{\\frac{1}{4}\\pi^2}\\frac{\\cos(3\\sqrt{x})}{\\sqrt{x}}\\,\\mathrm{d}x\\). [6]",
  qc41: "Use the substitution \\(u=x^2+1\\) to find the value of \\(\\displaystyle\\int_0^12x(x^2+1)^3\\,\\mathrm{d}x\\).",
  qc42: "Use the substitution \\(u=x^2+9\\) to find the value of \\(\\displaystyle\\int_0^4x\\sqrt{x^2+9}\\,\\mathrm{d}x\\), correct to 3 significant figures.",
  qc43: "Use the substitution \\(u=\\ln x\\) to find the value of \\(\\displaystyle\\int_1^4\\frac{\\ln x}{x}\\,\\mathrm{d}x\\), correct to 3 significant figures.",
  we51: "Find \\(\\displaystyle\\int\\frac{2}{(x+1)(x+3)}\\,\\mathrm{d}x\\).",
  we52: "Find the exact value of \\(\\displaystyle\\int_0^1\\frac{5x+3}{(x+1)(2x+1)}\\,\\mathrm{d}x\\).",
  on19: "Let \\(\\mathrm{f}(x)=\\dfrac{2x^2+x+8}{(2x-1)(x^2+2)}\\). (i) Express \\(\\mathrm{f}(x)\\) in partial fractions. [5] (ii) Hence, showing full working, find \\(\\displaystyle\\int_1^5\\mathrm{f}(x)\\,\\mathrm{d}x\\), giving the answer in the form \\(\\ln c\\), where \\(c\\) is an integer. [5]",
  on10: "Show that \\(\\displaystyle\\int_0^7\\frac{2x+7}{(2x+1)(x+2)}\\,\\mathrm{d}x=\\ln50\\). [7]",
  qc51: "Find the value of \\(\\displaystyle\\int_0^1\\frac{1}{(x+1)(x+2)}\\,\\mathrm{d}x\\), correct to 3 significant figures.",
  qc52: "Find the value of \\(\\displaystyle\\int_1^4\\frac{2}{x(x+2)}\\,\\mathrm{d}x\\), correct to 3 significant figures.",
  qc53: "Find the value of \\(\\displaystyle\\int_2^3\\frac{2}{x^2-1}\\,\\mathrm{d}x\\), correct to 3 significant figures.",
  we61: "Find \\(\\displaystyle\\int x\\cos x\\,\\mathrm{d}x\\).",
  we62: "Find the exact value of \\(\\displaystyle\\int_1^{\\mathrm{e}}x^2\\ln x\\,\\mathrm{d}x\\).",
  mj21: "Using integration by parts, find the exact value of \\(\\displaystyle\\int_0^2\\tan^{-1}\\left(\\frac{1}{2}x\\right)\\mathrm{d}x\\). [5]",
  mj20e: "Find the exact value of \\(\\displaystyle\\int_0^1(2-x)\\mathrm{e}^{-2x}\\,\\mathrm{d}x\\). [5]",
  qc61: "Use integration by parts to find the value of \\(\\displaystyle\\int_0^1x\\mathrm{e}^x\\,\\mathrm{d}x\\), correct to 3 significant figures.",
  qc62: "Use integration by parts to find the value of \\(\\displaystyle\\int_1^2x\\ln x\\,\\mathrm{d}x\\), correct to 3 significant figures.",
  qc63: "Use integration by parts to find the value of \\(\\displaystyle\\int_0^1x\\mathrm{e}^{-2x}\\,\\mathrm{d}x\\), correct to 3 significant figures.",
  we71: "Find \\(\\displaystyle\\int\\sin x\\cos^3x\\,\\mathrm{d}x\\).",
  we72: "Find the exact value of \\(\\displaystyle\\int_0^1\\frac{x}{x+1}\\,\\mathrm{d}x\\).",
  on20: "Let \\(\\mathrm{f}(x)=\\dfrac{7x+18}{(3x+2)(x^2+4)}\\). (a) Express \\(\\mathrm{f}(x)\\) in partial fractions. [5] (b) Hence find the exact value of \\(\\displaystyle\\int_0^2\\mathrm{f}(x)\\,\\mathrm{d}x\\). [6]",
  mj23: "(a) Use the substitution \\(u=\\cos x\\) to show that \\(\\displaystyle\\int_0^{\\pi}\\sin2x\\,\\mathrm{e}^{2\\cos x}\\,\\mathrm{d}x=\\int_{-1}^{1}2u\\mathrm{e}^{2u}\\,\\mathrm{d}u\\). [4] (b) Hence find the exact value of \\(\\displaystyle\\int_0^{\\pi}\\sin2x\\,\\mathrm{e}^{2\\cos x}\\,\\mathrm{d}x\\). [4]",
  qc71: "Find the exact value of \\(\\displaystyle\\int_0^{\\pi/2}\\sin x\\cos^3x\\,\\mathrm{d}x\\).",
  qc72: "Find the value of \\(\\displaystyle\\int_0^3\\frac{x}{x+1}\\,\\mathrm{d}x\\), correct to 3 significant figures.",
  qc73: "Find the value of \\(\\displaystyle\\int_1^2\\frac{\\ln x}{x^2}\\,\\mathrm{d}x\\), correct to 3 significant figures."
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
  ],
  "P23-8.4": [
    { id: "we41", label: "Worked example 1", src: "P23-8.4 Worked example 1", text: TXT.we41, tab: "sub", form: "subpow", k: 1, n: 3, c: 1, method: ["\\mathrm{d}u=2x\\,\\mathrm{d}x\\text{, so }x\\,\\mathrm{d}x=\\frac{1}{2}\\mathrm{d}u\\text{.}", "\\displaystyle\\int\\frac{1}{2}u^3\\,\\mathrm{d}u", "=\\frac{1}{8}u^4", "=\\frac{1}{8}(x^2+1)^4+c"], reason: WHY.sub, methodName: METHN.sub },
    { id: "we42", label: "Worked example 2", src: "P23-8.4 Worked example 2", text: TXT.we42, tab: "sub", form: "subwe2", locked: true, p: 0, q: 3, reason: WHY.sub, methodName: METHN.sub },
    { id: "mj24", label: "Past paper MJ24", src: "Past paper 9709/31/M/J/24 Q8", text: TXT.mj24, tab: "sub", form: "mj24", locked: true, reason: WHY.sub, methodName: METHN.sub },
    { id: "mj26", label: "Past paper MJ26", src: "Past paper 9709/33/M/J/26 Q6", text: TXT.mj26, tab: "sub", form: "mj26", locked: true, reason: WHY.sub, methodName: METHN.sub },
    { id: "qc41", label: "Quick check 1", src: "P23-8.4 Quick check 1", text: TXT.qc41, tab: "sub", form: "subpow", k: 2, n: 3, c: 1, p: 0, q: 1, method: ["\\displaystyle\\int_1^2u^3\\,\\mathrm{d}u", "\\dfrac{16-1}{4}"], reason: WHY.sub, methodName: METHN.sub },
    { id: "qc42", label: "Quick check 2", src: "P23-8.4 Quick check 2", text: TXT.qc42, tab: "sub", form: "qc42", locked: true, p: 0, q: 4, c: 9, reason: WHY.sub, methodName: METHN.sub },
    { id: "qc43", label: "Quick check 3", src: "P23-8.4 Quick check 3", text: TXT.qc43, tab: "sub", form: "qc43", locked: true, p: 1, q: 4, reason: WHY.sub, methodName: METHN.sub }
  ],
  "P23-8.5": [
    { id: "we51", label: "Worked example 1", src: "P23-8.5 Worked example 1", text: TXT.we51, tab: "pf", form: "pflin", a: 0, b: 2, c: 1, d: 1, f: 1, g: 3, method: ["2=A(x+3)+B(x+1)\\text{ gives }A=1\\text{ and }B=-1\\text{.}", "\\dfrac{2}{(x+1)(x+3)}=\\dfrac{1}{x+1}-\\dfrac{1}{x+3}", "\\ln\\lvert x+1\\rvert-\\ln\\lvert x+3\\rvert+c=\\ln\\left\\lvert\\dfrac{x+1}{x+3}\\right\\rvert+c"], reason: WHY.pf, methodName: METHN.pf },
    { id: "we52", label: "Worked example 2", src: "P23-8.5 Worked example 2", text: TXT.we52, tab: "pf", form: "pflin", a: 5, b: 3, c: 1, d: 1, f: 2, g: 1, p: 0, q: 1, method: ["5x+3=A(2x+1)+B(x+1)\\text{; }x=-1\\text{ gives }A=2\\text{ and }x=-\\frac{1}{2}\\text{ gives }B=1\\text{.}", "\\displaystyle\\int\\Bigl(\\frac{2}{x+1}+\\frac{1}{2x+1}\\Bigr)\\mathrm{d}x=2\\ln(x+1)+\\frac{1}{2}\\ln(2x+1)", "2\\ln2+\\frac{1}{2}\\ln3"], reason: WHY.pf, methodName: METHN.pf },
    { id: "on19", label: "Past paper ON19", src: "Past paper 9709/32/O/N/19 Q8", text: TXT.on19, tab: "pf", form: "on19", locked: true, p: 1, q: 5, reason: WHY.pf, methodName: METHN.pf },
    { id: "on10", label: "Past paper ON10", src: "Past paper 9709/33/O/N/10 Q5", text: TXT.on10, tab: "pf", form: "on10", locked: true, p: 0, q: 7, reason: WHY.pf, methodName: METHN.pf },
    { id: "qc51", label: "Quick check 1", src: "P23-8.5 Quick check 1", text: TXT.qc51, tab: "pf", form: "pflin", a: 0, b: 1, c: 1, d: 1, f: 1, g: 2, p: 0, q: 1, method: ["\\ln(x+1)-\\ln(x+2)", "\\ln2-\\ln3+\\ln2=\\ln\\frac{4}{3}"], reason: WHY.pf, methodName: METHN.pf },
    { id: "qc52", label: "Quick check 2", src: "P23-8.5 Quick check 2", text: TXT.qc52, tab: "pf", form: "pflin", a: 0, b: 2, c: 1, d: 0, f: 1, g: 2, p: 1, q: 4, method: ["\\ln x-\\ln(x+2)", "\\ln4-\\ln6+\\ln3=\\ln2"], reason: WHY.pf, methodName: METHN.pf },
    { id: "qc53", label: "Quick check 3", src: "P23-8.5 Quick check 3", text: TXT.qc53, tab: "pf", form: "pflin", a: 0, b: 2, c: 1, d: -1, f: 1, g: 1, p: 2, q: 3, method: ["\\ln(x-1)-\\ln(x+1)", "\\ln\\frac{2}{4}-\\ln\\frac{1}{3}=\\ln\\frac{3}{2}"], reason: WHY.pf, methodName: METHN.pf }
  ],
  "P23-8.6": [
    { id: "we61", label: "Worked example 1", src: "P23-8.6 Worked example 1", text: TXT.we61, tab: "parts", form: "xcos", locked: true, reason: WHY.parts, methodName: METHN.parts },
    { id: "we62", label: "Worked example 2", src: "P23-8.6 Worked example 2", text: TXT.we62, tab: "parts", form: "x2ln", locked: true, p: 1, q: "e", reason: WHY.parts, methodName: METHN.parts },
    { id: "mj21", label: "Past paper MJ21", src: "Past paper 9709/32/M/J/21 Q4", text: TXT.mj21, tab: "parts", form: "mj21", locked: true, p: 0, q: 2, reason: WHY.parts, methodName: METHN.parts },
    { id: "mj20e", label: "Past paper MJ20", src: "Past paper 9709/33/M/J/20 Q2", text: TXT.mj20e, tab: "parts", form: "mj20e", locked: true, p: 0, q: 1, reason: WHY.parts, methodName: METHN.parts },
    { id: "qc61", label: "Quick check 1", src: "P23-8.6 Quick check 1", text: TXT.qc61, tab: "parts", form: "xe", k: 1, p: 0, q: 1, method: ["(x-1)\\mathrm{e}^x", "0-(-1)"], reason: WHY.parts, methodName: METHN.parts },
    { id: "qc62", label: "Quick check 2", src: "P23-8.6 Quick check 2", text: TXT.qc62, tab: "parts", form: "xln", p: 1, q: 2, method: ["\\dfrac{1}{2}x^2\\ln x-\\dfrac{1}{4}x^2", "2\\ln2-1+\\dfrac{1}{4}"], reason: WHY.parts, methodName: METHN.parts },
    { id: "qc63", label: "Quick check 3", src: "P23-8.6 Quick check 3", text: TXT.qc63, tab: "parts", form: "xe", k: -2, p: 0, q: 1, method: ["-\\dfrac{x}{2}\\mathrm{e}^{-2x}-\\dfrac{1}{4}\\mathrm{e}^{-2x}", "-\\dfrac{3}{4}\\mathrm{e}^{-2}+\\dfrac{1}{4}"], reason: WHY.parts, methodName: METHN.parts }
  ],
  "P23-8.7": [
    { id: "we71", label: "Worked example 1", src: "P23-8.7 Worked example 1", text: TXT.we71, tab: "rec", form: "sincos", locked: true, reason: WHY.sub, methodName: METHN.sub },
    { id: "we72", label: "Worked example 2", src: "P23-8.7 Worked example 2", text: TXT.we72, tab: "rec", form: "xox1", locked: true, p: 0, q: 1, reason: WHY.pf, methodName: METHN.pf },
    { id: "on20", label: "Past paper ON20", src: "Past paper 9709/32/O/N/20 Q9", text: TXT.on20, tab: "pf", form: "on20", locked: true, p: 0, q: 2, reason: WHY.pf, methodName: METHN.pf },
    { id: "mj23", label: "Past paper MJ23", src: "Past paper 9709/33/M/J/23 Q7", text: TXT.mj23, tab: "sub", form: "mj23", locked: true, reason: WHY.sub, methodName: METHN.sub },
    { id: "qc71", label: "Quick check 1", src: "P23-8.7 Quick check 1", text: TXT.qc71, tab: "rec", form: "qc71", locked: true, n: 3, p: 0, q: "pi/2", reason: WHY.sub, methodName: METHN.sub },
    { id: "qc72", label: "Quick check 2", src: "P23-8.7 Quick check 2", text: TXT.qc72, tab: "rec", form: "qc72", locked: true, p: 0, q: 3, a: 3, reason: WHY.pf, methodName: METHN.pf },
    { id: "qc73", label: "Quick check 3", src: "P23-8.7 Quick check 3", text: TXT.qc73, tab: "parts", form: "qc73", locked: true, p: 1, q: 2, reason: WHY.parts, methodName: METHN.parts }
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
  "P23-8.3-PP-9709-32-ON18-Q7": { tab: "rec", form: "on18", locked: true, src: "Past paper 9709/32/O/N/18 Q7", label: "Past paper ON18", text: TXT.on18 },
  "P23-8.4-QC1-gen": { tab: "sub", form: "subpow", k: 2, n: 3, c: 1, p: 0, q: 1, a: 1, src: "P23-8.4 Quick check 1", label: "Quick check 1", text: TXT.qc41, method: ["\\displaystyle\\int_1^2u^3\\,\\mathrm{d}u", "\\dfrac{16-1}{4}"], reason: WHY.sub, methodName: METHN.sub },
  "P23-8.4-QC2-gen": { tab: "sub", form: "qc42", locked: true, p: 0, q: 4, c: 9, b: 4, src: "P23-8.4 Quick check 2", label: "Quick check 2", text: TXT.qc42, reason: WHY.sub, methodName: METHN.sub },
  "P23-8.4-QC3-gen": { tab: "sub", form: "qc43", locked: true, p: 1, q: 4, b: 4, src: "P23-8.4 Quick check 3", label: "Quick check 3", text: TXT.qc43, reason: WHY.sub, methodName: METHN.sub },
  "P23-8.4-PP-9709-31-MJ24-Q8": { tab: "sub", form: "mj24", locked: true, src: "Past paper 9709/31/M/J/24 Q8", label: "Past paper MJ24", text: TXT.mj24, reason: WHY.sub, methodName: METHN.sub },
  "P23-8.4-PP-9709-33-MJ26-Q6": { tab: "sub", form: "mj26", locked: true, src: "Past paper 9709/33/M/J/26 Q6", label: "Past paper MJ26", text: TXT.mj26, reason: WHY.sub, methodName: METHN.sub },
  "P23-8.5-QC1-gen": { tab: "pf", form: "pflin", a: 0, b: 1, c: 1, d: 1, f: 1, g: 2, p: 0, q: 1, src: "P23-8.5 Quick check 1", label: "Quick check 1", text: TXT.qc51, method: ["\\ln(x+1)-\\ln(x+2)", "\\ln2-\\ln3+\\ln2=\\ln\\frac{4}{3}"], reason: WHY.pf, methodName: METHN.pf },
  "P23-8.5-QC2-gen": { tab: "pf", form: "pflin", a: 0, b: 2, c: 1, d: 0, f: 1, g: 2, p: 1, q: 4, src: "P23-8.5 Quick check 2", label: "Quick check 2", text: TXT.qc52, method: ["\\ln x-\\ln(x+2)", "\\ln4-\\ln6+\\ln3=\\ln2"], reason: WHY.pf, methodName: METHN.pf },
  "P23-8.5-QC3-gen": { tab: "pf", form: "pflin", a: 0, b: 2, c: 1, d: -1, f: 1, g: 1, p: 2, q: 3, src: "P23-8.5 Quick check 3", label: "Quick check 3", text: TXT.qc53, method: ["\\ln(x-1)-\\ln(x+1)", "\\ln\\frac{2}{4}-\\ln\\frac{1}{3}=\\ln\\frac{3}{2}"], reason: WHY.pf, methodName: METHN.pf },
  "P23-8.5-PP-9709-32-ON19-Q8": { tab: "pf", form: "on19", locked: true, p: 1, q: 5, src: "Past paper 9709/32/O/N/19 Q8", label: "Past paper ON19", text: TXT.on19, reason: WHY.pf, methodName: METHN.pf },
  "P23-8.5-PP-9709-33-ON10-Q5": { tab: "pf", form: "on10", locked: true, p: 0, q: 7, src: "Past paper 9709/33/O/N/10 Q5", label: "Past paper ON10", text: TXT.on10, reason: WHY.pf, methodName: METHN.pf },
  "P23-8.6-QC1-gen": { tab: "parts", form: "xe", k: 1, p: 0, q: 1, a: 1, src: "P23-8.6 Quick check 1", label: "Quick check 1", text: TXT.qc61, method: ["(x-1)\\mathrm{e}^x", "0-(-1)"], reason: WHY.parts, methodName: METHN.parts },
  "P23-8.6-QC2-gen": { tab: "parts", form: "xln", p: 1, q: 2, b: 2, src: "P23-8.6 Quick check 2", label: "Quick check 2", text: TXT.qc62, method: ["\\dfrac{1}{2}x^2\\ln x-\\dfrac{1}{4}x^2", "2\\ln2-1+\\dfrac{1}{4}"], reason: WHY.parts, methodName: METHN.parts },
  "P23-8.6-QC3-gen": { tab: "parts", form: "xe", k: -2, p: 0, q: 1, a: 1, src: "P23-8.6 Quick check 3", label: "Quick check 3", text: TXT.qc63, method: ["-\\dfrac{x}{2}\\mathrm{e}^{-2x}-\\dfrac{1}{4}\\mathrm{e}^{-2x}", "-\\dfrac{3}{4}\\mathrm{e}^{-2}+\\dfrac{1}{4}"], reason: WHY.parts, methodName: METHN.parts },
  "P23-8.6-PP-9709-32-MJ21-Q4": { tab: "parts", form: "mj21", locked: true, p: 0, q: 2, src: "Past paper 9709/32/M/J/21 Q4", label: "Past paper MJ21", text: TXT.mj21, reason: WHY.parts, methodName: METHN.parts },
  "P23-8.6-PP-9709-33-MJ20-Q2": { tab: "parts", form: "mj20e", locked: true, p: 0, q: 1, src: "Past paper 9709/33/M/J/20 Q2", label: "Past paper MJ20", text: TXT.mj20e, reason: WHY.parts, methodName: METHN.parts },
  "P23-8.7-QC1-gen": { tab: "rec", form: "qc71", locked: true, n: 3, p: 0, q: "pi/2", src: "P23-8.7 Quick check 1", label: "Quick check 1", text: TXT.qc71, reason: WHY.sub, methodName: METHN.sub },
  "P23-8.7-QC2-gen": { tab: "rec", form: "qc72", locked: true, p: 0, q: 3, a: 3, src: "P23-8.7 Quick check 2", label: "Quick check 2", text: TXT.qc72, reason: WHY.pf, methodName: METHN.pf },
  "P23-8.7-QC3-gen": { tab: "parts", form: "qc73", locked: true, p: 1, q: 2, b: 2, src: "P23-8.7 Quick check 3", label: "Quick check 3", text: TXT.qc73, reason: WHY.parts, methodName: METHN.parts },
  "P23-8.7-PP-9709-32-ON20-Q9": { tab: "pf", form: "on20", locked: true, p: 0, q: 2, src: "Past paper 9709/32/O/N/20 Q9", label: "Past paper ON20", text: TXT.on20, reason: WHY.pf, methodName: METHN.pf },
  "P23-8.7-PP-9709-33-MJ23-Q7": { tab: "sub", form: "mj23", locked: true, src: "Past paper 9709/33/M/J/23 Q7", label: "Past paper MJ23", text: TXT.mj23, reason: WHY.sub, methodName: METHN.sub }
};
var QUESTIONS = {
  "P23-8.1": ["P23-8.1-QC1-gen", "P23-8.1-QC2-gen", "P23-8.1-QC3-gen", "P23-8.1-PP-9709-33-MJ20-Q4"],
  "P23-8.2": ["P23-8.2-QC1-gen", "P23-8.2-QC2-gen", "P23-8.2-QC3-gen", "P23-8.2-PP-9709-33-ON24-Q9", "P23-8.2-PP-9709-33-ON22-Q11"],
  "P23-8.3": ["P23-8.3-QC1-gen", "P23-8.3-QC2-gen", "P23-8.3-QC3-gen", "P23-8.3-PP-9709-32-MJ18-Q4", "P23-8.3-PP-9709-32-ON18-Q7"],
  "P23-8.4": ["P23-8.4-QC1-gen", "P23-8.4-QC2-gen", "P23-8.4-QC3-gen", "P23-8.4-PP-9709-31-MJ24-Q8", "P23-8.4-PP-9709-33-MJ26-Q6"],
  "P23-8.5": ["P23-8.5-QC1-gen", "P23-8.5-QC2-gen", "P23-8.5-QC3-gen", "P23-8.5-PP-9709-32-ON19-Q8", "P23-8.5-PP-9709-33-ON10-Q5"],
  "P23-8.6": ["P23-8.6-QC1-gen", "P23-8.6-QC2-gen", "P23-8.6-QC3-gen", "P23-8.6-PP-9709-32-MJ21-Q4", "P23-8.6-PP-9709-33-MJ20-Q2"],
  "P23-8.7": ["P23-8.7-QC1-gen", "P23-8.7-QC2-gen", "P23-8.7-QC3-gen", "P23-8.7-PP-9709-32-ON20-Q9", "P23-8.7-PP-9709-33-MJ23-Q7"]
};

var api = {
  solve: solve, formatSf3: formatSf3, toQ: toQ, parseLim: parseLim, splitRows: splitRows, atanPi: atanPi, kLn: kLn,
  yAt: yAt, fAt: fAt, FAt: FAt, captionOf: captionOf,
  presets: PRESETS, show: SHOW, questions: QUESTIONS, locked: LOCKED, txt: TXT, Q: Q, why: WHY, methn: METHN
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
  var cs = box && root.getComputedStyle ? root.getComputedStyle(box) : null;
  var pad = cs ? (parseFloat(cs.paddingLeft) || 0) + (parseFloat(cs.paddingRight) || 0) : 0;
  var room = Math.max(0, (box.clientWidth || 0) - pad);
  if (!room && line) {
    var ls = root.getComputedStyle ? root.getComputedStyle(line) : null;
    var lpad = ls ? (parseFloat(ls.paddingLeft) || 0) + (parseFloat(ls.paddingRight) || 0) : 0;
    room = Math.max(0, (line.clientWidth || 0) - lpad);
  }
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
  var gen = (formula._layGen = (formula._layGen || 0) + 1);
  var levels = meth.map(function () { return 0; });
  var mixed = meth.map(function () { return false; });
  function pass() {
    if (formula._layGen !== gen) return Promise.resolve();
    fillMethod(formula, meth, levels, mixed);
    return jax(formula).then(function () {
      if (formula._layGen !== gen) return;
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
      if (formula._layGen !== gen) return;
      fitMath(formula.closest("[data-widget]") || formula);
      formula.setAttribute("data-laid", "1");
    });
  }
  return pass();
}
function fitMath(node) {
  if (!node || !node.querySelectorAll) return;
  var steps = ["9"];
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
  var extra = /P23-8\.[4567]/.test(sec);
  var recPick = sec === "P23-8.7";
  var startTab = sec === "P23-8.1" ? "diff" : sec === "P23-8.4" ? "sub" : sec === "P23-8.5" ? "pf" : sec === "P23-8.6" ? "parts" : "rec";
  function blank(tab, form) {
    return { tab: tab, form: form, k: "1", n: "3", a: "0", b: "2", c: "1", d: "1", f: "1", g: "3", m: "1", p: "", q: "", tanB: "pi/3", src: "", quote: "", example: null, edited: false, locked: false, method: null, reason: null, methodName: null };
  }
  var diff = { form: "kx", k: "3", a: "3", c: "", src: "", quote: "", example: null, edited: false, locked: false, method: null, reason: null, methodName: null };
  var rec = { form: "atan", c: "1", b: "3", m: "1", a: "2", p: "", q: "", tanB: "pi/3", k: "1", n: "3", d: "1", f: "1", g: "3", src: "", quote: "", example: null, edited: false, locked: false, method: null, reason: null, methodName: null };
  var sub = blank("sub", "subpow");
  var pf = blank("pf", "pflin");
  var parts = blank("parts", "xe");
  var state = { tab: startTab };
  function cur() {
    if (state.tab === "diff") return diff;
    if (state.tab === "sub") return sub;
    if (state.tab === "pf") return pf;
    if (state.tab === "parts") return parts;
    return rec;
  }
  function slotOf(tab) {
    if (tab === "diff") return diff;
    if (tab === "sub") return sub;
    if (tab === "pf") return pf;
    if (tab === "parts") return parts;
    return rec;
  }
  function seedPreset(tab) {
    var i, s, p, secs;
    for (i = 0; i < list.length; i++) if (list[i].tab === tab) return list[i];
    secs = ["P23-8.1", "P23-8.2", "P23-8.3", "P23-8.4", "P23-8.5", "P23-8.6", "P23-8.7"];
    for (s = 0; s < secs.length; s++) {
      p = (PRESETS[secs[s]] || []).find(function (x) { return x.tab === tab; });
      if (p) return p;
    }
    return list[0];
  }
  function fillFrom(slot, p) {
    slot.form = p.form;
    slot.locked = !!p.locked;
    slot.src = p.src || "";
    slot.quote = p.text || "";
    slot.example = p;
    slot.edited = false;
    slot.method = p.method && p.method.length ? p.method.slice() : null;
    slot.reason = p.reason || null;
    slot.methodName = p.methodName || null;
    ["k", "n", "a", "b", "c", "d", "f", "g", "m"].forEach(function (key) {
      if (p[key] != null) slot[key] = String(p[key]);
    });
    slot.p = p.p == null ? "" : limShow(p.p);
    slot.q = p.q == null ? "" : limShow(p.q);
    if (p.tanB) slot.tanB = p.tanB;
  }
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
  var tabSub, tabPf, tabParts;
  if (extra) {
    tabSub = btn("Substitution", function () { state.tab = "sub"; render(); }, "Substitution");
    tabPf = btn("Partial fractions", function () { state.tab = "pf"; render(); }, "Partial fractions");
    tabParts = btn("By parts", function () { state.tab = "parts"; render(); }, "By parts");
    tabs.appendChild(tabSub);
    tabs.appendChild(tabPf);
    tabs.appendChild(tabParts);
  }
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
  var why = el("p", "ms-im-why", "");
  var err = el("p", "ms-ch6-err", "");
  var chipsD = el("div", "ms-im-chips");
  chipsD.setAttribute("role", "group");
  chipsD.setAttribute("aria-label", "Differentiate form");
  function markCustom(slot) {
    slot.locked = false;
    slot.edited = true;
    slot.src = "Custom";
    slot.quote = "";
    slot.method = null;
  }
  function whyOf(form) {
    if (form === "subpow" || form === "subwe2" || form === "qc42" || form === "qc43" || form === "mj24" || form === "mj26" || form === "mj23" || form === "sincos" || form === "qc71") return { reason: WHY.sub, methodName: METHN.sub };
    if (form === "pflin" || form === "on19" || form === "on10" || form === "on20" || form === "xox1" || form === "qc72") return { reason: WHY.pf, methodName: METHN.pf };
    if (form === "xe" || form === "xln" || form === "xcos" || form === "x2ln" || form === "mj21" || form === "mj20e" || form === "qc73") return { reason: WHY.parts, methodName: METHN.parts };
    return { reason: null, methodName: null };
  }
  var chipKx = btn("tan\u207b\u00b9(kx)", function () { diff.form = "kx"; markCustom(diff); render(); }, "tan\u207b\u00b9(kx)");
  var chipXoa = btn("tan\u207b\u00b9(x/a)", function () { diff.form = "xoa"; markCustom(diff); render(); }, "tan\u207b\u00b9(x/a)");
  var chipKx2 = btn("tan\u207b\u00b9(kx\u00b2)", function () { diff.form = "kx2"; markCustom(diff); render(); }, "tan\u207b\u00b9(kx\u00b2)");
  [chipKx, chipXoa, chipKx2].forEach(function (c) { c.className = "ms-im-chip"; chipsD.appendChild(c); });
  var chipsR = el("div", "ms-im-chips");
  chipsR.setAttribute("role", "group");
  chipsR.setAttribute("aria-label", "Recognise form");
  function recForm(form) {
    state.tab = "rec";
    rec.form = form;
    markCustom(rec);
    var w = whyOf(form);
    rec.reason = w.reason;
    rec.methodName = w.methodName;
    render();
  }
  var chipAtan = btn("c/(b\u00b2 + m\u00b2x\u00b2)", function () { recForm("atan"); }, "c/(b\u00b2 + m\u00b2x\u00b2)");
  var chipQuad = btn("ax/(x\u00b2 + c)", function () { recForm("quad"); }, "ax/(x\u00b2 + c)");
  var chipCube = btn("ax\u00b2/(x\u00b3 + c)", function () { recForm("cube"); }, "ax\u00b2/(x\u00b3 + c)");
  var chipTan = btn("tan x", function () { recForm("tan"); }, "tan x");
  [chipAtan, chipQuad, chipCube, chipTan].forEach(function (c) { c.className = "ms-im-chip"; chipsR.appendChild(c); });
  var chipRSub, chipRPf, chipRXe, chipRXln;
  if (recPick) {
    chipRSub = btn("kx(x\u00b2 + c)\u207f", function () { recForm("subpow"); }, "kx(x\u00b2 + c)\u207f");
    chipRPf = btn("(ax + b)/((cx + d)(fx + g))", function () { recForm("pflin"); }, "(ax + b)/((cx + d)(fx + g))");
    chipRXe = btn("x e^(kx)", function () { recForm("xe"); }, "x e^(kx)");
    chipRXln = btn("x ln x", function () { recForm("xln"); }, "x ln x");
    [chipRSub, chipRPf, chipRXe, chipRXln].forEach(function (c) { c.className = "ms-im-chip"; chipsR.appendChild(c); });
  }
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
  var nRF = field("n", "n (integer power)", function (inp) { rec.n = inp.value; markCustom(rec); render(); });
  var kRF = field("k", "k (recognise)", function (inp) { rec.k = inp.value; markCustom(rec); render(); });
  var dRF = field("d", "d (first constant)", function (inp) { rec.d = inp.value; markCustom(rec); render(); });
  var fRF = field("f", "f (second x coeff)", function (inp) { rec.f = inp.value; markCustom(rec); render(); });
  var gRF = field("g", "g (second constant)", function (inp) { rec.g = inp.value; markCustom(rec); render(); });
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
  paneR.appendChild(kRF);
  paneR.appendChild(nRF);
  paneR.appendChild(dRF);
  paneR.appendChild(fRF);
  paneR.appendChild(gRF);
  paneR.appendChild(pF);
  paneR.appendChild(qF);
  paneR.appendChild(tanChips);
  var paneS = el("div", "ms-im-sub");
  var chipsS = el("div", "ms-im-chips");
  chipsS.setAttribute("role", "group");
  chipsS.setAttribute("aria-label", "Substitution form");
  var chipSubPow = btn("kx(x\u00b2 + c)\u207f", function () { sub.form = "subpow"; markCustom(sub); sub.reason = WHY.sub; sub.methodName = METHN.sub; render(); }, "kx(x\u00b2 + c)\u207f");
  chipSubPow.className = "ms-im-chip";
  chipsS.appendChild(chipSubPow);
  var kSF = field("k", "k (substitution)", function (inp) { sub.k = inp.value; markCustom(sub); render(); });
  var nSF = field("n", "n (substitution)", function (inp) { sub.n = inp.value; markCustom(sub); render(); });
  var cSF = field("c", "c (substitution)", function (inp) { sub.c = inp.value; markCustom(sub); render(); });
  var pSF = field("lower limit p", "lower limit p (substitution)", function (inp) { sub.p = inp.value; markCustom(sub); render(); });
  var qSF = field("upper limit q", "upper limit q (substitution)", function (inp) { sub.q = inp.value; markCustom(sub); render(); });
  [chipsS, kSF, nSF, cSF, pSF, qSF].forEach(function (n) { paneS.appendChild(n); });
  var paneP = el("div", "ms-im-pf");
  var chipsP = el("div", "ms-im-chips");
  chipsP.setAttribute("role", "group");
  chipsP.setAttribute("aria-label", "Partial fractions form");
  var chipPfLin = btn("(ax + b)/((cx + d)(fx + g))", function () { pf.form = "pflin"; markCustom(pf); pf.reason = WHY.pf; pf.methodName = METHN.pf; render(); }, "(ax + b)/((cx + d)(fx + g))");
  chipPfLin.className = "ms-im-chip";
  chipsP.appendChild(chipPfLin);
  var aPF = field("a", "a (partial fractions)", function (inp) { pf.a = inp.value; markCustom(pf); render(); });
  var bPF = field("b", "b (partial fractions)", function (inp) { pf.b = inp.value; markCustom(pf); render(); });
  var cPF = field("c", "c (partial fractions)", function (inp) { pf.c = inp.value; markCustom(pf); render(); });
  var dPF = field("d", "d (partial fractions)", function (inp) { pf.d = inp.value; markCustom(pf); render(); });
  var fPF = field("f", "f (partial fractions)", function (inp) { pf.f = inp.value; markCustom(pf); render(); });
  var gPF = field("g", "g (partial fractions)", function (inp) { pf.g = inp.value; markCustom(pf); render(); });
  var pPF = field("lower limit p", "lower limit p (partial fractions)", function (inp) { pf.p = inp.value; markCustom(pf); render(); });
  var qPF = field("upper limit q", "upper limit q (partial fractions)", function (inp) { pf.q = inp.value; markCustom(pf); render(); });
  [chipsP, aPF, bPF, cPF, dPF, fPF, gPF, pPF, qPF].forEach(function (n) { paneP.appendChild(n); });
  var paneB = el("div", "ms-im-parts");
  var chipsB = el("div", "ms-im-chips");
  chipsB.setAttribute("role", "group");
  chipsB.setAttribute("aria-label", "By parts form");
  var chipXe = btn("x e^(kx)", function () { parts.form = "xe"; markCustom(parts); parts.reason = WHY.parts; parts.methodName = METHN.parts; render(); }, "x e^(kx)");
  var chipXln = btn("x ln x", function () { parts.form = "xln"; markCustom(parts); parts.reason = WHY.parts; parts.methodName = METHN.parts; render(); }, "x ln x");
  [chipXe, chipXln].forEach(function (c) { c.className = "ms-im-chip"; chipsB.appendChild(c); });
  var kBF = field("k", "k (by parts)", function (inp) { parts.k = inp.value; markCustom(parts); render(); });
  var pBF = field("lower limit p", "lower limit p (by parts)", function (inp) { parts.p = inp.value; markCustom(parts); render(); });
  var qBF = field("upper limit q", "upper limit q (by parts)", function (inp) { parts.q = inp.value; markCustom(parts); render(); });
  [chipsB, kBF, pBF, qBF].forEach(function (n) { paneB.appendChild(n); });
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
  [pres, editedLab, reset, src, quote, why, paneD, paneR, paneS, paneP, paneB, err].forEach(function (n) { ctl.appendChild(n); });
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
    var s = cur();
    var spec = {
      tab: state.tab,
      form: s.form,
      k: s.k,
      n: s.n,
      a: s.a,
      b: s.b,
      c: s.c,
      d: s.d,
      f: s.f,
      g: s.g,
      m: s.m,
      tanB: s.tanB,
      locked: s.locked,
      method: s.edited ? null : s.method,
      reason: s.reason,
      methodName: s.methodName
    };
    if (state.tab === "diff") {
      spec.c = s.c === "" ? null : s.c;
      spec.p = null;
      spec.q = null;
      return spec;
    }
    spec.p = s.form === "tan" || s.p === "" ? null : s.p;
    spec.q = s.form === "tan" || s.q === "" ? null : s.q;
    if (s.c === "" && (s.form === "atan" || s.form === "quad" || s.form === "cube")) spec.c = s.c;
    return spec;
  }
  function apply(p) {
    state.tab = p.tab || startTab;
    var slot = extra ? slotOf(p.tab || startTab) : (p.tab === "rec" ? rec : diff);
    if (slot === diff) {
      slot.form = p.form;
      slot.locked = !!p.locked;
      slot.src = p.src || "";
      slot.quote = p.text || "";
      slot.example = p;
      slot.edited = false;
      slot.method = p.method || null;
      slot.reason = p.reason || null;
      slot.methodName = p.methodName || null;
      if (p.k != null) slot.k = String(p.k);
      if (p.a != null) slot.a = String(p.a);
      slot.c = p.c == null ? "" : String(p.c);
    } else if (!extra && slot === rec) {
      slot.form = p.form;
      slot.locked = !!p.locked;
      slot.src = p.src || "";
      slot.quote = p.text || "";
      slot.example = p;
      slot.edited = false;
      slot.method = p.method || null;
      slot.reason = p.reason || null;
      slot.methodName = p.methodName || null;
      if (p.c != null) slot.c = String(p.c);
      if (p.b != null) slot.b = String(p.b);
      if (p.m != null) slot.m = String(p.m);
      if (p.a != null) slot.a = String(p.a);
      slot.p = p.p == null ? "" : limShow(p.p);
      slot.q = p.q == null ? "" : limShow(p.q);
      if (p.tanB) slot.tanB = p.tanB;
    } else fillFrom(slot, p);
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
    if (LOCKED[form] && LOCKED[form].range) return LOCKED[form].range.slice();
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
    var shadeOn = spec.tab !== "diff" && spec.form !== "we183" && spec.form !== "on18" && spec.form !== "xcos" && spec.form !== "sincos" && ((spec.p != null && spec.p !== "" && spec.q != null && spec.q !== "") || spec.form === "tan" || spec.form === "on24" || spec.form === "on22" || spec.form === "mj18" || (LOCKED[spec.form] && LOCKED[spec.form].range && LOCKED[spec.form].val != null));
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
  function setDis(wrap, on) { if (wrap && wrap._inp) wrap._inp.disabled = !!on; }
  function render() {
    tabDiff.setAttribute("aria-pressed", state.tab === "diff" ? "true" : "false");
    tabRec.setAttribute("aria-pressed", state.tab === "rec" ? "true" : "false");
    paneD.hidden = state.tab !== "diff";
    paneR.hidden = state.tab !== "rec";
    paneS.hidden = !extra || state.tab !== "sub";
    paneP.hidden = !extra || state.tab !== "pf";
    paneB.hidden = !extra || state.tab !== "parts";
    if (extra) {
      tabSub.setAttribute("aria-pressed", state.tab === "sub" ? "true" : "false");
      tabPf.setAttribute("aria-pressed", state.tab === "pf" ? "true" : "false");
      tabParts.setAttribute("aria-pressed", state.tab === "parts" ? "true" : "false");
    }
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
    var recFam = rForm === "subpow" || rForm === "pflin" || rForm === "xe" || rForm === "xln";
    var atanOn = rForm === "atan", logOn = rForm === "quad" || rForm === "cube", tanOn = rForm === "tan";
    cRF.hidden = !(atanOn || logOn || rForm === "subpow" || rForm === "pflin");
    bF.hidden = !(atanOn || rForm === "pflin");
    mF.hidden = !atanOn;
    aRF.hidden = !(logOn || rForm === "pflin");
    kRF.hidden = !(recPick && (rForm === "subpow" || rForm === "xe"));
    nRF.hidden = !(recPick && rForm === "subpow");
    dRF.hidden = !(recPick && rForm === "pflin");
    fRF.hidden = !(recPick && rForm === "pflin");
    gRF.hidden = !(recPick && rForm === "pflin");
    pF.hidden = tanOn;
    qF.hidden = tanOn;
    tanChips.hidden = !tanOn;
    if (recPick) {
      chipRSub.setAttribute("aria-pressed", rForm === "subpow" ? "true" : "false");
      chipRPf.setAttribute("aria-pressed", rForm === "pflin" ? "true" : "false");
      chipRXe.setAttribute("aria-pressed", rForm === "xe" ? "true" : "false");
      chipRXln.setAttribute("aria-pressed", rForm === "xln" ? "true" : "false");
    }
    [chipKx, chipXoa, chipKx2].forEach(function (b) { b.disabled = roD; });
    [chipAtan, chipQuad, chipCube, chipTan, t6, t4, t3].forEach(function (b) { b.disabled = roR; });
    if (recPick) [chipRSub, chipRPf, chipRXe, chipRXln].forEach(function (b) { b.disabled = false; });
    kF._inp.disabled = roD;
    aDF._inp.disabled = roD;
    cDF._inp.disabled = roD;
    cRF._inp.disabled = roR;
    bF._inp.disabled = roR;
    mF._inp.disabled = roR;
    aRF._inp.disabled = roR;
    pF._inp.disabled = roR;
    qF._inp.disabled = roR;
    kRF._inp.disabled = roR;
    nRF._inp.disabled = roR;
    dRF._inp.disabled = roR;
    fRF._inp.disabled = roR;
    gRF._inp.disabled = roR;
    var roS = !!sub.locked, roPf = !!pf.locked, roB = !!parts.locked;
    chipSubPow.setAttribute("aria-pressed", sub.form === "subpow" ? "true" : "false");
    chipPfLin.setAttribute("aria-pressed", pf.form === "pflin" ? "true" : "false");
    chipXe.setAttribute("aria-pressed", parts.form === "xe" ? "true" : "false");
    chipXln.setAttribute("aria-pressed", parts.form === "xln" ? "true" : "false");
    chipSubPow.disabled = extra ? false : roS;
    chipPfLin.disabled = extra ? false : roPf;
    chipXe.disabled = extra ? false : roB;
    chipXln.disabled = extra ? false : roB;
    setDis(kSF, roS); setDis(nSF, roS); setDis(cSF, roS); setDis(pSF, roS); setDis(qSF, roS);
    setDis(aPF, roPf); setDis(bPF, roPf); setDis(cPF, roPf); setDis(dPF, roPf); setDis(fPF, roPf); setDis(gPF, roPf); setDis(pPF, roPf); setDis(qPF, roPf);
    setDis(kBF, roB); setDis(pBF, roB); setDis(qBF, roB);
    kBF.hidden = parts.form !== "xe";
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
    setIfFree(kRF._inp, rec.k);
    setIfFree(nRF._inp, rec.n);
    setIfFree(dRF._inp, rec.d);
    setIfFree(fRF._inp, rec.f);
    setIfFree(gRF._inp, rec.g);
    setIfFree(kSF._inp, sub.k);
    setIfFree(nSF._inp, sub.n);
    setIfFree(cSF._inp, sub.c);
    setIfFree(pSF._inp, sub.p);
    setIfFree(qSF._inp, sub.q);
    setIfFree(aPF._inp, pf.a);
    setIfFree(bPF._inp, pf.b);
    setIfFree(cPF._inp, pf.c);
    setIfFree(dPF._inp, pf.d);
    setIfFree(fPF._inp, pf.f);
    setIfFree(gPF._inp, pf.g);
    setIfFree(pPF._inp, pf.p);
    setIfFree(qPF._inp, pf.q);
    setIfFree(kBF._inp, parts.k);
    setIfFree(pBF._inp, parts.p);
    setIfFree(qBF._inp, parts.q);
    var spec = specNow();
    var m = solve(spec);
    err.textContent = m.error || "";
    err.hidden = !m.error;
    note.textContent = captionOf(spec, m);
    if (note.textContent.indexOf("\\(") >= 0) jax(note);
    if (m && m.methodName && m.reason) {
      why.hidden = false;
      why.textContent = m.methodName + ". " + m.reason;
      jax(why);
    } else {
      why.textContent = "";
      why.hidden = true;
    }
    formula.textContent = "";
    var meth = (m && m.method) || [];
    formula.setAttribute("data-method", meth.join("|"));
    formula.setAttribute("data-laid", "0");
    formula._meth = meth;
    var sumRows = [];
    if (m && !m.error && m.exact) {
      sumRows.push(m.exact);
      if (m.sf && String(m.exact).indexOf(m.sf) < 0) sumRows.push("\\approx " + m.sf);
    }
    sum.textContent = "";
    sum.setAttribute("data-method", sumRows.join("|"));
    sum.setAttribute("data-laid", "0");
    sum._meth = sumRows;
    laying = true;
    layoutMethod(formula, meth).then(function () {
      return layoutMethod(sum, sumRows);
    }).then(function () {
      laying = false;
      lastW = Math.round(host.getBoundingClientRect().width);
      host.setAttribute("data-laid-present", host.getAttribute("data-present") || "0");
      fitMath(host);
    }, function () { laying = false; });
    setView(spec, m);
    var slot = cur();
    host.setAttribute("data-ready", "1");
    host.setAttribute("data-tab", state.tab);
    host.setAttribute("data-form", spec.form || "");
    host.setAttribute("data-source", slot.src || "");
    host.setAttribute("data-edited", slot.edited ? "1" : "0");
    host.setAttribute("data-readonly", spec.locked ? "1" : "0");
    host.setAttribute("data-answer", m && m.answer ? String(m.answer) : "");
    host.setAttribute("data-exact", m && m.exact ? String(m.exact) : "");
    host.setAttribute("data-sf", m && m.sf ? m.sf : "");
    host.setAttribute("data-k", m && m.k ? String(m.k) : "");
    host.setAttribute("data-grad", m && m.grad ? m.grad : "");
    host.setAttribute("data-err", m.error || "");
    host.setAttribute("data-caption", note.textContent || "");
    host.setAttribute("data-quote", quote.textContent || "");
    host.setAttribute("data-method-name", m && m.methodName ? m.methodName : "");
    host.setAttribute("data-reason", m && m.reason ? m.reason : "");
    host.setAttribute("data-n", slot.n != null ? String(slot.n) : "");
    host.setAttribute("data-c", state.tab === "diff" ? String(diff.c) : String(slot.c != null ? slot.c : rec.c));
    host.setAttribute("data-a", state.tab === "diff" ? String(diff.a) : String(slot.a != null ? slot.a : rec.a));
    host.setAttribute("data-b", String(slot.b != null ? slot.b : rec.b));
    host.setAttribute("data-m", String(rec.m));
    host.setAttribute("data-p", String(slot.p != null ? slot.p : rec.p));
    host.setAttribute("data-q", String(slot.q != null ? slot.q : rec.q));
    host.setAttribute("data-tanb", rec.tanB || "");
    host.setAttribute("data-kk", extra && state.tab !== "diff" ? String(slot.k || "") : String(diff.k));
    host.setAttribute("data-d", String(slot.d || ""));
    host.setAttribute("data-f", String(slot.f || ""));
    host.setAttribute("data-g", String(slot.g || ""));
  }
  var laying = false, lastW = 0;
  function kick() {
    if (extra) {
      ["diff", "rec", "sub", "pf", "parts"].forEach(function (tab) {
        if (tab === startTab) return;
        fillFrom(slotOf(tab), seedPreset(tab));
      });
    }
    apply(list[0]);
  }
  if (extra && !pfApi()) {
    var waits = 0;
    var tw = setInterval(function () {
      waits++;
      if (pfApi() || waits > 100) { clearInterval(tw); kick(); }
    }, 30);
  } else kick();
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
    if (sum) sum.setAttribute("data-laid", "0");
    layoutMethod(formula, formula._meth).then(function () {
      return layoutMethod(sum, sum._meth || []);
    }).then(function () {
      laying = false;
      fitMath(host);
      if (note.textContent.indexOf("\\(") >= 0) jax(note);
      if (!why.hidden && why.textContent) jax(why);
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

function ensurePf() {
  if (pfApi() || typeof document === "undefined") return;
  if (document.querySelector('script[data-im-pf="1"]')) return;
  var found = document.querySelector('script[src*="widget-kinds-integmethods.js"]');
  var s = document.createElement("script");
  s.src = found && found.src ? found.src.replace(/widget-kinds-integmethods\.js.*$/, "widget-kinds-pf.js") : "assets/widget-kinds-pf.js";
  s.async = false;
  s.setAttribute("data-im-pf", "1");
  document.head.appendChild(s);
}
function register() {
  if (!root.msWidget || !root.msWidget.kinds) { setTimeout(register, 30); return; }
  ensurePf();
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
