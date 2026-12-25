(function (root) {
"use strict";
var E = root.msExact;
if (!E && typeof require === "function") E = require("./widget-exact.js");
var Q = E.Q, Z = Q.make(0), ONE = Q.make(1);
var COMPOUND = "Write sin(2θ) — only sin θ, cos θ, tan θ are in P1 5.7.";
var SVG_NS = "http://www.w3.org/2000/svg";
function gcd(a, b) {
  a = a < 0n ? -a : a;
  b = b < 0n ? -b : b;
  while (b) { var t = a % b; a = b; b = t; }
  return a || 1n;
}
function formatSf3(x) {
  if (!isFinite(x)) return "—";
  if (x === 0) return "0";
  var neg = x < 0, ax = Math.abs(x);
  var s = ax < 1 ? ax.toFixed(3).replace(/0+$/, "").replace(/\.$/, "") : String(Number(ax.toPrecision(3)));
  if (s.indexOf(".") >= 0) s = s.replace(/0+$/, "").replace(/\.$/, "");
  return (neg ? "-" : "") + s;
}
function letterTex(L) { return L === "x" ? "x" : "\\theta"; }
function fnTex(fn) { return fn === "sin" ? "\\sin" : fn === "cos" ? "\\cos" : "\\tan"; }
function sNorm(a, b, c) {
  if (c < 0n) { a = -a; c = -c; }
  if (a === 0n) return { a: 0n, b: 1n, c: 1n };
  var sign = a < 0n ? -1n : 1n, aa = a < 0n ? -a : a, bb = b, x = 2n;
  while (x * x <= bb) {
    var sq = x * x;
    if (bb % sq === 0n) { aa *= x; bb /= sq; }
    else x += 1n;
  }
  var g = gcd(aa, c);
  return { a: sign * (aa / g), b: bb, c: c / g };
}
function sFromQ(q) { return { a: q[0], b: 1n, c: q[1] }; }
function sMul(u, v) { return sNorm(u.a * v.a, u.b * v.b, u.c * v.c); }
function sDiv(u, v) { return sNorm(u.a * v.c, u.b * v.b, u.c * v.a * v.b); }
function sScale(u, k) { return sNorm(u.a * k[0], u.b, u.c * k[1]); }
function sTex(u) {
  if (u.a === 0n) return "0";
  if (u.b === 1n) return Q.tex(Q.make(u.a, u.c));
  var sign = u.a < 0n ? "-" : "", mag = u.a < 0n ? -u.a : u.a;
  var body = mag === 1n ? "\\sqrt{" + u.b.toString() + "}" : mag.toString() + "\\sqrt{" + u.b.toString() + "}";
  if (u.c === 1n) return sign + body;
  return sign + "\\dfrac{" + body + "}{" + u.c.toString() + "}";
}
function sPlain(u) {
  if (u.a === 0n) return "0";
  if (u.b === 1n) return Q.str(Q.make(u.a, u.c));
  var mag = u.a < 0n ? -u.a : u.a, body = mag === 1n ? "√" + u.b.toString() : mag.toString() + "√" + u.b.toString();
  var t = u.c === 1n ? body : body + "/" + u.c.toString();
  return (u.a < 0n ? "-" : "") + t;
}
function sEqQ(u, q) { return u.b === 1n && u.a * q[1] === q[0] * u.c; }

function bkey(i, j) { return i + "," + j; }
function bterm(i, j, q) {
  var p = {};
  if (!Q.is0(q)) p[bkey(i, j)] = q;
  return p;
}
function bconst(q) { return bterm(0, 0, q); }
function badd(a, b) {
  var o = {}, k;
  for (k in a) o[k] = a[k];
  for (k in b) o[k] = o[k] ? Q.add(o[k], b[k]) : b[k];
  for (k in o) if (Q.is0(o[k])) delete o[k];
  return o;
}
function bneg(a) {
  var o = {}, k;
  for (k in a) o[k] = Q.neg(a[k]);
  return o;
}
function bmul(a, b) {
  var o = {}, ka, kb, pa, pb, k;
  for (ka in a) {
    pa = ka.split(",");
    for (kb in b) {
      pb = kb.split(",");
      k = bkey(+pa[0] + +pb[0], +pa[1] + +pb[1]);
      o[k] = o[k] ? Q.add(o[k], Q.mul(a[ka], b[kb])) : Q.mul(a[ka], b[kb]);
    }
  }
  for (k in o) if (Q.is0(o[k])) delete o[k];
  return o;
}
function bis0(a) {
  var k;
  for (k in a) if (!Q.is0(a[k])) return false;
  return true;
}
function reduceSC(p) {
  var guard = 0;
  while (guard++ < 24) {
    var o = {}, k, hit = false, i, j, q;
    for (k in p) {
      i = +k.split(",")[0];
      j = +k.split(",")[1];
      q = p[k];
      if (i >= 2) {
        o = badd(o, bterm(i - 2, j, q));
        o = badd(o, bterm(i - 2, j + 2, Q.neg(q)));
        hit = true;
      } else o = badd(o, bterm(i, j, q));
    }
    p = o;
    if (!hit) break;
  }
  return p;
}
function ratMul(A, B) { return { N: bmul(A.N, B.N), D: bmul(A.D, B.D) }; }
function ratDiv(A, B) { return { N: bmul(A.N, B.D), D: bmul(A.D, B.N) }; }
function ratAdd(A, B) { return { N: badd(bmul(A.N, B.D), bmul(B.N, A.D)), D: bmul(A.D, B.D) }; }
function ratNeg(A) { return { N: bneg(A.N), D: A.D }; }
function ratPow(A, n) {
  var r = { N: bconst(ONE), D: bconst(ONE) }, i;
  for (i = 0; i < n; i++) r = ratMul(r, A);
  return r;
}

function tokenize(src) {
  var s = String(src == null ? "" : src)
    .replace(/[\u2212\u2013\u2014]/g, "-")
    .replace(/[θΘ]|theta/gi, "θ")
    .replace(/²/g, "^2")
    .replace(/³/g, "^3")
    .replace(/⁴/g, "^4");
  var i = 0, t = [], m;
  while (i < s.length) {
    var c = s.charAt(i);
    if (/\s/.test(c)) { i++; continue; }
    if ((m = /^\d+/.exec(s.slice(i)))) {
      t.push({ k: "num", v: BigInt(m[0]), n: Number(m[0]) });
      i += m[0].length;
      continue;
    }
    if (/^sin/i.test(s.slice(i))) { t.push({ k: "fn", v: "sin" }); i += 3; continue; }
    if (/^cos/i.test(s.slice(i))) { t.push({ k: "fn", v: "cos" }); i += 3; continue; }
    if (/^tan/i.test(s.slice(i))) { t.push({ k: "fn", v: "tan" }); i += 3; continue; }
    if (c === "θ" || c === "x" || c === "X") { t.push({ k: "var", v: c === "x" || c === "X" ? "x" : "θ" }); i++; continue; }
    if ("+-*/^()".indexOf(c) >= 0) { t.push({ k: "op", v: c }); i++; continue; }
    return { error: "Unexpected character “" + c + "”." };
  }
  if (t.length > 40) return { error: "Too many tokens (at most 40)." };
  return { tokens: t };
}

function parse(src) {
  var tok = tokenize(src);
  if (tok.error) return tok;
  var t = tok.tokens, p = 0, letter = "θ", err = null;
  if (!t.length) return { error: "Enter an expression." };
  function peek() { return t[p]; }
  function isOp(v) { return t[p] && t[p].k === "op" && t[p].v === v; }
  function startsAtom(tok) { return tok && (tok.k === "num" || tok.k === "var" || tok.k === "fn" || (tok.k === "op" && tok.v === "(")); }
  function fail(msg) { if (!err) err = msg; return { n: "num", v: 0 }; }
  function numPow() {
    if (!peek() || peek().k !== "num") return fail("Power is at most 4.");
    var v = peek().n;
    p++;
    if (!Number.isInteger(v) || v < 0 || v > 4) return fail("Power is at most 4.");
    return { n: "num", v: v };
  }
  function atom() {
    var tok = peek();
    if (!tok) return fail("The expression ends too early.");
    if (tok.k === "num") { p++; return { n: "num", v: tok.n, q: Q.make(tok.v) }; }
    if (tok.k === "var") { p++; letter = tok.v; return { n: "var", v: tok.v }; }
    if (tok.k === "op" && tok.v === "(") {
      p++;
      var e = expr();
      if (!isOp(")")) return fail("Unmatched parentheses.");
      p++;
      return e;
    }
    if (tok.k === "fn") {
      p++;
      var pw = null;
      if (isOp("^")) { p++; pw = numPow().v; }
      if (isOp("(")) {
        p++;
        var inner = expr();
        if (!isOp(")")) return fail("Unmatched parentheses.");
        p++;
        if (!inner || inner.n !== "var") return fail(COMPOUND);
        letter = inner.v;
      } else if (peek() && peek().k === "var") {
        letter = peek().v;
        p++;
      } else if (peek() && peek().k === "num") return fail(COMPOUND);
      var node = { n: tok.v };
      if (pw != null && pw !== 1) return { n: "bin", o: "^", l: node, r: { n: "num", v: pw } };
      return node;
    }
    if (tok.k === "op" && tok.v === ")") return fail("Unmatched parentheses.");
    return fail("Unexpected character “" + (tok.v || "") + "”.");
  }
  function power() {
    var b = atom();
    if (isOp("^")) {
      p++;
      var e = numPow();
      return { n: "bin", o: "^", l: b, r: e };
    }
    return b;
  }
  function unary() {
    if (isOp("-")) { p++; return { n: "neg", a: unary() }; }
    if (isOp("+")) { p++; return unary(); }
    return power();
  }
  function term() {
    var l = unary();
    for (;;) {
      if (isOp("*") || isOp("/")) {
        var o = t[p++].v, r = unary();
        l = { n: "bin", o: o, l: l, r: r };
      } else if (startsAtom(peek())) l = { n: "bin", o: "*", l: l, r: unary() };
      else break;
    }
    return l;
  }
  function expr() {
    var l = term();
    while (isOp("+") || isOp("-")) {
      var o = t[p++].v, r = term();
      l = { n: "bin", o: o, l: l, r: r };
    }
    return l;
  }
  var ast = expr();
  if (err) return { error: err };
  if (p < t.length) {
    if (t[p].k === "op" && t[p].v === ")") return { error: "Unmatched parentheses." };
    return { error: "Unexpected character “" + (t[p].v || "") + "”." };
  }
  function hasVar(a) {
    if (!a) return false;
    if (a.n === "var") return true;
    if (a.n === "neg") return hasVar(a.a);
    if (a.n === "bin") return hasVar(a.l) || hasVar(a.r);
    return false;
  }
  if (hasVar(ast)) return { error: COMPOUND };
  return { ast: ast, letter: letter, tex: astTex(ast, letterTex(letter)) };
}

function astTex(a, L) {
  if (!a) return "";
  if (a.n === "num") return String(a.v);
  if (a.n === "var") return L;
  if (a.n === "sin" || a.n === "cos" || a.n === "tan") return fnTex(a.n) + " " + L;
  if (a.n === "neg") {
    var inner = astTex(a.a, L);
    return a.a.n === "bin" ? "-\\left(" + inner + "\\right)" : "-" + inner;
  }
  if (a.n !== "bin") return "";
  var lt = astTex(a.l, L), rt = astTex(a.r, L);
  if (a.o === "^") {
    if (a.l.n === "sin" || a.l.n === "cos" || a.l.n === "tan") return fnTex(a.l.n) + "^{" + rt + "}" + L;
    if (a.l.n === "bin" || a.l.n === "neg") return "\\left(" + lt + "\\right)^{" + rt + "}";
    return lt + "^{" + rt + "}";
  }
  if (a.o === "/") return "\\dfrac{" + lt + "}{" + rt + "}";
  if (a.o === "*") {
    var lwrap = a.l.n === "bin" && (a.l.o === "+" || a.l.o === "-"), rwrap = a.r.n === "bin" && (a.r.o === "+" || a.r.o === "-");
    return (lwrap ? "\\left(" + lt + "\\right)" : lt) + (rwrap ? "\\left(" + rt + "\\right)" : rt);
  }
  return lt + a.o + rt;
}

function toRat(a) {
  if (a.n === "num") return { N: bconst(a.q || Q.make(a.v)), D: bconst(ONE) };
  if (a.n === "sin") return { N: bterm(1, 0, ONE), D: bconst(ONE) };
  if (a.n === "cos") return { N: bterm(0, 1, ONE), D: bconst(ONE) };
  if (a.n === "tan") return { N: bterm(1, 0, ONE), D: bterm(0, 1, ONE) };
  if (a.n === "neg") { var u = toRat(a.a); return ratNeg(u); }
  if (a.n !== "bin") return { N: bconst(Z), D: bconst(ONE) };
  if (a.o === "+") return ratAdd(toRat(a.l), toRat(a.r));
  if (a.o === "-") return ratAdd(toRat(a.l), ratNeg(toRat(a.r)));
  if (a.o === "*") return ratMul(toRat(a.l), toRat(a.r));
  if (a.o === "/") return ratDiv(toRat(a.l), toRat(a.r));
  if (a.o === "^") return ratPow(toRat(a.l), a.r.v);
  return { N: bconst(Z), D: bconst(ONE) };
}

function numEval(a, th) {
  if (!a) return NaN;
  if (a.n === "num") return a.v;
  if (a.n === "sin") return Math.sin(th);
  if (a.n === "cos") return Math.cos(th);
  if (a.n === "tan") {
    if (Math.abs(Math.cos(th)) < 1e-8) return NaN;
    return Math.tan(th);
  }
  if (a.n === "neg") return -numEval(a.a, th);
  if (a.n !== "bin") return NaN;
  var L = numEval(a.l, th), R = numEval(a.r, th);
  if (a.o === "+") return L + R;
  if (a.o === "-") return L - R;
  if (a.o === "*") return L * R;
  if (a.o === "/") return Math.abs(R) < 1e-12 ? NaN : L / R;
  if (a.o === "^") return Math.pow(L, R);
  return NaN;
}

function gridCheck(lhs, rhs) {
  var nDef = 0, nDiff = 0, maxd = 0, i, th, a, b, d;
  for (i = 0; i < 360; i++) {
    th = i * Math.PI / 180;
    a = numEval(lhs, th);
    b = numEval(rhs, th);
    if (!isFinite(a) || !isFinite(b) || Math.abs(a) > 1e6 || Math.abs(b) > 1e6) continue;
    nDef++;
    d = Math.abs(a - b);
    if (d > maxd) maxd = d;
    if (d > 1e-3) nDiff++;
  }
  return { defined: nDef, diff: nDiff, maxd: maxd, identity: nDef > 8 && nDiff === 0 && maxd < 2e-4 };
}

function counterexample(lhs, rhs, deg) {
  function at(unit) {
    var th = deg ? unit * Math.PI / 180 : unit;
    var L = numEval(lhs, th), R = numEval(rhs, th);
    if (!isFinite(L) || !isFinite(R) || Math.abs(L) > 1e6 || Math.abs(R) > 1e6) return null;
    return { th: unit, L: L, R: R, d: Math.abs(L - R) };
  }
  var prefer = at(deg ? 45 : Math.PI / 4);
  if (prefer && prefer.d > 1e-3) return prefer;
  var best = null, i, r;
  for (i = 0; i < 360; i++) {
    r = at(deg ? i : i * Math.PI / 180);
    if (r && r.d > 1e-3 && (!best || r.d > best.d)) best = r;
  }
  return best;
}

function decide(lhsSrc, rhsSrc, deg) {
  if (!String(lhsSrc || "").trim() || !String(rhsSrc || "").trim()) return { error: "Enter both sides." };
  var L = parse(lhsSrc), R = parse(rhsSrc);
  if (L.error) return { error: L.error, side: "lhs" };
  if (R.error) return { error: R.error, side: "rhs" };
  var rL = toRat(L.ast), rR = toRat(R.ast);
  var dL = reduceSC(rL.D), dR = reduceSC(rR.D), nL = reduceSC(rL.N), nR = reduceSC(rR.N);
  if (bis0(dL) || bis0(dR)) return { error: "Denominator is identically zero.", texL: L.tex, texR: R.tex, letter: L.letter };
  if (bis0(nL) && bis0(dL) || bis0(nR) && bis0(dR)) return { error: "A side is undefined everywhere.", texL: L.tex, texR: R.tex, letter: L.letter };
  var cross = reduceSC(badd(bmul(rL.N, rR.D), bneg(bmul(rR.N, rL.D))));
  var ident = bis0(cross);
  var letter = L.letter === "x" || R.letter === "x" ? "x" : "θ";
  var out = { identity: ident, texL: L.tex, texR: R.tex, letter: letter, hint: "Reduce using \\sin^{2}\\theta+\\cos^{2}\\theta=1 and \\tan\\theta=\\sin\\theta/\\cos\\theta." };
  if (!ident) {
    var cex = counterexample(L.ast, R.ast, deg !== false);
    out.cex = cex;
  }
  out.num = gridCheck(L.ast, R.ast);
  out.astL = L.ast;
  out.astR = R.ast;
  return out;
}

function parseEval(s) {
  var raw = String(s == null ? "" : s).replace(/[θΘxX]/g, "").replace(/\s+/g, "");
  if (!raw) return { error: "Enter an expression such as 13cosθ." };
  var m = /^(?:(\d+)(\^2|²)?)?(sin|cos|tan)(\^2|²)?$/i.exec(raw);
  if (!m) return { error: "Try 13cosθ, 5sinθ or 289sin²θ." };
  var k = m[1] ? Number(m[1]) : 1;
  if (m[2]) k = k * k;
  return { k: k, fn: m[3].toLowerCase(), sq: !!m[4] };
}

function sqTex(q) {
  var t = Q.tex(q);
  return q[1] === 1n ? t + "^{2}" : "\\left(" + t + "\\right)^{2}";
}
function ratioSqTex(a, b) {
  return "\\left(" + Q.tex(Q.div(a, b)) + "\\right)^{2}";
}
function triangle(fn, aSrc, bSrc, evalSrc) {
  var aQ = Q.parse(String(aSrc || "").trim()), bQ = Q.parse(String(bSrc || "").trim());
  if (!aQ || !bQ || aQ[0] <= 0n || bQ[0] <= 0n) return { error: "Enter a positive rational." };
  if ((fn === "sin" || fn === "cos") && Q.cmp(aQ, bQ) >= 0) return { error: fn + " θ must be a positive rational less than 1." };
  var opp, adj, hyp, method = [], L = "\\theta";
  var aT = Q.tex(aQ), bT = Q.tex(bQ);
  var rem = Q.tex(Q.sub(ONE, Q.div(Q.mul(aQ, aQ), Q.mul(bQ, bQ))));
  if (fn === "tan") {
    opp = sFromQ(aQ);
    adj = sFromQ(bQ);
    hyp = E.sqrtSimp(Q.add(Q.mul(aQ, aQ), Q.mul(bQ, bQ)));
    method.push("\\mathrm{hyp}^{2}=" + sqTex(aQ) + "+" + sqTex(bQ) + "=" + Q.tex(Q.add(Q.mul(aQ, aQ), Q.mul(bQ, bQ))));
    method.push("\\mathrm{hyp}=" + hyp.tex);
    method.push("\\sin" + L + "=" + sTex(sDiv(opp, hyp)));
    method.push("\\cos" + L + "=" + sTex(sDiv(adj, hyp)));
    method.push("\\tan" + L + "=" + Q.tex(Q.div(aQ, bQ)));
  } else if (fn === "sin") {
    opp = sFromQ(aQ);
    hyp = sFromQ(bQ);
    adj = E.sqrtSimp(Q.sub(Q.mul(bQ, bQ), Q.mul(aQ, aQ)));
    method.push("\\cos^{2}" + L + "=1-\\sin^{2}" + L);
    method.push("=1-" + ratioSqTex(aQ, bQ) + "=" + rem);
    method.push(L + "\\text{ acute}");
    method.push("\\cos" + L + "=" + sTex(sDiv(adj, hyp)));
    method.push("\\sin" + L + "=" + Q.tex(Q.div(aQ, bQ)));
    method.push("\\tan" + L + "=" + sTex(sDiv(opp, adj)));
  } else {
    adj = sFromQ(aQ);
    hyp = sFromQ(bQ);
    opp = E.sqrtSimp(Q.sub(Q.mul(bQ, bQ), Q.mul(aQ, aQ)));
    method.push("\\sin^{2}" + L + "=1-\\cos^{2}" + L);
    method.push("=1-" + ratioSqTex(aQ, bQ) + "=" + rem);
    method.push(L + "\\text{ acute}");
    method.push("\\sin" + L + "=" + sTex(sDiv(opp, hyp)));
    method.push("\\cos" + L + "=" + Q.tex(Q.div(aQ, bQ)));
    method.push("\\tan" + L + "=" + sTex(sDiv(opp, adj)));
  }
  var ev = null, evSrc = String(evalSrc || "").trim();
  if (evSrc) {
    var pe = parseEval(evSrc);
    if (pe.error) {
      var bad = packTri(fn, aQ, bQ, opp, adj, hyp, method, null);
      bad.error = pe.error;
      return bad;
    }
    var num = pe.fn === "sin" ? opp : pe.fn === "cos" ? adj : opp;
    var den = pe.fn === "tan" ? adj : hyp;
    var val = pe.sq ? sScale(sDiv(sMul(num, num), sMul(den, den)), Q.make(pe.k)) : sScale(sDiv(num, den), Q.make(pe.k));
    var ktex = pe.k === 1 ? "" : String(pe.k);
    var fnT = fnTex(pe.fn) + (pe.sq ? "^{2}" : "") + L;
    method.push(ktex + fnT + "=" + sTex(val));
    ev = { k: pe.k, fn: pe.fn, sq: pe.sq, tex: sTex(val), plain: sPlain(val), surd: val };
  }
  return packTri(fn, aQ, bQ, opp, adj, hyp, method, ev);
}
function packTri(fn, aQ, bQ, opp, adj, hyp, method, ev) {
  return {
    fn: fn, a: Q.str(aQ), b: Q.str(bQ),
    opp: opp, adj: adj, hyp: hyp,
    oppTex: sTex(opp), adjTex: sTex(adj), hypTex: sTex(hyp),
    oppPlain: sPlain(opp), adjPlain: sPlain(adj), hypPlain: sPlain(hyp),
    sinTex: sTex(sDiv(opp, hyp)), cosTex: sTex(sDiv(adj, hyp)), tanTex: sTex(sDiv(opp, adj)),
    method: method, eval: ev
  };
}

var PROOF_WE1 = [
  { text: "The left-hand side is", tex: "\\cos^{2}\\theta(\\tan^{2}\\theta+1)." },
  { text: "Replace", tex: "\\tan\\theta", extra: "by", tex2: "\\dfrac{\\sin\\theta}{\\cos\\theta},", extra2: "to obtain" },
  { tex: "\\cos^{2}\\theta\\left(\\dfrac{\\sin^{2}\\theta}{\\cos^{2}\\theta}+1\\right)" },
  { tex: "=\\sin^{2}\\theta+\\cos^{2}\\theta.", mark: "M1" },
  { text: "Hence the left-hand side is", tex: "1", extra: ", which is the right-hand side.", mark: "A1" }
];
var PROOF_PP = [
  { text: "The left-hand side is rewritten by replacing", tex: "\\tan^{2}x", extra: "by", tex2: "\\dfrac{\\sin^{2}x}{\\cos^{2}x},", extra2: "or by", tex3: "\\sec^{2}x-1.", mark: "M1" },
  { text: "The factor", tex: "1-\\cos^{2}x=\\sin^{2}x", extra: "is used, to reach a form such as" },
  { tex: "\\dfrac{\\sin^{2}x(1-\\cos^{2}x)}{\\cos^{2}x}.", mark: "M1" },
  { text: "A valid overall method is completed, reaching" },
  { tex: "\\dfrac{\\sin^{2}x\\sin^{2}x}{\\cos^{2}x}", extra: "or an equivalent.", mark: "M1" },
  { text: "The left-hand side is shown to be", tex: "\\tan^{2}x\\sin^{2}x.", mark: "A1" }
];

var PRESETS = [
  { id: "we1", tab: "id", label: "Worked example 1", src: "Worked example 1", lhs: "cos^2θ tan^2θ + cos^2θ", rhs: "1", proof: PROOF_WE1 },
  { id: "pp", tab: "id", label: "Past paper", src: "9709/12/O/N/10 Q2", lhs: "tan^2 x - sin^2 x", rhs: "tan^2 x sin^2 x", proof: PROOF_PP },
  { id: "miss", tab: "id", label: "Common mistake", src: "Common mistakes", lhs: "sinθ + cosθ", rhs: "1", warn: "Do not confuse this with sin²θ + cos²θ = 1." },
  { id: "we2", tab: "tri", label: "Worked example 2", src: "Worked example 2", fn: "tan", a: "3", b: "4", ev: "5sinθ" },
  { id: "qc1", tab: "tri", label: "Quick check 1", src: "P1-5.7-QC1-gen", fn: "sin", a: "5", b: "13", ev: "13cosθ" },
  { id: "qc2", tab: "tri", label: "Quick check 2", src: "P1-5.7-QC2-gen", fn: "tan", a: "5", b: "12", ev: "13sinθ" },
  { id: "qc3", tab: "tri", label: "Quick check 3", src: "P1-5.7-QC3-gen", fn: "cos", a: "8", b: "17", ev: "289sin^2θ" }
];
var SHOW = {
  "P1-5.7-QC1-gen": { tab: "tri", fn: "sin", a: "5", b: "13", ev: "13cosθ", src: "P1-5.7-QC1-gen" },
  "P1-5.7-QC2-gen": { tab: "tri", fn: "tan", a: "5", b: "12", ev: "13sinθ", src: "P1-5.7-QC2-gen" },
  "P1-5.7-QC3-gen": { tab: "tri", fn: "cos", a: "8", b: "17", ev: "289sin^2θ", src: "P1-5.7-QC3-gen" },
  "P1-5.7-PP-9709-12-ON10-Q2": { tab: "id", lhs: "tan^2 x - sin^2 x", rhs: "tan^2 x sin^2 x", proof: PROOF_PP, src: "9709/12/O/N/10 Q2" }
};
var QUESTIONS = ["P1-5.7-QC1-gen", "P1-5.7-QC2-gen", "P1-5.7-QC3-gen", "P1-5.7-PP-9709-12-ON10-Q2"];

function parseShowStem(id, text) {
  var spec = SHOW[id];
  if (!spec) return null;
  if (spec.tab === "id") return spec;
  var t = String(text || "").replace(/\\/g, " ");
  var m = /(sin|cos|tan)\s*[θx]\s*=\s*(\d+)\s*\/\s*(\d+)/i.exec(t);
  var out = { tab: "tri", fn: spec.fn, a: spec.a, b: spec.b, ev: spec.ev, src: spec.src };
  if (m) {
    out.fn = m[1].toLowerCase();
    out.a = m[2];
    out.b = m[3];
  }
  if (out.fn === "sin") out.ev = out.b + "cosθ";
  else if (out.fn === "cos") out.ev = String(Number(out.b) * Number(out.b)) + "sin^2θ";
  else if (out.fn === "tan") {
    var h2 = Number(out.a) * Number(out.a) + Number(out.b) * Number(out.b);
    var h = Math.round(Math.sqrt(h2));
    if (h * h === h2) out.ev = String(h) + "sinθ";
  }
  var rest = t.replace(/given[\s\S]*?acute,?/i, " ");
  var evm = /(\d+)\s*(\^2|²)\s*(sin|cos|tan)\s*(\^2|²)?/i.exec(rest) || /(\d+)\s*(sin|cos|tan)\s*(\^2|²)?/i.exec(rest);
  if (evm && evm[2] !== "sin" && evm[2] !== "cos" && evm[2] !== "tan") {
    var k = Number(evm[1]);
    if (evm[2]) k = k * k;
    out.ev = String(k) + evm[3].toLowerCase() + (evm[4] ? "^2" : "") + "θ";
  }
  return out;
}

var api = {
  parse: parse, decide: decide, triangle: triangle, parseEval: parseEval, astTex: astTex,
  numEval: numEval, gridCheck: gridCheck, formatSf3: formatSf3, tokenize: tokenize,
  presets: PRESETS, show: SHOW, questions: QUESTIONS, parseShowStem: parseShowStem,
  PROOF_WE1: PROOF_WE1, PROOF_PP: PROOF_PP, sPlain: sPlain, sTex: sTex, COMPOUND: COMPOUND
};
root.msTrigId = api;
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
  if (fn) b.addEventListener("click", fn);
  return b;
}
function ns(name, attrs) {
  var n = root.document.createElementNS(SVG_NS, name), k;
  for (k in attrs) if (attrs[k] != null) n.setAttribute(k, String(attrs[k]));
  return n;
}
function jax(nodes) {
  var list = !nodes ? [] : nodes.length != null && nodes !== window && !nodes.nodeType ? nodes : [nodes];
  var p = root.msTypeset ? root.msTypeset(list) : (root.MathJax && root.MathJax.typesetPromise ? root.MathJax.typesetPromise(list) : null);
  if (p && p.catch) p.catch(function () {});
}
function math(tex, cls) {
  var s = el("span", cls || "ms-tid-math");
  s.textContent = tex ? "\\(" + tex + "\\)" : "";
  return s;
}

function mount(host) {
  var state = { tab: "id", deg: true, th: 45, src: "", proof: null, warn: "", edited: false, fn: "tan", focus: "lhs" };
  host.classList.add("ms-ch6");
  var head = el("div", "ms-ch6-h", "Trigonometric identities");
  var tabs = el("div", "ms-ch6-seg");
  tabs.setAttribute("role", "group");
  tabs.setAttribute("aria-label", "Tab");
  var tabId = btn("Identity", function () { state.tab = "id"; render(); }, "Identity");
  var tabTri = btn("Triangle", function () { state.tab = "tri"; render(); }, "Triangle");
  tabs.appendChild(tabId);
  tabs.appendChild(tabTri);
  var pres = el("div", "ms-tid-pres");
  pres.setAttribute("role", "group");
  pres.setAttribute("aria-label", "Examples");
  var paneId = el("div", "ms-tid-id");
  var paneTri = el("div", "ms-tid-tri");
  paneTri.hidden = true;
  var lhsLab = el("label", "ms-tid-field");
  lhsLab.appendChild(el("span", "", "LHS"));
  var lhs = root.document.createElement("input");
  lhs.type = "text";
  lhs.setAttribute("aria-label", "LHS");
  lhs.autocomplete = "off";
  lhs.spellcheck = false;
  lhsLab.appendChild(lhs);
  var rhsLab = el("label", "ms-tid-field");
  rhsLab.appendChild(el("span", "", "RHS"));
  var rhs = root.document.createElement("input");
  rhs.type = "text";
  rhs.setAttribute("aria-label", "RHS");
  rhs.autocomplete = "off";
  rhs.spellcheck = false;
  rhsLab.appendChild(rhs);
  var sides = el("div", "ms-tid-sides");
  sides.appendChild(lhsLab);
  sides.appendChild(el("span", "ms-tid-eq", "≡"));
  sides.appendChild(rhsLab);
  var keys = el("div", "ms-tid-keys");
  keys.setAttribute("role", "group");
  keys.setAttribute("aria-label", "Symbol key");
  ["sin", "cos", "tan", "θ", "²", "/", "(", ")"].forEach(function (sym) {
    var b = btn(sym, function () { insert(sym); }, sym);
    b.className = "ms-tid-key";
    keys.appendChild(b);
  });
  keys.addEventListener("mousedown", function (e) { if (e.target.tagName === "BUTTON") e.preventDefault(); });
  var units = el("div", "ms-ch6-seg");
  units.setAttribute("role", "group");
  units.setAttribute("aria-label", "Angle unit");
  var uDeg = btn("Degrees", function () { if (!state.deg) state.th *= 180 / Math.PI; state.deg = true; render(); }, "Degrees");
  var uRad = btn("Radians", function () { if (state.deg) state.th *= Math.PI / 180; state.deg = false; render(); }, "Radians");
  units.appendChild(uDeg);
  units.appendChild(uRad);
  var idErr = el("p", "ms-tid-err", "");
  var verdict = el("p", "ms-tid-verdict", "");
  var parsed = el("div", "ms-tid-parsed");
  var plotCard = el("div", "ms-ch6-plotcard");
  var cv = el("div", "ms-ch6-cv");
  var canvas = root.document.createElement("canvas");
  cv.appendChild(canvas);
  plotCard.appendChild(cv);
  var read = el("p", "ms-tid-read", "");
  var gapNote = el("p", "ms-tid-gap", "Gaps are poles, for example tan θ at 90°.");
  plotCard.appendChild(read);
  plotCard.appendChild(gapNote);
  var facts = el("div", "ms-tid-facts");
  var proofBox = el("div", "ms-tid-proof");
  paneId.appendChild(sides);
  paneId.appendChild(keys);
  paneId.appendChild(units);
  paneId.appendChild(idErr);
  paneId.appendChild(verdict);
  paneId.appendChild(parsed);
  paneId.appendChild(plotCard);
  paneId.appendChild(facts);
  paneId.appendChild(proofBox);
  var given = el("div", "ms-ch6-seg");
  given.setAttribute("role", "group");
  given.setAttribute("aria-label", "Given ratio");
  var gBtns = {};
  ["sin", "cos", "tan"].forEach(function (fn) {
    var b = btn(fn + " θ", function () { state.fn = fn; state.edited = true; render(); }, fn + " θ");
    given.appendChild(b);
    gBtns[fn] = b;
  });
  var ratio = el("div", "ms-tid-ratio");
  var aLab = el("label", "ms-tid-field");
  aLab.appendChild(el("span", "", "a"));
  var aInp = root.document.createElement("input");
  aInp.type = "text";
  aInp.inputMode = "numeric";
  aInp.setAttribute("aria-label", "numerator");
  aInp.autocomplete = "off";
  aLab.appendChild(aInp);
  var bLab = el("label", "ms-tid-field");
  bLab.appendChild(el("span", "", "b"));
  var bInp = root.document.createElement("input");
  bInp.type = "text";
  bInp.inputMode = "numeric";
  bInp.setAttribute("aria-label", "denominator");
  bInp.autocomplete = "off";
  bLab.appendChild(bInp);
  ratio.appendChild(aLab);
  ratio.appendChild(el("span", "ms-tid-slash", "/"));
  ratio.appendChild(bLab);
  ratio.appendChild(el("span", "ms-tid-acute", "θ acute"));
  var evLab = el("label", "ms-tid-field");
  evLab.appendChild(el("span", "", "Evaluate"));
  var evInp = root.document.createElement("input");
  evInp.type = "text";
  evInp.setAttribute("aria-label", "evaluate");
  evInp.autocomplete = "off";
  evInp.spellcheck = false;
  evLab.appendChild(evInp);
  var triErr = el("p", "ms-tid-err", "");
  var svgWrap = el("div", "ms-tid-svgwrap");
  var svg = ns("svg", { class: "ms-tid-svg", viewBox: "0 0 320 240", role: "img", "aria-label": "Right-angled triangle" });
  svgWrap.appendChild(svg);
  var triRead = el("div", "ms-tid-triread");
  var triMeth = el("div", "ms-tid-method");
  paneTri.appendChild(given);
  paneTri.appendChild(ratio);
  paneTri.appendChild(evLab);
  paneTri.appendChild(triErr);
  paneTri.appendChild(svgWrap);
  paneTri.appendChild(triRead);
  paneTri.appendChild(triMeth);
  var qs = el("details", "ms-tid-qs");
  host.appendChild(head);
  host.appendChild(tabs);
  host.appendChild(pres);
  host.appendChild(paneId);
  host.appendChild(paneTri);
  host.appendChild(qs);
  var view = { astL: null, astR: null };
  var plot = new root.msGraph.Plot(canvas, draw, {
    xName: "θ",
    yName: "y",
    hit: function (px) {
      if (state.tab !== "id" || !view.astL) return null;
      if (Math.abs(px - plot.X(state.th)) < 18) return { move: function (x) { state.th = clampTh(x); paintLive(); } };
      return null;
    },
    cursor: "ew-resize",
    focus: function () { host.focus(); }
  });
  function clampTh(x) {
    if (state.deg) return Math.max(0, Math.min(360, x));
    return Math.max(0, Math.min(Math.PI * 2, x));
  }
  function insert(sym) {
    var inp = state.focus === "rhs" ? rhs : lhs;
    if (state.tab === "tri") inp = root.document.activeElement === evInp ? evInp : root.document.activeElement === bInp ? bInp : aInp;
    var start = inp.selectionStart == null ? inp.value.length : inp.selectionStart;
    var end = inp.selectionEnd == null ? start : inp.selectionEnd;
    inp.value = inp.value.slice(0, start) + sym + inp.value.slice(end);
    inp.selectionStart = inp.selectionEnd = start + sym.length;
    inp.focus();
    inp.dispatchEvent(new Event("input", { bubbles: true }));
  }
  function paintPresets() {
    while (pres.firstChild) pres.removeChild(pres.firstChild);
    PRESETS.forEach(function (p) {
      var b = btn("", function () { applyPreset(p); }, p.label);
      b.className = "ms-tid-pre";
      b.appendChild(el("span", "ms-tid-pname", p.label));
      b.appendChild(el("span", "ms-tid-psrc", "Source: " + p.src));
      b.setAttribute("aria-pressed", state.src === p.src && !state.edited ? "true" : "false");
      pres.appendChild(b);
    });
  }
  function applyPreset(p) {
    state.tab = p.tab;
    state.src = p.src;
    state.proof = p.proof || null;
    state.warn = p.warn || "";
    state.edited = false;
    if (p.tab === "id") {
      lhs.value = p.lhs;
      rhs.value = p.rhs;
      state.th = state.deg ? 45 : Math.PI / 4;
    } else {
      state.fn = p.fn;
      aInp.value = p.a;
      bInp.value = p.b;
      evInp.value = p.ev;
    }
    render();
  }
  function paintProof(lines) {
    while (proofBox.firstChild) proofBox.removeChild(proofBox.firstChild);
    if (!lines || !lines.length) return;
    proofBox.appendChild(el("h3", "ms-tid-ht", "Proof"));
    lines.forEach(function (ln) {
      var row = el("div", "ms-tid-line");
      if (ln.text) row.appendChild(el("span", "ms-tid-words", ln.text + " "));
      if (ln.tex) row.appendChild(math(ln.tex));
      if (ln.extra) row.appendChild(el("span", "ms-tid-words", " " + ln.extra + " "));
      if (ln.tex2) row.appendChild(math(ln.tex2));
      if (ln.extra2) row.appendChild(el("span", "ms-tid-words", " " + ln.extra2 + " "));
      if (ln.tex3) row.appendChild(math(ln.tex3));
      if (ln.mark) row.appendChild(el("span", "ms-tid-mark", ln.mark));
      proofBox.appendChild(row);
    });
    jax(proofBox);
  }
  function paintFacts() {
    while (facts.firstChild) facts.removeChild(facts.firstChild);
    facts.appendChild(el("h3", "ms-tid-ht", "Facts"));
    var r1 = el("div", "ms-tid-line");
    r1.appendChild(math("\\sin^{2}\\theta+\\cos^{2}\\theta=1"));
    facts.appendChild(r1);
    var r2 = el("div", "ms-tid-line");
    r2.appendChild(math("\\tan\\theta=\\dfrac{\\sin\\theta}{\\cos\\theta}"));
    facts.appendChild(r2);
    facts.appendChild(el("p", "ms-tid-note", "The graph and the exact check agree; this tool is a check, not a written proof. Substituting a single numerical value of θ is not a proof."));
    jax(facts);
  }
  function draw(c, p) {
    if (state.tab !== "id" || !view.astL || !view.astR) return;
    var astL = view.astL, astR = view.astR, deg = state.deg;
    function yL(x) { return numEval(astL, deg ? x * Math.PI / 180 : x); }
    function yR(x) { return numEval(astR, deg ? x * Math.PI / 180 : x); }
    p.curve(yL, "#2563eb", 2.4, []);
    p.curve(yR, "#ea580c", 2.2, [7, 5]);
    p.vline(state.th, -1e4, 1e4, "#7c3aed", [4, 3], 1.3);
    var y1 = yL(state.th), y2 = yR(state.th);
    if (isFinite(y1)) p.dot(state.th, y1, 5, "#2563eb");
    if (isFinite(y2)) p.dot(state.th, y2, 5, "#ea580c");
    p.legend([{ color: "#2563eb", label: "LHS", dash: [] }, { color: "#ea580c", label: "RHS", dash: [7, 5] }]);
  }
  function fitPlot() {
    if (!view.astL || !view.astR) return;
    var xmax = state.deg ? 360 : Math.PI * 2, ys = [], i, x, y;
    for (i = 0; i <= 180; i++) {
      x = xmax * i / 180;
      y = numEval(view.astL, state.deg ? x * Math.PI / 180 : x);
      if (isFinite(y) && Math.abs(y) < 12) ys.push(y);
      y = numEval(view.astR, state.deg ? x * Math.PI / 180 : x);
      if (isFinite(y) && Math.abs(y) < 12) ys.push(y);
    }
    var lo = ys.length ? Math.min.apply(null, ys) : -2, hi = ys.length ? Math.max.apply(null, ys) : 2;
    if (hi - lo < 1.2) { var mid = (hi + lo) / 2; lo = mid - 0.8; hi = mid + 0.8; }
    var pad = (hi - lo) * 0.18 || 0.4;
    plot.opts.xName = state.deg ? "θ°" : "θ";
    plot.setRange(0, xmax, lo - pad, hi + pad);
  }
  function paintLive() {
    if (!view.astL) return;
    var th = state.th, rad = state.deg ? th * Math.PI / 180 : th;
    var L = numEval(view.astL, rad), R = numEval(view.astR, rad);
    var ths = state.deg ? formatSf3(th) + "°" : formatSf3(th);
    read.textContent = "θ = " + ths + ",  LHS = " + formatSf3(L) + ",  RHS = " + formatSf3(R);
    host.setAttribute("data-th", String(th));
    plot.requestRender();
  }
  function drawTriangle(tri) {
    while (svg.firstChild) svg.removeChild(svg.firstChild);
    if (!tri || tri.error) return;
    var W = 320, H = 240, padL = 52, padR = 62, padT = 22, padB = 44;
    var oppN = Number(tri.opp.a) / Number(tri.opp.c) * Math.sqrt(Number(tri.opp.b));
    var adjN = Number(tri.adj.a) / Number(tri.adj.c) * Math.sqrt(Number(tri.adj.b));
    if (!(oppN > 0) || !(adjN > 0)) return;
    var s = Math.min((W - padL - padR) / adjN, (H - padT - padB) / oppN);
    var xA = padL, yA = H - padB, xC = padL + adjN * s, yC = yA, xB = xC, yB = yA - oppN * s;
    svg.appendChild(ns("polygon", { points: [xA, yA, xC, yC, xB, yB].join(" "), class: "ms-tid-fill" }));
    svg.appendChild(ns("line", { x1: xA, y1: yA, x2: xC, y2: yC, class: "ms-tid-edge" }));
    svg.appendChild(ns("line", { x1: xC, y1: yC, x2: xB, y2: yB, class: "ms-tid-edge" }));
    svg.appendChild(ns("line", { x1: xB, y1: yB, x2: xA, y2: yA, class: "ms-tid-hyp" }));
    var sq = Math.min(14, 0.18 * Math.min(adjN, oppN) * s);
    svg.appendChild(ns("rect", { x: xC - sq, y: yC - sq, width: sq, height: sq, class: "ms-tid-right" }));
    var ang = Math.atan2(oppN, adjN), r = Math.min(28, 0.22 * Math.min(adjN, oppN) * s + 16);
    var d = "M " + (xA + r) + " " + yA + " A " + r + " " + r + " 0 0 0 " + (xA + r * Math.cos(ang)) + " " + (yA - r * Math.sin(ang));
    svg.appendChild(ns("path", { d: d, class: "ms-tid-arc" }));
    function lab(x, y, text, anchor, cls) {
      var t = ns("text", { x: x, y: y, "text-anchor": anchor || "middle", class: cls || "ms-tid-lab" });
      t.textContent = text;
      svg.appendChild(t);
    }
    lab((xA + xC) / 2, yA + 16, "adj " + tri.adjPlain, "middle");
    lab(xC + 8, (yA + yB) / 2 + 4, "opp " + tri.oppPlain, "start");
    lab((xA + xB) / 2 - 10, (yA + yB) / 2 - 6, "hyp " + tri.hypPlain, "end", "ms-tid-lhyp");
    lab(xA + r * 0.55, yA - 8, "θ", "middle", "ms-tid-th");
  }
  function renderId() {
    idErr.textContent = "";
    var res = decide(lhs.value, rhs.value, state.deg);
    view.astL = res.astL || null;
    view.astR = res.astR || null;
    parsed.textContent = "";
    if (res.error) {
      idErr.textContent = res.error;
      verdict.textContent = "";
      verdict.className = "ms-tid-verdict";
      host.setAttribute("data-verdict", "");
      host.setAttribute("data-err", res.error);
      proofBox.textContent = "";
      plot.requestRender();
      return;
    }
    host.setAttribute("data-err", "");
    var ok = !!res.identity;
    verdict.textContent = ok ? "Identity ✓" : "Not an identity ✗";
    verdict.className = "ms-tid-verdict " + (ok ? "ok" : "bad");
    host.setAttribute("data-verdict", ok ? "identity" : "not");
    var row = el("div", "ms-tid-line");
    row.appendChild(math(res.texL + "\\equiv" + res.texR));
    parsed.appendChild(row);
    if (!ok && res.cex) {
      var cex = el("p", "ms-tid-cex");
      var unit = state.deg ? formatSf3(res.cex.th) + "°" : formatSf3(res.cex.th);
      cex.textContent = "Counter-example: θ = " + unit + ", LHS = " + formatSf3(res.cex.L) + ", RHS = " + formatSf3(res.cex.R);
      parsed.appendChild(cex);
      host.setAttribute("data-cex", unit + "|" + formatSf3(res.cex.L) + "|" + formatSf3(res.cex.R));
    } else host.setAttribute("data-cex", "");
    if (state.warn) parsed.appendChild(el("p", "ms-tid-warn", state.warn));
    jax(parsed);
    fitPlot();
    paintLive();
    if (state.proof) paintProof(state.proof);
    else {
      proofBox.textContent = "";
      proofBox.appendChild(el("p", "ms-tid-hint", "Reduce using sin²θ + cos²θ = 1 and tan θ = sin θ / cos θ."));
    }
    host.setAttribute("data-lhs", lhs.value);
    host.setAttribute("data-rhs", rhs.value);
  }
  function renderTri() {
    triErr.textContent = "";
    var res = triangle(state.fn, aInp.value, bInp.value, evInp.value);
    if (res.error && !res.opp) {
      triErr.textContent = res.error;
      host.setAttribute("data-err", res.error);
      host.setAttribute("data-eval", "");
      drawTriangle(null);
      triRead.textContent = "";
      triMeth.textContent = "";
      return;
    }
    if (res.error) triErr.textContent = res.error;
    host.setAttribute("data-err", res.error || "");
    host.setAttribute("data-opp", res.oppPlain);
    host.setAttribute("data-adj", res.adjPlain);
    host.setAttribute("data-hyp", res.hypPlain);
    host.setAttribute("data-eval", res.eval ? res.eval.plain : "");
    drawTriangle(res);
    while (triRead.firstChild) triRead.removeChild(triRead.firstChild);
    [["\\sin\\theta", res.sinTex], ["\\cos\\theta", res.cosTex], ["\\tan\\theta", res.tanTex]].forEach(function (row) {
      var d = el("div", "ms-tid-line");
      d.appendChild(math(row[0] + "=" + row[1]));
      triRead.appendChild(d);
    });
    if (res.eval) {
      var er = el("div", "ms-tid-line");
      var pe = parseEval(evInp.value);
      var ktex = pe.k === 1 ? "" : String(pe.k);
      er.appendChild(math(ktex + fnTex(pe.fn) + (pe.sq ? "^{2}" : "") + "\\theta=" + res.eval.tex));
      triRead.appendChild(er);
    }
    while (triMeth.firstChild) triMeth.removeChild(triMeth.firstChild);
    triMeth.appendChild(el("h3", "ms-tid-ht", "Method"));
    res.method.forEach(function (line) {
      var d = el("div", "ms-tid-line");
      d.appendChild(math(line));
      triMeth.appendChild(d);
    });
    jax(triRead);
    jax(triMeth);
  }
  function render() {
    tabId.setAttribute("aria-pressed", state.tab === "id" ? "true" : "false");
    tabTri.setAttribute("aria-pressed", state.tab === "tri" ? "true" : "false");
    paneId.hidden = state.tab !== "id";
    paneTri.hidden = state.tab !== "tri";
    uDeg.setAttribute("aria-pressed", state.deg ? "true" : "false");
    uRad.setAttribute("aria-pressed", state.deg ? "false" : "true");
    Object.keys(gBtns).forEach(function (fn) { gBtns[fn].setAttribute("aria-pressed", state.fn === fn ? "true" : "false"); });
    paintPresets();
    if (state.tab === "id") renderId();
    else renderTri();
    host.setAttribute("data-tab", state.tab);
    host.setAttribute("data-unit", state.deg ? "deg" : "rad");
    host.setAttribute("data-source", state.src || "");
    host.setAttribute("data-fn", state.fn);
    host.setAttribute("data-a", aInp.value);
    host.setAttribute("data-b", bInp.value);
    host.setAttribute("data-ev", evInp.value);
    host.setAttribute("data-ready", "1");
    plot.resize();
  }
  lhs.addEventListener("focus", function () { state.focus = "lhs"; });
  rhs.addEventListener("focus", function () { state.focus = "rhs"; });
  lhs.addEventListener("input", function () { state.edited = true; state.proof = null; state.warn = ""; renderId(); paintPresets(); });
  rhs.addEventListener("input", function () { state.edited = true; state.proof = null; state.warn = ""; renderId(); paintPresets(); });
  aInp.addEventListener("input", function () { state.edited = true; renderTri(); paintPresets(); });
  bInp.addEventListener("input", function () { state.edited = true; renderTri(); paintPresets(); });
  evInp.addEventListener("input", function () { state.edited = true; renderTri(); paintPresets(); });
  paintFacts();
  applyPreset(PRESETS[0]);
  host.tabIndex = 0;
  if (root.msWidget && root.msWidget.armPresent) {
    root.msWidget.armPresent(host, { onChange: function () { plot.resize(); plot.requestRender(); } });
  }
  if (root.msQBlock && root.msQBlock.mount) {
    root.msQBlock.mount(qs, "P1-5.7", QUESTIONS, function (id) {
      var card = qs.querySelector('.practice-card[data-task="' + id + '"]');
      var stem = card && card.querySelector(".pc-stem") ? card.querySelector(".pc-stem").textContent : "";
      var spec = parseShowStem(id, stem) || SHOW[id];
      if (!spec) return;
      if (spec.tab === "id") applyPreset({ tab: "id", lhs: spec.lhs, rhs: spec.rhs, proof: spec.proof, src: spec.src, label: id });
      else applyPreset({ tab: "tri", fn: spec.fn, a: spec.a, b: spec.b, ev: spec.ev, src: spec.src, label: id });
    });
  }
}

function register() {
  if (!root.msGraph || !root.msWidget || !root.msWidget.kinds) { setTimeout(register, 30); return; }
  var W = root.msWidget;
  if (W.kinds.__trigid) { if (W.scan) W.scan(root.document); return; }
  W.kinds.__trigid = true;
  W.kinds["trig-identity"] = function (node) {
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
if (typeof module !== "undefined" && module.exports) module.exports = api;
})(typeof window !== "undefined" ? window : global);
