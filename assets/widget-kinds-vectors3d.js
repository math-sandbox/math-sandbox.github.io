(function (root) {
"use strict";
var E = root.msExact;
if (!E && typeof require === "function") E = require("./widget-exact.js");
var ML = root.msMathLayout;
if (!ML && typeof require === "function") ML = require("./ms-mathlayout.js");
var Q = E.Q;

function formatSf3(x) {
  if (!isFinite(x)) return "";
  if (x === 0) return "0";
  var neg = x < 0, s = Math.abs(x).toPrecision(3);
  if (/e/i.test(s)) return (neg ? "-" : "") + s.replace(/e\+/i, "e");
  return (neg ? "-" : "") + s;
}
function formatDeg(d) {
  if (!isFinite(d)) return "";
  if (Math.abs(d) < 5e-10) return "0";
  if (Math.abs(d - 90) < 5e-10) return "90";
  if (Math.abs(d - 180) < 5e-10) return "180";
  return (Math.round(d * 10) / 10).toFixed(1);
}
function gcdN(a, b) {
  a = Math.abs(a | 0); b = Math.abs(b | 0);
  while (b) { var t = a % b; a = b; b = t; }
  return a || 1;
}
function fracTex(n, d) {
  if (!d) return "0";
  if (d < 0) { n = -n; d = -d; }
  var g = gcdN(n, d);
  n /= g; d /= g;
  if (d === 1) return String(n);
  var neg = n < 0;
  n = Math.abs(n);
  return (neg ? "-" : "") + "\\dfrac{" + n + "}{" + d + "}";
}
function parseComp(s) {
  var t = String(s == null ? "" : s).trim();
  if (!t) return null;
  if (/^[+-]?\d+$/.test(t)) return parseInt(t, 10);
  return null;
}
function nOf(v) {
  if (typeof v === "number" && Number.isFinite(v)) return v;
  var t = String(v == null ? "" : v).trim();
  if (!t) return NaN;
  if (/^[+-]?\d+$/.test(t)) return parseInt(t, 10);
  if (/^[+-]?\d+\/\d+$/.test(t)) {
    var p = t.split("/");
    return parseInt(p[0], 10) / parseInt(p[1], 10);
  }
  var q = Q.parse(t);
  return q ? Number(q[0]) / Number(q[1]) : NaN;
}
function coeffTex(n) {
  if (!Number.isFinite(n)) return "0";
  if (Math.abs(n - Math.round(n)) < 1e-9) return String(Math.round(n));
  var d, num;
  for (d = 2; d <= 16; d++) {
    num = Math.round(n * d);
    if (Math.abs(n * d - num) < 1e-9) return fracTex(num, d);
  }
  return formatSf3(n);
}
function term(n, name) {
  if (!n) return "";
  if (n === 1) return "\\mathbf{" + name + "}";
  if (n === -1) return "-\\mathbf{" + name + "}";
  return coeffTex(n) + "\\mathbf{" + name + "}";
}
function ijk(x, y, z) {
  var parts = [term(x, "i"), term(y, "j"), term(z, "k")].filter(Boolean), s, i;
  if (!parts.length) return "\\mathbf{0}";
  s = parts[0];
  for (i = 1; i < parts.length; i++) s += parts[i].charAt(0) === "-" ? parts[i] : "+" + parts[i];
  return s;
}
function sqTex(n) { return n < 0 ? "\\left(" + n + "\\right)^{2}" : n + "^{2}"; }
function timesNum(n) { return n < 0 ? "\\left(" + n + "\\right)" : String(n); }
function joinSigned(nums) {
  var s = String(nums[0]), i;
  for (i = 1; i < nums.length; i++) s += nums[i] < 0 ? "-" + Math.abs(nums[i]) : "+" + nums[i];
  return s;
}
function mag2(x, y, z) { return x * x + y * y + z * z; }
function magRes(x, y, z) {
  var n2 = mag2(x, y, z), ss = E.sqrtSimp(Q.make(n2)), val = Math.sqrt(n2);
  return { n2: n2, ss: ss, val: val, tex: ss.tex, sf: formatSf3(val), exact: ss.b === 1n && ss.c === 1n };
}
function unitTex(x, y, z, ss) {
  var body = ijk(x, y, z);
  if (ss.b === 1n && ss.c === 1n) {
    var m = Number(ss.a);
    if (m === 1) return body;
    return "\\dfrac{1}{" + m + "}(" + body + ")";
  }
  return "\\dfrac{1}{" + ss.tex + "}(" + body + ")";
}
function magLines(name, x, y, z, skipUnit) {
  var method = [], m = magRes(x, y, z), sums = (x * x) + "+" + (y * y) + "+" + (z * z);
  method.push("\\lvert " + name + "\\rvert =\\sqrt{" + sqTex(x) + "+" + sqTex(y) + "+" + sqTex(z) + "}");
  method.push("=\\sqrt{" + sums + "}");
  if (m.n2 === 0) {
    method.push("=0");
    return method;
  }
  if (m.exact) {
    if (String(m.n2) !== m.tex) method.push("=\\sqrt{" + m.n2 + "}");
    method.push("=" + m.tex);
  } else {
    if (m.tex !== "\\sqrt{" + m.n2 + "}") {
      method.push("=\\sqrt{" + m.n2 + "}");
      method.push("=" + m.tex);
    } else method.push("=" + m.tex);
    method.push("\\approx " + m.sf);
  }
  if (!skipUnit && m.n2) method.push(unitTex(x, y, z, m.ss));
  return method;
}

function solveMag(ax, ay, az) {
  var m = magRes(ax, ay, az), method = magLines("\\mathbf{v}", ax, ay, az, false), err = "";
  if (m.n2 === 0) {
    method.push("The zero vector has no unit vector.");
    err = "The zero vector has no unit vector.";
  }
  return {
    family: "mag", ax: ax, ay: ay, az: az,
    mag: m.val, magTex: m.tex, magSf: m.exact ? m.tex : m.sf, magExact: m.exact, n2: m.n2,
    unitTex: m.n2 ? unitTex(ax, ay, az, m.ss) : "",
    answer: m.n2 ? (m.exact ? m.tex : m.sf) : "0",
    exact: m.tex, sf: m.sf, method: method, error: err,
    note: az === 0 && m.n2 ? "A 2-dimensional vector (k component 0)." : ""
  };
}
function solvePos(ax, ay, az, bx, by, bz) {
  var dx = bx - ax, dy = by - ay, dz = bz - az;
  var mx = (ax + bx) / 2, my = (ay + by) / 2, mz = (az + bz) / 2;
  var m = magRes(dx, dy, dz), same = dx === 0 && dy === 0 && dz === 0;
  var method = [];
  method.push("\\overrightarrow{AB}=\\mathbf{b}-\\mathbf{a}");
  method.push("=" + ijk(dx, dy, dz));
  if (same) {
    method.push("AB=0");
    method.push("A and B are the same point.");
  } else {
    method.push("AB=\\sqrt{" + sqTex(dx) + "+" + sqTex(dy) + "+" + sqTex(dz) + "}");
    method.push("=\\sqrt{" + (dx * dx) + "+" + (dy * dy) + "+" + (dz * dz) + "}");
    if (m.exact) {
      if (String(m.n2) !== m.tex) method.push("=\\sqrt{" + m.n2 + "}");
      method.push("=" + m.tex);
    } else {
      if (m.tex !== "\\sqrt{" + m.n2 + "}") {
        method.push("=\\sqrt{" + m.n2 + "}");
        method.push("=" + m.tex);
      } else method.push("=" + m.tex);
      method.push("\\approx " + m.sf);
    }
  }
  method.push("\\overrightarrow{OM}=\\dfrac{1}{2}(\\mathbf{a}+\\mathbf{b})");
  method.push("=" + ijk(mx, my, mz));
  return {
    family: "pos", ax: ax, ay: ay, az: az, bx: bx, by: by, bz: bz,
    dx: dx, dy: dy, dz: dz, mx: mx, my: my, mz: mz,
    mag: m.val, magTex: m.tex, magSf: m.exact ? m.tex : m.sf, magExact: m.exact,
    midTex: ijk(mx, my, mz), abTex: ijk(dx, dy, dz),
    answer: same ? "0" : (m.exact ? m.tex : m.sf),
    exact: m.tex, sf: m.sf, method: method,
    error: same ? "A and B are the same point." : "",
    note: az === 0 && bz === 0 ? "A 2-dimensional vector (k component 0)." : ""
  };
}
function solveDot(ax, ay, az, bx, by, bz) {
  var dot = ax * bx + ay * by + az * bz;
  var ma = magRes(ax, ay, az), mb = magRes(bx, by, bz);
  var method = [], err = "", note = "", ang = NaN, cosv = NaN, cosTex = "";
  var zero = ma.n2 === 0 || mb.n2 === 0;
  var par = !zero && Math.abs(ma.n2 * mb.n2 - dot * dot) < 1e-9;
  method.push("\\mathbf{a}\\cdot\\mathbf{b}=" + timesNum(ax) + "\\times" + timesNum(bx) + "+" + timesNum(ay) + "\\times" + timesNum(by) + "+" + timesNum(az) + "\\times" + timesNum(bz));
  method.push("=" + joinSigned([ax * bx, ay * by, az * bz]));
  method.push("=" + dot);
  method = method.concat(magLines("\\mathbf{a}", ax, ay, az, true));
  method = method.concat(magLines("\\mathbf{b}", bx, by, bz, true));
  if (zero) {
    err = "A zero vector has no direction, so the angle is not defined.";
    method.push(err);
  } else {
    var den = ma.val * mb.val;
    cosv = dot / den;
    if (cosv > 1) cosv = 1;
    if (cosv < -1) cosv = -1;
    if (ma.exact && mb.exact) {
      var ia = Number(ma.ss.a), ib = Number(mb.ss.a);
      cosTex = fracTex(dot, ia * ib);
      method.push("\\cos\\theta=\\dfrac{" + dot + "}{" + ia + "\\times" + ib + "}");
      method.push("=" + cosTex);
    } else {
      cosTex = "\\dfrac{" + dot + "}{" + ma.tex + "\\times" + mb.tex + "}";
      method.push("\\cos\\theta=" + cosTex);
    }
    if (par && dot > 0) ang = 0;
    else if (par && dot < 0) ang = 180;
    else if (Math.abs(dot) < 1e-12) ang = 90;
    else ang = Math.acos(cosv) * 180 / Math.PI;
    method.push("\\theta=" + formatDeg(ang) + "^{\\circ}");
    if (dot === 0) { note = "perpendicular"; method.push("perpendicular"); }
    else if (dot < 0) { note = "obtuse"; method.push("obtuse"); }
    if (par && dot > 0) method.push("The vectors are parallel.");
    if (par && dot < 0) method.push("The vectors are opposite.");
  }
  if (!zero && az === 0 && bz === 0) note = (note ? note + "; " : "") + "A 2-dimensional vector (k component 0).";
  return {
    family: "dot", ax: ax, ay: ay, az: az, bx: bx, by: by, bz: bz,
    dot: dot, magA: ma.val, magB: mb.val, magAtex: ma.tex, magBtex: mb.tex,
    cos: cosv, cosTex: cosTex, angle: ang, angleSf: formatDeg(ang),
    answer: zero ? "" : formatDeg(ang), exact: String(dot), sf: formatSf3(cosv),
    method: method, error: err, note: note
  };
}

function solve(spec) {
  spec = spec || {};
  var mode = spec.mode || spec.family || (spec.tab === "pos" ? "pos" : spec.tab === "dot" ? "dot" : "mag");
  var ax = spec.ax != null ? spec.ax : spec.a1 != null ? spec.a1 : spec.a;
  var ay = spec.ay != null ? spec.ay : spec.a2 != null ? spec.a2 : spec.b;
  var az = spec.az != null ? spec.az : spec.a3 != null ? spec.a3 : spec.c;
  var bx = spec.bx != null ? spec.bx : spec.b1;
  var by = spec.by != null ? spec.by : spec.b2;
  var bz = spec.bz != null ? spec.bz : spec.b3;
  var out, rx, ry, rz, m, ia, iy, iz, ibx, iby, ibz;
  if (mode === "mag") {
    ia = parseComp(ax); iy = parseComp(ay); iz = parseComp(az);
    if (ia == null || iy == null || iz == null) return { error: "Enter integer components.", method: ["Enter integer components."] };
    out = solveMag(ia, iy, iz);
  } else if (mode === "pos") {
    ia = parseComp(ax); iy = parseComp(ay); iz = parseComp(az);
    ibx = parseComp(bx); iby = parseComp(by); ibz = parseComp(bz);
    if (ia == null || iy == null || iz == null || ibx == null || iby == null || ibz == null) return { error: "Enter integer components.", method: ["Enter integer components."] };
    out = solvePos(ia, iy, iz, ibx, iby, ibz);
  } else if (mode === "dot") {
    ia = parseComp(ax); iy = parseComp(ay); iz = parseComp(az);
    ibx = parseComp(bx); iby = parseComp(by); ibz = parseComp(bz);
    if (ia == null || iy == null || iz == null || ibx == null || iby == null || ibz == null) return { error: "Enter integer components.", method: ["Enter integer components."] };
    out = solveDot(ia, iy, iz, ibx, iby, ibz);
  } else if (mode === "combo") {
    ax = nOf(ax); ay = nOf(ay); az = nOf(az); bx = nOf(bx); by = nOf(by); bz = nOf(bz);
    rx = 2 * ax - bx; ry = 2 * ay - by; rz = 2 * az - bz;
    m = magRes(rx, ry, rz);
    out = {
      family: "combo", ax: ax, ay: ay, az: az, bx: bx, by: by, bz: bz,
      rx: rx, ry: ry, rz: rz, resTex: ijk(rx, ry, rz),
      mag: m.val, magTex: m.tex, magSf: m.sf, magExact: m.exact,
      answer: ijk(rx, ry, rz), exact: m.tex, sf: m.sf, method: [], error: ""
    };
  } else if (mode === "parallel") {
    ax = nOf(ax); ay = nOf(ay); az = nOf(az);
    var k = nOf(spec.k);
    out = {
      family: "parallel", ax: ax, ay: ay, az: az, k: k, p: k * ay,
      bx: k * ax, by: k * ay, bz: k * az,
      answer: String(k * ay), exact: String(k * ay), sf: "", method: [], error: ""
    };
  } else if (mode === "magUnknown") {
    ay = nOf(ay); az = nOf(az);
    var t = nOf(spec.t != null ? spec.t : ax);
    m = magRes(t, ay, az);
    out = {
      family: "magUnknown", ax: t, ay: ay, az: az, t: t,
      mag: m.val, magTex: m.tex, answer: String(t), exact: String(t), sf: "", method: [], error: ""
    };
  } else if (mode === "ratio") {
    ax = nOf(ax); ay = nOf(ay); az = nOf(az); bx = nOf(bx); by = nOf(by); bz = nOf(bz);
    rx = ax + (bx - ax) / 3; ry = ay + (by - ay) / 3; rz = az + (bz - az) / 3;
    out = {
      family: "ratio", ax: ax, ay: ay, az: az, bx: bx, by: by, bz: bz,
      rx: rx, ry: ry, rz: rz, resTex: ijk(rx, ry, rz),
      answer: ijk(rx, ry, rz), exact: ijk(rx, ry, rz), sf: "", method: [], error: ""
    };
  } else if (mode === "extend") {
    ax = nOf(ax); ay = nOf(ay); az = nOf(az); bx = nOf(bx); by = nOf(by); bz = nOf(bz);
    rx = 2 * bx - ax; ry = 2 * by - ay; rz = 2 * bz - az;
    m = magRes(rx, ry, rz);
    out = {
      family: "extend", ax: ax, ay: ay, az: az, bx: bx, by: by, bz: bz,
      rx: rx, ry: ry, rz: rz, resTex: ijk(rx, ry, rz),
      mag: m.val, magTex: m.tex, magSf: m.exact ? m.tex : m.sf, magExact: m.exact,
      unitTex: m.n2 ? unitTex(rx, ry, rz, m.ss) : "",
      answer: m.exact ? m.tex : m.sf, exact: m.tex, sf: m.sf, method: [], error: ""
    };
  } else if (mode === "perp") {
    ax = nOf(ax); az = nOf(az); bx = nOf(bx); by = nOf(by); bz = nOf(bz);
    var rawK = spec.k != null ? spec.k : spec.p;
    var qk = rawK != null && rawK !== "" ? Q.parse(String(rawK)) : null;
    var val = qk ? Number(qk[0]) / Number(qk[1]) : nOf(rawK);
    out = {
      family: "perp", ax: ax, ay: Number.isFinite(val) ? val : ay, az: az, bx: bx, by: by, bz: bz,
      k: val, p: val, answer: qk ? Q.tex(qk) : String(rawK == null ? "" : rawK),
      exact: qk ? Q.tex(qk) : String(rawK == null ? "" : rawK), sf: "", method: [], error: ""
    };
  } else if (mode === "triangle") {
    ax = nOf(ax); ay = nOf(ay); az = nOf(az); bx = nOf(bx); by = nOf(by); bz = nOf(bz);
    var bax = ax - bx, bay = ay - by, baz = az - bz;
    var d = ax * bax + ay * bay + az * baz;
    var mOA = magRes(ax, ay, az), mBA = magRes(bax, bay, baz);
    var c = d / (mOA.val * mBA.val);
    if (c > 1) c = 1;
    if (c < -1) c = -1;
    var th = Math.acos(c) * 180 / Math.PI;
    var area = 0.5 * mOA.val * mBA.val * Math.sin(th * Math.PI / 180);
    out = {
      family: "triangle", ax: ax, ay: ay, az: az, bx: bx, by: by, bz: bz,
      bax: bax, bay: bay, baz: baz, dot: d,
      magA: mOA.val, magBA: mBA.val, magAtex: mOA.tex, magBAtex: mBA.tex,
      angle: th, angleSf: formatDeg(th), area: area, areaSf: formatSf3(area),
      answer: formatDeg(th), exact: formatDeg(th), sf: formatSf3(area), method: [], error: ""
    };
  } else if (mode === "pq") {
    var pPar = -6, qPar = 6, pPerp = -1.5;
    var abx = 3 - 1, aby = 1 - (-2), abz = 8 - 2;
    m = magRes(abx, aby, abz);
    out = {
      family: "pq", ax: ax, ay: ay, az: az, bx: bx, by: by, bz: bz,
      pPar: pPar, qPar: qPar, pPerp: pPerp,
      abTex: ijk(abx, aby, abz), unitTex: unitTex(abx, aby, abz, m.ss),
      answer: "p=-6, q=6", exact: unitTex(abx, aby, abz, m.ss), sf: "-1.5", method: [], error: ""
    };
  } else {
    out = { error: "Enter integer components.", method: ["Enter integer components."] };
  }
  if (spec.method && spec.edited !== true) out.method = spec.method.slice();
  out.mode = mode;
  out.tab = spec.tab || (mode === "pos" || mode === "ratio" || mode === "extend" ? "pos" : mode === "dot" || mode === "perp" || mode === "triangle" || mode === "pq" ? "dot" : "comp");
  out.locked = !!spec.locked;
  out.goal = spec.goal || "";
  if (out.goal === "unit" && out.unitTex) out.answer = out.unitTex;
  if (out.goal === "ocUnit" && out.unitTex) out.answer = out.unitTex;
  if (out.goal === "om" && out.mx != null) {
    var om = magRes(out.mx, out.my, out.mz);
    out.omN2 = om.n2;
    out.omTex = "\\sqrt{" + om.n2 + "}";
    out.omSf = om.exact ? om.tex : om.sf;
    out.answer = om.exact ? om.tex : om.sf;
    out.exact = out.omTex;
    out.sf = om.sf;
  }
  if (out.goal === "dot" && out.dot != null) out.answer = String(out.dot);
  if (out.goal === "cos") out.answer = out.sf;
  if (out.goal === "ocMag") out.answer = out.magExact ? out.magTex : out.magSf;
  return out;
}

var TXT = {
  we11: "\\(\\mathbf{a}=2\\mathbf{i}-\\mathbf{j}+3\\mathbf{k}\\) and \\(\\mathbf{b}=\\mathbf{i}+4\\mathbf{j}-\\mathbf{k}\\). Find \\(2\\mathbf{a}-\\mathbf{b}\\) and its magnitude.",
  we12: "Find the unit vector in the direction of \\(\\mathbf{v}=4\\mathbf{i}+4\\mathbf{j}-7\\mathbf{k}\\).",
  qc11: "Find the magnitude of \\(\\begin{pmatrix}2\\\\-3\\\\6\\end{pmatrix}\\).",
  qc12: "The vectors \\(\\begin{pmatrix}1\\\\3\\\\2\\end{pmatrix}\\) and \\(\\begin{pmatrix}3\\\\p\\\\6\\end{pmatrix}\\) are parallel. Find \\(p\\).",
  qc13: "The vector \\(\\begin{pmatrix}t\\\\2\\\\4\\end{pmatrix}\\), with \\(t\\gt 0\\), has magnitude \\(\\sqrt{36}\\). Find \\(t\\).",
  we21: "\\(\\mathbf{a}=3\\mathbf{i}+\\mathbf{j}-2\\mathbf{k}\\) and \\(\\mathbf{b}=5\\mathbf{i}-3\\mathbf{j}+2\\mathbf{k}\\). Find \\(AB\\) and the position vector of the midpoint of \\(AB\\).",
  we22: "\\(A\\) and \\(B\\) have position vectors \\(\\mathbf{i}+2\\mathbf{j}\\) and \\(7\\mathbf{i}-4\\mathbf{j}+3\\mathbf{k}\\). \\(P\\) lies on \\(AB\\) with \\(AP:PB=1:2\\). Find \\(\\overrightarrow{OP}\\).",
  mj16: "Relative to an origin \\(O\\), the position vectors of points \\(A\\) and \\(B\\) are given by \\[\\overrightarrow{OA}=2\\mathbf{i}-5\\mathbf{j}-2\\mathbf{k}\\quad\\text{and}\\quad \\overrightarrow{OB}=4\\mathbf{i}-4\\mathbf{j}+2\\mathbf{k}.\\] The point \\(C\\) is such that \\(\\overrightarrow{AB}=\\overrightarrow{BC}\\). Find the unit vector in the direction of \\(\\overrightarrow{OC}\\). [4]",
  qc21: "\\(A\\) and \\(B\\) have position vectors \\(\\begin{pmatrix}1\\\\2\\\\-1\\end{pmatrix}\\) and \\(\\begin{pmatrix}3\\\\-1\\\\5\\end{pmatrix}\\). Find \\(AB\\).",
  qc22: "\\(A\\) and \\(B\\) have position vectors \\(\\begin{pmatrix}1\\\\4\\\\-2\\end{pmatrix}\\) and \\(\\begin{pmatrix}3\\\\0\\\\6\\end{pmatrix}\\). \\(M\\) is the midpoint of \\(AB\\). Find \\(OM\\).",
  qc23: "\\(\\overrightarrow{OA}=2\\mathbf{i}-5\\mathbf{j}-2\\mathbf{k}\\), \\(\\overrightarrow{OB}=4\\mathbf{i}-4\\mathbf{j}+2\\mathbf{k}\\) and \\(\\overrightarrow{AB}=\\overrightarrow{BC}\\). Find \\(\\lvert \\overrightarrow{OC}\\rvert \\).",
  we31: "Find the angle between \\(\\mathbf{a}=\\mathbf{i}+2\\mathbf{j}+2\\mathbf{k}\\) and \\(\\mathbf{b}=3\\mathbf{i}-4\\mathbf{k}\\).",
  we32: "Find \\(k\\) so that \\(2\\mathbf{i}+k\\mathbf{j}-\\mathbf{k}\\) is perpendicular to \\(\\mathbf{i}-3\\mathbf{j}+4\\mathbf{k}\\).",
  fm17: "Relative to an origin \\(O\\), the position vectors of the points \\(A\\) and \\(B\\) are given by \\[\\overrightarrow{OA}=2\\mathbf{i}+3\\mathbf{j}+5\\mathbf{k}\\quad\\text{and}\\quad \\overrightarrow{OB}=7\\mathbf{i}+4\\mathbf{j}+3\\mathbf{k}.\\] (i) Use a scalar product to find angle \\(OAB\\). [5] (ii) Find the area of triangle \\(OAB\\). [2]",
  mj13: "Relative to an origin \\(O\\), the position vectors of points \\(A\\) and \\(B\\) are given by \\[\\overrightarrow{OA}=\\mathbf{i}-2\\mathbf{j}+2\\mathbf{k}\\quad\\text{and}\\quad \\overrightarrow{OB}=3\\mathbf{i}+p\\mathbf{j}+q\\mathbf{k},\\] where \\(p\\) and \\(q\\) are constants. (i) State the values of \\(p\\) and \\(q\\) for which \\(\\overrightarrow{OA}\\) is parallel to \\(\\overrightarrow{OB}\\). [2] (ii) In the case where \\(q=2p\\), find the value of \\(p\\) for which angle \\(BOA\\) is \\(90^\\circ\\). [2] (iii) In the case where \\(p=1\\) and \\(q=8\\), find the unit vector in the direction of \\(\\overrightarrow{AB}\\). [3]",
  qc31: "Find the scalar product of \\(\\begin{pmatrix}3\\\\-1\\\\2\\end{pmatrix}\\) and \\(\\begin{pmatrix}1\\\\4\\\\5\\end{pmatrix}\\).",
  qc32: "Find the cosine of the angle between \\(\\begin{pmatrix}2\\\\1\\\\-2\\end{pmatrix}\\) and \\(\\begin{pmatrix}4\\\\4\\\\2\\end{pmatrix}\\).",
  qc33: "The vectors \\(\\begin{pmatrix}2\\\\p\\\\1\\end{pmatrix}\\) and \\(\\begin{pmatrix}1\\\\2\\\\-8\\end{pmatrix}\\) are perpendicular. Find \\(p\\)."
};

var METH = {
  we11: [
    "2\\mathbf{a}-\\mathbf{b}=4\\mathbf{i}-2\\mathbf{j}+6\\mathbf{k}-\\mathbf{i}-4\\mathbf{j}+\\mathbf{k}",
    "=3\\mathbf{i}-6\\mathbf{j}+7\\mathbf{k}",
    "\\lvert 2\\mathbf{a}-\\mathbf{b}\\rvert =\\sqrt{9+36+49}",
    "=\\sqrt{94}",
    "=9.70\\text{ (3 s.f.)}",
    "\\text{Answer: }3\\mathbf{i}-6\\mathbf{j}+7\\mathbf{k}, \\sqrt{94}=9.70"
  ],
  we12: [
    "\\lvert \\mathbf{v}\\rvert =\\sqrt{16+16+49}",
    "=9",
    "\\text{Unit vector }=\\dfrac{1}{9}(4\\mathbf{i}+4\\mathbf{j}-7\\mathbf{k})",
    "\\text{Answer: }\\dfrac{1}{9}(4\\mathbf{i}+4\\mathbf{j}-7\\mathbf{k})"
  ],
  qc11: ["\\sqrt{4+9+36}=\\sqrt{49}", "\\text{Answer: }7"],
  qc12: ["The second vector is 3 times the first.", "p=3\\times3", "\\text{Answer: }p=9"],
  qc13: ["t^{2}+4+16=36\\text{, so }t^{2}=16.", "\\text{Answer: }t=4"],
  we21: [
    "\\overrightarrow{AB}=2\\mathbf{i}-4\\mathbf{j}+4\\mathbf{k}",
    "AB=\\sqrt{4+16+16}",
    "=6",
    "\\text{Midpoint }=\\dfrac{1}{2}(8\\mathbf{i}-2\\mathbf{j})",
    "=4\\mathbf{i}-\\mathbf{j}",
    "\\text{Answer: }AB=6\\text{, midpoint }4\\mathbf{i}-\\mathbf{j}"
  ],
  we22: [
    "\\overrightarrow{AB}=6\\mathbf{i}-6\\mathbf{j}+3\\mathbf{k}",
    "\\overrightarrow{OP}=\\overrightarrow{OA}+\\dfrac{1}{3}\\overrightarrow{AB}",
    "=3\\mathbf{i}+\\mathbf{k}",
    "\\text{Answer: }3\\mathbf{i}+\\mathbf{k}"
  ],
  mj16: [
    "\\overrightarrow{AB}=2\\mathbf{i}+\\mathbf{j}+4\\mathbf{k}",
    "\\text{(or }\\overrightarrow{AC}=4\\mathbf{i}+2\\mathbf{j}+8\\mathbf{k}\\text{)}",
    "\\overrightarrow{OC}=\\overrightarrow{OA}+\\overrightarrow{AC}",
    "=6\\mathbf{i}-3\\mathbf{j}+6\\mathbf{k}",
    "\\lvert \\overrightarrow{OC}\\rvert =\\sqrt{36+9+36}=9\\text{; divide }\\overrightarrow{OC}\\text{ by 9}",
    "\\text{Unit vector }=\\dfrac{1}{9}(6\\mathbf{i}-3\\mathbf{j}+6\\mathbf{k})"
  ],
  qc21: [
    "\\overrightarrow{AB}=\\begin{pmatrix}2\\\\-3\\\\6\\end{pmatrix}",
    "AB=\\sqrt{4+9+36}",
    "\\text{Answer: }7"
  ],
  qc22: [
    "\\overrightarrow{OM}=\\begin{pmatrix}2\\\\2\\\\2\\end{pmatrix}",
    "OM=\\sqrt{12}",
    "\\text{Answer: }3.46\\text{ (3 s.f.)}"
  ],
  qc23: [
    "\\overrightarrow{OC}=2\\overrightarrow{OB}-\\overrightarrow{OA}",
    "=6\\mathbf{i}-3\\mathbf{j}+6\\mathbf{k}",
    "\\sqrt{36+9+36}",
    "\\text{Answer: }9"
  ],
  we31: [
    "\\mathbf{a}\\cdot\\mathbf{b}=3+0-8",
    "=-5",
    "\\lvert \\mathbf{a}\\rvert =3\\text{, }\\lvert \\mathbf{b}\\rvert =5\\text{, so }\\cos\\theta=\\dfrac{-5}{15}",
    "\\theta=109.5^{\\circ}",
    "\\text{Answer: }109.5^{\\circ}"
  ],
  we32: ["2-3k-4=0", "k=-\\dfrac{2}{3}", "\\text{Answer: }k=-\\dfrac{2}{3}"],
  fm17: [
    "(i) \\overrightarrow{BA}=\\overrightarrow{OA}-\\overrightarrow{OB}",
    "=-5\\mathbf{i}-\\mathbf{j}+2\\mathbf{k}",
    "(i) \\overrightarrow{OA}\\cdot\\overrightarrow{BA}=-10-3+10",
    "=-3",
    "(i) \\lvert \\overrightarrow{OA}\\rvert \\times\\lvert \\overrightarrow{BA}\\rvert",
    "=\\sqrt{2^{2}+3^{2}+5^{2}}\\times\\sqrt{5^{2}+1^{2}+2^{2}}",
    "=\\sqrt{38}\\times\\sqrt{30}",
    "(i) \\cos OAB=\\dfrac{-3}{\\sqrt{38}\\sqrt{30}}",
    "(i) \\text{Angle }OAB=95.1^{\\circ}",
    "\\text{(or 1.66 radians)}",
    "(ii) \\text{Area }=\\dfrac{1}{2}\\sqrt{38}\\sqrt{30}\\sin95.1^{\\circ}",
    "(ii) =16.8"
  ],
  mj13: [
    "(i) p=-6",
    "(i) q=6",
    "(ii) 3-2p+4p=0",
    "(ii) p=-1.5",
    "(iii) \\overrightarrow{AB}=\\mathbf{b}-\\mathbf{a}",
    "=2\\mathbf{i}+3\\mathbf{j}+6\\mathbf{k}",
    "(iii) \\text{Divide by the modulus, }\\sqrt{4+9+36}=7",
    "(iii) \\text{Unit vector }=\\dfrac{1}{7}(2\\mathbf{i}+3\\mathbf{j}+6\\mathbf{k})"
  ],
  qc31: ["3-4+10", "\\text{Answer: }9"],
  qc32: [
    "\\mathbf{a}\\cdot\\mathbf{b}=8+4-4",
    "=8",
    "\\lvert \\mathbf{a}\\rvert \\lvert \\mathbf{b}\\rvert =3\\times6",
    "=18",
    "\\text{Answer: }\\dfrac{8}{18}=0.444\\text{ (3 s.f.)}"
  ],
  qc33: ["2+2p-8=0", "\\text{Answer: }p=3"]
};

var TABS = [
  { id: "comp", label: "Components", family: "mag" },
  { id: "pos", label: "Position vectors", family: "pos" },
  { id: "dot", label: "Scalar product", family: "dot" }
];

var PRESETS = {
  "P23-9.1": [
    { id: "we11", label: "Worked example 1", src: "P23-9.1 Worked example 1", text: TXT.we11, tab: "comp", mode: "combo", family: "mag", locked: true, goal: "combo", ax: 2, ay: -1, az: 3, bx: 1, by: 4, bz: -1, method: METH.we11 },
    { id: "we12", label: "Worked example 2", src: "P23-9.1 Worked example 2", text: TXT.we12, tab: "comp", mode: "mag", family: "mag", goal: "unit", ax: 4, ay: 4, az: -7, method: METH.we12 },
    { id: "qc11", label: "Quick check 1", src: "P23-9.1 Quick check 1", text: TXT.qc11, tab: "comp", mode: "mag", family: "mag", goal: "mag", a: 2, b: -3, c: 6, ax: 2, ay: -3, az: 6, method: METH.qc11 },
    { id: "qc12", label: "Quick check 2", src: "P23-9.1 Quick check 2", text: TXT.qc12, tab: "comp", mode: "parallel", family: "mag", locked: true, goal: "p", a: 1, b: 3, c: 2, k: 3, ax: 1, ay: 3, az: 2, bx: 3, by: 9, bz: 6, method: METH.qc12 },
    { id: "qc13", label: "Quick check 3", src: "P23-9.1 Quick check 3", text: TXT.qc13, tab: "comp", mode: "magUnknown", family: "mag", locked: true, goal: "t", t: 4, a: 2, b: 4, ax: 4, ay: 2, az: 4, method: METH.qc13 }
  ],
  "P23-9.2": [
    { id: "we21", label: "Worked example 1", src: "P23-9.2 Worked example 1", text: TXT.we21, tab: "pos", mode: "pos", family: "pos", goal: "abMid", ax: 3, ay: 1, az: -2, bx: 5, by: -3, bz: 2, method: METH.we21 },
    { id: "we22", label: "Worked example 2", src: "P23-9.2 Worked example 2", text: TXT.we22, tab: "pos", mode: "ratio", family: "pos", locked: true, goal: "op", ax: 1, ay: 2, az: 0, bx: 7, by: -4, bz: 3, method: METH.we22 },
    { id: "mj16", label: "Past paper MJ16", src: "Past paper 9709/12/M/J/16 Q3", text: TXT.mj16, tab: "pos", mode: "extend", family: "pos", locked: true, goal: "ocUnit", ax: 2, ay: -5, az: -2, bx: 4, by: -4, bz: 2, method: METH.mj16 },
    { id: "qc21", label: "Quick check 1", src: "P23-9.2 Quick check 1", text: TXT.qc21, tab: "pos", mode: "pos", family: "pos", goal: "ab", a1: 1, a2: 2, a3: -1, b1: 3, b2: -1, b3: 5, ax: 1, ay: 2, az: -1, bx: 3, by: -1, bz: 5, method: METH.qc21 },
    { id: "qc22", label: "Quick check 2", src: "P23-9.2 Quick check 2", text: TXT.qc22, tab: "pos", mode: "pos", family: "pos", goal: "om", a1: 1, a2: 4, a3: -2, b1: 3, b2: 0, b3: 6, ax: 1, ay: 4, az: -2, bx: 3, by: 0, bz: 6, method: METH.qc22 },
    { id: "qc23", label: "Quick check 3", src: "P23-9.2 Quick check 3", text: TXT.qc23, tab: "pos", mode: "extend", family: "pos", locked: true, goal: "ocMag", a1: 2, a2: -5, a3: -2, b1: 4, b2: -4, b3: 2, ax: 2, ay: -5, az: -2, bx: 4, by: -4, bz: 2, method: METH.qc23 }
  ],
  "P23-9.3": [
    { id: "we31", label: "Worked example 1", src: "P23-9.3 Worked example 1", text: TXT.we31, tab: "dot", mode: "dot", family: "dot", goal: "angle", ax: 1, ay: 2, az: 2, bx: 3, by: 0, bz: -4, method: METH.we31 },
    { id: "we32", label: "Worked example 2", src: "P23-9.3 Worked example 2", text: TXT.we32, tab: "dot", mode: "perp", family: "dot", locked: true, goal: "k", unknown: "ay", k: "-2/3", ax: 2, ay: "-2/3", az: -1, bx: 1, by: -3, bz: 4, method: METH.we32 },
    { id: "fm17", label: "Past paper FM17", src: "Past paper 9709/12/F/M/17 Q6", text: TXT.fm17, tab: "dot", mode: "triangle", family: "dot", locked: true, goal: "triangle", ax: 2, ay: 3, az: 5, bx: 7, by: 4, bz: 3, method: METH.fm17 },
    { id: "mj13", label: "Past paper MJ13", src: "Past paper 9709/12/M/J/13 Q6", text: TXT.mj13, tab: "dot", mode: "pq", family: "dot", locked: true, goal: "pq", ax: 1, ay: -2, az: 2, bx: 3, by: 1, bz: 8, method: METH.mj13 },
    { id: "qc31", label: "Quick check 1", src: "P23-9.3 Quick check 1", text: TXT.qc31, tab: "dot", mode: "dot", family: "dot", goal: "dot", a1: 3, a2: -1, a3: 2, b1: 1, b2: 4, b3: 5, ax: 3, ay: -1, az: 2, bx: 1, by: 4, bz: 5, method: METH.qc31 },
    { id: "qc32", label: "Quick check 2", src: "P23-9.3 Quick check 2", text: TXT.qc32, tab: "dot", mode: "dot", family: "dot", goal: "cos", a1: 2, a2: 1, a3: -2, b1: 4, b2: 4, b3: 2, ax: 2, ay: 1, az: -2, bx: 4, by: 4, bz: 2, method: METH.qc32 },
    { id: "qc33", label: "Quick check 3", src: "P23-9.3 Quick check 3", text: TXT.qc33, tab: "dot", mode: "perp", family: "dot", locked: true, goal: "p", unknown: "ay", p: 3, a1: 2, b1: 1, b2: 2, ax: 2, ay: 3, az: 1, bx: 1, by: 2, bz: -8, method: METH.qc33 }
  ]
};

var SHOW = {
  "P23-9.1-QC1-gen": { tab: "comp", mode: "mag", family: "mag", goal: "mag", a: 2, b: -3, c: 6, ax: 2, ay: -3, az: 6, src: "P23-9.1 Quick check 1", label: "Quick check 1", text: TXT.qc11, method: METH.qc11 },
  "P23-9.1-QC2-gen": { tab: "comp", mode: "parallel", family: "mag", locked: true, goal: "p", a: 1, b: 3, c: 2, k: 3, ax: 1, ay: 3, az: 2, bx: 3, by: 9, bz: 6, src: "P23-9.1 Quick check 2", label: "Quick check 2", text: TXT.qc12, method: METH.qc12 },
  "P23-9.1-QC3-gen": { tab: "comp", mode: "magUnknown", family: "mag", locked: true, goal: "t", t: 4, a: 2, b: 4, ax: 4, ay: 2, az: 4, src: "P23-9.1 Quick check 3", label: "Quick check 3", text: TXT.qc13, method: METH.qc13 },
  "P23-9.2-QC1-gen": { tab: "pos", mode: "pos", family: "pos", goal: "ab", a1: 1, a2: 2, a3: -1, b1: 3, b2: -1, b3: 5, ax: 1, ay: 2, az: -1, bx: 3, by: -1, bz: 5, src: "P23-9.2 Quick check 1", label: "Quick check 1", text: TXT.qc21, method: METH.qc21 },
  "P23-9.2-QC2-gen": { tab: "pos", mode: "pos", family: "pos", goal: "om", a1: 1, a2: 4, a3: -2, b1: 3, b2: 0, b3: 6, ax: 1, ay: 4, az: -2, bx: 3, by: 0, bz: 6, src: "P23-9.2 Quick check 2", label: "Quick check 2", text: TXT.qc22, method: METH.qc22 },
  "P23-9.2-QC3-gen": { tab: "pos", mode: "extend", family: "pos", locked: true, goal: "ocMag", a1: 2, a2: -5, a3: -2, b1: 4, b2: -4, b3: 2, ax: 2, ay: -5, az: -2, bx: 4, by: -4, bz: 2, src: "P23-9.2 Quick check 3", label: "Quick check 3", text: TXT.qc23, method: METH.qc23 },
  "P23-9.2-PP-9709-12-MJ16-Q3": { tab: "pos", mode: "extend", family: "pos", locked: true, goal: "ocUnit", ax: 2, ay: -5, az: -2, bx: 4, by: -4, bz: 2, src: "Past paper 9709/12/M/J/16 Q3", label: "Past paper MJ16", text: TXT.mj16, method: METH.mj16 },
  "P23-9.3-QC1-gen": { tab: "dot", mode: "dot", family: "dot", goal: "dot", a1: 3, a2: -1, a3: 2, b1: 1, b2: 4, b3: 5, ax: 3, ay: -1, az: 2, bx: 1, by: 4, bz: 5, src: "P23-9.3 Quick check 1", label: "Quick check 1", text: TXT.qc31, method: METH.qc31 },
  "P23-9.3-QC2-gen": { tab: "dot", mode: "dot", family: "dot", goal: "cos", a1: 2, a2: 1, a3: -2, b1: 4, b2: 4, b3: 2, ax: 2, ay: 1, az: -2, bx: 4, by: 4, bz: 2, src: "P23-9.3 Quick check 2", label: "Quick check 2", text: TXT.qc32, method: METH.qc32 },
  "P23-9.3-QC3-gen": { tab: "dot", mode: "perp", family: "dot", locked: true, goal: "p", unknown: "ay", p: 3, a1: 2, b1: 1, b2: 2, ax: 2, ay: 3, az: 1, bx: 1, by: 2, bz: -8, src: "P23-9.3 Quick check 3", label: "Quick check 3", text: TXT.qc33, method: METH.qc33 },
  "P23-9.3-PP-9709-12-FM17-Q6": { tab: "dot", mode: "triangle", family: "dot", locked: true, goal: "triangle", ax: 2, ay: 3, az: 5, bx: 7, by: 4, bz: 3, src: "Past paper 9709/12/F/M/17 Q6", label: "Past paper FM17", text: TXT.fm17, method: METH.fm17 },
  "P23-9.3-PP-9709-12-MJ13-Q6": { tab: "dot", mode: "pq", family: "dot", locked: true, goal: "pq", ax: 1, ay: -2, az: 2, bx: 3, by: 1, bz: 8, src: "Past paper 9709/12/M/J/13 Q6", label: "Past paper MJ13", text: TXT.mj13, method: METH.mj13 }
};

var QUESTIONS = {
  "P23-9.1": ["P23-9.1-QC1-gen", "P23-9.1-QC2-gen", "P23-9.1-QC3-gen"],
  "P23-9.2": ["P23-9.2-QC1-gen", "P23-9.2-QC2-gen", "P23-9.2-QC3-gen", "P23-9.2-PP-9709-12-MJ16-Q3"],
  "P23-9.3": ["P23-9.3-QC1-gen", "P23-9.3-QC2-gen", "P23-9.3-QC3-gen", "P23-9.3-PP-9709-12-FM17-Q6", "P23-9.3-PP-9709-12-MJ13-Q6"]
};

function captionOf(spec, m) {
  if (!m || m.error) return m && m.error ? m.error : "";
  if (spec.mode === "combo") return "Linear combination 2a − b";
  if (spec.mode === "parallel") return "Parallel vectors";
  if (spec.mode === "magUnknown") return "Unknown component from a magnitude";
  if (spec.mode === "ratio") return "A point dividing AB in the ratio 1:2";
  if (spec.mode === "extend") return "AB = BC, so C has position 2b − a";
  if (spec.mode === "perp") return "Perpendicular vectors";
  if (spec.mode === "triangle") return "Angle OAB at A";
  if (spec.mode === "pq") return "Parallel, perpendicular, and a unit vector";
  if (spec.tab === "pos" || spec.family === "pos") return "Distance AB and midpoint M";
  if (spec.tab === "dot" || spec.family === "dot") return "Scalar product and the angle between a and b";
  return "Magnitude and unit vector of v";
}

function quoteToLines(s) {
  var out = [], i = 0, m, re = /(\\\[|\\\(|\\\]|\\\))/g, mode = "text", buf = "", tok, prose = "", display = false, endSent = false;
  s = String(s || "");
  function flushProse() {
    var t = prose.replace(/\s+/g, " ").trim();
    if (t) out.push(t);
    prose = "";
    endSent = false;
  }
  function addText(t) {
    t = String(t || "").replace(/\s+/g, " ");
    if (!t) return;
    while (t.length) {
      var idx = t.search(/\.\s+\S/);
      if (idx < 0) {
        prose += "\\text{" + t.replace(/[{}]/g, "") + "}";
        endSent = /\.\s*$/.test(t);
        return;
      }
      prose += "\\text{" + t.slice(0, idx + 1).replace(/[{}]/g, "") + "}";
      flushProse();
      t = t.slice(idx + 1).replace(/^\s+/, "");
    }
  }
  function addMath(t) {
    if (endSent) flushProse();
    t = String(t || "").trim();
    if (t) prose += t;
  }
  while ((m = re.exec(s))) {
    buf += s.slice(i, m.index);
    tok = m[1];
    i = m.index + tok.length;
    if (tok === "\\(" || tok === "\\[") {
      if (mode === "text") addText(buf);
      buf = "";
      mode = "math";
      display = tok === "\\[";
    } else {
      if (mode === "math") {
        if (display) {
          flushProse();
          if (buf.trim()) out.push(buf.trim());
        } else addMath(buf);
      }
      buf = "";
      mode = "text";
      display = false;
    }
  }
  buf += s.slice(i);
  if (mode === "math") {
    if (display) {
      flushProse();
      if (buf.trim()) out.push(buf.trim());
    } else addMath(buf);
  } else addText(buf);
  flushProse();
  return out.filter(Boolean);
}
function summaryLines(m, spec) {
  var rows = [], goal = (spec && spec.goal) || (m && m.goal) || "";
  if (!m || m.error) return rows;
  if (goal === "om") {
    rows.push("OM=" + (m.omTex || ("\\sqrt{" + mag2(m.mx, m.my, m.mz) + "}")));
    if (m.omSf && m.omSf !== m.omTex) rows.push("\\approx " + m.omSf);
    return rows;
  }
  if (goal === "ocMag") {
    rows.push("\\lvert\\overrightarrow{OC}\\rvert =" + m.magTex);
    return rows;
  }
  if (goal === "ocUnit" || goal === "unit") {
    if (m.unitTex) rows.push(m.unitTex);
    return rows;
  }
  if (goal === "ab") {
    rows.push("AB=" + (m.magExact ? m.magTex : m.magSf));
    return rows;
  }
  if (goal === "dot") {
    rows.push("\\mathbf{a}\\cdot\\mathbf{b}=" + m.dot);
    return rows;
  }
  if (goal === "cos") {
    rows.push((m.cosTex || "") + "=" + m.sf);
    return rows;
  }
  if (spec.mode === "combo" || m.family === "combo") {
    rows.push(m.resTex);
    rows.push(m.magExact ? m.magTex : m.magTex + "\\approx " + m.magSf);
  } else if (m.family === "mag") {
    rows.push("\\lvert\\mathbf{v}\\rvert =" + m.magTex);
    if (!m.magExact) rows.push("\\approx " + m.magSf);
    if (m.unitTex && goal !== "mag") rows.push(m.unitTex);
  } else if (m.family === "pos") {
    rows.push("AB=" + (m.magExact ? m.magTex : m.magSf));
    rows.push("\\overrightarrow{OM}=" + m.midTex);
  } else if (m.family === "dot") {
    rows.push("\\mathbf{a}\\cdot\\mathbf{b}=" + m.dot);
    if (m.angleSf) rows.push("\\theta=" + m.angleSf + "^{\\circ}");
    if (m.note && /obtuse|perpendicular/.test(m.note)) rows.push("\\text{" + m.note.split(";")[0] + "}");
  } else if (m.family === "extend") {
    if (m.unitTex) rows.push(m.unitTex);
    else rows.push("\\lvert\\overrightarrow{OC}\\rvert =" + m.magTex);
  } else if (m.family === "ratio") rows.push(m.resTex);
  else if (m.family === "perp") rows.push(m.answer && String(m.answer).indexOf("dfrac") >= 0 ? "k=" + m.answer : "p=" + m.answer);
  else if (m.family === "triangle") {
    rows.push("OAB=" + m.angleSf + "^{\\circ}");
    rows.push("\\text{Area }=" + m.areaSf);
  } else if (m.family === "pq") {
    rows.push("p=-6, q=6");
    rows.push("p=-1.5");
    rows.push(m.unitTex);
  } else if (m.family === "parallel") rows.push("p=" + m.answer);
  else if (m.family === "magUnknown") rows.push("t=" + m.answer);
  return rows;
}

var api = {
  solve: solve, formatSf3: formatSf3, formatDeg: formatDeg, ijk: ijk, magRes: magRes,
  solveMag: solveMag, solvePos: solvePos, solveDot: solveDot, quoteToLines: quoteToLines,
  summaryLines: summaryLines, joinSigned: joinSigned,
  captionOf: captionOf, presets: PRESETS, show: SHOW, questions: QUESTIONS, tabs: TABS,
  txt: TXT, meth: METH, Q: Q
};
root.msVectors3d = api;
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
function svgEl(tag, attrs, text) {
  var n = root.document.createElementNS("http://www.w3.org/2000/svg", tag);
  Object.keys(attrs || {}).forEach(function (k) { n.setAttribute(k, String(attrs[k])); });
  if (text != null) n.textContent = text;
  return n;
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
      span = el("span", "ms-v3-math");
      span.textContent = "\\(" + tex.slice(last, m.index) + "\\)";
      line.appendChild(span);
    }
    line.appendChild(root.document.createTextNode(m[1]));
    last = m.index + m[0].length;
  }
  if (last < tex.length) {
    span = el("span", "ms-v3-math");
    span.textContent = "\\(" + tex.slice(last) + "\\)";
    line.appendChild(span);
  }
}
function v3Render(d, row, ctx) {
  if (ctx && ctx.mixed && ctx.mixed[ctx.idx]) fillMixed(d, row);
  else if (/\\text\{/.test(row) && /\\[a-zA-Z]/.test(row.replace(/\\text\{[^{}]*\}/g, ""))) fillMixed(d, row);
  else if (/\\[a-zA-Z]|[\^_]/.test(row) || /^[=+\-\u2212]/.test(row)) d.textContent = "\\(" + row + "\\)";
  else d.textContent = row;
}
function v3Opts() {
  return {
    lineClass: "ms-ml-line",
    genKey: "_layGen",
    trackLaying: true,
    markLaid: true,
    allowMixed: true,
    overflow: "line",
    includeOffset: true,
    split: { extra: "display", seps2: "+-\u2212" },
    renderRow: v3Render,
    typeset: jax,
    fit: { steps: ["9"], measure: "natural", contentRoom: true, includeOffset: true }
  };
}
function layoutBox(box, sources) {
  box.classList.add("ms-ml");
  return ML.layout(box, sources, v3Opts());
}
function layoutQuote(box, sources) {
  box.classList.add("ms-ml");
  var opts = v3Opts();
  opts.maxLevel = 0;
  opts.renderRow = function (d, row) { fillMixed(d, row); };
  return ML.layout(box, sources, opts);
}
function fitMath(node) {
  ML.fitMath(node, { steps: ["9"], measure: "natural", contentRoom: true, includeOffset: true });
}
function sectionId(node) {
  var n = node.closest("[data-section]") || node.closest("[data-sec]");
  return n ? (n.getAttribute("data-section") || n.getAttribute("data-sec") || "") : "";
}
function field(lab, aria, onIn) {
  var wrap = el("label", "ms-v3-field");
  wrap.appendChild(el("span", "ms-v3-flab", lab));
  var inp = root.document.createElement("input");
  inp.type = "text";
  inp.autocomplete = "off";
  inp.inputMode = "numeric";
  inp.setAttribute("aria-label", aria);
  inp.addEventListener("input", function () { onIn(inp); });
  wrap.appendChild(inp);
  wrap._inp = inp;
  return wrap;
}
function setIfFree(inp, v) {
  if (root.document.activeElement !== inp) inp.value = v == null ? "" : String(v);
}
function startTabOf(sec) {
  if (sec === "P23-9.2") return "pos";
  if (sec === "P23-9.3") return "dot";
  return "comp";
}
function seedFor(tab) {
  var sec, list, i;
  for (sec in PRESETS) {
    list = PRESETS[sec];
    for (i = 0; i < list.length; i++) if (list[i].tab === tab) return list[i];
  }
  return null;
}
function blank(tab) {
  var fam = tab === "pos" ? "pos" : tab === "dot" ? "dot" : "mag";
  return { tab: tab, family: fam, mode: fam, ax: "1", ay: "2", az: "2", bx: "3", by: "0", bz: "-4", src: "", quote: "", example: null, edited: false, locked: false, method: null };
}

function drawSketch(svg, spec, m) {
  while (svg.firstChild) svg.removeChild(svg.firstChild);
  svg.removeAttribute("data-v3-flat");
  var W = 320, H = 210, pad = 28;
  var ax = nOf(spec.ax), ay = nOf(spec.ay), az = nOf(spec.az);
  var bx = nOf(spec.bx), by = nOf(spec.by), bz = nOf(spec.bz);
  if (!Number.isFinite(ax)) ax = 0;
  if (!Number.isFinite(ay)) ay = 0;
  if (!Number.isFinite(az)) az = 0;
  if (!Number.isFinite(bx)) bx = 0;
  if (!Number.isFinite(by)) by = 0;
  if (!Number.isFinite(bz)) bz = 0;
  var tab = spec.tab, mode = spec.mode;
  var axis = Math.max(1.15, Math.sqrt(Math.max(mag2(ax, ay, az), mag2(bx, by, bz), 1)) * 0.35 + 0.85);
  var aI = axis, aJ = axis, aK = axis;
  var posLike = tab === "pos" || mode === "ratio" || mode === "extend";
  var tri = mode === "triangle";
  var rx = m && m.rx, ry = m && m.ry, rz = m && m.rz;
  var hasC = mode === "extend" && rx != null;
  function raw(x, y, z) { return [x + 0.5 * y, -(z + 0.32 * y)]; }
  function makeP() {
    var pts = [[0, 0, 0], [aI, 0, 0], [0, aJ, 0], [0, 0, aK], [aI * 1.24, 0, 0], [0, aJ * 1.24, 0], [0, 0, aK * 1.24], [-0.5, 0, 0], [0, -0.35, 0], [-0.4, 0, aK]];
    if (posLike) {
      pts.push([ax, ay, az], [bx, by, bz], [(ax + bx) / 2, (ay + by) / 2, (az + bz) / 2]);
      if (hasC) pts.push([rx, ry, rz]);
    } else if (tri) pts.push([ax, ay, az], [bx, by, bz]);
    else {
      pts.push([ax, ay, az]);
      if (mode !== "mag" && mode !== "magUnknown") pts.push([bx, by, bz]);
    }
    var xs = [], ys = [], i, q;
    for (i = 0; i < pts.length; i++) {
      q = raw(pts[i][0], pts[i][1], pts[i][2]);
      xs.push(q[0]); ys.push(q[1]);
    }
    var minX = Math.min.apply(null, xs), maxX = Math.max.apply(null, xs);
    var minY = Math.min.apply(null, ys), maxY = Math.max.apply(null, ys);
    var spanX = maxX - minX || 1, spanY = maxY - minY || 1;
    var s = Math.min((W - 2 * pad) / spanX, (H - 2 * pad) / spanY);
    var ox = (W - s * (minX + maxX)) / 2, oy = (H - s * (minY + maxY)) / 2;
    return function (x, y, z) {
      q = raw(x, y, z);
      return { x: ox + s * q[0], y: oy + s * q[1] };
    };
  }
  function distPtSeg(px, py, x1, y1, x2, y2) {
    var dx = x2 - x1, dy = y2 - y1, L2 = dx * dx + dy * dy || 1;
    var t = Math.max(0, Math.min(1, ((px - x1) * dx + (py - y1) * dy) / L2));
    return Math.hypot(px - (x1 + t * dx), py - (y1 + t * dy));
  }
  function firstHitT(o, tip, segs, gap) {
    var dx = tip.x - o.x, dy = tip.y - o.y, L = Math.hypot(dx, dy) || 1;
    var ux = dx / L, uy = dy / L, t, i, hit = 2, px, py;
    for (t = 0.06; t <= 1.55; t += 0.02) {
      px = o.x + ux * L * t; py = o.y + uy * L * t;
      for (i = 0; i < segs.length; i++) if (distPtSeg(px, py, segs[i].x1, segs[i].y1, segs[i].x2, segs[i].y2) < gap && t < hit) hit = t;
    }
    return hit;
  }
  function tipDist(tip, segs) {
    var best = 1e9, i, d;
    for (i = 0; i < segs.length; i++) {
      d = distPtSeg(tip.x, tip.y, segs[i].x1, segs[i].y1, segs[i].x2, segs[i].y2);
      if (d < best) best = d;
    }
    return best;
  }
  function angOf(p0, p1, q0, q1) {
    var ax = p1.x - p0.x, ay = p1.y - p0.y, bx = q1.x - q0.x, by = q1.y - q0.y;
    var na = Math.hypot(ax, ay) || 1, nb = Math.hypot(bx, by) || 1;
    var c = (ax * bx + ay * by) / (na * nb);
    if (c > 1) c = 1;
    if (c < -1) c = -1;
    return Math.acos(c);
  }
  function inSector(cx, cy, ox, oy, a0, da) {
    var ang = Math.atan2(cy - oy, cx - ox), d = ang - a0;
    while (d > Math.PI) d -= 2 * Math.PI;
    while (d < -Math.PI) d += 2 * Math.PI;
    return da >= 0 ? d >= -0.08 && d <= da + 0.08 : d <= 0.08 && d >= da - 0.08;
  }
  var P, O, Xi, Yj, Zk, A, B, M, C, pass, ds, hi, hj, hk, ch;
  function relayout() {
    P = makeP();
    O = P(0, 0, 0); Xi = P(aI, 0, 0); Yj = P(0, aJ, 0); Zk = P(0, 0, aK);
    A = P(ax, ay, az); B = P(bx, by, bz);
    M = P((ax + bx) / 2, (ay + by) / 2, (az + bz) / 2);
    if (hasC) C = P(rx, ry, rz);
  }
  relayout();
  for (pass = 0; pass < 4; pass++) {
    ds = [];
    if (posLike || tri) ds.push({ x1: A.x, y1: A.y, x2: B.x, y2: B.y });
    ds = ds.filter(function (sg) { return Math.hypot(sg.x1 - O.x, sg.y1 - O.y) > 8 && Math.hypot(sg.x2 - O.x, sg.y2 - O.y) > 8; });
    if (!ds.length) break;
    hi = firstHitT(O, Xi, ds, 12); hj = firstHitT(O, Yj, ds, 12); hk = firstHitT(O, Zk, ds, 12); ch = false;
    function adj(len, tip, hit) {
      var L = Math.hypot(tip.x - O.x, tip.y - O.y) || 1, gap = 16 / L, next = len;
      if (hit < 1.08) {
        if (hit - gap >= 0.72) next = len * (hit - gap);
        else next = len * (hit + gap + 0.12);
      } else if (tipDist(tip, ds) < 12) next = len * 1.16;
      return next;
    }
    var nI = adj(aI, Xi, hi), nJ = adj(aJ, Yj, hj), nK = adj(aK, Zk, hk);
    if (Math.abs(nI - aI) > 0.02) { aI = Math.max(0.9, nI); ch = true; }
    if (Math.abs(nJ - aJ) > 0.02) { aJ = Math.max(0.9, nJ); ch = true; }
    if (Math.abs(nK - aK) > 0.02) { aK = Math.max(0.9, nK); ch = true; }
    if (!ch) break;
    relayout();
  }
  for (pass = 0; pass < 5; pass++) {
    var tips = [], ch2 = false, need, aL, vL;
    if (!posLike) {
      if (mag2(ax, ay, az)) tips.push(A);
      if ((tri || (mode !== "mag" && mode !== "magUnknown")) && mag2(bx, by, bz)) tips.push(B);
    }
    function bump(len, tip, set) {
      var i;
      for (i = 0; i < tips.length; i++) {
        if (angOf(O, tip, O, tips[i]) > 8 * Math.PI / 180) continue;
        aL = Math.hypot(tip.x - O.x, tip.y - O.y);
        vL = Math.hypot(tips[i].x - O.x, tips[i].y - O.y);
        need = vL + 18;
        if (aL + 1 < need) { set(len * need / aL); ch2 = true; }
      }
    }
    bump(aI, Xi, function (v) { aI = v; });
    bump(aJ, Yj, function (v) { aJ = v; });
    bump(aK, Zk, function (v) { aK = v; });
    if (!ch2) break;
    relayout();
  }
  for (pass = 0; pass < 6; pass++) {
    ds = [];
    if (posLike || tri) ds.push({ x1: A.x, y1: A.y, x2: B.x, y2: B.y });
    if (tri) { ds.push({ x1: O.x, y1: O.y, x2: A.x, y2: A.y }); ds.push({ x1: O.x, y1: O.y, x2: B.x, y2: B.y }); }
    else if (!posLike) {
      if (mag2(ax, ay, az)) ds.push({ x1: O.x, y1: O.y, x2: A.x, y2: A.y });
      if (mode !== "mag" && mode !== "magUnknown" && mag2(bx, by, bz)) ds.push({ x1: O.x, y1: O.y, x2: B.x, y2: B.y });
    }
    ch = false;
    function clear(len, tip, set) {
      var L = Math.hypot(tip.x - O.x, tip.y - O.y) || 1, ux = (tip.x - O.x) / L, uy = (tip.y - O.y) / L, t, i, need = 0;
      for (t = 0.18; t <= 1.4; t += 0.02) for (i = 0; i < ds.length; i++) if (distPtSeg(O.x + ux * L * t, O.y + uy * L * t, ds[i].x1, ds[i].y1, ds[i].x2, ds[i].y2) < 14) need = Math.max(need, L * t + 16);
      if (need > L + 1 && len < axis * 2.6) { set(len * need / L); ch = true; }
      else if (tipDist(tip, ds) < 14) { set(Math.max(0.9, len * Math.max(0.55, (L - 16) / L))); ch = true; }
    }
    clear(aI, Xi, function (v) { aI = v; });
    clear(aJ, Yj, function (v) { aJ = v; });
    clear(aK, Zk, function (v) { aK = v; });
    if (!ch) break;
    relayout();
  }
  var segs = [], heads = [], discs = [], labBoxes = [], nearPts = [{ x: O.x, y: O.y, t: "O" }];
  var axisTips = [];
  function arrow(p0, p1, color, cls, key) {
    var dx = p1.x - p0.x, dy = p1.y - p0.y, L = Math.hypot(dx, dy) || 1;
    var ux = dx / L, uy = dy / L, ah = Math.min(10, L * 0.22);
    var ln = svgEl("line", { x1: p0.x, y1: p0.y, x2: p1.x - ux * ah * 0.7, y2: p1.y - uy * ah * 0.7, stroke: color, "stroke-width": "1.8", "stroke-linecap": "round", class: cls || "" });
    if (key) ln.setAttribute("data-v3-seg", key);
    svg.appendChild(ln);
    var p = svgEl("polygon", {
      points: [p1.x, p1.y, p1.x - ux * ah - uy * ah * 0.4, p1.y - uy * ah + ux * ah * 0.4, p1.x - ux * ah + uy * ah * 0.4, p1.y - uy * ah - ux * ah * 0.4].join(" "),
      fill: color
    });
    p.setAttribute("data-v3-ah", key || "vec");
    svg.appendChild(p);
    segs.push({ x1: p0.x, y1: p0.y, x2: p1.x, y2: p1.y, key: key || "vec" });
    heads.push({ x: p1.x - ah - 1, y: p1.y - ah - 1, w: ah * 2 + 2, h: ah * 2 + 2, key: key || "vec", pts: [{ x: p1.x, y: p1.y }, { x: p1.x - ux * ah - uy * ah * 0.4, y: p1.y - uy * ah + ux * ah * 0.4 }, { x: p1.x - ux * ah + uy * ah * 0.4, y: p1.y - uy * ah - ux * ah * 0.4 }] });
    discs.push({ x: p1.x, y: p1.y, r: ah * 0.32 });
  }
  var cssW = svg.getBoundingClientRect().width || 0;
  var scale = cssW > 8 ? cssW / W : 0.75;
  var fsBase = Math.max(12, Math.ceil(10 / scale - 1e-6));
  function lab(x, y, t, color, anchor) {
    var n = svgEl("text", { x: x, y: y, fill: color || "#1e293b", "font-size": String(fsBase), "font-family": "sans-serif", "font-weight": "700", "text-anchor": anchor || "middle", "dominant-baseline": "middle", class: "ms-v3-lab", stroke: "#fff", "stroke-width": "2", "paint-order": "stroke" }, t);
    svg.appendChild(n);
    return n;
  }
  function rayBoxT(x1, y1, ux, uy, box) {
    var tmin = -1e9, tmax = 1e9;
    function slab(p, d, mn, mx) {
      var t1, t2, tmp;
      if (Math.abs(d) < 1e-9) return p >= mn && p <= mx;
      t1 = (mn - p) / d; t2 = (mx - p) / d;
      if (t1 > t2) { tmp = t1; t1 = t2; t2 = tmp; }
      if (t1 > tmin) tmin = t1;
      if (t2 < tmax) tmax = t2;
      return tmin <= tmax;
    }
    if (!slab(x1, ux, box.x, box.x + box.w) || !slab(y1, uy, box.y, box.y + box.h)) return null;
    return tmin > 0.4 ? tmin : (tmax > 0.4 ? tmax : null);
  }
  function addLead(x1, y1, box, key) {
    var dx = box.cx - x1, dy = box.cy - y1, L = Math.hypot(dx, dy) || 1, ux = dx / L, uy = dy / L;
    var tHit = rayBoxT(x1, y1, ux, uy, box), stop, lead;
    if (tHit == null || tHit < 3.2) return;
    stop = tHit;
    while (stop > 1.8) {
      var px = x1 + ux * stop, py = y1 + uy * stop;
      var nx = Math.max(box.x, Math.min(px, box.x + box.w));
      var ny = Math.max(box.y, Math.min(py, box.y + box.h));
      if (Math.hypot(px - nx, py - ny) >= 2.1) break;
      stop -= 0.2;
    }
    lead = svgEl("line", { x1: x1, y1: y1, x2: x1 + ux * stop, y2: y1 + uy * stop, stroke: key === "θ" ? "#7c3aed" : "#64748b", "stroke-width": "1.2" });
    lead.setAttribute("data-v3-lead", key);
    svg.appendChild(lead);
    segs.push({ x1: x1, y1: y1, x2: x1 + ux * stop, y2: y1 + uy * stop, key: "lead" });
  }
  function segHit(a, b) {
    function orient(px, py, qx, qy, rx, ry) { return (qx - px) * (ry - py) - (qy - py) * (rx - px); }
    function onSeg(px, py, qx, qy, rx, ry) {
      return rx >= Math.min(px, qx) - 1e-6 && rx <= Math.max(px, qx) + 1e-6 && ry >= Math.min(py, qy) - 1e-6 && ry <= Math.max(py, qy) + 1e-6;
    }
    var o1 = orient(a.x1, a.y1, a.x2, a.y2, b.x1, b.y1), o2 = orient(a.x1, a.y1, a.x2, a.y2, b.x2, b.y2);
    var o3 = orient(b.x1, b.y1, b.x2, b.y2, a.x1, a.y1), o4 = orient(b.x1, b.y1, b.x2, b.y2, a.x2, a.y2);
    if (o1 * o2 < 0 && o3 * o4 < 0) return true;
    if (Math.abs(o1) < 1e-6 && onSeg(a.x1, a.y1, a.x2, a.y2, b.x1, b.y1)) return true;
    if (Math.abs(o2) < 1e-6 && onSeg(a.x1, a.y1, a.x2, a.y2, b.x2, b.y2)) return true;
    if (Math.abs(o3) < 1e-6 && onSeg(b.x1, b.y1, b.x2, b.y2, a.x1, a.y1)) return true;
    if (Math.abs(o4) < 1e-6 && onSeg(b.x1, b.y1, b.x2, b.y2, a.x2, a.y2)) return true;
    return false;
  }
  function leadCrosses(lseg, other) {
    if (!segHit(lseg, other)) return false;
    var startOn = distPtSeg(lseg.x1, lseg.y1, other.x1, other.y1, other.x2, other.y2) < 0.2;
    var endOn = distPtSeg(lseg.x2, lseg.y2, other.x1, other.y1, other.x2, other.y2) < 0.2;
    if (Math.hypot(other.x2 - other.x1, other.y2 - other.y1) < 0.4 && startOn && !endOn) return false;
    if (startOn && !endOn) {
      var ox = other.x2 - other.x1, oy = other.y2 - other.y1, lx = lseg.x2 - lseg.x1, ly = lseg.y2 - lseg.y1;
      var cross = Math.abs(ox * ly - oy * lx), nl = Math.hypot(ox, oy) * Math.hypot(lx, ly) || 1;
      if (cross / nl > 0.08) return false;
    }
    return true;
  }
  function boxHit(a, b, p) {
    p = p || 0;
    return !(a.x + a.w + p <= b.x || b.x + b.w + p <= a.x || a.y + a.h + p <= b.y || b.y + b.h + p <= a.y);
  }
  function discHit(box, d, p) {
    var nx = Math.max(box.x, Math.min(d.x, box.x + box.w));
    var ny = Math.max(box.y, Math.min(d.y, box.y + box.h));
    return Math.hypot(d.x - nx, d.y - ny) < d.r + p;
  }
  function boxSegHit(box, sg, p) {
    var rx = box.x - p, ry = box.y - p, rw = box.w + 2 * p, rh = box.h + 2 * p;
    var x1 = sg.x1, y1 = sg.y1, x2 = sg.x2, y2 = sg.y2, dx = x2 - x1, dy = y2 - y1, t0 = 0, t1 = 1, e, f, r;
    function clip(ee, ff) {
      if (!ee) return ff >= 0;
      r = ff / ee;
      if (ee < 0) { if (r > t1) return false; if (r > t0) t0 = r; }
      else { if (r < t0) return false; if (r < t1) t1 = r; }
      return true;
    }
    if (!clip(-dx, x1 - rx) || !clip(dx, rx + rw - x1) || !clip(-dy, y1 - ry) || !clip(dy, ry + rh - y1)) return false;
    return t0 <= t1;
  }
  function boxPolyHit(box, pts, p) {
    var i, n = pts.length, c;
    for (i = 0; i < n; i++) if (boxSegHit(box, { x1: pts[i].x, y1: pts[i].y, x2: pts[(i + 1) % n].x, y2: pts[(i + 1) % n].y }, p)) return true;
    c = pts[0];
    if (c.x >= box.x - p && c.x <= box.x + box.w + p && c.y >= box.y - p && c.y <= box.y + box.h + p) return true;
    function inside(px, py) {
      var hit = false, j, a, b;
      for (i = 0, j = n - 1; i < n; j = i++) {
        a = pts[i]; b = pts[j];
        if ((a.y > py) !== (b.y > py) && px < (b.x - a.x) * (py - a.y) / ((b.y - a.y) || 1e-9) + a.x) hit = !hit;
      }
      return hit;
    }
    return inside(box.x - p, box.y - p) || inside(box.x + box.w + p, box.y - p) || inside(box.x - p, box.y + box.h + p) || inside(box.x + box.w + p, box.y + box.h + p);
  }
  function markPt(p, r, fill, key) {
    svg.appendChild(svgEl("circle", { cx: p.x, cy: p.y, r: r, fill: fill, "data-v3-pt": key }));
    discs.push({ x: p.x, y: p.y, r: r + 2.4 });
    nearPts.push({ x: p.x, y: p.y, t: key });
  }
  var DIRS = [], di0;
  for (di0 = 0; di0 < 16; di0++) {
    var ang = di0 * Math.PI / 8, cdx = Math.cos(ang), cdy = Math.sin(ang);
    DIRS.push([cdx, cdy, cdx > 0.35 ? "start" : cdx < -0.35 ? "end" : "middle"]);
  }
  function distOwn(cx, cy, ow) {
    if (ow.kind === "vec") return distPtSeg(cx, cy, ow.x1, ow.y1, ow.x2, ow.y2);
    return Math.hypot(cx - ow.x, cy - ow.y);
  }
  function related(a, b) {
    if (!a || !b || a.t === b.t) return true;
    if (a.kind === "point" && b.kind === "point" && Math.hypot(a.x - b.x, a.y - b.y) < 12) return true;
    function onSeg(px, py, s) { return distPtSeg(px, py, s.x1, s.y1, s.x2, s.y2) < 2.8; }
    if (a.kind === "theta" && a.sides && (b.kind === "vec" || b.kind === "axis")) {
      for (var si = 0; si < a.sides.length; si++) if (col(a.sides[si], b)) return true;
    }
    if (b.kind === "theta" && b.sides && (a.kind === "vec" || a.kind === "axis")) {
      for (si = 0; si < b.sides.length; si++) if (col(b.sides[si], a)) return true;
    }
    function col(s, t) {
      var ang = angOf({ x: s.x1, y: s.y1 }, { x: s.x2, y: s.y2 }, { x: t.x1, y: t.y1 }, { x: t.x2, y: t.y2 });
      if (ang > 8 * Math.PI / 180 && Math.PI - ang > 8 * Math.PI / 180) return false;
      return onSeg(s.x1, s.y1, t) || onSeg(s.x2, s.y2, t) || onSeg(t.x1, t.y1, s) || onSeg(t.x2, t.y2, s);
    }
    if (a.kind === "point" && (b.kind === "vec" || b.kind === "axis")) return onSeg(a.x, a.y, b);
    if (b.kind === "point" && (a.kind === "vec" || a.kind === "axis")) return onSeg(b.x, b.y, a);
    if (a.kind === "theta" && (b.kind === "vec" || b.kind === "axis") && distPtSeg(a.x, a.y, b.x1, b.y1, b.x2, b.y2) < 3.2) return true;
    if (b.kind === "theta" && (a.kind === "vec" || a.kind === "axis") && distPtSeg(b.x, b.y, a.x1, a.y1, a.x2, a.y2) < 3.2) return true;
    if (a.kind === "theta" && b.kind === "axis" && (Math.hypot(a.x - b.x, a.y - b.y) < 20 || distPtSeg(a.x, a.y, b.x1, b.y1, b.x2, b.y2) < 16)) return true;
    if (b.kind === "theta" && a.kind === "axis" && (Math.hypot(a.x - b.x, a.y - b.y) < 20 || distPtSeg(b.x, b.y, a.x1, a.y1, a.x2, a.y2) < 16)) return true;
    if ((a.kind === "theta" || a.kind === "point" || a.kind === "axis") && (b.kind === "theta" || b.kind === "point" || b.kind === "axis") && Math.hypot(a.x - b.x, a.y - b.y) < 3.2) return true;
    if ((a.kind === "vec" || a.kind === "axis") && (b.kind === "vec" || b.kind === "axis")) return col(a, b);
    return false;
  }
  var owners = [];
  function placeLab(sp) {
    var n = lab(sp.p.x, sp.p.y, sp.t, sp.color, "middle");
    if (sp.axis) n.setAttribute("data-v3-axis", sp.t);
    else n.setAttribute("data-v3", sp.key || sp.t);
    var own = sp.owner;
    function halo() {
      var b = n.getBBox();
      return { x: b.x - 1.2, y: b.y - 1.2, w: b.width + 2.4, h: b.height + 2.4, cx: b.x + b.width / 2, cy: b.y + b.height / 2 };
    }
    function ok(box, lead) {
      if (box.x < 2 || box.y < 2 || box.x + box.w > W - 2 || box.y + box.h > H - 2) return false;
      var i, d0, cap, cx = box.cx, cy = box.cy;
      for (i = 0; i < discs.length; i++) if (discHit(box, discs[i], 0.2)) return false;
      for (i = 0; i < segs.length; i++) if (boxSegHit(box, segs[i], 0.15)) return false;
      for (i = 0; i < heads.length; i++) if (boxPolyHit(box, heads[i].pts, 0.15)) return false;
      for (i = 0; i < labBoxes.length; i++) if (boxHit(box, labBoxes[i], 0.2)) return false;
      d0 = distOwn(cx, cy, own);
      cap = own.kind === "axis" ? (lead ? 44 : 24) : own.kind === "theta" ? (sp.flat ? 26 : lead ? 58 : 14.4) : (lead ? 44 : 22);
      if (d0 > cap) return false;
      if (own.kind === "theta" && !sp.flat && !sp.free && !inSector(cx, cy, sp.ox, sp.oy, sp.a0, sp.da)) return false;
      if (sp.kind === "theta" && !sp.flat && sp.sides) {
        for (i = 0; i < sp.sides.length; i++) {
          var sd = sp.sides[i], sl = Math.hypot(sd.x2 - sd.x1, sd.y2 - sd.y1) || 1;
          var cMid = ((sd.x2 - sd.x1) * (sp.mid.y - sd.y1) - (sd.y2 - sd.y1) * (sp.mid.x - sd.x1)) / sl;
          var cTh = ((sd.x2 - sd.x1) * (cy - sd.y1) - (sd.y2 - sd.y1) * (cx - sd.x1)) / sl;
          if (!sp.allowOpp && Math.abs(cMid) > 2 && cMid * cTh < 0 && Math.abs(cTh) > 4) return false;
        }
      }
      if (sp.flat && sp.sides) {
        for (i = 0; i < sp.sides.length; i++) if (distPtSeg(cx, cy, sp.sides[i].x1, sp.sides[i].y1, sp.sides[i].x2, sp.sides[i].y2) < 11) return false;
      }
      if (lead || (sp.kind === "theta" && !sp.flat && (Math.hypot(cx - sp.mid.x, cy - sp.mid.y) > 14 || (Math.abs(sp.da) >= 0.55 && !inSector(cx, cy, sp.ox, sp.oy, sp.a0, sp.da))))) {
        var raw = n.getBBox();
        var lb = { x: raw.x, y: raw.y, w: raw.width, h: raw.height, cx: raw.x + raw.width / 2, cy: raw.y + raw.height / 2 };
        var sx = sp.kind === "theta" ? sp.mid.x : (sp.p ? sp.p.x : cx), sy = sp.kind === "theta" ? sp.mid.y : (sp.p ? sp.p.y : cy);
        var ldx = lb.cx - sx, ldy = lb.cy - sy, lL = Math.hypot(ldx, ldy) || 1, lux = ldx / lL, luy = ldy / lL;
        var tHit = rayBoxT(sx, sy, lux, luy, lb), stop, lseg, hi, hp, hq;
        if (tHit != null && tHit >= 3.2) {
          stop = tHit;
          while (stop > 1.8) {
            var lpx = sx + lux * stop, lpy = sy + luy * stop;
            var lnx = Math.max(lb.x, Math.min(lpx, lb.x + lb.w));
            var lny = Math.max(lb.y, Math.min(lpy, lb.y + lb.h));
            if (Math.hypot(lpx - lnx, lpy - lny) >= 2.1) break;
            stop -= 0.2;
          }
          lseg = { x1: sx, y1: sy, x2: sx + lux * tHit, y2: sy + luy * tHit };
          for (i = 0; i < heads.length; i++) if (/^[ijk]$/.test(heads[i].key)) {
            var hx0 = heads[i].pts[0].x, hy0 = heads[i].pts[0].y, hx1 = hx0, hy1 = hy0;
            for (hi = 1; hi < heads[i].pts.length; hi++) {
              hx0 = Math.min(hx0, heads[i].pts[hi].x); hy0 = Math.min(hy0, heads[i].pts[hi].y);
              hx1 = Math.max(hx1, heads[i].pts[hi].x); hy1 = Math.max(hy1, heads[i].pts[hi].y);
            }
            if (boxSegHit({ x: hx0, y: hy0, w: hx1 - hx0, h: hy1 - hy0 }, lseg, 1.3)) return false;
          }
          for (i = 0; i < labBoxes.length; i++) if (boxSegHit(labBoxes[i], lseg, 0.2)) return false;
          for (i = 0; i < segs.length; i++) if (leadCrosses(lseg, segs[i])) return false;
          for (i = 0; i < heads.length; i++) {
            for (hi = 0; hi < heads[i].pts.length; hi++) {
              hp = heads[i].pts[hi]; hq = heads[i].pts[(hi + 1) % heads[i].pts.length];
              if (leadCrosses(lseg, { x1: hp.x, y1: hp.y, x2: hq.x, y2: hq.y })) return false;
            }
          }
        }
      }
      if (sp.flat) {
        var vx = Math.cos(sp.a0), vy = Math.sin(sp.a0), side = (cx - sp.ox) * vx + (cy - sp.oy) * vy;
        if (sp.para && side < 2) return false;
        for (i = 0; i < segs.length; i++) if (/^[ijk]$/.test(segs[i].key)) {
          var ax = segs[i].x2 - segs[i].x1, ay = segs[i].y2 - segs[i].y1, al = Math.hypot(ax, ay) || 1;
          if (Math.abs(ax * vy - ay * vx) / al < 0.12) continue;
          var sTh = ax * (cy - sp.oy) - ay * (cx - sp.ox);
          var sV = ax * vy - ay * vx;
          if (sp.para && sTh * sV < 0) return false;
          if (!sp.para && Math.abs(sTh) < 8) return false;
        }
      }
      for (i = 0; i < owners.length; i++) {
        if (related(own, owners[i])) continue;
        if (d0 + 1.5 >= distOwn(cx, cy, owners[i])) return false;
      }
      return true;
    }
    function tryList(list, lead) {
      var ci, box;
      for (ci = 0; ci < list.length; ci++) {
        n.setAttribute("x", list[ci].x);
        n.setAttribute("y", list[ci].y);
        n.setAttribute("text-anchor", list[ci].a || "middle");
        box = halo();
        if (ok(box, lead)) {
          labBoxes.push(box);
          sp.lx = list[ci].x; sp.ly = list[ci].y; sp.lead = !!lead;
          return true;
        }
      }
      return false;
    }
    function search() {
      var list, extra, f, ri, di, al, dx, dy, L, px, py, along, radii, fr;
      if (sp.kind === "theta" && sp.flat) {
        var fvx = Math.cos(sp.a0), fvy = Math.sin(sp.a0), fpx = -fvy, fpy = fvx, frad, foff, flist;
        for (frad = 12; frad <= 22; frad += 2) {
          flist = [];
          for (foff = -16; foff <= 16; foff += 2) if (Math.abs(foff) >= 12) {
            flist.push({ x: sp.ox + fvx * (sp.para ? frad * 0.35 : 0) + fpx * foff, y: sp.oy + fvy * (sp.para ? frad * 0.35 : 0) + fpy * foff, a: "middle" });
            if (sp.para) flist.push({ x: sp.ox + fvx * frad + fpx * foff, y: sp.oy + fvy * frad + fpy * foff, a: "middle" });
          }
          if (tryList(flist, false)) return true;
        }
        return false;
      }
      if (sp.kind === "theta") {
        var sgn = sp.da < 0 ? -1 : 1, span = Math.max(Math.abs(sp.da) * 0.5, sp.free ? 0.9 : 0.08), step, off, bx, by, px, py, rad, ang;
        function thetaAt(extra, lead) {
          list = [];
          for (step = -span; step <= span + 1e-6; step += Math.max(0.05, span / 7)) {
            ang = sp.bis + sgn * step;
            list.push({ x: sp.ox + Math.cos(ang) * (sp.arcR + extra), y: sp.oy + Math.sin(ang) * (sp.arcR + extra), a: "middle" });
          }
          if (sp.free) {
            bx = sp.ox + Math.cos(sp.bis) * (sp.arcR + extra);
            by = sp.oy + Math.sin(sp.bis) * (sp.arcR + extra);
            px = -Math.sin(sp.bis); py = Math.cos(sp.bis);
            for (off = -20; off <= 20; off += 4) if (off) list.push({ x: bx + px * off, y: by + py * off, a: "middle" });
          }
          return tryList(list, lead);
        }
        for (extra = 6; extra <= 14; extra++) if (thetaAt(extra, false)) return true;
        for (extra = 15; extra <= 28; extra++) if (thetaAt(extra, true)) return true;
        if (sp.free) for (rad = 10; rad <= 28; rad += 2) {
          list = [];
          for (di = 0; di < 16; di++) list.push({ x: sp.mid.x + Math.cos(di * Math.PI / 8) * rad, y: sp.mid.y + Math.sin(di * Math.PI / 8) * rad, a: "middle" });
          if (tryList(list, rad > 14 || !!sp.lead)) return true;
        }
        return false;
      }
      if (sp.kind === "vec" && sp.seg) {
        dx = sp.seg.x2 - sp.seg.x1; dy = sp.seg.y2 - sp.seg.y1; L = Math.hypot(dx, dy) || 1;
        px = -dy / L; py = dx / L;
        radii = [8, 10, 12, 14, 16, 18, 20];
        for (ri = 0; ri < radii.length; ri++) {
          list = [];
          for (al = 0; al < 6; al++) {
            along = [0.5, 0.38, 0.62, 0.74, 0.86, 0.28][al];
            list.push({ x: sp.seg.x1 + dx * along + px * radii[ri], y: sp.seg.y1 + dy * along + py * radii[ri], a: "middle" });
            list.push({ x: sp.seg.x1 + dx * along - px * radii[ri], y: sp.seg.y1 + dy * along - py * radii[ri], a: "middle" });
          }
          if (tryList(list, !!sp.lead)) return true;
        }
        return false;
      }
      radii = sp.kind === "axis" ? [8, 10, 12, 14, 16, 18, 20, 22] : [8, 10, 12, 14, 16, 18, 20];
      for (ri = 0; ri < radii.length; ri++) {
        list = [];
        for (di = 0; di < DIRS.length; di++) {
          list.push({ x: sp.p.x + DIRS[di][0] * radii[ri], y: sp.p.y + DIRS[di][1] * radii[ri], a: "middle" });
          list.push({ x: sp.p.x + DIRS[di][0] * radii[ri], y: sp.p.y + DIRS[di][1] * radii[ri], a: DIRS[di][2] });
        }
        if (sp.seg) {
          dx = sp.seg.x2 - sp.seg.x1; dy = sp.seg.y2 - sp.seg.y1; L = Math.hypot(dx, dy) || 1;
          px = -dy / L; py = dx / L;
          for (al = 0; al < 3; al++) {
            along = [0.5, 0.35, 0.65][al];
            list.push({ x: sp.seg.x1 + dx * along + px * radii[ri], y: sp.seg.y1 + dy * along + py * radii[ri], a: "middle" });
            list.push({ x: sp.seg.x1 + dx * along - px * radii[ri], y: sp.seg.y1 + dy * along - py * radii[ri], a: "middle" });
          }
        }
        if (tryList(list, !!sp.lead)) return true;
      }
      return false;
    }
    function searchWide() {
      var list, ri, di, radii, dx, dy, L, px, py, along, al;
      if (sp.kind === "theta") return false;
      if (sp.kind === "vec" && sp.seg) {
        dx = sp.seg.x2 - sp.seg.x1; dy = sp.seg.y2 - sp.seg.y1; L = Math.hypot(dx, dy) || 1;
        px = -dy / L; py = dx / L;
        for (ri = 22; ri <= 42; ri += 2) {
          list = [];
          for (al = 0; al < 6; al++) {
            along = [0.5, 0.38, 0.62, 0.74, 0.86, 0.28][al];
            list.push({ x: sp.seg.x1 + dx * along + px * ri, y: sp.seg.y1 + dy * along + py * ri, a: "middle" });
            list.push({ x: sp.seg.x1 + dx * along - px * ri, y: sp.seg.y1 + dy * along - py * ri, a: "middle" });
          }
          if (tryList(list, true)) return true;
        }
        return false;
      }
      radii = [24, 26, 28, 30, 32, 36, 40, 44];
      for (ri = 0; ri < radii.length; ri++) {
        list = [];
        for (di = 0; di < DIRS.length; di++) list.push({ x: sp.p.x + DIRS[di][0] * radii[ri], y: sp.p.y + DIRS[di][1] * radii[ri], a: "middle" });
        if (tryList(list, true)) return true;
      }
      return false;
    }
    function searchDense() {
      var local = [], lx, ly, dx, dy, L, px, py, al, off, along;
      if (sp.kind === "theta" && !sp.flat) {
        for (ly = Math.round(sp.mid.y) - 58; ly <= Math.round(sp.mid.y) + 58; ly += 1) {
          for (lx = Math.round(sp.mid.x) - 58; lx <= Math.round(sp.mid.x) + 58; lx += 1) {
            if (Math.hypot(lx - sp.mid.x, ly - sp.mid.y) <= 58) local.push({ x: lx, y: ly, a: "middle" });
          }
        }
        return tryList(local, false) || tryList(local, true);
      }
      if (sp.kind === "vec" && sp.seg) {
        dx = sp.seg.x2 - sp.seg.x1; dy = sp.seg.y2 - sp.seg.y1; L = Math.hypot(dx, dy) || 1;
        px = -dy / L; py = dx / L;
        for (off = 6; off <= 42; off += 2) {
          for (al = 0; al <= 10; al++) {
            along = al / 10;
            local.push({ x: sp.seg.x1 + dx * along + px * off, y: sp.seg.y1 + dy * along + py * off, a: "middle" });
            local.push({ x: sp.seg.x1 + dx * along - px * off, y: sp.seg.y1 + dy * along - py * off, a: "middle" });
          }
        }
        return tryList(local, false) || tryList(local, true);
      }
      return false;
    }
    if (sp.kind === "point" && sp.own) {
      for (var ni0 = 0; ni0 < owners.length; ni0++) {
        if (owners[ni0].kind === "point" && owners[ni0].t !== own.t && Math.hypot(owners[ni0].x - own.x, owners[ni0].y - own.y) < 12) sp.lead = true;
      }
    }
    var found = search();
    if (!found && sp.kind === "theta") {
      sp.free = true;
      found = search();
    }
    if (!found) found = searchWide();
    if (!found) {
      sp.free = true;
      found = searchWide();
    }
    if (!found) {
      sp.free = true;
      found = searchDense();
    }
    if (!found && sp.kind === "theta" && !sp.flat && Math.abs(sp.da) < 0.55) {
      sp.allowOpp = true;
      sp.free = true;
      found = search() || searchDense();
    }
    if (!found) {
      var gx, gy, grid = [];
      for (gy = 10; gy <= H - 10; gy += 6) for (gx = 10; gx <= W - 10; gx += 6) grid.push({ x: gx, y: gy, a: "middle" });
      found = tryList(grid, false) || tryList(grid, true);
    }
    if (!found) {
      var best = null, bi, bgrid = [], bx, by, bdx, bdy;
      for (by = 10; by <= H - 10; by += 4) for (bx = 10; bx <= W - 10; bx += 4) bgrid.push({ x: bx, y: by, a: "middle" });
      for (bi = 0; bi < bgrid.length; bi++) {
        n.setAttribute("x", bgrid[bi].x);
        n.setAttribute("y", bgrid[bi].y);
        n.setAttribute("text-anchor", "middle");
        var bbox = halo();
        if (bbox.x < 2 || bbox.y < 2 || bbox.x + bbox.w > W - 2 || bbox.y + bbox.h > H - 2) continue;
        var clear = true, ci;
        for (ci = 0; ci < discs.length; ci++) if (discHit(bbox, discs[ci], 0.2)) clear = false;
        for (ci = 0; ci < segs.length; ci++) if (boxSegHit(bbox, segs[ci], 0.15)) clear = false;
        for (ci = 0; ci < heads.length; ci++) if (boxPolyHit(bbox, heads[ci].pts, 0.15)) clear = false;
        for (ci = 0; ci < labBoxes.length; ci++) if (boxHit(bbox, labBoxes[ci], 0.2)) clear = false;
        if (!clear || !ok(bbox, true)) continue;
        bdx = distOwn(bbox.cx, bbox.cy, own);
        if (!best || bdx < best.d) best = { x: bgrid[bi].x, y: bgrid[bi].y, d: bdx, box: bbox };
      }
      if (best) {
        n.setAttribute("x", best.x);
        n.setAttribute("y", best.y);
        n.setAttribute("text-anchor", "middle");
        labBoxes.push(halo());
        sp.lx = best.x; sp.ly = best.y; sp.lead = true;
        found = true;
      } else {
        labBoxes.push(halo());
      }
    }
    if (sp.kind === "point" && sp.own && !sp.lead) {
      for (var ni = 0; ni < owners.length; ni++) {
        if (owners[ni].kind === "point" && owners[ni].t !== own.t && Math.hypot(owners[ni].x - own.x, owners[ni].y - own.y) < 12) sp.lead = true;
      }
    }
    if (sp.kind === "theta") {
      var tbox = n.getBBox();
      var tb = { x: tbox.x, y: tbox.y, w: tbox.width, h: tbox.height, cx: tbox.x + tbox.width / 2, cy: tbox.y + tbox.height / 2 };
      if (!sp.flat && (sp.lead || Math.hypot(tb.cx - sp.mid.x, tb.cy - sp.mid.y) > 14 || (Math.abs(sp.da) >= 0.55 && !inSector(tb.cx, tb.cy, sp.ox, sp.oy, sp.a0, sp.da)))) addLead(sp.mid.x, sp.mid.y, tb, "θ");
    } else if (sp.lead && sp.p) addLead(sp.p.x, sp.p.y, (function () { var b = n.getBBox(); return { x: b.x, y: b.y, w: b.width, h: b.height, cx: b.x + b.width / 2, cy: b.y + b.height / 2 }; })(), sp.t);
  }
  svg.setAttribute("viewBox", "0 0 " + W + " " + H);
  arrow(O, Xi, "#64748b", "ms-v3-axis", "i");
  arrow(O, Yj, "#64748b", "ms-v3-axis", "j");
  arrow(O, Zk, "#64748b", "ms-v3-axis", "k");
  axisTips = [Xi, Yj, Zk];
  var jobs = [
    { t: "O", color: "#0f172a", p: O, kind: "point", own: O, axis: true },
    { t: "i", color: "#334155", p: Xi, kind: "axis", own: Xi, axis: true, skipSeg: "i" },
    { t: "j", color: "#334155", p: Yj, kind: "axis", own: Yj, axis: true, skipSeg: "j" },
    { t: "k", color: "#334155", p: Zk, kind: "axis", own: Zk, axis: true, skipSeg: "k" }
  ];
  if (posLike) {
    var ab = svgEl("line", { x1: A.x, y1: A.y, x2: B.x, y2: B.y, stroke: "#2563eb", "stroke-width": "2.2", "stroke-linecap": "round" });
    ab.setAttribute("data-v3-seg", "AB");
    svg.appendChild(ab);
    segs.push({ x1: A.x, y1: A.y, x2: B.x, y2: B.y, key: "AB" });
    markPt(A, 4.2, "#1d4ed8", "A");
    markPt(B, 4.2, "#b45309", "B");
    markPt(M, 4, "#15803d", "M");
    jobs.push({ t: "A", color: "#1d4ed8", p: A, kind: "point", own: A, key: "A" });
    jobs.push({ t: "B", color: "#b45309", p: B, kind: "point", own: B, key: "B" });
    jobs.push({ t: "M", color: "#15803d", p: M, kind: "point", own: M, key: "M", seg: { x1: A.x, y1: A.y, x2: B.x, y2: B.y } });
    if (hasC) {
      markPt(C, 4, "#7c3aed", "C");
      jobs.push({ t: "C", color: "#7c3aed", p: C, kind: "point", own: C, key: "C" });
    }
  } else if (tri) {
    var oa = svgEl("line", { x1: O.x, y1: O.y, x2: A.x, y2: A.y, stroke: "#1d4ed8", "stroke-width": "2" });
    oa.setAttribute("data-v3-seg", "OA");
    svg.appendChild(oa);
    segs.push({ x1: O.x, y1: O.y, x2: A.x, y2: A.y, key: "OA" });
    var ob = svgEl("line", { x1: O.x, y1: O.y, x2: B.x, y2: B.y, stroke: "#b45309", "stroke-width": "2" });
    ob.setAttribute("data-v3-seg", "OB");
    svg.appendChild(ob);
    segs.push({ x1: O.x, y1: O.y, x2: B.x, y2: B.y, key: "OB" });
    var ab2 = svgEl("line", { x1: A.x, y1: A.y, x2: B.x, y2: B.y, stroke: "#15803d", "stroke-width": "2" });
    ab2.setAttribute("data-v3-seg", "AB");
    svg.appendChild(ab2);
    segs.push({ x1: A.x, y1: A.y, x2: B.x, y2: B.y, key: "AB" });
    markPt(A, 4, "#1d4ed8", "A");
    markPt(B, 4, "#b45309", "B");
    jobs.push({ t: "A", color: "#1d4ed8", p: A, kind: "point", own: A, key: "A" });
    jobs.push({ t: "B", color: "#b45309", p: B, kind: "point", own: B, key: "B" });
    var vAO = { x: O.x - A.x, y: O.y - A.y }, vAB = { x: B.x - A.x, y: B.y - A.y };
    var a1 = Math.atan2(vAO.y, vAO.x), a2 = Math.atan2(vAB.y, vAB.x), da = a2 - a1;
    while (da > Math.PI) da -= 2 * Math.PI;
    while (da < -Math.PI) da += 2 * Math.PI;
    var large = Math.abs(da) > Math.PI ? 1 : 0, sweep = da > 0 ? 1 : 0;
    var r = Math.min(28, 0.35 * Math.min(Math.hypot(O.x - A.x, O.y - A.y), Math.hypot(B.x - A.x, B.y - A.y)));
    var s1 = { x: A.x + Math.cos(a1) * r, y: A.y + Math.sin(a1) * r };
    var s2 = { x: A.x + Math.cos(a2) * r, y: A.y + Math.sin(a2) * r };
    var arcT = svgEl("path", { d: "M " + s1.x + " " + s1.y + " A " + r + " " + r + " 0 " + large + " " + sweep + " " + s2.x + " " + s2.y, fill: "none", stroke: "#7c3aed", "stroke-width": "1.6" });
    arcT.setAttribute("data-v3-arc", "1");
    svg.appendChild(arcT);
    for (var ti = 0; ti < 32; ti++) {
      var ta0 = a1 + da * ti / 32, ta1 = a1 + da * (ti + 1) / 32;
      segs.push({ x1: A.x + Math.cos(ta0) * r, y1: A.y + Math.sin(ta0) * r, x2: A.x + Math.cos(ta1) * r, y2: A.y + Math.sin(ta1) * r, key: "arc" });
    }
    jobs.push({ t: "θ", color: "#7c3aed", p: { x: A.x + Math.cos(a1 + da / 2) * (r + 10), y: A.y + Math.sin(a1 + da / 2) * (r + 10) }, kind: "theta", key: "θ", ox: A.x, oy: A.y, bis: a1 + da / 2, arcR: r, a0: a1, da: da, mid: { x: A.x + Math.cos(a1 + da / 2) * r, y: A.y + Math.sin(a1 + da / 2) * r }, sides: [{ x1: A.x, y1: A.y, x2: O.x, y2: O.y }, { x1: A.x, y1: A.y, x2: B.x, y2: B.y }] });
  } else {
    var vtA = mag2(ax, ay, az), vtB = mode !== "mag" && mode !== "magUnknown" && mag2(bx, by, bz);
    var labA = mode === "mag" || mode === "magUnknown" ? "v" : "a";
    if (vtA) {
      arrow(O, A, "#1d4ed8", "", "a");
      jobs.push({ t: labA, color: "#1d4ed8", p: { x: (O.x + A.x) / 2, y: (O.y + A.y) / 2 }, kind: "vec", key: labA, seg: { x1: O.x, y1: O.y, x2: A.x, y2: A.y } });
    }
    if (vtB) {
      arrow(O, B, "#b45309", "", "b");
      jobs.push({ t: "b", color: "#b45309", p: { x: (O.x + B.x) / 2, y: (O.y + B.y) / 2 }, kind: "vec", key: "b", seg: { x1: O.x, y1: O.y, x2: B.x, y2: B.y } });
    }
    if ((tab === "dot" || mode === "dot" || mode === "perp") && vtA && vtB) {
      var aa = Math.atan2(A.y - O.y, A.x - O.x), bb = Math.atan2(B.y - O.y, B.x - O.x), dd = bb - aa;
      while (dd > Math.PI) dd -= 2 * Math.PI;
      while (dd < -Math.PI) dd += 2 * Math.PI;
      if (Math.hypot(ay * bz - az * by, az * bx - ax * bz, ax * by - ay * bx) < 1e-6) {
        svg.setAttribute("data-v3-flat", "1");
        jobs.push({ t: "θ", color: "#7c3aed", p: { x: O.x, y: O.y }, kind: "theta", key: "θ", ox: O.x, oy: O.y, bis: aa + Math.PI / 2, arcR: 0, a0: aa, da: dd, mid: { x: O.x, y: O.y }, flat: true, para: ax * bx + ay * by + az * bz > 0, free: true, sides: [{ x1: O.x, y1: O.y, x2: A.x, y2: A.y }, { x1: O.x, y1: O.y, x2: B.x, y2: B.y }] });
      } else {
        var rr = Math.min(28, 0.35 * Math.min(Math.hypot(A.x - O.x, A.y - O.y), Math.hypot(B.x - O.x, B.y - O.y))), lg = Math.abs(dd) > Math.PI ? 1 : 0, sw = dd > 0 ? 1 : 0;
        var p1 = { x: O.x + Math.cos(aa) * rr, y: O.y + Math.sin(aa) * rr };
        var p2 = { x: O.x + Math.cos(bb) * rr, y: O.y + Math.sin(bb) * rr };
        var arcD = svgEl("path", { d: "M " + p1.x + " " + p1.y + " A " + rr + " " + rr + " 0 " + lg + " " + sw + " " + p2.x + " " + p2.y, fill: "none", stroke: "#7c3aed", "stroke-width": "1.6" });
        arcD.setAttribute("data-v3-arc", "1");
        svg.appendChild(arcD);
        for (var diA = 0; diA < 32; diA++) {
          var da0 = aa + dd * diA / 32, da1 = aa + dd * (diA + 1) / 32;
          segs.push({ x1: O.x + Math.cos(da0) * rr, y1: O.y + Math.sin(da0) * rr, x2: O.x + Math.cos(da1) * rr, y2: O.y + Math.sin(da1) * rr, key: "arc" });
        }
        jobs.push({ t: "θ", color: "#7c3aed", p: { x: O.x + Math.cos(aa + dd / 2) * (rr + 10), y: O.y + Math.sin(aa + dd / 2) * (rr + 10) }, kind: "theta", key: "θ", ox: O.x, oy: O.y, bis: aa + dd / 2, arcR: rr, a0: aa, da: dd, mid: { x: O.x + Math.cos(aa + dd / 2) * rr, y: O.y + Math.sin(aa + dd / 2) * rr }, sides: [{ x1: O.x, y1: O.y, x2: A.x, y2: A.y }, { x1: O.x, y1: O.y, x2: B.x, y2: B.y }] });
      }
    }
  }
  owners = [{ kind: "point", t: "O", x: O.x, y: O.y }, { kind: "axis", t: "i", x: Xi.x, y: Xi.y, x1: O.x, y1: O.y, x2: Xi.x, y2: Xi.y }, { kind: "axis", t: "j", x: Yj.x, y: Yj.y, x1: O.x, y1: O.y, x2: Yj.x, y2: Yj.y }, { kind: "axis", t: "k", x: Zk.x, y: Zk.y, x1: O.x, y1: O.y, x2: Zk.x, y2: Zk.y }];
  jobs.forEach(function (j) {
    if (j.kind === "theta") {
      j.owner = { kind: "theta", t: "θ", x: j.mid.x, y: j.mid.y, sides: j.sides };
      owners.push(j.owner);
    } else if (j.kind === "vec") {
      j.owner = { kind: "vec", t: j.key || j.t, x1: j.seg.x1, y1: j.seg.y1, x2: j.seg.x2, y2: j.seg.y2 };
      owners.push(j.owner);
    } else if (j.kind === "axis") {
      j.owner = owners.filter(function (o) { return o.t === j.t; })[0];
    } else if (j.t === "O") {
      j.owner = owners[0];
    } else if (j.own) {
      j.owner = { kind: "point", t: j.t, x: j.own.x, y: j.own.y };
      owners.push(j.owner);
    }
  });
  var ji, ordered = jobs.filter(function (j) { return j.kind === "theta"; }).concat(jobs.filter(function (j) { return j.kind === "vec"; })).concat(jobs.filter(function (j) { return j.kind === "point" && j.t !== "O"; })).concat(jobs.filter(function (j) { return j.kind === "axis"; })).concat(jobs.filter(function (j) { return j.t === "O"; }));
  for (ji = 0; ji < ordered.length; ji++) placeLab(ordered[ji]);
  svg.setAttribute("viewBox", "0 0 " + W + " " + H);
  svg.setAttribute("aria-label", captionOf(spec, m) || "3D vector sketch");
}

function mount(host) {
  var sec = sectionId(host) || "P23-9.1";
  var list = PRESETS[sec] || PRESETS["P23-9.1"];
  var startTab = startTabOf(sec);
  var slots = { comp: blank("comp"), pos: blank("pos"), dot: blank("dot") };
  var state = { tab: startTab };
  function cur() { return slots[state.tab] || slots.comp; }
  host.classList.add("ms-ch6");
  host.tabIndex = 0;
  var head = el("p", "ms-ch6-h", "Vectors in three dimensions");
  var tabs = el("div", "ms-ch6-seg");
  tabs.setAttribute("role", "group");
  tabs.setAttribute("aria-label", "Tab");
  var tabBtns = TABS.map(function (t) {
    var b = btn(t.label, function () { state.tab = t.id; render(); }, t.label);
    tabs.appendChild(b);
    return b;
  });
  var pres = el("div", "ms-v3-pres");
  pres.setAttribute("role", "group");
  pres.setAttribute("aria-label", "Examples");
  var preBtns = list.map(function (p) {
    var b = btn("", function () { apply(p); }, p.label);
    b.className = "ms-v3-pre";
    b.appendChild(el("span", "ms-v3-pname", p.label));
    b.appendChild(el("span", "ms-v3-psrc", "Source: " + p.src));
    pres.appendChild(b);
    return b;
  });
  var editedLab = el("span", "ms-v3-edited", "edited");
  var reset = btn("Reset to example", function () { if (cur().example) apply(cur().example); }, "Reset to example");
  reset.className = "ms-v3-reset";
  var src = el("p", "ms-v3-src", "");
  var quote = el("div", "ms-ml ms-v3-quote", "");
  var err = el("p", "ms-ch6-err", "");
  var paneA = el("div", "ms-v3-vec");
  var paneB = el("div", "ms-v3-vec");
  paneA.appendChild(el("span", "ms-v3-vlab", "Vector a / v"));
  paneB.appendChild(el("span", "ms-v3-vlab", "Vector b"));
  function markCustom() {
    var slot = cur();
    slot.locked = false;
    slot.edited = true;
    slot.src = "Custom";
    slot.quote = "";
    slot.method = null;
    slot.mode = slot.family;
    slot.example = null;
  }
  var fA = [
    field("i", "a i", function (inp) { cur().ax = inp.value; markCustom(); render(); }),
    field("j", "a j", function (inp) { cur().ay = inp.value; markCustom(); render(); }),
    field("k", "a k", function (inp) { cur().az = inp.value; markCustom(); render(); })
  ];
  var fB = [
    field("i", "b i", function (inp) { cur().bx = inp.value; markCustom(); render(); }),
    field("j", "b j", function (inp) { cur().by = inp.value; markCustom(); render(); }),
    field("k", "b k", function (inp) { cur().bz = inp.value; markCustom(); render(); })
  ];
  fA.forEach(function (n) { paneA.appendChild(n); });
  fB.forEach(function (n) { paneB.appendChild(n); });
  var stage = el("div", "ms-v3-stage");
  var svg = svgEl("svg", { class: "ms-v3-svg", viewBox: "0 0 320 210", role: "img", "aria-label": "3D vector sketch" });
  stage.appendChild(svg);
  var note = el("p", "ms-v3-note", "");
  var formula = el("div", "ms-ml ms-v3-method");
  formula.setAttribute("aria-live", "polite");
  var sum = el("div", "ms-ml ms-v3-sum", "");
  var qs = el("details", "ms-v3-qs");
  var ctl = el("div", "ms-v3-ctl");
  [pres, editedLab, reset, src, quote, paneA, paneB, err].forEach(function (n) { ctl.appendChild(n); });
  host.appendChild(head);
  host.appendChild(tabs);
  host.appendChild(ctl);
  host.appendChild(stage);
  host.appendChild(note);
  host.appendChild(formula);
  host.appendChild(sum);
  host.appendChild(qs);

  function specNow() {
    var s = cur();
    return {
      id: s.id, tab: state.tab, family: s.family, mode: s.edited ? s.family : (s.mode || s.family),
      locked: s.locked, edited: s.edited, method: s.edited ? null : s.method,
      goal: s.edited ? "" : (s.goal || ""),
      ax: s.ax, ay: s.ay, az: s.az, bx: s.bx, by: s.by, bz: s.bz,
      k: s.k, p: s.p, t: s.t, unknown: s.unknown
    };
  }
  function fillSlot(slot, p) {
    slot.tab = p.tab || slot.tab;
    slot.id = p.id || "";
    slot.family = p.family || (slot.tab === "pos" ? "pos" : slot.tab === "dot" ? "dot" : "mag");
    slot.mode = p.mode || slot.family;
    slot.goal = p.goal || "";
    slot.locked = !!p.locked;
    slot.src = p.src || "";
    slot.quote = p.text || "";
    slot.example = p;
    slot.edited = false;
    slot.method = p.method || null;
    slot.k = p.k;
    slot.p = p.p;
    slot.t = p.t;
    slot.unknown = p.unknown;
    if (p.ax != null || p.a1 != null || p.a != null) slot.ax = String(p.ax != null ? p.ax : p.a1 != null ? p.a1 : p.a);
    if (p.ay != null || p.a2 != null || (p.b != null && p.a != null && p.c != null && p.tab === "comp")) slot.ay = String(p.ay != null ? p.ay : p.a2 != null ? p.a2 : p.b);
    if (p.az != null || p.a3 != null || p.c != null) slot.az = String(p.az != null ? p.az : p.a3 != null ? p.a3 : p.c);
    if (p.mode === "magUnknown") {
      slot.ax = String(p.t != null ? p.t : p.ax);
      slot.ay = String(p.a != null && p.ay == null ? p.a : p.ay);
      slot.az = String(p.b != null && p.az == null ? p.b : p.az);
    }
    if (p.bx != null || p.b1 != null) slot.bx = String(p.bx != null ? p.bx : p.b1);
    if (p.by != null || p.b2 != null) slot.by = String(p.by != null ? p.by : p.b2);
    if (p.bz != null || p.b3 != null) slot.bz = String(p.bz != null ? p.bz : p.b3);
  }
  function apply(p) {
    state.tab = p.tab || startTab;
    fillSlot(slots[state.tab], p);
    render();
  }
  function sumRows(m, spec) { return summaryLines(m, spec); }
  var laying = false, lastW = 0, lastSvgW = 0;
  function render() {
    TABS.forEach(function (t, i) {
      tabBtns[i].setAttribute("aria-pressed", state.tab === t.id ? "true" : "false");
    });
    var slot = cur(), spec = specNow(), m = solve(spec);
    var two = spec.mode !== "mag" && spec.mode !== "magUnknown";
    paneB.hidden = !two;
    paneA.querySelector(".ms-v3-vlab").textContent = two ? (state.tab === "pos" ? "Position vector of A" : "Vector a") : "Vector v";
    paneB.querySelector(".ms-v3-vlab").textContent = state.tab === "pos" ? "Position vector of B" : "Vector b";
    var ro = !!slot.locked;
    fA.concat(fB).forEach(function (w) { w._inp.disabled = ro; });
    preBtns.forEach(function (b, i) {
      b.setAttribute("aria-pressed", !slot.edited && slot.example === list[i] ? "true" : "false");
    });
    reset.hidden = !slot.edited;
    editedLab.hidden = !slot.edited;
    src.textContent = slot.src ? "Source: " + slot.src : "";
    var qLines = slot.quote ? quoteToLines(slot.quote) : [];
    quote.hidden = !qLines.length;
    quote.setAttribute("data-method", qLines.join("|"));
    quote.setAttribute("data-laid", qLines.length ? "0" : "1");
    quote._meth = qLines;
    setIfFree(fA[0]._inp, slot.ax);
    setIfFree(fA[1]._inp, slot.ay);
    setIfFree(fA[2]._inp, slot.az);
    setIfFree(fB[0]._inp, slot.bx);
    setIfFree(fB[1]._inp, slot.by);
    setIfFree(fB[2]._inp, slot.bz);
    err.textContent = m.error || "";
    err.hidden = !m.error;
    note.textContent = captionOf(spec, m);
    if (note.textContent.indexOf("\\") >= 0) jax(note);
    var meth = (m && m.method) || [];
    formula.setAttribute("data-method", meth.join("|"));
    formula.setAttribute("data-laid", "0");
    formula._meth = meth;
    var rows = sumRows(m, spec);
    sum.setAttribute("data-method", rows.join("|"));
    sum.setAttribute("data-laid", "0");
    sum._meth = rows;
    laying = true;
    var qP = qLines.length ? layoutQuote(quote, qLines) : Promise.resolve();
    qP.then(function () { return layoutBox(formula, meth); }).then(function () {
      return layoutBox(sum, rows);
    }).then(function () {
      laying = false;
      lastW = Math.round(host.getBoundingClientRect().width);
      host.setAttribute("data-laid-present", host.getAttribute("data-present") || "0");
      fitMath(host);
    }, function () { laying = false; });
    drawSketch(svg, spec, m);
    lastSvgW = Math.round(svg.getBoundingClientRect().width);
    host.setAttribute("data-ready", "1");
    host.setAttribute("data-tab", state.tab);
    host.setAttribute("data-mode", spec.mode || "");
    host.setAttribute("data-family", spec.family || "");
    host.setAttribute("data-source", slot.src || "");
    host.setAttribute("data-edited", slot.edited ? "1" : "0");
    host.setAttribute("data-readonly", spec.locked ? "1" : "0");
    host.setAttribute("data-answer", m && m.answer != null ? String(m.answer) : "");
    host.setAttribute("data-exact", m && m.exact ? String(m.exact) : "");
    host.setAttribute("data-sf", m && m.sf ? m.sf : "");
    host.setAttribute("data-ax", String(slot.ax == null ? "" : slot.ax));
    host.setAttribute("data-ay", String(slot.ay == null ? "" : slot.ay));
    host.setAttribute("data-az", String(slot.az == null ? "" : slot.az));
    host.setAttribute("data-bx", String(slot.bx == null ? "" : slot.bx));
    host.setAttribute("data-by", String(slot.by == null ? "" : slot.by));
    host.setAttribute("data-bz", String(slot.bz == null ? "" : slot.bz));
    host.setAttribute("data-a", String(slot.ax == null ? "" : slot.ax));
    host.setAttribute("data-b", String(slot.ay == null ? "" : slot.ay));
    host.setAttribute("data-c", String(slot.az == null ? "" : slot.az));
    host.setAttribute("data-k", slot.k != null ? String(slot.k) : (m && m.k != null ? String(m.k) : ""));
    host.setAttribute("data-p", slot.p != null ? String(slot.p) : (m && m.p != null ? String(m.p) : ""));
    host.setAttribute("data-t", slot.t != null ? String(slot.t) : "");
    host.setAttribute("data-dot", m && m.dot != null ? String(m.dot) : "");
    host.setAttribute("data-angle", m && m.angleSf ? m.angleSf : "");
    host.setAttribute("data-mag", m && m.magTex ? m.magTex : "");
    host.setAttribute("data-note", m && m.note ? m.note : "");
    host.setAttribute("data-caption", note.textContent || "");
    host.setAttribute("data-quote", slot.quote || "");
    host.setAttribute("data-err", m.error || "");
  }
    function refit() {
    fitMath(host);
    var w = Math.round(host.getBoundingClientRect().width);
    var sw = Math.round(svg.getBoundingClientRect().width);
    if (sw && sw !== lastSvgW) {
      lastSvgW = sw;
      drawSketch(svg, specNow(), solve(specNow()));
    }
    if (laying || !formula._meth) return;
    if (w === lastW && host.getAttribute("data-present") === (host.getAttribute("data-laid-present") || "0")) return;
    lastW = w;
    host.setAttribute("data-laid-present", host.getAttribute("data-present") || "0");
    laying = true;
    formula.setAttribute("data-laid", "0");
    sum.setAttribute("data-laid", "0");
    if (quote._meth && quote._meth.length) quote.setAttribute("data-laid", "0");
    var qP = quote._meth && quote._meth.length ? layoutQuote(quote, quote._meth) : Promise.resolve();
    qP.then(function () { return layoutBox(formula, formula._meth); }).then(function () {
      return layoutBox(sum, sum._meth || []);
    }).then(function () {
      laying = false;
      fitMath(host);
      if (note.textContent.indexOf("\\") >= 0) jax(note);
    }, function () { laying = false; });
  }
  TABS.forEach(function (t) {
    if (t.id === startTab) return;
    var seed = seedFor(t.id);
    if (seed) fillSlot(slots[t.id], seed);
  });
  apply(list[0]);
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
  if (W.kinds.__vectors3d) { if (W.scan) W.scan(root.document); return; }
  W.kinds.__vectors3d = true;
  W.kinds["vectors-3d"] = function (node) {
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
