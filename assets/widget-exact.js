(function (root) {
"use strict";
if (root.msExact) {
  if (typeof module !== "undefined" && module.exports) module.exports = root.msExact;
  return;
}
function gcd(a, b) {
  a = a < 0n ? -a : a;
  b = b < 0n ? -b : b;
  while (b) { var t = a % b; a = b; b = t; }
  return a || 1n;
}
function make(n, d) {
  n = BigInt(n);
  d = d == null ? 1n : BigInt(d);
  if (d < 0n) { n = -n; d = -d; }
  if (d === 0n) return null;
  var g = gcd(n, d);
  return [n / g, d / g];
}
function is0(q) { return !q || q[0] === 0n; }
function eq(a, b) { return !!a && !!b && a[0] === b[0] && a[1] === b[1]; }
function neg(a) { return make(-a[0], a[1]); }
function add(a, b) { return make(a[0] * b[1] + b[0] * a[1], a[1] * b[1]); }
function sub(a, b) { return add(a, neg(b)); }
function mul(a, b) { return make(a[0] * b[0], a[1] * b[1]); }
function div(a, b) { return b && b[0] !== 0n ? make(a[0] * b[1], a[1] * b[0]) : null; }
function cmp(a, b) {
  var d = a[0] * b[1] - b[0] * a[1];
  return d < 0n ? -1 : d > 0n ? 1 : 0;
}
function pow(a, n) {
  n = Number(n);
  if (!Number.isInteger(n)) return null;
  if (n < 0) { a = div(make(1), a); n = -n; if (!a) return null; }
  var r = make(1), b = a;
  while (n) {
    if (n & 1) r = mul(r, b);
    n >>= 1;
    if (n) b = mul(b, b);
  }
  return r;
}
function parse(s) {
  var t = String(s == null ? "" : s).trim().replace(/\s+/g, "");
  if (!t || !/^[+-]?(?:\d+\/\d+|\d+\.\d+|\d+|\.\d+)$/.test(t)) return null;
  var sign = 1;
  if (t[0] === "+") t = t.slice(1);
  else if (t[0] === "-") { sign = -1; t = t.slice(1); }
  var sgn = BigInt(sign);
  if (t.indexOf("/") >= 0) {
    var p = t.split("/");
    if (p[1] === "0") return null;
    return make(sgn * BigInt(p[0]), BigInt(p[1]));
  }
  if (t.indexOf(".") >= 0) {
    var bits = t.split(".");
    var den = 10n ** BigInt((bits[1] || "").length || 0);
    var num = BigInt(bits[0] || "0") * den + BigInt(bits[1] || "0");
    return make(sgn * num, den);
  }
  return make(sgn * BigInt(t), 1);
}
function str(q) {
  if (!q) return "";
  if (q[1] === 1n) return q[0].toString();
  return q[0].toString() + "/" + q[1].toString();
}
function tex(q) {
  if (!q) return "";
  if (q[1] === 1n) return q[0].toString();
  var negv = q[0] < 0n;
  var n = (negv ? -q[0] : q[0]).toString();
  return (negv ? "-" : "") + "\\dfrac{" + n + "}{" + q[1].toString() + "}";
}
function texFrac(num, den) {
  var q = typeof num === "bigint" || typeof num === "number" ? make(num, den == null ? 1 : den) : num;
  return tex(q);
}
function toFixedSig(q, sig) {
  sig = sig || 6;
  if (!q || is0(q)) return "0";
  var v = Number(q[0]) / Number(q[1]);
  if (!isFinite(v) || v === 0) return "0";
  return String(Number(v.toExponential(sig - 1)));
}
function coef(p, i) { return p && p[i] ? p[i] : make(0); }
function trim(p) {
  var a = [];
  var i;
  for (i = 0; i < (p ? p.length : 0); i++) a.push(coef(p, i));
  while (a.length && is0(a[a.length - 1])) a.pop();
  return a;
}
function deg(p) { p = trim(p); return p.length ? p.length - 1 : -1; }
function padd(a, b) {
  var n = Math.max(a ? a.length : 0, b ? b.length : 0), o = [], i;
  for (i = 0; i < n; i++) o.push(add(coef(a, i), coef(b, i)));
  return trim(o);
}
function psub(a, b) { return padd(a, (b || []).map(neg)); }
function pscale(p, k) { return trim((p || []).map(function (c) { return mul(coef([c], 0), k); })); }
function pmul(a, b) {
  if (!a || !b || !a.length || !b.length) return [];
  var o = [], i, j;
  for (i = 0; i < a.length; i++) {
    if (is0(coef(a, i))) continue;
    for (j = 0; j < b.length; j++) {
      o[i + j] = add(coef(o, i + j), mul(coef(a, i), coef(b, j)));
    }
  }
  return trim(o);
}
function deriv(p) {
  var o = [], i;
  for (i = 1; i < (p ? p.length : 0); i++) o.push(mul(coef(p, i), make(i)));
  return trim(o);
}
function antideriv(p) {
  var o = [make(0)], i;
  for (i = 0; i < (p ? p.length : 0); i++) o.push(div(coef(p, i), make(i + 1)));
  return trim(o);
}
function peval(p, x) {
  var r = make(0), i;
  for (i = (p ? p.length : 0) - 1; i >= 0; i--) r = add(mul(r, x), coef(p, i));
  return r;
}
function divmod(N, D) {
  var n = trim(N), d = trim(D);
  if (!d.length) return null;
  if (deg(n) < deg(d)) return { q: [], r: n };
  var q = [], r = n.slice(), dd = d.length - 1, lead = d[dd], guard = 0;
  while (r.length - 1 >= dd && r.length && guard < 12) {
    var k = r.length - 1 - dd;
    var c = div(r[r.length - 1], lead);
    if (!c) return null;
    while (q.length <= k) q.push(make(0));
    q[k] = c;
    var subp = [], i;
    for (i = 0; i < d.length; i++) subp[i + k] = mul(c, d[i]);
    r = trim(psub(r, subp));
    guard++;
  }
  return { q: trim(q), r: r };
}
function sqrtSimp(rat) {
  var q = rat && rat.length === 2 ? rat : null;
  if (!q || q[0] < 0n) return null;
  var inside = q[0] * q[1], c = q[1], a = 1n, b = inside, x = 2n;
  while (x * x <= b) {
    var sq = x * x;
    if (b % sq === 0n) { a *= x; b /= sq; }
    else x += 1n;
  }
  var g = gcd(a, c);
  a /= g;
  c /= g;
  var body = b === 1n ? a.toString() : (a === 1n ? "\\sqrt{" + b.toString() + "}" : a.toString() + "\\sqrt{" + b.toString() + "}");
  var texOut = c === 1n ? body : "\\dfrac{" + body + "}{" + c.toString() + "}";
  return { a: a, b: b, c: c, tex: texOut };
}
var Q = { make: make, add: add, sub: sub, mul: mul, div: div, pow: pow, cmp: cmp, parse: parse, tex: tex, toFixedSig: toFixedSig, str: str, eq: eq, is0: is0, neg: neg };
var poly = { add: padd, sub: psub, mul: pmul, scale: pscale, deriv: deriv, antideriv: antideriv, eval: peval, divmod: divmod, trim: trim, deg: deg, coef: coef };
var api = { Q: Q, poly: poly, sqrtSimp: sqrtSimp, texFrac: texFrac };
root.msExact = api;
if (typeof module !== "undefined" && module.exports) module.exports = api;
})(typeof window !== "undefined" ? window : global);
