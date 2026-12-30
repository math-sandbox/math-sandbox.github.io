(function (root) {
"use strict";
var E = root.msExact;
if (!E && typeof require === "function") E = require("./widget-exact.js");
var Q = E.Q, ZERO = Q.make(0), ONE = Q.make(1);
var MISTAKE = "Finding a sum to infinity when the common ratio is not between \u22121 and 1";
var MISTAKE_TEX = "\\text{Finding a sum to infinity when the common ratio is not between }-1\\text{ and }1";
var D0MSG = "d = 0 gives a constant sequence, rejected";

function qTex(q) { return q ? Q.tex(q) : ""; }
function qStr(q) { return q ? Q.str(q) : ""; }
function absLt1(r) {
  if (!r) return false;
  var n = r[0] < 0n ? -r[0] : r[0];
  return n < r[1];
}
function decNice(q) {
  if (!q || Q.cmp(q, ZERO) <= 0) return null;
  var v = Number(q[0]) / Number(q[1]);
  if (!isFinite(v)) return null;
  var s = String(v);
  if (s.length > 8) return null;
  var back = Q.parse(s);
  return back && Q.eq(back, q) ? s : null;
}
function shownR(r) { return decNice(r) || qTex(r); }
function intQ(q) { return q && q[1] === 1n; }
function rLine(u1, u2, r) {
  var rest = shownR(r);
  if (intQ(u1) && intQ(u2) && !Q.is0(u1)) {
    var raw = Q.cmp(u1, ZERO) < 0
      ? "\\dfrac{" + u2[0].toString() + "}{\\left(" + u1[0].toString() + "\\right)}"
      : "\\dfrac{" + u2[0].toString() + "}{" + u1[0].toString() + "}";
    if (raw !== rest) return "r=" + raw + "=" + rest;
  }
  return "r=" + rest;
}
function timesQ(q) {
  if (!q) return "\\times 0";
  return Q.cmp(q, ZERO) < 0 ? "\\times(" + qTex(q) + ")" : "\\times" + qTex(q);
}
function hugeQ(q) {
  if (!q) return false;
  var n = (q[0] < 0n ? -q[0] : q[0]).toString();
  return n.length > 6 || q[1].toString().length > 6;
}
function sci3(q) {
  if (!q) return "";
  var v = Number(q[0]) / Number(q[1]);
  if (!isFinite(v)) return qTex(q);
  if (v === 0) return "0";
  var sign = v < 0 ? "-" : "";
  var a = Math.abs(v);
  var exp = Math.floor(Math.log(a) / Math.LN10);
  var mant = a / Math.pow(10, exp);
  var m = Number(mant.toPrecision(3));
  if (m >= 10) { m = Number((m / 10).toPrecision(3)); exp += 1; }
  if (exp === 0) return sign + String(m);
  return "\\approx " + sign + String(m) + "\\times 10^{" + exp + "}";
}
function sumTex(q) { return hugeQ(q) ? sci3(q) : qTex(q); }
function tableVal(q) {
  if (!q) return "";
  var exact = qStr(q);
  var compact = exact.charAt(0) === "-" ? exact.slice(1) : exact;
  if (!hugeQ(q) && compact.length <= 8) return exact.replace("-", "\u2212");
  var v = Number(q[0]) / Number(q[1]);
  if (!isFinite(v)) return exact.replace("-", "\u2212");
  var s = String(Number(v.toPrecision(3)));
  return s.replace("-", "\u2212");
}
function timesPow(r, p) {
  if (p === 1) return timesQ(r);
  if (!intQ(r) || Q.cmp(r, ZERO) < 0) return "\\times\\left(" + qTex(r) + "\\right)^{" + p + "}";
  return "\\times" + qTex(r) + "^{" + p + "}";
}
function biPow(b, e) {
  var r = 1n, i;
  for (i = 0; i < e; i++) r *= b;
  return r;
}
function clearedSn(n, a, r) {
  var A = a[0], B = a[1], P = r[0], Qd = r[1];
  var num = A * (biPow(Qd, n) - biPow(P, n));
  var den = B * biPow(Qd, n - 1) * (Qd - P);
  if (den < 0n) { num = -num; den = -den; }
  return { num: num.toString(), den: den.toString() };
}
function innerR(r) {
  var nice = decNice(r);
  if (nice) return nice;
  if (intQ(r)) return qTex(r);
  var neg = Q.cmp(r, ZERO) < 0;
  var n = (neg ? -r[0] : r[0]).toString(), d = r[1].toString();
  return (neg ? "-" : "") + "\\frac{" + n + "}{" + d + "}";
}
function compactQ(q) {
  if (!q) return "0";
  if (intQ(q)) return qTex(q);
  return innerR(q);
}
function unApLine(n, a, d) {
  var nm = n - 1, un = Q.add(a, Q.mul(Q.make(nm), d));
  return "u_{" + n + "}=" + qTex(a) + "+" + nm + timesQ(d) + "=" + qTex(un);
}
function snApLine(n, a, d) {
  var twoA = Q.mul(Q.make(2), a), nm = n - 1, inner = Q.add(twoA, Q.mul(Q.make(nm), d));
  var sn = Q.div(Q.mul(Q.make(n), inner), Q.make(2));
  return "S_{" + n + "}=\\dfrac{" + n + "}{2}(" + qTex(twoA) + "+" + nm + timesQ(d) + ")=" + qTex(sn);
}
function gpUnLine(n, a, r) {
  var p = n - 1, un = Q.mul(a, Q.pow(r, p));
  var core = qTex(a) + timesPow(r, p);
  return "u_{" + n + "}=" + core + "=" + qTex(un);
}
function n0Of(a, d) {
  if (!d || Q.is0(d)) return null;
  var n = Q.sub(ONE, Q.div(Q.mul(Q.make(2), a), d));
  if (!n || n[1] !== 1n || n[0] <= 0n) return null;
  return n;
}
function gpUn(a, r, n) { return Q.mul(a, Q.pow(r, n - 1)); }
function gpSn(a, r, n) {
  if (Q.eq(r, ONE)) return Q.mul(a, Q.make(n));
  var rn = Q.pow(r, n);
  return Q.div(Q.mul(a, Q.sub(ONE, rn)), Q.sub(ONE, r));
}
function gpSinf(a, r) {
  if (!absLt1(r)) return null;
  var den = Q.sub(ONE, r);
  return den && !Q.is0(den) ? Q.div(a, den) : null;
}
function sinfLines(a, r, sinf) {
  var ir = innerR(r);
  var den = Q.cmp(r, ZERO) < 0 ? "1-\\left(" + ir + "\\right)" : "1-" + ir;
  var subst = "S_\\infty=\\dfrac{" + compactQ(a) + "}{" + den + "}";
  var val = qTex(sinf);
  if (subst.length + val.length < 52) return [subst + "=" + val];
  return [subst, "=" + val];
}
function gpSnLines(n, a, r, sn) {
  if (Q.eq(r, ONE)) return ["S_{" + n + "}=" + n + timesQ(a) + "=" + qTex(sn)];
  var cl = clearedSn(n, a, r);
  var subst = "S_{" + n + "}=\\dfrac{a(1-r^{" + n + "})}{1-r}=\\dfrac{" + cl.num + "}{" + cl.den + "}";
  return [subst, "=" + qTex(sn)];
}
function gpSnLine(n, a, r, sn) { return gpSnLines(n, a, r, sn).join(" "); }
function termsOf(kind, a, k, n) {
  var out = [], i;
  for (i = 0; i < n; i++) out.push(kind === "gp" ? Q.mul(a, Q.pow(k, i)) : Q.add(a, Q.mul(Q.make(i), k)));
  return out;
}
function push(method, tags, tag, tex) { method.push(tex); tags.push(tag); }
function posInt(s) {
  var t = String(s == null ? "" : s).trim();
  if (!t) return { err: "Positions must be whole numbers from 1 to 20." };
  if (!/^[1-9]\d*$/.test(t)) return { err: "Positions must be whole numbers from 1 to 20." };
  var v = Number(t);
  if (v < 1 || v > 20) return { err: "Positions must be whole numbers from 1 to 20." };
  return { v: v };
}

function solveSame(spec) {
  var u1 = spec.u1, u2 = spec.u2, n = spec.n | 0, target = spec.target || "sinf";
  if (!u1 || !u2) return { error: "Enter the first two terms.", method: [] };
  if (n < 2 || n > 20) return { error: "n is from 2 to 20.", method: [] };
  var method = [], tags = [];
  var d = Q.sub(u2, u1);
  var unA = Q.add(u1, Q.mul(Q.make(n - 1), d));
  var snA = Q.div(Q.mul(Q.make(n), Q.add(Q.mul(Q.make(2), u1), Q.mul(Q.make(n - 1), d))), Q.make(2));
  var n0 = n0Of(u1, d);
  if (Q.is0(u1) && Q.is0(u2)) {
    push(method, tags, "AP", "\\text{every term is 0 so }S_n=0\\text{ for all }n");
    return {
      tab: "same", allZero: true, u1: u1, u2: u2, n: n, target: target,
      d: ZERO, dStr: "0", unA: ZERO, snA: ZERO, unG: ZERO, snG: ZERO,
      unStr: "0", snStr: "0", n0Str: "all n",
      gpTerms: termsOf("ap", ZERO, ZERO, n), apTerms: termsOf("ap", ZERO, ZERO, n),
      method: method, tags: tags, answer: target === "n0" ? "all n" : "0"
    };
  }
  if (Q.is0(u1)) {
    push(method, tags, "GP", "u_1=0");
    push(method, tags, "GP", "\\text{common ratio is not defined}");
    push(method, tags, "AP", "d=" + qTex(d));
    if (target === "un") push(method, tags, "AP", unApLine(n, u1, d));
    push(method, tags, "AP", snApLine(n, u1, d));
    if (target === "n0") push(method, tags, "AP", n0 ? "n=" + qTex(n0) + "\\text{ (}n=0\\text{ rejected)}" : "\\text{no }n\\text{ with }S_n=0");
    var ans0 = "";
    if (target === "un") ans0 = qStr(unA);
    else if (target === "sn") ans0 = qStr(snA);
    else if (target === "n0") ans0 = n0 ? qStr(n0) : "none";
    else ans0 = "none";
    return {
      tab: "same", gpOff: true, gpMsg: "The first term is 0, so the common ratio is not defined.",
      u1: u1, u2: u2, n: n, target: target, d: d, dStr: qStr(d),
      unA: unA, snA: snA, n0: n0, unStr: qStr(unA), snStr: qStr(snA), n0Str: n0 ? qStr(n0) : "none",
      apTerms: termsOf("ap", u1, d, n), method: method, tags: tags, answer: ans0
    };
  }
  var r = Q.div(u2, u1), rSh = shownR(r);
  var unG = gpUn(u1, r, n), snG = gpSn(u1, r, n), sinf = gpSinf(u1, r);
  push(method, tags, "GP", rLine(u1, u2, r));
  if (sinf) sinfLines(u1, r, sinf).forEach(function (ln) { push(method, tags, "GP", ln); });
  else {
    push(method, tags, "GP", "\\text{no sum to infinity}");
    push(method, tags, "GP", MISTAKE);
  }
  if (target === "un") push(method, tags, "GP", gpUnLine(n, u1, r));
  if (target === "sn") gpSnLines(n, u1, r, snG).forEach(function (ln) { push(method, tags, "GP", ln); });
  push(method, tags, "AP", "d=" + qTex(d));
  if (target === "un") push(method, tags, "AP", unApLine(n, u1, d));
  push(method, tags, "AP", snApLine(n, u1, d));
  if (target === "n0") {
    if (n0) {
      push(method, tags, "AP", "0=\\dfrac{n}{2}(" + qTex(Q.mul(Q.make(2), u1)) + "+(n-1)(" + qTex(d) + "))");
      push(method, tags, "AP", "n=" + qTex(n0) + "\\text{ (}n=0\\text{ rejected)}");
    } else push(method, tags, "AP", "\\text{no }n\\text{ with }S_n=0");
  }
  var answer = "";
  if (target === "sinf") answer = sinf ? qStr(sinf) : "none";
  else if (target === "un") answer = qStr(unA);
  else if (target === "sn") answer = qStr(snA);
  else if (target === "n0") answer = n0 ? qStr(n0) : "none";
  return {
    tab: "same", u1: u1, u2: u2, n: n, target: target, r: r, d: d,
    rStr: qStr(r), rShown: rSh, dStr: qStr(d),
    unA: unA, snA: snA, unG: unG, snG: snG, sinf: sinf, n0: n0,
    sinfStr: sinf ? qStr(sinf) : "none", snStr: qStr(snA), unStr: qStr(unA),
    snGStr: qStr(snG), unGStr: qStr(unG),
    n0Str: n0 ? qStr(n0) : "none",
    gpTerms: termsOf("gp", u1, r, n), apTerms: termsOf("ap", u1, d, n),
    method: method, tags: tags, answer: answer
  };
}

function solveLink(spec) {
  var method = [], tags = [];
  if (spec.iRaw != null || spec.jRaw != null || spec.kRaw != null) {
    var pi = posInt(spec.iRaw != null ? spec.iRaw : spec.i);
    var pj = posInt(spec.jRaw != null ? spec.jRaw : spec.j);
    var pk = posInt(spec.kRaw != null ? spec.kRaw : spec.k);
    if (pi.err) return { error: pi.err, method: [] };
    if (pj.err) return { error: pj.err, method: [] };
    if (pk.err) return { error: pk.err, method: [] };
    spec = { tab: spec.tab, mode: spec.mode, a: spec.a, i: pi.v, j: pj.v, k: pk.v };
  }
  var a = spec.a, i = spec.i | 0, j = spec.j | 0, k = spec.k | 0;
  if (!a) return { error: "Enter the first term a.", method: [] };
  if (i < 1 || j < 1 || k < 1 || i > 20 || j > 20 || k > 20) return { error: "Positions must be whole numbers from 1 to 20.", method: [] };
  if (i === j || j === k || i === k) return { error: "Positions i, j, k must be distinct.", method: [] };
  var I = i - 1, J = j - 1, K = k - 1;
  var Acoef = J * J - I * K;
  var Bq = Q.mul(a, Q.make(2 * J - I - K));
  function termS(shift) {
    if (shift === 0) return qTex(a);
    if (shift === 1) return qTex(a) + "+d";
    return qTex(a) + "+" + shift + "d";
  }
  var t1s = termS(I), t2s = termS(J), t3s = termS(K);
  push(method, tags, "AP", t1s + ",\\ " + t2s + ",\\ " + t3s);
  var rhs = I === 0 ? qTex(a) + "(" + t3s + ")" : "(" + t1s + ")(" + t3s + ")";
  push(method, tags, "GP", "(" + t2s + ")^{2}=" + rhs);
  function d0out() {
    push(method, tags, "GP", "d=0");
    push(method, tags, "GP", "\\text{" + D0MSG + "}");
    return { none: true, rejectD0: true, answer: "none", method: method, tags: tags, tab: "link", mode: "link", a: a, i: i, j: j, k: k, d: ZERO, dStr: "0" };
  }
  if (Acoef === 0) {
    if (Q.is0(Bq)) {
      push(method, tags, "GP", "d\\ne 0");
      push(method, tags, "GP", "\\text{any }d\\ne 0");
      return { error: "Any d ≠ 0 works.", method: method, tags: tags, tab: "link" };
    }
    return d0out();
  }
  var d = Q.div(Q.neg(Bq), Q.make(Acoef));
  var left = (Math.abs(Acoef) === 1 ? (Acoef < 0 ? "-" : "") : String(Acoef)) + "d^{2}";
  var rightN = Q.neg(Bq);
  if (Q.is0(rightN)) push(method, tags, "GP", left + "=0");
  else if (Q.cmp(rightN, ZERO) < 0) push(method, tags, "GP", left + "+" + qTex(Q.neg(rightN)) + "d=0");
  else push(method, tags, "GP", left + "=" + qTex(rightN) + "d");
  if (Q.is0(d)) return d0out();
  push(method, tags, "GP", "d=" + qTex(d) + "\\text{ since }d\\ne 0");
  var t1 = Q.add(a, Q.mul(Q.make(I), d));
  var t2 = Q.add(a, Q.mul(Q.make(J), d));
  var t3 = Q.add(a, Q.mul(Q.make(K), d));
  push(method, tags, "GP", qTex(t1) + ",\\ " + qTex(t2) + ",\\ " + qTex(t3));
  var rr = Q.is0(t1) ? null : Q.div(t2, t1);
  if (rr) push(method, tags, "GP", rLine(t1, t2, rr));
  else push(method, tags, "GP", "\\text{common ratio is not defined}");
  var nVis = Math.max(i, j, k, 3);
  if (nVis > 20) nVis = 20;
  var unA = Q.add(a, Q.mul(Q.make(nVis - 1), d));
  var snA = Q.div(Q.mul(Q.make(nVis), Q.add(Q.mul(Q.make(2), a), Q.mul(Q.make(nVis - 1), d))), Q.make(2));
  var unG = rr && !Q.is0(t1) ? gpUn(t1, rr, nVis) : null;
  var snG = rr && !Q.is0(t1) ? gpSn(t1, rr, nVis) : null;
  return {
    tab: "link", mode: "link", a: a, i: i, j: j, k: k, d: d, r: rr,
    t1: t1, t2: t2, t3: t3,
    dStr: qStr(d), rStr: rr ? qStr(rr) : "",
    unA: unA, snA: snA, unG: unG, snG: snG,
    unStr: qStr(unA), snStr: qStr(snA),
    answer: qStr(d),
    gpTerms: rr && !Q.is0(t1) ? termsOf("gp", t1, rr, nVis) : [t1, t2, t3],
    apTerms: termsOf("ap", a, d, nVis),
    n: nVis, method: method, tags: tags
  };
}

function solveSinfEq(spec) {
  var a = spec.a, d = spec.d, n = spec.n | 0;
  var method = [], tags = [];
  if (!a || !d) return { error: "Enter a and d.", method: [] };
  if (n < 2 || n > 20) return { error: "n is from 2 to 20.", method: [] };
  var sn = Q.div(Q.mul(Q.make(n), Q.add(Q.mul(Q.make(2), a), Q.mul(Q.make(n - 1), d))), Q.make(2));
  push(method, tags, "AP", snApLine(n, a, d));
  if (Q.is0(sn)) {
    push(method, tags, "GP", "\\text{no sum to infinity}");
    var unA0s = Q.add(a, Q.mul(Q.make(n - 1), d));
    return {
      none: true, answer: "none", method: method, tags: tags, tab: "link", mode: "sinfEq",
      a: a, d: d, n: n, sn: sn, snA: sn, unA: unA0s, snStr: qStr(sn), unStr: qStr(unA0s), dStr: qStr(d),
      apTerms: termsOf("ap", a, d, n)
    };
  }
  var oneMinus = Q.div(a, sn), rr = Q.sub(ONE, oneMinus);
  push(method, tags, "GP", "\\dfrac{" + qTex(a) + "}{1-r}=" + qTex(sn));
  if (intQ(a) && intQ(sn) && !(oneMinus[0] === a[0] && oneMinus[1] === sn[0])) {
    push(method, tags, "GP", "1-r=\\dfrac{" + a[0].toString() + "}{" + sn[0].toString() + "}=" + qTex(oneMinus));
  } else push(method, tags, "GP", "1-r=" + qTex(oneMinus));
  var okR = absLt1(rr);
  if (!okR) {
    push(method, tags, "GP", "\\text{no sum to infinity}");
    push(method, tags, "GP", MISTAKE);
    var unA0 = Q.add(a, Q.mul(Q.make(n - 1), d));
    return {
      tab: "link", mode: "sinfEq", a: a, d: d, n: n, r: rr, sn: sn, none: true,
      rStr: qStr(rr), dStr: qStr(d), snStr: qStr(sn), unStr: qStr(unA0),
      unA: unA0, snA: sn, unG: gpUn(a, rr, n), snG: gpSn(a, rr, n),
      answer: "none",
      gpTerms: termsOf("gp", a, rr, n), apTerms: termsOf("ap", a, d, n),
      method: method, tags: tags, noSinf: true
    };
  }
  push(method, tags, "GP", "r=" + qTex(rr));
  var unA = Q.add(a, Q.mul(Q.make(n - 1), d));
  var sinf = gpSinf(a, rr);
  return {
    tab: "link", mode: "sinfEq", a: a, d: d, n: n, r: rr, sn: sn, sinf: sinf,
    rStr: qStr(rr), dStr: qStr(d), snStr: qStr(sn), unStr: qStr(unA),
    unA: unA, snA: sn, unG: gpUn(a, rr, n), snG: gpSn(a, rr, n),
    sinfStr: sinf ? qStr(sinf) : "",
    answer: qStr(rr),
    gpTerms: termsOf("gp", a, rr, n), apTerms: termsOf("ap", a, d, n),
    method: method, tags: tags
  };
}

var ON15_METHOD = [
  "x^{2}-4x=12",
  "(x-6)(x+2)=0",
  "x=-2\\text{ or }x=6",
  "x=-2\\Rightarrow\\text{third term }16",
  "x=6\\Rightarrow\\text{third term }48",
  "r=\\dfrac{x}{4}",
  "\\dfrac{4x}{1-\\dfrac{x}{4}}=8",
  "x=\\dfrac{4}{3},\\ r=\\dfrac{1}{3}",
  "\\text{third term }=\\dfrac{16}{27}"
];
var ON15_TAGS = ["AP", "AP", "AP", "AP", "AP", "GP", "GP", "GP", "GP"];

function solveOn15() {
  return {
    tab: "same", readonly: true, answer: "16/27", third: "16/27",
    xAp: ["-2", "6"], thirdAp: ["16", "48"], r: Q.make(1, 3),
    method: ON15_METHOD.slice(), tags: ON15_TAGS.slice()
  };
}

function solve(spec) {
  spec = spec || {};
  if (spec.readonly || spec.on15) return solveOn15();
  if (spec.tab === "link" || spec.mode === "link" || spec.mode === "sinfEq") {
    if (spec.mode === "sinfEq") return solveSinfEq(spec);
    return solveLink(spec);
  }
  return solveSame(spec);
}

function summary(m) {
  var g = [], a = [];
  if (!m || m.error) return { gp: g, ap: a };
  if (m.rejectD0) {
    var msg = "\\text{" + D0MSG + "}";
    return { gp: [msg], ap: [msg] };
  }
  if (m.readonly) {
    return { gp: ["r=\\dfrac{1}{3}", "\\text{third term }=\\dfrac{16}{27}"], ap: ["x=-2\\Rightarrow 16", "x=6\\Rightarrow 48"] };
  }
  if (m.allZero) {
    var z = "\\text{every term is 0 so }S_n=0\\text{ for all }n";
    return { gp: [z], ap: [z] };
  }
  if (m.gpOff) {
    g.push("\\text{" + m.gpMsg + "}");
    if (m.dStr) a.push("d=" + m.dStr);
    if (m.unStr) a.push("u_{" + m.n + "}=" + m.unStr);
    if (m.snStr) a.push("S_{" + m.n + "}=" + m.snStr);
    return { gp: g, ap: a };
  }
  if (m.tab === "same" && m.r) g.push("r=" + (m.rShown || qTex(m.r)));
  else if (m.t1 && m.r) g.push(rLine(m.t1, m.t2, m.r));
  else if (m.mode === "sinfEq" && m.r && !m.noSinf && !m.none) g.push("r=" + shownR(m.r));
  if (m.sinf) g.push("S_\\infty=" + sumTex(m.sinf));
  else if (m.tab === "same" && m.r) g.push("\\text{no sum to infinity}");
  if (m.t1) g.push(qTex(m.t1) + ",\\ " + qTex(m.t2) + ",\\ " + qTex(m.t3));
  if (m.mode === "sinfEq" && (m.noSinf || m.none)) g.push("\\text{no sum to infinity}");
  if (m.unG != null) g.push("u_{" + m.n + "}=" + sumTex(m.unG));
  if (m.snG != null) g.push("S_{" + m.n + "}=" + sumTex(m.snG));
  if (m.dStr || m.d) a.push("d=" + (m.dStr || qStr(m.d)));
  if (m.unA != null || m.unStr) a.push("u_{" + m.n + "}=" + (m.unA != null ? sumTex(m.unA) : m.unStr));
  if (m.snA != null || m.snStr) a.push("S_{" + (m.n || "") + "}=" + (m.snA != null ? sumTex(m.snA) : m.snStr));
  if (m.n0Str && m.n0Str !== "none") a.push("n\\text{ with }S_n=0\\text{: }" + m.n0Str);
  else if (m.tab === "same" && m.target === "n0" && m.n0Str === "none") a.push("\\text{no }n\\text{ with }S_n=0");
  return { gp: g, ap: a };
}

var TXT = {
  we1: "The first two terms of a progression are 20 and 16. (a) Given that the progression is geometric, find the sum to infinity. (b) Given instead that it is arithmetic, find the sum of the first 10 terms.",
  we2: "The first, second and third terms of a geometric progression are the first, fourth and tenth terms of an arithmetic progression with first term 6 and common difference \\(d\\), where \\(d\\ne 0\\). Find \\(d\\) and the common ratio of the geometric progression.",
  qc1: "The first term of a progression is 18 and the second term is 12. Given that the progression is geometric, find the sum to infinity.",
  qc2: "The first term of a progression is 18 and the second term is 12. Given that the progression is arithmetic, find the sixth term.",
  qc3: "An arithmetic progression has first term 4 and common difference 2. A geometric progression also has first term 4, and its sum to infinity is equal to the sum of the first 4 terms of the arithmetic progression. Find the common ratio of the geometric progression.",
  mj14: "The first term in a progression is 36 and the second term is 32. (i) Given that the progression is geometric, find the sum to infinity. [2] (ii) Given instead that the progression is arithmetic, find the number of terms in the progression if the sum of all the terms is 0. [3]",
  on15: "The first term of a progression is \\(4x\\) and the second term is \\(x^2\\). (i) For the case where the progression is arithmetic with a common difference of 12, find the possible values of \\(x\\) and the corresponding values of the third term. [4] (ii) For the case where the progression is geometric with a sum to infinity of 8, find the third term. [4]"
};

var PRESETS = {
  "P1-6.6": [
    { id: "we1", label: "Worked example 1", src: "P1-6.6 Worked example 1", text: TXT.we1, tab: "same", u1: Q.make(20), u2: Q.make(16), n: 10, target: "sinf" },
    { id: "we2", label: "Worked example 2", src: "P1-6.6 Worked example 2", text: TXT.we2, tab: "link", mode: "link", a: Q.make(6), i: 1, j: 4, k: 10 },
    { id: "qc1", label: "Quick check 1", src: "P1-6.6 Quick check 1", text: TXT.qc1, tab: "same", u1: Q.make(18), u2: Q.make(12), n: 10, target: "sinf" },
    { id: "qc2", label: "Quick check 2", src: "P1-6.6 Quick check 2", text: TXT.qc2, tab: "same", u1: Q.make(18), u2: Q.make(12), n: 6, target: "un" },
    { id: "qc3", label: "Quick check 3", src: "P1-6.6 Quick check 3", text: TXT.qc3, tab: "link", mode: "sinfEq", a: Q.make(4), d: Q.make(2), n: 4 },
    { id: "mj14", label: "Past paper MJ14", src: "Past paper 9709/13/M/J/14 Q2", text: TXT.mj14, tab: "same", u1: Q.make(36), u2: Q.make(32), n: 19, target: "n0" },
    { id: "on15", label: "Past paper ON15", src: "Past paper 9709/11/O/N/15 Q8", text: TXT.on15, tab: "same", readonly: true, on15: true }
  ]
};
var SHOW = {
  "P1-6.6-QC1-gen": { tab: "same", u1: Q.make(18), u2: Q.make(12), n: 10, target: "sinf", src: "P1-6.6 Quick check 1", label: "Quick check 1", text: TXT.qc1 },
  "P1-6.6-QC2-gen": { tab: "same", u1: Q.make(18), u2: Q.make(12), n: 6, target: "un", src: "P1-6.6 Quick check 2", label: "Quick check 2", text: TXT.qc2 },
  "P1-6.6-QC3-gen": { tab: "link", mode: "sinfEq", a: Q.make(4), d: Q.make(2), n: 4, src: "P1-6.6 Quick check 3", label: "Quick check 3", text: TXT.qc3 },
  "P1-6.6-PP-9709-13-MJ14-Q2": { tab: "same", u1: Q.make(36), u2: Q.make(32), n: 19, target: "n0", src: "Past paper 9709/13/M/J/14 Q2", label: "Past paper MJ14", text: TXT.mj14 },
  "P1-6.6-PP-9709-11-ON15-Q8": { tab: "same", readonly: true, on15: true, src: "Past paper 9709/11/O/N/15 Q8", label: "Past paper ON15", text: TXT.on15 }
};
var QUESTIONS = {
  "P1-6.6": ["P1-6.6-QC1-gen", "P1-6.6-QC2-gen", "P1-6.6-QC3-gen", "P1-6.6-PP-9709-13-MJ14-Q2", "P1-6.6-PP-9709-11-ON15-Q8"]
};

var api = {
  solve: solve, solveSame: solveSame, solveLink: solveLink, solveSinfEq: solveSinfEq,
  presets: PRESETS, show: SHOW, questions: QUESTIONS, Q: Q, summary: summary,
  gpUnLine: gpUnLine, gpSnLines: gpSnLines, posInt: posInt, MISTAKE: MISTAKE, MISTAKE_TEX: MISTAKE_TEX, D0MSG: D0MSG,
  absLt1: absLt1, n0Of: n0Of, gpSinf: gpSinf, gpSn: gpSn, gpUn: gpUn, shownR: shownR, rLine: rLine,
  hugeQ: hugeQ, sumTex: sumTex, tableVal: tableVal, sci3: sci3
};
root.msApGpProb = api;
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
  node.querySelectorAll(".ms-agp-tex > mjx-container, .ms-agp-quote > mjx-container, .ms-agp-line > mjx-container, .ms-agp-citem > mjx-container").forEach(function (mjx) {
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
function setIfFree(inp, v) {
  if (root.document.activeElement !== inp) inp.value = v == null ? "" : String(v);
}
function qField(aria) {
  var wrap = el("label", "ms-agp-field");
  wrap.appendChild(el("span", "ms-agp-flab", aria));
  var inp = root.document.createElement("input");
  inp.type = "text";
  inp.inputMode = "decimal";
  inp.autocomplete = "off";
  inp.setAttribute("aria-label", aria);
  wrap.appendChild(inp);
  wrap._inp = inp;
  return wrap;
}
function stepper(aria, onSet) {
  var wrap = el("label", "ms-agp-field");
  wrap.appendChild(el("span", "ms-agp-flab", aria));
  var row = el("div", "ms-agp-step");
  var inp = root.document.createElement("input");
  inp.type = "text";
  inp.inputMode = "numeric";
  inp.autocomplete = "off";
  inp.setAttribute("aria-label", aria);
  var minus = btn("\u2212", function () { onSet("dec", inp); }, aria + " decrease");
  inp.addEventListener("input", function () { onSet("type", inp); });
  var plus = btn("+", function () { onSet("inc", inp); }, aria + " increase");
  row.appendChild(minus);
  row.appendChild(inp);
  row.appendChild(plus);
  wrap.appendChild(row);
  wrap._inp = inp;
  return wrap;
}
function svgEl(tag, attrs, text) {
  var n = root.document.createElementNS("http://www.w3.org/2000/svg", tag);
  Object.keys(attrs || {}).forEach(function (k) { n.setAttribute(k, attrs[k]); });
  if (text != null) n.textContent = text;
  return n;
}
function qIn(s) { return Q.parse(String(s == null ? "" : s).trim()); }

function captionOf(m) {
  if (!m || m.error) return m && m.error ? m.error : "";
  if (m.readonly) return "Symbolic first terms 4x and x squared; read-only worked lines.";
  if (m.tab === "link" && m.mode === "sinfEq") return "GP sum to infinity equals the AP sum of the first " + m.n + " terms.";
  if (m.tab === "link") return "GP terms are AP terms " + m.i + ", " + m.j + " and " + m.k + ".";
  var a = qStr(m.u1), b = qStr(m.u2);
  if (m.target === "n0") return "Same first terms " + a + ", " + b + "; n with AP Sn = 0.";
  if (m.target === "un") return "Same first terms " + a + ", " + b + " as AP and GP; term u" + m.n + ".";
  return "Same first terms " + a + " and " + b + ", shown as a geometric progression and as an arithmetic progression.";
}

function pickIdx(n, bw, fs) {
  function labW(i) { return String(i).length * fs * 0.64; }
  function gapOk(a, b) { return (b - a) * bw - (labW(a) + labW(b)) / 2 >= 4; }
  function fits(idxs) {
    var i;
    for (i = 1; i < idxs.length; i++) if (!gapOk(idxs[i - 1], idxs[i])) return false;
    return true;
  }
  var k, i, idxs;
  for (k = 1; k <= n; k++) {
    idxs = [];
    for (i = 1; i <= n; i += k) idxs.push(i);
    if (idxs[idxs.length - 1] !== n) {
      while (idxs.length > 1 && !gapOk(idxs[idxs.length - 1], n)) idxs.pop();
      if (idxs[idxs.length - 1] !== n) idxs.push(n);
    }
    if (n >= 3 && idxs.length < 3) continue;
    if (fits(idxs)) return idxs;
  }
  if (n >= 3) {
    var mid = Math.max(2, Math.min(n - 1, Math.round((1 + n) / 2)));
    return [1, mid, n];
  }
  return n >= 2 ? [1, n] : [1];
}
function fillTable(box, gp, ap) {
  if (!box) return;
  box.textContent = "";
  var n = Math.max((gp && gp.length) || 0, (ap && ap.length) || 0);
  if (!n) { box.hidden = true; return; }
  box.hidden = false;
  var table = el("table", "ms-agp-tab");
  function addRow(lab, vals, kind, asIndex) {
    var tr = root.document.createElement("tr");
    var th = root.document.createElement("th");
    th.textContent = lab;
    tr.appendChild(th);
    var i, td, q;
    for (i = 0; i < n; i++) {
      td = root.document.createElement("td");
      if (asIndex) {
        td.textContent = String(i + 1);
        td.setAttribute("data-exact", String(i + 1));
      } else {
        q = vals && vals[i];
        td.textContent = q ? tableVal(q) : "";
        td.setAttribute("data-exact", q ? qStr(q) : "");
      }
      td.setAttribute("data-i", String(i + 1));
      if (kind) td.setAttribute("data-kind", kind);
      tr.appendChild(td);
    }
    table.appendChild(tr);
  }
  addRow("n", null, "", true);
  if (ap && ap.length) addRow("AP u\u2099", ap, "ap", false);
  if (gp && gp.length) addRow("GP u\u2099", gp, "gp", false);
  box.appendChild(table);
}
function paintBars(svg, gp, ap, hi) {
  while (svg.firstChild) svg.removeChild(svg.firstChild);
  var host = svg.closest && svg.closest("[data-widget]");
  var present = !!(host && host.getAttribute("data-present") === "1");
  var br = svg.getBoundingClientRect();
  var W = Math.max(160, Math.round(br.width) || 400);
  var H = Math.max(180, Math.round(br.height) || 230);
  svg.setAttribute("viewBox", "0 0 " + W + " " + H);
  svg.setAttribute("preserveAspectRatio", "none");
  function add(tag, attrs, text) { var e = svgEl(tag, attrs, text); svg.appendChild(e); return e; }
  var gv = (gp || []).map(function (q) { return q ? Number(q[0]) / Number(q[1]) : 0; });
  var av = (ap || []).map(function (q) { return q ? Number(q[0]) / Number(q[1]) : 0; });
  var n = Math.max(gv.length, av.length);
  if (!n) return;
  var all = gv.concat(av), mx = 0, mn = 0, i;
  for (i = 0; i < all.length; i++) {
    if (all[i] > mx) mx = all[i];
    if (all[i] < mn) mn = all[i];
  }
  if (mx === mn) mx = mn + 1;
  var fs = present ? Math.min(18, Math.max(14, Math.round(H / 32))) : Math.min(14, Math.max(11, Math.round(H / 20)));
  if (!present && fs < 11) fs = 11;
  if (present && fs < 14) fs = 14;
  var x0 = Math.max(28, fs * 2.2), x1 = W - 8, bw = (x1 - x0) / n;
  var rows = [];
  if (gv.length) rows.push({ vals: gv, fill: "#2e7d32", lab: "GP" });
  if (av.length) rows.push({ vals: av, fill: "#0b5cab", lab: "AP" });
  var idxH = fs + 8;
  var plotH = Math.max(40, H - idxH);
  var rowH = plotH / rows.length;
  rows.forEach(function (row, ri) {
    var y0 = ri * rowH + 4, y1 = (ri + 1) * rowH - 4;
    var barT = y0 + 2, barB = y1 - 2;
    if (barB - barT < 16) { barT = y0; barB = y1; }
    var span = mx - mn;
    var zero = barB - (0 - mn) * (barB - barT) / span;
    if (mn >= 0) zero = barB;
    if (mx <= 0) zero = barT;
    add("line", { x1: String(x0), y1: String(zero), x2: String(x1), y2: String(zero), stroke: "#94a3b8", "stroke-width": "1", class: "ms-agp-axis" });
    add("text", { x: "4", y: String((barT + barB) / 2), fill: row.fill, "font-size": String(fs), "font-weight": "700", "dominant-baseline": "middle", class: "ms-agp-rowlab" }, row.lab);
    for (i = 0; i < row.vals.length; i++) {
      var h = row.vals[i] * (barB - barT) / span;
      var y = h >= 0 ? zero - h : zero;
      var hh = Math.abs(h) || 1;
      var on = hi && hi.indexOf(i + 1) >= 0;
      add("rect", {
        x: (x0 + i * bw + 1.5).toFixed(2), y: y.toFixed(2),
        width: Math.max(2, bw - 3).toFixed(2), height: hh.toFixed(2),
        fill: row.fill, "fill-opacity": on ? "0.7" : "0.35", stroke: row.fill, "stroke-width": on ? "1.6" : "1", class: "ms-agp-bar"
      });
    }
  });
  var idxs = pickIdx(n, bw, fs);
  var iy = H - 4;
  idxs.forEach(function (ix) {
    var cx = x0 + (ix - 0.5) * bw;
    add("text", {
      x: cx.toFixed(2), y: String(iy), "text-anchor": "middle", "font-size": String(fs),
      fill: "#334155", "dominant-baseline": "alphabetic", class: "ms-agp-ilab", "data-i": String(ix)
    }, String(ix));
  });
}

function mount(host) {
  var sec = sectionId(host) || "P1-6.6";
  var list = PRESETS[sec] || PRESETS["P1-6.6"];
  var same = { u1Raw: "20", u2Raw: "16", n: 10, target: "sinf", src: "", quote: "", example: null, edited: false, readonly: false };
  var pos = { aRaw: "6", iRaw: "1", jRaw: "4", kRaw: "10", i: 1, j: 4, k: 10, src: "", quote: "", example: null, edited: false };
  var seq = { aRaw: "4", dRaw: "2", n: 4, src: "", quote: "", example: null, edited: false };
  var state = { tab: "same", linkMode: "link" };
  host.classList.add("ms-ch6");
  host.tabIndex = 0;
  var head = el("p", "ms-ch6-h", "AP and GP problems");
  var tabs = el("div", "ms-ch6-seg");
  tabs.setAttribute("role", "group");
  tabs.setAttribute("aria-label", "Tab");
  var tabSame = btn("Same first terms", function () { state.tab = "same"; render(); }, "Same first terms");
  var tabLink = btn("Linked terms", function () { state.tab = "link"; render(); }, "Linked terms");
  tabs.appendChild(tabSame);
  tabs.appendChild(tabLink);
  function cur() { return state.tab === "link" ? (state.linkMode === "sinfEq" ? seq : pos) : same; }
  var pres = el("div", "ms-agp-pres");
  pres.setAttribute("role", "group");
  pres.setAttribute("aria-label", "Examples");
  var preBtns = list.map(function (p) {
    var b = btn("", function () { apply(p); }, p.label);
    b.className = "ms-agp-pre";
    b.appendChild(el("span", "ms-agp-pname", p.label));
    b.appendChild(el("span", "ms-agp-psrc", "Source: " + p.src));
    pres.appendChild(b);
    return b;
  });
  var editedLab = el("span", "ms-agp-edited", "edited");
  var reset = btn("Reset to example", function () { if (cur().example) apply(cur().example); }, "Reset to example");
  reset.className = "ms-agp-reset";
  var src = el("p", "ms-agp-src", "");
  var quote = el("p", "ms-agp-quote", "");
  var err = el("p", "ms-ch6-err", "");
  var paneSame = el("div", "ms-agp-same");
  var u1F = qField("First term u1");
  var u2F = qField("Second term u2");
  u1F._inp.addEventListener("input", function () { same.u1Raw = u1F._inp.value; same.edited = true; same.readonly = false; render(); });
  u2F._inp.addEventListener("input", function () { same.u2Raw = u2F._inp.value; same.edited = true; same.readonly = false; render(); });
  function nField(aria, slot, init) {
    var wrap = el("label", "ms-agp-field ms-agp-nfield");
    wrap.appendChild(el("span", "ms-agp-flab", "Number of terms n"));
    var row = el("div", "ms-agp-nrow");
    var range = root.document.createElement("input");
    range.type = "range";
    range.min = "2";
    range.max = "20";
    range.step = "1";
    range.value = String(init || 10);
    range.setAttribute("aria-label", aria);
    var val = el("span", "ms-agp-nval", String(init || 10));
    range.addEventListener("input", function () {
      slot.n = range.value | 0;
      slot.edited = true;
      render();
    });
    row.appendChild(range);
    row.appendChild(val);
    wrap.appendChild(row);
    wrap._range = range;
    wrap._val = val;
    return wrap;
  }
  var nWrap = nField("Number of terms n", same, 10);
  var nRange = nWrap._range;
  var nVal = nWrap._val;
  var tgt = el("div", "ms-agp-chips");
  tgt.setAttribute("role", "group");
  tgt.setAttribute("aria-label", "Target");
  var chips = [
    ["sinf", "S∞", "S infinity"],
    ["un", "uₙ", "u n"],
    ["sn", "Sₙ", "S n"],
    ["n0", "n with Sₙ = 0", "n with S n = 0"]
  ].map(function (c) {
    var b = btn(c[1], function () { same.target = c[0]; same.edited = true; same.readonly = false; render(); }, c[2]);
    b.className = "ms-agp-chip";
    b.setAttribute("data-target", c[0]);
    tgt.appendChild(b);
    return b;
  });
  var sameFields = el("div", "ms-agp-fields");
  sameFields.appendChild(u1F);
  sameFields.appendChild(u2F);
  paneSame.appendChild(sameFields);
  paneSame.appendChild(tgt);
  paneSame.appendChild(nWrap);
  var paneLink = el("div", "ms-agp-link");
  paneLink.hidden = true;
  var modes = el("div", "ms-agp-chips ms-agp-modes");
  modes.setAttribute("role", "group");
  modes.setAttribute("aria-label", "Linked terms mode");
  var modePos = btn("Positions i, j, k", function () { state.linkMode = "link"; render(); }, "Positions i, j, k");
  var modeSeq = btn("a, d, n", function () { state.linkMode = "sinfEq"; render(); }, "a, d, n");
  modePos.className = "ms-agp-chip";
  modeSeq.className = "ms-agp-chip";
  modes.appendChild(modePos);
  modes.appendChild(modeSeq);
  var aPosF = qField("AP first term a");
  aPosF._inp.addEventListener("input", function () { pos.aRaw = aPosF._inp.value; pos.edited = true; render(); });
  var aSeqF = qField("AP first term a");
  aSeqF._inp.addEventListener("input", function () { seq.aRaw = aSeqF._inp.value; seq.edited = true; render(); });
  var dF = qField("Common difference d");
  dF._inp.addEventListener("input", function () { seq.dRaw = dF._inp.value; seq.edited = true; render(); });
  function bumpPos(key, how, inp) {
    if (how === "type") {
      pos[key + "Raw"] = inp.value;
      var p = posInt(inp.value);
      if (p.v) pos[key] = p.v;
      pos.edited = true;
      render();
      return;
    }
    var curV = pos[key] | 0;
    var v = how === "dec" ? curV - 1 : curV + 1;
    if (v < 1) v = 1;
    if (v > 20) v = 20;
    pos[key] = v;
    pos[key + "Raw"] = String(v);
    pos.edited = true;
    render();
  }
  var iF = stepper("GP term 1 is AP position i", function (how, inp) { bumpPos("i", how, inp); });
  var jF = stepper("GP term 2 is AP position j", function (how, inp) { bumpPos("j", how, inp); });
  var kF = stepper("GP term 3 is AP position k", function (how, inp) { bumpPos("k", how, inp); });
  var posFields = el("div", "ms-agp-fields ms-agp-posf");
  [aPosF, iF, jF, kF].forEach(function (f) { posFields.appendChild(f); });
  var seqFields = el("div", "ms-agp-fields ms-agp-seqf");
  [aSeqF, dF].forEach(function (f) { seqFields.appendChild(f); });
  var nSeq = nField("Linked number of terms n", seq, 4);
  seqFields.appendChild(nSeq);
  paneLink.appendChild(modes);
  paneLink.appendChild(posFields);
  paneLink.appendChild(seqFields);
  var cols = el("div", "ms-agp-cols");
  var colG = el("div", "ms-agp-col");
  colG.appendChild(el("p", "ms-agp-colh", "GP"));
  var gBody = el("div", "ms-agp-colb");
  colG.appendChild(gBody);
  var colA = el("div", "ms-agp-col");
  colA.appendChild(el("p", "ms-agp-colh", "AP"));
  var aBody = el("div", "ms-agp-colb");
  colA.appendChild(aBody);
  cols.appendChild(colG);
  cols.appendChild(colA);
  var stage = el("div", "ms-agp-stage ms-w-stage");
  var svg = svgEl("svg", { viewBox: "0 0 360 280", class: "ms-agp-svg", role: "img", "aria-label": "Bar chart of the first n terms of the AP and of the GP" });
  var tabWrap = el("div", "ms-agp-tabwrap");
  var note = el("p", "ms-agp-note", "");
  stage.appendChild(svg);
  var lastBars = { gp: null, ap: null, hi: null, on: false };
  function redrawChart() {
    if (lastBars.on && !stage.hidden) {
      paintBars(svg, lastBars.gp, lastBars.ap, lastBars.hi);
      fillTable(tabWrap, lastBars.gp, lastBars.ap);
    }
  }
  var formula = el("div", "ms-ch6-formula ms-agp-method");
  var qs = el("details", "ms-agp-qs");
  var ctl = el("div", "ms-agp-ctl");
  ctl.appendChild(tabs);
  ctl.appendChild(pres);
  ctl.appendChild(editedLab);
  ctl.appendChild(reset);
  ctl.appendChild(src);
  ctl.appendChild(quote);
  ctl.appendChild(err);
  ctl.appendChild(paneSame);
  ctl.appendChild(paneLink);
  ctl.appendChild(cols);
  host.appendChild(head);
  host.appendChild(ctl);
  host.appendChild(stage);
  host.appendChild(tabWrap);
  host.appendChild(note);
  host.appendChild(formula);
  host.appendChild(qs);

  function sameSpec() {
    if (same.readonly) return { readonly: true, on15: true };
    var u1 = qIn(same.u1Raw), u2 = qIn(same.u2Raw);
    if (!u1) return { error: "u1 must be a rational, for example 20 or 16/20." };
    if (!u2) return { error: "u2 must be a rational, for example 16 or 4/5." };
    return { tab: "same", u1: u1, u2: u2, n: same.n | 0, target: same.target };
  }
  function linkSpec() {
    if (state.linkMode === "sinfEq") {
      var aS = qIn(seq.aRaw);
      if (!aS) return { error: "a must be a rational." };
      var d = qIn(seq.dRaw);
      if (!d) return { error: "d must be a rational." };
      if (Q.is0(d)) return { error: "d ≠ 0" };
      return { tab: "link", mode: "sinfEq", a: aS, d: d, n: seq.n | 0 };
    }
    var aP = qIn(pos.aRaw);
    if (!aP) return { error: "a must be a rational." };
    var pi = posInt(pos.iRaw), pj = posInt(pos.jRaw), pk = posInt(pos.kRaw);
    if (pi.err) return { error: pi.err };
    if (pj.err) return { error: pj.err };
    if (pk.err) return { error: pk.err };
    return { tab: "link", mode: "link", a: aP, i: pi.v, j: pj.v, k: pk.v };
  }
  function apply(spec) {
    state.tab = spec.tab || "same";
    if (state.tab === "link") state.linkMode = spec.mode || "link";
    var slot = cur();
    slot.src = spec.src || "";
    slot.quote = spec.text || "";
    slot.example = spec;
    slot.edited = false;
    if (slot === same) {
      same.readonly = !!(spec.readonly || spec.on15);
      same.target = spec.target || "sinf";
      if (same.readonly) {
        same.u1Raw = "4x";
        same.u2Raw = "x\u00b2";
        same.n = 3;
      } else {
        if (spec.u1) same.u1Raw = qStr(spec.u1);
        if (spec.u2) same.u2Raw = qStr(spec.u2);
        if (spec.n != null) same.n = spec.n;
      }
    } else if (slot === pos) {
      if (spec.a) pos.aRaw = qStr(spec.a);
      if (spec.i != null) { pos.i = spec.i; pos.iRaw = String(spec.i); }
      if (spec.j != null) { pos.j = spec.j; pos.jRaw = String(spec.j); }
      if (spec.k != null) { pos.k = spec.k; pos.kRaw = String(spec.k); }
    } else {
      if (spec.a) seq.aRaw = qStr(spec.a);
      if (spec.d) seq.dRaw = qStr(spec.d);
      if (spec.n != null) seq.n = spec.n;
    }
    render();
  }
  function fillCol(node, lines) {
    node.textContent = "";
    lines.forEach(function (s) {
      var p = el("p", "ms-agp-citem ms-agp-tex");
      p.textContent = "\\(" + s + "\\)";
      node.appendChild(p);
    });
    if (lines.length) node.querySelectorAll(".ms-agp-tex").forEach(function (el) { jax(el); });
  }
  function render() {
    var raw, m;
    if (state.tab === "link") {
      raw = linkSpec();
      m = raw.error ? { error: raw.error, method: [], tags: [] } : solve(raw);
    } else {
      raw = sameSpec();
      m = raw.error ? { error: raw.error, method: [], tags: [] } : solve(raw);
    }
    host.setAttribute("data-ready", "1");
    host.setAttribute("data-tab", state.tab);
    host.setAttribute("data-source", cur().src || "");
    host.setAttribute("data-edited", cur().edited ? "1" : "0");
    host.setAttribute("data-mode", state.tab === "link" ? state.linkMode : (same.readonly ? "on15" : (same.target || "sinf")));
    host.setAttribute("data-link-mode", state.linkMode);
    host.setAttribute("data-target", same.target || "");
    host.setAttribute("data-n", String(state.tab === "link" ? (state.linkMode === "sinfEq" ? seq.n : (m.n || Math.max(pos.i, pos.j, pos.k))) : (same.n || "")));
    host.setAttribute("data-u1", state.tab === "same" && m.u1 ? qStr(m.u1) : "");
    host.setAttribute("data-u2", state.tab === "same" && m.u2 ? qStr(m.u2) : "");
    host.setAttribute("data-a", m.a ? qStr(m.a) : (state.tab === "link" ? (state.linkMode === "sinfEq" ? seq.aRaw : pos.aRaw) : ""));
    host.setAttribute("data-d", m.dStr || (m.d ? qStr(m.d) : ""));
    host.setAttribute("data-r", m.rStr || (m.r ? qStr(m.r) : ""));
    host.setAttribute("data-sinf", m.sinfStr || "");
    host.setAttribute("data-sn", m.snStr || "");
    host.setAttribute("data-un", m.unStr || "");
    host.setAttribute("data-n0", m.n0Str || "");
    host.setAttribute("data-i", state.tab === "link" ? pos.iRaw : "");
    host.setAttribute("data-j", state.tab === "link" ? pos.jRaw : "");
    host.setAttribute("data-k", state.tab === "link" ? pos.kRaw : "");
    host.setAttribute("data-answer", m.error ? "" : (m.answer != null ? String(m.answer) : ""));
    host.setAttribute("data-err", m.error || "");
    host.setAttribute("data-readonly", same.readonly && state.tab === "same" ? "1" : "0");
    host.setAttribute("data-gpoff", m.gpOff ? "1" : "0");
    host.setAttribute("data-d0", m.rejectD0 ? "1" : "0");
    var cap = captionOf(m);
    host.setAttribute("data-caption", cap);
    tabSame.setAttribute("aria-pressed", state.tab === "same" ? "true" : "false");
    tabLink.setAttribute("aria-pressed", state.tab === "link" ? "true" : "false");
    modePos.setAttribute("aria-pressed", state.linkMode === "link" ? "true" : "false");
    modeSeq.setAttribute("aria-pressed", state.linkMode === "sinfEq" ? "true" : "false");
    chips.forEach(function (b) {
      b.setAttribute("aria-pressed", same.target === b.getAttribute("data-target") ? "true" : "false");
    });
    preBtns.forEach(function (b, i) {
      var on = cur().example === list[i] && !cur().edited && state.tab === (list[i].tab || "same") && (state.tab !== "link" || state.linkMode === (list[i].mode || "link"));
      b.setAttribute("aria-pressed", on ? "true" : "false");
    });
    editedLab.hidden = !cur().edited;
    reset.hidden = !cur().edited || !cur().example;
    src.textContent = cur().src ? "Source: " + cur().src : "";
    quote.textContent = cur().quote || "";
    if (cur().quote) jax(quote);
    err.textContent = m.error || "";
    err.hidden = !m.error;
    var ro = state.tab === "same" && same.readonly;
    paneSame.hidden = state.tab !== "same";
    paneLink.hidden = state.tab !== "link";
    posFields.hidden = !(state.tab === "link" && state.linkMode === "link");
    seqFields.hidden = !(state.tab === "link" && state.linkMode === "sinfEq");
    u1F._inp.disabled = ro;
    u2F._inp.disabled = ro;
    nRange.disabled = ro;
    chips.forEach(function (b) { b.disabled = ro; });
    setIfFree(u1F._inp, same.u1Raw);
    setIfFree(u2F._inp, same.u2Raw);
    setIfFree(aPosF._inp, pos.aRaw);
    setIfFree(aSeqF._inp, seq.aRaw);
    setIfFree(dF._inp, seq.dRaw);
    setIfFree(iF._inp, pos.iRaw);
    setIfFree(jF._inp, pos.jRaw);
    setIfFree(kF._inp, pos.kRaw);
    nRange.value = String(same.n || 10);
    nVal.textContent = String(same.n || 10);
    nSeq._range.value = String(seq.n || 4);
    nSeq._val.textContent = String(seq.n || 4);
    var sum = summary(m);
    fillCol(gBody, sum.gp);
    fillCol(aBody, sum.ap);
    cols.hidden = !!(m && m.error && !m.rejectD0);
    var showBars = m && !m.error && !m.readonly && !m.rejectD0 && (m.gpTerms || m.apTerms);
    stage.hidden = !showBars;
    tabWrap.hidden = !showBars;
    note.textContent = cap;
    lastBars = { gp: m && !m.gpOff ? m.gpTerms : null, ap: m ? m.apTerms : null, hi: m && m.tab === "link" && m.mode === "link" ? [m.i, m.j, m.k] : null, on: !!showBars };
    if (showBars) {
      paintBars(svg, lastBars.gp, lastBars.ap, lastBars.hi);
      fillTable(tabWrap, lastBars.gp, lastBars.ap);
    } else tabWrap.textContent = "";
    formula.textContent = "";
    var meth = (m && m.method) || [], tgs = (m && m.tags) || [];
    meth.forEach(function (tx, ix) {
      var d = el("div", "ms-agp-line");
      var tag = el("span", "ms-agp-tag", tgs[ix] || "");
      d.appendChild(tag);
      if (tx === MISTAKE) {
        var p = el("span", "ms-agp-plain");
        p.textContent = tx;
        d.appendChild(p);
      } else {
        var texn = el("span", "ms-agp-tex");
        texn.textContent = "\\(" + tx + "\\)";
        d.appendChild(texn);
      }
      formula.appendChild(d);
    });
    formula.setAttribute("data-method", meth.join("\n"));
    formula.querySelectorAll(".ms-agp-tex").forEach(function (n) { jax(n); });
    if (root.requestAnimationFrame) root.requestAnimationFrame(function () { root.requestAnimationFrame(refit); });
    else refit();
  }
  function refit() { fitMath(host); }

  apply(list[0]);
  if (root.msWidget && root.msWidget.armPresent) {
    root.msWidget.armPresent(host, { onChange: function () {
      var onP = host.getAttribute("data-present") === "1";
      host.classList.toggle("ms-present", onP);
      stage.classList.toggle("ms-agp-chart-present", onP);
      if (root.requestAnimationFrame) root.requestAnimationFrame(function () { root.requestAnimationFrame(function () { redrawChart(); refit(); }); });
      else { redrawChart(); refit(); }
    } });
  }
  if (root.addEventListener) root.addEventListener("resize", function () { redrawChart(); refit(); });
  if (root.ResizeObserver) new root.ResizeObserver(function () { redrawChart(); refit(); }).observe(svg);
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
  if (W.kinds.__apgpprob) { if (W.scan) W.scan(root.document); return; }
  W.kinds.__apgpprob = true;
  W.kinds["ap-gp-problems"] = function (node) {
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
