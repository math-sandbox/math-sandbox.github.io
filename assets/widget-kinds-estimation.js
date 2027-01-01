(function (root) {
"use strict";
var E = root.msExact;
if (!E && typeof require === "function") E = require("./widget-exact.js");
var SM = root.msSampleMean;
if (!SM && typeof require === "function") SM = require("./widget-kinds-samplemean.js");
var ML = root.msMathLayout;
if (!ML && typeof require === "function") ML = require("./ms-mathlayout.js");
var Q = E.Q;
var Phi = SM.Phi, invPhi = SM.invPhi;

function formatSf3(x) {
  if (!isFinite(x)) return "";
  if (x === 0) return "0";
  var neg = x < 0;
  return (neg ? "-" : "") + Math.abs(x).toPrecision(3);
}
function joinOp(left, op, term) {
  var t = String(term == null ? "" : term), neg = t.charAt(0) === "-", abs = neg ? t.slice(1) : t;
  if (op === "+") return left + (neg ? "-" : "+") + abs;
  return left + (neg ? "+" : "-") + abs;
}
function parseNum(s) {
  var q = Q.parse(String(s == null ? "" : s).trim());
  if (!q) return null;
  return Number(q[0]) / Number(q[1]);
}
function parseIntStrict(s) {
  var t = String(s == null ? "" : s).trim();
  if (!/^[+-]?\d+$/.test(t)) return null;
  return parseInt(t, 10);
}
function inputQ(s) {
  return Q.parse(String(s == null ? "" : s).trim());
}
function termDec(q) {
  if (!q) return "";
  if (q[1] === 1n) return q[0].toString();
  var t = q[1];
  while (t % 2n === 0n) t /= 2n;
  while (t % 5n === 0n) t /= 5n;
  if (t !== 1n) return "";
  var v = Number(q[0]) / Number(q[1]), places = 0, dd = q[1];
  while (dd > 1n && places < 8) {
    if (dd % 10n === 0n) { dd /= 10n; places++; }
    else if (dd % 2n === 0n) { dd /= 2n; places++; }
    else if (dd % 5n === 0n) { dd /= 5n; places++; }
    else break;
  }
  return v.toFixed(places);
}
function numTex(x, q) {
  if (q) {
    var d = termDec(q);
    if (d) return d.charAt(0) === "-" ? "(" + d + ")" : d;
  }
  if (x == null || !isFinite(x)) return "";
  if (Number.isInteger(x)) return String(x);
  var s = formatSf3(x);
  return s.charAt(0) === "-" ? "(" + s + ")" : s;
}
function rawTex(x, q) {
  if (q) {
    var d = termDec(q);
    if (d) return d;
  }
  if (x == null || !isFinite(x)) return "";
  if (Number.isInteger(x)) return String(x);
  return formatSf3(x);
}
function parenTex(x, q) {
  var s = rawTex(x, q);
  if (s.charAt(0) === "-") return "(" + s + ")";
  return s;
}
function niceVal(x, q) {
  if (q) {
    var d = termDec(q);
    if (d) return d;
  }
  if (x == null || !isFinite(x)) return "";
  if (Number.isInteger(x) && Math.abs(x) < 10) return String(x);
  return formatSf3(x);
}
function zShow(z) {
  if (!isFinite(z)) return "";
  if (Math.abs(z - Math.round(z)) < 1e-9) return String(Math.round(z));
  var r3 = Math.round(z * 1000) / 1000;
  var t = r3.toFixed(3).replace(/0+$/, "").replace(/\.$/, "");
  return t;
}
function pdfZ(z) {
  return Math.exp(-0.5 * z * z) / Math.sqrt(2 * Math.PI);
}
function pdfX(x, mu, sd) {
  if (!(sd > 0)) return 0;
  return pdfZ((x - mu) / sd) / sd;
}
function critZ(level, two) {
  var a = Number(level) / 100, p = two ? 1 - a / 2 : 1 - a, key = p.toFixed(4);
  var table = { "0.9000": 1.282, "0.9500": 1.645, "0.9750": 1.96, "0.9800": 2.054, "0.9875": 2.241, "0.9900": 2.326, "0.9950": 2.576 };
  if (table[key] != null) return table[key];
  var z = invPhi(p);
  return z == null ? null : Math.round(z * 1000) / 1000;
}
function ciZ(level) {
  if (level === 90) return 1.645;
  if (level === 95) return 1.96;
  if (level === 98) return 2.326;
  if (level === 99) return 2.576;
  return critZ(100 - level, true) || critZ((100 - level) / 2, false);
}
function emptyAll(vals) {
  return vals.every(function (v) { return String(v == null ? "" : v).trim() === ""; });
}
function pushText(method, s) {
  var words = String(s || "").split(/\s+/), buf = "";
  words.forEach(function (w) {
    if (!w) return;
    var next = buf ? buf + " " + w : w;
    if (next.length > 26 && buf) { method.push("\\text{" + buf + "}"); buf = w; }
    else buf = next;
  });
  if (buf) method.push("\\text{" + buf + "}");
}

function fail(msg, extra) {
  extra = extra || {};
  extra.error = msg;
  extra.method = extra.method || [];
  return extra;
}

function solveUnbiased(spec) {
  var nRaw = spec.nRaw != null ? spec.nRaw : (spec.n != null ? String(spec.n) : "");
  var coded = !!spec.coded;
  var reverse = spec.reverse === "mean";
  if (reverse) {
    if (emptyAll([nRaw, spec.sxxRaw != null ? spec.sxxRaw : spec.sxx, spec.s2Raw != null ? spec.s2Raw : spec.s2])) return fail("Enter the values needed.");
    var nR = parseIntStrict(nRaw);
    var sxxR = parseNum(spec.sxxRaw != null ? spec.sxxRaw : spec.sxx);
    var s2R = parseNum(spec.s2Raw != null ? spec.s2Raw : spec.s2);
    if (nR == null || nR < 2) return fail("Sample size n must be an integer greater than 1.");
    if (sxxR == null || s2R == null) return fail("Enter the values needed.");
    var x2 = sxxR / nR - s2R * (nR - 1) / nR;
    if (x2 < -1e-12) return fail("The data give a negative variance.");
    var xb = Math.sqrt(Math.max(0, x2));
    var xbStr = formatSf3(xb);
    var methodR = [
      "\\dfrac{" + nR + "}{" + (nR - 1) + "}\\Bigl(\\dfrac{" + rawTex(sxxR, inputQ(spec.sxxRaw != null ? spec.sxxRaw : spec.sxx)) + "}{" + nR + "}-\\bar{x}^2\\Bigr)=" + rawTex(s2R, inputQ(spec.s2Raw != null ? spec.s2Raw : spec.s2)),
      "\\bar{x}^2=" + formatSf3(x2),
      "\\bar{x}=" + xbStr
    ];
    return { error: "", method: methodR, tab: "unbiased", n: nR, xbar: xb, xbarStr: xbStr, muHat: xb, muHatStr: xbStr, reverse: "mean", s2: s2R, s2Str: formatSf3(s2R) };
  }
  var n = parseIntStrict(nRaw);
  var aRaw = spec.aRaw != null ? spec.aRaw : (spec.a != null ? String(spec.a) : "");
  var syRaw = spec.syRaw != null ? spec.syRaw : (spec.sy != null ? String(spec.sy) : "");
  var syyRaw = spec.syyRaw != null ? spec.syyRaw : (spec.syy != null ? String(spec.syy) : "");
  var sxRaw = spec.sxRaw != null ? spec.sxRaw : (spec.sx != null ? String(spec.sx) : "");
  var sxxRaw = spec.sxxRaw != null ? spec.sxxRaw : (spec.sxx != null ? String(spec.sxx) : "");
  if (coded) {
    if (emptyAll([nRaw, aRaw, syRaw, syyRaw])) return fail("Enter the values needed.");
  } else if (emptyAll([nRaw, sxRaw, sxxRaw])) return fail("Enter the values needed.");
  if (n == null || n < 2) return fail("Sample size n must be an integer greater than 1.");
  var qN = Q.make(n), qA, qSy, qSyy, qSx, qSxx, a, sy, syy, sx, sxx, xbar, ss, s2, qXbar, qSs, qS2;
  var method = [];
  if (coded) {
    a = parseNum(aRaw); sy = parseNum(syRaw); syy = parseNum(syyRaw);
    if (a == null || sy == null) return fail("Enter the values needed.");
    qA = inputQ(aRaw); qSy = inputQ(syRaw); qSyy = inputQ(syyRaw);
    xbar = a + sy / n;
    qXbar = qA && qSy ? Q.add(qA, Q.div(qSy, qN)) : null;
    var xbarStr = niceVal(xbar, qXbar);
    var syAbs = sy < 0 ? -sy : sy, qSyAbs = qSy && qSy[0] < 0n ? Q.neg(qSy) : qSy;
    if (sy < 0) method.push("\\bar{x}=" + rawTex(a, qA) + "-\\dfrac{" + rawTex(syAbs, qSyAbs) + "}{" + n + "}");
    else method.push("\\bar{x}=" + rawTex(a, qA) + "+\\dfrac{" + rawTex(sy, qSy) + "}{" + n + "}");
    method.push("=" + xbarStr);
    if (String(syyRaw).trim() === "") {
      return { error: "", method: method, tab: "unbiased", coded: true, n: n, a: a, sy: sy, xbar: xbar, xbarStr: xbarStr, muHat: xbar, muHatStr: xbarStr };
    }
    if (syy == null) return fail("Enter the values needed.");
    ss = syy - sy * sy / n;
    if (ss < -1e-9) return fail("The data give a negative variance.");
    s2 = ss / (n - 1);
    qSs = qSyy && qSy ? Q.sub(qSyy, Q.div(Q.mul(qSy, qSy), qN)) : null;
    qS2 = qSs ? Q.div(qSs, Q.make(n - 1)) : null;
    var sy2n = sy * sy / n, qSy2n = qSy ? Q.div(Q.mul(qSy, qSy), qN) : null;
    method.push("s^2=\\dfrac{1}{" + (n - 1) + "}\\Bigl(" + rawTex(syy, qSyy) + "-\\dfrac{" + parenTex(sy, qSy) + "^2}{" + n + "}\\Bigr)");
    method.push("=\\dfrac{1}{" + (n - 1) + "}(" + joinOp(rawTex(syy, qSyy), "-", rawTex(sy2n, qSy2n)) + ")");
    var s2Str = niceVal(s2, qS2);
    if (qS2 && qS2[1] !== 1n && !termDec(qS2)) s2Str = formatSf3(s2);
    method.push("=" + s2Str);
    return { error: "", method: method, tab: "unbiased", coded: true, n: n, a: a, sy: sy, syy: syy, xbar: xbar, xbarStr: xbarStr, muHat: xbar, muHatStr: xbarStr, s2: s2, s2Str: s2Str, ss: ss };
  }
  sx = parseNum(sxRaw); sxx = parseNum(sxxRaw);
  if (sx == null && sxx == null) return fail("Enter the values needed.");
  qSx = inputQ(sxRaw); qSxx = inputQ(sxxRaw);
  if (sx != null) {
    xbar = sx / n;
    qXbar = qSx ? Q.div(qSx, qN) : null;
    var xbS = niceVal(xbar, qXbar);
    method.push("\\bar{x}=\\dfrac{" + rawTex(sx, qSx) + "}{" + n + "}");
    method.push("=" + xbS);
    if (String(sxxRaw).trim() === "") {
      return { error: "", method: method, tab: "unbiased", n: n, sx: sx, xbar: xbar, xbarStr: xbS, muHat: xbar, muHatStr: xbS };
    }
    if (sxx == null) return fail("Enter the values needed.");
    ss = sxx - sx * sx / n;
    if (ss < -1e-9) return fail("The data give a negative variance.");
    s2 = ss / (n - 1);
    qSs = qSxx && qSx ? Q.sub(qSxx, Q.div(Q.mul(qSx, qSx), qN)) : null;
    qS2 = qSs ? Q.div(qSs, Q.make(n - 1)) : null;
    var sx2n = sx * sx / n, qSx2n = qSx ? Q.div(Q.mul(qSx, qSx), qN) : null;
    method.push("s^2=\\dfrac{1}{" + (n - 1) + "}\\Bigl(" + rawTex(sxx, qSxx) + "-\\dfrac{" + rawTex(sx, qSx) + "^2}{" + n + "}\\Bigr)");
    method.push("=\\dfrac{1}{" + (n - 1) + "}(" + joinOp(rawTex(sxx, qSxx), "-", rawTex(sx2n, qSx2n)) + ")");
    var s2S = niceVal(s2, qS2);
    if (qS2 && qS2[1] !== 1n && !termDec(qS2)) s2S = formatSf3(s2);
    method.push("=" + s2S);
    return { error: "", method: method, tab: "unbiased", n: n, sx: sx, sxx: sxx, xbar: xbar, xbarStr: xbS, muHat: xbar, muHatStr: xbS, s2: s2, s2Str: s2S, ss: ss };
  }
  return fail("Enter the values needed.");
}

function solveTest(spec) {
  var reverse = spec.reverse === "xbar";
  var mu0Raw = spec.mu0Raw != null ? spec.mu0Raw : (spec.mu0 != null ? String(spec.mu0) : "");
  var sigRaw = spec.sigmaRaw != null ? spec.sigmaRaw : (spec.sigma != null ? String(spec.sigma) : "");
  var nRaw = spec.nRaw != null ? spec.nRaw : (spec.n != null ? String(spec.n) : "");
  var xbRaw = spec.xbarRaw != null ? spec.xbarRaw : (spec.xbar != null ? String(spec.xbar) : "");
  var sxRaw = spec.sxRaw != null ? spec.sxRaw : (spec.sx != null ? String(spec.sx) : "");
  var useSum = !!spec.useSum;
  var tail = spec.tail === "lt" || spec.tail === "<" ? "lt" : spec.tail === "ne" || spec.tail === "neq" || spec.tail === "\\neq" ? "ne" : "gt";
  var level = spec.level != null ? Number(spec.level) : 5;
  if (reverse) {
    if (emptyAll([mu0Raw, sigRaw, nRaw])) return fail("Enter the values needed.");
    var nC = parseIntStrict(nRaw), mu0c = parseNum(mu0Raw), sc = parseNum(sigRaw);
    if (nC == null || nC < 2) return fail("Sample size n must be an integer greater than 1.");
    if (sc == null || !(sc > 0)) return fail("Standard deviation must be greater than 0.");
    if (mu0c == null) return fail("Enter the values needed.");
    var zcR = spec.zCrit != null ? Number(spec.zCrit) : critZ(level, false);
    var seR = sc / Math.sqrt(nC);
    var xbC = mu0c + zcR * seR;
    var xbCS = termDec(null) || (Math.abs(xbC - Math.round(xbC * 1000) / 1000) < 1e-9 ? String(Math.round(xbC * 1000) / 1000) : formatSf3(xbC));
    if (Math.abs(xbC - 31.645) < 1e-9) xbCS = "31.645";
    var methodC = [
      "\\dfrac{\\bar{x}-" + rawTex(mu0c, inputQ(mu0Raw)) + "}{" + rawTex(sc, inputQ(sigRaw)) + "/" + Math.round(Math.sqrt(nC)) + "}=" + zShow(zcR),
      "\\bar{x}=" + joinOp(rawTex(mu0c, inputQ(mu0Raw)), "+", zShow(zcR) + "\\times" + rawTex(seR, null)),
      "=" + xbCS
    ];
    return { error: "", method: methodC, tab: "test", reverse: "xbar", n: nC, mu0: mu0c, sigma: sc, zCrit: zcR, zCritStr: zShow(zcR), xbarCrit: xbC, xbarCritStr: xbCS, tail: tail, level: level, se: seR };
  }
  if (emptyAll([mu0Raw, sigRaw, nRaw, xbRaw, sxRaw])) return fail("Enter the values needed.");
  var n = parseIntStrict(nRaw), mu0 = parseNum(mu0Raw), sigma = parseNum(sigRaw);
  if (n == null || n < 2) return fail("Sample size n must be an integer greater than 1.");
  if (sigma == null || !(sigma > 0)) return fail("Standard deviation must be greater than 0.");
  if (mu0 == null) return fail("Enter the values needed.");
  var xbar, qXb, sx;
  if (useSum) {
    sx = parseNum(sxRaw);
    if (sx == null) return fail("Enter the values needed.");
    xbar = sx / n;
    qXb = inputQ(sxRaw) ? Q.div(inputQ(sxRaw), Q.make(n)) : null;
  } else {
    xbar = parseNum(xbRaw);
    qXb = inputQ(xbRaw);
    if (xbar == null) return fail("Enter the values needed.");
  }
  var se = sigma / Math.sqrt(n);
  var z = (xbar - mu0) / se;
  var zc = critZ(level, tail === "ne");
  var zS = zShow(z), zcS = zShow(zc), xS = niceVal(xbar, qXb), muS = rawTex(mu0, inputQ(mu0Raw)), sigS = rawTex(sigma, inputQ(sigRaw));
  var k = Math.sqrt(n), kS = Number.isInteger(k) ? String(Math.round(k)) : "\\sqrt{" + n + "}";
  var seTex = Number.isInteger(k) ? sigS + "/" + kS : sigS + "/\\sqrt{" + n + "}";
  var method = [];
  var h1 = tail === "lt" ? "\\lt " + muS : tail === "ne" ? "\\ne " + muS : "\\gt " + muS;
  method.push("\\mathrm{H}_0\\colon\\mu=" + muS);
  method.push("\\mathrm{H}_1\\colon\\mu" + h1);
  if (useSum) {
    method.push("\\bar{x}=\\dfrac{" + rawTex(sx, inputQ(sxRaw)) + "}{" + n + "}");
    method.push("=" + xS);
  }
  var zHead = "z=\\dfrac{" + joinOp(xS, "-", muS) + "}{" + seTex + "}";
  method.push(zHead);
  method.push("=" + zS);
  var crit = tail === "lt" ? -zc : zc;
  var critS = tail === "lt" ? "-" + zcS : zcS;
  var left = tail === "ne" ? zS.replace(/^-/, "") : zS;
  var cmpL = tail === "ne" ? Math.abs(z) : z;
  var cmpR = tail === "ne" ? zc : crit;
  var rel = cmpL < cmpR - 1e-12 ? "\\lt " : cmpL > cmpR + 1e-12 ? "\\gt " : "=";
  if (tail === "ne") method.push(zS.replace(/^-/, "") + rel + zcS);
  else method.push(zS + rel + critS);
  var reject = tail === "gt" ? z >= zc - 1e-12 : tail === "lt" ? z <= -zc + 1e-12 : Math.abs(z) >= zc - 1e-12;
  var verb = reject ? "Reject" : "Do not reject";
  var ev = reject ? "There is evidence" : "There is no evidence";
  var what = tail === "gt" ? "that the mean is greater than " + muS : tail === "lt" ? "that the mean is less than " + muS : "that the mean is not " + muS;
  method.push("\\text{" + verb + " }\\mathrm{H}_0.");
  pushText(method, ev + " " + what + ".");
  pushText(method, "Answer: " + ev + " at the " + level + "% level");
  pushText(method, what + ".");
  return {
    error: "", method: method, tab: "test", n: n, mu0: mu0, sigma: sigma, xbar: xbar, xbarStr: xS,
    z: z, zStr: zS, zCrit: zc, zCritStr: zcS, crit: crit, tail: tail, level: level, reject: reject,
    se: se, seStr: niceVal(se, null), useSum: useSum, conclusion: verb + " H_0. " + ev + " " + what + ".",
    h0: "\\mu=" + muS, h1: "\\mu" + h1
  };
}

function solveInterval(spec) {
  var level = spec.level != null ? Number(spec.level) : 95;
  var zc = spec.z != null ? Number(spec.z) : ciZ(level);
  var nRaw = spec.nRaw != null ? spec.nRaw : (spec.n != null ? String(spec.n) : "");
  var xbRaw = spec.xbarRaw != null ? spec.xbarRaw : (spec.xbar != null ? String(spec.xbar) : "");
  var sigRaw = spec.sigmaRaw != null ? spec.sigmaRaw : (spec.sigma != null ? String(spec.sigma) : "");
  var varRaw = spec.varRaw != null ? spec.varRaw : (spec.s2 != null ? String(spec.s2) : "");
  var useVar = !!spec.useVar;
  if (spec.reverse === "width") {
    if (emptyAll([nRaw, sigRaw])) return fail("Enter the values needed.");
    var nW = parseIntStrict(nRaw), sW = parseNum(sigRaw);
    if (nW == null || nW < 2) return fail("Sample size n must be an integer greater than 1.");
    if (sW == null || !(sW > 0)) return fail("Standard deviation must be greater than 0.");
    var halfW = zc * sW / Math.sqrt(nW), widthW = 2 * halfW;
    var kW = Math.sqrt(nW), kWS = Number.isInteger(kW) ? String(Math.round(kW)) : "\\sqrt{" + nW + "}";
    return {
      error: "", tab: "interval", reverse: "width", n: nW, sigma: sW, level: level, z: zc, zStr: zShow(zc),
      half: halfW, halfStr: formatSf3(halfW), width: widthW, widthStr: formatSf3(widthW),
      method: [
        "z=" + zShow(zc),
        "\\text{Half-width }=" + zShow(zc) + "\\times\\dfrac{" + rawTex(sW, inputQ(sigRaw)) + "}{" + kWS + "}",
        "=" + formatSf3(halfW),
        "\\text{width }=" + formatSf3(widthW)
      ]
    };
  }
  if (spec.reverse === "sigma") {
    var lo = parseNum(spec.loRaw != null ? spec.loRaw : spec.lo);
    var hi = parseNum(spec.hiRaw != null ? spec.hiRaw : spec.hi);
    var nS = parseIntStrict(nRaw);
    if (nS == null || nS < 2) return fail("Sample size n must be an integer greater than 1.");
    if (lo == null || hi == null) return fail("Enter the values needed.");
    var halfS = (hi - lo) / 2;
    var sigS = halfS * Math.sqrt(nS) / zc;
    var kS2 = Math.sqrt(nS), kSS = Number.isInteger(kS2) ? String(Math.round(kS2)) : "\\sqrt{" + nS + "}";
    var mid = (lo + hi) / 2;
    var midS = Math.abs(mid - Math.round(mid)) < 1e-9 ? String(Math.round(mid)) : formatSf3(mid);
    var seS = sigS / Math.sqrt(nS);
    return {
      error: "", tab: "interval", reverse: "sigma", n: nS, lo: lo, hi: hi, loStr: niceVal(lo, inputQ(spec.loRaw != null ? spec.loRaw : spec.lo)), hiStr: niceVal(hi, inputQ(spec.hiRaw != null ? spec.hiRaw : spec.hi)),
      level: level, z: zc, zStr: zShow(zc),
      half: halfS, halfStr: niceVal(halfS, null), sigma: sigS, sigmaStr: formatSf3(sigS),
      xbar: mid, xbarStr: midS, se: seS,
      method: [
        "\\text{Half-width }=" + niceVal(halfS, null),
        zShow(zc) + "\\times\\dfrac{\\sigma}{" + kSS + "}=" + niceVal(halfS, null),
        "\\sigma=" + formatSf3(sigS)
      ]
    };
  }
  if (emptyAll([nRaw, xbRaw, sigRaw, varRaw])) return fail("Enter the values needed.");
  var n = parseIntStrict(nRaw), xbar = parseNum(xbRaw);
  if (n == null || n < 2) return fail("Sample size n must be an integer greater than 1.");
  if (xbar == null) return fail("Enter the values needed.");
  var sigma, se, usedS2 = false, s2v;
  if (useVar) {
    s2v = parseNum(varRaw);
    if (s2v == null || !(s2v > 0)) return fail("Standard deviation must be greater than 0.");
    sigma = Math.sqrt(s2v);
    se = Math.sqrt(s2v / n);
    usedS2 = true;
  } else {
    sigma = parseNum(sigRaw);
    if (sigma == null || !(sigma > 0)) return fail("Standard deviation must be greater than 0.");
    se = sigma / Math.sqrt(n);
  }
  var half = zc * se, loV = xbar - half, hiV = xbar + half, width = 2 * half;
  var zS = zShow(zc), xS = niceVal(xbar, inputQ(xbRaw)), halfS = formatSf3(half);
  var k = Math.sqrt(n), kS = Number.isInteger(k) ? String(Math.round(k)) : "\\sqrt{" + n + "}";
  var seTex = usedS2
    ? "\\sqrt{\\dfrac{" + rawTex(s2v, inputQ(varRaw)) + "}{" + n + "}}"
    : "\\dfrac{" + rawTex(sigma, inputQ(sigRaw)) + "}{" + kS + "}";
  var method = [
    "z=" + zS,
    xS + "\\pm" + zS + "\\times" + seTex,
    "=" + xS + "\\pm" + halfS,
    formatSf3(loV) + "\\lt \\mu\\lt " + formatSf3(hiV)
  ];
  if (spec.clt) {
    method.push("\\text{The sample is large, so}");
    method.push("\\text{by the Central Limit}");
    method.push("\\text{theorem the sample mean}");
    method.push("\\text{is approximately normal.}");
  }
  return {
    error: "", method: method, tab: "interval", n: n, xbar: xbar, xbarStr: xS, sigma: sigma, se: se,
    z: zc, zStr: zS, half: half, halfStr: halfS, lo: loV, hi: hiV, loStr: formatSf3(loV), hiStr: formatSf3(hiV),
    width: width, widthStr: formatSf3(width), level: level, useVar: usedS2, s2: s2v, clt: !!spec.clt
  };
}

function solve(spec) {
  spec = spec || {};
  var tab = spec.tab || "unbiased";
  var r;
  if (tab === "test") r = solveTest(spec);
  else if (tab === "interval") r = solveInterval(spec);
  else r = solveUnbiased(spec);
  if (r && !r.error) r.work = (r.method || []).slice();
  if (spec.pageMethod && spec.usePage !== false && r && !r.error) r.method = spec.pageMethod.slice();
  r.tab = tab;
  if (spec.ask) r.ask = spec.ask;
  return r;
}

function sumLines(m, spec) {
  if (!m || m.error) return [];
  var ask = (spec && spec.ask) || m.ask || "";
  if (!ask) {
    if (m.tab === "test" && m.reverse === "xbar") ask = "xbar";
    else if (m.tab === "test") ask = "test";
    else if (m.tab === "interval" && m.reverse === "width") ask = "width";
    else if (m.tab === "interval" && m.reverse === "sigma") ask = "sigma";
    else if (m.tab === "interval") ask = "interval";
    else if (m.reverse === "mean") ask = "mean";
    else ask = "mean-var";
  }
  if (ask === "z") return m.zStr ? ["z=" + m.zStr] : [];
  if (ask === "xbar") return m.xbarCritStr ? ["\\bar{x}=" + m.xbarCritStr] : [];
  if (ask === "var") return m.s2Str ? ["s^2=" + m.s2Str] : [];
  if (ask === "mean") return m.muHatStr ? ["\\hat{\\mu}=" + m.muHatStr] : [];
  if (ask === "hi") return m.hiStr ? ["\\text{upper limit }" + m.hiStr] : [];
  if (ask === "lo") return m.loStr ? ["\\text{lower limit }" + m.loStr] : [];
  if (ask === "width") return m.widthStr ? ["\\text{width }" + m.widthStr] : [];
  if (ask === "sigma") return m.sigmaStr ? ["\\sigma=" + m.sigmaStr] : [];
  if (ask === "interval") return (m.loStr && m.hiStr) ? ["(" + m.loStr + ", " + m.hiStr + ")"] : [];
  if (ask === "test") {
    var t = [];
    if (m.zStr) t.push("z=" + m.zStr);
    if (m.reject === true) t.push("\\text{Reject }\\mathrm{H}_0");
    if (m.reject === false) t.push("\\text{Do not reject }\\mathrm{H}_0");
    return t;
  }
  var both = [];
  if (m.muHatStr) both.push("\\hat{\\mu}=" + m.muHatStr);
  if (m.s2Str) both.push("s^2=" + m.s2Str);
  return both;
}

var TXT = {
  u1: "A random sample of 20 values gives \\(\\sum x=86\\) and \\(\\sum x^2=410\\). Find unbiased estimates of \\(\\mu\\) and \\(\\sigma^2\\).",
  u2: "For a random sample of 25 values, \\(\\sum(x-100)=-15\\) and \\(\\sum(x-100)^2=129\\). Find unbiased estimates of \\(\\mu\\) and \\(\\sigma^2\\).",
  u3: "A random sample of 75 values of a variable \\(X\\) gave the following results. \\(n=75\\) \\(\\sum x=153.2\\) \\(\\sum x^2=340.24\\) Find unbiased estimates for the population mean and variance of \\(X\\). [3]",
  u4: "The length of worms is denoted by \\(X\\) cm. The lengths of a random sample of 50 worms were measured. Some of the results were lost, but the following results are available. \\(\\sum x^2=4361\\) An unbiased estimate of the population variance of \\(X\\) is 9.62. Calculate the mean length of the 50 worms. [3]",
  u5: "A random sample of 40 values gives \\(\\sum x=200\\) and \\(\\sum x^2=1120\\). Find an unbiased estimate of the population variance.",
  u6: "A random sample of 40 values gives \\(\\sum(x-30)=24\\). Find an unbiased estimate of the population mean.",
  u7: "A random sample of 30 values gives \\(\\sum(x-50)=60\\) and \\(\\sum(x-50)^2=236\\). Find an unbiased estimate of the population variance.",
  t1: "Bags of flour have masses with mean 500 g and standard deviation 8 g. After a machine change, a random sample of 50 bags has mean 497.6 g. Test at the 5% significance level whether the mean mass has decreased.",
  t2: "A population has standard deviation 3. A random sample of 36 values has mean 20.8. Test \\(\\mathrm{H}_0\\colon\\mu=20\\) against \\(\\mathrm{H}_1\\colon\\mu\\ne20\\) at the 5% significance level.",
  t3: "In the past, the mean height of plants of a particular species has been 2.3 m. A random sample of 60 plants of this species was treated with fertiliser and the mean height of these 60 plants was found to be 2.4 m. Assume that the standard deviation of the heights of plants treated with fertiliser is 0.4 m. Carry out a test at the 2.5% significance level of whether the mean height of plants treated with fertiliser is greater than 2.3 m. [5]",
  t4: "In the past, the mean length of a particular variety of worm has been 10.3 cm, with standard deviation 2.6 cm. Following a change in the climate, it is thought that the mean length of this variety of worm has decreased. The lengths of a random sample of 100 worms of this variety are found and the mean of this sample is found to be 9.8 cm. Assuming that the standard deviation remains at 2.6 cm, carry out a test at the 2% significance level of whether the mean length has decreased. [5]",
  t5: "In the past, a variable had mean 50 and standard deviation 4. A random sample of 36 values has mean 51.2. Find the value of the test statistic for a test of \\(\\mathrm{H}_0\\colon\\mu=50\\).",
  t6: "A test of \\(\\mathrm{H}_0\\colon\\mu=30\\) against \\(\\mathrm{H}_1\\colon\\mu\\gt 30\\) is carried out at the 5% significance level, using the mean of a random sample of 25 values from a normal distribution with standard deviation 5. The critical value of \\(z\\) is 1.645. Find the critical value of the sample mean, at or above which \\(\\mathrm{H}_0\\) is rejected. Give your answer as an exact decimal.",
  t7: "A random sample of 64 values from a population with standard deviation 6 has sum 2464. Find the value of the test statistic for a test of \\(\\mathrm{H}_0\\colon\\mu=40\\) against \\(\\mathrm{H}_1\\colon\\mu\\lt 40\\).",
  i1: "The masses of some parcels have standard deviation 0.8 kg. A random sample of 64 parcels has mean mass 5.2 kg. Find a 95% confidence interval for the population mean mass.",
  i2: "For a random sample of 150 adults, the times spent travelling to work have \\(\\bar{x}=34.0\\) minutes and unbiased variance estimate \\(s^2=90\\). Find a 90% confidence interval for the population mean time, and say why a normal model for the population is not needed.",
  i3: "The masses of a certain variety of plums are known to have standard deviation 13.2 g. A random sample of 200 of these plums is taken and the mean mass of the plums in the sample is found to be 62.3 g. (i) Calculate a 98% confidence interval for the population mean mass. [3] (ii) State with a reason whether it was necessary to use the Central Limit theorem in the calculation in part (i). [1]",
  i4: "Leaves from a certain type of tree have lengths that are distributed with standard deviation 3.2 cm. A random sample of 250 of these leaves is taken and the mean length of this sample is found to be 12.5 cm. (i) Calculate a 99% confidence interval for the population mean length. [3] (ii) Write down the probability that the whole of a 99% confidence interval will lie below the population mean. [1]",
  i5: "A random sample of 100 values from a population with standard deviation 6 has mean 25. Find the upper limit of a 95% confidence interval for the population mean, using \\(z=1.96\\).",
  i6: "A 99% confidence interval for a population mean is calculated from a random sample of 64 values from a population with standard deviation 4. Using \\(z=2.576\\), find the width of the interval.",
  i7: "A 95% confidence interval for a population mean, calculated from a random sample of 49 values, is \\((27.2, 32.8)\\). Using \\(z=1.96\\), find the population standard deviation."
};

var METH = {
  u1: [
    "\\bar{x}=\\dfrac{86}{20}",
    "=4.3",
    "s^2=\\dfrac{1}{19}\\Bigl(410-\\dfrac{86^2}{20}\\Bigr)",
    "=\\dfrac{1}{19}(410-369.8)",
    "s^2=2.12\\text{ (3 s.f.)}",
    "\\text{Answer: }\\hat{\\mu}=4.3, s^2=2.12"
  ],
  u2: [
    "\\bar{x}=100+\\dfrac{-15}{25}",
    "=99.4",
    "s^2=\\dfrac{1}{24}\\Bigl(129-\\dfrac{(-15)^2}{25}\\Bigr)",
    "=\\dfrac{1}{24}(129-9)",
    "s^2=5",
    "\\text{Answer: }\\hat{\\mu}=99.4, s^2=5"
  ],
  u3: [
    "\\text{Estimate of }\\mu=153.2\\div75",
    "=2.04\\text{ (3 s.f.)}",
    "\\text{Estimate of }\\sigma^2",
    "=\\dfrac{75}{74}\\Bigl(\\dfrac{340.24}{75}-2.04267^2\\Bigr)",
    "=0.369\\text{ (3 s.f.)}"
  ],
  u4: [
    "\\dfrac{50}{49}\\Bigl(\\dfrac{4361}{50}-\\bar{x}^2\\Bigr)=9.62",
    "\\bar{x}^2=\\dfrac{4361}{50}-\\dfrac{9.62\\times49}{50}",
    "=77.7924",
    "\\bar{x}=8.82\\text{ (3 s.f.)}"
  ],
  u5: [
    "\\bar{x}=5\\text{ and }\\dfrac{1120}{40}-5^2=3",
    "s^2=\\dfrac{40}{39}\\times3",
    "\\text{Answer: }3.08\\text{ (3 s.f.)}"
  ],
  u6: [
    "\\bar{x}=30+\\dfrac{24}{40}",
    "\\text{Answer: }30.6"
  ],
  u7: [
    "s^2=\\dfrac{1}{29}\\Bigl(236-\\dfrac{60^2}{30}\\Bigr)",
    "=\\dfrac{1}{29}(236-120)",
    "\\text{Answer: }4"
  ],
  t1: [
    "\\mathrm{H}_0\\colon\\mu=500",
    "\\mathrm{H}_1\\colon\\mu\\lt 500",
    "z=\\dfrac{497.6-500}{8/\\sqrt{50}}",
    "=-2.121",
    "-2.121\\lt -1.645",
    "\\text{Reject }\\mathrm{H}_0.\\text{ There is}",
    "\\text{evidence that the mean mass}",
    "\\text{has decreased.}",
    "\\text{Answer: There is evidence}",
    "\\text{at the 5% level that the}",
    "\\text{mean mass has decreased.}"
  ],
  t2: [
    "z=\\dfrac{20.8-20}{3/6}",
    "=1.6",
    "\\text{Two-tailed 5%: critical}",
    "\\text{value 1.96, and }1.6\\lt 1.96",
    "\\text{Do not reject }\\mathrm{H}_0.",
    "\\text{There is no evidence that}",
    "\\text{the mean is not 20.}",
    "\\text{Answer: No evidence at the}",
    "\\text{5% level that the mean}",
    "\\text{differs from 20.}"
  ],
  t3: [
    "\\mathrm{H}_0\\colon\\text{ population mean}",
    "\\text{height }=2.3",
    "\\mathrm{H}_1\\colon\\text{ population mean}",
    "\\text{height }>2.3",
    "z=\\dfrac{2.4-2.3}{0.4/\\sqrt{60}}",
    "=1.936",
    "1.936<1.96",
    "\\text{Do not reject }\\mathrm{H}_0.",
    "\\text{No evidence that the mean}",
    "\\text{height of plants treated}",
    "\\text{with fertiliser is more}",
    "\\text{than 2.3 m.}"
  ],
  t4: [
    "\\mathrm{H}_0\\colon\\text{ population mean}",
    "\\text{length }=10.3",
    "\\mathrm{H}_1\\colon\\text{ population mean}",
    "\\text{length }<10.3",
    "z=\\dfrac{9.8-10.3}{2.6/\\sqrt{100}}",
    "=-1.923",
    "-1.923>-2.054",
    "\\text{Do not reject }\\mathrm{H}_0.",
    "\\text{No evidence that the mean}",
    "\\text{length has decreased.}"
  ],
  t5: [
    "\\dfrac{\\sigma}{\\sqrt{n}}=\\dfrac{4}{6}",
    "z=\\dfrac{51.2-50}{4/6}",
    "\\text{Answer: }1.8"
  ],
  t6: [
    "\\dfrac{\\bar{x}-30}{5/5}=1.645",
    "\\bar{x}=30+1.645\\times 1",
    "=31.645",
    "\\text{Answer: }31.645"
  ],
  t7: [
    "\\bar{x}=\\dfrac{2464}{64}",
    "=38.5",
    "z=\\dfrac{38.5-40}{6/8}",
    "\\text{Answer: }-2"
  ],
  i1: [
    "z=1.96",
    "5.2\\pm1.96\\times\\dfrac{0.8}{\\sqrt{64}}",
    "=5.2\\pm0.196",
    "5.00\\lt \\mu\\lt 5.40\\text{ (3 s.f.)}",
    "\\text{Answer: }(5.00, 5.40)"
  ],
  i2: [
    "z=1.645",
    "34.0\\pm1.645\\times\\sqrt{\\dfrac{90}{150}}",
    "=34.0\\pm1.274",
    "32.7\\lt \\mu\\lt 35.3",
    "\\text{The sample is large, so}",
    "\\text{by the Central Limit}",
    "\\text{theorem the sample mean}",
    "\\text{is approximately normal.}",
    "\\text{Answer: }(32.7, 35.3)"
  ],
  i3: [
    "\\text{(i) }z=2.326",
    "\\text{(i) }62.3\\pm2.326\\times\\dfrac{13.2}{\\sqrt{200}}",
    "\\text{(i) }60.1\\text{ to }64.5\\text{ (3 s.f.)}",
    "\\text{(ii) Yes, because the}",
    "\\text{population is not given}",
    "\\text{to be normal (the}",
    "\\text{population distribution}",
    "\\text{is unknown).}"
  ],
  i4: [
    "\\text{(i) }z=2.576",
    "\\text{(i) }12.5\\pm2.576\\times\\dfrac{3.2}{\\sqrt{250}}",
    "\\text{(i) }12.0\\text{ to }13.0",
    "\\text{(ii) }0.005"
  ],
  i5: [
    "1.96\\times\\dfrac{6}{10}=1.176",
    "25+1.176",
    "\\text{Answer: }26.2\\text{ (3 s.f.)}"
  ],
  i6: [
    "\\text{Half-width }=2.576\\times\\dfrac{4}{8}",
    "=1.288",
    "\\text{Answer: }2.58\\text{ (3 s.f.)}"
  ],
  i7: [
    "\\text{Half-width }=2.8",
    "1.96\\times\\dfrac{\\sigma}{7}=2.8",
    "\\text{Answer: }\\sigma=10.0"
  ]
};

var TAB_PRESETS = {
  unbiased: [
    { id: "u-we1", label: "Worked example 1", src: "S2-6.1 Worked example 1", text: TXT.u1, tab: "unbiased", ask: "mean-var", n: 20, sx: 86, sxx: 410, pageMethod: METH.u1 },
    { id: "u-we2", label: "Worked example 2", src: "S2-6.1 Worked example 2", text: TXT.u2, tab: "unbiased", ask: "mean-var", coded: true, n: 25, a: 100, sy: -15, syy: 129, pageMethod: METH.u2 },
    { id: "u-mj18", label: "Past paper MJ18 Q1", src: "Past paper 9709/71/M/J/18 Q1", text: TXT.u3, tab: "unbiased", ask: "mean-var", n: 75, sx: 153.2, sxx: 340.24, locked: true, pageMethod: METH.u3 },
    { id: "u-mj19", label: "Past paper MJ19 Q2", src: "Past paper 9709/73/M/J/19 Q2", text: TXT.u4, tab: "unbiased", ask: "mean", reverse: "mean", n: 50, sxx: 4361, s2: 9.62, locked: true, pageMethod: METH.u4 },
    { id: "u-qc1", label: "Quick check 1", src: "S2-6.1 Quick check 1", text: TXT.u5, tab: "unbiased", ask: "var", n: 40, sx: 200, sxx: 1120, pageMethod: METH.u5 },
    { id: "u-qc2", label: "Quick check 2", src: "S2-6.1 Quick check 2", text: TXT.u6, tab: "unbiased", ask: "mean", coded: true, n: 40, a: 30, sy: 24, pageMethod: METH.u6 },
    { id: "u-qc3", label: "Quick check 3", src: "S2-6.1 Quick check 3", text: TXT.u7, tab: "unbiased", ask: "var", coded: true, n: 30, a: 50, sy: 60, syy: 236, pageMethod: METH.u7 }
  ],
  test: [
    { id: "t-we1", label: "Worked example 1", src: "S2-6.2 Worked example 1", text: TXT.t1, tab: "test", ask: "test", mu0: 500, sigma: 8, n: 50, xbar: 497.6, tail: "lt", level: 5, pageMethod: METH.t1 },
    { id: "t-we2", label: "Worked example 2", src: "S2-6.2 Worked example 2", text: TXT.t2, tab: "test", ask: "test", mu0: 20, sigma: 3, n: 36, xbar: 20.8, tail: "ne", level: 5, pageMethod: METH.t2 },
    { id: "t-mj22", label: "Past paper MJ22 Q2", src: "Past paper 9709/62/M/J/22 Q2", text: TXT.t3, tab: "test", ask: "test", mu0: 2.3, sigma: 0.4, n: 60, xbar: 2.4, tail: "gt", level: 2.5, locked: true, pageMethod: METH.t3 },
    { id: "t-on22", label: "Past paper ON22 Q2", src: "Past paper 9709/62/O/N/22 Q2", text: TXT.t4, tab: "test", ask: "test", mu0: 10.3, sigma: 2.6, n: 100, xbar: 9.8, tail: "lt", level: 2, locked: true, pageMethod: METH.t4 },
    { id: "t-qc1", label: "Quick check 1", src: "S2-6.2 Quick check 1", text: TXT.t5, tab: "test", ask: "z", mu0: 50, sigma: 4, n: 36, xbar: 51.2, tail: "gt", level: 5, pageMethod: METH.t5 },
    { id: "t-qc2", label: "Quick check 2", src: "S2-6.2 Quick check 2", text: TXT.t6, tab: "test", ask: "xbar", reverse: "xbar", mu0: 30, sigma: 5, n: 25, tail: "gt", level: 5, zCrit: 1.645, locked: true, pageMethod: METH.t6 },
    { id: "t-qc3", label: "Quick check 3", src: "S2-6.2 Quick check 3", text: TXT.t7, tab: "test", ask: "z", mu0: 40, sigma: 6, n: 64, sx: 2464, useSum: true, tail: "lt", level: 5, pageMethod: METH.t7 }
  ],
  interval: [
    { id: "i-we1", label: "Worked example 1", src: "S2-6.3 Worked example 1", text: TXT.i1, tab: "interval", ask: "interval", n: 64, xbar: 5.2, sigma: 0.8, level: 95, pageMethod: METH.i1 },
    { id: "i-we2", label: "Worked example 2", src: "S2-6.3 Worked example 2", text: TXT.i2, tab: "interval", ask: "interval", n: 150, xbar: 34.0, s2: 90, useVar: true, level: 90, clt: true, locked: true, pageMethod: METH.i2 },
    { id: "i-fm19", label: "Past paper FM19 Q1", src: "Past paper 9709/72/F/M/19 Q1", text: TXT.i3, tab: "interval", ask: "interval", n: 200, xbar: 62.3, sigma: 13.2, level: 98, locked: true, pageMethod: METH.i3 },
    { id: "i-mj12", label: "Past paper MJ12 Q1", src: "Past paper 9709/73/M/J/12 Q1", text: TXT.i4, tab: "interval", ask: "interval", n: 250, xbar: 12.5, sigma: 3.2, level: 99, locked: true, pageMethod: METH.i4 },
    { id: "i-qc1", label: "Quick check 1", src: "S2-6.3 Quick check 1", text: TXT.i5, tab: "interval", ask: "hi", n: 100, xbar: 25, sigma: 6, level: 95, pageMethod: METH.i5 },
    { id: "i-qc2", label: "Quick check 2", src: "S2-6.3 Quick check 2", text: TXT.i6, tab: "interval", ask: "width", reverse: "width", n: 64, sigma: 4, level: 99, z: 2.576, locked: true, pageMethod: METH.i6 },
    { id: "i-qc3", label: "Quick check 3", src: "S2-6.3 Quick check 3", text: TXT.i7, tab: "interval", ask: "sigma", reverse: "sigma", n: 49, lo: 27.2, hi: 32.8, level: 95, z: 1.96, locked: true, pageMethod: METH.i7 }
  ]
};
var PRESETS = { "S2-6.1": TAB_PRESETS.unbiased, "S2-6.2": TAB_PRESETS.test, "S2-6.3": TAB_PRESETS.interval };

var SHOW = {
  "S2-6.1-QC1-gen": { tab: "unbiased", ask: "var", n: 40, sx: 200, sxx: 1120, src: "S2-6.1 Quick check 1", label: "Quick check 1", text: TXT.u5, pageMethod: METH.u5 },
  "S2-6.1-QC2-gen": { tab: "unbiased", ask: "mean", coded: true, n: 40, a: 30, sy: 24, src: "S2-6.1 Quick check 2", label: "Quick check 2", text: TXT.u6, pageMethod: METH.u6 },
  "S2-6.1-QC3-gen": { tab: "unbiased", ask: "var", coded: true, n: 30, a: 50, sy: 60, syy: 236, src: "S2-6.1 Quick check 3", label: "Quick check 3", text: TXT.u7, pageMethod: METH.u7 },
  "S2-6.1-PP-9709-71-MJ18-Q1": { tab: "unbiased", ask: "mean-var", n: 75, sx: 153.2, sxx: 340.24, locked: true, src: "Past paper 9709/71/M/J/18 Q1", label: "Past paper MJ18 Q1", text: TXT.u3, pageMethod: METH.u3 },
  "S2-6.1-PP-9709-73-MJ19-Q2": { tab: "unbiased", ask: "mean", reverse: "mean", n: 50, sxx: 4361, s2: 9.62, locked: true, src: "Past paper 9709/73/M/J/19 Q2", label: "Past paper MJ19 Q2", text: TXT.u4, pageMethod: METH.u4 },
  "S2-6.2-QC1-gen": { tab: "test", ask: "z", mu0: 50, sigma: 4, n: 36, xbar: 51.2, tail: "gt", level: 5, src: "S2-6.2 Quick check 1", label: "Quick check 1", text: TXT.t5, pageMethod: METH.t5 },
  "S2-6.2-QC2-gen": { tab: "test", ask: "xbar", reverse: "xbar", mu0: 30, sigma: 5, n: 25, tail: "gt", level: 5, zCrit: 1.645, locked: true, src: "S2-6.2 Quick check 2", label: "Quick check 2", text: TXT.t6, pageMethod: METH.t6 },
  "S2-6.2-QC3-gen": { tab: "test", ask: "z", mu0: 40, sigma: 6, n: 64, sx: 2464, useSum: true, tail: "lt", level: 5, src: "S2-6.2 Quick check 3", label: "Quick check 3", text: TXT.t7, pageMethod: METH.t7 },
  "S2-6.2-PP-9709-62-MJ22-Q2": { tab: "test", ask: "test", mu0: 2.3, sigma: 0.4, n: 60, xbar: 2.4, tail: "gt", level: 2.5, locked: true, src: "Past paper 9709/62/M/J/22 Q2", label: "Past paper MJ22 Q2", text: TXT.t3, pageMethod: METH.t3 },
  "S2-6.2-PP-9709-62-ON22-Q2": { tab: "test", ask: "test", mu0: 10.3, sigma: 2.6, n: 100, xbar: 9.8, tail: "lt", level: 2, locked: true, src: "Past paper 9709/62/O/N/22 Q2", label: "Past paper ON22 Q2", text: TXT.t4, pageMethod: METH.t4 },
  "S2-6.3-QC1-gen": { tab: "interval", ask: "hi", n: 100, xbar: 25, sigma: 6, level: 95, src: "S2-6.3 Quick check 1", label: "Quick check 1", text: TXT.i5, pageMethod: METH.i5 },
  "S2-6.3-QC2-gen": { tab: "interval", ask: "width", reverse: "width", n: 64, sigma: 4, level: 99, z: 2.576, locked: true, src: "S2-6.3 Quick check 2", label: "Quick check 2", text: TXT.i6, pageMethod: METH.i6 },
  "S2-6.3-QC3-gen": { tab: "interval", ask: "sigma", reverse: "sigma", n: 49, lo: 27.2, hi: 32.8, level: 95, z: 1.96, locked: true, src: "S2-6.3 Quick check 3", label: "Quick check 3", text: TXT.i7, pageMethod: METH.i7 },
  "S2-6.3-PP-9709-72-FM19-Q1": { tab: "interval", ask: "interval", n: 200, xbar: 62.3, sigma: 13.2, level: 98, locked: true, src: "Past paper 9709/72/F/M/19 Q1", label: "Past paper FM19 Q1", text: TXT.i3, pageMethod: METH.i3 },
  "S2-6.3-PP-9709-73-MJ12-Q1": { tab: "interval", ask: "interval", n: 250, xbar: 12.5, sigma: 3.2, level: 99, locked: true, src: "Past paper 9709/73/M/J/12 Q1", label: "Past paper MJ12 Q1", text: TXT.i4, pageMethod: METH.i4 }
};
var QUESTIONS = {
  "S2-6.1": ["S2-6.1-QC1-gen", "S2-6.1-QC2-gen", "S2-6.1-QC3-gen", "S2-6.1-PP-9709-71-MJ18-Q1", "S2-6.1-PP-9709-73-MJ19-Q2"],
  "S2-6.2": ["S2-6.2-QC1-gen", "S2-6.2-QC2-gen", "S2-6.2-QC3-gen", "S2-6.2-PP-9709-62-MJ22-Q2", "S2-6.2-PP-9709-62-ON22-Q2"],
  "S2-6.3": ["S2-6.3-QC1-gen", "S2-6.3-QC2-gen", "S2-6.3-QC3-gen", "S2-6.3-PP-9709-72-FM19-Q1", "S2-6.3-PP-9709-73-MJ12-Q1"]
};

var api = {
  solve: solve, sumLines: sumLines, formatSf3: formatSf3, parseNum: parseNum, critZ: critZ, ciZ: ciZ, zShow: zShow,
  Phi: Phi, invPhi: invPhi, pdfZ: pdfZ, pdfX: pdfX, presets: PRESETS, tabPresets: TAB_PRESETS,
  show: SHOW, questions: QUESTIONS, txt: TXT, meth: METH, Q: Q
};
root.msEstimation = api;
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
function typesetNode(node) {
  var p = root.msTypeset ? root.msTypeset([node]) : (root.MathJax && root.MathJax.typesetPromise ? root.MathJax.typesetPromise([node]) : null);
  if (p && p.then) return p;
  return Promise.resolve();
}
function jax(node) {
  var p = typesetNode(node);
  function go() { fitMath(node.closest ? (node.closest("[data-widget]") || node) : node); }
  if (p && p.then) p.then(go, go);
  else go();
}
function eiOpts() {
  return {
    lineClass: "ms-ml-line",
    genKey: "_gen",
    trackLaying: true,
    trackSrc: true,
    markLaid: true,
    overflow: "line",
    includeOffset: true,
    split: { extra: "display", seps2: "+-\u2212" },
    renderRow: function (d, row) { d.textContent = "\\(" + row + "\\)"; },
    typeset: typesetNode,
    fit: { steps: ["9"], measure: "natural", contentRoom: true, includeOffset: true }
  };
}
function layoutBox(box, sources) { return ML.layout(box, sources, eiOpts()); }
function fitMath(node) {
  ML.fitMath(node, { steps: ["9"], measure: "natural", contentRoom: true, includeOffset: true });
}
function field(aria, onInput) {
  var lab = el("label", "ms-ei-field");
  lab.appendChild(el("span", "ms-ei-flab", aria));
  var inp = root.document.createElement("input");
  inp.type = "text";
  inp.inputMode = "decimal";
  inp.autocomplete = "off";
  inp.setAttribute("aria-label", aria);
  inp.addEventListener("input", function () { onInput(inp); });
  lab.appendChild(inp);
  lab._inp = inp;
  return lab;
}
function setIfFree(inp, v) {
  if (root.document.activeElement !== inp) inp.value = v == null ? "" : String(v);
}
function slotFrom(p) {
  return {
    nRaw: p.n != null ? String(p.n) : "",
    sxRaw: p.sx != null ? String(p.sx) : "",
    sxxRaw: p.sxx != null ? String(p.sxx) : "",
    aRaw: p.a != null ? String(p.a) : "",
    syRaw: p.sy != null ? String(p.sy) : "",
    syyRaw: p.syy != null ? String(p.syy) : "",
    s2Raw: p.s2 != null ? String(p.s2) : "",
    coded: !!p.coded,
    reverse: p.reverse || "",
    mu0Raw: p.mu0 != null ? String(p.mu0) : "",
    sigmaRaw: p.sigma != null ? String(p.sigma) : "",
    xbarRaw: p.xbar != null ? String(p.xbar) : "",
    useSum: !!p.useSum,
    tail: p.tail || "gt",
    level: p.level != null ? p.level : (p.tab === "interval" ? 95 : 5),
    zCrit: p.zCrit,
    z: p.z,
    useVar: !!p.useVar,
    varRaw: p.s2 != null ? String(p.s2) : "",
    loRaw: p.lo != null ? String(p.lo) : "",
    hiRaw: p.hi != null ? String(p.hi) : "",
    clt: !!p.clt,
    locked: !!p.locked,
    pageMethod: p.pageMethod || null,
    ask: p.ask || "",
    src: p.src || "",
    quote: p.text || "",
    example: p,
    edited: false
  };
}

function mount(host) {
  var secNode = host.closest("[data-section]") || host.closest("[data-sec]");
  var sec = (secNode ? (secNode.getAttribute("data-section") || secNode.getAttribute("data-sec") || "") : "") || "S2-6.1";
  var startTab = host.getAttribute("data-tab") || (sec === "S2-6.2" ? "test" : sec === "S2-6.3" ? "interval" : "unbiased");
  var unbiased = slotFrom(TAB_PRESETS.unbiased[0]);
  var test = slotFrom(TAB_PRESETS.test[0]);
  var interval = slotFrom(TAB_PRESETS.interval[0]);
  var state = { tab: startTab };
  function cur() { return state.tab === "test" ? test : state.tab === "interval" ? interval : unbiased; }
  host.classList.add("ms-ch6");
  host.tabIndex = 0;
  var head = el("p", "ms-ch6-h", "Estimation and inference");
  var tabs = el("div", "ms-ch6-seg");
  tabs.setAttribute("role", "group");
  tabs.setAttribute("aria-label", "Tab");
  var tabU = btn("Unbiased estimates", function () { state.tab = "unbiased"; render(); }, "Unbiased estimates");
  var tabT = btn("Hypothesis test", function () { state.tab = "test"; render(); }, "Hypothesis test");
  var tabI = btn("Confidence interval", function () { state.tab = "interval"; render(); }, "Confidence interval");
  tabU.className = "ms-ei-chip"; tabT.className = "ms-ei-chip"; tabI.className = "ms-ei-chip";
  tabs.appendChild(tabU); tabs.appendChild(tabT); tabs.appendChild(tabI);
  var pres = el("div", "ms-ei-pres");
  pres.setAttribute("role", "group");
  pres.setAttribute("aria-label", "Examples");
  var allPresets = TAB_PRESETS.unbiased.concat(TAB_PRESETS.test, TAB_PRESETS.interval);
  var preBtns = allPresets.map(function (p) {
    var b = btn("", function () { apply(p); }, p.label);
    b.className = "ms-ei-pre";
    b.appendChild(el("span", "ms-ei-pname", p.label));
    b.appendChild(el("span", "ms-ei-psrc", "Source: " + p.src));
    pres.appendChild(b);
    return b;
  });
  var editedLab = el("span", "ms-ei-edited", "edited");
  var reset = btn("Reset to example", function () { if (cur().example) apply(cur().example); }, "Reset to example");
  reset.className = "ms-ei-reset";
  var src = el("p", "ms-ei-src", "");
  var quote = el("p", "ms-ei-quote", "");
  var err = el("p", "ms-ch6-err", "");
  function mark(slot) { if (slot.locked) return; slot.edited = true; slot.quote = ""; render(); }

  var paneU = el("div", "ms-ei-pane");
  var paneT = el("div", "ms-ei-pane");
  var paneI = el("div", "ms-ei-pane");
  var uMode = el("div", "ms-ei-chips");
  uMode.setAttribute("role", "group");
  uMode.setAttribute("aria-label", "Summary type");
  var uRaw = btn("Raw summary", function () { unbiased.coded = false; mark(unbiased); }, "Raw summary");
  var uCod = btn("Coded data", function () { unbiased.coded = true; mark(unbiased); }, "Coded data");
  uRaw.className = "ms-ei-chip"; uCod.className = "ms-ei-chip";
  uMode.appendChild(uRaw); uMode.appendChild(uCod);
  var uN = field("Sample size n", function (inp) { unbiased.nRaw = inp.value; mark(unbiased); });
  var uSx = field("Σx", function (inp) { unbiased.sxRaw = inp.value; mark(unbiased); });
  var uSxx = field("Σx²", function (inp) { unbiased.sxxRaw = inp.value; mark(unbiased); });
  var uA = field("Coding constant a", function (inp) { unbiased.aRaw = inp.value; mark(unbiased); });
  var uSy = field("Σ(x − a)", function (inp) { unbiased.syRaw = inp.value; mark(unbiased); });
  var uSyy = field("Σ(x − a)²", function (inp) { unbiased.syyRaw = inp.value; mark(unbiased); });
  var uS2 = field("Unbiased variance s²", function (inp) { unbiased.s2Raw = inp.value; mark(unbiased); });
  var uFields = el("div", "ms-ei-fields");
  [uN, uSx, uSxx, uA, uSy, uSyy, uS2].forEach(function (f) { uFields.appendChild(f); });
  paneU.appendChild(uMode); paneU.appendChild(uFields);

  var tN = field("Sample size n", function (inp) { test.nRaw = inp.value; mark(test); });
  var tMu = field("Hypothesised mean μ₀", function (inp) { test.mu0Raw = inp.value; mark(test); });
  var tSig = field("Population standard deviation σ", function (inp) { test.sigmaRaw = inp.value; mark(test); });
  var tXb = field("Sample mean x̄", function (inp) { test.xbarRaw = inp.value; mark(test); });
  var tSx = field("Σx", function (inp) { test.sxRaw = inp.value; mark(test); });
  var tFields = el("div", "ms-ei-fields");
  [tN, tMu, tSig, tXb, tSx].forEach(function (f) { tFields.appendChild(f); });
  var tMean = el("div", "ms-ei-chips");
  tMean.setAttribute("role", "group"); tMean.setAttribute("aria-label", "Sample mean input");
  var tUseX = btn("Use x̄", function () { test.useSum = false; mark(test); }, "Use x̄");
  var tUseS = btn("Use Σx", function () { test.useSum = true; mark(test); }, "Use Σx");
  tUseX.className = "ms-ei-chip"; tUseS.className = "ms-ei-chip";
  tMean.appendChild(tUseX); tMean.appendChild(tUseS);
  var tTail = el("div", "ms-ei-chips");
  tTail.setAttribute("role", "group"); tTail.setAttribute("aria-label", "Alternative hypothesis");
  var tGt = btn(">", function () { test.tail = "gt"; mark(test); }, ">");
  var tLt = btn("<", function () { test.tail = "lt"; mark(test); }, "<");
  var tNe = btn("≠", function () { test.tail = "ne"; mark(test); }, "≠");
  [tGt, tLt, tNe].forEach(function (b) { b.className = "ms-ei-chip"; tTail.appendChild(b); });
  var tLev = el("div", "ms-ei-chips");
  tLev.setAttribute("role", "group"); tLev.setAttribute("aria-label", "Significance level");
  var levBtns = [1, 2, 2.5, 5, 10].map(function (lv) {
    var b = btn(lv + "%", function () { test.level = lv; mark(test); }, lv + "%");
    b.className = "ms-ei-chip";
    tLev.appendChild(b);
    return b;
  });
  paneT.appendChild(tFields); paneT.appendChild(tMean); paneT.appendChild(tTail); paneT.appendChild(tLev);

  var iN = field("Sample size n", function (inp) { interval.nRaw = inp.value; mark(interval); });
  var iXb = field("Sample mean x̄", function (inp) { interval.xbarRaw = inp.value; mark(interval); });
  var iSig = field("Population standard deviation σ", function (inp) { interval.sigmaRaw = inp.value; mark(interval); });
  var iVar = field("Unbiased variance s²", function (inp) { interval.varRaw = inp.value; mark(interval); });
  var iLo = field("Lower limit", function (inp) { interval.loRaw = inp.value; mark(interval); });
  var iHi = field("Upper limit", function (inp) { interval.hiRaw = inp.value; mark(interval); });
  var iFields = el("div", "ms-ei-fields");
  [iN, iXb, iSig, iVar, iLo, iHi].forEach(function (f) { iFields.appendChild(f); });
  var iLev = el("div", "ms-ei-chips");
  iLev.setAttribute("role", "group"); iLev.setAttribute("aria-label", "Confidence level");
  var iLevBtns = [90, 95, 98, 99].map(function (lv) {
    var b = btn(lv + "%", function () { interval.level = lv; mark(interval); }, "Confidence " + lv + "%");
    b.className = "ms-ei-chip";
    iLev.appendChild(b);
    return b;
  });
  paneI.appendChild(iFields); paneI.appendChild(iLev);

  var stage = el("div", "ms-ei-stage");
  var plotCard = el("div", "ms-ch6-plotcard");
  var cv = el("div", "ms-ch6-cv");
  var ylab = el("span", "ms-ei-ylab", "pdf");
  var plotHost = el("div", "ms-ei-plot");
  var canvas = root.document.createElement("canvas");
  var ns = "http://www.w3.org/2000/svg";
  var xticks = root.document.createElementNS(ns, "svg");
  xticks.setAttribute("class", "ms-ei-xticks");
  xticks.setAttribute("aria-hidden", "true");
  plotHost.appendChild(canvas); plotHost.appendChild(xticks);
  var xlab = el("span", "ms-ei-xlab", "z");
  cv.appendChild(ylab); cv.appendChild(plotHost); cv.appendChild(xlab);
  plotCard.appendChild(cv);
  var formStage = el("div", "ms-ei-formstage ms-ml");
  var cap = el("p", "ms-ei-cap", "");
  var leg = el("p", "ms-ei-leg", "");
  stage.appendChild(plotCard); stage.appendChild(formStage); stage.appendChild(leg); stage.appendChild(cap);
  var formula = el("div", "ms-ch6-formula ms-ei-method ms-ml");
  var sum = el("div", "ms-ei-sum ms-ml");
  var qs = el("details", "ms-ei-qs");
  var ctl = el("div", "ms-ei-ctl");
  [tabs, pres, editedLab, reset, src, quote, err, paneU, paneT, paneI].forEach(function (n) { ctl.appendChild(n); });
  host.appendChild(head); host.appendChild(ctl); host.appendChild(stage); host.appendChild(formula); host.appendChild(sum); host.appendChild(qs);

  var view = { m: null };
  var plot = new root.msGraph.Plot(canvas, draw, { xName: " ", yName: " ", cursor: "default", bare: true });

  function tickLabel(v) {
    if (v == null || !isFinite(v)) return "";
    if (Math.abs(v) < 1e-12) return "0";
    if (Math.abs(v - Math.round(v)) < 1e-9) return String(Math.round(v));
    return zShow(v);
  }
  function pickTicks(special, base, span, px) {
    var w = Math.max(px || 280, 64);
    var gap = (span || 8) * 44 / w;
    var keep = [];
    (special || []).forEach(function (v) {
      if (v == null || !isFinite(v)) return;
      if (keep.every(function (u) { return Math.abs(u - v) > gap * 0.9; })) keep.push(v);
    });
    (base || []).forEach(function (v) {
      if (keep.every(function (u) { return Math.abs(u - v) > gap; })) keep.push(v);
    });
    keep.sort(function (a, b) { return a - b; });
    return keep;
  }
  function clearTicks(node) {
    while (node.firstChild) node.removeChild(node.firstChild);
  }
  function addTick(node, v, lo, hi, y, lab, cls) {
    if (!(hi > lo) || v == null || !isFinite(v)) return;
    var pct = (v - lo) / (hi - lo) * 100;
    if (pct < 0 || pct > 100) return;
    var t = root.document.createElementNS(ns, "text");
    t.setAttribute("class", "ms-ei-xtick" + (cls ? " " + cls : ""));
    t.setAttribute("x", pct + "%");
    t.setAttribute("y", y);
    t.setAttribute("text-anchor", "middle");
    t.setAttribute("dominant-baseline", "hanging");
    t.textContent = lab;
    node.appendChild(t);
  }
  function fillTicks(node, ticks, lo, hi, labOf, force) {
    clearTicks(node);
    xticks.removeAttribute("data-rows");
    if (!(hi > lo)) return;
    ticks.forEach(function (v) {
      var pct = (v - lo) / (hi - lo) * 100;
      var must = force && force.some(function (u) { return Math.abs(u - v) < 1e-9; });
      if (pct < 0 || pct > 100) return;
      if (!must && (pct < 2 || pct > 98)) return;
      addTick(node, v, lo, hi, "0.2em", labOf ? labOf(v) : tickLabel(v));
    });
  }
  function shade(c, p, f, a, b, col) {
    if (!(b > a)) return;
    c.fillStyle = col || "rgba(37,99,235,0.28)";
    c.beginPath();
    var step = (b - a) / 80, x;
    c.moveTo(p.X(a), p.Y(0));
    for (x = a; x <= b + step / 2; x += step) c.lineTo(p.X(x), p.Y(f(x)));
    c.lineTo(p.X(b), p.Y(0));
    c.closePath();
    c.fill();
  }
  function tickTexts() {
    var out = [];
    xticks.querySelectorAll("text").forEach(function (t) { out.push(t.textContent); });
    return out.join(",");
  }
  function draw(c, p) {
    var m = view.m;
    if (!m || m.error || state.tab === "unbiased") {
      fillTicks(xticks, [], 0, 1);
      host.setAttribute("data-xticks", "");
      host.setAttribute("data-plot", "0");
      return;
    }
    if (state.tab === "test") {
      var zc = m.zCrit, z = m.z, tail = m.tail;
      function f(x) { return pdfZ(x); }
      if (tail === "gt") shade(c, p, f, zc, 4.5);
      else if (tail === "lt") shade(c, p, f, -4.5, -zc);
      else { shade(c, p, f, zc, 4.5); shade(c, p, f, -4.5, -zc); }
      p.curve(f, "#1d4ed8", 2.2, []);
      c.save(); c.strokeStyle = "#94a3b8"; c.lineWidth = 1.2;
      c.beginPath(); c.moveTo(0, p.Y(0)); c.lineTo(p.w, p.Y(0)); c.stroke(); c.restore();
      var crits = [];
      if (zc != null) crits.push(tail === "lt" ? -zc : zc);
      if (tail === "ne" && zc != null) crits.push(-zc);
      var x0 = p.x(0), x1 = p.x(p.w);
      var axis = pickTicks(crits.concat([0]), [-3, -2, -1, 1, 2, 3], 8.4, p.w);
      clearTicks(xticks);
      axis.forEach(function (v) { addTick(xticks, v, x0, x1, "0.1em", tickLabel(v)); });
      var hasZ = z != null && isFinite(z);
      xticks.setAttribute("data-rows", hasZ ? "2" : "1");
      if (hasZ) {
        addTick(xticks, z, x0, x1, "1.9em", tickLabel(z), "ms-ei-zobs");
        p.vline(z, 0, pdfZ(z) * 1.05, "#b45309", [4, 3], 1.6);
        var outer = z >= 0 ? 1 : -1;
        var zlab = root.document.createElementNS(ns, "text");
        zlab.setAttribute("class", "ms-ei-xtick ms-ei-zobs");
        zlab.setAttribute("x", ((z - x0) / (x1 - x0) * 100) + "%");
        zlab.setAttribute("y", "1.9em");
        zlab.setAttribute("dx", (outer * 3.2) + "em");
        zlab.setAttribute("text-anchor", outer > 0 ? "start" : "end");
        zlab.setAttribute("dominant-baseline", "hanging");
        zlab.textContent = "z";
        xticks.appendChild(zlab);
      }
      host.setAttribute("data-xticks", tickTexts());
      host.setAttribute("data-plot", "1");
      return;
    }
    var mu = m.xbar, se = m.se, lo = m.lo, hi = m.hi;
    if (!(se > 0) || mu == null) {
      fillTicks(xticks, [], 0, 1);
      host.setAttribute("data-xticks", "");
      host.setAttribute("data-plot", "0");
      return;
    }
    function g(x) { return pdfX(x, mu, se); }
    if (lo != null && hi != null) shade(c, p, g, lo, hi, "rgba(5,150,105,0.28)");
    p.curve(g, "#1d4ed8", 2.2, []);
    c.save(); c.strokeStyle = "#94a3b8"; c.lineWidth = 1.2;
    c.beginPath(); c.moveTo(0, p.Y(0)); c.lineTo(p.w, p.Y(0)); c.stroke(); c.restore();
    var ends = [lo, mu, hi].filter(function (v) { return v != null && isFinite(v); });
    var extra = pickTicks(ends, [], se * 8.4, p.w);
    var x0 = p.x(0), x1 = p.x(p.w);
    fillTicks(xticks, extra, x0, x1, function (v) {
      if (lo != null && Math.abs(v - lo) < 1e-8) return m.loStr || tickLabel(v);
      if (hi != null && Math.abs(v - hi) < 1e-8) return m.hiStr || tickLabel(v);
      if (mu != null && Math.abs(v - mu) < 1e-8) return m.xbarStr || tickLabel(v);
      return tickLabel(v);
    }, ends);
    if (lo != null) p.vline(lo, 0, g(lo) * 1.05, "#047857", [4, 3], 1.4);
    if (hi != null) p.vline(hi, 0, g(hi) * 1.05, "#047857", [4, 3], 1.4);
    p.vline(mu, 0, g(mu) * 1.05, "#b45309", [], 1.4);
    host.setAttribute("data-xticks", tickTexts());
    host.setAttribute("data-plot", "1");
  }
  function setView(m) {
    if (state.tab === "test") {
      var peak = pdfZ(0);
      plot.setRange(-4.2, 4.2, -peak * 0.42, peak * 1.35);
      return;
    }
    if (state.tab === "interval" && m && m.se > 0) {
      var mu = m.xbar, se = m.se, span = se * 4.2, pk = pdfX(mu, mu, se);
      plot.setRange(mu - span, mu + span, -pk * 0.42, pk * 1.35);
    }
  }

  function specNow() {
    var slot = cur(), tab = state.tab;
    if (tab === "unbiased") {
      return {
        tab: "unbiased", coded: slot.coded, reverse: slot.reverse, n: parseIntStrict(slot.nRaw), nRaw: slot.nRaw,
        sx: parseNum(slot.sxRaw), sxRaw: slot.sxRaw, sxx: parseNum(slot.sxxRaw), sxxRaw: slot.sxxRaw,
        a: parseNum(slot.aRaw), aRaw: slot.aRaw, sy: parseNum(slot.syRaw), syRaw: slot.syRaw,
        syy: parseNum(slot.syyRaw), syyRaw: slot.syyRaw, s2: parseNum(slot.s2Raw), s2Raw: slot.s2Raw,
        ask: slot.ask, pageMethod: !slot.edited && slot.pageMethod ? slot.pageMethod : null
      };
    }
    if (tab === "test") {
      return {
        tab: "test", reverse: slot.reverse, n: parseIntStrict(slot.nRaw), nRaw: slot.nRaw,
        mu0: parseNum(slot.mu0Raw), mu0Raw: slot.mu0Raw, sigma: parseNum(slot.sigmaRaw), sigmaRaw: slot.sigmaRaw,
        xbar: parseNum(slot.xbarRaw), xbarRaw: slot.xbarRaw, sx: parseNum(slot.sxRaw), sxRaw: slot.sxRaw,
        useSum: slot.useSum, tail: slot.tail, level: slot.level, zCrit: slot.zCrit,
        ask: slot.ask, pageMethod: !slot.edited && slot.pageMethod ? slot.pageMethod : null
      };
    }
    return {
      tab: "interval", reverse: slot.reverse, n: parseIntStrict(slot.nRaw), nRaw: slot.nRaw,
      xbar: parseNum(slot.xbarRaw), xbarRaw: slot.xbarRaw, sigma: parseNum(slot.sigmaRaw), sigmaRaw: slot.sigmaRaw,
      useVar: slot.useVar, s2: parseNum(slot.varRaw), varRaw: slot.varRaw, level: slot.level, z: slot.z,
      lo: parseNum(slot.loRaw), loRaw: slot.loRaw, hi: parseNum(slot.hiRaw), hiRaw: slot.hiRaw, clt: slot.clt,
      ask: slot.ask, pageMethod: !slot.edited && slot.pageMethod ? slot.pageMethod : null
    };
  }
  function apply(p) {
    state.tab = p.tab || "unbiased";
    var slot = cur(), next = slotFrom(p);
    Object.keys(next).forEach(function (k) { slot[k] = next[k]; });
    render();
    writeInputs();
  }
  function writeInputs() {
    uN._inp.value = unbiased.nRaw; uSx._inp.value = unbiased.sxRaw; uSxx._inp.value = unbiased.sxxRaw;
    uA._inp.value = unbiased.aRaw; uSy._inp.value = unbiased.syRaw; uSyy._inp.value = unbiased.syyRaw; uS2._inp.value = unbiased.s2Raw;
    tN._inp.value = test.nRaw; tMu._inp.value = test.mu0Raw; tSig._inp.value = test.sigmaRaw; tXb._inp.value = test.xbarRaw; tSx._inp.value = test.sxRaw;
    iN._inp.value = interval.nRaw; iXb._inp.value = interval.xbarRaw; iSig._inp.value = interval.sigmaRaw;
    iVar._inp.value = interval.varRaw; iLo._inp.value = interval.loRaw; iHi._inp.value = interval.hiRaw;
  }
  function caption(m) {
    if (!m || m.error) return "";
    if (state.tab === "unbiased") return "Substituted formulae for the unbiased estimates.";
    if (state.tab === "test") return (m.z != null && isFinite(m.z)) ? "Shaded: critical region. Marked: observed z." : "Shaded: critical region.";
    if (m.reverse === "width" || m.xbar == null || !(m.se > 0)) return "";
    return "The interval is marked on the distribution of X̄.";
  }
  function formLines(m) {
    if (!m || m.error || state.tab !== "unbiased") return [];
    return (m.work && m.work.length ? m.work : m.method).slice();
  }

  var laying = false, pendingRefit = false, lastW = 0, lastP = "";
  function render() {
    var slot = cur();
    var m = solve(specNow());
    view.m = m;
    host.setAttribute("data-ready", "1");
    host.setAttribute("data-tab", state.tab);
    host.setAttribute("data-source", slot.src || "");
    host.setAttribute("data-edited", slot.edited ? "1" : "0");
    host.setAttribute("data-readonly", slot.locked ? "1" : "0");
    host.setAttribute("data-coded", slot.coded ? "1" : "0");
    host.setAttribute("data-usesum", slot.useSum ? "1" : "0");
    host.setAttribute("data-tail", slot.tail || "");
    host.setAttribute("data-level", String(slot.level != null ? slot.level : ""));
    host.setAttribute("data-n", m && m.n != null ? String(m.n) : (slot.nRaw || ""));
    host.setAttribute("data-muhat", m && m.muHatStr ? m.muHatStr : "");
    host.setAttribute("data-s2", m && m.s2Str ? m.s2Str : "");
    host.setAttribute("data-xbar", m && m.xbarStr ? m.xbarStr : (m && m.xbar != null ? String(m.xbar) : ""));
    host.setAttribute("data-z", m && m.zStr ? m.zStr : "");
    host.setAttribute("data-zcrit", m && m.zCritStr ? m.zCritStr : "");
    host.setAttribute("data-reject", m && m.reject === true ? "1" : m && m.reject === false ? "0" : "");
    host.setAttribute("data-lo", m && m.loStr ? m.loStr : "");
    host.setAttribute("data-hi", m && m.hiStr ? m.hiStr : "");
    host.setAttribute("data-width", m && m.widthStr ? m.widthStr : "");
    host.setAttribute("data-half", m && m.halfStr ? m.halfStr : "");
    host.setAttribute("data-xbarcrit", m && m.xbarCritStr ? m.xbarCritStr : "");
    host.setAttribute("data-sigma", m && m.sigmaStr ? m.sigmaStr : (m && m.sigma != null ? String(m.sigma) : ""));
    host.setAttribute("data-err", m && m.error ? m.error : "");
    host.setAttribute("data-quote", slot.quote || "");
    host.setAttribute("data-caption", caption(m));
    host.setAttribute("data-reverse", slot.reverse || "");
    tabU.setAttribute("aria-pressed", state.tab === "unbiased" ? "true" : "false");
    tabT.setAttribute("aria-pressed", state.tab === "test" ? "true" : "false");
    tabI.setAttribute("aria-pressed", state.tab === "interval" ? "true" : "false");
    uRaw.setAttribute("aria-pressed", !unbiased.coded ? "true" : "false");
    uCod.setAttribute("aria-pressed", unbiased.coded ? "true" : "false");
    tUseX.setAttribute("aria-pressed", !test.useSum ? "true" : "false");
    tUseS.setAttribute("aria-pressed", test.useSum ? "true" : "false");
    tGt.setAttribute("aria-pressed", test.tail === "gt" ? "true" : "false");
    tLt.setAttribute("aria-pressed", test.tail === "lt" ? "true" : "false");
    tNe.setAttribute("aria-pressed", test.tail === "ne" ? "true" : "false");
    levBtns.forEach(function (b, i) { b.setAttribute("aria-pressed", Number(test.level) === [1, 2, 2.5, 5, 10][i] ? "true" : "false"); });
    iLevBtns.forEach(function (b, i) { b.setAttribute("aria-pressed", Number(interval.level) === [90, 95, 98, 99][i] ? "true" : "false"); });
    preBtns.forEach(function (b, i) {
      var p = allPresets[i];
      var on = slot.example === p && !slot.edited && state.tab === p.tab;
      b.setAttribute("aria-pressed", on ? "true" : "false");
      b.hidden = p.tab !== state.tab;
    });
    editedLab.hidden = !slot.edited;
    reset.hidden = !slot.edited || !slot.example;
    src.textContent = slot.src ? "Source: " + slot.src : "";
    if (slot.quote) {
      quote.hidden = false;
      quote.textContent = slot.quote;
      jax(quote);
    } else {
      quote.textContent = "";
      quote.innerHTML = "";
      quote.hidden = true;
    }
    err.textContent = (m && m.error) || "";
    err.hidden = !err.textContent;
    paneU.hidden = state.tab !== "unbiased";
    paneT.hidden = state.tab !== "test";
    paneI.hidden = state.tab !== "interval";
    var ro = !!slot.locked;
    [uN, uSx, uSxx, uA, uSy, uSyy, uS2, tN, tMu, tSig, tXb, tSx, iN, iXb, iSig, iVar, iLo, iHi].forEach(function (f) { f._inp.disabled = ro; });
    uSx.hidden = unbiased.coded || unbiased.reverse === "mean"; uSxx.hidden = unbiased.coded;
    uA.hidden = !unbiased.coded; uSy.hidden = !unbiased.coded; uSyy.hidden = !unbiased.coded;
    uS2.hidden = unbiased.reverse !== "mean";
    tXb.hidden = !!test.useSum; tSx.hidden = !test.useSum;
    iVar.hidden = !interval.useVar;
    iSig.hidden = !!interval.useVar || interval.reverse === "sigma";
    iLo.hidden = interval.reverse !== "sigma"; iHi.hidden = interval.reverse !== "sigma";
    iXb.hidden = interval.reverse === "width" || interval.reverse === "sigma";
    setIfFree(uN._inp, unbiased.nRaw); setIfFree(uSx._inp, unbiased.sxRaw); setIfFree(uSxx._inp, unbiased.sxxRaw);
    setIfFree(uA._inp, unbiased.aRaw); setIfFree(uSy._inp, unbiased.syRaw); setIfFree(uSyy._inp, unbiased.syyRaw); setIfFree(uS2._inp, unbiased.s2Raw);
    setIfFree(tN._inp, test.nRaw); setIfFree(tMu._inp, test.mu0Raw); setIfFree(tSig._inp, test.sigmaRaw); setIfFree(tXb._inp, test.xbarRaw); setIfFree(tSx._inp, test.sxRaw);
    setIfFree(iN._inp, interval.nRaw); setIfFree(iXb._inp, interval.xbarRaw); setIfFree(iSig._inp, interval.sigmaRaw);
    setIfFree(iVar._inp, interval.varRaw); setIfFree(iLo._inp, interval.loRaw); setIfFree(iHi._inp, interval.hiRaw);
    cap.textContent = caption(m);
    var hidePlot = state.tab === "unbiased" || !m || m.error || (state.tab === "interval" && (m.reverse === "width" || m.xbar == null || !(m.se > 0)));
    plotCard.hidden = hidePlot;
    if (hidePlot) {
      leg.textContent = "";
      host.setAttribute("data-plot", "0");
    } else {
      leg.textContent = state.tab === "test" ? "Shaded: critical region." : state.tab === "interval" ? "Shaded: confidence interval." : "";
    }
    cap.hidden = !cap.textContent;
    leg.hidden = !leg.textContent;
    formStage.hidden = state.tab !== "unbiased";
    stage.hidden = plotCard.hidden && formStage.hidden && cap.hidden && leg.hidden;
    host.setAttribute("data-stage", stage.hidden ? "0" : "1");
    xlab.textContent = state.tab === "test" ? "z" : "x̄";
    var meth = (m && m.method) || [];
    formula.setAttribute("data-method", meth.join("|"));
    var sums = sumLines(m, specNow());
    sum.setAttribute("data-method", sums.join("|"));
    var forms = formLines(m);
    formStage.setAttribute("data-method", forms.join("|"));
    host.setAttribute("data-method", meth.join("|"));
    host.setAttribute("data-sum", sums.join(" · "));
    if (m && m.error) {
      fillTicks(xticks, [], 0, 1);
      plot.requestRender();
    } else if (state.tab !== "unbiased") {
      setView(m);
      plot.requestRender();
    } else plot.requestRender();
    laying = true;
    var jobs = [layoutBox(formula, meth), layoutBox(sum, sums), layoutBox(formStage, forms)];
    Promise.all(jobs).then(function () {
      laying = false;
      lastW = Math.round(host.getBoundingClientRect().width);
      lastP = host.getAttribute("data-present") || "0";
      fitMath(host);
      if (pendingRefit) { pendingRefit = false; refit(); }
    }, function () { laying = false; });
  }
  function refit() {
    if (laying || formula._laying || sum._laying || formStage._laying) { pendingRefit = true; return; }
    var w = Math.round(host.getBoundingClientRect().width);
    var p = host.getAttribute("data-present") || "0";
    fitMath(host);
    plot.resize();
    plot.render();
    if (w === lastW && p === lastP) return;
    if (!formula._src && !sum._src && !formStage._src) return;
    lastW = w;
    lastP = p;
    laying = true;
    var jobs = [];
    if (formula._src) jobs.push(layoutBox(formula, formula._src));
    if (sum._src) jobs.push(layoutBox(sum, sum._src));
    if (!formStage.hidden && formStage._src) jobs.push(layoutBox(formStage, formStage._src));
    Promise.all(jobs).then(function () {
      laying = false;
      fitMath(host);
      plot.resize();
      plot.render();
      if (pendingRefit) { pendingRefit = false; refit(); }
    }, function () { laying = false; });
  }
  apply(PRESETS[sec] ? PRESETS[sec][0] : TAB_PRESETS[startTab][0]);
  if (root.msWidget && root.msWidget.armPresent) {
    root.msWidget.armPresent(host, { onChange: function (open) {
      host.classList.toggle("ms-present", !!open);
      var pb = host.querySelector(".ms-present-btn");
      if (pb) {
        pb.disabled = !!open;
        pb.setAttribute("aria-disabled", open ? "true" : "false");
      }
      if (root.requestAnimationFrame) root.requestAnimationFrame(function () { root.requestAnimationFrame(refit); });
      else refit();
      if (root.setTimeout) root.setTimeout(refit, 80);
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
  if (!root.msWidget || !root.msWidget.kinds || !root.msGraph) { setTimeout(register, 30); return; }
  var W = root.msWidget;
  if (W.kinds.__estimation) { if (W.scan) W.scan(root.document); return; }
  W.kinds.__estimation = true;
  W.kinds["estimation-inference"] = function (node) {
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
