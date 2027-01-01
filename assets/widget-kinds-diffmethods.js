(function (root) {
"use strict";
var E = root.msExact;
if (!E && typeof require === "function") E = require("./widget-exact.js");
var ML = root.msMathLayout;
if (!ML && typeof require === "function") ML = require("./ms-mathlayout.js");
var Q = E.Q, P = E.poly;
var ZERO = Q.make(0), ONE = Q.make(1), NEG1 = Q.make(-1), HALF = Q.make(1, 2), NHALF = Q.make(-1, 2), N3H = Q.make(-3, 2);

function formatSf3(x) {
  if (!isFinite(x)) return "";
  if (x === 0) return "0";
  return String(Number(Number(x).toPrecision(3)));
}
function toQ(v) {
  if (v == null || v === "") return null;
  if (Array.isArray(v) && typeof v[0] === "bigint") return v;
  if (typeof v === "number") {
    if (!Number.isFinite(v) || !Number.isInteger(v)) return null;
    return Q.make(v);
  }
  var s = String(v).trim().replace(/\s+/g, "");
  if (!s || /[.]/.test(s)) return null;
  return Q.parse(s);
}
function qn(q) { return q ? Number(q[0]) / Number(q[1]) : NaN; }
function gcd3(a, b, c) {
  function g(x, y) { x = x < 0n ? -x : x; y = y < 0n ? -y : y; while (y) { var t = x % y; x = y; y = t; } return x || 1n; }
  return g(g(a, b), c);
}
function isqrt(n) {
  if (n < 0n) return null;
  if (n < 2n) return n;
  var x = n, y = (x + 1n) / 2n;
  while (y < x) { x = y; y = (x + n / x) / 2n; }
  return x;
}
function sqrtQ(u) {
  if (!u || Q.cmp(u, ZERO) < 0) return null;
  if (Q.is0(u)) return ZERO;
  var sn = isqrt(u[0]), sd = isqrt(u[1]);
  if (sn != null && sd && sn * sn === u[0] && sd * sd === u[1]) return Q.make(sn, sd);
  return null;
}
function okN(q) {
  if (!q) return false;
  if (q[1] === 1n && q[0] > 0n) return true;
  return Q.eq(q, NEG1) || Q.eq(q, HALF) || Q.eq(q, NHALF);
}
function expTex(q) {
  if (q[1] === 1n) return q[0].toString();
  var neg = Q.cmp(q, ZERO) < 0, a = neg ? Q.neg(q) : q;
  return (neg ? "-" : "") + "\\frac{" + a[0].toString() + "}{" + a[1].toString() + "}";
}
function wrapNegTex(t) {
  t = String(t || "");
  if (t.charAt(0) === "-") return "\\left(" + t + "\\right)";
  return t;
}
function powOf(base, exp) {
  if (Q.eq(exp, ONE)) return base;
  if (Q.is0(exp)) return "1";
  return wrapNegTex(base) + "^{" + expTex(exp) + "}";
}
function termTex(q, pow, first) {
  if (!q || Q.is0(q)) return "";
  var neg = Q.cmp(q, ZERO) < 0, a = neg ? Q.neg(q) : q;
  var c = (Q.eq(a, ONE) && pow !== 0) ? "" : Q.tex(a);
  var body = pow === 0 ? (c || "1") : pow === 1 ? c + "x" : c + "x^{" + pow + "}";
  if (first) return neg ? "-" + body : body;
  return (neg ? "-" : "+") + body;
}
function polyTexArr(p) {
  p = P.trim(p || []);
  if (!p.length) return "0";
  var i, parts = [], first = true, t;
  for (i = p.length - 1; i >= 0; i--) {
    t = termTex(p[i], i, first);
    if (t) { parts.push(t); first = false; }
  }
  return parts.join("") || "0";
}
function linTex(a, b) {
  var t = termTex(a, 1, true), s = termTex(b, 0, !t);
  return (t || (Q.is0(b) ? "0" : "")) + (s || "");
}
function timesQs(arr) {
  var out = [], i, q, t;
  for (i = 0; i < arr.length; i++) {
    q = arr[i];
    if (!q || Q.eq(q, ONE)) continue;
    t = Q.tex(q);
    if (Q.cmp(q, ZERO) < 0) t = "\\left(" + t + "\\right)";
    out.push(t);
  }
  return out.length ? out.join("\\times") : "1";
}
function yChainTex(k, a, b, n) {
  var inner = powOf("\\left(" + linTex(a, b) + "\\right)", n);
  if (Q.eq(k, ONE)) return inner;
  if (Q.eq(k, NEG1)) return "-" + inner;
  return Q.tex(k) + inner;
}
function powQ(u, exp) {
  if (!u || !exp) return null;
  if (exp[1] === 1n) return Q.pow(u, Number(exp[0]));
  if (Q.eq(exp, HALF)) return sqrtQ(u);
  if (Q.eq(exp, NHALF)) { var s = sqrtQ(u); return s && !Q.is0(s) ? Q.div(ONE, s) : null; }
  if (Q.eq(exp, N3H)) { var r = sqrtQ(u); return r && !Q.is0(u) && !Q.is0(r) ? Q.div(ONE, Q.mul(u, r)) : null; }
  return null;
}
function needPos(n) { return Q.eq(n, HALF) || Q.eq(n, NHALF); }
function finish(o) { return o; }

function intLine(m, x1, y1) {
  if (!m) {
    var A = x1[1], Cneg = -x1[0], g = gcd3(A, 0n, Cneg);
    A /= g; Cneg /= g;
    if (A < 0n) { A = -A; Cneg = -Cneg; }
    return (A === 1n ? "x" : A.toString() + "x") + (Cneg === 0n ? "" : (Cneg > 0n ? "+" + Cneg.toString() : Cneg.toString())) + "=0";
  }
  var A = m, B = NEG1, C = Q.sub(y1, Q.mul(m, x1));
  var den = A[1] * B[1] * C[1];
  var a = A[0] * den / A[1], b = B[0] * den / B[1], c = C[0] * den / C[1];
  var g = gcd3(a, b, c);
  a /= g; b /= g; c /= g;
  if (a < 0n || (a === 0n && b < 0n)) { a = -a; b = -b; c = -c; }
  var parts = [];
  function push(v, name) {
    if (v === 0n) return;
    var neg = v < 0n, av = neg ? -v : v;
    var body = name && av === 1n ? name : av.toString() + name;
    if (!parts.length) parts.push(neg ? "-" + body : body);
    else parts.push((neg ? "-" : "+") + body);
  }
  push(a, "x");
  push(b, "y");
  push(c, "");
  return (parts.join("") || "0") + "=0";
}
function ymxc(m, x1, y1) {
  if (!m) return "x=" + Q.tex(x1);
  if (Q.is0(m)) return "y=" + Q.tex(y1);
  var c = Q.sub(y1, Q.mul(m, x1));
  return "y=" + termTex(m, 1, true) + termTex(c, 0, false);
}
function ptGradLine(y1, m, x1) {
  var left = "y";
  if (!Q.is0(y1)) left += (Q.cmp(y1, ZERO) < 0 ? "+" : "-") + Q.tex(Q.cmp(y1, ZERO) < 0 ? Q.neg(y1) : y1);
  var mt = Q.tex(m), right;
  if (Q.is0(x1)) {
    if (Q.eq(m, ONE)) right = "x";
    else if (Q.eq(m, NEG1)) right = "-x";
    else right = mt + "x";
  } else {
    var xp = "x" + (Q.cmp(x1, ZERO) < 0 ? "+" : "-") + Q.tex(Q.cmp(x1, ZERO) < 0 ? Q.neg(x1) : x1);
    right = mt + "\\left(" + xp + "\\right)";
  }
  return left + "=" + right;
}
function interceptTex(s) {
  var q = toQ(s);
  if (!q) return String(s == null ? "" : s);
  var t = Q.tex(q);
  return Q.cmp(q, ZERO) < 0 ? "\\left(" + t + "\\right)" : t;
}

var TXT = {
  we21: "Differentiate \\(y=(x^2+1)^4\\).",
  we22: "Find the gradient of \\(y=\\dfrac{4}{\\sqrt{2x+5}}\\) at \\(x=2\\).",
  qc21: "Find \\(\\dfrac{\\mathrm{d}y}{\\mathrm{d}x}\\) for \\(y=(2x+1)^3\\) when \\(x=1\\).",
  qc22: "Find the gradient of \\(y=\\sqrt{2x+5}\\) at \\(x=2\\).",
  qc23: "Find the gradient of \\(y=\\dfrac{6}{2x+1}\\) at \\(x=1\\).",
  we31: "Find the equations of the tangent and the normal to \\(y=x^3-2x\\) at the point \\((2, 4)\\).",
  we32: "The tangent to \\(y=x^2-4x+7\\) at \\(P\\) is parallel to \\(y=2x\\). Find the coordinates of \\(P\\).",
  fm24: "A curve has the equation \\(y=\\dfrac{3}{2x^2-5}\\). Find the equation of the normal to the curve at the point \\((2, 1)\\), giving your answer in the form \\(ax+by+c=0\\), where \\(a\\), \\(b\\) and \\(c\\) are integers. [6]",
  mj17: "The line \\(3y+x=25\\) is a normal to the curve \\(y=x^2-5x+k\\). Find the value of the constant \\(k\\). [6]",
  qc31: "Find the gradient of the normal to \\(y=2x^2+3x+1\\) at \\(x=1\\).",
  qc32: "The tangent to \\(y=2x^2+3x+1\\) at \\(x=1\\) meets the \\(y\\)-axis at \\(Q\\). Find the \\(y\\)-coordinate of \\(Q\\).",
  qc33: "The normal to \\(y=x^2+2x+1\\) at \\(x=1\\) meets the \\(x\\)-axis at \\(R\\). Find the \\(x\\)-coordinate of \\(R\\).",
  we41: "Find \\(\\dfrac{\\mathrm{d}^2y}{\\mathrm{d}x^2}\\) for \\(y=2x^4-x^3+5x\\), and its value at \\(x=-1\\).",
  we42: "Find \\(f''(x)\\) for \\(f(x)=\\dfrac{6}{x^2}+4\\sqrt{x}\\).",
  qc41: "Given \\(y=2x^3+3x^2\\), find \\(\\dfrac{\\mathrm{d}^2y}{\\mathrm{d}x^2}\\) at \\(x=1\\).",
  qc42: "Given \\(y=\\dfrac{4}{x}\\), find \\(\\dfrac{\\mathrm{d}^2y}{\\mathrm{d}x^2}\\) at \\(x=2\\).",
  qc43: "Given \\(y=8\\sqrt{x}\\), find \\(\\dfrac{\\mathrm{d}^2y}{\\mathrm{d}x^2}\\) at \\(x=4\\)."
};

var METH = {
  we21: ["u=x^{2}+1", "y=u^{4}", "\\dfrac{\\mathrm{d}y}{\\mathrm{d}x}=4u^{3}\\times2x", "=8x(x^{2}+1)^{3}"],
  we22: ["y=4(2x+5)^{-\\frac{1}{2}}", "\\dfrac{\\mathrm{d}y}{\\mathrm{d}x}=4\\times\\left(-\\dfrac{1}{2}\\right)(2x+5)^{-\\frac{3}{2}}\\times2", "=-4(2x+5)^{-\\frac{3}{2}}", "\\text{At }x=2:", "-4\\times9^{-\\frac{3}{2}}=-\\dfrac{4}{27}"],
  qc21: ["\\dfrac{\\mathrm{d}y}{\\mathrm{d}x}=6(2x+1)^{2}", "6\\times3^{2}"],
  qc22: ["\\dfrac{\\mathrm{d}y}{\\mathrm{d}x}=(2x+5)^{-\\frac{1}{2}}", "9^{-\\frac{1}{2}}=\\dfrac{1}{3}"],
  qc23: ["\\dfrac{\\mathrm{d}y}{\\mathrm{d}x}=-12(2x+1)^{-2}", "-\\dfrac{12}{9}"],
  we31: ["\\dfrac{\\mathrm{d}y}{\\mathrm{d}x}=3x^{2}-2=10\\text{ at }x=2", "\\text{Tangent: }y-4=10(x-2)\\text{, so }y=10x-16", "\\text{Normal: }y-4=-\\dfrac{1}{10}(x-2)\\text{, so }x+10y-42=0"],
  we32: ["2x-4=2", "x=3\\text{, }y=9-12+7=4"],
  fm24: ["\\dfrac{\\mathrm{d}y}{\\mathrm{d}x}=kx(2x^{2}-5)^{-2}", "\\dfrac{\\mathrm{d}y}{\\mathrm{d}x}=-12x(2x^{2}-5)^{-2}", "\\text{At }(2, 1)\\text{: gradient }=-\\dfrac{24}{9}=-\\dfrac{8}{3}", "\\text{Gradient of the normal }=\\dfrac{3}{8}", "y-1=\\dfrac{3}{8}(x-2)", "3x-8y+2=0"],
  mj17: ["\\text{Gradient of the normal is }-\\dfrac{1}{3}", "\\text{Gradient of the tangent is }3", "\\dfrac{\\mathrm{d}y}{\\mathrm{d}x}=2x-5=3", "x=4", "\\text{On the line, }x=4\\text{ gives }y=7\\text{; substitute }(4, 7)\\text{ into the curve: }", "7=16-20+k", "k=11"],
  qc31: ["\\dfrac{\\mathrm{d}y}{\\mathrm{d}x}=4x+3=7"],
  qc32: ["\\text{Point }(1, 6)\\text{, gradient }7", "y-6=7(x-1)\\text{, so }y=7x-1"],
  qc33: ["\\text{Point }(1, 4)\\text{, tangent gradient }4\\text{, normal gradient }-\\dfrac{1}{4}", "0-4=-\\dfrac{1}{4}(x-1)\\text{, so }x-1=16"],
  we41: ["\\dfrac{\\mathrm{d}y}{\\mathrm{d}x}=8x^{3}-3x^{2}+5", "\\dfrac{\\mathrm{d}^{2}y}{\\mathrm{d}x^{2}}=24x^{2}-6x", "\\text{At }x=-1:", "24+6=30"],
  we42: ["f(x)=6x^{-2}+4x^{\\frac{1}{2}}", "f'(x)=-12x^{-3}+2x^{-\\frac{1}{2}}", "f''(x)=36x^{-4}-x^{-\\frac{3}{2}}"],
  qc41: ["\\dfrac{\\mathrm{d}y}{\\mathrm{d}x}=6x^{2}+6x", "\\dfrac{\\mathrm{d}^{2}y}{\\mathrm{d}x^{2}}=12x+6"],
  qc42: ["\\dfrac{\\mathrm{d}y}{\\mathrm{d}x}=-4x^{-2}", "\\dfrac{\\mathrm{d}^{2}y}{\\mathrm{d}x^{2}}=8x^{-3}=\\dfrac{8}{8}"],
  qc43: ["\\dfrac{\\mathrm{d}y}{\\mathrm{d}x}=4x^{-\\frac{1}{2}}", "\\dfrac{\\mathrm{d}^{2}y}{\\mathrm{d}x^{2}}=-2x^{-\\frac{3}{2}}=-\\dfrac{2}{8}"]
};

var LOCKED = {
  quadin: { method: METH.we21, exact: "8x(x^{2}+1)^{3}", answer: "8x(x^2+1)^3", deriv: "8x(x^{2}+1)^{3}" },
  givengrad: { method: METH.we32, exact: "P(3, 4)", answer: "P(3, 4)", point: "P(3, 4)", val: 4 },
  fm24: { method: METH.fm24, exact: "3x-8y+2=0", answer: "3x-8y+2=0", grad: "-8/3", normal: "3x-8y+2=0" },
  mj17: { method: METH.mj17, exact: "k=11", answer: "11", k: "11", val: 11 },
  powsum: { method: METH.we42, exact: "\\dfrac{36}{x^{4}}-\\dfrac{1}{x\\sqrt{x}}", answer: "36/x^4-1/(x\\sqrt{x})", d2: "36x^{-4}-x^{-3/2}" },
  recip: { method: METH.qc42, exact: "1", answer: "1", val: 1, sf: "1" },
  rootp: { method: METH.qc43, exact: "-0.25", answer: "-0.25", val: -0.25, sf: "-0.25" }
};

function overlay(spec, o) {
  if (o && !o.error && spec && spec.method && spec.method.length) o.method = spec.method.slice();
  return o;
}

function solveChain(k, a, b, n, c) {
  if (!k || !a || !b || !n) return finish({ error: "Enter integers or fractions." });
  if (Q.is0(a)) return finish({ error: "a cannot be 0 in (ax + b)." });
  if (!okN(n)) return finish({ error: "n must be a positive integer, -1, 1/2 or -1/2." });
  var nm1 = Q.sub(n, ONE), kn = Q.mul(k, n), kna = Q.mul(kn, a);
  var uT = linTex(a, b);
  var yU = Q.eq(k, ONE) ? powOf("u", n) : Q.eq(k, NEG1) ? "-" + powOf("u", n) : Q.tex(k) + powOf("u", n);
  var prodN = timesQs([k, n]), prodA = timesQs([k, n, a]), uPow = powOf("u", nm1);
  var dydU = Q.is0(nm1) ? prodN : (prodN === "1" ? uPow : prodN + uPow);
  var dydX = Q.is0(nm1) ? prodA : (prodA === "1" ? uPow : prodA + "\\times " + uPow);
  var pref = Q.eq(kna, ONE) ? "" : Q.eq(kna, NEG1) ? "-" : Q.tex(kna);
  var exact = Q.is0(nm1) ? Q.tex(kna) : pref + powOf("\\left(" + uT + "\\right)", nm1);
  var method = [
    "u=" + uT,
    "y=" + yU,
    "\\dfrac{\\mathrm{d}y}{\\mathrm{d}u}=" + dydU,
    "\\dfrac{\\mathrm{d}u}{\\mathrm{d}x}=" + Q.tex(a),
    "\\dfrac{\\mathrm{d}y}{\\mathrm{d}x}=" + dydX,
    "=" + exact
  ];
  var out = { tab: "chain", form: "chain", method: method, exact: exact, answer: exact, deriv: exact };
  if (c == null) return finish(out);
  var u = Q.add(Q.mul(a, c), b);
  if (needPos(n) && Q.cmp(u, ZERO) <= 0) return finish({ error: "ax + b must be positive at x = c." });
  if ((Q.eq(n, NEG1) || Q.eq(n, NHALF) || (n[1] === 1n && n[0] < 0n)) && Q.is0(u)) return finish({ error: "ax + b must not be 0 at x = c." });
  var up = powQ(u, nm1);
  var valQ = up ? Q.mul(kna, up) : null;
  var val = valQ ? qn(valQ) : qn(kna) * Math.pow(qn(u), qn(nm1));
  if (!isFinite(val)) return finish({ error: "ax + b must be positive at x = c." });
  method.push("\\text{At }x=" + Q.tex(c) + ":");
  var uShow = wrapNegTex(Q.tex(u));
  var sub = Q.eq(kna, ONE) ? powOf(uShow, nm1) : Q.tex(kna) + "\\times" + powOf(uShow, nm1);
  method.push(sub);
  if (valQ) {
    method.push("=" + Q.tex(valQ));
    out.exact = Q.tex(valQ);
    out.answer = Q.str(valQ);
    out.grad = Q.str(valQ);
  } else {
    method.push("\\approx " + formatSf3(val));
    out.exact = formatSf3(val);
    out.answer = formatSf3(val);
    out.grad = formatSf3(val);
  }
  out.val = val;
  out.sf = formatSf3(val);
  return finish(out);
}

function solveCubic(a, b, c, d, x1) {
  if (x1 == null) return finish({ error: "Enter integers or fractions." });
  a = a || ZERO; b = b || ZERO; c = c || ZERO; d = d || ZERO;
  if ([a, b, c, d, x1].some(function (q) { return !q; })) return finish({ error: "Enter integers or fractions." });
  var poly = [d, c, b, a];
  if (!P.trim(poly).length) return finish({ error: "Enter integers or fractions." });
  var dp = P.deriv(poly);
  var y1 = P.eval(poly, x1), m = P.eval(dp, x1);
  var yT = polyTexArr(poly), dT = polyTexArr(dp);
  var method = [
    "\\dfrac{\\mathrm{d}y}{\\mathrm{d}x}=" + dT,
    "\\text{At }x=" + Q.tex(x1) + ":",
    substPoly(dp, x1)
  ];
  method.push("=" + Q.tex(m));
  method.push("\\text{Point }\\left(" + Q.tex(x1) + ", " + Q.tex(y1) + "\\right)");
  var out = { tab: "tan", form: "cubic", method: method, m: Q.str(m), y1: Q.str(y1), x1: Q.str(x1), point: "(" + Q.str(x1) + ", " + Q.str(y1) + ")", deriv: dT, ytex: yT };
  if (Q.is0(m)) {
    method.push("\\text{Tangent gradient }m=0");
    method.push("y=" + Q.tex(y1));
    method.push("\\text{Normal is vertical: }x=" + Q.tex(x1));
    out.tangent = "y=" + Q.tex(y1);
    out.normal = "x=" + Q.tex(x1);
    out.exact = out.tangent + "; " + out.normal;
    out.answer = out.exact;
    out.grad = "0";
    out.nint = Q.str(x1);
    out.tyint = Q.str(y1);
    return finish(out);
  }
  var mn = Q.div(NEG1, m);
  var tEq = ymxc(m, x1, y1), nInt = intLine(mn, x1, y1);
  method.push("\\text{Tangent gradient }m=" + Q.tex(m));
  method.push(ptGradLine(y1, m, x1));
  method.push(tEq);
  method.push("\\text{Normal gradient }=" + Q.tex(mn));
  method.push(ptGradLine(y1, mn, x1));
  method.push(nInt);
  var tc = Q.sub(y1, Q.mul(m, x1)), nc = Q.sub(y1, Q.mul(mn, x1));
  out.tangent = tEq;
  out.normal = nInt;
  out.exact = tEq + "; " + nInt;
  out.answer = out.exact;
  out.grad = Q.str(mn);
  out.sf = formatSf3(qn(mn));
  out.tyint = Q.str(tc);
  out.nyint = Q.str(nc);
  if (!Q.is0(m)) out.txint = Q.str(Q.div(Q.neg(tc), m));
  if (!Q.is0(mn)) out.nxint = Q.str(Q.div(Q.neg(nc), mn));
  if (m[1] !== 1n) out.tInt = intLine(m, x1, y1);
  return finish(out);
}

function substPoly(p, x) {
  p = P.trim(p || []);
  if (!p.length) return "0";
  var i, parts = [], first = true, q, t, xt = Q.tex(x), xw = Q.cmp(x, ZERO) < 0 ? "\\left(" + xt + "\\right)" : xt;
  for (i = p.length - 1; i >= 0; i--) {
    q = p[i];
    if (Q.is0(q)) continue;
    var neg = Q.cmp(q, ZERO) < 0, a = neg ? Q.neg(q) : q;
    var c = Q.eq(a, ONE) && i !== 0 ? "" : Q.tex(a);
    if (i === 0) t = c || "1";
    else if (i === 1) t = c ? c + "\\times" + xw : xw;
    else t = (c ? c + "\\times" : "") + powOf(xw, Q.make(i));
    if (first) parts.push(neg ? "-" + t : t);
    else parts.push((neg ? "-" : "+") + t);
    first = false;
  }
  return parts.join("") || "0";
}

function solvePoly(a4, a3, a2, a1, a0, c) {
  a4 = a4 || ZERO; a3 = a3 || ZERO; a2 = a2 || ZERO; a1 = a1 || ZERO; a0 = a0 || ZERO;
  var poly = [a0, a1, a2, a3, a4];
  if (!P.trim(poly).length) return finish({ error: "Enter a polynomial." });
  var dp = P.deriv(poly), d2 = P.deriv(dp);
  var dT = polyTexArr(dp), d2T = polyTexArr(d2);
  var method = [
    "\\dfrac{\\mathrm{d}y}{\\mathrm{d}x}=" + dT,
    "\\dfrac{\\mathrm{d}^{2}y}{\\mathrm{d}x^{2}}=" + d2T
  ];
  var out = { tab: "second", form: "poly", method: method, exact: d2T, answer: d2T, deriv: dT, d2: d2T };
  if (c == null) return finish(out);
  var v = P.eval(d2, c);
  method.push("\\text{At }x=" + Q.tex(c) + ":");
  method.push(substPoly(d2, c));
  method.push("=" + Q.tex(v));
  out.exact = d2T;
  out.answer = Q.str(v);
  out.val = qn(v);
  out.sf = formatSf3(qn(v));
  out.at = Q.str(v);
  return finish(out);
}

function qOr0(v) {
  if (v == null || v === "") return ZERO;
  return toQ(v);
}
function badQ(v) { return v != null && v !== "" && !toQ(v); }
function solve(spec) {
  spec = spec || {};
  if (spec.locked && spec.form && LOCKED[spec.form]) {
    var L = LOCKED[spec.form], o = { tab: spec.tab, form: spec.form, locked: true, method: L.method.slice(), exact: L.exact, answer: L.answer };
    ["deriv", "d2", "grad", "normal", "point", "k", "val", "sf", "tangent"].forEach(function (key) { if (L[key] != null) o[key] = L[key]; });
    return finish(o);
  }
  var tab = spec.tab || "chain", form = spec.form || (tab === "tan" ? "cubic" : tab === "second" ? "poly" : "chain");
  var c = spec.c == null || spec.c === "" ? null : toQ(spec.c);
  if (form === "chain" || tab === "chain") {
    if (badQ(spec.k) || badQ(spec.a) || badQ(spec.b) || badQ(spec.c)) return finish({ error: "Enter integers or fractions." });
    if (spec.n != null && spec.n !== "" && !toQ(spec.n)) return finish({ error: "n must be a positive integer, -1, 1/2 or -1/2." });
    return overlay(spec, solveChain(toQ(spec.k), toQ(spec.a), toQ(spec.b), spec.n == null || spec.n === "" ? null : toQ(spec.n), c));
  }
  if (form === "cubic" || tab === "tan") {
    if (badQ(spec.a) || badQ(spec.b) || badQ(spec.c) || badQ(spec.d) || badQ(spec.x1)) return finish({ error: "Enter integers or fractions." });
    var x1 = spec.x1 == null || spec.x1 === "" ? null : toQ(spec.x1);
    return overlay(spec, solveCubic(qOr0(spec.a), qOr0(spec.b), qOr0(spec.c), qOr0(spec.d), x1));
  }
  if (badQ(spec.a4) || badQ(spec.a3) || badQ(spec.a2) || badQ(spec.a1) || badQ(spec.e) || badQ(spec.c)) return finish({ error: "Enter integers or fractions." });
  return overlay(spec, solvePoly(qOr0(spec.a4), qOr0(spec.a3), qOr0(spec.a2), qOr0(spec.a1), qOr0(spec.e), c));
}

function yAt(spec, x) {
  var form = spec.form, k = qn(toQ(spec.k)), a = qn(toQ(spec.a)), b = qn(toQ(spec.b)), n = spec.n == null || spec.n === "" ? NaN : qn(toQ(spec.n));
  var d = qn(toQ(spec.d == null || spec.d === "" ? 0 : spec.d));
  if (form === "quadin") return Math.pow(x * x + 1, 4);
  if (form === "givengrad") return x * x - 4 * x + 7;
  if (form === "fm24") return 3 / (2 * x * x - 5);
  if (form === "mj17") return x * x - 5 * x + 11;
  if (form === "powsum") return 6 / (x * x) + 4 * Math.sqrt(x);
  if (form === "recip") return 4 / x;
  if (form === "rootp") return 8 * Math.sqrt(x);
  if (form === "chain") {
    var u = a * x + b;
    if (n === 0.5) return u < 0 ? NaN : k * Math.sqrt(u);
    if (n === -0.5) return u <= 0 ? NaN : k / Math.sqrt(u);
    if (n === -1) return u === 0 ? NaN : k / u;
    return k * Math.pow(u, n);
  }
  if (form === "cubic") {
    var a3 = qn(toQ(spec.a == null || spec.a === "" ? 0 : spec.a));
    var a2 = qn(toQ(spec.b == null || spec.b === "" ? 0 : spec.b));
    var a1 = qn(toQ(spec.c == null || spec.c === "" ? 0 : spec.c));
    var a0 = qn(toQ(spec.d == null || spec.d === "" ? 0 : spec.d));
    return a3 * x * x * x + a2 * x * x + a1 * x + a0;
  }
  var A4 = qn(toQ(spec.a4 == null || spec.a4 === "" ? 0 : spec.a4));
  var A3 = qn(toQ(spec.a3 == null || spec.a3 === "" ? 0 : spec.a3));
  var A2 = qn(toQ(spec.a2 == null || spec.a2 === "" ? 0 : spec.a2));
  var A1 = qn(toQ(spec.a1 == null || spec.a1 === "" ? 0 : spec.a1));
  var A0 = qn(toQ(spec.e == null || spec.e === "" ? 0 : spec.e));
  return A4 * Math.pow(x, 4) + A3 * Math.pow(x, 3) + A2 * x * x + A1 * x + A0;
}
function dyAt(spec, x) {
  var form = spec.form, k = qn(toQ(spec.k)), a = qn(toQ(spec.a)), b = qn(toQ(spec.b)), n = spec.n == null || spec.n === "" ? NaN : qn(toQ(spec.n));
  if (form === "quadin") return 8 * x * Math.pow(x * x + 1, 3);
  if (form === "givengrad") return 2 * x - 4;
  if (form === "fm24") { var den = 2 * x * x - 5; return -12 * x / (den * den); }
  if (form === "mj17") return 2 * x - 5;
  if (form === "powsum") return -12 / Math.pow(x, 3) + 2 / Math.sqrt(x);
  if (form === "recip") return -4 / (x * x);
  if (form === "rootp") return 4 / Math.sqrt(x);
  if (form === "chain") {
    var u = a * x + b;
    if (u < 0 && (n === 0.5 || n === -0.5)) return NaN;
    if (u === 0 && n <= 0) return NaN;
    return k * n * Math.pow(u, n - 1) * a;
  }
  if (form === "cubic") {
    var a3 = qn(toQ(spec.a == null || spec.a === "" ? 0 : spec.a));
    var a2 = qn(toQ(spec.b == null || spec.b === "" ? 0 : spec.b));
    var a1 = qn(toQ(spec.c == null || spec.c === "" ? 0 : spec.c));
    return 3 * a3 * x * x + 2 * a2 * x + a1;
  }
  var A4 = qn(toQ(spec.a4 == null || spec.a4 === "" ? 0 : spec.a4));
  var A3 = qn(toQ(spec.a3 == null || spec.a3 === "" ? 0 : spec.a3));
  var A2 = qn(toQ(spec.a2 == null || spec.a2 === "" ? 0 : spec.a2));
  var A1 = qn(toQ(spec.a1 == null || spec.a1 === "" ? 0 : spec.a1));
  return 4 * A4 * Math.pow(x, 3) + 3 * A3 * x * x + 2 * A2 * x + A1;
}
function d2At(spec, x) {
  var form = spec.form;
  if (form === "powsum") return 36 / Math.pow(x, 4) - 1 / Math.pow(x, 1.5);
  if (form === "recip") return 8 / Math.pow(x, 3);
  if (form === "rootp") return -2 / Math.pow(x, 1.5);
  if (form === "poly" || spec.tab === "second") {
    var A4 = qn(toQ(spec.a4 == null || spec.a4 === "" ? 0 : spec.a4));
    var A3 = qn(toQ(spec.a3 == null || spec.a3 === "" ? 0 : spec.a3));
    var A2 = qn(toQ(spec.a2 == null || spec.a2 === "" ? 0 : spec.a2));
    return 12 * A4 * x * x + 6 * A3 * x + 2 * A2;
  }
  var h = 1e-6, d = dyAt(spec, x);
  return (dyAt(spec, x + h) - dyAt(spec, x - h)) / (2 * h);
}

function captionOf(spec, m) {
  if (!spec || (m && m.error)) return "";
  if (spec.form === "quadin") return "Curve \\(y=(x^{2}+1)^{4}\\) with the tangent at a marked point.";
  if (spec.form === "givengrad") return "Curve \\(y=x^{2}-4x+7\\) and the point \\(P(3, 4)\\) where the tangent is parallel to \\(y=2x\\).";
  if (spec.form === "fm24") return "Curve \\(y=\\dfrac{3}{2x^{2}-5}\\) with the tangent and the normal at \\((2, 1)\\).";
  if (spec.form === "mj17") return "Curve \\(y=x^{2}-5x+11\\) with the tangent and the normal at \\((4, 7)\\).";
  if (spec.form === "powsum") return "Curve \\(f(x)=\\dfrac{6}{x^{2}}+4\\sqrt{x}\\) with the tangent at a marked point.";
  if (spec.form === "recip") return "Curve \\(y=\\dfrac{4}{x}\\) with the tangent at \\(x=2\\).";
  if (spec.form === "rootp") return "Curve \\(y=8\\sqrt{x}\\) with the tangent at \\(x=4\\).";
  if (spec.form === "chain") {
    var k = toQ(spec.k), a = toQ(spec.a), b = toQ(spec.b), n = toQ(spec.n);
    if (!k || !a || !b || !n) return "";
    var c = spec.c == null || spec.c === "" ? null : toQ(spec.c);
    var s = "Curve \\(y=" + yChainTex(k, a, b, n) + "\\)";
    if (c && m && !m.error) s += ", tangent at \\(x=" + Q.tex(c) + "\\) with gradient \\(" + (m.grad ? (m.grad.indexOf("/") >= 0 ? Q.tex(toQ(m.grad)) : m.grad) : m.sf || "") + "\\)";
    return s + ".";
  }
  if (spec.form === "cubic") {
    return "Curve with the tangent" + (spec.tab === "tan" ? " and the normal" : "") + (m && m.point ? " at \\(" + m.point.replace(/ /g, "\\,") + "\\)" : "") + ".";
  }
  return "Curve with the tangent at the chosen point.";
}

var PRESETS = {
  "P1-7.2": [
    { id: "we21", label: "Worked example 1", src: "P1-7.2 Worked example 1", text: TXT.we21, tab: "chain", form: "quadin", locked: true, method: METH.we21 },
    { id: "we22", label: "Worked example 2", src: "P1-7.2 Worked example 2", text: TXT.we22, tab: "chain", form: "chain", k: 4, a: 2, b: 5, n: "-1/2", c: 2, method: METH.we22 },
    { id: "qc21", label: "Quick check 1", src: "P1-7.2 Quick check 1", text: TXT.qc21, tab: "chain", form: "chain", k: 1, a: 2, b: 1, n: 3, c: 1, method: METH.qc21 },
    { id: "qc22", label: "Quick check 2", src: "P1-7.2 Quick check 2", text: TXT.qc22, tab: "chain", form: "chain", k: 1, a: 2, b: 5, n: "1/2", c: 2, method: METH.qc22 },
    { id: "qc23", label: "Quick check 3", src: "P1-7.2 Quick check 3", text: TXT.qc23, tab: "chain", form: "chain", k: 6, a: 2, b: 1, n: -1, c: 1, method: METH.qc23 }
  ],
  "P1-7.3": [
    { id: "we31", label: "Worked example 1", src: "P1-7.3 Worked example 1", text: TXT.we31, tab: "tan", form: "cubic", a: 1, b: 0, c: -2, d: 0, x1: 2, method: METH.we31 },
    { id: "we32", label: "Worked example 2", src: "P1-7.3 Worked example 2", text: TXT.we32, tab: "tan", form: "givengrad", locked: true, a: 0, b: 1, c: -4, d: 7, x1: 3, method: METH.we32 },
    { id: "fm24", label: "Past paper FM24", src: "Past paper 9709/12/F/M/24 Q5", text: TXT.fm24, tab: "tan", form: "fm24", locked: true, x1: 2, method: METH.fm24 },
    { id: "mj17", label: "Past paper MJ17", src: "Past paper 9709/13/M/J/17 Q6", text: TXT.mj17, tab: "tan", form: "mj17", locked: true, x1: 4, method: METH.mj17 },
    { id: "qc31", label: "Quick check 1", src: "P1-7.3 Quick check 1", text: TXT.qc31, tab: "tan", form: "cubic", a: 0, b: 2, c: 3, d: 1, x1: 1, method: METH.qc31 },
    { id: "qc32", label: "Quick check 2", src: "P1-7.3 Quick check 2", text: TXT.qc32, tab: "tan", form: "cubic", a: 0, b: 2, c: 3, d: 1, x1: 1, method: METH.qc32 },
    { id: "qc33", label: "Quick check 3", src: "P1-7.3 Quick check 3", text: TXT.qc33, tab: "tan", form: "cubic", a: 0, b: 1, c: 2, d: 1, x1: 1, method: METH.qc33 }
  ],
  "P1-7.4": [
    { id: "we41", label: "Worked example 1", src: "P1-7.4 Worked example 1", text: TXT.we41, tab: "second", form: "poly", a4: 2, a3: -1, a2: 0, a1: 5, e: 0, c: -1, method: METH.we41 },
    { id: "we42", label: "Worked example 2", src: "P1-7.4 Worked example 2", text: TXT.we42, tab: "second", form: "powsum", locked: true, c: 1, method: METH.we42 },
    { id: "qc41", label: "Quick check 1", src: "P1-7.4 Quick check 1", text: TXT.qc41, tab: "second", form: "poly", a4: 0, a3: 2, a2: 3, a1: 0, e: 0, c: 1, method: METH.qc41 },
    { id: "qc42", label: "Quick check 2", src: "P1-7.4 Quick check 2", text: TXT.qc42, tab: "second", form: "recip", locked: true, c: 2, method: METH.qc42 },
    { id: "qc43", label: "Quick check 3", src: "P1-7.4 Quick check 3", text: TXT.qc43, tab: "second", form: "rootp", locked: true, c: 4, method: METH.qc43 }
  ]
};

var SHOW = {
  "P1-7.2-QC1-gen": { tab: "chain", form: "chain", k: 1, a: 2, b: 1, n: 3, c: 1, src: "P1-7.2 Quick check 1", label: "Quick check 1", text: TXT.qc21, method: METH.qc21 },
  "P1-7.2-QC2-gen": { tab: "chain", form: "chain", k: 1, a: 2, b: 5, n: "1/2", c: 2, origK: 3, src: "P1-7.2 Quick check 2", label: "Quick check 2", text: TXT.qc22, method: METH.qc22 },
  "P1-7.2-QC3-gen": { tab: "chain", form: "chain", k: 6, a: 2, b: 1, n: -1, c: 1, d: 1, src: "P1-7.2 Quick check 3", label: "Quick check 3", text: TXT.qc23, method: METH.qc23 },
  "P1-7.3-QC1-gen": { tab: "tan", form: "cubic", a: 0, b: 2, c: 3, d: 1, x1: 1, p: 1, src: "P1-7.3 Quick check 1", label: "Quick check 1", text: TXT.qc31, method: METH.qc31 },
  "P1-7.3-QC2-gen": { tab: "tan", form: "cubic", a: 0, b: 2, c: 3, d: 1, x1: 1, p: 1, src: "P1-7.3 Quick check 2", label: "Quick check 2", text: TXT.qc32, method: METH.qc32 },
  "P1-7.3-QC3-gen": { tab: "tan", form: "cubic", a: 0, b: 1, c: 2, d: 1, x1: 1, p: 1, src: "P1-7.3 Quick check 3", label: "Quick check 3", text: TXT.qc33, method: METH.qc33 },
  "P1-7.3-PP-9709-12-FM24-Q5": { tab: "tan", form: "fm24", locked: true, x1: 2, src: "Past paper 9709/12/F/M/24 Q5", label: "Past paper FM24", text: TXT.fm24, method: METH.fm24 },
  "P1-7.3-PP-9709-13-MJ17-Q6": { tab: "tan", form: "mj17", locked: true, x1: 4, src: "Past paper 9709/13/M/J/17 Q6", label: "Past paper MJ17", text: TXT.mj17, method: METH.mj17 },
  "P1-7.4-QC1-gen": { tab: "second", form: "poly", a4: 0, a3: 2, a2: 3, a1: 0, e: 0, c: 1, a: 2, b: 3, src: "P1-7.4 Quick check 1", label: "Quick check 1", text: TXT.qc41, method: METH.qc41 },
  "P1-7.4-QC2-gen": { tab: "second", form: "recip", locked: true, c: 2, a: 4, src: "P1-7.4 Quick check 2", label: "Quick check 2", text: TXT.qc42, method: METH.qc42 },
  "P1-7.4-QC3-gen": { tab: "second", form: "rootp", locked: true, c: 4, a: 8, k: 2, src: "P1-7.4 Quick check 3", label: "Quick check 3", text: TXT.qc43, method: METH.qc43 }
};
var QUESTIONS = {
  "P1-7.2": ["P1-7.2-QC1-gen", "P1-7.2-QC2-gen", "P1-7.2-QC3-gen"],
  "P1-7.3": ["P1-7.3-QC1-gen", "P1-7.3-QC2-gen", "P1-7.3-QC3-gen", "P1-7.3-PP-9709-12-FM24-Q5", "P1-7.3-PP-9709-13-MJ17-Q6"],
  "P1-7.4": ["P1-7.4-QC1-gen", "P1-7.4-QC2-gen", "P1-7.4-QC3-gen"]
};

var api = {
  solve: solve, formatSf3: formatSf3, toQ: toQ, splitRows: function (tex, level) { return ML.splitRows(tex, level, { extra: "display", seps2: "+-" }); },
  yAt: yAt, dyAt: dyAt, d2At: d2At, captionOf: captionOf, ymxc: ymxc, intLine: intLine, polyTexArr: polyTexArr, substPoly: substPoly, ptGradLine: ptGradLine, interceptTex: interceptTex,
  presets: PRESETS, show: SHOW, questions: QUESTIONS, locked: LOCKED, txt: TXT, meth: METH, Q: Q
};
root.msDiffMethods = api;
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
function fillMixed(line, tex) {
  var re = /\\text\{([^{}]*)\}/g, last = 0, m, span;
  line.textContent = "";
  while ((m = re.exec(tex))) {
    if (m.index > last) {
      span = el("span", "ms-dm-math");
      span.textContent = "\\(" + tex.slice(last, m.index) + "\\)";
      line.appendChild(span);
    }
    line.appendChild(root.document.createTextNode(m[1]));
    last = m.index + m[0].length;
  }
  if (last < tex.length) {
    span = el("span", "ms-dm-math");
    span.textContent = "\\(" + tex.slice(last) + "\\)";
    line.appendChild(span);
  }
}
function dmRender(d, row, ctx) {
  if (ctx.mixed && ctx.mixed[ctx.idx]) fillMixed(d, row);
  else d.textContent = "\\(" + row + "\\)";
}
function dmOpts() {
  return {
    lineClass: "ms-ml-line",
    genKey: "_layGen",
    trackLaying: false,
    markLaid: true,
    allowMixed: true,
    overflow: "box",
    split: { extra: "display", seps2: "+-" },
    renderRow: dmRender,
    typeset: jax,
    fit: { steps: ["9"] }
  };
}
function layoutMethod(formula, meth) { return ML.layout(formula, meth, dmOpts()); }
function fitMath(node) { ML.fitMath(node, { steps: ["9"] }); }
function sectionId(node) {
  var n = node.closest("[data-section]") || node.closest("[data-sec]");
  return n ? (n.getAttribute("data-section") || n.getAttribute("data-sec") || "") : "";
}
function field(lab, aria, onIn) {
  var wrap = el("label", "ms-dm-field");
  wrap.appendChild(el("span", "ms-dm-flab", lab));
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
  var sec = sectionId(host) || "P1-7.2";
  var list = PRESETS[sec] || PRESETS["P1-7.2"];
  var startTab = sec === "P1-7.3" ? "tan" : sec === "P1-7.4" ? "second" : "chain";
  var chain = { form: "chain", k: "1", a: "2", b: "1", n: "3", c: "1", src: "", quote: "", example: null, edited: false, locked: false, method: null };
  var tan = { form: "cubic", a: "1", b: "0", c: "-2", d: "0", x1: "2", src: "", quote: "", example: null, edited: false, locked: false, method: null };
  var second = { form: "poly", a4: "2", a3: "-1", a2: "0", a1: "5", e: "0", c: "-1", src: "", quote: "", example: null, edited: false, locked: false, method: null };
  var state = { tab: startTab };
  function cur() { return state.tab === "tan" ? tan : state.tab === "second" ? second : chain; }
  function slotOf(tab) { return tab === "tan" ? tan : tab === "second" ? second : chain; }
  function seedPreset(tab) {
    var i, s, p, secs = ["P1-7.2", "P1-7.3", "P1-7.4"];
    for (i = 0; i < list.length; i++) if (list[i].tab === tab) return list[i];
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
    ["k", "n", "a", "b", "c", "d", "x1", "a4", "a3", "a2", "a1", "e"].forEach(function (key) {
      if (p[key] != null) slot[key] = String(p[key]);
    });
  }
  host.classList.add("ms-ch6");
  host.tabIndex = 0;
  var head = el("p", "ms-ch6-h", "Differentiation methods");
  var tabs = el("div", "ms-ch6-seg");
  tabs.setAttribute("role", "group");
  tabs.setAttribute("aria-label", "Tab");
  var tabChain = btn("Chain rule", function () { state.tab = "chain"; render(); }, "Chain rule");
  var tabTan = btn("Tangents and normals", function () { state.tab = "tan"; render(); }, "Tangents and normals");
  var tabSec = btn("Second derivatives", function () { state.tab = "second"; render(); }, "Second derivatives");
  tabs.appendChild(tabChain); tabs.appendChild(tabTan); tabs.appendChild(tabSec);
  var pres = el("div", "ms-dm-pres ms-im-pres");
  pres.setAttribute("role", "group");
  pres.setAttribute("aria-label", "Examples");
  var preBtns = list.map(function (p) {
    var b = btn("", function () { apply(p); }, p.label);
    b.className = "ms-dm-pre ms-im-pre";
    b.appendChild(el("span", "ms-dm-pname", p.label));
    b.appendChild(el("span", "ms-dm-psrc", "Source: " + p.src));
    pres.appendChild(b);
    return b;
  });
  var editedLab = el("span", "ms-dm-edited", "edited");
  var reset = btn("Reset to example", function () { if (cur().example) apply(cur().example); }, "Reset to example");
  reset.className = "ms-dm-reset ms-im-reset";
  var src = el("p", "ms-dm-src ms-im-src", "");
  var quote = el("p", "ms-im-quote ms-dm-quote", "");
  var err = el("p", "ms-ch6-err", "");
  function markCustom(slot) {
    slot.locked = false;
    slot.edited = true;
    slot.src = "Custom";
    slot.quote = "";
    slot.method = null;
    if (state.tab === "chain") slot.form = "chain";
    if (state.tab === "tan") slot.form = "cubic";
    if (state.tab === "second") slot.form = "poly";
  }
  var paneC = el("div", "ms-dm-chain");
  var kF = field("k", "k", function (inp) { chain.k = inp.value; markCustom(chain); render(); });
  var aCF = field("a", "a", function (inp) { chain.a = inp.value; markCustom(chain); render(); });
  var bCF = field("b", "b", function (inp) { chain.b = inp.value; markCustom(chain); render(); });
  var nF = field("n", "n", function (inp) { chain.n = inp.value; markCustom(chain); render(); });
  var cCF = field("x = c", "x = c", function (inp) { chain.c = inp.value; markCustom(chain); render(); });
  [kF, aCF, bCF, nF, cCF].forEach(function (n) { paneC.appendChild(n); });
  var paneT = el("div", "ms-dm-tan");
  var aTF = field("a (x³)", "a (x³)", function (inp) { tan.a = inp.value; markCustom(tan); render(); });
  var bTF = field("b (x²)", "b (x²)", function (inp) { tan.b = inp.value; markCustom(tan); render(); });
  var cTF = field("c (x)", "c (x)", function (inp) { tan.c = inp.value; markCustom(tan); render(); });
  var dTF = field("d", "d", function (inp) { tan.d = inp.value; markCustom(tan); render(); });
  var x1F = field("x₁", "x₁", function (inp) { tan.x1 = inp.value; markCustom(tan); render(); });
  [aTF, bTF, cTF, dTF, x1F].forEach(function (n) { paneT.appendChild(n); });
  var paneS = el("div", "ms-dm-second");
  var a4F = field("a (x⁴)", "a (x⁴)", function (inp) { second.a4 = inp.value; markCustom(second); render(); });
  var a3F = field("b (x³)", "b (x³)", function (inp) { second.a3 = inp.value; markCustom(second); render(); });
  var a2F = field("c (x²)", "c (x²)", function (inp) { second.a2 = inp.value; markCustom(second); render(); });
  var a1F = field("d (x)", "d (x)", function (inp) { second.a1 = inp.value; markCustom(second); render(); });
  var eF = field("e", "e", function (inp) { second.e = inp.value; markCustom(second); render(); });
  var cSF = field("x = c", "x = c (second)", function (inp) { second.c = inp.value; markCustom(second); render(); });
  [a4F, a3F, a2F, a1F, eF, cSF].forEach(function (n) { paneS.appendChild(n); });
  var stage = el("div", "ms-dm-stage");
  var cv = el("div", "ms-ch6-cv");
  var canvas = root.document.createElement("canvas");
  cv.appendChild(canvas);
  stage.appendChild(cv);
  var note = el("p", "ms-im-note ms-dm-note", "");
  var formula = el("div", "ms-ch6-formula ms-im-method ms-ml");
  formula.setAttribute("aria-live", "polite");
  var sum = el("div", "ms-im-sum ms-ml", "");
  var qs = el("details", "ms-dm-qs ms-im-qs");
  var ctl = el("div", "ms-dm-ctl");
  [pres, editedLab, reset, src, quote, paneC, paneT, paneS, err].forEach(function (n) { ctl.appendChild(n); });
  host.appendChild(head);
  host.appendChild(tabs);
  host.appendChild(ctl);
  host.appendChild(stage);
  host.appendChild(note);
  host.appendChild(formula);
  host.appendChild(sum);
  host.appendChild(qs);
  var view = { spec: { form: "chain" }, m: null };
  var plot = new root.msGraph.Plot(canvas, draw, {
    avoid: function () {
      var spec = view.spec, px = [];
      if (spec && markX(spec) != null) px.push(plot.X(markX(spec)));
      return px;
    }
  });

  function specNow() {
    var s = cur();
    var spec = { tab: state.tab, form: s.form, locked: s.locked, method: s.edited ? null : s.method };
    if (state.tab === "chain") {
      spec.k = s.k; spec.a = s.a; spec.b = s.b; spec.n = s.n; spec.c = s.c === "" ? null : s.c;
    } else if (state.tab === "tan") {
      spec.a = s.a; spec.b = s.b; spec.c = s.c; spec.d = s.d; spec.x1 = s.x1;
    } else {
      spec.a4 = s.a4; spec.a3 = s.a3; spec.a2 = s.a2; spec.a1 = s.a1; spec.e = s.e; spec.c = s.c === "" ? null : s.c;
    }
    return spec;
  }
  function apply(p) {
    state.tab = p.tab || startTab;
    fillFrom(slotOf(state.tab), p);
    render();
  }
  function markX(spec) {
    if (spec.form === "givengrad") return 3;
    if (spec.form === "fm24") return 2;
    if (spec.form === "mj17") return 4;
    if (spec.form === "recip") return 2;
    if (spec.form === "rootp") return 4;
    if (spec.form === "quadin") return 0.6;
    if (spec.form === "powsum") return 1;
    if (spec.form === "cubic") {
      var x1 = toQ(spec.x1); return x1 ? qn(x1) : 0;
    }
    if (spec.form === "chain") {
      var c = spec.c == null || spec.c === "" ? null : toQ(spec.c);
      if (c) return qn(c);
      var a = qn(toQ(spec.a)), b = qn(toQ(spec.b));
      if (isFinite(a) && a !== 0 && isFinite(b)) return a > 0 ? Math.max(0, (1 - b) / a) : Math.min(0, (1 - b) / a);
      return 0;
    }
    if (spec.c != null && spec.c !== "") { var cc = toQ(spec.c); return cc ? qn(cc) : 0; }
    return 0;
  }
  function labelAt(p, x, y, text, color) {
    var X = p.X(x), Y = p.Y(y), w = p.w, h = p.h;
    var dx = 14, dy = -14, align = "left";
    if (X > w - 70) { dx = -14; align = "right"; }
    if (Y < 22) dy = 18;
    if (Y > h - 22) dy = -14;
    var ax = p.X(0), ay = p.Y(0);
    if (Math.abs(Y + dy - ay) < 14) dy += Y < ay ? -16 : 16;
    if (Math.abs(X + dx - ax) < 16) dx += X < ax ? -22 : 22;
    p.text(text, X + dx, Y + dy, color, align, 13);
  }
  function draw(c, p) {
    var spec = view.spec, m = view.m;
    if (!spec) return;
    var f = function (x) { return yAt(spec, x); };
    p.curve(f, "#1d4ed8", 2.2, []);
    if (m && m.error) return;
    var x0 = markX(spec), y0 = yAt(spec, x0), g = dyAt(spec, x0);
    if (!isFinite(x0) || !isFinite(y0)) return;
    if (isFinite(g)) p.curve(function (x) { return y0 + g * (x - x0); }, "#b45309", 1.8, []);
    if (spec.tab === "tan" || spec.form === "fm24" || spec.form === "mj17" || spec.form === "cubic" || spec.form === "givengrad") {
      if (isFinite(g) && Math.abs(g) < 1e-12) p.vline(x0, p.y(0), p.y(p.h), "#047857", [6, 4], 1.8);
      else if (isFinite(g) && Math.abs(g) > 1e-12) {
        var mn = -1 / g;
        p.curve(function (x) { return y0 + mn * (x - x0); }, "#047857", 1.8, [6, 4]);
      }
    }
    p.dot(x0, y0, 5, "#b45309");
    if (isFinite(g)) labelAt(p, x0, y0, "m = " + formatSf3(g), "#b45309");
  }
  function setView(spec, m) {
    view.spec = spec;
    view.m = m;
    var x0 = markX(spec);
    if (!isFinite(x0)) x0 = 0;
    var pad = 2.2, xL = x0 - pad, xR = x0 + pad, ys = [], x, y;
    if (spec.form === "fm24") { xL = 1.7; xR = 3.2; }
    if (spec.form === "recip" || spec.form === "powsum" || spec.form === "rootp") { xL = Math.max(0.15, x0 - 1.4); xR = x0 + 1.8; }
    if (spec.form === "quadin") { xL = -1.2; xR = 1.4; }
    for (x = xL; x <= xR; x += (xR - xL) / 40) {
      y = yAt(spec, x);
      if (isFinite(y) && Math.abs(y) < 40) ys.push(y);
    }
    var lo = ys.length ? Math.min.apply(null, ys) : -1, hi = ys.length ? Math.max.apply(null, ys) : 1;
    if (lo > 0) lo = 0;
    if (hi < 0) hi = 0;
    var yp = (hi - lo) * 0.28 || 0.8;
    plot.setRange(xL, xR, lo - yp, hi + yp);
  }
  function render() {
    tabChain.setAttribute("aria-pressed", state.tab === "chain" ? "true" : "false");
    tabTan.setAttribute("aria-pressed", state.tab === "tan" ? "true" : "false");
    tabSec.setAttribute("aria-pressed", state.tab === "second" ? "true" : "false");
    paneC.hidden = state.tab !== "chain";
    paneT.hidden = state.tab !== "tan";
    paneS.hidden = state.tab !== "second";
    var ro = !!cur().locked;
    [kF, aCF, bCF, nF, cCF, aTF, bTF, cTF, dTF, x1F, a4F, a3F, a2F, a1F, eF, cSF].forEach(function (w) { w._inp.disabled = ro; });
    preBtns.forEach(function (b, i) {
      b.setAttribute("aria-pressed", !cur().edited && cur().example === list[i] ? "true" : "false");
    });
    reset.hidden = !cur().edited;
    editedLab.hidden = !cur().edited;
    src.textContent = cur().src ? "Source: " + cur().src : "";
    quote.textContent = cur().quote || "";
    quote.hidden = !cur().quote;
    if (cur().quote) jax(quote);
    setIfFree(kF._inp, chain.k);
    setIfFree(aCF._inp, chain.a);
    setIfFree(bCF._inp, chain.b);
    setIfFree(nF._inp, chain.n);
    setIfFree(cCF._inp, chain.c);
    setIfFree(aTF._inp, tan.a);
    setIfFree(bTF._inp, tan.b);
    setIfFree(cTF._inp, tan.c);
    setIfFree(dTF._inp, tan.d);
    setIfFree(x1F._inp, tan.x1);
    setIfFree(a4F._inp, second.a4);
    setIfFree(a3F._inp, second.a3);
    setIfFree(a2F._inp, second.a2);
    setIfFree(a1F._inp, second.a1);
    setIfFree(eF._inp, second.e);
    setIfFree(cSF._inp, second.c);
    var spec = specNow();
    var m = solve(spec);
    err.textContent = m.error || "";
    err.hidden = !m.error;
    note.textContent = captionOf(spec, m);
    if (note.textContent.indexOf("\\(") >= 0) jax(note);
    var meth = (m && m.method) || [];
    formula.textContent = "";
    formula.setAttribute("data-method", meth.join("|"));
    formula.setAttribute("data-laid", "0");
    formula._meth = meth;
    var sumRows = [];
    if (m && !m.error) {
      if (m.exact) sumRows.push(m.exact);
      if (m.val != null && m.sf && String(m.exact || "").indexOf(m.sf) < 0) sumRows.push("\\approx " + m.sf);
      if (m.tyint) sumRows.push("\\text{Tangent }y\\text{-intercept }" + interceptTex(m.tyint));
      if (m.txint) sumRows.push("\\text{Tangent }x\\text{-intercept }" + interceptTex(m.txint));
      if (m.nyint) sumRows.push("\\text{Normal }y\\text{-intercept }" + interceptTex(m.nyint));
      if (m.nxint) sumRows.push("\\text{Normal }x\\text{-intercept }" + interceptTex(m.nxint));
      if (m.nint) sumRows.push("\\text{Normal }x=" + interceptTex(m.nint));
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
    host.setAttribute("data-grad", m && m.grad ? m.grad : "");
    host.setAttribute("data-err", m.error || "");
    host.setAttribute("data-caption", note.textContent || "");
    host.setAttribute("data-quote", quote.textContent || "");
    host.setAttribute("data-k", slot.k != null ? String(slot.k) : "");
    host.setAttribute("data-a", slot.a != null ? String(slot.a) : "");
    host.setAttribute("data-b", slot.b != null ? String(slot.b) : "");
    host.setAttribute("data-c", slot.c != null ? String(slot.c) : "");
    host.setAttribute("data-d", slot.d != null ? String(slot.d) : "");
    host.setAttribute("data-n", slot.n != null ? String(slot.n) : "");
    host.setAttribute("data-x1", slot.x1 != null ? String(slot.x1) : "");
    host.setAttribute("data-a4", slot.a4 != null ? String(slot.a4) : "");
    host.setAttribute("data-a3", slot.a3 != null ? String(slot.a3) : "");
    host.setAttribute("data-a2", slot.a2 != null ? String(slot.a2) : "");
    host.setAttribute("data-a1", slot.a1 != null ? String(slot.a1) : "");
    host.setAttribute("data-e", slot.e != null ? String(slot.e) : "");
    host.setAttribute("data-tangent", m && m.tangent ? m.tangent : "");
    host.setAttribute("data-normal", m && m.normal ? m.normal : "");
    host.setAttribute("data-tyint", m && m.tyint ? m.tyint : "");
    host.setAttribute("data-nxint", m && m.nxint ? m.nxint : "");
  }
  var laying = false, lastW = 0;
  function kick() {
    ["chain", "tan", "second"].forEach(function (tab) {
      if (tab === startTab) return;
      fillFrom(slotOf(tab), seedPreset(tab));
    });
    apply(list[0]);
  }
  kick();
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
    }, function () { laying = false; });
  }
  if (root.msWidget && root.msWidget.armPresent) {
    root.msWidget.armPresent(host, { onChange: function () {
      host.classList.toggle("ms-present", host.getAttribute("data-present") === "1");
      if (root.requestAnimationFrame) root.requestAnimationFrame(function () { root.requestAnimationFrame(refit); });
      else refit();
    } });
  }
  ML.watch(host, refit);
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
  if (W.kinds.__diffmethods) { if (W.scan) W.scan(root.document); return; }
  W.kinds.__diffmethods = true;
  W.kinds["differentiation-methods"] = function (node) {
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
