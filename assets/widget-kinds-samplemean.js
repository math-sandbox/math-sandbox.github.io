(function (root) {
"use strict";
var E = root.msExact;
if (!E && typeof require === "function") E = require("./widget-exact.js");
var Q = E.Q;

function Phi(z) {
  var t = 1 / (1 + 0.2316419 * Math.abs(z));
  var d = 0.3989422804014327 * Math.exp(-z * z / 2);
  var p = d * t * (0.319381530 + t * (-0.356563782 + t * (1.781477937 + t * (-1.821255978 + t * 1.330274429))));
  return z >= 0 ? 1 - p : p;
}
function invPhi(p) {
  p = Number(p);
  if (!(p > 0) || !(p < 1)) return null;
  if (Math.abs(p - 0.5) < 1e-15) return 0;
  var a1 = -3.969683028665376e1, a2 = 2.209460984245205e2, a3 = -2.759285104469687e2, a4 = 1.383577509590705e2, a5 = -3.066479806614716e1, a6 = 2.506628277459239;
  var b1 = -5.447609879822406e1, b2 = 1.615858368580409e2, b3 = -1.556989798598866e2, b4 = 6.680131188771972e1, b5 = -1.328068155288572e1;
  var c1 = -7.784894002430293e-3, c2 = -3.223964580411365e-1, c3 = -2.400758277161838, c4 = -2.549732539343734, c5 = 4.374664141464858, c6 = 2.938163982698783;
  var d1 = 7.784695709041462e-3, d2 = 3.224671290700398e-1, d3 = 2.445134137142996, d4 = 3.754408661907416;
  var q, r, z, i, dens;
  if (p < 0.02425) {
    q = Math.sqrt(-2 * Math.log(p));
    z = (((((c1 * q + c2) * q + c3) * q + c4) * q + c5) * q + c6) / ((((d1 * q + d2) * q + d3) * q + d4) * q + 1);
  } else if (p > 0.97575) {
    q = Math.sqrt(-2 * Math.log(1 - p));
    z = -(((((c1 * q + c2) * q + c3) * q + c4) * q + c5) * q + c6) / ((((d1 * q + d2) * q + d3) * q + d4) * q + 1);
  } else {
    q = p - 0.5;
    r = q * q;
    z = (((((a1 * r + a2) * r + a3) * r + a4) * r + a5) * r + a6) * q / (((((b1 * r + b2) * r + b3) * r + b4) * r + b5) * r + 1);
  }
  dens = 0.3989422804014327;
  for (i = 0; i < 4; i++) z -= (Phi(z) - p) / (dens * Math.exp(-z * z / 2));
  return z;
}
function formatSf3(x) {
  if (!isFinite(x)) return "";
  if (x === 0) return "0";
  var neg = x < 0, ax = Math.abs(x);
  return (neg ? "-" : "") + ax.toPrecision(3);
}
function parseNum(s) {
  var q = Q.parse(String(s == null ? "" : s).trim());
  if (!q) return null;
  return Number(q[0]) / Number(q[1]);
}
function isInt(n) { return Number.isInteger(n); }
function p4(x) { return Number(x).toFixed(4); }
function inputQ(s) {
  var t = String(s == null ? "" : s).trim();
  if (!/^-?\d+(\/\d+)?$/.test(t)) return null;
  return Q.parse(t);
}
function shortOK(q) {
  if (!q) return false;
  var n = q[0] < 0n ? -q[0] : q[0];
  return n <= 9999n && q[1] > 0n && q[1] <= 9999n;
}
function fmtNice(x) {
  if (!isFinite(x)) return "";
  if (isInt(x)) return String(x);
  var t = Math.round(x * 1e4) / 1e4;
  if (isInt(t)) return String(t);
  return String(t);
}
function texShort(q) { return shortOK(q) ? Q.tex(q) : null; }
function strShort(q) { return shortOK(q) ? Q.str(q) : null; }
function minusTex(a, b) {
  var sb = fmtNice(b);
  return fmtNice(a) + (sb.charAt(0) === "-" ? "-(" + sb + ")" : "-" + sb);
}
function timesDiv(a, b, c) {
  var s = a + "\\times" + b;
  if (Number(c) !== 1) s += "\\div" + c;
  return s;
}
function pdf(x, mu, sd) {
  if (!(sd > 0)) return 0;
  var z = (x - mu) / sd;
  return Math.exp(-0.5 * z * z) / (sd * Math.sqrt(2 * Math.PI));
}
function convertScale(raw, toVar) {
  var v = parseNum(raw);
  if (v == null || !(v > 0)) return { raw: "", value: null };
  var q = inputQ(raw);
  if (toVar) {
    var vv = v * v;
    if (q && q[1] === 1n) return { raw: (q[0] * q[0]).toString(), value: vv };
    if (Math.abs(vv - Math.round(vv)) < 1e-9) return { raw: String(Math.round(vv)), value: vv };
    return { raw: fmtNice(vv), value: vv };
  }
  var s = Math.sqrt(v);
  if (q && q[1] === 1n && Math.abs(s - Math.round(s)) < 1e-9) return { raw: String(Math.round(s)), value: s };
  if (Math.abs(s - Math.round(s)) < 1e-9) return { raw: String(Math.round(s)), value: s };
  return { raw: fmtNice(s), value: s };
}
function near(a, b) {
  if (a == null || b == null || !isFinite(a) || !isFinite(b)) return false;
  return Math.abs(a - b) <= 1e-9 * Math.max(1, Math.abs(a), Math.abs(b));
}
function relNear(got, want) {
  if (got == null || want == null || !isFinite(got) || !isFinite(want)) return false;
  var d = Math.max(Math.abs(got), Math.abs(want), 1e-15);
  return Math.abs(got - want) / d <= 1e-3;
}
function pickTyped(cached, converted) {
  if (!converted || !converted.raw) return converted;
  if (cached == null || String(cached).trim() === "") return converted;
  return relNear(parseNum(cached), converted.value) ? { raw: String(cached), value: converted.value } : converted;
}
function toggleScale(slot, toVar) {
  if (!slot) return slot;
  if (toVar && !slot.useVar) {
    var want = pickTyped(slot._fromVar, convertScale(slot.sigmaRaw, true));
    if (want.raw) slot.varRaw = want.raw;
    slot.useVar = true;
  } else if (!toVar && slot.useVar) {
    var wantS = pickTyped(slot._fromSd, convertScale(slot.varRaw, false));
    if (wantS.raw) slot.sigmaRaw = wantS.raw;
    slot.useVar = false;
  }
  return slot;
}
function popVariance(spec) {
  spec = spec || {};
  if (!spec.useVar) {
    var s = spec.sigma != null && isFinite(spec.sigma) ? spec.sigma : parseNum(spec.sigmaRaw);
    if (s != null && s > 0) return s * s;
    return null;
  }
  var vp = parseNum(spec.varRaw != null ? spec.varRaw : (spec.varPop != null ? String(spec.varPop) : ""));
  if (vp != null && vp > 0) return vp;
  var s2 = spec.sigma != null && spec.sigma > 0 ? spec.sigma : parseNum(spec.sigmaRaw);
  return s2 != null && s2 > 0 ? s2 * s2 : null;
}
function niceStep(raw) {
  if (!(raw > 0) || !isFinite(raw)) return 1;
  var mag = Math.pow(10, Math.floor(Math.log10(raw))), err = raw / mag;
  return err >= 5 ? 5 * mag : err >= 2 ? 2 * mag : mag;
}
function niceTicks(lo, hi, count) {
  var span = hi - lo;
  if (!(span > 0) || !isFinite(span)) return [];
  var n = count != null && count > 0 ? count : 4;
  var step = niceStep(span / n), start = Math.ceil(lo / step) * step, out = [], x;
  for (x = start; x <= hi + step * 1e-9; x += step) {
    if (x >= lo - step * 1e-9 && x <= hi + step * 1e-9) out.push(+x.toPrecision(12));
  }
  return out;
}
function xTickValues(lo, hi, mu, extra) {
  var span = hi - lo;
  if (!(span > 0) || !isFinite(span)) return [];
  var step = niceStep(span / 4);
  var start = Math.ceil((lo + step * 0.02) / step) * step, out = [], x;
  for (x = start; x < hi - step * 0.02; x += step) out.push(+x.toPrecision(12));
  function put(v, force) {
    if (v == null || !isFinite(v) || v < lo || v > hi) return;
    var i, best = 0, bd = Infinity;
    for (i = 0; i < out.length; i++) {
      var d = Math.abs(out[i] - v);
      if (d < bd) { bd = d; best = i; }
    }
    if (!out.length) out.push(v);
    else if (bd < step * 0.45) out[best] = v;
    else if (force || bd >= step * 0.45) out.push(v);
  }
  put(mu, false);
  if (extra != null) {
    var extras = Array.isArray(extra) ? extra : [extra];
    extras.forEach(function (v) { put(v, true); });
  }
  out.sort(function (a, b) { return a - b; });
  var uniq = [];
  out.forEach(function (v) {
    if (!uniq.length || !near(uniq[uniq.length - 1], v)) uniq.push(v);
  });
  return uniq;
}

function simPop(mu, sigma, n) {
  if (mu == null || !isFinite(mu) || !(sigma > 0)) {
    return { error: "Simulation needs a mean and a positive standard deviation." };
  }
  if (!isInt(n) || n < 1) return { error: "Simulation needs an integer sample size n." };
  var i, j, s, out = [];
  for (i = 0; i < 400; i++) {
    s = 0;
    for (j = 0; j < n; j++) s += mu + sigma * (-Math.log(1 - Math.random()) - 1);
    out.push(s / n);
  }
  return { means: out };
}

function solve(spec) {
  spec = spec || {};
  var tab = spec.tab || "dist";
  var pop = spec.pop === "normal" ? "normal" : "unknown";
  var method = [];
  function fail(msg) { return { error: msg, method: [], tab: tab, pop: pop }; }

  var n = spec.n, sigma = spec.sigma, mu = spec.mu;
  var muRaw = spec.muRaw != null ? spec.muRaw : (mu != null ? String(mu) : "");
  var sigRaw = spec.sigmaRaw != null ? spec.sigmaRaw : (sigma != null ? String(sigma) : "");
  var varRaw = spec.varRaw != null ? spec.varRaw : (spec.varPop != null ? String(spec.varPop) : "");
  var nRaw = spec.nRaw != null ? spec.nRaw : (n != null ? String(n) : "");
  if (String(muRaw).trim() !== "" && parseNum(muRaw) == null) return fail("Mean must be a number.");
  if (String(sigRaw).trim() !== "" && !spec.useVar && parseNum(sigRaw) == null) return fail("Standard deviation must be a number.");
  if (String(nRaw).trim() !== "" && parseNum(nRaw) == null && tab !== "prob") return fail("Sample size n must be an integer from 1 to 500.");

  var qSig = inputQ(sigRaw);
  var qN = n != null && isInt(n) ? Q.make(n) : null;
  var qMu = inputQ(muRaw);
  if (spec.useVar) {
    var qVarIn = inputQ(varRaw);
    var vIn = parseNum(varRaw);
    if (vIn == null || !(vIn > 0)) return fail("Variance must be greater than 0.");
    spec._varQ = qVarIn;
    spec._varN = vIn;
    sigma = Math.sqrt(vIn);
    if (qVarIn && qVarIn[1] === 1n && Math.abs(sigma - Math.round(sigma)) < 1e-12) qSig = Q.make(Math.round(sigma));
    else qSig = null;
  }

  if (tab === "dist" && spec.findNvar) {
    if (!spec.useVar) {
      var sNow = spec.sigma != null && isFinite(spec.sigma) ? spec.sigma : parseNum(spec.sigmaRaw);
      if (sNow == null) return fail("Standard deviation must be a number.");
      if (!(sNow > 0)) return fail("Standard deviation must be greater than 0.");
    }
    var vp = popVariance(spec);
    if (!spec.useVar) {
      var named = parseNum(spec.varRaw);
      if (named != null && named > 0 && vp != null && relNear(vp, named)) vp = named;
    }
    var vb = parseNum(spec.varBarRaw != null ? spec.varBarRaw : String(spec.varBar));
    if (vp == null || !(vp > 0)) return fail("Variance must be greater than 0.");
    if (vb == null || !(vb > 0)) return fail("Variance of the sample mean must be greater than 0.");
    if (!(vb < vp)) return fail("The variance of the sample mean cannot be greater than or equal to the population variance.");
    var nF = vp / vb;
    var nShow = isInt(nF) || Math.abs(nF - Math.round(nF)) < 1e-9 ? String(Math.round(nF)) : formatSf3(nF);
    var vpD = fmtNice(vp), vbD = fmtNice(vb);
    var qVpSrc = spec.useVar ? (spec.varRaw != null ? spec.varRaw : String(spec.varPop)) : vpD;
    var qVp = inputQ(qVpSrc);
    var qVb = inputQ(spec.varBarRaw != null ? spec.varBarRaw : String(spec.varBar));
    if (qVp && qVb && shortOK(Q.div(qVp, qVb))) {
      var nQ = Q.div(qVp, qVb);
      if (near(Number(nQ[0]) / Number(nQ[1]), nF)) nShow = strShort(nQ) || nShow;
    }
    method.push("\\dfrac{" + vpD + "}{n}=" + vbD);
    method.push("n=\\dfrac{" + vpD + "}{" + vbD + "}");
    method.push("n=" + nShow);
    var mu0 = mu != null && isFinite(mu) ? mu : 0;
    return {
      error: "", method: method, tab: tab, pop: pop, findNvar: true,
      n: nF, nStr: nShow, varPop: vpD, varBar: vbD, varStr: vbD,
      statement: "", mu: mu0, sigma: Math.sqrt(vp), se: Math.sqrt(vb), p: null
    };
  }

  if (tab === "prob" && spec.mode === "n") {
    var p = spec.p, c = spec.c, dir = spec.dir === "gt" ? "gt" : "lt";
    if (sigma == null || !(sigma > 0)) return fail("Standard deviation must be greater than 0.");
    if (mu == null || !isFinite(mu)) return fail("Mean is needed.");
    if (!(p > 0) || !(p < 1)) return fail("Probability must be between 0 and 1.");
    if (c == null || !isFinite(c)) return fail("The value of c is needed.");
    if (c === mu) return fail("c cannot equal the mean.");
    var zRaw = dir === "lt" ? invPhi(p) : invPhi(1 - p);
    if (zRaw == null) return fail("Probability must be between 0 and 1.");
    var z = Math.round(zRaw * 1e4) / 1e4;
    if (z * (c - mu) < 0) return fail("This probability is not possible for that value of c.");
    var gap = Math.abs(c - mu);
    var az = Math.abs(z);
    var root = az * sigma / gap;
    var nVal = root * root;
    if (!(nVal > 1) || nVal === Infinity) return fail("The variance of the sample mean cannot be greater than or equal to the population variance.");
    var zD = fmtNice(z), azD = fmtNice(az), sigD = fmtNice(sigma), gapD = fmtNice(gap), rootD = fmtNice(root);
    var nExact = fmtNice(nVal), nSf = formatSf3(nVal);
    method.push("z=" + zD);
    method.push("\\sqrt{n}=" + timesDiv(azD, sigD, gapD));
    method.push("=" + rootD);
    method.push("n=" + nExact);
    if (nSf !== nExact) method.push("n=" + nSf);
    var statement = pop === "normal"
      ? "exact"
      : (nVal >= 30
        ? "approximately normal by the central limit theorem"
        : "n is small and the population is not known to be normal, so the normal distribution is not assumed");
    return {
      error: "", method: method, tab: tab, pop: pop, mode: "n",
      mu: mu, sigma: sigma, c: c, p: p, pStr: p4(p), z: z, zStr: zD,
      sqrtN: root, sqrtNStr: rootD, n: Number(nSf), nStr: nSf, nExact: nExact, dir: dir,
      statement: statement
    };
  }

  if (n == null || !isInt(n) || n < 1 || n > 500) return fail("Sample size n must be an integer from 1 to 500.");
  if (sigma == null || !(sigma > 0)) return fail("Standard deviation must be greater than 0.");

  var se = sigma / Math.sqrt(n);
  var qVar = null, varStr = "", varDec = "";
  if (spec.useVar && spec._varN > 0) {
    var vBar = spec._varN / n;
    if (spec._varQ && qN) {
      qVar = Q.div(spec._varQ, qN);
      var ss = strShort(qVar);
      varStr = ss || fmtNice(vBar);
    } else varStr = fmtNice(vBar);
    varDec = fmtNice(vBar);
  } else if (qSig && qN) {
    qVar = Q.div(Q.mul(qSig, qSig), qN);
    var ss2 = strShort(qVar);
    varStr = ss2 || fmtNice(Number(qVar[0]) / Number(qVar[1]));
    varDec = fmtNice(Number(qVar[0]) / Number(qVar[1]));
  } else {
    varStr = fmtNice(sigma * sigma / n);
    varDec = varStr;
  }
  var k = Math.sqrt(n), seStr = "", seDec = fmtNice(se);
  var qSe = null;
  if (isInt(k) && qSig) {
    qSe = Q.div(qSig, Q.make(k));
    seStr = strShort(qSe) || seDec;
    seDec = fmtNice(Number(qSe[0]) / Number(qSe[1]));
    if (qSe[1] === 1n) seDec = qSe[0].toString();
  } else {
    seStr = seDec;
  }
  var assumed = pop === "normal" || n >= 30;
  var statement = pop === "normal"
    ? "exact"
    : (n >= 30
      ? "approximately normal by the central limit theorem"
      : "n is small and the population is not known to be normal, so the normal distribution is not assumed");

  if (tab === "dist") {
    if (pop === "normal") {
      method.push("\\text{the population is normal,}");
      method.push("\\text{so }\\bar{X}\\text{ is exact}");
    } else if (n >= 30) {
      method.push("n=" + n + "\\text{ is large, so}");
      method.push("\\text{by the central limit theorem}");
      method.push("\\bar{X}\\text{ is approximately normal}");
    } else {
      method.push("n=" + n + "\\text{ is small and the}");
      method.push("\\text{population is not known to be}");
      method.push("\\text{normal, so the normal}");
      method.push("\\text{distribution is not assumed}");
    }
    if (mu != null && isFinite(mu)) method.push("\\text{Mean }" + fmtNice(mu));
    if (spec.useVar) {
      var vpS = spec._varQ && spec._varQ[1] === 1n ? spec._varQ[0].toString() : fmtNice(spec._varN);
      method.push("\\dfrac{" + vpS + "}{" + n + "}=" + varDec);
    } else if (qSig && qSig[1] === 1n && isInt(n)) {
      method.push("\\dfrac{" + qSig[0].toString() + "^2}{" + n + "}=" + varDec);
    } else {
      method.push("\\mathrm{Var}(\\bar{X})=" + (texShort(qVar) || varDec));
    }
    if (isInt(k) && qSig) {
      method.push("\\dfrac{" + (qSig[1] === 1n ? qSig[0].toString() : fmtNice(sigma)) + "}{" + Math.round(k) + "}=" + seDec);
    }
    if (pop !== "normal" && n >= 30) method.push("\\text{exact if }X\\text{ is normal}");
    return {
      error: "", method: method, tab: tab, pop: pop, statement: statement, assumed: assumed,
      mu: mu, sigma: sigma, n: n, se: se, seStr: seStr, seDec: seDec,
      varXbar: sigma * sigma / n, varStr: varStr, varDec: varDec
    };
  }

  if (mu == null || !isFinite(mu)) return fail("Mean is needed.");
  var kind = spec.kind || "gt";
  var zAssume = pop !== "normal" && n < 30;
  if (zAssume) statement = "the z-value is computed assuming X̄ is normal";
  var varN = texShort(qVar) || varDec;
  var sdN = seDec;
  if (!zAssume) {
    method.push("\\bar{X}\\sim\\mathrm{N}(" + fmtNice(mu) + ", " + varN + ")");
    method.push("\\text{standard deviation }" + sdN);
  } else {
    method.push("\\text{standard deviation }" + (texShort(qSe) || sdN));
  }

  function zOf(cv) {
    var zN = (cv - mu) / se;
    var qC = inputQ(String(cv));
    var zQ = qC && qMu && qSe ? Q.div(Q.sub(qC, qMu), qSe) : null;
    if (zQ && !shortOK(zQ)) zQ = null;
    return { z: zN, q: zQ, str: zQ ? strShort(zQ) : fmtNice(zN), dec: fmtNice(zN) };
  }
  function zLine(cv, zo, split) {
    var head = "z=\\dfrac{" + minusTex(cv, mu) + "}{" + sdN + "}";
    var zd = fmtNice(zo.z);
    var zsf = formatSf3(zo.z);
    if (split) {
      method.push(head);
      method.push("=" + (zo.q && zo.q[1] !== 1n ? Q.tex(zo.q) : zd));
      return zo.q && zo.q[1] !== 1n ? (zd.length < 4 ? zd : zsf) : zd;
    }
    if (zo.q && zo.q[1] !== 1n && zd.length >= 4) {
      method.push(head);
      method.push("=" + Q.tex(zo.q));
      method.push("=" + zsf);
      return zsf;
    }
    method.push(head + "=" + zd);
    return zd;
  }

  if (kind === "between") {
    var a = spec.c1, b = spec.c2;
    if (a == null || b == null || !isFinite(a) || !isFinite(b)) return fail("Both values are needed.");
    if (!(a < b)) return fail("The lower value must be less than the upper value.");
    var za = zOf(a), zb = zOf(b);
    var P = Phi(zb.z) - Phi(za.z), pStr = p4(P);
    var zda = zLine(a, za, true), zdb = zLine(b, zb, true);
    method.push("P(" + fmtNice(a) + "<\\bar{X}<" + fmtNice(b) + ")");
    method.push("=\\Phi(" + zdb + ")-\\Phi(" + zda + ")");
    method.push("=" + pStr);
    if (zAssume) method.push("\\text{assuming }\\bar{X}\\text{ is normal}");
    return {
      error: "", method: method, tab: tab, pop: pop, statement: statement, assumed: true,
      mu: mu, sigma: sigma, n: n, se: se, seStr: seStr, seDec: seDec,
      varXbar: sigma * sigma / n, varStr: varStr, varDec: varDec,
      kind: "between", c1: a, c2: b, z: zb.z, zStr: zb.str, zDec: zb.dec,
      p: P, pStr: pStr, phi: Phi(zb.z)
    };
  }

  var c0 = spec.c;
  if (c0 == null || !isFinite(c0)) return fail("The value of c is needed.");
  var zo = zOf(c0);
  var zd = zLine(c0, zo);
  var phi = Phi(zo.z), phiS = p4(phi), Pv, pS;
  if (kind === "lt") {
    Pv = phi;
    pS = phiS;
    method.push("P(\\bar{X}<" + fmtNice(c0) + ")=\\Phi(" + zd + ")");
    method.push("=" + pS);
  } else {
    Pv = 1 - phi;
    pS = p4(1 - Number(phiS));
    method.push("P(\\bar{X}>" + fmtNice(c0) + ")=1-\\Phi(" + zd + ")");
    method.push("1-" + phiS + "=" + pS);
  }
  if (zAssume) method.push("\\text{assuming }\\bar{X}\\text{ is normal}");
  return {
    error: "", method: method, tab: tab, pop: pop, statement: statement, assumed: true,
    mu: mu, sigma: sigma, n: n, se: se, seStr: seStr, seDec: seDec,
    varXbar: sigma * sigma / n, varStr: varStr, varDec: varDec,
    kind: kind, c: c0, z: zo.z, zStr: zo.str, zDec: zd, zSf: formatSf3(zo.z),
    p: Pv, pStr: pS, phi: phi, phiStr: phiS
  };
}

var PRESETS = {
  "S2-5.2": [
    {
      id: "we1", label: "Worked example 1", src: "S2-5.2 Worked example 1",
      text: "\\(X\\) has mean 40 and standard deviation 15. Describe the distribution of the mean of a random sample of 50 values of \\(X\\).",
      tab: "dist", mu: 40, sigma: 15, n: 50, pop: "unknown", useVar: false
    },
    {
      id: "we2", label: "Worked example 2", src: "S2-5.2 Worked example 2",
      text: "\\(X\\sim\\mathrm{N}(80, 100)\\). A random sample of 25 values is taken. Find \\(P(\\bar{X}\\gt 83)\\).",
      tab: "prob", mu: 80, sigma: 10, n: 25, pop: "normal", useVar: true, varPop: 100, kind: "gt", c: 83, mode: "p"
    },
    {
      id: "pp1", label: "Past paper MJ19 Q2", src: "Past paper 9709/72/M/J/19 Q2",
      text: "The random variable \\(X\\) has mean 372 and standard deviation 54. (i) Describe fully the distribution of the mean of a random sample of 36 values of \\(X\\). [3] (ii) The distribution in part (i) might be either exact or approximate. State a condition under which the distribution is exact. [1]",
      tab: "dist", mu: 372, sigma: 54, n: 36, pop: "unknown", useVar: false
    },
    {
      id: "pp2", label: "Past paper ON18 Q3", src: "Past paper 9709/71/O/N/18 Q3",
      text: "A population has mean 12 and standard deviation 2.5. A large random sample of size \\(n\\) is chosen from this population and the sample mean is denoted by \\(\\bar{X}\\). Given that \\(P(\\bar{X}<12.2)=0.975\\), correct to 3 significant figures, find the value of \\(n\\). [4]",
      tab: "prob", mu: 12, sigma: 2.5, pop: "unknown", useVar: false, mode: "n", dir: "lt", c: 12.2, p: 0.975
    },
    {
      id: "qc1", label: "Quick check 1", src: "S2-5.2 Quick check 1",
      text: "\\(X\\) has standard deviation 12. Find the standard deviation of the mean of a random sample of 36 values of \\(X\\).",
      tab: "dist", sigma: 12, n: 36, pop: "unknown", useVar: false
    },
    {
      id: "qc2", label: "Quick check 2", src: "S2-5.2 Quick check 2",
      text: "\\(X\\) has variance 12. The mean of a random sample of \\(n\\) values has variance 0.6. Find \\(n\\).",
      tab: "dist", findNvar: true, useVar: true, varPop: 12, varBar: 0.6, pop: "unknown"
    },
    {
      id: "qc3", label: "Quick check 3", src: "S2-5.2 Quick check 3",
      text: "\\(X\\) has mean 50 and standard deviation 6. For a random sample of 16 values, find the \\(z\\)-value used for \\(P(\\bar{X}\\gt 52)\\).",
      tab: "prob", mu: 50, sigma: 6, n: 16, pop: "unknown", useVar: false, kind: "gt", c: 52, mode: "p"
    }
  ]
};
var SHOW = {
  "S2-5.2-QC1-gen": {
    tab: "dist", sigma: 12, n: 36, pop: "unknown", useVar: false,
    src: "S2-5.2 Quick check 1", label: "Quick check 1",
    text: "\\(X\\) has standard deviation 12. Find the standard deviation of the mean of a random sample of 36 values of \\(X\\)."
  },
  "S2-5.2-QC2-gen": {
    tab: "dist", findNvar: true, useVar: true, varPop: 12, varBar: 0.6, pop: "unknown",
    src: "S2-5.2 Quick check 2", label: "Quick check 2",
    text: "\\(X\\) has variance 12. The mean of a random sample of \\(n\\) values has variance 0.6. Find \\(n\\)."
  },
  "S2-5.2-QC3-gen": {
    tab: "prob", mu: 50, sigma: 6, n: 16, pop: "unknown", useVar: false, kind: "gt", c: 52, mode: "p",
    src: "S2-5.2 Quick check 3", label: "Quick check 3",
    text: "\\(X\\) has mean 50 and standard deviation 6. For a random sample of 16 values, find the \\(z\\)-value used for \\(P(\\bar{X}\\gt 52)\\)."
  },
  "S2-5.2-PP-9709-72-MJ19-Q2": {
    tab: "dist", mu: 372, sigma: 54, n: 36, pop: "unknown", useVar: false,
    src: "Past paper 9709/72/M/J/19 Q2", label: "Past paper MJ19 Q2",
    text: "The random variable \\(X\\) has mean 372 and standard deviation 54. (i) Describe fully the distribution of the mean of a random sample of 36 values of \\(X\\). [3] (ii) The distribution in part (i) might be either exact or approximate. State a condition under which the distribution is exact. [1]"
  },
  "S2-5.2-PP-9709-71-ON18-Q3": {
    tab: "prob", mu: 12, sigma: 2.5, pop: "unknown", useVar: false, mode: "n", dir: "lt", c: 12.2, p: 0.975,
    src: "Past paper 9709/71/O/N/18 Q3", label: "Past paper ON18 Q3",
    text: "A population has mean 12 and standard deviation 2.5. A large random sample of size \\(n\\) is chosen from this population and the sample mean is denoted by \\(\\bar{X}\\). Given that \\(P(\\bar{X}<12.2)=0.975\\), correct to 3 significant figures, find the value of \\(n\\). [4]"
  }
};
var QUESTIONS = {
  "S2-5.2": ["S2-5.2-QC1-gen", "S2-5.2-QC2-gen", "S2-5.2-QC3-gen", "S2-5.2-PP-9709-72-MJ19-Q2", "S2-5.2-PP-9709-71-ON18-Q3"]
};

var api = {
  solve: solve, Phi: Phi, invPhi: invPhi, formatSf3: formatSf3, parseNum: parseNum,
  convertScale: convertScale, toggleScale: toggleScale, popVariance: popVariance, xTickValues: xTickValues, niceTicks: niceTicks,
  simPop: simPop, presets: PRESETS, show: SHOW, questions: QUESTIONS, Q: Q, pdf: pdf
};
root.msSampleMean = api;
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
  node.querySelectorAll(".ms-sm-line > mjx-container, .ms-sm-quote > mjx-container, .ms-sm-note > mjx-container, .ms-sm-sum > mjx-container").forEach(function (mjx) {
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
function field(aria, onInput) {
  var lab = el("label", "ms-sm-field");
  lab.appendChild(el("span", "ms-sm-flab", aria));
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

function mount(host) {
  var secNode = host.closest("[data-section]") || host.closest("[data-sec]");
  var sec = (secNode ? (secNode.getAttribute("data-section") || secNode.getAttribute("data-sec") || "") : "") || "S2-5.2";
  var list = PRESETS[sec] || PRESETS["S2-5.2"];
  var dist = { muRaw: "40", sigmaRaw: "15", varRaw: "225", nRaw: "50", useVar: false, pop: "unknown", findNvar: false, varBarRaw: "", src: "", quote: "", example: null, edited: false };
  var prob = { muRaw: "80", sigmaRaw: "10", varRaw: "100", nRaw: "25", useVar: true, pop: "normal", kind: "gt", cRaw: "83", c1Raw: "78", c2Raw: "82", mode: "p", pRaw: "0.975", dir: "lt", src: "", quote: "", example: null, edited: false };
  var state = { tab: "dist", means: null, simErr: "" };
  function cur() { return state.tab === "prob" ? prob : dist; }
  host.classList.add("ms-ch6");
  host.tabIndex = 0;
  var head = el("p", "ms-ch6-h", "Distribution of the sample mean");
  var tabs = el("div", "ms-ch6-seg");
  tabs.setAttribute("role", "group");
  tabs.setAttribute("aria-label", "Tab");
  var tabD = btn("Distribution", function () { state.tab = "dist"; render(); }, "Distribution");
  var tabP = btn("Probability", function () { state.tab = "prob"; render(); }, "Probability");
  tabs.appendChild(tabD);
  tabs.appendChild(tabP);
  var pres = el("div", "ms-sm-pres");
  pres.setAttribute("role", "group");
  pres.setAttribute("aria-label", "Examples");
  var preBtns = list.map(function (p) {
    var b = btn("", function () { apply(p); }, p.label);
    b.className = "ms-sm-pre";
    b.appendChild(el("span", "ms-sm-pname", p.label));
    b.appendChild(el("span", "ms-sm-psrc", "Source: " + p.src));
    pres.appendChild(b);
    return b;
  });
  var editedLab = el("span", "ms-sm-edited", "edited");
  var reset = btn("Reset to example", function () { if (cur().example) apply(cur().example); }, "Reset to example");
  reset.className = "ms-sm-reset";
  var src = el("p", "ms-sm-src", "");
  var quote = el("p", "ms-sm-quote", "");
  var err = el("p", "ms-ch6-err", "");

  function mark(slot) { slot.edited = true; state.means = null; state.simErr = ""; render(); }
  function setScale(slot, useVar) {
    toggleScale(slot, useVar);
    mark(slot);
    writeInputs();
  }
  var paneD = el("div", "ms-sm-pane");
  var paneP = el("div", "ms-sm-pane");
  paneP.hidden = true;
  var dMu = field("Population mean μ", function (inp) { dist.muRaw = inp.value; mark(dist); });
  var dSig = field("Population standard deviation σ", function (inp) { dist.sigmaRaw = inp.value; dist.useVar = false; dist._fromSd = inp.value; dist._fromVar = null; mark(dist); });
  var dVar = field("Population variance σ²", function (inp) { dist.varRaw = inp.value; dist.useVar = true; dist._fromVar = inp.value; dist._fromSd = null; mark(dist); });
  var dN = field("Sample size n", function (inp) { dist.nRaw = inp.value; dist.findNvar = false; mark(dist); });
  var dVb = field("Variance of the sample mean", function (inp) { dist.varBarRaw = inp.value; dist.findNvar = true; mark(dist); });
  var dFields = el("div", "ms-sm-fields");
  [dMu, dSig, dVar, dN, dVb].forEach(function (f) { dFields.appendChild(f); });
  var nSlide = el("div", "ms-sm-slide");
  nSlide.appendChild(el("span", "ms-sm-flab", "n slider"));
  var nRange = root.document.createElement("input");
  nRange.type = "range";
  nRange.min = "1";
  nRange.max = "500";
  nRange.step = "1";
  nRange.setAttribute("aria-label", "Sample size slider");
  nRange.addEventListener("input", function () {
    dist.nRaw = nRange.value;
    dist.findNvar = false;
    dist.edited = true;
    state.means = null;
    render();
  });
  nSlide.appendChild(nRange);
  var dGoal = el("div", "ms-sm-chips");
  dGoal.setAttribute("role", "group");
  dGoal.setAttribute("aria-label", "Distribution mode");
  var dDesc = btn("Describe X̄", function () { dist.findNvar = false; mark(dist); }, "Describe X̄");
  var dFind = btn("Find n from Var(X̄)", function () {
    if (!dist.useVar) {
      var cv = convertScale(dist.sigmaRaw, true);
      if (!cv.raw) {
        dist.findNvar = true;
        mark(dist);
        writeInputs();
        return;
      }
      dist.varRaw = cv.raw;
    }
    dist.findNvar = true;
    dist.useVar = true;
    mark(dist);
    writeInputs();
  }, "Find n from Var(X̄)");
  dDesc.className = "ms-sm-chip";
  dFind.className = "ms-sm-chip";
  dGoal.appendChild(dDesc);
  dGoal.appendChild(dFind);
  var dPop = el("div", "ms-sm-chips");
  dPop.setAttribute("role", "group");
  dPop.setAttribute("aria-label", "Population type");
  var dNorm = btn("normal", function () { dist.pop = "normal"; mark(dist); }, "normal");
  var dUnk = btn("not normal or unknown", function () { dist.pop = "unknown"; mark(dist); }, "not normal or unknown");
  dNorm.className = "ms-sm-chip";
  dUnk.className = "ms-sm-chip";
  dPop.appendChild(dNorm);
  dPop.appendChild(dUnk);
  var dScale = el("div", "ms-sm-chips");
  dScale.setAttribute("role", "group");
  dScale.setAttribute("aria-label", "Scale");
  var dUseS = btn("standard deviation σ", function () { setScale(dist, false); }, "standard deviation σ");
  var dUseV = btn("variance σ²", function () { setScale(dist, true); }, "variance σ²");
  dUseS.className = "ms-sm-chip";
  dUseV.className = "ms-sm-chip";
  dScale.appendChild(dUseS);
  dScale.appendChild(dUseV);
  var sim = btn("Simulate", function () {
    var sp = specNow();
    var r = simPop(sp.mu, sp.sigma, sp.n);
    if (r.error) { state.means = null; state.simErr = r.error; render(); return; }
    state.simErr = "";
    state.means = r.means;
    render();
  }, "Simulate");
  sim.className = "ms-sm-sim";
  paneD.appendChild(dGoal);
  paneD.appendChild(dFields);
  paneD.appendChild(nSlide);
  paneD.appendChild(dPop);
  paneD.appendChild(dScale);
  paneD.appendChild(sim);

  var pMu = field("Population mean μ", function (inp) { prob.muRaw = inp.value; mark(prob); });
  var pSig = field("Population standard deviation σ", function (inp) { prob.sigmaRaw = inp.value; prob.useVar = false; prob._fromSd = inp.value; prob._fromVar = null; mark(prob); });
  var pVar = field("Population variance σ²", function (inp) { prob.varRaw = inp.value; prob.useVar = true; prob._fromVar = inp.value; prob._fromSd = null; mark(prob); });
  var pN = field("Sample size n", function (inp) { prob.nRaw = inp.value; mark(prob); });
  var pC = field("Value c", function (inp) { prob.cRaw = inp.value; mark(prob); });
  var pC1 = field("Lower value c₁", function (inp) { prob.c1Raw = inp.value; mark(prob); });
  var pC2 = field("Upper value c₂", function (inp) { prob.c2Raw = inp.value; mark(prob); });
  var pP = field("Probability p", function (inp) { prob.pRaw = inp.value; mark(prob); });
  var pFields = el("div", "ms-sm-fields");
  [pMu, pSig, pVar, pN, pC, pC1, pC2, pP].forEach(function (f) { pFields.appendChild(f); });
  var pMode = el("div", "ms-sm-chips");
  pMode.setAttribute("role", "group");
  pMode.setAttribute("aria-label", "Mode");
  var mP = btn("Find probability", function () { prob.mode = "p"; mark(prob); }, "Find probability");
  var mN = btn("Find n", function () { prob.mode = "n"; if (prob.kind === "between") { prob.kind = "lt"; prob.dir = "lt"; } mark(prob); }, "Find n");
  mP.className = "ms-sm-chip";
  mN.className = "ms-sm-chip";
  pMode.appendChild(mP);
  pMode.appendChild(mN);
  var pKind = el("div", "ms-sm-chips");
  pKind.setAttribute("role", "group");
  pKind.setAttribute("aria-label", "Inequality");
  var kGt = btn("P(X̄ > c)", function () { prob.kind = "gt"; prob.dir = "gt"; mark(prob); }, "P(X̄ > c)");
  var kLt = btn("P(X̄ < c)", function () { prob.kind = "lt"; prob.dir = "lt"; mark(prob); }, "P(X̄ < c)");
  var kBt = btn("P(c₁ < X̄ < c₂)", function () { prob.kind = "between"; prob.mode = "p"; mark(prob); }, "P(c₁ < X̄ < c₂)");
  kGt.className = "ms-sm-chip";
  kLt.className = "ms-sm-chip";
  kBt.className = "ms-sm-chip";
  pKind.appendChild(kGt);
  pKind.appendChild(kLt);
  pKind.appendChild(kBt);
  var pPop = el("div", "ms-sm-chips");
  pPop.setAttribute("role", "group");
  pPop.setAttribute("aria-label", "Population type");
  var pNorm = btn("normal", function () { prob.pop = "normal"; mark(prob); }, "probability population normal");
  var pUnk = btn("not normal or unknown", function () { prob.pop = "unknown"; mark(prob); }, "probability population not normal or unknown");
  pNorm.className = "ms-sm-chip";
  pUnk.className = "ms-sm-chip";
  pPop.appendChild(pNorm);
  pPop.appendChild(pUnk);
  var pScale = el("div", "ms-sm-chips");
  pScale.setAttribute("role", "group");
  pScale.setAttribute("aria-label", "Scale");
  var pUseS = btn("standard deviation σ", function () { setScale(prob, false); }, "probability standard deviation σ");
  var pUseV = btn("variance σ²", function () { setScale(prob, true); }, "probability variance σ²");
  pUseS.className = "ms-sm-chip";
  pUseV.className = "ms-sm-chip";
  pScale.appendChild(pUseS);
  pScale.appendChild(pUseV);
  paneP.appendChild(pFields);
  paneP.appendChild(pMode);
  paneP.appendChild(pKind);
  paneP.appendChild(pPop);
  paneP.appendChild(pScale);

  var stage = el("div", "ms-sm-stage");
  var plotCard = el("div", "ms-ch6-plotcard");
  var cv = el("div", "ms-ch6-cv");
  var ylab = el("span", "ms-sm-ylab", "pdf");
  var plotHost = el("div", "ms-sm-plot");
  var canvas = root.document.createElement("canvas");
  var ns = "http://www.w3.org/2000/svg";
  function svgTicks() {
    var s = root.document.createElementNS(ns, "svg");
    s.setAttribute("class", "ms-sm-xticks");
    s.setAttribute("aria-hidden", "true");
    return s;
  }
  var xticks = svgTicks();
  plotHost.appendChild(canvas);
  plotHost.appendChild(xticks);
  var xlab = el("span", "ms-sm-xlab", "μ");
  cv.appendChild(ylab);
  cv.appendChild(plotHost);
  cv.appendChild(xlab);
  plotCard.appendChild(cv);
  var histWrap = el("div", "ms-sm-hist");
  histWrap.hidden = true;
  var histTitle = el("p", "ms-sm-hist-title", "Histogram of sample means (skewed population)");
  var histPlot = el("div", "ms-sm-hist-plot");
  var histCv = root.document.createElement("canvas");
  histCv.setAttribute("aria-label", "Histogram of simulated sample means");
  var histTicks = svgTicks();
  histPlot.appendChild(histCv);
  histPlot.appendChild(histTicks);
  histWrap.appendChild(histTitle);
  histWrap.appendChild(histPlot);
  var cap = el("p", "ms-sm-cap", "");
  var leg = el("p", "ms-sm-leg", "Dashed: X. Solid: X̄.");
  stage.appendChild(plotCard);
  stage.appendChild(histWrap);
  stage.appendChild(leg);
  stage.appendChild(cap);
  var formula = el("div", "ms-ch6-formula ms-sm-method");
  var sum = el("p", "ms-sm-sum", "");
  var note = el("p", "ms-sm-note", "");
  var qs = el("details", "ms-sm-qs");
  var ctl = el("div", "ms-sm-ctl");
  ctl.appendChild(tabs);
  ctl.appendChild(pres);
  ctl.appendChild(editedLab);
  ctl.appendChild(reset);
  ctl.appendChild(src);
  ctl.appendChild(quote);
  ctl.appendChild(err);
  ctl.appendChild(paneD);
  ctl.appendChild(paneP);
  host.appendChild(head);
  host.appendChild(ctl);
  host.appendChild(stage);
  host.appendChild(formula);
  host.appendChild(sum);
  host.appendChild(note);
  host.appendChild(qs);

  var view = { m: null };
  var plot = new root.msGraph.Plot(canvas, draw, { xName: " ", yName: " ", cursor: "default", bare: true });

  function tickLabel(v) {
    if (v == null || !isFinite(v)) return "";
    if (Math.abs(v) < 1e-12) return "0";
    if (isInt(v) || Math.abs(v - Math.round(v)) < 1e-9) return String(Math.round(v));
    return fmtNice(v);
  }
  function fillTicks(node, ticks, lo, hi) {
    while (node.firstChild) node.removeChild(node.firstChild);
    if (!(hi > lo)) return;
    ticks.forEach(function (v) {
      var pct = (v - lo) / (hi - lo) * 100;
      if (pct < 3 || pct > 97) return;
      var t = root.document.createElementNS(ns, "text");
      t.setAttribute("class", "ms-sm-xtick");
      t.setAttribute("x", pct + "%");
      t.setAttribute("y", "1em");
      t.setAttribute("text-anchor", "middle");
      t.textContent = tickLabel(v);
      node.appendChild(t);
    });
  }
  function draw(c, p) {
    var m = view.m;
    if (!m || m.error) return;
    var mu = m.mu != null && isFinite(m.mu) ? m.mu : 0;
    var sig = m.sigma > 0 ? m.sigma : 0;
    var se = m.se > 0 ? m.se : 0;
    if (!(sig > 0) && !(se > 0)) return;
    function fX(x) { return pdf(x, mu, sig > 0 ? sig : se); }
    function fB(x) { return pdf(x, mu, se > 0 ? se : sig); }
    if (state.tab === "prob" && m.kind) {
      var lo, hi;
      if (m.kind === "gt") { lo = m.c; hi = mu + 6 * (se || sig); }
      else if (m.kind === "lt") { lo = mu - 6 * (se || sig); hi = m.c; }
      else { lo = m.c1; hi = m.c2; }
      if (hi > lo) {
        c.fillStyle = "rgba(37,99,235,0.28)";
        c.beginPath();
        var step = (hi - lo) / 80, x;
        c.moveTo(p.X(lo), p.Y(0));
        for (x = lo; x <= hi + step / 2; x += step) c.lineTo(p.X(x), p.Y(fB(x)));
        c.lineTo(p.X(hi), p.Y(0));
        c.closePath();
        c.fill();
      }
    }
    if (sig > 0) p.curve(fX, "#64748b", 1.6, [7, 5]);
    if (se > 0) p.curve(fB, "#1d4ed8", 2.4, []);
    c.save();
    c.strokeStyle = "#94a3b8";
    c.lineWidth = 1.2;
    c.beginPath();
    c.moveTo(0, p.Y(0));
    c.lineTo(p.w, p.Y(0));
    c.stroke();
    var x0 = p.x(0), x1 = p.x(p.w);
    var extra = [];
    if (state.tab === "prob" && m.c != null && isFinite(m.c)) extra.push(m.c);
    if (state.tab === "prob" && m.kind === "between") { extra.push(m.c1); extra.push(m.c2); }
    var ticks = xTickValues(x0, x1, mu, extra);
    var ay = p.Y(0), i, tx;
    c.beginPath();
    for (i = 0; i < ticks.length; i++) {
      tx = p.X(ticks[i]);
      c.moveTo(tx, ay);
      c.lineTo(tx, ay + 5);
    }
    c.stroke();
    c.restore();
    fillTicks(xticks, ticks, x0, x1);
    host.setAttribute("data-xticks", ticks.map(tickLabel).join(","));
    host.setAttribute("data-mutick", tickLabel(mu));
    host.setAttribute("data-ctick", extra.map(tickLabel).join(","));
    if (state.tab === "prob" && m.c != null && isFinite(m.c)) p.vline(m.c, 0, fB(m.c) * 1.05, "#b45309", [4, 3], 1.4);
    if (state.tab === "prob" && m.kind === "between") {
      p.vline(m.c1, 0, fB(m.c1) * 1.05, "#b45309", [4, 3], 1.4);
      p.vline(m.c2, 0, fB(m.c2) * 1.05, "#b45309", [4, 3], 1.4);
    }
  }
  function setView(m) {
    var mu = m && m.mu != null && isFinite(m.mu) ? m.mu : 0;
    var sig = m && m.sigma > 0 ? m.sigma : 1;
    var se = m && m.se > 0 ? m.se : sig / 2;
    var span = Math.max(sig, se) * 4.2;
    var peak = pdf(mu, mu, Math.min(se, sig));
    var ymax = (peak > 0 ? peak : 1) * 1.45;
    plot.setRange(mu - span, mu + span, -ymax * 0.38, ymax);
  }
  function paintHist() {
    var means = state.means;
    histWrap.hidden = !(means && means.length);
    if (histWrap.hidden) return;
    var r = histCv.getBoundingClientRect(), dpr = root.devicePixelRatio || 1;
    var w = Math.max(2, Math.round(r.width)), h = Math.max(2, Math.round(r.height));
    histCv.width = Math.round(w * dpr);
    histCv.height = Math.round(h * dpr);
    var ctx = histCv.getContext("2d");
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, w, h);
    ctx.fillStyle = "#fff";
    ctx.fillRect(0, 0, w, h);
    var mn = Math.min.apply(null, means), mx = Math.max.apply(null, means);
    if (!(mx > mn)) mx = mn + 1;
    var bins = 12, counts = [], i, b, head = 8;
    for (i = 0; i < bins; i++) counts[i] = 0;
    means.forEach(function (v) {
      b = Math.floor((v - mn) / (mx - mn) * bins);
      if (b < 0) b = 0;
      if (b >= bins) b = bins - 1;
      counts[b]++;
    });
    var fs = 11;
    try { fs = parseFloat(root.getComputedStyle(histTicks).fontSize) || 11; } catch (e1) {}
    if (!(fs > 0)) fs = 11;
    var maxC = Math.max.apply(null, counts) || 1, bw = w / bins, foot = Math.ceil(fs * 1.45) + 8, room = Math.max(8, h - head - foot);
    ctx.fillStyle = "rgba(37,99,235,0.55)";
    for (i = 0; i < bins; i++) {
      var bh = counts[i] / maxC * room;
      ctx.fillRect(i * bw + 1, h - foot - bh, bw - 2, bh);
    }
    ctx.strokeStyle = "#94a3b8";
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(0, h - foot);
    ctx.lineTo(w, h - foot);
    var nWant = w < 400 ? 3 : 5;
    var ht = niceTicks(mn, mx, nWant);
    var minGap = w < 400 ? 36 : 48, spaced = [], lastX = -1e9;
    ht.forEach(function (v) {
      var hx = (v - mn) / (mx - mn) * w;
      if (!spaced.length || Math.abs(hx - lastX) >= minGap) { spaced.push(v); lastX = hx; }
    });
    ht = spaced;
    for (i = 0; i < ht.length; i++) {
      var hx = (ht[i] - mn) / (mx - mn) * w;
      ctx.moveTo(hx, h - foot);
      ctx.lineTo(hx, h - foot + 4);
    }
    ctx.stroke();
    fillTicks(histTicks, ht, mn, mx);
    histWrap.setAttribute("data-histfoot", String(foot));
    histWrap.setAttribute("data-histticks", ht.map(tickLabel).join(","));
  }

  function specNow() {
    var slot = cur(), tab = state.tab;
    if (tab === "dist" && slot.findNvar) {
      return {
        tab: "dist", findNvar: true, useVar: slot.useVar,
        varRaw: slot.varRaw,
        varPop: popVariance({ useVar: slot.useVar, varRaw: slot.varRaw, sigma: parseNum(slot.sigmaRaw), sigmaRaw: slot.sigmaRaw }),
        sigma: parseNum(slot.sigmaRaw), sigmaRaw: slot.sigmaRaw,
        varBarRaw: slot.varBarRaw, varBar: parseNum(slot.varBarRaw),
        pop: slot.pop, mu: parseNum(slot.muRaw), muRaw: slot.muRaw
      };
    }
    var useVar = !!slot.useVar;
    var sigma, qSig = null, qVar = null;
    if (useVar) {
      qVar = inputQ(slot.varRaw);
      var v = parseNum(slot.varRaw);
      sigma = v != null && v > 0 ? Math.sqrt(v) : null;
    } else {
      sigma = parseNum(slot.sigmaRaw);
      qSig = inputQ(slot.sigmaRaw);
    }
    var mu = parseNum(slot.muRaw);
    var n = parseNum(slot.nRaw);
    if (n != null && isInt(n)) n = n | 0;
    var base = {
      tab: tab, pop: slot.pop, useVar: useVar, mu: mu, sigma: sigma, n: n,
      muRaw: slot.muRaw, sigmaRaw: slot.sigmaRaw, varRaw: slot.varRaw, nRaw: slot.nRaw,
      qSig: qSig, qMu: inputQ(slot.muRaw), qN: isInt(n) ? Q.make(n) : null, _varQ: qVar
    };
    if (tab === "prob") {
      base.mode = slot.mode || "p";
      base.kind = slot.kind || "gt";
      base.dir = slot.dir || (slot.kind === "gt" ? "gt" : "lt");
      base.c = parseNum(slot.cRaw);
      base.c1 = parseNum(slot.c1Raw);
      base.c2 = parseNum(slot.c2Raw);
      base.p = parseNum(slot.pRaw);
    }
    return base;
  }
  function apply(p) {
    state.tab = p.tab || "dist";
    var slot = state.tab === "prob" ? prob : dist;
    slot.src = p.src || "";
    slot.quote = p.text || "";
    slot.example = p;
    slot.edited = false;
    slot.pop = p.pop || slot.pop;
    slot.useVar = !!p.useVar;
    slot.findNvar = !!p.findNvar;
    if (p.mu != null) slot.muRaw = String(p.mu);
    else if (p.tab === "dist" && p.sigma != null && p.mu == null && !p.findNvar) slot.muRaw = "";
    if (p.findNvar && p.mu == null) slot.muRaw = "";
    if (p.sigma != null) slot.sigmaRaw = String(p.sigma);
    if (p.n != null) slot.nRaw = String(p.n);
    if (p.varPop != null) slot.varRaw = String(p.varPop);
    else if (p.sigma != null) {
      var syn = convertScale(String(p.sigma), true);
      if (syn.raw) slot.varRaw = syn.raw;
    }
    slot._fromSd = null;
    slot._fromVar = null;
    if (p.varBar != null) slot.varBarRaw = String(p.varBar);
    else if (!p.findNvar) slot.varBarRaw = "";
    if (state.tab === "prob") {
      slot.mode = p.mode || "p";
      slot.kind = p.kind || (p.dir === "lt" ? "lt" : "gt");
      slot.dir = p.dir || (slot.kind === "gt" ? "gt" : "lt");
      if (p.c != null) slot.cRaw = String(p.c);
      if (p.c1 != null) slot.c1Raw = String(p.c1);
      if (p.c2 != null) slot.c2Raw = String(p.c2);
      if (p.p != null) slot.pRaw = String(p.p);
    }
    state.means = null;
    state.simErr = "";
    render();
    writeInputs();
  }
  function writeInputs() {
    dMu._inp.value = dist.muRaw;
    dSig._inp.value = dist.sigmaRaw;
    dVar._inp.value = dist.varRaw;
    dN._inp.value = dist.nRaw;
    dVb._inp.value = dist.varBarRaw;
    var nI = parseNum(dist.nRaw);
    if (isInt(nI) && nI >= 1 && nI <= 500) nRange.value = String(nI);
    pMu._inp.value = prob.muRaw;
    pSig._inp.value = prob.sigmaRaw;
    pVar._inp.value = prob.varRaw;
    pN._inp.value = prob.nRaw;
    pC._inp.value = prob.cRaw;
    pC1._inp.value = prob.c1Raw;
    pC2._inp.value = prob.c2Raw;
    pP._inp.value = prob.pRaw;
  }
  function caption(m) {
    if (!m || m.error) return "";
    if (state.tab === "dist" && m.findNvar) return "Dashed: X with Var " + (m.varPop || "") + ". Solid: X̄ with Var " + (m.varBar || "") + ", both centred at μ.";
    if (state.tab === "dist") {
      var n = m.n != null ? m.n : "";
      if (m.statement && m.statement.indexOf("not assumed") >= 0) {
        return "Curves shown for comparison only; the normal distribution is not assumed. n = " + n + ".";
      }
      return "Dashed curve: X. Solid curve: X̄ for n = " + n + ".";
    }
    if (m.mode === "n") return "Find n from P(X̄ " + (m.dir === "gt" ? ">" : "<") + " " + fmtNice(m.c) + ") = " + (m.pStr || "") + ".";
    if (m.kind === "between") return "Shaded: P(" + fmtNice(m.c1) + " < X̄ < " + fmtNice(m.c2) + ").";
    if (m.kind === "lt") return "Shaded: P(X̄ < " + fmtNice(m.c) + ").";
    return "Shaded: P(X̄ > " + fmtNice(m.c) + ").";
  }
  function render() {
    var slot = cur();
    var m = solve(specNow());
    view.m = m;
    host.setAttribute("data-ready", "1");
    host.setAttribute("data-tab", state.tab);
    host.setAttribute("data-source", slot.src || "");
    host.setAttribute("data-edited", slot.edited ? "1" : "0");
    host.setAttribute("data-mode", state.tab === "prob" ? (prob.mode || "p") : (dist.findNvar ? "findn" : "dist"));
    host.setAttribute("data-pop", slot.pop || "");
    host.setAttribute("data-kind", state.tab === "prob" ? (prob.mode === "n" ? (prob.dir || "") : (prob.kind || "")) : "");
    host.setAttribute("data-n", m && m.n != null ? String(m.n) : (slot.nRaw || ""));
    host.setAttribute("data-mu", m && m.mu != null ? String(m.mu) : "");
    host.setAttribute("data-sigma", m && m.sigma != null ? String(m.sigma) : "");
    host.setAttribute("data-se", m && m.seDec != null ? String(m.seDec) : (m && m.seStr ? m.seStr : ""));
    host.setAttribute("data-var", m && m.varStr ? m.varStr : (m && m.varDec ? m.varDec : ""));
    host.setAttribute("data-z", m && m.zStr ? m.zStr : (m && m.zSf ? m.zSf : (m && m.z != null ? String(m.z) : "")));
    host.setAttribute("data-zsf", m && m.zSf ? m.zSf : "");
    host.setAttribute("data-p", m && m.pStr ? m.pStr : "");
    host.setAttribute("data-nstr", m && m.nStr ? m.nStr : "");
    host.setAttribute("data-nexact", m && m.nExact ? m.nExact : "");
    host.setAttribute("data-statement", m && m.statement ? m.statement : "");
    host.setAttribute("data-err", m && m.error ? m.error : (state.simErr || ""));
    host.setAttribute("data-caption", caption(m));
    host.setAttribute("data-quote", slot.quote || "");
    host.setAttribute("data-usevar", slot.useVar ? "1" : "0");
    host.setAttribute("data-findnvar", dist.findNvar ? "1" : "0");
    host.setAttribute("data-hist", state.means ? "1" : "0");
    tabD.setAttribute("aria-pressed", state.tab === "dist" ? "true" : "false");
    tabP.setAttribute("aria-pressed", state.tab === "prob" ? "true" : "false");
    dDesc.setAttribute("aria-pressed", !dist.findNvar ? "true" : "false");
    dFind.setAttribute("aria-pressed", dist.findNvar ? "true" : "false");
    dNorm.setAttribute("aria-pressed", dist.pop === "normal" ? "true" : "false");
    dUnk.setAttribute("aria-pressed", dist.pop === "unknown" ? "true" : "false");
    dUseS.setAttribute("aria-pressed", !dist.useVar ? "true" : "false");
    dUseV.setAttribute("aria-pressed", dist.useVar ? "true" : "false");
    pNorm.setAttribute("aria-pressed", prob.pop === "normal" ? "true" : "false");
    pUnk.setAttribute("aria-pressed", prob.pop === "unknown" ? "true" : "false");
    pUseS.setAttribute("aria-pressed", !prob.useVar ? "true" : "false");
    pUseV.setAttribute("aria-pressed", prob.useVar ? "true" : "false");
    mP.setAttribute("aria-pressed", prob.mode === "p" ? "true" : "false");
    mN.setAttribute("aria-pressed", prob.mode === "n" ? "true" : "false");
    kGt.setAttribute("aria-pressed", (prob.mode === "n" ? prob.dir : prob.kind) === "gt" ? "true" : "false");
    kLt.setAttribute("aria-pressed", (prob.mode === "n" ? prob.dir : prob.kind) === "lt" ? "true" : "false");
    kBt.setAttribute("aria-pressed", prob.mode !== "n" && prob.kind === "between" ? "true" : "false");
    preBtns.forEach(function (b, i) {
      var on = slot.example === list[i] && !slot.edited && state.tab === (list[i].tab || "dist");
      b.setAttribute("aria-pressed", on ? "true" : "false");
    });
    editedLab.hidden = !slot.edited;
    reset.hidden = !slot.edited || !slot.example;
    src.textContent = slot.src ? "Source: " + slot.src : "";
    quote.textContent = slot.quote || "";
    if (slot.quote) jax(quote);
    err.textContent = (m && m.error) || state.simErr || "";
    err.hidden = !err.textContent;
    paneD.hidden = state.tab !== "dist";
    paneP.hidden = state.tab !== "prob";
    dSig.hidden = dist.useVar;
    dVar.hidden = !dist.useVar;
    dN.hidden = !!dist.findNvar;
    nSlide.hidden = !!dist.findNvar;
    dVb.hidden = !dist.findNvar;
    dMu.hidden = !!dist.findNvar;
    pSig.hidden = prob.useVar;
    pVar.hidden = !prob.useVar;
    pN.hidden = prob.mode === "n";
    pP.hidden = prob.mode !== "n";
    pC.hidden = prob.mode === "p" && prob.kind === "between";
    pC1.hidden = !(prob.mode === "p" && prob.kind === "between");
    pC2.hidden = !(prob.mode === "p" && prob.kind === "between");
    kBt.hidden = prob.mode === "n";
    pKind.hidden = false;
    if (prob.mode === "n") pC.hidden = false;
    setIfFree(dMu._inp, dist.muRaw);
    setIfFree(dSig._inp, dist.sigmaRaw);
    setIfFree(dVar._inp, dist.varRaw);
    setIfFree(dN._inp, dist.nRaw);
    setIfFree(dVb._inp, dist.varBarRaw);
    var nI = parseNum(dist.nRaw);
    if (root.document.activeElement !== nRange && isInt(nI) && nI >= 1 && nI <= 500) nRange.value = String(nI);
    setIfFree(pMu._inp, prob.muRaw);
    setIfFree(pSig._inp, prob.sigmaRaw);
    setIfFree(pVar._inp, prob.varRaw);
    setIfFree(pN._inp, prob.nRaw);
    setIfFree(pC._inp, prob.cRaw);
    setIfFree(pC1._inp, prob.c1Raw);
    setIfFree(pC2._inp, prob.c2Raw);
    setIfFree(pP._inp, prob.pRaw);
    cap.textContent = caption(m);
    leg.textContent = "Dashed: X. Solid: X̄.";
    formula.textContent = "";
    var meth = (m && m.method) || [];
    meth.forEach(function (tx) {
      var d = el("div", "ms-sm-line");
      d.textContent = "\\(" + tx + "\\)";
      formula.appendChild(d);
    });
    formula.setAttribute("data-method", meth.join("|"));
    if (meth.length) jax(formula);
    var bits = [];
    if (m && !m.error) {
      if (m.statement) bits.push(m.statement);
      if (m.mu != null && isFinite(m.mu) && !m.findNvar) bits.push("E(X̄) = " + fmtNice(m.mu));
      if (m.varStr) bits.push("Var(X̄) = " + m.varStr + (m.varDec && m.varDec !== m.varStr ? " = " + m.varDec : ""));
      if (m.seDec) bits.push("standard error " + m.seDec);
      if (m.zSf) bits.push("z = " + m.zSf);
      else if (m.zStr) bits.push("z = " + m.zStr);
      if (m.pStr) bits.push("P = " + m.pStr);
      if (m.nStr && (m.findNvar || m.mode === "n")) bits.push("n = " + m.nStr);
    }
    sum.textContent = bits.join(" · ");
    note.textContent = "Using \\(\\sigma\\) instead of \\(\\dfrac{\\sigma}{\\sqrt{n}}\\) when standardising a sample mean.";
    jax(note);
    host.setAttribute("data-sum", sum.textContent || "");
    xlab.textContent = "μ";
    if (m && m.error) {
      fillTicks(xticks, [], 0, 1);
      host.setAttribute("data-xticks", "");
      host.setAttribute("data-mutick", "");
      plot.requestRender();
    } else if (m && (m.se > 0 || m.sigma > 0 || m.mode === "n" || m.findNvar)) {
      if (m.mode === "n") {
        view.m = {
          error: "", mu: m.mu, sigma: m.sigma, se: m.sigma / Math.sqrt(m.n || 1), n: m.n, assumed: true,
          kind: m.dir === "gt" ? "gt" : "lt", c: m.c, mode: "n", pStr: m.pStr, dir: m.dir
        };
        setView(view.m);
      } else setView(m);
      plot.requestRender();
    } else plot.requestRender();
    if (state.means) paintHist();
    else histWrap.hidden = true;
    if (root.requestAnimationFrame) root.requestAnimationFrame(function () { root.requestAnimationFrame(refit); });
    else refit();
  }
  function refit() {
    fitMath(host);
    plot.resize();
    plot.render();
    if (state.means) paintHist();
  }
  apply(list[0]);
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
  if (root.addEventListener) root.addEventListener("resize", refit);
  if (root.ResizeObserver) new root.ResizeObserver(function () { refit(); }).observe(host);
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
  if (W.kinds.__samplemean) { if (W.scan) W.scan(root.document); return; }
  W.kinds.__samplemean = true;
  W.kinds["sample-mean-distribution"] = function (node) {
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
