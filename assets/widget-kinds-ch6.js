(function (root) {
"use strict";
var Core = (function () {
  'use strict';
  var MINUS = '\u2212';
  var SUP = {'0':'\u2070','1':'\u00b9','2':'\u00b2','3':'\u00b3','4':'\u2074','5':'\u2075','6':'\u2076','7':'\u2077','8':'\u2078','9':'\u2079','-':'\u207b','+':'\u207a'};
  function supStr(s) { return String(s).split('').map(function (c) { return SUP[c] || c; }).join(''); }

  /* ---------- number formatting (always real minus sign U+2212) ---------- */
  function fixMinus(s) { return s.replace(/-/g, MINUS); }
  function fmt(v, dp) {
    if (v === undefined || v === null || isNaN(v)) return 'undefined';
    if (!isFinite(v)) return v > 0 ? '+\u221e' : MINUS + '\u221e';
    if (Math.abs(v) >= 1e15) return fmtSig(v, 4);
    var s = v.toFixed(Math.min(20, Math.max(0, dp)));
    if (/^-0\.?0*$/.test(s)) s = s.slice(1);
    return fixMinus(s);
  }
  function fmtSig(v, n) {
    if (v === undefined || v === null || isNaN(v)) return 'undefined';
    if (!isFinite(v)) return v > 0 ? '+\u221e' : MINUS + '\u221e';
    if (v === 0) return '0';
    var s = v.toPrecision(n);
    var m = /^(-?[\d.]+)e([+-])(\d+)$/.exec(s);
    if (m) s = m[1] + '\u00d710' + supStr((m[2] === '-' ? '-' : '') + m[3]);
    return fixMinus(s);
  }
  function fmtFull(v) {            /* full double precision, but tidy */
    if (isNaN(v)) return 'undefined';
    if (!isFinite(v)) return v > 0 ? '+\u221e' : MINUS + '\u221e';
    var s = String(+v.toPrecision(15));
    var m = /^(-?[\d.]+)e([+-])(\d+)$/.exec(s);
    if (m) s = m[1] + '\u00d710' + supStr((m[2] === '-' ? '-' : '') + m[3]);
    return fixMinus(s);
  }
  /* truncate (not round) to n s.f. and add an ellipsis: 0.008025 -> "0.00802\u2026" */
  function truncSig(v, n) {
    if (!isFinite(v)) return fmt(v, 0);
    if (v === 0) return '0';
    var a = Math.abs(v), e = Math.floor(Math.log10(a));
    var dec = n - 1 - e, scale = Math.pow(10, dec);
    var t = Math.floor(a * scale + 1e-7) / scale;
    var s = dec > 0 ? t.toFixed(Math.min(dec, 20)) : String(t);
    return (v < 0 ? MINUS : '') + s + '\u2026';
  }
  function roundTo(v, k) {
    var f = Math.pow(10, k), s = v < 0 ? -1 : 1;
    return s * Math.round(Math.abs(v) * f + 1e-9) / f;
  }
  function bounds(value, k) {
    var r = roundTo(value, k), h = 0.5 * Math.pow(10, -k);
    return { rounded: r, lower: +(r - h).toFixed(k + 1), upper: +(r + h).toFixed(k + 1) };
  }

  /* ---------- safe expression parser ---------- */
  var FUNCS = ['sin', 'cos', 'tan', 'sec', 'cosec', 'csc', 'cot', 'ln', 'log', 'exp', 'sqrt', 'abs'];
  var CONSTS = ['pi', 'e'];
  var KNOWN = FUNCS.concat(CONSTS, ['x']);

  function normalise(src) {
    return String(src)
      .replace(/[\u2212\u2013\u2014]/g, '-').replace(/[\u00d7\u00b7\u22c5]/g, '*').replace(/\u00f7/g, '/')
      .replace(/\u03c0/g, ' pi ').replace(/\u221a/g, ' sqrt ')
      .replace(/([\u00b9\u00b2\u00b3\u2070\u2074\u2075\u2076\u2077\u2078\u2079])/g, function (c) {
        return '^' + '0123456789'.charAt('\u2070\u00b9\u00b2\u00b3\u2074\u2075\u2076\u2077\u2078\u2079'.indexOf(c));
      })
      .replace(/\*\*/g, '^').replace(/[\[{]/g, '(').replace(/[\]}]/g, ')').replace(/,/g, '.');
  }
  function segment(word) {            /* "xsin" -> ["x","sin"] */
    var out = [], i = 0;
    while (i < word.length) {
      var best = null;
      for (var k = 0; k < KNOWN.length; k++) {
        var w = KNOWN[k];
        if (word.substr(i, w.length) === w && (!best || w.length > best.length)) best = w;
      }
      if (!best) return null;
      out.push(best); i += best.length;
    }
    return out;
  }
  function tokenize(src) {
    var s = normalise(src), i = 0, t = [], m;
    while (i < s.length) {
      var c = s.charAt(i);
      if (/\s/.test(c)) { i++; continue; }
      if ((m = /^(\d+\.?\d*|\.\d+)([eE][+-]?\d+)?/.exec(s.slice(i)))) {
        t.push({ k: 'num', v: parseFloat(m[0]) }); i += m[0].length; continue;
      }
      if ((m = /^[A-Za-z]+/.exec(s.slice(i)))) {
        var word = m[0].toLowerCase(), parts = segment(word);
        if (!parts) throw new Error('Unknown name \u201c' + m[0] + '\u201d. Use x, pi, e, sin, cos, tan, sec, cosec, cot, ln, exp, sqrt, abs.');
        parts.forEach(function (p) {
          if (p === 'x') t.push({ k: 'var' });
          else if (CONSTS.indexOf(p) >= 0) t.push({ k: 'num', v: p === 'pi' ? Math.PI : Math.E, c: true });
          else t.push({ k: 'fn', v: p === 'csc' ? 'cosec' : p });
        });
        i += m[0].length; continue;
      }
      if ('+-*/^()'.indexOf(c) >= 0) { t.push({ k: 'op', v: c }); i++; continue; }
      throw new Error('Unexpected character \u201c' + c + '\u201d.');
    }
    return t;
  }
  function realPow(b, e) {
    if (b >= 0 || Number.isInteger(e)) return Math.pow(b, e);
    var n = 1 / e;                                  /* odd roots of negatives: (\u22128)^(1/3) = \u22122 */
    if (Math.abs(n - Math.round(n)) < 1e-9 && Math.round(n) % 2 !== 0) return -Math.pow(-b, e);
    return NaN;
  }
  function parse(src) {
    var t = tokenize(src), p = 0;
    if (!t.length) throw new Error('Type a function of x.');
    function peek() { return t[p]; }
    function isOp(v) { return t[p] && t[p].k === 'op' && t[p].v === v; }
    function startsAtom(tok) { return tok && (tok.k === 'num' || tok.k === 'var' || tok.k === 'fn' || (tok.k === 'op' && tok.v === '(')); }
    function expr() {
      var l = term();
      while (isOp('+') || isOp('-')) { var o = t[p++].v, r = term(); l = { n: 'bin', o: o, l: l, r: r }; }
      return l;
    }
    function term() {
      var l = unary();
      for (;;) {
        if (isOp('*') || isOp('/')) { var o = t[p++].v, r = unary(); l = { n: 'bin', o: o, l: l, r: r }; }
        else if (startsAtom(peek())) { var r2 = unary(); l = { n: 'bin', o: '*', l: l, r: r2 }; }
        else break;
      }
      return l;
    }
    function unary() {
      if (isOp('-')) { p++; return { n: 'neg', a: unary() }; }
      if (isOp('+')) { p++; return unary(); }
      return power();
    }
    function power() {
      var b = atom();
      if (isOp('^')) { p++; var e = unary(); return { n: 'bin', o: '^', l: b, r: e }; }
      return b;
    }
    function atom() {
      var tok = t[p];
      if (!tok) throw new Error('The expression ends too early.');
      if (tok.k === 'num') { p++; return { n: 'num', v: tok.v }; }
      if (tok.k === 'var') { p++; return { n: 'var' }; }
      if (tok.k === 'op' && tok.v === '(') {
        p++; var e = expr();
        if (!isOp(')')) throw new Error('Missing closing bracket.');
        p++; return e;
      }
      if (tok.k === 'fn') {
        p++;
        var pw = null;
        if (isOp('^')) { p++; pw = atomSimple(); }      /* sin^2(x) */
        var arg;
        if (isOp('(')) { p++; arg = expr(); if (!isOp(')')) throw new Error('Missing closing bracket.'); p++; }
        else {                                            /* sin 2x, sin x, ln 2x */
          arg = power();
          while (t[p] && (t[p].k === 'var' || (t[p].k === 'num' && t[p].c))) arg = { n: 'bin', o: '*', l: arg, r: power() };
        }
        var node = { n: 'fn', f: tok.v, a: arg };
        return pw ? { n: 'bin', o: '^', l: node, r: pw } : node;
      }
      if (tok.k === 'op' && tok.v === ')') throw new Error('Unexpected closing bracket.');
      throw new Error('Unexpected \u201c' + tok.v + '\u201d.');
    }
    function atomSimple() {
      if (isOp('-')) { p++; return { n: 'neg', a: atomSimple() }; }
      var tok = t[p];
      if (tok && tok.k === 'num') { p++; return { n: 'num', v: tok.v }; }
      return atom();
    }
    var ast = expr();
    if (p < t.length) throw new Error('Unexpected \u201c' + (t[p].v === undefined ? 'x' : t[p].v) + '\u201d.');
    return ast;
  }
  function build(n, deg) {
    var R = deg ? Math.PI / 180 : 1;
    switch (n.n) {
      case 'num': { var v = n.v; return function () { return v; }; }
      case 'var': return function (x) { return x; };
      case 'neg': { var a = build(n.a, deg); return function (x) { return -a(x); }; }
      case 'bin': {
        var l = build(n.l, deg), r = build(n.r, deg);
        switch (n.o) {
          case '+': return function (x) { return l(x) + r(x); };
          case '-': return function (x) { return l(x) - r(x); };
          case '*': return function (x) { return l(x) * r(x); };
          case '/': return function (x) { return l(x) / r(x); };
          case '^': return function (x) { return realPow(l(x), r(x)); };
        }
        break;
      }
      case 'fn': {
        var g = build(n.a, deg);
        switch (n.f) {
          case 'sin': return function (x) { return Math.sin(g(x) * R); };
          case 'cos': return function (x) { return Math.cos(g(x) * R); };
          case 'tan': return function (x) { return Math.tan(g(x) * R); };
          case 'sec': return function (x) { return 1 / Math.cos(g(x) * R); };
          case 'cosec': return function (x) { return 1 / Math.sin(g(x) * R); };
          case 'cot': return function (x) { var u = g(x) * R; return Math.cos(u) / Math.sin(u); };
          case 'ln': return function (x) { var u = g(x); return u > 0 ? Math.log(u) : (u === 0 ? -Infinity : NaN); };
          case 'log': return function (x) { var u = g(x); return u > 0 ? Math.log10(u) : (u === 0 ? -Infinity : NaN); };
          case 'exp': return function (x) { return Math.exp(g(x)); };
          case 'sqrt': return function (x) { return Math.sqrt(g(x)); };
          case 'abs': return function (x) { return Math.abs(g(x)); };
        }
      }
    }
    throw new Error('Cannot evaluate this expression.');
  }
  /* compile(src, {deg}) -> function(x) ; throws Error with a friendly message */
  function compile(src, opts) {
    var f = build(parse(src), !!(opts && opts.deg));
    return function (x) { var y = f(x); return (typeof y === 'number') ? y : NaN; };
  }

  /* ---------- numerics ---------- */
  function sgn(v) { return v > 0 ? 1 : v < 0 ? -1 : 0; }
  /* look for a discontinuity (asymptote / jump / undefined) inside [a,b] */
  function scanInterval(f, a, b, N) {
    N = N || 2000;
    var lo = Math.min(a, b), hi = Math.max(a, b), res = { disc: null, undef: null, crossings: 0, touch: null, zero: null };
    if (!(hi > lo)) return res;
    var px = lo, py = f(lo), minAbs = Infinity, minAt = null, sawNeg = false, sawPos = false;
    var h = (hi - lo) / N;
    for (var i = 0; i <= N; i++) {
      var x = i === N ? hi : lo + i * h, y = i === 0 ? py : f(x);
      if (!isFinite(y)) { if (res.undef === null) res.undef = x; px = x; py = y; continue; }
      if (y === 0 && res.zero === null) res.zero = x;
      if (y > 0) sawPos = true; if (y < 0) sawNeg = true;
      if (Math.abs(y) < minAbs) { minAbs = Math.abs(y); minAt = x; }
      if (y === 0) continue;                      /* exact zero: keep the previous non-zero sample as the bracket */
      if (i > 0 && isFinite(py) && sgn(py) * sgn(y) < 0) {
        var L = px, Rr = x, fl = py;
        for (var it = 0; it < 80; it++) {
          var m = 0.5 * (L + Rr), fm = f(m);
          if (!isFinite(fm)) { L = m; break; }
          if (sgn(fm) === sgn(fl)) { L = m; fl = fm; } else Rr = m;
        }
        var mid = 0.5 * (L + Rr), fmid = f(mid);
        if (!isFinite(fmid) || Math.abs(fmid) > 1e-6) { if (res.disc === null) res.disc = mid; }
        else res.crossings++;
      }
      px = x; py = y;
    }
    if (res.crossings === 0 && sawPos !== sawNeg || (!sawPos && !sawNeg)) {
      /* same sign everywhere: a very small minimum suggests the graph touches the axis */
      if (minAt !== null && minAbs < 1e-4) res.touch = minAt;
    }
    return res;
  }
  function verdictA(f, a, b) {
    var lo = Math.min(a, b), hi = Math.max(a, b), fa = f(a), fb = f(b), sc = scanInterval(f, lo, hi);
    var out = { fa: fa, fb: fb, scan: sc, kind: '' };
    if (!(hi > lo)) { out.kind = 'degenerate'; return out; }
    if (!isFinite(fa) || !isFinite(fb)) { out.kind = 'undefined-end'; return out; }
    if (fa === 0 || fb === 0) { out.kind = 'zero-end'; return out; }
    if (sgn(fa) * sgn(fb) < 0) { out.kind = (sc.disc !== null || sc.undef !== null) ? 'sign-disc' : 'sign-ok'; return out; }
    out.kind = (sc.disc !== null || sc.undef !== null) ? 'nosign-disc' : 'nosign';
    return out;
  }
  function bisectStep(f, a, b) {
    var m = 0.5 * (a + b), fm = f(m), fa = f(a), na = a, nb = b;
    if (fm === 0) { na = m; nb = m; }
    else if (sgn(fa) * sgn(fm) < 0) nb = m; else na = m;
    return { m: m, fm: fm, a: na, b: nb };
  }
  function deriv(F, x) {
    var h = 1e-6 * Math.max(1, Math.abs(x));
    return (F(x + h) - F(x - h)) / (2 * h);
  }
  /* true if f is defined and not an overflow / vertical asymptote sample */
  function isVal(y) { return typeof y === 'number' && isFinite(y) && Math.abs(y) < 1e12; }
  /* roots of f on (lo, hi) by sign change + bisection; skip asymptote false-positives.
     Also hunts just inside domain edges (e.g. ln(x+1) just to the right of x = −1). */
  function intersections(f, lo, hi, N) {
    N = N || 6000;
    var out = { xs: [], breaks: [] };
    if (!(hi > lo) || !isFinite(lo) || !isFinite(hi)) return out;
    var h = (hi - lo) / N, px = lo, py = f(lo);
    function add(r, arr) {
      arr = arr || out.xs;
      if (!isFinite(r)) return;
      if (arr.length && Math.abs(arr[arr.length - 1] - r) < Math.max(h * 0.4, 1e-12)) return;
      arr.push(r);
    }
    function refine(L, R, fl, fr) {
      if (fl === 0) { add(L); return; }
      if (fr === 0) { add(R); return; }
      for (var k = 0; k < 80; k++) {
        var m = 0.5 * (L + R), fm = f(m);
        if (!isVal(fm)) { add(m, out.breaks); return; }
        if (fm === 0) { add(m); return; }
        if (sgn(fm) === sgn(fl)) { L = m; fl = fm; } else { R = m; fr = fm; }
      }
      var r = 0.5 * (L + R), fm = f(r);
      if (isVal(fm) && Math.abs(fm) < 1e-6) add(r);
      else add(r, out.breaks);
    }
    function edgeRoot(defX, defY, undX) {
      var L = Math.min(defX, undX), R = Math.max(defX, undX);
      for (var k = 0; k < 70; k++) {
        var m = 0.5 * (L + R), fm = f(m);
        if (isVal(fm)) { if (defX < undX) R = m; else L = m; }
        else { if (defX < undX) L = m; else R = m; }
      }
      var edge = isVal(f(L)) ? L : R;
      add(0.5 * (L + R), out.breaks);
      var dir = defX >= edge ? 1 : -1, span = Math.abs(defX - edge);
      for (var i = 0; i < 16; i++) {
        var t = Math.pow(10, -15 + i) * Math.max(1, Math.abs(edge));
        if (t > span * 0.5) break;
        var x = edge + dir * t, y = f(x);
        if (isVal(y) && isVal(defY) && (y === 0 || sgn(y) * sgn(defY) < 0)) { refine(x, defX, y, defY); return; }
      }
      if (defY === 0) add(defX);
    }
    if (isVal(py) && py === 0) add(lo);
    for (var i = 1; i <= N; i++) {
      var x = i === N ? hi : lo + i * h, y = f(x);
      if (isVal(py) && isVal(y)) {
        if (y === 0) add(x);
        else if (sgn(py) * sgn(y) < 0) refine(px, x, py, y);
      } else if (isVal(py) && !isVal(y)) edgeRoot(px, py, x);
      else if (!isVal(py) && isVal(y)) edgeRoot(x, y, px);
      px = x; py = y;
    }
    return out;
  }
  /* locate fixed points of F (roots of x - F(x)) on [lo,hi]; return all found */
  function fixedPoints(F, lo, hi) {
    var g = function (x) { return x - F(x); }, N = 4000, out = [], h = (hi - lo) / N, px = lo, py = g(lo);
    for (var i = 1; i <= N; i++) {
      var x = lo + i * h, y = g(x);
      if (isFinite(py) && isFinite(y) && sgn(py) * sgn(y) < 0) {
        var L = px, R = x, fl = py;
        for (var k = 0; k < 70; k++) { var m = 0.5 * (L + R), fm = g(m); if (sgn(fm) === sgn(fl)) { L = m; fl = fm; } else R = m; }
        var r = 0.5 * (L + R);
        if (Math.abs(g(r)) < 1e-6) out.push(r);
      }
      px = x; py = y;
    }
    return out;
  }
  /* iteration: xs = [x1, x2, ...]. Decide status. k = d.p. for "same when rounded" */
  function analyse(xs, k) {
    var n = xs.length, last = xs[n - 1];
    if (!isFinite(last)) return { status: 'undefined', n: n };
    if (Math.abs(last) > 1e6) return { status: 'diverging', n: n };
    if (n >= 2 && roundTo(xs[n - 1], k) === roundTo(xs[n - 2], k)) return { status: 'converged', n: n, value: last };
    if (n >= 14) {
      var d1 = Math.abs(xs[n - 1] - xs[n - 2]), d0 = Math.abs(xs[n - 7] - xs[n - 8]);
      if (d1 > 1e-9 && d1 >= d0 * 0.999) return { status: 'diverging', n: n };
    }
    return { status: 'running', n: n };
  }
  function iterate(F, x1, count) {
    var xs = [x1];
    for (var i = 1; i < count; i++) xs.push(F(xs[i - 1]));
    return xs;
  }
  /* run until converged / diverging / max, return xs */
  function runUntil(F, x1, k, max) {
    var xs = [x1], st;
    for (var i = 0; i < (max || 200); i++) {
      st = analyse(xs, k);
      if (st.status !== 'running') break;
      xs.push(F(xs[xs.length - 1]));
    }
    return { xs: xs, st: analyse(xs, k) };
  }
  /* proof by change of sign: returns numbers and sentence */
  function proof(f, value, k, letter) {
    var b = bounds(value, k), fl = f(b.lower), fu = f(b.upper), ok = isFinite(fl) && isFinite(fu) && sgn(fl) * sgn(fu) < 0;
    var L = fmt(b.lower, k + 1), U = fmt(b.upper, k + 1);
    var sentence = 'f(' + L + ') = ' + truncSig(fl, 3) + ' ' + (fl > 0 ? '> 0' : fl < 0 ? '< 0' : '= 0') +
      ', f(' + U + ') = ' + truncSig(fu, 3) + ' ' + (fu > 0 ? '> 0' : fu < 0 ? '< 0' : '= 0') +
      ', change of sign so ' + letter + ' = ' + fmt(b.rounded, k) + ' (' + k + ' d.p.)';
    return { b: b, fl: fl, fu: fu, ok: ok, sentence: sentence };
  }

  return { MINUS: MINUS, fmt: fmt, fmtSig: fmtSig, fmtFull: fmtFull, truncSig: truncSig, roundTo: roundTo, bounds: bounds,
    compile: compile, scanInterval: scanInterval, verdictA: verdictA, bisectStep: bisectStep, deriv: deriv, fixedPoints: fixedPoints,
    analyse: analyse, iterate: iterate, runUntil: runUntil, proof: proof, intersections: intersections, isVal: isVal, sgn: sgn, supStr: supStr };
})();
if (typeof module !== "undefined" && module.exports) module.exports = Core;
if (!root || typeof root.document === "undefined") return;
root.Core = Core;
var bridge = { fx: "", x: 0, k: 2, apply: null };
var COL = { ink: "#1d2433", muted: "#6b7280", navy: "#2563eb", gold: "#1d4ed8", teal: "#047857", amber: "#b45309", red: "#b91c1c", grid: "#e5e7eb", axis: "#6b7280", bg: "#ffffff", curveH: "#047857" };
var FONT = "system-ui, sans-serif";
function fs() { return 1; }
function reduced() { return !!(window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches); }
function clamp(v, lo, hi) { return Math.max(lo, Math.min(hi, v)); }
function nice(v) { if (!isFinite(v)) return Core.fmt(v, 0); return Core.fmt(+v.toFixed(8), 8).replace(/(\.\d*?)0+$/, "$1").replace(/\.$/, ""); }
function niceIn(v) { return String(+(+v).toFixed(10)); }
function pretty(src) {
  var SUPM = { "0": "\u2070", "1": "\u00b9", "2": "\u00b2", "3": "\u00b3", "4": "\u2074", "5": "\u2075", "6": "\u2076", "7": "\u2077", "8": "\u2078", "9": "\u2079" };
  return String(src).replace(/\^(\d+)(?![\d.]*[a-z(])/g, function (_, d) { return d.split("").map(function (c) { return SUPM[c] || c; }).join(""); }).replace(/\^x\b/g, "\u02e3").replace(/\*/g, "\u00d7").replace(/-/g, Core.MINUS).replace(/\bpi\b/g, "\u03c0");
}
function toTex(src) {
  var sup = "\u2070\u00b9\u00b2\u00b3\u2074\u2075\u2076\u2077\u2078\u2079";
  var s = String(src).replace(/[\u2212\u2013\u2014]/g, "-").replace(/\u00d7|\*/g, "\\times ").replace(/\u03c0/g, "\\pi").replace(/\u02e3/g, "^{x}");
  s = s.replace(new RegExp("([" + sup + "]+)\u221a\\(([^)]*)\\)", "g"), function (_, d, inner) {
    return "\\sqrt[" + d.split("").map(function (c) { return String(sup.indexOf(c)); }).join("") + "]{" + inner + "}";
  });
  s = s.replace(/\u221a\(([^)]*)\)/g, "\\sqrt{$1}");
  s = s.replace(new RegExp("[" + sup + "]", "g"), function (c) { return "^{" + sup.indexOf(c) + "}"; });
  s = s.replace(/\^\(([^)]+)\)/g, "^{$1}").replace(/\^([A-Za-z0-9]+)/g, "^{$1}");
  return s;
}
function showEq(node, parts) {
  var body = parts.map(function (p) { return p[0] + toTex(p[1]); }).join(", ");
  var raw = parts.map(function (p) { return p[0] + pretty(p[1]); }).join(", ");
  var safe = body.length > 0 && body.length < 500 && /^[0-9A-Za-z\\{}^_+\-=()\[\].,\s|/]+$/.test(body);
  var out = safe ? "\\(" + body + "\\)" : raw;
  if (node._out === out) return;
  node._out = out;
  clearTimeout(node._timer);
  node._timer = setTimeout(function () {
    if (node._out !== out) return;
    node.textContent = out;
    if (out.charAt(0) !== "\\") return;
    var p = window.msTypeset ? window.msTypeset([node]) : (window.MathJax && window.MathJax.typesetPromise ? window.MathJax.typesetPromise([node]) : null);
    if (p && p.catch) p.catch(function () { node.textContent = raw; });
  }, 40);
}
function typeset(node) {
  var p = window.msTypeset ? window.msTypeset([node]) : (window.MathJax && window.MathJax.typesetPromise ? window.MathJax.typesetPromise([node]) : null);
  if (p && p.catch) p.catch(function () {});
}
function el(tag, cls, text) {
  var n = document.createElement(tag);
  if (cls) n.className = cls;
  if (text != null) n.textContent = text;
  return n;
}
function btn(cls, text, fn) {
  var b = el("button", cls, text);
  b.type = "button";
  if (fn) b.addEventListener("click", fn);
  return b;
}
function fillSelect(sel, list) {
  while (sel.firstChild) sel.removeChild(sel.firstChild);
  list.forEach(function (p, i) {
    var o = document.createElement("option");
    o.value = String(i);
    o.textContent = p.label;
    sel.appendChild(o);
  });
}
function dpSelect() {
  var s = document.createElement("select");
  for (var i = 1; i <= 4; i++) {
    var o = document.createElement("option");
    o.value = String(i);
    o.textContent = i + " d.p.";
    s.appendChild(o);
  }
  s.value = "2";
  return s;
}
function check(text, on) {
  var lab = el("label", "ms-ch6-chk");
  var input = document.createElement("input");
  input.type = "checkbox";
  input.checked = !!on;
  lab.appendChild(input);
  lab.appendChild(el("span", "", text));
  return { lab: lab, input: input };
}
function numRange(labText, step) {
  var row = el("div", "ms-ch6-row");
  var num = document.createElement("input");
  num.type = "number";
  num.step = "any";
  num.setAttribute("aria-label", labText);
  var range = document.createElement("input");
  range.type = "range";
  range.step = step || "0.001";
  range.setAttribute("aria-label", "slider for " + labText);
  row.appendChild(el("label", "", labText));
  row.appendChild(num);
  row.appendChild(range);
  return { row: row, num: num, range: range };
}
function textIn(label) {
  var input = document.createElement("input");
  input.type = "text";
  input.className = "ms-ch6-fx";
  input.spellcheck = false;
  input.autocomplete = "off";
  input.setAttribute("aria-label", label);
  return input;
}
function signBadge(v) {
  if (!isFinite(v)) return '<span class="ms-ch6-badge dn">undefined</span>';
  if (v > 0) return '<span class="ms-ch6-badge up">above the axis (f &gt; 0)</span>';
  if (v < 0) return '<span class="ms-ch6-badge dn">below the axis (f &lt; 0)</span>';
  return '<span class="ms-ch6-badge up">on the axis (f = 0)</span>';
}
function openSection(id) {
  var sec = document.querySelector('.sec[data-sec="' + id + '"]');
  if (!sec) return;
  if (!sec.classList.contains("open")) {
    var t = sec.querySelector(".sec-toggle");
    if (t) t.click();
  }
  var tab = sec.querySelector('[role="tab"][data-tab="learn"]');
  if (tab && tab.getAttribute("aria-selected") !== "true") tab.click();
}
function watchShow(host, plot) {
  function kick() { requestAnimationFrame(function () { plot.resize(); }); }
  if (window.MutationObserver) {
    var obs = new MutationObserver(kick);
    var body = host.closest(".sec-body");
    var sec = host.closest(".sec");
    var panel = host.closest("[role=tabpanel]");
    if (body) obs.observe(body, { attributes: true, attributeFilter: ["hidden"] });
    if (sec) obs.observe(sec, { attributes: true, attributeFilter: ["class"] });
    if (panel) obs.observe(panel, { attributes: true, attributeFilter: ["hidden"] });
  }
  kick();
}
function bindKeys(host, fns) {
  host.tabIndex = 0;
  host.addEventListener("keydown", function (e) {
    var t = e.target;
    if (!t || t.tagName === "INPUT" || t.tagName === "SELECT" || t.tagName === "TEXTAREA" || t.tagName === "BUTTON") return;
    var k = e.key;
    if (k === " " || k === "Spacebar") { e.preventDefault(); if (fns.space) fns.space(); }
    else if (k === "+" || k === "=") { e.preventDefault(); if (fns.zoom) fns.zoom(1.4); }
    else if (k === "-" || k === "_" || k === "\u2212") { e.preventDefault(); if (fns.zoom) fns.zoom(1 / 1.4); }
    else if (k === "0") { e.preventDefault(); if (fns.reset) fns.reset(); }
    else if ((k === "r" || k === "R") && fns.again) { e.preventDefault(); fns.again(); }
  });
  host.addEventListener("click", function (e) {
    if (e.defaultPrevented) return;
    var b = e.target.closest && e.target.closest("button");
    if (!b || !host.contains(b) || b.classList.contains("ms-ch6-prove")) return;
    b.blur();
    host.focus({ preventScroll: true });
  });
}
function niceStep(t) {
  if (!(t > 0) || !isFinite(t)) return 1;
  var p = Math.pow(10, Math.floor(Math.log10(t))), m = t / p;
  return (m < 1.5 ? 1 : m < 3.5 ? 2 : m < 7.5 ? 5 : 10) * p;
}
function Plot(canvas, drawFn, opts) {
  this.cv = canvas;
  this.ctx = canvas.getContext("2d");
  this.drawFn = drawFn;
  this.opts = opts || {};
  this.w = 0;
  this.h = 0;
  this.dpr = 1;
  this.view = { cx: 0, cy: 0, sx: 60, sy: 60 };
  this.range = null;
  this.pending = null;
  this.anim = null;
  this.queued = false;
  this.pointers = {};
  this.drag = null;
  this.handle = null;
  this._bind();
  var self = this;
  if (window.ResizeObserver) new ResizeObserver(function () { self.resize(); }).observe(canvas.parentNode);
  window.addEventListener("resize", function () { self.resize(); });
  this.resize();
}
Plot.prototype.X = function (x) { return this.w / 2 + (x - this.view.cx) * this.view.sx; };
Plot.prototype.Y = function (y) { return this.h / 2 - (y - this.view.cy) * this.view.sy; };
Plot.prototype.x = function (px) { return this.view.cx + (px - this.w / 2) / this.view.sx; };
Plot.prototype.y = function (py) { return this.view.cy - (py - this.h / 2) / this.view.sy; };
Plot.prototype.resize = function () {
  var r = this.cv.parentNode.getBoundingClientRect(), w = Math.round(r.width), h = Math.round(r.height);
  if (w < 2 || h < 2) return;
  var dpr = window.devicePixelRatio || 1;
  if (w === this.w && h === this.h && dpr === this.dpr) return;
  this.w = w;
  this.h = h;
  this.dpr = dpr;
  this.cv.width = Math.round(w * dpr);
  this.cv.height = Math.round(h * dpr);
  if (this.pending) {
    var p = this.pending;
    this.pending = null;
    this.setRange(p[0], p[1], p[2], p[3], true);
  }
  this.requestRender();
};
Plot.prototype.viewFor = function (x0, x1, y0, y1) {
  if (!(x1 > x0) || !(y1 > y0)) return this.view;
  if (this.opts.square) {
    var s = Math.min(this.w / (x1 - x0), this.h / (y1 - y0));
    return { cx: (x0 + x1) / 2, cy: (y0 + y1) / 2, sx: s, sy: s };
  }
  return { cx: (x0 + x1) / 2, cy: (y0 + y1) / 2, sx: this.w / (x1 - x0), sy: this.h / (y1 - y0) };
};
Plot.prototype.setRange = function (x0, x1, y0, y1, noStore) {
  if (!noStore) this.range = [x0, x1, y0, y1];
  if (this.w < 2) { this.pending = [x0, x1, y0, y1]; return; }
  this.anim = null;
  this.view = this.viewFor(x0, x1, y0, y1);
  this.requestRender();
};
Plot.prototype.resetView = function () { if (this.range) this.animateTo(this.viewFor.apply(this, this.range), 450); };
Plot.prototype.animateTo = function (v, ms) {
  if (this.w < 2) return;
  if (reduced()) { this.anim = null; this.view = v; this.requestRender(); return; }
  var a = this.view, t0 = performance.now(), self = this;
  this.anim = { from: { cx: a.cx, cy: a.cy, sx: a.sx, sy: a.sy }, to: v, t0: t0, ms: ms || 600 };
  (function tick(now) {
    var an = self.anim;
    if (!an || an.to !== v) return;
    var u = clamp((now - an.t0) / an.ms, 0, 1), e = u < 0.5 ? 2 * u * u : 1 - Math.pow(-2 * u + 2, 2) / 2;
    self.view = {
      cx: an.from.cx + (v.cx - an.from.cx) * e,
      cy: an.from.cy + (v.cy - an.from.cy) * e,
      sx: Math.exp(Math.log(an.from.sx) + (Math.log(v.sx) - Math.log(an.from.sx)) * e),
      sy: Math.exp(Math.log(an.from.sy) + (Math.log(v.sy) - Math.log(an.from.sy)) * e)
    };
    self.render();
    if (u < 1) requestAnimationFrame(tick);
    else self.anim = null;
  })(t0);
};
Plot.prototype.zoomAt = function (px, py, f, mode) {
  this.anim = null;
  var v = this.view, x = this.x(px), y = this.y(py);
  var fx = mode === "y" ? 1 : f, fy = mode === "x" ? 1 : f;
  v.sx = clamp(v.sx * fx, 1e-3, 1e10);
  v.sy = clamp(v.sy * fy, 1e-3, 1e10);
  v.cx = x - (px - this.w / 2) / v.sx;
  v.cy = y + (py - this.h / 2) / v.sy;
  this.requestRender();
};
Plot.prototype.zoomCentre = function (f) { this.zoomAt(this.w / 2, this.h / 2, f); };
Plot.prototype.requestRender = function () {
  if (this.queued) return;
  this.queued = true;
  var s = this;
  requestAnimationFrame(function () { s.queued = false; s.render(); });
};
Plot.prototype._pinch = function () {
  var ids = Object.keys(this.pointers), a = this.pointers[ids[0]], b = this.pointers[ids[1]];
  return { d: Math.max(10, Math.hypot(a[0] - b[0], a[1] - b[1])), c: [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2] };
};
Plot.prototype._bind = function () {
  var s = this, cv = this.cv;
  function pos(e) { var r = cv.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; }
  cv.addEventListener("pointerdown", function (e) {
    if (s.opts.focus) s.opts.focus();
    var p = pos(e);
    try { cv.setPointerCapture(e.pointerId); } catch (err) {}
    s.pointers[e.pointerId] = p;
    var ids = Object.keys(s.pointers);
    if (ids.length === 1) {
      var hd = s.opts.hit ? s.opts.hit(p[0], p[1]) : null;
      if (hd) s.handle = hd;
      else { s.drag = { p: p }; cv.classList.add("dragging"); s.anim = null; }
    } else if (ids.length === 2) {
      s.handle = null;
      s.drag = null;
      s.pinch = s._pinch();
    }
  });
  cv.addEventListener("pointermove", function (e) {
    var p = pos(e);
    if (!s.pointers[e.pointerId]) {
      if (s.opts.hit) cv.style.cursor = s.opts.hit(p[0], p[1]) ? "ew-resize" : "";
      return;
    }
    s.pointers[e.pointerId] = p;
    var ids = Object.keys(s.pointers);
    if (ids.length >= 2 && s.pinch) {
      var st = s._pinch();
      s.zoomAt(st.c[0], st.c[1], st.d / s.pinch.d);
      var v = s.view;
      v.cx -= (st.c[0] - s.pinch.c[0]) / v.sx;
      v.cy += (st.c[1] - s.pinch.c[1]) / v.sy;
      s.pinch = st;
      s.requestRender();
    } else if (s.handle) s.handle.move(s.x(p[0]), s.y(p[1]));
    else if (s.drag) {
      var v2 = s.view;
      v2.cx -= (p[0] - s.drag.p[0]) / v2.sx;
      v2.cy += (p[1] - s.drag.p[1]) / v2.sy;
      s.drag.p = p;
      s.requestRender();
    }
  });
  function up(e) {
    delete s.pointers[e.pointerId];
    var ids = Object.keys(s.pointers);
    if (ids.length < 2) s.pinch = null;
    if (ids.length === 0) { s.drag = null; s.handle = null; cv.classList.remove("dragging"); }
    else if (ids.length === 1) s.drag = { p: s.pointers[ids[0]] };
  }
  cv.addEventListener("pointerup", up);
  cv.addEventListener("pointercancel", up);
  cv.addEventListener("wheel", function (e) {
    e.preventDefault();
    var p = pos(e), k = e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? 100 : 1;
    var dy = (e.deltaY || e.deltaX) * k;
    s.zoomAt(p[0], p[1], Math.exp(-dy * (e.ctrlKey ? 0.01 : 0.0016)), e.shiftKey ? "x" : e.altKey ? "y" : null);
  }, { passive: false });
  cv.addEventListener("dblclick", function (e) { var p = pos(e); s.zoomAt(p[0], p[1], 2); });
};
Plot.prototype.halo = function (text, x, y) {
  var c = this.ctx;
  c.lineWidth = 4;
  c.strokeStyle = "rgba(255,255,255,.92)";
  c.lineJoin = "round";
  c.strokeText(text, x, y);
  c.fillText(text, x, y);
};
Plot.prototype.render = function () {
  if (this.w < 2) return;
  var c = this.ctx, w = this.w, h = this.h, v = this.view;
  c.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
  c.clearRect(0, 0, w, h);
  c.fillStyle = COL.bg;
  c.fillRect(0, 0, w, h);
  var x0 = this.x(0), x1 = this.x(w), yTop = this.y(0), yBot = this.y(h);
  var tx = niceStep(90 / v.sx), ty = niceStep(60 / v.sy);
  var dx = Math.max(0, -Math.floor(Math.log10(tx) + 1e-9)), dy = Math.max(0, -Math.floor(Math.log10(ty) + 1e-9));
  c.font = "13px " + FONT;
  var k, X, Y;
  c.lineWidth = 1;
  c.strokeStyle = COL.grid;
  c.beginPath();
  for (k = Math.ceil(x0 / tx); k * tx <= x1; k++) { X = Math.round(this.X(k * tx)) + 0.5; c.moveTo(X, 0); c.lineTo(X, h); }
  for (k = Math.ceil(yBot / ty); k * ty <= yTop; k++) { Y = Math.round(this.Y(k * ty)) + 0.5; c.moveTo(0, Y); c.lineTo(w, Y); }
  c.stroke();
  var ax = this.X(0), ay = this.Y(0);
  c.strokeStyle = COL.axis;
  c.lineWidth = 1.6;
  c.beginPath();
  if (ay >= 0 && ay <= h) { c.moveTo(0, ay); c.lineTo(w, ay); }
  if (ax >= 0 && ax <= w) { c.moveTo(ax, 0); c.lineTo(ax, h); }
  c.stroke();
  c.fillStyle = COL.muted;
  c.textAlign = "center";
  c.textBaseline = "top";
  var ly = clamp(ay + 5, 2, h - 18);
  for (k = Math.ceil(x0 / tx); k * tx <= x1; k++) {
    var xv = k * tx;
    if (Math.abs(xv) < tx * 1e-9 && ax >= 0 && ax <= w && ay >= 0 && ay <= h) continue;
    X = this.X(xv);
    if (X < 14 || X > w - 14) continue;
    if (this.opts.avoid && this.opts.avoid().some(function (q) { return Math.abs(q - X) < 22; })) continue;
    this.halo(Core.fmt(xv, dx), X, ly);
  }
  c.textAlign = "right";
  c.textBaseline = "middle";
  var lx = clamp(ax - 6, 46, w - 4);
  for (k = Math.ceil(yBot / ty); k * ty <= yTop; k++) {
    var yv = k * ty;
    if (Math.abs(yv) < ty * 1e-9) continue;
    Y = this.Y(yv);
    if (Y < 10 || Y > h - 10) continue;
    this.halo(Core.fmt(yv, dy), lx, Y);
  }
  c.textAlign = "left";
  c.textBaseline = "alphabetic";
  c.fillStyle = COL.ink;
  c.font = "italic 14px " + FONT;
  if (ay >= 0 && ay <= h) this.halo("x", w - 16, clamp(ay - 8, 14, h - 4));
  if (ax >= 0 && ax <= w) this.halo("y", clamp(ax + 8, 2, w - 14), 16);
  c.font = "13px " + FONT;
  c.save();
  c.beginPath();
  c.rect(0, 0, w, h);
  c.clip();
  this.drawFn(c, this);
  c.restore();
};
Plot.prototype.curve = function (f, color, lw, dash) {
  var c = this.ctx, w = this.w, h = this.h, pen = false, prevPy = 0, prevY = 0;
  c.save();
  c.strokeStyle = color;
  c.lineWidth = lw;
  c.lineJoin = "round";
  c.setLineDash(dash || []);
  c.beginPath();
  var LIM = 1e5;
  for (var px = -1; px <= w + 1; px += 1) {
    var y = f(this.x(px));
    if (!isFinite(y)) { pen = false; continue; }
    var py = clamp(this.Y(y), -LIM, LIM);
    if (pen && Math.abs(py - prevPy) > 3 * h && ((y > 0) !== (prevY > 0))) pen = false;
    if (!pen) c.moveTo(px, py);
    else c.lineTo(px, py);
    pen = true;
    prevPy = py;
    prevY = y;
  }
  c.stroke();
  c.restore();
};
Plot.prototype.dot = function (x, y, r, fill, stroke, hollow) {
  var c = this.ctx, X = this.X(x), Y = this.Y(y), off = Y < 8 || Y > this.h - 8;
  Y = clamp(Y, 8, this.h - 8);
  c.beginPath();
  c.arc(X, Y, r, 0, 6.2832);
  if (hollow || off) { c.fillStyle = "#fff"; c.fill(); c.lineWidth = 2.4; c.strokeStyle = fill; c.stroke(); }
  else { c.fillStyle = fill; c.fill(); c.lineWidth = 1.5; c.strokeStyle = stroke || "#fff"; c.stroke(); }
};
Plot.prototype.vline = function (x, y0, y1, color, dash, lw) {
  var c = this.ctx;
  c.save();
  c.strokeStyle = color;
  c.lineWidth = lw || 1.5;
  c.setLineDash(dash || []);
  c.beginPath();
  c.moveTo(this.X(x), clamp(this.Y(y0), -1e5, 1e5));
  c.lineTo(this.X(x), clamp(this.Y(y1), -1e5, 1e5));
  c.stroke();
  c.restore();
};
Plot.prototype.text = function (t, x, y, color, align, size, italic) {
  var c = this.ctx;
  c.save();
  c.fillStyle = color || COL.ink;
  c.textAlign = align || "left";
  c.textBaseline = "alphabetic";
  c.font = (italic ? "italic " : "") + (size || 14) + "px " + FONT;
  this.halo(t, x, y);
  c.restore();
};
Plot.prototype.legend = function (items) {
  var c = this.ctx, y = 18, self = this;
  items.forEach(function (it) {
    c.save();
    c.strokeStyle = it.color;
    c.lineWidth = 2.5;
    c.setLineDash(it.dash || []);
    c.beginPath();
    c.moveTo(12, y - 4);
    c.lineTo(40, y - 4);
    c.stroke();
    c.restore();
    var label = it.label;
    if (self.w < 420 && label.length > 32) label = label.slice(0, 30) + "\u2026";
    self.text(label, 46, y, COL.ink, "left", self.w < 420 ? 11 : 13, false);
    y += 20;
  });
};
function drawArrow(c, x0, y0, x1, y1, size) {
  var a = Math.atan2(y1 - y0, x1 - x0), mx = (x0 + x1) / 2, my = (y0 + y1) / 2;
  c.beginPath();
  c.moveTo(mx + Math.cos(a) * size, my + Math.sin(a) * size);
  c.lineTo(mx - Math.cos(a) * size + Math.sin(a) * size * 0.6, my - Math.sin(a) * size - Math.cos(a) * size * 0.6);
  c.lineTo(mx - Math.cos(a) * size - Math.sin(a) * size * 0.6, my - Math.sin(a) * size + Math.cos(a) * size * 0.6);
  c.closePath();
  c.fill();
}
function mountA(host) {
  var C = Core;
  var A_PRESETS = [
  { label: 'x\u2075 + x \u2212 1  (Worked Example 6.2)', f: 'x\u2075 + x \u2212 1', a: 0, b: 1, r: [-1.6, 2.2, -3, 3], note: 'f(0) = \u22121 < 0 and f(1) = 1 > 0. The graph is continuous, so it must cross the axis between 0 and 1.' },
  { label: 'x\u00b3 + x \u2212 4  (same equation as x\u00b3 = 4 \u2212 x)', f: 'x\u00b3 + x \u2212 4', a: 1, b: 2, r: [-1.5, 3, -7, 7], note: 'The curves y = x\u00b3 and y = 4 \u2212 x meet once, between 1 and 2; rearranged, f(x) = x\u00b3 + x \u2212 4 = 0.' },
  { label: 'cos x \u2212 2x + 1  (radians)', f: 'cos x \u2212 2x + 1', a: 0, b: 1, r: [-1.5, 3, -4, 4], note: 'Trigonometric functions: the calculator must be in radians.' },
  { label: 'e\u02e3 \u2212 x \u2212 6', f: 'e^x \u2212 x \u2212 6', a: 2, b: 3, r: [-3, 4, -9, 14], note: 'f(2) < 0 < f(3). There is a second root near x = \u22126 (try zooming out).' },
  { label: 'TRAP: tan x = 0 on [3.1, 3.2]  (Explore 6.1)', f: 'tan(x)', a: 3.1, b: 3.2, r: [1.9, 4.5, -3, 3], note: 'Explore 6.1: Anil says tan x = 0 has no root between 3.1 and 3.2 because both values are positive. Tick the DEGREES box to reproduce his mistake. Mika is right: in radians tan 3.1 < 0 < tan 3.2 and the root is x = \u03c0.' },
  { label: 'TRAP: tan x on [1, 2]  (asymptote)', f: 'tan(x)', a: 1, b: 2, r: [0, 4.2, -6, 6], note: 'tan x changes sign on [1, 2] only because of the asymptote at x = \u03c0/2 \u2248 1.571. There is no root. Always check that f is continuous on [a, b].' },
  { label: 'TRAP: (x \u2212 1)\u00b2 touches the axis', f: '(x \u2212 1)\u00b2', a: 0, b: 2, r: [-1.5, 3.5, -1.5, 4], note: 'f(0) = 1 and f(2) = 1 have the same sign, but x = 1 IS a root: the graph only touches the axis. The change of sign test cannot find roots like this.' },
  { label: 'Custom function\u2026', f: 'x\u00b2 \u2212 2', a: 1, b: 2, r: [-3, 3, -4, 4], note: 'Type your own f(x) above.' }
];
var A_TWO_PRESETS = [
  { label: 'y = x\u00b3  and  y = 4 \u2212 x  (Worked Example 6.1, one root in (1, 2))',
    g: 'x\u00b3', h: '4 \u2212 x', a: 1, b: 2, r: [-1.2, 3.2, -3.2, 8],
    note: 'Worked Example 6.1: the curves meet once, between 1 and 2. That x-coordinate is the root of x\u00b3 + x \u2212 4 = 0.' },
  { label: 'y = cos x  and  y = 2x \u2212 1  (Worked Example 6.3, radians)',
    g: 'cos x', h: '2x \u2212 1', a: 0, b: 1, r: [-1.5, 3, -4, 4],
    note: 'Worked Example 6.3: one intersection in (0, 1). The calculator must be in radians.' },
  { label: 'y = e\u02e3  and  y = x + 6  (Exercise 6A Q5, two roots)',
    g: 'e^x', h: 'x + 6', a: 2, b: 2.1, r: [-8, 4, -4, 14],
    note: 'Exercise 6A Q5: two intersections \u2014 one just to the right of x = \u22126, and one in (2.0, 2.1). The interval [a, b] is set on the positive root.' },
  { label: 'y = ln(x + 1)  and  y = 3x \u2212 4  (Exercise 6A Q4, two roots)',
    g: 'ln(x + 1)', h: '3x \u2212 4', a: 1, b: 2, r: [-1.6, 3.5, -10, 6],
    note: 'Exercise 6A Q4: two intersections. One is extremely close to the vertical asymptote x = \u22121 (at x \u2248 \u22120.9991); the other is in (1, 2), where [a, b] is set. Domain: x > \u22121.' },
  { label: 'y = \u221a(1 + x)  and  y = x\u00b2  (Exercise 6A Q1, two roots)',
    g: '\u221a(1 + x)', h: 'x\u00b2', a: -1, b: 0, r: [-1.6, 2.6, -1.8, 3.5],
    note: 'Exercise 6A Q1: the square-root curve is defined only for x \u2265 \u22121. They meet once in (\u22121, 0) \u2014 the interval [a, b] \u2014 and once more for x > 0.' },
  { label: 'y = 2\u02e3  and  y = x + 4  (Exercise 6A Q10, two roots)',
    g: '2^x', h: 'x + 4', a: 2.7, b: 2.8, r: [-6, 4.5, -3, 11],
    note: 'Exercise 6A Q10: two intersections \u2014 one just to the right of x = \u22124, and the larger one in (2.7, 2.8), where [a, b] is set.' },
  { label: 'Custom g(x) and h(x)\u2026',
    g: 'x\u00b2', h: '2', a: 1, b: 2, r: [-3, 3, -1, 5],
    note: 'Type your own g(x) and h(x) above. The sign-change test applies to f(x) = g(x) \u2212 h(x).' }
];
  var nodes = {};
  function $(id) { return nodes[id]; }
  host.classList.add("ms-ch6");
  var plot;
  var sh = { card: el("div", "ms-ch6-plotcard"), tools: el("div", "ms-ch6-tools"), canvas: document.createElement("canvas") };
  sh.canvas.setAttribute("aria-label", "Graph of y = f(x), or of y = g(x) and y = h(x)");
  var cv = el("div", "ms-ch6-cv");
  cv.appendChild(sh.canvas);
  var zoomAB = btn("", "Zoom to [a, b]");
  sh.tools.appendChild(btn("ms-ch6-sq", "+", function () { plot.zoomCentre(1.5); }));
  sh.tools.appendChild(btn("ms-ch6-sq", "\u2212", function () { plot.zoomCentre(1 / 1.5); }));
  sh.tools.appendChild(btn("", "Reset view", function () { plot.resetView(); }));
  sh.tools.appendChild(zoomAB);
  sh.tools.appendChild(el("span", "ms-ch6-hint", "drag to pan \u00b7 scroll / pinch to zoom \u00b7 drag the markers a, b"));
  sh.card.appendChild(sh.tools);
  sh.card.appendChild(cv);
  var stack = el("div", "ms-ch6-stack");
  var c1 = el("div", "ms-ch6-card");
  nodes.aTitle = el("p", "ms-ch6-h", "Does f(x) = 0 have a root between a and b?");
  var seg = el("div", "ms-ch6-seg");
  seg.setAttribute("role", "group");
  nodes.aModeOne = btn("", "One function f(x)");
  nodes.aModeTwo = btn("", "Two curves g(x) = h(x)");
  nodes.aModeOne.setAttribute("aria-pressed", "true");
  nodes.aModeTwo.setAttribute("aria-pressed", "false");
  seg.appendChild(nodes.aModeOne);
  seg.appendChild(nodes.aModeTwo);
  nodes.aPreset = document.createElement("select");
  nodes.aPreset.setAttribute("aria-label", "Choose an example");
  nodes.aForm = el("div", "ms-ch6-formula");
  nodes.aOneWrap = el("div", "");
  nodes.aFx = textIn("f of x");
  nodes.aOneWrap.appendChild(el("label", "", "f(x) ="));
  nodes.aOneWrap.appendChild(nodes.aFx);
  nodes.aTwoWrap = el("div", "");
  nodes.aTwoWrap.style.display = "none";
  nodes.aG = textIn("g of x");
  nodes.aH = textIn("h of x");
  var ident = el("div", "ms-ch6-formula", "\\(g(x)=h(x)\\Leftrightarrow g(x)-h(x)=0\\)");
  var showF = check("Show f(x) = g(x) \u2212 h(x) faintly (the difference)", true);
  nodes.aShowF = showF.input;
  nodes.aTwoWrap.appendChild(el("label", "", "g(x) ="));
  nodes.aTwoWrap.appendChild(nodes.aG);
  nodes.aTwoWrap.appendChild(el("label", "", "h(x) ="));
  nodes.aTwoWrap.appendChild(nodes.aH);
  nodes.aTwoWrap.appendChild(ident);
  nodes.aTwoWrap.appendChild(el("div", "ms-ch6-small", "The roots are the x-coordinates of the intersections."));
  nodes.aTwoWrap.appendChild(showF.lab);
  nodes.aErr = el("div", "ms-ch6-err", "");
  var ar = numRange("a", "0.001"), br = numRange("b", "0.001");
  nodes.aA = ar.num; nodes.aAs = ar.range; nodes.aB = br.num; nodes.aBs = br.range;
  var deg = check("Show what a calculator in DEGREES mode would give (a common mistake)", false);
  nodes.aDeg = deg.input;
  c1.appendChild(nodes.aTitle);
  c1.appendChild(seg);
  c1.appendChild(el("label", "ms-ch6-small", "Choose an example"));
  c1.appendChild(nodes.aPreset);
  c1.appendChild(nodes.aForm);
  c1.appendChild(nodes.aOneWrap);
  c1.appendChild(nodes.aTwoWrap);
  c1.appendChild(nodes.aErr);
  c1.appendChild(el("div", "ms-ch6-small", "Use + \u2212 * / ^ , brackets, sin cos tan sec cosec cot ln exp sqrt abs, pi, e. Angles are in radians. Example: x^5 + x \u2212 1, sin(2x)."));
  c1.appendChild(ar.row);
  c1.appendChild(br.row);
  c1.appendChild(deg.lab);
  c1.appendChild(el("div", "ms-ch6-small", "Radians reminder: in Chapter 6 every trig function is in radians. Check that your calculator shows R or rad before you start (Explore 6.1: tan 3.1 < 0 < tan 3.2 in radians, but both are positive in degrees)."));
  var c2 = el("div", "ms-ch6-card");
  c2.appendChild(el("p", "ms-ch6-h", "Values and verdict"));
  nodes.aMeet = el("div", "");
  nodes.aMeet.hidden = true;
  nodes.aVals = el("div", "ms-ch6-vals");
  nodes.aVerdict = el("div", "");
  nodes.aVerdict.setAttribute("aria-live", "polite");
  nodes.aNote = el("div", "ms-ch6-small ms-ch6-note", "");
  c2.appendChild(nodes.aMeet);
  c2.appendChild(nodes.aVals);
  c2.appendChild(nodes.aVerdict);
  c2.appendChild(nodes.aNote);
  var c3 = el("div", "ms-ch6-card");
  c3.appendChild(el("p", "ms-ch6-h", "Bisection (halve the interval)"));
  nodes.aBis = btn("primary", "Bisect once");
  nodes.aBisReset = btn("", "Reset interval");
  nodes.aTblWrap = el("div", "ms-ch6-scroll");
  nodes.aTblWrap.style.display = "none";
  nodes.aTbl = document.createElement("table");
  nodes.aTblWrap.appendChild(nodes.aTbl);
  nodes.aBisMsg = el("div", "ms-ch6-small", "");
  var rowB = el("div", "ms-ch6-row");
  rowB.appendChild(nodes.aBis);
  rowB.appendChild(nodes.aBisReset);
  c3.appendChild(rowB);
  c3.appendChild(nodes.aTblWrap);
  c3.appendChild(nodes.aBisMsg);
  stack.appendChild(c1);
  stack.appendChild(c2);
  stack.appendChild(c3);
  stack.appendChild(el("div", "ms-ch6-small", "A change of sign indicates the presence of a root."));
  host.appendChild(sh.card);
  host.appendChild(stack);
  typeset(ident);
  var A = { f: null, fd: null, g: null, h: null, gd: null, hd: null, a: 0, b: 1, a0: 0, b0: 1, rows: [], preset: 0, presetOne: 0, presetTwo: 0, bisecting: false, mode: "one", showF: true, meets: [], breaks: [], canGo: false, v: null };
  function aPresets() { return A.mode === "two" ? A_TWO_PRESETS : A_PRESETS; }
  function aFill() { fillSelect($("aPreset"), aPresets()); }
  function aRange(lo, hi) { ["aAs", "aBs"].forEach(function (id) { $(id).min = lo; $(id).max = hi; }); }
  function aSetInputs() {
    $("aA").value = niceIn(A.a);
    $("aB").value = niceIn(A.b);
    var lo = +$("aAs").min, hi = +$("aAs").max;
    if (A.a < lo || A.b < lo) aRange(Math.min(A.a, A.b, lo), hi);
    if (A.a > hi || A.b > hi) aRange(+$("aAs").min, Math.max(A.a, A.b, hi));
    $("aAs").value = A.a;
    $("aBs").value = A.b;
  }
  function aCompile() {
    try {
      if (A.mode === "two") {
        A.g = C.compile($("aG").value);
        A.h = C.compile($("aH").value);
        A.gd = C.compile($("aG").value, { deg: true });
        A.hd = C.compile($("aH").value, { deg: true });
        A.f = function (x) { return A.g(x) - A.h(x); };
        A.fd = function (x) { return A.gd(x) - A.hd(x); };
      } else {
        A.f = C.compile($("aFx").value);
        A.fd = C.compile($("aFx").value, { deg: true });
        A.g = A.h = A.gd = A.hd = null;
      }
      $("aErr").textContent = "";
      return true;
    } catch (e) {
      $("aErr").textContent = e.message;
      A.f = null;
      A.g = A.h = null;
      return false;
    }
  }
  function aMeetHTML() {
    var box = $("aMeet"), n = (A.meets || []).length;
    if (A.mode !== "two") { box.hidden = true; box.innerHTML = ""; host.setAttribute("data-meets", "0"); return; }
    box.hidden = false;
    host.setAttribute("data-meets", String(n));
    var word = n === 1 ? "root" : "roots";
    var lis = A.meets.map(function (m, i) {
      return "<li><span class=\"m\">x<sub>" + (i + 1) + "</sub> = " + C.fmt(m.x, 4) + "</span> at <span class=\"m\">y = " + C.fmtSig(m.y, 4) + "</span></li>";
    }).join("");
    var html = '<div class="ms-ch6-box ' + (n ? "ok" : "info") + '"><div class="ms-ch6-big">Number of intersections in view: <b>' + n + "</b> \u21d2 " + n + " " + word + "</div>" +
      (n ? '<ul class="ms-ch6-meet">' + lis + "</ul>" : '<div class="ms-ch6-small">Pan or zoom out to look for more, and check the domain of g and h.</div>') +
      '<div class="ms-ch6-small">The sign-change test below is for f(x) = g(x) \u2212 h(x). The book may write the difference the other way round; the signs swap, but a change of sign is still a change of sign.</div></div>';
    if (box._html !== html) { box.innerHTML = html; box._html = html; }
  }
  function aFindMeets(p) {
    A.meets = [];
    A.breaks = [];
    if (A.mode !== "two" || !A.f || !A.g || p.w < 2) return;
    var lo = Math.min(p.x(0), p.x(p.w)), hi = Math.max(p.x(0), p.x(p.w));
    var yLo = Math.min(p.y(p.h), p.y(0)), yHi = Math.max(p.y(p.h), p.y(0));
    var pad = 0.02 * (yHi - yLo);
    var found = C.intersections(A.f, lo, hi);
    A.breaks = found.breaks || [];
    (found.xs || []).forEach(function (x) {
      var y = A.g(x);
      if (!isFinite(y)) y = A.h(x);
      if (isFinite(y) && y >= yLo - pad && y <= yHi + pad) A.meets.push({ x: x, y: y });
    });
  }
  function aTable() {
    var w = $("aTblWrap");
    if (!A.rows.length) { w.style.display = "none"; return; }
    w.style.display = "";
    $("aTbl").innerHTML = '<tr><th>step</th><th class="m">a</th><th class="m">b</th><th class="m">midpoint m</th><th class="m">f(m)</th><th>root in</th></tr>' +
      A.rows.map(function (r, i) {
        return "<tr" + (i === A.rows.length - 1 ? ' class="last"' : "") + "><td>" + (i + 1) + '</td><td class="m">' + nice(r.a) + '</td><td class="m">' + nice(r.b) + '</td><td class="m">' + nice(r.m) + '</td><td class="m">' + C.fmtSig(r.fm, 4) + '</td><td class="m">(' + nice(r.na) + ", " + nice(r.nb) + ")</td></tr>";
      }).join("");
    w.scrollTop = w.scrollHeight;
  }
  function aBisMsg() {
    var m = $("aBisMsg");
    if (A.rows.length) m.textContent = "Width of the interval: " + C.fmtSig(Math.abs(A.b - A.a), 3) + ". Each step halves it.";
    else if (A.v && A.v.kind === "sign-ok" && !$("aDeg").checked) m.textContent = "Press the button: the midpoint m is tested and the half with the sign change is kept.";
    else m.textContent = "Bisection needs a valid change of sign on [a, b] (and degrees mode off).";
  }
  function aUpdate() {
    var P = aPresets()[A.preset], degOn = $("aDeg").checked;
    $("aNote").textContent = P ? P.note : "";
    if (A.mode === "two") showEq($("aForm"), [["g(x)=", $("aG").value], ["h(x)=", $("aH").value]]);
    else showEq($("aForm"), [["f(x)=", $("aFx").value]]);
    if (!aCompile()) {
      $("aVals").innerHTML = "";
      $("aVerdict").innerHTML = '<div class="ms-ch6-box warn">Fix the function above to continue.</div>';
      A.meets = [];
      aMeetHTML();
      host.setAttribute("data-verdict", "");
      if (plot) plot.requestRender();
      return;
    }
    var f = degOn ? A.fd : A.f, v = C.verdictA(f, A.a, A.b);
    A.v = v;
    var an = nice(A.a), bn = nice(A.b);
    $("aVals").innerHTML =
      '<div class="k m">f(a) = f(' + an + ')</div><div><b class="m">' + C.fmtSig(v.fa, 4) + "</b> " + signBadge(v.fa) + "</div>" +
      '<div class="k m">f(b) = f(' + bn + ')</div><div><b class="m">' + C.fmtSig(v.fb, 4) + "</b> " + signBadge(v.fb) + "</div>";
    var h = "", sc = v.scan, at = function (x) { return nice(+x.toFixed(4)); };
    if (degOn) h += '<div class="ms-ch6-box warn"><b>Degrees mode:</b> the values above come from a calculator set to degrees. For trigonometry in this chapter they are wrong. The graph is still drawn in radians.</div>';
    if (v.kind === "sign-ok") h += '<div class="ms-ch6-box ok"><div class="ms-ch6-big">Change of sign and f continuous \u21d2 root in (' + an + ", " + bn + ')</div><div class="ms-ch6-small">f(a) and f(b) have opposite signs, and a scan of [a, b] found no asymptote or break. Write: \u201cA change of sign indicates the presence of a root.\u201d</div></div>';
    else if (v.kind === "sign-disc") h += '<div class="ms-ch6-box warn"><div class="ms-ch6-big">\u26a0 Sign change, but f is NOT continuous on [a, b]</div><div>f has a break (asymptote) near x = ' + at(sc.disc !== null ? sc.disc : sc.undef) + ". The sign change may be caused by the asymptote, so it does <b>not</b> show a root.</div></div>";
    else if (v.kind === "nosign") h += '<div class="ms-ch6-box info"><div class="ms-ch6-big">No change of sign between f(a) and f(b)</div><div>This does not prove there is no root.' +
      (sc.crossings > 0 ? " <b>Here the graph does cross the axis " + (sc.crossings > 1 ? sc.crossings + " times" : "inside (a, b)") + "</b>: an even number of crossings cancels the sign change." : "") +
      (sc.touch !== null || sc.zero !== null ? " <b>The graph touches the axis near x = " + at(sc.zero !== null ? sc.zero : sc.touch) + "</b>: a root without a change of sign." : "") +
      (sc.crossings === 0 && sc.touch === null && sc.zero === null ? " Look at the graph: it may cross twice, or only touch the axis, outside the points tested." : "") + "</div></div>";
    else if (v.kind === "nosign-disc") h += '<div class="ms-ch6-box warn"><div class="ms-ch6-big">No change of sign, and f has a break</div><div>f is not continuous near x = ' + at(sc.disc !== null ? sc.disc : sc.undef) + ". The test does not apply on this interval.</div></div>";
    else if (v.kind === "zero-end") h += '<div class="ms-ch6-box ok"><div class="ms-ch6-big">f(a) or f(b) is exactly 0</div><div>That end point is itself a root.</div></div>';
    else if (v.kind === "undefined-end") h += '<div class="ms-ch6-box warn"><div class="ms-ch6-big">f is not defined at a or b</div><div>Choose end points inside the domain of f.</div></div>';
    else h += '<div class="ms-ch6-box info">Choose a &lt; b (drag the markers or type values).</div>';
    $("aVerdict").innerHTML = h;
    var canB = v.kind === "sign-ok" && !degOn;
    $("aBis").disabled = !(canB || (A.rows.length && A.canGo));
    host.setAttribute("data-verdict", v.kind);
    host.setAttribute("data-a", String(A.a));
    host.setAttribute("data-b", String(A.b));
    aBisMsg();
    aMeetHTML();
    if (plot) plot.requestRender();
  }
  function aSetPreset(i, keepFx) {
    var list = aPresets(), p = list[i];
    if (!p) return;
    A.preset = i;
    if (A.mode === "two") A.presetTwo = i; else A.presetOne = i;
    if (!keepFx) {
      if (A.mode === "two") { $("aG").value = p.g; $("aH").value = p.h; }
      else $("aFx").value = p.f;
    }
    A.a = p.a;
    A.b = p.b;
    A.rows = [];
    A.canGo = false;
    aTable();
    plot.setRange.apply(plot, p.r);
    aRange(p.r[0], p.r[1]);
    aSetInputs();
    aUpdate();
  }
  function aSetMode(mode) {
    var i = mode === "two" ? A.presetTwo : A.presetOne;
    A.mode = mode;
    $("aModeOne").setAttribute("aria-pressed", mode === "one" ? "true" : "false");
    $("aModeTwo").setAttribute("aria-pressed", mode === "two" ? "true" : "false");
    $("aOneWrap").style.display = mode === "one" ? "" : "none";
    $("aTwoWrap").style.display = mode === "two" ? "" : "none";
    $("aTitle").textContent = mode === "two" ? "Do y = g(x) and y = h(x) intersect?" : "Does f(x) = 0 have a root between a and b?";
    aFill();
    $("aPreset").value = String(i);
    aSetPreset(i, false);
    if (mode === "two") typeset(ident);
  }
  function aInput(which, val) {
    if (!isFinite(val)) return;
    if (!A.bisecting) { A.rows = []; A.canGo = false; aTable(); }
    A[which] = val;
    aSetInputs();
    aUpdate();
  }
  function aBisect() {
    if (!A.f || !A.v || (A.v.kind !== "sign-ok" && !(A.rows.length && A.canGo))) return;
    if (!A.rows.length) { A.a0 = A.a; A.b0 = A.b; }
    var a = Math.min(A.a, A.b), b = Math.max(A.a, A.b), r = C.bisectStep(A.f, a, b);
    if (b - a < 1e-11) { $("aBisMsg").textContent = "The interval is at the limit of calculator precision."; return; }
    A.rows.push({ a: a, b: b, m: r.m, fm: r.fm, na: r.a, nb: r.b });
    A.bisecting = true;
    A.a = r.a;
    A.b = r.b;
    aSetInputs();
    aUpdate();
    A.bisecting = false;
    A.canGo = A.v.kind === "sign-ok" && r.a < r.b;
    $("aBis").disabled = !A.canGo;
    aTable();
    aBisMsg();
  }
  function aDraw(c, p) {
    if (!A.f) return;
    var two = A.mode === "two", v = A.v, lo = Math.min(A.a, A.b), hi = Math.max(A.a, A.b), degOn = $("aDeg").checked;
    if (two) aFindMeets(p);
    if (v && v.kind === "sign-ok") { c.fillStyle = "rgba(37,99,235,.12)"; c.fillRect(p.X(lo), 0, p.X(hi) - p.X(lo), p.h); }
    if (two) {
      (A.breaks || []).forEach(function (x) { p.vline(x, -1e12, 1e12, "rgba(107,114,128,.55)", [5, 5], 1.3); });
      if (A.showF && $("aShowF").checked) p.curve(A.f, "rgba(107,114,128,.75)", 1.6, [6, 5]);
      if (A.g) p.curve(A.g, COL.navy, 2.6);
      if (A.h) p.curve(A.h, COL.curveH, 2.6);
      var items = [{ color: COL.navy, label: "y = g(x) = " + pretty($("aG").value) }, { color: COL.curveH, label: "y = h(x) = " + pretty($("aH").value) }];
      if (A.showF && $("aShowF").checked) items.push({ color: "rgba(107,114,128,.9)", label: "y = f(x) = g(x) \u2212 h(x)", dash: [6, 5] });
      p.legend(items);
      A.meets.forEach(function (m, i) {
        p.vline(m.x, 0, m.y, "rgba(185,28,28,.35)", [3, 4], 1.2);
        p.dot(m.x, m.y, 7, COL.red, "#fff", true);
        var X = p.X(m.x), Y = clamp(p.Y(m.y), 16, p.h - 16);
        var side = X > p.w - 40 ? -1 : 1;
        p.text(String(i + 1), X + side * 12, Y - 4, COL.red, side > 0 ? "left" : "right", 15, false);
      });
      aMeetHTML();
    } else {
      p.legend([{ color: COL.navy, label: "y = " + pretty($("aFx").value) }]);
      p.curve(A.f, COL.navy, 2.6);
    }
    A.rows.forEach(function (r) { p.vline(r.m, 0, 0, COL.gold); var X = p.X(r.m), Y = p.Y(0); c.fillStyle = COL.gold; c.fillRect(X - 1, Y - 6, 2, 12); });
    var pts = [["a", A.a, v ? v.fa : NaN], ["b", A.b, v ? v.fb : NaN]];
    var closeAB = Math.abs(p.X(A.a) - p.X(A.b)) < 72;
    pts.forEach(function (q) {
      var X = p.X(q[1]), Y0 = p.Y(0), col = q[2] > 0 ? COL.teal : COL.amber;
      if (isFinite(q[2])) { p.vline(q[1], 0, q[2], col, [5, 4], 1.6); p.dot(q[1], q[2], 6.5, col, "#fff", degOn); }
      c.fillStyle = COL.navy;
      c.beginPath();
      c.moveTo(X, Y0 - 2);
      c.lineTo(X - 7, Y0 + 11);
      c.lineTo(X + 7, Y0 + 11);
      c.closePath();
      c.fill();
      var narrow = p.w < 420;
      var nameA = "center", nameX = X;
      if (X < 36) { nameA = "left"; nameX = 4; }
      else if (X > p.w - 36) { nameA = "right"; nameX = p.w - 4; }
      p.text(q[0] + " = " + nice(q[1]), nameX, Math.min(p.h - 8, Y0 + (closeAB && q[0] === "b" ? 48 : 32)), COL.navy, nameA, narrow ? 12 : 14, false);
      if (isFinite(q[2]) && !narrow) {
        var Yd = clamp(p.Y(q[2]), 18, p.h - 14);
        var toRight = X < p.w * 0.55;
        if (X < 72) toRight = true;
        if (X > p.w - 72) toRight = false;
        var fA = toRight ? "left" : "right";
        var fX = toRight ? Math.min(p.w - 4, X + 8) : Math.max(4, X - 8);
        var fY = Yd + (Math.abs(Yd - Y0) < 28 ? (q[2] >= 0 ? -14 : 16) : (q[2] > 0 ? -10 : 14));
        p.text((degOn ? "deg " : "") + "f(" + q[0] + ")=" + C.fmtSig(q[2], 4), fX, clamp(fY, 14, p.h - 6), col, fA, 13);
      }
    });
  }
  function aHit(px, py) {
    var best = null, bd = 18;
    [["a", "fa"], ["b", "fb"]].forEach(function (q) {
      var X = plot.X(A[q[0]]);
      var fy = A.v ? plot.Y(A.v[q[1]]) : plot.Y(0);
      var d2 = Math.min(Math.hypot(px - X, py - plot.Y(0)), isFinite(fy) ? Math.hypot(px - X, py - clamp(fy, 8, plot.h - 8)) : 1e9);
      if (d2 < bd) { bd = d2; best = q[0]; }
    });
    if (!best) return null;
    return { move: function (x) { aInput(best, +x.toFixed(Math.max(3, Math.ceil(-Math.log10(1 / plot.view.sx)) + 1))); } };
  }
  function typed() {
    var last = aPresets().length - 1;
    if (A.preset !== last) {
      $("aPreset").value = String(last);
      A.preset = last;
      if (A.mode === "two") A.presetTwo = last; else A.presetOne = last;
    }
    A.rows = [];
    A.canGo = false;
    aTable();
    aUpdate();
  }
  plot = new Plot(sh.canvas, aDraw, {
    hit: aHit,
    focus: function () { host.focus({ preventScroll: true }); },
    avoid: function () { return [plot.X(A.a), plot.X(A.b)]; }
  });
  $("aModeOne").addEventListener("click", function () { if (A.mode !== "one") aSetMode("one"); });
  $("aModeTwo").addEventListener("click", function () { if (A.mode !== "two") aSetMode("two"); });
  $("aPreset").addEventListener("change", function () { aSetPreset(+this.value, false); });
  $("aFx").addEventListener("input", typed);
  $("aG").addEventListener("input", typed);
  $("aH").addEventListener("input", typed);
  $("aShowF").addEventListener("change", function () { A.showF = this.checked; plot.requestRender(); });
  $("aA").addEventListener("input", function () { aInput("a", parseFloat(this.value)); });
  $("aB").addEventListener("input", function () { aInput("b", parseFloat(this.value)); });
  $("aAs").addEventListener("input", function () { aInput("a", parseFloat(this.value)); });
  $("aBs").addEventListener("input", function () { aInput("b", parseFloat(this.value)); });
  $("aDeg").addEventListener("change", function () { A.rows = []; A.canGo = false; aTable(); aUpdate(); });
  $("aBis").addEventListener("click", aBisect);
  zoomAB.addEventListener("click", function () {
    var lo = Math.min(A.a, A.b), hi = Math.max(A.a, A.b), w = hi - lo;
    if (!(w > 0) || !A.v) return;
    var ym = Math.max(Math.abs(A.v.fa), Math.abs(A.v.fb));
    if (!isFinite(ym) || ym === 0) ym = w;
    ym *= 1.8;
    plot.animateTo(plot.viewFor(lo - w * 0.3, hi + w * 0.3, -ym, ym), 800);
  });
  $("aBisReset").addEventListener("click", function () {
    if (!A.rows.length) return;
    A.rows = [];
    A.canGo = false;
    A.a = A.a0;
    A.b = A.b0;
    aTable();
    aSetInputs();
    aUpdate();
  });
  bindKeys(host, { space: aBisect, zoom: function (f) { plot.zoomCentre(f); }, reset: function () { plot.resetView(); } });
  aFill();
  aSetPreset(0);
  watchShow(host, plot);
  host.setAttribute("data-ready", "1");
}

function mountB(host) {
  var C = Core;
  var B_PRESETS = [
  { label: 'x = \u2075\u221a(1 \u2212 x),  x\u2081 = 0.5   (spiral, root \u2248 0.7549)', F: '(1 \u2212 x)^(1/5)', x1: 0.5, k: 2, r: [-0.4, 1.4, -0.4, 1.4], sr: [-0.5, 1.5] },
  { label: 'x = 3/x \u2212 1,  x\u2081 = \u22122.5   (Worked Example 6.4, \u03b1 = \u22122.30)', F: '3/x \u2212 1', x1: -2.5, k: 2, r: [-3.5, -1.2, -3.5, -1.2], sr: [-4, -1] },
  { label: 'x = ln(2x + 1),  x\u2081 = 1   (staircase, \u03b2 \u2248 1.2564)', F: 'ln(2x + 1)', x1: 1, k: 3, r: [-0.2, 2, -0.2, 2], sr: [-0.4, 2.2], tip: 'Tip: change the stop rule to 2 d.p. and run again. It stops at x<sub>8</sub> with 1.25 and 1.25, yet β = 1.26 to 2 d.p. Slow convergence can fool “same when rounded”: that is why the proof uses a change of sign.' },
  { label: 'Exercise 6B Q1: x = (7 \u2212 x\u00b3)/5,  x\u2081 = 1.1', F: '(7 \u2212 x\u00b3)/5', x1: 1.1, k: 2, r: [0.9, 1.3, 0.9, 1.3], sr: [0.8, 1.4] },
  { label: 'CONTRAST: x = 1 \u2212 x\u2075,  x\u2081 = 0.5   (does not converge)', F: '1 \u2212 x\u2075', x1: 0.5, k: 2, r: [-0.4, 1.4, -0.4, 1.4], sr: [-0.5, 1.5] },
  { label: 'CONTRAST: x = (e\u02e3 \u2212 1)/2,  x\u2081 = 1.3   (runs away from \u03b2)', F: '(e^x \u2212 1)/2', x1: 1.3, k: 2, r: [-0.4, 2.6, -0.4, 2.6], sr: [0, 2.5] },
  { label: 'Custom F(x)\u2026', F: '\u221a(x + 2)', x1: 0, k: 2, r: [-3, 5, -3, 5], sr: [-3, 5] }
];
  var nodes = {};
  function $(id) { return nodes[id]; }
  host.classList.add("ms-ch6");
  var plot;
  var card = el("div", "ms-ch6-plotcard");
  var tools = el("div", "ms-ch6-tools");
  var canvas = document.createElement("canvas");
  canvas.setAttribute("aria-label", "Cobweb or staircase diagram");
  var cv = el("div", "ms-ch6-cv");
  cv.appendChild(canvas);
  var zoomX = btn("", "Zoom to latest x\u2099");
  tools.appendChild(btn("ms-ch6-sq", "+", function () { plot.zoomCentre(1.5); }));
  tools.appendChild(btn("ms-ch6-sq", "\u2212", function () { plot.zoomCentre(1 / 1.5); }));
  tools.appendChild(btn("", "Reset view", function () { plot.resetView(); }));
  tools.appendChild(zoomX);
  tools.appendChild(el("span", "ms-ch6-hint", "drag to pan \u00b7 scroll / pinch to zoom"));
  card.appendChild(tools);
  card.appendChild(cv);
  var stack = el("div", "ms-ch6-stack");
  var c1 = el("div", "ms-ch6-card");
  c1.appendChild(el("p", "ms-ch6-h", "Iterate x\u2099\u208a\u2081 = F(x\u2099)"));
  var note = el("div", "ms-ch6-small", "Here the two curves are \\(y=x\\) and \\(y=F(x)\\). A root of \\(x=F(x)\\) is an intersection of these graphs.");
  nodes.bPreset = document.createElement("select");
  nodes.bPreset.setAttribute("aria-label", "Choose an example");
  nodes.bForm = el("div", "ms-ch6-formula");
  nodes.bFx = textIn("F of x");
  nodes.bErr = el("div", "ms-ch6-err", "");
  var xr = numRange("x\u2081", "0.01");
  nodes.bX1 = xr.num;
  nodes.bX1s = xr.range;
  nodes.bStep = btn("primary", "Step");
  nodes.bRun = btn("", "Run to convergence");
  nodes.bReset = btn("", "Reset");
  nodes.bSpeed = document.createElement("input");
  nodes.bSpeed.type = "range";
  nodes.bSpeed.min = "1";
  nodes.bSpeed.max = "10";
  nodes.bSpeed.value = "5";
  nodes.bSpeed.setAttribute("aria-label", "Speed");
  nodes.bSpeedL = el("span", "ms-ch6-small", "level 5");
  nodes.bDp = dpSelect();
  nodes.bDp.setAttribute("aria-label", "Stop when consecutive values agree to");
  var speedRow = el("div", "ms-ch6-row");
  speedRow.appendChild(el("label", "", "Speed"));
  speedRow.appendChild(nodes.bSpeed);
  speedRow.appendChild(nodes.bSpeedL);
  var dpRow = el("div", "ms-ch6-row");
  dpRow.appendChild(el("label", "", "Stop when consecutive values agree to"));
  dpRow.appendChild(nodes.bDp);
  var stepRow = el("div", "ms-ch6-row");
  stepRow.appendChild(nodes.bStep);
  stepRow.appendChild(nodes.bRun);
  stepRow.appendChild(nodes.bReset);
  c1.appendChild(note);
  c1.appendChild(el("label", "ms-ch6-small", "Choose an example"));
  c1.appendChild(nodes.bPreset);
  c1.appendChild(nodes.bForm);
  c1.appendChild(el("label", "", "F(x) ="));
  c1.appendChild(nodes.bFx);
  c1.appendChild(nodes.bErr);
  c1.appendChild(xr.row);
  c1.appendChild(stepRow);
  c1.appendChild(speedRow);
  c1.appendChild(dpRow);
  var c2 = el("div", "ms-ch6-card");
  c2.appendChild(el("p", "ms-ch6-h", "What is happening?"));
  nodes.bStatus = el("div", "");
  nodes.bStatus.setAttribute("aria-live", "polite");
  var teacher = check("Teacher note (beyond the syllabus)", false);
  nodes.bTeacher = teacher.input;
  nodes.bTeacherNote = el("div", "ms-ch6-box info", "");
  nodes.bTeacherNote.style.display = "none";
  c2.appendChild(nodes.bStatus);
  c2.appendChild(teacher.lab);
  c2.appendChild(nodes.bTeacherNote);
  var c3 = el("div", "ms-ch6-card");
  c3.appendChild(el("p", "ms-ch6-h", "Table of values"));
  var full = check("Show full precision (instead of 4 d.p.)", false);
  nodes.bFull = full.input;
  nodes.bTblWrap = el("div", "ms-ch6-scroll");
  nodes.bTbl = document.createElement("table");
  nodes.bTblWrap.appendChild(nodes.bTbl);
  c3.appendChild(full.lab);
  c3.appendChild(nodes.bTblWrap);
  stack.appendChild(c1);
  stack.appendChild(c2);
  stack.appendChild(c3);
  stack.appendChild(el("div", "ms-ch6-small", "The new guess comes from the old guess. Same when rounded is not the proof."));
  host.appendChild(card);
  host.appendChild(stack);
  typeset(note);
  var Bs = { F: null, xs: [], preset: 0, k: 2, timer: null, running: false, alpha: null };
  function bFill() { fillSelect($("bPreset"), B_PRESETS); }
  function bCompile() {
    try { Bs.F = C.compile($("bFx").value); $("bErr").textContent = ""; return true; }
    catch (e) { $("bErr").textContent = e.message; Bs.F = null; return false; }
  }
  function bStop() {
    if (Bs.timer) clearTimeout(Bs.timer);
    Bs.timer = null;
    Bs.running = false;
    $("bRun").textContent = "Run to convergence";
  }
  function bStatus() { return C.analyse(Bs.xs, Bs.k); }
  function sub(n) { return "x<sub>" + n + "</sub>"; }
  function bRefresh() {
    var st = Bs.xs.length ? bStatus() : { status: "none" }, n = Bs.xs.length, k = Bs.k, h = "";
    var xn = Bs.xs[n - 1], fullOn = $("bFull").checked;
    showEq($("bForm"), [["x_{n+1}=", $("bFx").value]]);
    bridge.fx = $("bFx").value;
    bridge.k = k;
    bridge.x = n ? xn : 0;
    if (!Bs.F) h = '<div class="ms-ch6-box warn">Fix F(x) above to continue.</div>';
    else {
      h += '<div class="m">Current: ' + sub(n) + " = <b>" + (fullOn ? C.fmtFull(xn) : C.fmt(xn, 4)) + "</b></div>";
      if (st.status === "converged") {
        var r = C.fmt(C.roundTo(xn, k), k);
        h += '<div class="ms-ch6-box ok"><div class="ms-ch6-big">Converged: ' + sub(n - 1) + " and " + sub(n) + " agree to " + k + " d.p. (both give " + r + ')</div><div class="ms-ch6-small">The values agree when rounded, but <b>same when rounded is not the proof</b>. Prove it with the change of sign test.</div><div class="ms-ch6-row"><button type="button" class="primary ms-ch6-prove">Prove it in 6.3 \u2192</button></div></div>';
      } else if (st.status === "diverging") h += '<div class="ms-ch6-box warn"><div class="ms-ch6-big">Not converging</div><div>The values move away from the root or bounce around. This rearrangement does not find the root; try another one.</div></div>';
      else if (st.status === "undefined") h += '<div class="ms-ch6-box warn"><div class="ms-ch6-big">F(x) is undefined at ' + sub(n - 1) + "</div><div>For example a logarithm of a negative number, or division by zero. The iteration stops.</div></div>";
      else h += '<div class="ms-ch6-box info">Press <b>Step</b>: the new guess comes from the old guess.</div>';
      var slope = null, where = "";
      if (Bs.alpha !== null) { slope = C.deriv(Bs.F, Bs.alpha); where = "near the root \u2248 " + C.fmt(Bs.alpha, 4); }
      else if (isFinite(xn)) { slope = C.deriv(Bs.F, xn); where = "near " + sub(n); }
      if (slope !== null && isFinite(slope)) {
        h += "<div>Shape: <b>" + (slope >= 0 ? "staircase" : "cobweb (spiral)") + "</b> \u2014 the curve y = F(x) " + (slope >= 0 ? "slopes upwards" : "slopes downwards") + " where it meets y = x, so the path " + (slope >= 0 ? "climbs monotonically from one side." : "alternates from side to side.") + "</div>";
      }
      var tn = "";
      if (slope !== null && isFinite(slope)) {
        tn = "F\u2032 " + where + " \u2248 <b class=\"m\">" + C.fmtSig(slope, 3) + "</b>. ";
        tn += Math.abs(slope) < 1 ? "Since |F\u2032| < 1 the steps shrink and the iteration converges to the root. " : "Since |F\u2032| > 1 the steps grow and the iteration moves away from the root. ";
        tn += '<br><span class="ms-ch6-small">The rule |F\u2032(\u03b1)| &lt; 1 is not in the 9709 syllabus: students show convergence from a graph and from the numbers.</span>';
      } else tn = "No fixed point found near the start.";
      $("bTeacherNote").innerHTML = tn;
      if (B_PRESETS[Bs.preset] && B_PRESETS[Bs.preset].tip) h += '<div class="ms-ch6-box info ms-ch6-small">' + B_PRESETS[Bs.preset].tip + "</div>";
    }
    $("bStatus").innerHTML = h;
    var prove = $("bStatus").querySelector(".ms-ch6-prove");
    if (prove) prove.addEventListener("click", function (e) {
      e.preventDefault();
      openSection("P23-6.3");
      if (bridge.apply) bridge.apply();
      var w = document.querySelector('[data-widget="ch6-accuracy"]');
      if (w) w.scrollIntoView({ block: "nearest" });
    });
    var rows = "<tr><th>n</th><th class=\"m\">x<sub>n</sub>" + (fullOn ? "" : " (4 d.p.)") + "</th><th class=\"m\">to " + k + " d.p.</th><th>same as previous?</th></tr>";
    for (var i = 0; i < n; i++) {
      var v = Bs.xs[i], rd = C.roundTo(v, k), same = i > 0 && isFinite(v) && rd === C.roundTo(Bs.xs[i - 1], k);
      rows += '<tr class="' + (i === n - 1 ? "last " : "") + (same ? "yes" : "") + '"><td>' + (i + 1) + '</td><td class="m">' + (fullOn ? C.fmtFull(v) : C.fmt(v, 4)) + '</td><td class="m">' + (isFinite(v) ? C.fmt(rd, k) : "\u2014") + "</td><td>" + (i === 0 ? "" : same ? "Yes" : "No") + "</td></tr>";
    }
    $("bTbl").innerHTML = rows;
    $("bTblWrap").scrollTop = $("bTblWrap").scrollHeight;
    $("bStep").disabled = !Bs.F || (Bs.xs.length && !isFinite(xn));
    host.setAttribute("data-status", st.status || "");
    host.setAttribute("data-n", String(n));
    host.setAttribute("data-last", n && isFinite(xn) ? String(xn) : "");
    if (plot) plot.requestRender();
  }
  function bReset() {
    bStop();
    if (!bCompile()) { Bs.xs = []; bRefresh(); return; }
    var x1 = parseFloat($("bX1").value);
    if (!isFinite(x1)) x1 = 0;
    Bs.xs = [x1];
    Bs.k = +$("bDp").value;
    Bs.alpha = null;
    var fp = C.fixedPoints(Bs.F, x1 - 6, x1 + 6);
    fp.sort(function (u, v) { return Math.abs(u - x1) - Math.abs(v - x1); });
    Bs.alpha = fp.length ? fp[0] : null;
    bRefresh();
  }
  function bSetPreset(i) {
    var p = B_PRESETS[i];
    Bs.preset = i;
    $("bFx").value = p.F;
    $("bX1").value = niceIn(p.x1);
    $("bDp").value = String(p.k);
    $("bX1s").min = p.sr[0];
    $("bX1s").max = p.sr[1];
    $("bX1s").value = p.x1;
    plot.setRange.apply(plot, p.r);
    bReset();
  }
  function bStep() {
    if (!Bs.F || !Bs.xs.length) return false;
    var last = Bs.xs[Bs.xs.length - 1];
    if (!isFinite(last) || Math.abs(last) > 1e12) return false;
    Bs.xs.push(Bs.F(last));
    bRefresh();
    return true;
  }
  function bRun() {
    if (Bs.running) { bStop(); return; }
    if (!Bs.F) return;
    Bs.running = true;
    $("bRun").textContent = "Pause";
    var speed = +$("bSpeed").value;
    var delays = [1100, 800, 600, 450, 320, 220, 140, 80, 40, 0];
    function tick() {
      if (!Bs.running) return;
      if (bStatus().status !== "running" || Bs.xs.length >= 200) { bStop(); return; }
      if (reduced() || speed >= 10) {
        var guard = 0;
        while (guard++ < 200 && bStatus().status === "running") Bs.xs.push(Bs.F(Bs.xs[Bs.xs.length - 1]));
        bRefresh();
        bStop();
        return;
      }
      bStep();
      Bs.timer = setTimeout(tick, delays[speed - 1]);
    }
    tick();
  }
  function bDraw(c, p) {
    if (!Bs.F) return;
    p.legend([{ color: COL.axis, label: "y = x", dash: [6, 5] }, { color: COL.navy, label: "y = F(x) = " + pretty($("bFx").value) }]);
    p.curve(function (x) { return x; }, COL.axis, 1.8, [7, 5]);
    p.curve(Bs.F, COL.navy, 2.6);
    var xs = Bs.xs, n = xs.length;
    if (!n) return;
    var pts = [[xs[0], 0]];
    for (var i = 0; i < n - 1; i++) { pts.push([xs[i], xs[i + 1]]); pts.push([xs[i + 1], xs[i + 1]]); }
    var LIM = 1e6;
    c.lineWidth = 2;
    c.lineJoin = "round";
    for (var j = 1; j < pts.length; j++) {
      var a = pts[j - 1], b = pts[j];
      if (!isFinite(a[0] + a[1] + b[0] + b[1])) break;
      var x0 = clamp(p.X(a[0]), -LIM, LIM), y0 = clamp(p.Y(a[1]), -LIM, LIM), x1 = clamp(p.X(b[0]), -LIM, LIM), y1 = clamp(p.Y(b[1]), -LIM, LIM);
      var latest = j >= pts.length - 2;
      c.strokeStyle = latest ? COL.red : "rgba(37,99,235,.55)";
      c.fillStyle = latest ? COL.red : "rgba(37,99,235,.85)";
      c.beginPath();
      c.moveTo(x0, y0);
      c.lineTo(x1, y1);
      c.stroke();
      if (Math.hypot(x1 - x0, y1 - y0) > 26) drawArrow(c, x0, y0, x1, y1, 6);
    }
    var subs = "\u2080\u2081\u2082\u2083\u2084\u2085\u2086\u2087\u2088\u2089";
    for (var q = 0; q < Math.min(n, 9); q++) {
      var v = xs[q];
      if (!isFinite(v)) break;
      var Y = q === 0 ? p.Y(0) : p.Y(v);
      p.dot(v, q === 0 ? 0 : v, 3.6, COL.navy);
      p.text("x" + subs.charAt(q + 1), p.X(v) + 6, Y + (q === 0 ? 20 : (q > 0 && xs[q] > xs[q - 1] ? -9 : 17)), COL.navy, "left", 13, true);
    }
    if (bStatus().status === "converged" && Bs.alpha !== null) p.dot(Bs.alpha, Bs.alpha, 7, COL.red, "#fff", true);
    if (isFinite(xs[n - 1])) p.dot(xs[n - 1], xs[n - 1], 5.5, COL.red);
  }
  plot = new Plot(canvas, bDraw, { square: true, focus: function () { host.focus({ preventScroll: true }); } });
  $("bPreset").addEventListener("change", function () { bSetPreset(+this.value); });
  $("bFx").addEventListener("input", function () { var last = B_PRESETS.length - 1; $("bPreset").value = String(last); Bs.preset = last; bReset(); });
  $("bX1").addEventListener("input", function () {
    var v = parseFloat(this.value);
    if (!isFinite(v)) return;
    var s = $("bX1s");
    if (v < +s.min) s.min = v;
    if (v > +s.max) s.max = v;
    s.value = v;
    bReset();
  });
  $("bX1s").addEventListener("input", function () { $("bX1").value = niceIn(parseFloat(this.value)); bReset(); });
  $("bDp").addEventListener("change", function () { Bs.k = +this.value; bRefresh(); });
  $("bStep").addEventListener("click", function () { bStop(); bStep(); });
  $("bRun").addEventListener("click", bRun);
  $("bReset").addEventListener("click", bReset);
  $("bFull").addEventListener("change", bRefresh);
  $("bTeacher").addEventListener("change", function () { $("bTeacherNote").style.display = this.checked ? "" : "none"; });
  $("bSpeed").addEventListener("input", function () {
    $("bSpeedL").textContent = this.value >= 10 ? "instant" : "level " + this.value;
    if (Bs.running) { bStop(); bRun(); }
  });
  zoomX.addEventListener("click", function () {
    var n = Bs.xs.length, v = Bs.xs[n - 1];
    if (!isFinite(v)) return;
    var w = Math.max(Math.abs(Bs.xs[n - 1] - (Bs.xs[n - 2] !== undefined ? Bs.xs[n - 2] : v)) * 6, 1e-4);
    plot.animateTo(plot.viewFor(v - w, v + w, v - w * plot.h / plot.w, v + w * plot.h / plot.w), 700);
  });
  bindKeys(host, { space: function () { bStop(); bStep(); }, zoom: function (f) { plot.zoomCentre(f); }, reset: function () { plot.resetView(); }, again: bReset });
  bFill();
  bSetPreset(0);
  watchShow(host, plot);
  host.setAttribute("data-ready", "1");
}
function mountC(host) {
  var C = Core;
  var C_PRESETS = [
  { label: 'Worked Example 6.4:  x\u00b2 + x \u2212 3 = 0,  x = 3/x \u2212 1,  x\u2081 = \u22122.5', f: 'x\u00b2 + x \u2212 3', F: '3/x \u2212 1', x1: -2.5, letter: '\u03b1', k: 2, note: 'Book form: f(x) = x\u00b2 + x \u2212 3.' },
  { label: 'Worked Example 6.5:  e\u02e3 \u2212 1 = 2x,  x = ln(2x + 1),  x\u2081 = 1', f: 'e^x \u2212 1 \u2212 2x', F: 'ln(2x + 1)', x1: 1, letter: '\u03b2', k: 2, note: 'Book form: f(x) = e\u02e3 \u2212 1 \u2212 2x. Bounds 1.255 and 1.265 for \u03b2 = 1.26.' },
  { label: 'Exercise 6B Q1:  x\u00b3 + 5x \u2212 7 = 0,  x = (7 \u2212 x\u00b3)/5,  x\u2081 = 1.1', f: 'x\u00b3 + 5x \u2212 7', F: '(7 \u2212 x\u00b3)/5', x1: 1.1, letter: '\u03b1', k: 2, note: 'f(x) = x\u00b3 + 5x \u2212 7.' },
  { label: 'Worked Example 6.2 equation:  x\u2075 + x \u2212 1 = 0,  x = \u2075\u221a(1 \u2212 x)', f: 'x\u2075 + x \u2212 1', F: '(1 \u2212 x)^(1/5)', x1: 0.5, letter: '\u03b1', k: 2, note: 'f(x) = x\u2075 + x \u2212 1; root \u2248 0.7549, so 0.75 to 2 d.p.' },
  { label: 'From tab B: use the F(x) there, f(x) = x \u2212 F(x)', f: null, F: null, x1: 0, letter: '\u03b1', k: 2, note: 'Here f(x) = x \u2212 F(x). The signs may be the other way round from the book\u2019s form, but there must still be a change of sign.' },
  { label: 'Custom f(x)\u2026', f: 'x\u00b2 \u2212 2', F: null, x1: 1, letter: '\u03b1', k: 2, manual: 1.4142, note: 'Type f(x) and the root value yourself.' }
];
  var nodes = {};
  function $(id) { return nodes[id]; }
  host.classList.add("ms-ch6");
  var plot;
  var card = el("div", "ms-ch6-plotcard");
  var tools = el("div", "ms-ch6-tools");
  var canvas = document.createElement("canvas");
  canvas.setAttribute("aria-label", "Graph of f with the two bounds");
  var cv = el("div", "ms-ch6-cv");
  cv.appendChild(canvas);
  var zoomB = btn("primary", "Zoom to bounds");
  tools.appendChild(btn("ms-ch6-sq", "+", function () { plot.zoomCentre(1.5); }));
  tools.appendChild(btn("ms-ch6-sq", "\u2212", function () { plot.zoomCentre(1 / 1.5); }));
  tools.appendChild(btn("", "Reset view", function () { plot.resetView(); }));
  tools.appendChild(zoomB);
  tools.appendChild(el("span", "ms-ch6-hint", "drag to pan \u00b7 scroll / pinch to zoom"));
  card.appendChild(tools);
  card.appendChild(cv);
  var stack = el("div", "ms-ch6-stack");
  var c1 = el("div", "ms-ch6-card");
  var title = el("p", "ms-ch6-h", "Prove the answer is correct to \\(k\\) d.p.");
  nodes.cPreset = document.createElement("select");
  nodes.cPreset.setAttribute("aria-label", "Choose an example");
  nodes.cForm = el("div", "ms-ch6-formula");
  nodes.cFx = textIn("f of x");
  nodes.cErr = el("div", "ms-ch6-err", "");
  nodes.cFnote = el("div", "ms-ch6-small", "");
  nodes.cVal = document.createElement("input");
  nodes.cVal.type = "number";
  nodes.cVal.step = "any";
  nodes.cVal.setAttribute("aria-label", "Root from the iteration");
  nodes.cK = dpSelect();
  nodes.cK.setAttribute("aria-label", "rounded to");
  var vrow = el("div", "ms-ch6-row");
  vrow.appendChild(el("label", "", "Root from the iteration"));
  vrow.appendChild(nodes.cVal);
  vrow.appendChild(el("label", "", "rounded to"));
  vrow.appendChild(nodes.cK);
  c1.appendChild(title);
  c1.appendChild(el("label", "ms-ch6-small", "Choose an example"));
  c1.appendChild(nodes.cPreset);
  c1.appendChild(nodes.cForm);
  c1.appendChild(el("label", "", "f(x) ="));
  c1.appendChild(nodes.cFx);
  c1.appendChild(nodes.cErr);
  c1.appendChild(nodes.cFnote);
  c1.appendChild(vrow);
  c1.appendChild(el("div", "ms-ch6-small", "Try a wrong value (for example \u22122.31): the proof then fails."));
  var c2 = el("div", "ms-ch6-card");
  c2.appendChild(el("p", "ms-ch6-h", "Change of sign test"));
  nodes.cVals = el("div", "ms-ch6-vals");
  nodes.cVerdict = el("div", "");
  nodes.cVerdict.setAttribute("aria-live", "polite");
  nodes.cSentence = el("div", "ms-ch6-sentence", "");
  var copy = btn("", "Copy sentence");
  nodes.cCopied = el("span", "ms-ch6-small", "");
  var crow = el("div", "ms-ch6-row");
  crow.appendChild(copy);
  crow.appendChild(nodes.cCopied);
  c2.appendChild(nodes.cVals);
  c2.appendChild(nodes.cVerdict);
  c2.appendChild(el("p", "ms-ch6-h", "Model exam sentence"));
  c2.appendChild(nodes.cSentence);
  c2.appendChild(crow);
  c2.appendChild(el("div", "ms-ch6-small", "In the exam also write: f is continuous (or sketch the graph)."));
  stack.appendChild(c1);
  stack.appendChild(c2);
  stack.appendChild(el("div", "ms-ch6-small", "The sign change on the bounds is the proof."));
  host.appendChild(card);
  host.appendChild(stack);
  typeset(title);
  var Cs = { f: null, preset: 0, letter: "\u03b1", r: null, needView: false };
  function cFill() { fillSelect($("cPreset"), C_PRESETS); }
  function cFromB() { return "x \u2212 (" + (bridge.fx || "3/x \u2212 1") + ")"; }
  function cCompile() {
    try { Cs.f = C.compile($("cFx").value); $("cErr").textContent = ""; return true; }
    catch (e) { $("cErr").textContent = e.message; Cs.f = null; return false; }
  }
  function cCompute() {
    if (!Cs.f) return null;
    var val = parseFloat($("cVal").value), k = +$("cK").value;
    if (!isFinite(val)) return null;
    var r = C.proof(Cs.f, val, k, Cs.letter);
    r.k = k;
    r.val = val;
    return r;
  }
  function cViewFor(r, wide) {
    var w = r.b.upper - r.b.lower, pad = wide ? 1.2 : 0.4;
    var ym = Math.max(Math.abs(r.fl), Math.abs(r.fu)) * 1.7;
    if (!isFinite(ym) || ym === 0) ym = w;
    return [r.b.lower - w * pad, r.b.upper + w * pad, -ym, ym];
  }
  function cUpdate(resetView) {
    showEq($("cForm"), [["f(x)=", $("cFx").value]]);
    if (!cCompile()) {
      $("cVals").innerHTML = "";
      $("cVerdict").innerHTML = '<div class="ms-ch6-box warn">Fix f(x) above to continue.</div>';
      $("cSentence").textContent = "";
      Cs.r = null;
      host.setAttribute("data-ok", "0");
      if (plot) plot.requestRender();
      return;
    }
    var r = cCompute();
    Cs.r = r;
    if (!r) {
      $("cVals").innerHTML = "";
      $("cVerdict").innerHTML = '<div class="ms-ch6-box info">Enter the root value from your iteration.</div>';
      $("cSentence").textContent = "";
      host.setAttribute("data-ok", "0");
      if (plot) plot.requestRender();
      return;
    }
    var k = r.k, L = C.fmt(r.b.lower, k + 1), U = C.fmt(r.b.upper, k + 1), ltr = Cs.letter;
    $("cVals").innerHTML =
      '<div class="k">Value rounded to ' + k + ' d.p.</div><div class="m"><b>' + ltr + " = " + C.fmt(r.b.rounded, k) + "</b></div>" +
      '<div class="k">Bounds</div><div class="m">' + L + " &lt; " + ltr + " &lt; " + U + "</div>" +
      '<div class="k m">f(' + L + ')</div><div><b class="m">' + C.fmtSig(r.fl, 4) + "</b> " + signBadge(r.fl) + "</div>" +
      '<div class="k m">f(' + U + ')</div><div><b class="m">' + C.fmtSig(r.fu, 4) + "</b> " + signBadge(r.fu) + "</div>";
    if (r.ok) {
      $("cVerdict").innerHTML = '<div class="ms-ch6-box ok"><div class="ms-ch6-big">Change of sign \u21d2 root between ' + L + " and " + U + "</div><div>So " + ltr + " = " + C.fmt(r.b.rounded, k) + " to " + k + " d.p. \u2014 <b>the sign change on the bounds is the proof.</b></div></div>";
      $("cSentence").textContent = r.sentence;
    } else {
      $("cVerdict").innerHTML = '<div class="ms-ch6-box bad"><div class="ms-ch6-big">No change of sign: the proof fails</div><div>' + (isFinite(r.fl) && isFinite(r.fu) ? "f has the same sign at both bounds, so this value is not shown to be correct to " + k + " d.p. Check the iteration, the rounding, or the function f." : "f is undefined at a bound.") + "</div></div>";
      $("cSentence").textContent = "\u2014";
    }
    host.setAttribute("data-ok", r.ok ? "1" : "0");
    host.setAttribute("data-lower", String(r.b.lower));
    host.setAttribute("data-upper", String(r.b.upper));
    if ((resetView === true || Cs.needView) && plot) {
      var vr = cViewFor(r, true);
      plot.setRange(vr[0], vr[1], vr[2], vr[3]);
      Cs.needView = false;
      plot.range = cViewFor(r, true);
    } else if (plot) plot.requestRender();
  }
  function cSetPresetByIndex(i, keepB) {
    var p = C_PRESETS[i];
    Cs.preset = i;
    $("cPreset").value = String(i);
    Cs.letter = p.letter;
    var fx = p.f;
    if (p.f === null) fx = cFromB();
    $("cFx").value = fx;
    $("cK").value = String(p.k);
    var val;
    if (p.F) {
      var rr = C.runUntil(C.compile(p.F), p.x1, 8, 500);
      val = rr.xs[rr.xs.length - 1];
    } else if (p.f === null) val = bridge.x;
    else val = p.manual;
    if (!keepB) $("cVal").value = niceIn(val);
    $("cFnote").textContent = p.note;
    cUpdate(true);
  }
  function cDraw(c, p) {
    if (!Cs.f) return;
    p.legend([{ color: COL.navy, label: "y = f(x) = " + pretty($("cFx").value) }]);
    var r = Cs.r;
    if (r) {
      var X0 = p.X(r.b.lower), X1 = p.X(r.b.upper);
      c.fillStyle = "rgba(37,99,235,.12)";
      c.fillRect(X0, 0, X1 - X0, p.h);
      c.strokeStyle = COL.navy;
      c.lineWidth = 5;
      c.lineCap = "round";
      c.beginPath();
      c.moveTo(X0, p.Y(0));
      c.lineTo(X1, p.Y(0));
      c.stroke();
      c.lineCap = "butt";
    }
    p.curve(Cs.f, COL.navy, 2.6);
    if (!r) return;
    [[r.b.lower, r.fl], [r.b.upper, r.fu]].forEach(function (q) {
      var col = q[1] > 0 ? COL.teal : COL.amber;
      if (isFinite(q[1])) { p.vline(q[0], 0, q[1], col, [5, 4], 1.6); p.dot(q[0], q[1], 6.5, col); }
      var Yd = clamp(p.Y(isFinite(q[1]) ? q[1] : 0), 24, p.h - 14);
      p.vline(q[0], -1e12, 1e12, "rgba(37,99,235,.45)", [2, 4], 1.2);
      p.text(C.fmt(q[0], r.k + 1), p.X(q[0]), p.h - 12, COL.navy, "center", 14, false);
      if (isFinite(q[1])) p.text("f = " + C.fmtSig(q[1], 3), p.X(q[0]) + 10, Yd + (q[1] > 0 ? -10 : 18), col, "left", 13);
    });
    if (isFinite(r.val)) p.dot(r.val, 0, 4.2, COL.red);
  }
  plot = new Plot(canvas, cDraw, { focus: function () { host.focus({ preventScroll: true }); } });
  $("cPreset").addEventListener("change", function () { Cs.needView = false; cSetPresetByIndex(+this.value); });
  $("cFx").addEventListener("input", function () {
    var last = C_PRESETS.length - 1;
    $("cPreset").value = String(last);
    Cs.preset = last;
    Cs.letter = C_PRESETS[last].letter;
    $("cFnote").textContent = C_PRESETS[last].note;
    cUpdate(true);
  });
  $("cVal").addEventListener("input", function () { cUpdate(true); });
  $("cK").addEventListener("change", function () { cUpdate(true); });
  zoomB.addEventListener("click", function () {
    var r = Cs.r;
    if (!r) return;
    var v = cViewFor(r, false);
    plot.animateTo(plot.viewFor(v[0], v[1], v[2], v[3]), reduced() ? 0 : 900);
  });
  copy.addEventListener("click", function () {
    var t = $("cSentence").textContent;
    function done(ok) {
      $("cCopied").textContent = ok ? "Copied." : "Select the text and copy it.";
      setTimeout(function () { $("cCopied").textContent = ""; }, 2500);
    }
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(t).then(function () { done(true); }, function () { done(false); });
    else done(false);
  });
  bindKeys(host, { zoom: function (f) { plot.zoomCentre(f); }, reset: function () { plot.resetView(); } });
  bridge.apply = function () {
    var i = C_PRESETS.length - 2;
    cSetPresetByIndex(i, true);
    $("cVal").value = niceIn(bridge.x);
    $("cK").value = String(bridge.k || 2);
    cUpdate(true);
    host.setAttribute("data-from", "iteration");
  };
  cFill();
  cSetPresetByIndex(0);
  watchShow(host, plot);
  host.setAttribute("data-ready", "1");
}
function register() {
  var W = root.msWidget;
  if (!W || !W.kinds) { setTimeout(register, 30); return; }
  if (W.kinds.__ch6) { if (W.scan) W.scan(root.document); return; }
  W.kinds.__ch6 = true;
  function kind(name, mount) {
    W.kinds[name] = function (host) {
      if (!host || host.getAttribute("data-mounted") === "1") return null;
      host.setAttribute("data-mounted", "1");
      host.querySelectorAll(".ms-widget-fallback").forEach(function (f) { f.hidden = true; });
      mount(host);
      return null;
    };
  }
  kind("ch6-change-of-sign", mountA);
  kind("ch6-iteration", mountB);
  kind("ch6-accuracy", mountC);
  if (W.scan) W.scan(root.document);
}
if (root.document.readyState === "loading") root.document.addEventListener("DOMContentLoaded", register);
else register();

})(typeof window !== "undefined" ? window : global);
