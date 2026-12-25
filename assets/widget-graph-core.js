(function (root) {
"use strict";
var MINUS = '\u2212';
var SUP = {'0':'\u2070','1':'\u00b9','2':'\u00b2','3':'\u00b3','4':'\u2074','5':'\u2075','6':'\u2076','7':'\u2077','8':'\u2078','9':'\u2079','-':'\u207b','+':'\u207a'};
function supStr(s) { return String(s).split('').map(function (c) { return SUP[c] || c; }).join(''); }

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
function fmtFull(v) {
  if (isNaN(v)) return 'undefined';
  if (!isFinite(v)) return v > 0 ? '+\u221e' : MINUS + '\u221e';
  var s = String(+v.toPrecision(15));
  var m = /^(-?[\d.]+)e([+-])(\d+)$/.exec(s);
  if (m) s = m[1] + '\u00d710' + supStr((m[2] === '-' ? '-' : '') + m[3]);
  return fixMinus(s);
}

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
function segment(word) {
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
  var n = 1 / e;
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
      if (isOp('^')) { p++; pw = atomSimple(); }
      var arg;
      if (isOp('(')) { p++; arg = expr(); if (!isOp(')')) throw new Error('Missing closing bracket.'); p++; }
      else {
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

function compile(src, opts) {
  var f = build(parse(src), !!(opts && opts.deg));
  return function (x) { var y = f(x); return (typeof y === 'number') ? y : NaN; };
}

function sgn(v) { return v > 0 ? 1 : v < 0 ? -1 : 0; }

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
    if (y === 0) continue;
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
function tangentAt(f, x) {
  var y = f(x), m = deriv(f, x);
  return { x: x, y: y, m: m, c: isFinite(y) && isFinite(m) ? y - m * x : NaN };
}
function touchZeros(g, lo, hi) {
  var N = 900, h = (hi - lo) / N, out = [], a = g(lo), b = g(Math.min(hi, lo + h));
  for (var i = 2; i <= N; i++) {
    var x = i === N ? hi : lo + i * h, c = g(x), xm = lo + (i - 1) * h;
    if (isFinite(a) && isFinite(b) && isFinite(c) && Math.abs(b) <= Math.abs(a) && Math.abs(b) <= Math.abs(c) && Math.abs(b) < 0.25) {
      var L = xm - h, R = xm + h;
      for (var k = 0; k < 36; k++) {
        var m1 = L + (R - L) / 3, m2 = R - (R - L) / 3;
        if (Math.abs(g(m1)) < Math.abs(g(m2))) R = m2; else L = m1;
      }
      var r = 0.5 * (L + R), gr = g(r);
      if (isFinite(r) && r >= lo && r <= hi && isFinite(gr) && Math.abs(gr) < 1e-4) out.push(r);
    }
    a = b; b = c;
  }
  return out;
}
function stationaryPoints(f, lo, hi) {
  if (typeof f !== "function" || !(hi > lo)) return [];
  var fp = function (x) { return deriv(f, x); };
  var xs = intersections(fp, lo, hi).xs.concat(touchZeros(fp, lo, hi));
  xs.sort(function (p, q) { return p - q; });
  var span = hi - lo, out = [];
  xs.forEach(function (x) {
    var y = f(x), d1 = fp(x);
    if (!isFinite(y) || Math.abs(y) > 1e6 || !isFinite(d1) || Math.abs(d1) > 5e-3) return;
    var step = Math.max(1e-3, Math.min(0.05, span * 0.02));
    var left = fp(x - step), right = fp(x + step), d2 = deriv(fp, x);
    if (!isFinite(f(x - step)) || !isFinite(f(x + step))) return;
    var kind = "inflection";
    if (isFinite(d2) && Math.abs(d2) > 1e-3) kind = d2 > 0 ? "min" : "max";
    else if (isFinite(left) && isFinite(right) && left > 1e-4 && right < -1e-4) kind = "max";
    else if (isFinite(left) && isFinite(right) && left < -1e-4 && right > 1e-4) kind = "min";
    if (out.length && Math.abs(out[out.length - 1].x - x) < step) return;
    out.push({ x: x, y: y, d2: d2, kind: kind });
  });
  return out;
}

function isVal(y) { return typeof y === 'number' && isFinite(y) && Math.abs(y) < 1e12; }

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

function runUntil(F, x1, k, max) {
  var xs = [x1], st;
  for (var i = 0; i < (max || 200); i++) {
    st = analyse(xs, k);
    if (st.status !== 'running') break;
    xs.push(F(xs[xs.length - 1]));
  }
  return { xs: xs, st: analyse(xs, k) };
}

function proof(f, value, k, letter) {
  var b = bounds(value, k), fl = f(b.lower), fu = f(b.upper), ok = isFinite(fl) && isFinite(fu) && sgn(fl) * sgn(fu) < 0;
  var L = fmt(b.lower, k + 1), U = fmt(b.upper, k + 1);
  var sentence = 'f(' + L + ') = ' + truncSig(fl, 3) + ' ' + (fl > 0 ? '> 0' : fl < 0 ? '< 0' : '= 0') +
    ', f(' + U + ') = ' + truncSig(fu, 3) + ' ' + (fu > 0 ? '> 0' : fu < 0 ? '< 0' : '= 0') +
    ', change of sign so ' + letter + ' = ' + fmt(b.rounded, k) + ' (' + k + ' d.p.)';
  return { b: b, fl: fl, fu: fu, ok: ok, sentence: sentence };
}

var COL = { ink: "#1d2433", muted: "#6b7280", navy: "#2563eb", gold: "#1d4ed8", teal: "#047857", amber: "#b45309", red: "#b91c1c", grid: "#e5e7eb", axis: "#6b7280", bg: "#ffffff", curveH: "#047857" };
var FONT = "system-ui, sans-serif";
function reduced() { return !!(window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches); }
function clamp(v, lo, hi) { return Math.max(lo, Math.min(hi, v)); }
function nice(v) { if (!isFinite(v)) return fmt(v, 0); return fmt(+v.toFixed(8), 8).replace(/(\.\d*?)0+$/, "$1").replace(/\.$/, ""); }
function niceIn(v) { return String(+(+v).toFixed(10)); }
function pretty(src) {
  var SUPM = { "0": "\u2070", "1": "\u00b9", "2": "\u00b2", "3": "\u00b3", "4": "\u2074", "5": "\u2075", "6": "\u2076", "7": "\u2077", "8": "\u2078", "9": "\u2079" };
  return String(src).replace(/\^(\d+)(?![\d.]*[a-z(])/g, function (_, d) { return d.split("").map(function (c) { return SUPM[c] || c; }).join(""); }).replace(/\^x\b/g, "\u02e3").replace(/\*/g, "\u00d7").replace(/-/g, MINUS).replace(/\bpi\b/g, "\u03c0");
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
  var self = {
    cv: canvas,
    ctx: canvas.getContext("2d"),
    drawFn: drawFn,
    opts: opts || {},
    w: 0,
    h: 0,
    dpr: 1,
    view: { cx: 0, cy: 0, sx: 60, sy: 60 },
    range: null,
    viewAt: { w: 0, h: 0 },
    pending: null,
    anim: null,
    queued: false,
    pointers: {},
    drag: null,
    handle: null
  };
  self.X = function (x) { return self.w / 2 + (x - self.view.cx) * self.view.sx; };
  self.Y = function (y) { return self.h / 2 - (y - self.view.cy) * self.view.sy; };
  self.x = function (px) { return self.view.cx + (px - self.w / 2) / self.view.sx; };
  self.y = function (py) { return self.view.cy - (py - self.h / 2) / self.view.sy; };
  self.resize = function () {
    var r = self.cv.parentNode.getBoundingClientRect(), w = Math.round(r.width), h = Math.round(r.height);
    if (w < 2 || h < 2) return;
    var dpr = window.devicePixelRatio || 1;
    if (w === self.w && h === self.h && dpr === self.dpr) return;
    var ow = self.w, oh = self.h;
    self.w = w;
    self.h = h;
    self.dpr = dpr;
    self.cv.width = Math.round(w * dpr);
    self.cv.height = Math.round(h * dpr);
    if (self.pending) {
      var p = self.pending;
      self.pending = null;
      self.setRange(p[0], p[1], p[2], p[3], true);
    } else if (ow > 2 && self.range && self.viewAt.w > 2) {
      var fx = w / self.viewAt.w, fy = h / self.viewAt.h;
      if (fx > 1.25 || fy > 1.25 || fx < 0.8 || fy < 0.8) {
        self.anim = null;
        self.view = self.viewFor(self.range[0], self.range[1], self.range[2], self.range[3]);
        self.viewAt = { w: w, h: h };
      }
    }
    self.requestRender();
  };
  self.viewFor = function (x0, x1, y0, y1) {
    if (!(x1 > x0) || !(y1 > y0)) return self.view;
    if (self.opts.square) {
      var s = Math.min(self.w / (x1 - x0), self.h / (y1 - y0));
      return { cx: (x0 + x1) / 2, cy: (y0 + y1) / 2, sx: s, sy: s };
    }
    return { cx: (x0 + x1) / 2, cy: (y0 + y1) / 2, sx: self.w / (x1 - x0), sy: self.h / (y1 - y0) };
  };
  self.setRange = function (x0, x1, y0, y1, noStore) {
    if (!noStore) self.range = [x0, x1, y0, y1];
    if (self.w < 2) { self.pending = [x0, x1, y0, y1]; return; }
    self.anim = null;
    self.view = self.viewFor(x0, x1, y0, y1);
    self.viewAt = { w: self.w, h: self.h };
    self.requestRender();
  };
  self.resetView = function () { if (self.range) self.animateTo(self.viewFor.apply(self, self.range), 450); };
  self.animateTo = function (v, ms) {
    if (self.w < 2) return;
    if (reduced()) { self.anim = null; self.view = v; self.requestRender(); return; }
    var a = self.view, t0 = performance.now(), sw = self.w, sh = self.h;
    self.anim = { from: { cx: a.cx, cy: a.cy, sx: a.sx, sy: a.sy }, to: v, t0: t0, ms: ms || 600 };
    (function tick(now) {
      var an = self.anim;
      if (!an || an.to !== v) return;
      if (self.w !== sw || self.h !== sh) {
        var fx = sw > 2 ? self.w / sw : 1, fy = sh > 2 ? self.h / sh : 1;
        if (fx > 1.25 || fy > 1.25 || fx < 0.8 || fy < 0.8) {
          self.anim = null;
          if (self.range) {
            self.view = self.viewFor(self.range[0], self.range[1], self.range[2], self.range[3]);
            self.viewAt = { w: self.w, h: self.h };
          }
          self.requestRender();
          return;
        }
      }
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
  self.zoomAt = function (px, py, f, mode) {
    self.anim = null;
    var v = self.view, x = self.x(px), y = self.y(py);
    var fx = mode === "y" ? 1 : f, fy = mode === "x" ? 1 : f;
    v.sx = clamp(v.sx * fx, 1e-3, 1e10);
    v.sy = clamp(v.sy * fy, 1e-3, 1e10);
    v.cx = x - (px - self.w / 2) / v.sx;
    v.cy = y + (py - self.h / 2) / v.sy;
    self.requestRender();
  };
  self.zoomCentre = function (f) { self.zoomAt(self.w / 2, self.h / 2, f); };
  self.requestRender = function () {
    if (self.queued) return;
    self.queued = true;
    requestAnimationFrame(function () { self.queued = false; self.render(); });
  };
  self._pinch = function () {
    var ids = Object.keys(self.pointers), a = self.pointers[ids[0]], b = self.pointers[ids[1]];
    return { d: Math.max(10, Math.hypot(a[0] - b[0], a[1] - b[1])), c: [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2] };
  };
  self.halo = function (text, x, y) {
    var c = self.ctx;
    c.lineWidth = 4;
    c.strokeStyle = "rgba(255,255,255,.92)";
    c.lineJoin = "round";
    c.strokeText(text, x, y);
    c.fillText(text, x, y);
  };
  self.render = function () {
    if (self.w < 2) return;
    var c = self.ctx, w = self.w, h = self.h, v = self.view;
    c.setTransform(self.dpr, 0, 0, self.dpr, 0, 0);
    c.clearRect(0, 0, w, h);
    c.fillStyle = COL.bg;
    c.fillRect(0, 0, w, h);
    if (!self.opts.bare) {
    var x0 = self.x(0), x1 = self.x(w), yTop = self.y(0), yBot = self.y(h);
    var tx = niceStep(90 / v.sx), ty = niceStep(60 / v.sy);
    var dx = Math.max(0, -Math.floor(Math.log10(tx) + 1e-9)), dy = Math.max(0, -Math.floor(Math.log10(ty) + 1e-9));
    c.font = "13px " + FONT;
    var k, X, Y;
    c.lineWidth = 1;
    c.strokeStyle = COL.grid;
    c.beginPath();
    for (k = Math.ceil(x0 / tx); k * tx <= x1; k++) { X = Math.round(self.X(k * tx)) + 0.5; c.moveTo(X, 0); c.lineTo(X, h); }
    for (k = Math.ceil(yBot / ty); k * ty <= yTop; k++) { Y = Math.round(self.Y(k * ty)) + 0.5; c.moveTo(0, Y); c.lineTo(w, Y); }
    c.stroke();
    var ax = self.X(0), ay = self.Y(0);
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
      X = self.X(xv);
      if (X < 14 || X > w - 14) continue;
      if (self.opts.avoid && self.opts.avoid().some(function (q) { return Math.abs(q - X) < 22; })) continue;
      self.halo(fmt(xv, dx), X, ly);
    }
    c.textAlign = "right";
    c.textBaseline = "middle";
    var lx = clamp(ax - 6, 46, w - 4);
    for (k = Math.ceil(yBot / ty); k * ty <= yTop; k++) {
      var yv = k * ty;
      if (Math.abs(yv) < ty * 1e-9) continue;
      Y = self.Y(yv);
      if (Y < 10 || Y > h - 10) continue;
      self.halo(fmt(yv, dy), lx, Y);
    }
    c.textAlign = "left";
    c.textBaseline = "alphabetic";
    c.fillStyle = COL.ink;
    c.font = "italic 14px " + FONT;
    if (ay >= 0 && ay <= h) self.halo(self.opts.xName || "x", w - 16, clamp(ay - 8, 14, h - 4));
    if (ax >= 0 && ax <= w) self.halo(self.opts.yName || "y", clamp(ax + 8, 2, w - 14), 16);
    c.font = "13px " + FONT;
    }
    c.save();
    c.beginPath();
    c.rect(0, 0, w, h);
    c.clip();
    self.drawFn(c, self);
    c.restore();
  };
  self.curve = function (f, color, lw, dash) {
    var c = self.ctx, w = self.w, h = self.h, pen = false, prevPy = 0, prevY = 0;
    c.save();
    c.strokeStyle = color;
    c.lineWidth = lw;
    c.lineJoin = "round";
    c.setLineDash(dash || []);
    c.beginPath();
    var LIM = 1e5;
    for (var px = -1; px <= w + 1; px += 1) {
      var y = f(self.x(px));
      if (!isFinite(y)) { pen = false; continue; }
      var py = clamp(self.Y(y), -LIM, LIM);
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
  self.dot = function (x, y, r, fill, stroke, hollow) {
    var c = self.ctx, X = self.X(x), Y = self.Y(y), off = Y < 8 || Y > self.h - 8;
    Y = clamp(Y, 8, self.h - 8);
    c.beginPath();
    c.arc(X, Y, r, 0, 6.2832);
    if (hollow || off) { c.fillStyle = "#fff"; c.fill(); c.lineWidth = 2.4; c.strokeStyle = fill; c.stroke(); }
    else { c.fillStyle = fill; c.fill(); c.lineWidth = 1.5; c.strokeStyle = stroke || "#fff"; c.stroke(); }
  };
  self.vline = function (x, y0, y1, color, dash, lw) {
    var c = self.ctx;
    c.save();
    c.strokeStyle = color;
    c.lineWidth = lw || 1.5;
    c.setLineDash(dash || []);
    c.beginPath();
    c.moveTo(self.X(x), clamp(self.Y(y0), -1e5, 1e5));
    c.lineTo(self.X(x), clamp(self.Y(y1), -1e5, 1e5));
    c.stroke();
    c.restore();
  };
  self.text = function (t, x, y, color, align, size, italic) {
    var c = self.ctx;
    c.save();
    c.fillStyle = color || COL.ink;
    c.textAlign = align || "left";
    c.textBaseline = "alphabetic";
    c.font = (italic ? "italic " : "") + (size || 14) + "px " + FONT;
    self.halo(t, x, y);
    c.restore();
  };
  self.legend = function (items) {
    var c = self.ctx, y = 18;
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
  self._bind = function () {
    var s = self, cv = self.cv;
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
        if (s.opts.hit) cv.style.cursor = s.opts.hit(p[0], p[1]) ? (s.opts.cursor || "ew-resize") : "";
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
  self._bind();
  if (window.ResizeObserver) new ResizeObserver(function () { self.resize(); }).observe(canvas.parentNode);
  window.addEventListener("resize", function () { self.resize(); });
  self.resize();
  return self;
}
function drawArrow(c, x0, y0, x1, y1, size) {
  var a = Math.atan2(y1 - y0, x1 - x0), mx = (x0 + x1) / 2, my = (y0 + y1) / 2;
  c.beginPath();
  c.moveTo(mx + Math.cos(a) * size, my + Math.sin(a) * size);
  c.lineTo(mx - Math.cos(a) * size + Math.sin(a) * size * 0.6, my - Math.sin(a) * size - Math.cos(a) * size * 0.6);
  c.lineTo(mx - Math.cos(a) * size - Math.sin(a) * size * 0.6, my - Math.sin(a) * size + Math.cos(a) * size * 0.6);
  c.closePath();
  c.fill();
}

var api = {
  MINUS: MINUS, fmt: fmt, fmtSig: fmtSig, fmtFull: fmtFull, truncSig: truncSig, roundTo: roundTo, bounds: bounds, supStr: supStr,
  compile: compile, sgn: sgn, isVal: isVal, scanInterval: scanInterval, verdictA: verdictA, bisectStep: bisectStep, intersections: intersections, deriv: deriv, tangentAt: tangentAt, stationaryPoints: stationaryPoints,
  fixedPoints: fixedPoints, analyse: analyse, iterate: iterate, runUntil: runUntil, proof: proof,
  COL: COL, reduced: reduced, clamp: clamp, nice: nice, niceIn: niceIn, pretty: pretty, toTex: toTex, showEq: showEq, typeset: typeset,
  el: el, btn: btn, fillSelect: fillSelect, dpSelect: dpSelect, check: check, numRange: numRange, textIn: textIn, signBadge: signBadge,
  watchShow: watchShow, bindKeys: bindKeys, Plot: Plot, drawArrow: drawArrow
};
root.msGraph = api;
if (typeof module !== "undefined" && module.exports) module.exports = api;
})(typeof window !== "undefined" ? window : global);
