(function (root) {
"use strict";
var E = root.msExact;
if (!E && typeof require === "function") E = require("./widget-exact.js");
if (!root.msPF && typeof require === "function") require("./widget-kinds-pf.js");
var PF = root.msPF;
var Q = E.Q, P = E.poly;
var Z = Q.make(0), ONE = Q.make(1);
var SUP = { 2: "\u00b2", 3: "\u00b3", 4: "\u2074", 5: "\u2075", 6: "\u2076" };
var MODES = [
  { id: "1bx", label: "(1 + bx)\u207f" },
  { id: "abx", label: "(a + bx)\u207f" },
  { id: "pf", label: "Fraction \u2192 PF \u2192 expand" }
];
function absQ(q) { return q[0] < 0n ? Q.neg(q) : q; }
function asQ(v) { return v && v.length === 2 && typeof v[0] === "bigint" ? v : Q.parse(String(v == null ? "" : v).trim()); }
function rat(s, msg) {
  var q = asQ(s);
  return q ? { q: q } : { error: msg || "Enter a rational, such as 3/2 or -1" };
}
function parseN(s) {
  var q = asQ(s);
  if (!q) return { error: "Enter n as a rational, such as 1/3 or -2" };
  var p = q[0], d = q[1], ap = p < 0n ? -p : p;
  if (ap > 12n) return { error: "|p| is at most 12" };
  if (d > 4n) return { error: "q is 1, 2, 3 or 4" };
  return { n: q, p: p, q: d };
}
function joinSp(bits) {
  var s = "", i, t;
  for (i = 0; i < bits.length; i++) {
    t = bits[i];
    if (!t) continue;
    if (!s) s = (t.sign < 0 ? "-" : "") + t.text;
    else s += (t.sign < 0 ? " - " : " + ") + t.text;
  }
  return s || "0";
}
function joinTight(bits) {
  var s = "", i, t;
  for (i = 0; i < bits.length; i++) {
    t = bits[i];
    if (!t) continue;
    if (!s) s = (t.sign < 0 ? "-" : "") + t.text;
    else s += (t.sign < 0 ? "-" : "+") + t.text;
  }
  return s || "0";
}
function powX(k) { return k === 0 ? "" : k === 1 ? "x" : "x" + (SUP[k] || "^" + k); }
function coeffBit(c, k) {
  if (Q.is0(c)) return null;
  var sign = c[0] < 0n ? -1 : 1, mag = sign < 0 ? Q.neg(c) : c, n = mag[0], d = mag[1], xs = powX(k), body;
  if (k === 0) body = Q.str(mag);
  else if (d === 1n) body = n === 1n ? xs : n.toString() + xs;
  else if (n === 1n) body = xs + "/" + d.toString();
  else body = "(" + n.toString() + "/" + d.toString() + ")" + xs;
  return { sign: sign, text: body };
}
function formatSeries(coeffs) {
  var bits = [], k;
  for (k = 0; k < coeffs.length; k++) bits.push(coeffBit(coeffs[k], k));
  return joinSp(bits);
}
function linBody(a, b) {
  var bits = [];
  if (!Q.is0(b)) bits.push({ sign: b[0] < 0n ? -1 : 1, text: Q.str(b[0] < 0n ? Q.neg(b) : b) });
  if (!Q.is0(a)) {
    var sign = a[0] < 0n ? -1 : 1, mag = sign < 0 ? Q.neg(a) : a, t;
    if (Q.eq(mag, ONE)) t = "x";
    else if (mag[1] === 1n) t = mag[0].toString() + "x";
    else t = "(" + Q.str(mag) + ")x";
    bits.push({ sign: sign, text: t });
  }
  return joinTight(bits) || "0";
}
function linPow(body, pow) {
  var wrap = "(" + body + ")";
  return pow === 1 ? wrap : wrap + (SUP[pow] ? SUP[pow] : "^" + pow);
}
function formatX(ratio) {
  if (Q.eq(ratio, ONE)) return "x";
  if (Q.eq(ratio, Q.make(-1))) return "-x";
  if (ratio[1] === 1n) return ratio[0].toString() + "x";
  if (ratio[0] === 1n) return "x/" + ratio[1].toString();
  if (ratio[0] === -1n) return "-x/" + ratio[1].toString();
  return "(" + Q.str(ratio) + ")x";
}
function iroot(n, q) {
  n = BigInt(n);
  if (q < 1) return null;
  if (n < 0n) {
    if (q % 2 === 0) return null;
    var r = iroot(-n, q);
    return r == null ? null : -r;
  }
  if (n === 0n || n === 1n) return n;
  var lo = 1n, hi = n;
  while (lo <= hi) {
    var mid = (lo + hi) >> 1n, p = 1n, i, over = false;
    for (i = 0; i < q; i++) {
      p *= mid;
      if (p > n) { over = true; break; }
    }
    if (!over && p === n) return mid;
    if (over || p > n) hi = mid - 1n;
    else lo = mid + 1n;
  }
  return null;
}
function powAQ(base, p, q) {
  q = q < 0n ? -q : q;
  if (Q.is0(base)) return p > 0n ? { q: Z, tex: "0", num: 0 } : { error: "a must not be 0" };
  if (base[0] < 0n && q % 2n === 0n) return { error: "(a+bx)^{p/q} with even q needs a > 0" };
  if (q === 1n) {
    var r = Q.pow(base, Number(p));
    if (!r) return { error: "a must not be 0" };
    return { q: r, tex: Q.tex(r), num: Number(r[0]) / Number(r[1]) };
  }
  var signed = base[0] < 0n, num = signed ? -base[0] : base[0], den = base[1];
  var exp = p < 0n ? -p : p, nP = 1n, dP = 1n, i;
  for (i = 0n; i < exp; i++) { nP *= num; dP *= den; }
  if (p < 0n) { var tmp = nP; nP = dP; dP = tmp; }
  var rn = iroot(nP, Number(q)), rd = iroot(dP, Number(q));
  if (rn != null && rd != null && rd !== 0n) {
    var res = Q.make(signed && (p % 2n !== 0n) ? -rn : rn, rd);
    return { q: res, tex: Q.tex(res), num: Number(res[0]) / Number(res[1]) };
  }
  var bt = Q.tex(base), qt = q.toString(), tex;
  if (q === 2n && p === 1n) tex = "\\sqrt{" + bt + "}";
  else if (q === 2n && p === -1n) tex = "\\dfrac{1}{\\sqrt{" + bt + "}}";
  else if (p === 1n) tex = "\\sqrt[" + qt + "]{" + bt + "}";
  else if (p === -1n) tex = "\\dfrac{1}{\\sqrt[" + qt + "]{" + bt + "}}";
  else tex = "\\left(" + bt + "\\right)^{" + Q.tex(Q.make(p, q)) + "}";
  var mag = Math.pow(Number(num) / Number(den), Math.abs(Number(p)) / Number(q));
  if (p < 0n) mag = 1 / mag;
  if (signed) mag = (p % 2n === 0n) ? mag : -mag;
  return { q: null, tex: tex, num: mag };
}
function binomC(n, k) {
  var c = ONE, i;
  for (i = 0; i < k; i++) c = Q.div(Q.mul(c, Q.sub(n, Q.make(i))), Q.make(i + 1));
  return c;
}
function binomDirect(n, k) {
  var num = ONE, den = ONE, i;
  for (i = 0; i < k; i++) num = Q.mul(num, Q.sub(n, Q.make(i)));
  for (i = 1; i <= k; i++) den = Q.mul(den, Q.make(i));
  return Q.div(num, den);
}
function qTex(q) {
  if (q[1] === 1n) return q[0].toString();
  var neg = q[0] < 0n, n = (neg ? -q[0] : q[0]).toString();
  return (neg ? "-" : "") + "\\frac{" + n + "}{" + q[1].toString() + "}";
}
function compactTex(q) {
  if (q[1] === 1n) return q[0].toString();
  var neg = q[0] < 0n, n = (neg ? -q[0] : q[0]).toString();
  return (neg ? "-" : "") + "\\frac{" + n + "}{" + q[1].toString() + "}";
}
function fallingTex(n, k) {
  var bits = [], i, t;
  for (i = 0; i < k; i++) {
    t = Q.sub(n, Q.make(i));
    bits.push("\\left(" + qTex(t) + "\\right)");
  }
  return bits.join("");
}
function signedMul(q, body) {
  var mag = absQ(q), core = Q.eq(mag, ONE) ? body : qTex(mag) + body;
  return (q[0] < 0n ? "-" : "+") + core;
}
function onePlusX(ratio) {
  if (Q.eq(ratio, ONE)) return "1+x";
  if (ratio[0] < 0n) {
    var m = absQ(ratio);
    return "1-" + (Q.eq(m, ONE) ? "x" : qTex(m) + "x");
  }
  return "1+" + (Q.eq(ratio, ONE) ? "x" : qTex(ratio) + "x");
}
function timesPref(pref, skip, inner) {
  if (skip || !pref || (pref.q && Q.eq(pref.q, ONE))) return inner;
  return pref.tex + "\\left(" + inner + "\\right)";
}
function glueTex(parts) {
  var s = "", i, p;
  for (i = 0; i < parts.length; i++) {
    p = parts[i];
    if (!p) continue;
    if (!s) s = p;
    else if (p.charAt(0) === "-") s += p;
    else s += "+" + p;
  }
  return s || "0";
}
function onePlus(b) {
  if (Q.eq(b, ONE)) return "1+x";
  if (Q.eq(b, Q.make(-1))) return "1-x";
  if (b[0] < 0n) return "1-" + (Q.eq(absQ(b), ONE) ? "x" : qTex(absQ(b)) + "x");
  return "1+" + qTex(b) + "x";
}
function aPlusBx(a, b) {
  var as = qTex(a), bs;
  if (Q.eq(b, ONE)) bs = "+x";
  else if (Q.eq(b, Q.make(-1))) bs = "-x";
  else if (b[0] < 0n) bs = "-" + (Q.eq(absQ(b), ONE) ? "x" : qTex(absQ(b)) + "x");
  else bs = "+" + qTex(b) + "x";
  return as + bs;
}
function ratioTex(ratio) {
  if (Q.eq(ratio, ONE)) return "x";
  if (Q.eq(ratio, Q.make(-1))) return "-x";
  return qTex(ratio) + "x";
}
function seriesTexQ(coeffs) {
  var s = "", k;
  for (k = 0; k < coeffs.length; k++) {
    if (Q.is0(coeffs[k])) continue;
    var mag = absQ(coeffs[k]), sign = coeffs[k][0] < 0n;
    var xt = k === 0 ? "" : k === 1 ? "x" : "x^{" + k + "}";
    var body = k === 0 ? qTex(mag) : Q.eq(mag, ONE) ? xt : mag[1] === 1n ? mag[0].toString() + xt : qTex(mag) + xt;
    if (!s) s = (sign ? "-" : "") + body;
    else s += (sign ? "-" : "+") + body;
  }
  return s || "0";
}
function wrapPow(body, n) {
  return "\\left(" + body + "\\right)^{" + compactTex(n) + "}";
}
function empty(err) {
  return { error: err || "", oracle: "", pf: "", coeffs: [], radius: null, radiusN: Infinity, allX: false, terms: [], parts: [] };
}
function scaleCoeffs(c, k) {
  return c.map(function (x) { return Q.mul(x, k); });
}
function addCoeffs(a, b) {
  var n = Math.max(a.length, b.length), o = [], i;
  for (i = 0; i < n; i++) o.push(Q.add(a[i] || Z, b[i] || Z));
  return o;
}
function fPow(u, p, q) {
  if (!isFinite(u)) return NaN;
  if (u === 0) return Number(p) / Number(q) > 0 ? 0 : Infinity;
  if (u > 0) return Math.pow(u, Number(p) / Number(q));
  if (Number(q) % 2 === 0) return NaN;
  var mag = Math.pow(-u, Math.abs(Number(p)) / Number(q));
  if (Number(p) < 0) mag = 1 / mag;
  return Number(p) % 2 === 0 ? mag : -mag;
}
function polyNum(p, x) {
  var r = 0, i;
  for (i = (p ? p.length : 0) - 1; i >= 0; i--) r = r * x + (p[i] ? Number(p[i][0]) / Number(p[i][1]) : 0);
  return r;
}
function expandAB(input) {
  var ar = rat(input.a, "Enter a rational, such as 3/2 or -1");
  if (ar.error) return empty(ar.error);
  var br = rat(input.b, "Enter a rational, such as 3/2 or -1");
  if (br.error) return empty(br.error);
  var nr = parseN(input.n);
  if (nr.error) return empty(nr.error);
  var N = Number(input.N == null ? 2 : input.N);
  if (!Number.isInteger(N) || N < 0 || N > 6) return empty("N is from 2 to 6");
  var a = ar.q, b = br.q, n = nr.n, p = nr.p, qn = nr.q;
  if (Q.is0(a)) return empty("a must not be 0");
  if (Q.is0(b)) return empty("b must not be 0");
  if (a[0] < 0n && qn % 2n === 0n) return empty("(a+bx)^{p/q} with even q needs a > 0");
  var pref = powAQ(a, p, qn);
  if (pref.error) return empty(pref.error);
  var nZero = Q.is0(n);
  var terminating = qn === 1n && p >= 0n;
  var allX = nZero || terminating;
  var ratio = Q.div(b, a);
  var skipA = Q.eq(a, ONE);
  var c = ONE, k, coeffs = [], bracket = [], terms = [], run = [];
  for (k = 0; k <= N; k++) {
    if (k) c = Q.div(Q.mul(c, Q.sub(n, Q.make(k - 1))), Q.make(k));
    if (terminating && k > Number(p)) c = Z;
    var bk = Q.mul(c, Q.pow(ratio, k));
    var ck = pref.q ? Q.mul(pref.q, bk) : bk;
    bracket.push(bk);
    coeffs.push(ck);
    run = run.concat([]);
    run[k] = ck;
    var Xg = "\\left(" + ratioTex(ratio) + "\\right)";
    var formula = k === 0 ? (skipA ? "1" : pref.tex) : k === 1 ? (n[0] < 0n ? "\\left(" + qTex(n) + "\\right)" : qTex(n)) + Xg : "\\frac{" + fallingTex(n, k) + "}{" + k + "!}" + Xg + "^{" + k + "}";
    var runB = bracket.slice(), runC = coeffs.slice();
    var sumTex = pref.q ? seriesTexQ(runC) : timesPref(pref, skipA, seriesTexQ(runB));
    terms.push({ k: k, binom: c, bracket: bk, coeff: ck, formula: formula, sum: formatSeries(runC), sumTex: sumTex, coefTex: pref.q ? qTex(ck) : pref.tex + "\\times" + (bk[0] < 0n ? "\\left(" + qTex(bk) + "\\right)" : qTex(bk)) });
  }
  var Xplain = formatX(ratio);
  var oracle = formatSeries(coeffs);
  var radius = allX ? null : absQ(Q.div(a, b));
  var radiusN = allX ? Infinity : Number(radius[0]) / Number(radius[1]);
  var validAbs = allX ? "valid for all x" : "|x| < " + Q.str(radius);
  var validOpen = allX ? "valid for all x" : "-" + Q.str(radius) + " < x < " + Q.str(radius);
  var flag = terminating ? (nZero ? "constant 1, valid for all x" : "terminating, valid for all x") : validOpen;
  var Xtex = ratioTex(ratio), Xg = "\\left(" + Xtex + "\\right)";
  var left = skipA ? wrapPow(onePlus(b), n) : wrapPow(aPlusBx(a, b), n);
  var factored = skipA ? "" : pref.tex + wrapPow(onePlusX(ratio), n);
  var binomX = "1" + signedMul(n, "X") + (N >= 2 ? "+\\frac{" + fallingTex(n, 2) + "}{2!}X^{2}" : "") + "+\\cdots";
  var uns = "1" + signedMul(n, Xg) + (N >= 2 ? "+\\frac{" + fallingTex(n, 2) + "}{2!}" + Xg + "^{2}" : "") + "+\\cdots";
  var series = pref.q ? seriesTexQ(coeffs) : timesPref(pref, skipA, seriesTexQ(bracket));
  var template = "(1+X)^{n}=1+nX+n(n-1)/2! X^{2}+\u2026".replace("n", Q.str(n)).replace("X", Xplain);
  var templateTex = left + (factored ? "=" + factored : "") + "=" + timesPref(pref, skipA, binomX) + ",\\ X=" + Xtex;
  var method = (skipA ? "" : Q.str(a) + "^{" + Q.str(n) + "}(1+" + Xplain + ")^{" + Q.str(n) + "} = ") + "(1+" + Xplain + ")^{" + Q.str(n) + "} = 1 + (" + Q.str(n) + ")(" + Xplain + ")" + (N >= 2 ? " + [(" + Q.str(n) + ")(" + Q.str(Q.sub(n, ONE)) + ")/2!](" + Xplain + ")\u00b2" : "") + " + \u2026 = " + oracle;
  var methodTex = left + (factored ? "=" + factored : "") + "=" + timesPref(pref, skipA, uns) + "=" + series;
  var validLine = allX ? "Valid for all x" : "Valid for |" + Xplain + "| < 1, i.e. |x| < " + Q.str(radius);
  function fAt(x) { return fPow(Number(a[0]) / Number(a[1]) + Number(b[0]) / Number(b[1]) * x, p, qn); }
  function sAt(x, m) {
    var s = 0, i, c0, pf = pref.q ? Number(pref.q[0]) / Number(pref.q[1]) : pref.num;
    for (i = 0; i <= m; i++) {
      c0 = bracket[i];
      s += pf * Number(c0[0]) / Number(c0[1]) * Math.pow(x, i);
    }
    return s;
  }
  return {
    error: "", oracle: oracle, pf: "", coeffs: coeffs, bracket: bracket, pref: pref, radius: radius, radiusN: radiusN,
    allX: allX, terminating: terminating, nZero: nZero, validAbs: validAbs, validOpen: validOpen, validText: flag,
    method: method, methodTex: methodTex, validLine: validLine, template: template, templateTex: templateTex,
    Xplain: Xplain, Xtex: Xtex, terms: terms, a: a, b: b, n: n, N: N, p: p, q: qn, skipA: skipA, left: left, oracleTex: series,
    fAt: fAt, sAt: sAt, kind: "ab"
  };
}
function pfPlain(res) {
  var bits = [], vi = 0;
  if (res.quot && P.trim(res.quot).length) {
    var qp = P.trim(res.quot), k;
    for (k = 0; k < qp.length; k++) {
      var bit = coeffBit(qp[k], k);
      if (bit) bits.push(bit);
    }
  }
  (res.terms || []).forEach(function (t) {
    if (t.quad) return;
    var val = t.value || res.vals[vi] || Z;
    vi++;
    if (Q.is0(val)) return;
    var sign = val[0] < 0n ? -1 : 1, mag = sign < 0 ? Q.neg(val) : val;
    var ns = Q.str(mag);
    if (ns.indexOf("/") >= 0) ns = "(" + ns + ")";
    var body = linBody(t._a, t._b);
    bits.push({ sign: sign, text: ns + "/" + linPow(body, t.pow) });
  });
  return joinSp(bits);
}
function expandPF(input) {
  if (!PF || !PF.decompose) return empty("partial fractions engine missing");
  var num = (input.num || []).map(function (c) { return asQ(c); });
  if (num.some(function (c) { return !c; })) return empty("Enter a rational, such as 3/2 or -1");
  var raw = input.factors || [], facs = [], i, f, a, b, m;
  if (!raw.length) return empty("add a linear factor");
  if (raw.length > 3) return empty("at most 3 factors");
  for (i = 0; i < raw.length; i++) {
    f = raw[i];
    a = asQ(f.a);
    b = asQ(f.b);
    m = Number(f.m == null ? 1 : f.m);
    if (!a || !b) return empty("Enter a rational, such as 3/2 or -1");
    if (Q.is0(a)) return empty("a must not be 0");
    if (Q.is0(b)) return empty("no constant term, cannot expand about x = 0");
    if (!Number.isInteger(m) || m < 1 || m > 3) return empty("m is 1, 2 or 3");
    facs.push({ k: "l", a: a, b: b, m: m });
  }
  var N = Number(input.N == null ? 2 : input.N);
  if (!Number.isInteger(N) || N < 0 || N > 6) return empty("N is from 2 to 6");
  var dec = PF.decompose(num, facs);
  if (dec.error) return empty(dec.error);
  var parts = [], coeffs = [], k;
  for (k = 0; k <= N; k++) coeffs.push(Z);
  if (dec.quot && P.trim(dec.quot).length) {
    var q = P.trim(dec.quot);
    for (k = 0; k <= N; k++) coeffs[k] = Q.add(coeffs[k], q[k] || Z);
  }
  var radii = [], restrict = null, restrictR = Infinity;
  (dec.terms || []).forEach(function (t) {
    if (t.quad) return;
    if (!t._a || Q.is0(t._b)) return;
    if (Q.is0(t.value)) return;
    var part = expandAB({ a: t._b, b: t._a, n: Q.make(-t.pow), N: N });
    if (part.error) return;
    part.coeffs = scaleCoeffs(part.coeffs, t.value);
    part.oracle = formatSeries(part.coeffs);
    part.oracleTex = seriesTexQ(part.coeffs);
    var mag = absQ(t.value);
    var lead = Q.eq(mag, ONE) ? "1" : Q.str(mag);
    var body = linBody(t._a, t._b);
    part.label = (t.value[0] < 0n ? "-" : "") + lead + "/" + linPow(body, t.pow);
    if (t.value[0] < 0n && Q.eq(mag, ONE)) part.label = "-1/" + linPow(body, t.pow);
    var denT = t.pow === 1 ? body : "\\left(" + body + "\\right)^{" + t.pow + "}";
    var numT0 = mag[0].toString(), denN = mag[1] === 1n ? denT : mag[1].toString() + "\\left(" + denT + "\\right)";
    if (mag[1] !== 1n && t.pow === 1) denN = mag[1].toString() + "\\left(" + body + "\\right)";
    part.labelTex = (t.value[0] < 0n ? "-" : "") + "\\frac{" + numT0 + "}{" + denN + "}";
    part.factor = body;
    coeffs = addCoeffs(coeffs, part.coeffs);
    parts.push(part);
    if (!part.allX && part.radiusN < restrictR) { restrictR = part.radiusN; restrict = part; }
    if (!part.allX) radii.push(part);
  });
  var allX = parts.every(function (p) { return p.allX; }) && parts.length;
  var radius = allX ? null : (restrict ? restrict.radius : null);
  var radiusN = allX ? Infinity : restrictR;
  var oracle = formatSeries(coeffs.slice(0, N + 1));
  var pf = pfPlain(dec);
  var validBits = radii.map(function (p) { return "|x| < " + Q.str(p.radius); });
  var validLine = allX ? "Valid for all x" : (validBits.length ? "Valid for " + validBits.join(" and ") + ", so |x| < " + Q.str(radius) : "Valid for |x| < " + Q.str(radius));
  var method = "f(x) = " + pf + "; " + validLine;
  var denTex = facs.map(function (g) {
    var body = linBody(g.a, g.b);
    return g.m === 1 ? "\\left(" + body + "\\right)" : "\\left(" + body + "\\right)^{" + g.m + "}";
  }).join("");
  var numT = P.trim(num);
  var lhsTex = "\\frac{" + seriesTexQ(numT.length ? numT : [Z]) + "}{" + denTex + "}";
  var quotT = dec.quot && P.trim(dec.quot).length ? seriesTexQ(P.trim(dec.quot)) : "";
  var pfTex = glueTex(parts.map(function (p) { return p.labelTex; }));
  var rhsTex = glueTex([quotT, pfTex]);
  var methodTex = "f(x)=" + lhsTex + "=" + rhsTex + "=" + seriesTexQ(coeffs);
  var templateTex = "f(x)=" + lhsTex + "=" + rhsTex;
  var divideTex = quotT ? lhsTex + "=" + glueTex([quotT, pfTex]) : "";
  function fAt(x) {
    var d = polyNum(dec.den, x);
    if (Math.abs(d) < 1e-12) return NaN;
    return polyNum(dec.num, x) / d;
  }
  function sAt(x, m) {
    var s = 0, i;
    for (i = 0; i <= m; i++) s += Number(coeffs[i][0]) / Number(coeffs[i][1]) * Math.pow(x, i);
    return s;
  }
  var terms = [], run = [];
  for (k = 0; k <= N; k++) {
    run.push(coeffs[k]);
    terms.push({ k: k, coeff: coeffs[k], sum: formatSeries(run.slice()), sumTex: seriesTexQ(run.slice()), coefTex: qTex(coeffs[k]), formula: "x^{" + k + "}" });
  }
  return {
    error: "", oracle: oracle, pf: pf, coeffs: coeffs, radius: radius, radiusN: radiusN, allX: !!allX,
    validAbs: allX ? "valid for all x" : "|x| < " + Q.str(radius), validOpen: allX ? "valid for all x" : "-" + Q.str(radius) + " < x < " + Q.str(radius),
    validText: allX ? "valid for all x" : "-" + Q.str(radius) + " < x < " + Q.str(radius), validLine: validLine,
    method: method, methodTex: methodTex, templateTex: templateTex, template: templateTex,
    parts: parts, restrict: restrict ? restrict.factor : "", divide: divideTex || "", quotTex: quotT, lhsTex: lhsTex,
    terms: terms, N: N, oracleTex: seriesTexQ(coeffs),
    fAt: fAt, sAt: sAt, kind: "pf", den: dec.den, num: dec.num, roots: dec.roots || [], pref: { q: ONE, num: 1 }
  };
}
function expand(input) {
  if (input.mode === "pf" || input.num && input.factors) return expandPF(input);
  return expandAB(input);
}
function fac(a, b, m) { return { a: a, b: b, m: m || 1 }; }
var PRESETS = {
  "P23-7.3": [
    { label: "Worked example 1", src: "Worked example 1", mode: "1bx", a: "1", b: "4", n: "1/2", N: 2, expect: "1 + 2x - 2x\u00b2", radius: "1/4" },
    { label: "Worked example 2", src: "Worked example 2", mode: "1bx", a: "1", b: "-3", n: "1/3", N: 2, expect: "1 - x - x\u00b2", radius: "1/3" },
    { label: "P23-7.3-PP-9709-31-MJ11-Q1", src: "P23-7.3-PP-9709-31-MJ11-Q1", mode: "1bx", a: "1", b: "-6", n: "1/3", N: 3, expect: "1 - 2x - 4x\u00b2 - (40/3)x\u00b3", radius: "1/6" },
    { label: "P23-7.3-PP-9709-32-MJ16-Q2", src: "P23-7.3-PP-9709-32-MJ16-Q2", mode: "1bx", a: "1", b: "-2", n: "-1/2", N: 3, expect: "1 + x + (3/2)x\u00b2 + (5/2)x\u00b3", radius: "1/2" },
    { label: "P23-7.3-PP-9709-31-MJ17-Q2", src: "P23-7.3-PP-9709-31-MJ17-Q2", mode: "1bx", a: "1", b: "6", n: "-1/3", N: 3, expect: "1 - 2x + 8x\u00b2 - (112/3)x\u00b3", radius: "1/6" },
    { label: "Lesson exit ticket", src: "Lesson exit ticket", mode: "1bx", a: "1", b: "2", n: "-1", N: 3, expect: "1 - 2x + 4x\u00b2 - 8x\u00b3", radius: "1/2" },
    { label: "Quick check 1", src: "P23-7.3-QC1-gen", mode: "1bx", a: "1", b: "3", n: "-1", N: 2, expect: "1 - 3x + 9x\u00b2", radius: "1/3" },
    { label: "Quick check 2", src: "P23-7.3-QC2-gen", mode: "1bx", a: "1", b: "3", n: "-1", N: 2, expect: "1 - 3x + 9x\u00b2", radius: "1/3" },
    { label: "Quick check 3", src: "P23-7.3-QC3-gen", mode: "1bx", a: "1", b: "-2", n: "1/2", N: 2, expect: "1 - x - x\u00b2/2", radius: "1/2" }
  ],
  "P23-7.4": [
    { label: "Worked example 1", src: "Worked example 1", mode: "abx", a: "4", b: "1", n: "1/2", N: 2, expect: "2 + x/4 - x\u00b2/64", radius: "4" },
    { label: "Worked example 2", src: "Worked example 2", mode: "abx", a: "2", b: "-1", n: "-2", N: 2, expect: "1/4 + x/4 + (3/16)x\u00b2", radius: "2" },
    { label: "P23-7.4-PP-9709-33-MJ12-Q1", src: "P23-7.4-PP-9709-33-MJ12-Q1", mode: "abx", a: "4", b: "3", n: "-1/2", N: 2, expect: "1/2 - (3/16)x + (27/256)x\u00b2", radius: "4/3" },
    { label: "P23-7.4-PP-9709-33-MJ17-Q2", src: "P23-7.4-PP-9709-33-MJ17-Q2", mode: "abx", a: "3", b: "2", n: "-3", N: 2, expect: "1/27 - (2/27)x + (8/81)x\u00b2", radius: "3/2" },
    { label: "Quick check 1", src: "P23-7.4-QC1-gen", mode: "abx", a: "6", b: "2", n: "-2", N: 2, expect: "1/36 - x/54 + x\u00b2/108", radius: "3" },
    { label: "Quick check 2", src: "P23-7.4-QC2-gen", mode: "abx", a: "9", b: "4", n: "1/2", N: 2, expect: "3 + (2/3)x - (2/27)x\u00b2", radius: "9/4" },
    { label: "Quick check 3", src: "P23-7.4-QC3-gen", mode: "abx", a: "3", b: "2", n: "-1", N: 2, expect: "1/3 - (2/9)x + (4/27)x\u00b2", radius: "3/2" }
  ],
  "P23-7.5": [
    { label: "Worked example 1", src: "Worked example 1", mode: "pf", num: [5, 1], factors: [fac(-1, 1), fac(1, 2)], N: 2, expect: "5/2 + (7/4)x + (17/8)x\u00b2", pf: "2/(1-x) + 1/(2+x)", radius: "1" },
    { label: "Worked example 2", src: "Worked example 2", mode: "pf", num: [3], factors: [fac(1, 1), fac(-2, 1)], N: 2, expect: "3 + 3x + 9x\u00b2", pf: "1/(1+x) + 2/(1-2x)", radius: "1/2" },
    { label: "P23-7.5-PP-9709-31-MJ19-Q8", src: "P23-7.5-PP-9709-31-MJ19-Q8", mode: "pf", num: [16, -17], factors: [fac(1, 2), fac(-1, 3, 2)], N: 2, expect: "8/9 - (43/54)x + (7/108)x\u00b2", pf: "2/(2+x) + 2/(3-x) - 7/(3-x)\u00b2", radius: "2" },
    { label: "P23-7.5-PP-9709-31-ON20-Q9", src: "P23-7.5-PP-9709-31-ON20-Q9", mode: "pf", num: [8, 5, 12], factors: [fac(-1, 1), fac(3, 2, 2)], N: 2, expect: "2 - (11/4)x + 10x\u00b2", pf: "1/(1-x) - 1/(2+3x) + 6/(2+3x)\u00b2", radius: "2/3" },
    { label: "Quick check 1", src: "P23-7.5-QC1-gen", mode: "pf", num: [5, 4], factors: [fac(-1, 1), fac(2, 1)], N: 2, expect: "5 - x + 11x\u00b2", pf: "3/(1-x) + 2/(1+2x)", radius: "1/2" },
    { label: "Quick check 2", src: "P23-7.5-QC2-gen", mode: "pf", num: [5, 7], factors: [fac(-1, 1), fac(2, 1)], N: 2, expect: "5 + 2x + 8x\u00b2", pf: "4/(1-x) + 1/(1+2x)", radius: "1/2" },
    { label: "Quick check 3", src: "P23-7.5-QC3-gen", mode: "pf", num: [6, 3], factors: [fac(-1, 1), fac(2, 1)], N: 2, expect: "6 - 3x + 15x\u00b2", pf: "3/(1-x) + 3/(1+2x)", radius: "1/2" }
  ]
};
var SHOW = {};
["P23-7.3", "P23-7.4", "P23-7.5"].forEach(function (sec) {
  PRESETS[sec].forEach(function (p) { if (/QC|PP/.test(p.src)) SHOW[p.src] = p; });
});
var QUESTIONS = {
  "P23-7.3": ["P23-7.3-QC1-gen", "P23-7.3-QC2-gen", "P23-7.3-QC3-gen", "P23-7.3-PP-9709-31-MJ11-Q1", "P23-7.3-PP-9709-32-MJ16-Q2", "P23-7.3-PP-9709-31-MJ17-Q2"],
  "P23-7.4": ["P23-7.4-QC1-gen", "P23-7.4-QC2-gen", "P23-7.4-QC3-gen", "P23-7.4-PP-9709-33-MJ12-Q1", "P23-7.4-PP-9709-33-MJ17-Q2"],
  "P23-7.5": ["P23-7.5-QC1-gen", "P23-7.5-QC2-gen", "P23-7.5-QC3-gen", "P23-7.5-PP-9709-31-MJ19-Q8", "P23-7.5-PP-9709-31-ON20-Q9"]
};
var api = { expand: expand, expandAB: expandAB, expandPF: expandPF, binomC: binomC, binomDirect: binomDirect, parseN: parseN, formatSeries: formatSeries, linBody: linBody, presets: PRESETS, show: SHOW, questions: QUESTIONS, powAQ: powAQ, Q: Q };
root.msBinomial = api;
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
function fitMath(node) {
  if (!node || !node.querySelectorAll) return;
  var steps = ["ms-bin-s1", "ms-bin-s2", "ms-bin-s3", "ms-bin-s4", "ms-bin-s5"];
  node.querySelectorAll(".ms-bin-line, .ms-bin-math").forEach(function (el) {
    var i;
    for (i = 0; i < steps.length && el.scrollWidth > el.clientWidth + 1; i++) el.classList.add(steps[i]);
  });
}
function jax(node) {
  var p = root.msTypeset ? root.msTypeset([node]) : (root.MathJax && root.MathJax.typesetPromise ? root.MathJax.typesetPromise([node]) : null);
  function go() {
    if (root.requestAnimationFrame) root.requestAnimationFrame(function () { fitMath(node); });
    else fitMath(node);
  }
  if (p && p.then) p.then(go, go);
  else go();
}
function math(tex) {
  var s = el("span", "ms-bin-math");
  s.setAttribute("data-tex", tex);
  s.textContent = "\\(" + tex + "\\)";
  return s;
}
function sectionId(node) {
  var n = node.closest("[data-section]") || node.closest("[data-sec]");
  return n ? (n.getAttribute("data-section") || n.getAttribute("data-sec") || "") : "";
}
function svgEl(name, attrs) {
  var n = root.document.createElementNS("http://www.w3.org/2000/svg", name), k;
  for (k in attrs) if (Object.prototype.hasOwnProperty.call(attrs, k)) n.setAttribute(k, attrs[k]);
  return n;
}
function seriesTex(s) {
  return String(s).replace(/x\u00b2/g, "x^{2}").replace(/x\u00b3/g, "x^{3}").replace(/x\u2074/g, "x^{4}").replace(/x\u2075/g, "x^{5}").replace(/x\u2076/g, "x^{6}")
    .replace(/\(([-\d]+)\/(\d+)\)/g, "\\dfrac{$1}{$2}").replace(/(-?\d+)\/(\d+)/g, "\\dfrac{$1}{$2}");
}
function mount(host) {
  var sec = sectionId(host) || "P23-7.3";
  var defMode = sec === "P23-7.5" ? "pf" : sec === "P23-7.4" ? "abx" : "1bx";
  var state = { mode: defMode, a: "1", b: "4", n: "1/2", N: 2, num: ["5", "1", "0"], factors: [{ a: "-1", b: "1", m: "1" }, { a: "1", b: "2", m: "1" }], x: 0, edited: false, src: "", example: null };
  host.classList.add("ms-ch6");
  var head = el("div", "ms-ch6-h", "Binomial series");
  var tabs = el("div", "ms-bin-tabs");
  tabs.setAttribute("role", "group");
  tabs.setAttribute("aria-label", "Mode");
  var tabBtns = {};
  MODES.forEach(function (m) {
    var b = btn(m.label, function () { state.mode = m.id; state.edited = true; render(); }, m.label);
    tabs.appendChild(b);
    tabBtns[m.id] = b;
  });
  var pres = el("div", "ms-bin-pres");
  pres.setAttribute("role", "group");
  pres.setAttribute("aria-label", "Examples");
  var reset = btn("Reset to example", function () { if (state.example) apply(state.example, true); }, "Reset to example");
  reset.className = "ms-bin-reset";
  var edited = el("span", "ms-bin-ed", "");
  var err = el("p", "ms-bin-err", "");
  var editor = el("div", "ms-bin-edit");
  function field(name, aria, get, set) {
    var lab = el("label", "ms-bin-field");
    lab.appendChild(el("span", "", name));
    var inp = root.document.createElement("input");
    inp.type = "text";
    inp.setAttribute("aria-label", aria);
    inp.autocomplete = "off";
    inp.addEventListener("input", function () { set(inp.value); state.edited = true; render(); });
    lab.appendChild(inp);
    lab._inp = inp;
    lab._get = get;
    return lab;
  }
  var fA = field("a", "a", function () { return state.a; }, function (v) { state.a = v; });
  var fB = field("b", "b", function () { return state.b; }, function (v) { state.b = v; });
  var fN = field("n", "n", function () { return state.n; }, function (v) { state.n = v; });
  var abRow = el("div", "ms-bin-ab");
  abRow.appendChild(fA);
  abRow.appendChild(fB);
  abRow.appendChild(fN);
  var nRow = el("div", "ms-bin-n");
  nRow.appendChild(btn("\u2212", function () { state.N = Math.max(2, state.N - 1); state.edited = true; render(); }, "Decrease degree"));
  var nLab = el("span", "ms-bin-ndeg", "");
  nRow.appendChild(nLab);
  nRow.appendChild(btn("+", function () { state.N = Math.min(6, state.N + 1); state.edited = true; render(); }, "Increase degree"));
  var pfBox = el("div", "ms-bin-pf");
  var numRow = el("div", "ms-bin-num");
  numRow.appendChild(el("span", "ms-bin-k", "Numerator"));
  var numLabs = [["P", "P"], ["Q", "Q (x)"], ["R", "R (x\u00b2)"]].map(function (pair, i) {
    var lab = el("label", "ms-bin-field");
    lab.appendChild(el("span", "", pair[0]));
    var inp = root.document.createElement("input");
    inp.type = "text";
    inp.setAttribute("aria-label", "Coefficient of " + ["x^0", "x", "x^2"][i]);
    inp.autocomplete = "off";
    inp.addEventListener("input", function () { state.num[i] = inp.value; state.edited = true; render(); });
    lab.appendChild(inp);
    numRow.appendChild(lab);
    return inp;
  });
  pfBox.appendChild(numRow);
  var facBox = el("div", "ms-bin-facs");
  pfBox.appendChild(facBox);
  pfBox.appendChild(btn("Add factor", function () {
    if (state.factors.length >= 3) return;
    state.factors.push({ a: "1", b: "1", m: "1" });
    state.edited = true;
    paintFactors();
    render();
  }, "Add factor"));
  editor.appendChild(abRow);
  editor.appendChild(nRow);
  editor.appendChild(pfBox);
  var xRow = el("div", "ms-bin-x");
  var xLab = el("label", "ms-bin-field");
  xLab.appendChild(el("span", "", "x"));
  var xInp = root.document.createElement("input");
  xInp.type = "text";
  xInp.setAttribute("aria-label", "x marker");
  xInp.addEventListener("input", function () {
    var q = Q.parse(String(xInp.value).trim());
    if (!q) return;
    state.x = Number(q[0]) / Number(q[1]);
    state.edited = true;
    paintLive();
  });
  xLab.appendChild(xInp);
  var xRange = root.document.createElement("input");
  xRange.type = "range";
  xRange.setAttribute("aria-label", "x slider");
  xRange.addEventListener("input", function () { state.x = Number(xRange.value); paintLive(); });
  xRow.appendChild(xLab);
  xRow.appendChild(xRange);
  var out = el("div", "ms-bin-out");
  var nline = svgEl("svg", { "class": "ms-bin-nline", viewBox: "0 0 320 56", preserveAspectRatio: "xMidYMid meet", role: "img", "aria-label": "Range of validity" });
  var plotCard = el("div", "ms-ch6-plotcard");
  var cv = el("div", "ms-ch6-cv");
  var canvas = root.document.createElement("canvas");
  cv.appendChild(canvas);
  plotCard.appendChild(cv);
  var read = el("p", "ms-bin-read", "");
  var warn = el("p", "ms-bin-warn", "");
  plotCard.appendChild(read);
  plotCard.appendChild(warn);
  plotCard.appendChild(nline);
  var qs = el("details", "ms-bin-qs");
  host.appendChild(head);
  host.appendChild(tabs);
  host.appendChild(pres);
  host.appendChild(reset);
  host.appendChild(edited);
  host.appendChild(err);
  host.appendChild(editor);
  host.appendChild(xRow);
  host.appendChild(out);
  host.appendChild(plotCard);
  host.appendChild(qs);
  var view = null;
  var plot = new root.msGraph.Plot(canvas, draw, {
    hit: function (px) {
      if (!view) return null;
      if (Math.abs(px - plot.X(state.x)) < 16) return { move: function (x) { state.x = x; paintLive(); } };
      return null;
    },
    cursor: "ew-resize",
    focus: function () { host.focus(); }
  });
  function paintFactors() {
    facBox.textContent = "";
    state.factors.forEach(function (f, idx) {
      var card = el("div", "ms-bin-card");
      function mini(name, aria, val, set) {
        var lab = el("label", "ms-bin-field");
        lab.appendChild(el("span", "", name));
        var inp = root.document.createElement("input");
        inp.type = "text";
        inp.value = val;
        inp.setAttribute("aria-label", "Factor " + (idx + 1) + " " + aria);
        inp.addEventListener("input", function () { set(inp.value); state.edited = true; render(); });
        lab.appendChild(inp);
        card.appendChild(lab);
      }
      mini("const", "const", f.b, function (v) { f.b = v; });
      mini("x", "x", f.a, function (v) { f.a = v; });
      var m = root.document.createElement("select");
      m.setAttribute("aria-label", "Factor " + (idx + 1) + " m");
      ["1", "2", "3"].forEach(function (k) {
        var o = root.document.createElement("option");
        o.value = k;
        o.textContent = "m=" + k;
        m.appendChild(o);
      });
      m.value = String(f.m);
      m.addEventListener("change", function () { f.m = m.value; state.edited = true; render(); });
      card.appendChild(m);
      var xb = btn("\u00d7", function () { state.factors.splice(idx, 1); state.edited = true; paintFactors(); render(); }, "Remove factor " + (idx + 1));
      xb.className = "ms-bin-xbtn";
      card.appendChild(xb);
      facBox.appendChild(card);
    });
  }
  function paintPresets() {
    pres.textContent = "";
    (PRESETS[sec] || []).filter(function (p) { return p.mode === state.mode; }).forEach(function (p) {
      var b = btn("", function () { apply(p); }, p.label);
      b.className = "ms-bin-pre";
      b.appendChild(el("span", "ms-bin-pname", p.label));
      b.appendChild(el("span", "ms-bin-src", "Source: " + p.src));
      b.setAttribute("aria-pressed", !state.edited && state.src === p.src ? "true" : "false");
      pres.appendChild(b);
    });
  }
  function apply(p, keep) {
    state.mode = p.mode;
    state.src = p.src;
    state.example = p;
    state.edited = !keep && false;
    state.N = p.N || 2;
    if (p.mode === "pf") {
      state.num = (p.num || [0]).map(String);
      while (state.num.length < 3) state.num.push("0");
      state.factors = (p.factors || []).map(function (f) { return { a: String(f.a), b: String(f.b), m: String(f.m || 1) }; });
      paintFactors();
    } else {
      state.a = String(p.a);
      state.b = String(p.b);
      state.n = String(p.n);
    }
    state.x = 0;
    render();
  }
  function current() {
    if (state.mode === "pf") return expandPF({ num: state.num, factors: state.factors.map(function (f) { return { a: f.a, b: f.b, m: f.m }; }), N: state.N });
    return expandAB({ a: state.mode === "1bx" ? "1" : state.a, b: state.b, n: state.n, N: state.N });
  }
  function warnAt(res) {
    if (!res || res.error || res.allX) return "";
    var ax = Math.abs(state.x), r = res.radiusN;
    if (!isFinite(r)) return "";
    if (Math.abs(ax - r) < 1e-9) return "at |x| = r the series may or may not converge; use strict inequality as required";
    if (ax > r) return "outside |x| < r: the series does not converge to f(x)";
    return "";
  }
  function drawNline(res) {
    while (nline.firstChild) nline.removeChild(nline.firstChild);
    nline.appendChild(svgEl("line", { x1: "16", y1: "28", x2: "304", y2: "28", stroke: "#334155", "stroke-width": "2" }));
    var r = res && !res.error ? res.radiusN : 1;
    if (!isFinite(r) || r <= 0) r = 3;
    var span = res && res.allX ? 3 : r * 1.6;
    function X(x) { return 16 + (x + span) / (2 * span) * 288; }
    if (res && !res.error && !res.allX) {
      nline.appendChild(svgEl("rect", { x: String(X(-r)), y: "16", width: String(X(r) - X(-r)), height: "24", fill: "#93c5fd", "fill-opacity": "0.45" }));
      nline.appendChild(svgEl("circle", { cx: String(X(-r)), cy: "28", r: "5", fill: "#fff", stroke: "#1d4ed8", "stroke-width": "2" }));
      nline.appendChild(svgEl("circle", { cx: String(X(r)), cy: "28", r: "5", fill: "#fff", stroke: "#1d4ed8", "stroke-width": "2" }));
      var tl = svgEl("text", { x: String(X(-r)), y: "50", "text-anchor": "middle", fill: "#334155", "font-size": "11" });
      tl.textContent = "-" + (res.radius ? Q.str(res.radius) : "");
      var tr = svgEl("text", { x: String(X(r)), y: "50", "text-anchor": "middle", fill: "#334155", "font-size": "11" });
      tr.textContent = res.radius ? Q.str(res.radius) : "";
      nline.appendChild(tl);
      nline.appendChild(tr);
    } else {
      var ta = svgEl("text", { x: "160", y: "50", "text-anchor": "middle", fill: "#334155", "font-size": "11" });
      ta.textContent = "valid for all x";
      nline.appendChild(ta);
    }
    nline.appendChild(svgEl("circle", { cx: String(X(0)), cy: "28", r: "3", fill: "#111827" }));
    nline.appendChild(svgEl("circle", { cx: String(X(state.x)), cy: "28", r: "5", fill: "#b45309" }));
  }
  function draw(c, p) {
    if (!view || !view.res || view.res.error) return;
    var res = view.res, r = res.radiusN, w = p.w, h = p.h;
    if (isFinite(r)) {
      c.fillStyle = "rgba(37,99,235,0.10)";
      c.fillRect(p.X(-r), 0, p.X(r) - p.X(-r), h);
    }
    var k, col, lw;
    for (k = 0; k <= res.N; k++) {
      lw = 1 + 1.4 * k / Math.max(1, res.N);
      col = "rgba(15,23,42," + (0.18 + 0.55 * k / Math.max(1, res.N)).toFixed(2) + ")";
      (function (m, color, width) {
        p.curve(function (x) { return res.sAt(x, m); }, color, width, []);
      })(k, col, lw);
    }
    p.curve(function (x) { return res.fAt(x); }, "#1d4ed8", 2.4, []);
    var y = res.sAt(state.x, res.N);
    p.vline(state.x, -1e4, 1e4, "#b45309", [4, 3], 1.2);
    if (isFinite(y)) p.dot(state.x, y, 5, "#b45309");
  }
  function setRange(res) {
    var r = isFinite(res.radiusN) && res.radiusN > 0 ? res.radiusN : 1;
    var xmax = res.allX ? 3 : Math.max(r * 2.2, 1);
    var ys = [], x, y;
    for (x = -xmax; x <= xmax; x += xmax / 40) {
      y = res.fAt(x);
      if (isFinite(y) && Math.abs(y) < 40) ys.push(y);
      y = res.sAt(x, res.N);
      if (isFinite(y) && Math.abs(y) < 40) ys.push(y);
    }
    var lo = ys.length ? Math.min.apply(null, ys) : -2, hi = ys.length ? Math.max.apply(null, ys) : 2;
    var pad = (hi - lo) * 0.18 || 1;
    plot.setRange(-xmax, xmax, lo - pad, hi + pad);
    xRange.min = String(-xmax);
    xRange.max = String(xmax);
    xRange.step = String(xmax / 80);
  }
  function paintLive() {
    if (!view || !view.res || view.res.error) return;
    var res = view.res, fx = res.fAt(state.x), sn = res.sAt(state.x, res.N), wtxt = warnAt(res);
    if (root.document.activeElement !== xInp) xInp.value = String(Math.round(state.x * 1000) / 1000);
    if (root.document.activeElement !== xRange) xRange.value = String(state.x);
    var fmt = function (v) { return isFinite(v) ? String(Number(v.toPrecision(6))) : "\u2014"; };
    read.textContent = "f(x) = " + fmt(fx) + ",  SN(x) = " + fmt(sn) + ",  |f(x) \u2212 SN(x)| = " + fmt(Math.abs(fx - sn));
    warn.textContent = wtxt;
    host.setAttribute("data-warn", wtxt);
    host.setAttribute("data-x", String(state.x));
    drawNline(res);
    plot.requestRender();
  }
  function line(tex) {
    var d = el("div", "ms-bin-line");
    if (!tex) return d;
    String(tex).split(/(?==)|,\\ /).forEach(function (part) {
      part = part.trim();
      if (!part) return;
      d.appendChild(math(part));
    });
    return d;
  }
  function render() {
    Object.keys(tabBtns).forEach(function (k) { tabBtns[k].setAttribute("aria-pressed", state.mode === k ? "true" : "false"); });
    fA.classList.toggle("ms-bin-hide", state.mode !== "abx");
    abRow.classList.toggle("ms-bin-hide", state.mode === "pf");
    pfBox.classList.toggle("ms-bin-hide", state.mode !== "pf");
    if (state.mode === "1bx") state.a = "1";
    if (root.document.activeElement !== fA._inp) fA._inp.value = state.a;
    if (root.document.activeElement !== fB._inp) fB._inp.value = state.b;
    if (root.document.activeElement !== fN._inp) fN._inp.value = state.n;
    numLabs.forEach(function (inp, i) { if (root.document.activeElement !== inp) inp.value = state.num[i] || "0"; });
    nLab.textContent = "up to x" + (SUP[state.N] || ("^" + state.N));
    reset.hidden = !state.edited;
    reset.classList.toggle("ms-bin-hide", !state.edited);
    edited.textContent = state.edited ? "edited" : "";
    paintPresets();
    err.textContent = "";
    out.textContent = "";
    var res = current();
    view = { res: res };
    if (res.error) {
      err.textContent = res.error;
      host.setAttribute("data-oracle", "");
      host.setAttribute("data-pf", "");
      host.setAttribute("data-err", res.error);
      host.setAttribute("data-warn", "");
      warn.textContent = "";
      read.textContent = "";
      drawNline(null);
    } else {
      host.setAttribute("data-err", "");
      host.setAttribute("data-oracle", res.oracle);
      host.setAttribute("data-pf", res.pf || "");
      host.setAttribute("data-radius", res.radius ? Q.str(res.radius) : "all");
      host.setAttribute("data-valid", res.validOpen);
      var box = el("section", "ms-bin-step");
      box.appendChild(el("h3", "ms-bin-ht", "Key point 7.6"));
      box.appendChild(line(res.templateTex || res.template || ""));
      out.appendChild(box);
      var meth = el("section", "ms-bin-step");
      meth.appendChild(el("h3", "ms-bin-ht", "Method"));
      meth.appendChild(line(res.methodTex || seriesTex(res.method)));
      meth.appendChild(el("p", "ms-bin-valid", res.validLine));
      out.appendChild(meth);
      var cards = el("div", "ms-bin-terms");
      (res.terms || []).forEach(function (t) {
        var c = el("div", "ms-bin-t");
        c.appendChild(el("div", "ms-bin-tk", "x" + (t.k ? (SUP[t.k] || ("^" + t.k)) : "\u2070")));
        if (t.formula) {
          c.appendChild(el("div", "ms-bin-lab", "General term"));
          c.appendChild(math(t.formula));
        }
        c.appendChild(el("div", "ms-bin-lab", "Coefficient"));
        c.appendChild(math(t.coefTex || qTex(t.coeff)));
        if (res.pref && !res.pref.q && res.kind === "ab") c.appendChild(el("span", "ms-bin-dec", "\u2248 " + (res.pref.num * Number(t.bracket[0]) / Number(t.bracket[1])).toPrecision(5)));
        c.appendChild(el("div", "ms-bin-lab", "Partial sum"));
        c.appendChild(math(t.sumTex || seriesTex(t.sum)));
        cards.appendChild(c);
      });
      out.appendChild(cards);
      if (res.kind === "pf") {
        var chain = el("section", "ms-bin-step");
        chain.appendChild(el("h3", "ms-bin-ht", "Partial fractions then expand"));
        if (res.divide) chain.appendChild(line(res.divide));
        chain.appendChild(line(res.methodTex || ""));
        (res.parts || []).forEach(function (p) {
          var row = el("div", "ms-bin-part" + (res.restrict && p.factor === res.restrict ? " ms-bin-rest" : ""));
          row.appendChild(math((p.labelTex || "") + "=" + (p.oracleTex || seriesTex(p.oracle))));
          row.appendChild(el("span", "", p.validAbs));
          chain.appendChild(row);
        });
        chain.appendChild(line(res.oracleTex || seriesTex(res.oracle)));
        chain.appendChild(el("p", "ms-bin-valid", res.validLine + (res.restrict ? " (restricted by " + res.restrict + ")" : "")));
        out.appendChild(chain);
      }
      setRange(res);
      drawNline(res);
      paintLive();
      jax(out);
    }
    host.setAttribute("data-ready", "1");
    host.setAttribute("data-mode", state.mode);
    host.setAttribute("data-source", state.src || "");
    host.setAttribute("data-edited", state.edited ? "1" : "0");
    plot.requestRender();
  }
  paintFactors();
  var first = (PRESETS[sec] || []).filter(function (p) { return p.mode === defMode; })[0] || (PRESETS[sec] || [])[0];
  apply(first, true);
  host.tabIndex = 0;
  if (root.msWidget && root.msWidget.armPresent) root.msWidget.armPresent(host, { onChange: function () { plot.resize(); plot.requestRender(); } });
  if (root.msQBlock && root.msQBlock.mount && QUESTIONS[sec]) {
    root.msQBlock.mount(qs, sec, QUESTIONS[sec], function (id) {
      var spec = SHOW[id];
      if (spec) apply(spec);
    });
  }
}
function register() {
  if (!root.msGraph || !root.msWidget || !root.msWidget.kinds) { setTimeout(register, 30); return; }
  var W = root.msWidget;
  if (W.kinds.__binomial) { if (W.scan) W.scan(root.document); return; }
  W.kinds.__binomial = true;
  W.kinds["binomial-series"] = function (node) {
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
