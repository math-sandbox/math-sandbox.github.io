(function (root) {
"use strict";
var E = root.msExact;
if (!E && typeof require === "function") E = require("./widget-exact.js");
var Q = E.Q, Z = Q.make(0), ONE = Q.make(1);
function comb(n, r) {
  n = n | 0; r = r | 0;
  if (r < 0 || n < 0 || r > n) return 0;
  if (r > n - r) r = n - r;
  var c = 1, i;
  for (i = 1; i <= r; i++) c = c * (n - r + i) / i;
  return Math.round(c);
}
function gcdB(a, b) {
  a = a < 0n ? -a : a; b = b < 0n ? -b : b;
  while (b) { var t = a % b; a = b; b = t; }
  return a || 1n;
}
function lcmB(a, b) { return a / gcdB(a, b) * b; }
function isqrt(n) {
  if (n < 0n) return null;
  if (n < 2n) return n;
  var x = n, y = (x + 1n) / 2n;
  while (y < x) { x = y; y = (x + n / x) / 2n; }
  return x;
}
function formatSf3(x) {
  if (!isFinite(x)) return "";
  if (x === 0) return "0";
  var neg = x < 0, ax = Math.abs(x);
  return (neg ? "-" : "") + ax.toPrecision(3);
}
function decStr(q) {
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
function exactTex(q) {
  if (!q) return "0";
  if (Q.cmp(q, Z) < 0) return "(-" + Q.tex(Q.neg(q)) + ")";
  return Q.tex(q);
}
function signedTex(q) {
  if (!q) return "0";
  if (Q.cmp(q, Z) < 0) return "-" + Q.tex(Q.neg(q));
  return Q.tex(q);
}
function showVal(q) {
  if (!q) return "";
  var d = decStr(q);
  return d || Q.tex(q);
}
function texQ(q) { return q ? Q.tex(q) : "0"; }
function timesJoin(parts) {
  return parts.map(function (s, i) {
    if (i === 0) return s;
    return "\\times" + s;
  }).join("");
}
function coefName(q, name) {
  if (!q || Q.is0(q)) return "";
  var neg = Q.cmp(q, Z) < 0, abs = neg ? Q.neg(q) : q, body;
  if (!name) body = exactTex(abs);
  else if (Q.eq(abs, ONE)) body = name;
  else body = exactTex(abs) + name;
  return neg ? "-" + body : body;
}
function joinTerms(items) {
  var out = "", i, s;
  for (i = 0; i < items.length; i++) {
    s = items[i];
    if (!s) continue;
    if (!out) out = s.charAt(0) === "+" ? s.slice(1) : s;
    else if (s.charAt(0) === "-") out += s;
    else out += "+" + s;
  }
  return out || "0";
}
function pushJoined(method, terms, eq) {
  var line = joinTerms(terms) + (eq || "");
  if (line.length <= 44) { method.push(line); return; }
  var i, buf = "", s, add;
  for (i = 0; i < terms.length; i++) {
    s = terms[i];
    if (!s) continue;
    add = !buf ? (s.charAt(0) === "+" ? s.slice(1) : s) : (s.charAt(0) === "-" ? s : "+" + s);
    if (buf && (buf + add).length > 36) { method.push(buf); buf = add; }
    else buf += add;
  }
  if (buf) method.push(buf + (eq || ""));
}
function parseXQ(s) {
  return Q.parse(String(s == null ? "" : s).trim());
}
function parseCoef(s) {
  var t = String(s == null ? "" : s).trim();
  if (!t) return null;
  return Q.parse(t);
}
function parseIntStrict(s) {
  var t = String(s == null ? "" : s).trim();
  if (!/^[+-]?\d+$/.test(t)) return null;
  return parseInt(t, 10);
}
function xNum(q) { return q ? Number(q[0]) / Number(q[1]) : NaN; }
function xLab(q, raw) {
  var t = String(raw == null ? "" : raw).trim();
  if (t) return t;
  return q ? Q.str(q) : "";
}
function matchOp(x, op, a) {
  if (op === "ge") return x >= a;
  if (op === "gt") return x > a;
  if (op === "le") return x <= a;
  if (op === "lt") return x < a;
  if (op === "eq") return x === a;
  return false;
}
function opTex(op) {
  if (op === "ge") return "\\ge ";
  if (op === "gt") return ">";
  if (op === "le") return "\\le ";
  if (op === "lt") return "<";
  return "=";
}
function rowContrib(row) {
  var form = row.form || "num", rawX = String(row.x == null ? "" : row.x).trim();
  var xQ = parseXQ(rawX), empty = String(row.coef == null ? "" : row.coef).trim() === "";
  var coefRaw = String(row.coef == null ? "" : row.coef).trim();
  var coef = empty ? null : parseCoef(row.coef);
  var A = { k: Z, p: Z, q: Z }, B = { k: Z, p: Z, q: Z }, C = Z, missing = false, badCoef = false;
  if (!empty && !coef) badCoef = true;
  if (form === "kx" || form === "kx2") coef = coef || ONE;
  if (form === "num" && empty) missing = true;
  else if (!coef && form !== "num") coef = ONE;
  else if (!coef) { missing = true; coef = Z; }
  if (!missing && !badCoef && xQ) {
    if (form === "num") C = coef;
    else if (form === "k") B.k = coef;
    else if (form === "k2") A.k = coef;
    else if (form === "p") B.p = coef;
    else if (form === "p2") A.p = coef;
    else if (form === "q") B.q = coef;
    else if (form === "q2") A.q = coef;
    else if (form === "kx") B.k = Q.mul(coef, xQ);
    else if (form === "kx2") B.k = Q.mul(coef, Q.mul(xQ, xQ));
  }
  return { A: A, B: B, C: C, missing: missing, badCoef: badCoef, xQ: xQ, x: xNum(xQ), xStr: xLab(xQ, rawX), form: form, coef: coef, empty: empty, coefRaw: coefRaw, row: row };
}
function termFor(c) {
  var form = c.form, coef = c.coef, xQ = c.xQ, name, xx;
  if (c.missing) return "P(X=" + c.xStr + ")";
  if (form === "num") return exactTex(coef);
  if (form === "k") return coefName(coef, "k");
  if (form === "k2") return coefName(coef, "k^{2}");
  if (form === "p") return coefName(coef, "p");
  if (form === "p2") return coefName(coef, "p^{2}");
  if (form === "q") return coefName(coef, "q");
  if (form === "q2") return coefName(coef, "q^{2}");
  if (form === "kx") {
    name = Q.eq(xQ, ONE) ? "k" : (Q.eq(xQ, Q.make(-1)) ? "-k" : exactTex(xQ) + "k");
    if (coef && !Q.eq(coef, ONE)) return coefName(Q.mul(coef, xQ), "k");
    return name;
  }
  if (form === "kx2") {
    xx = Q.mul(xQ, xQ);
    name = Q.eq(xx, ONE) ? "k" : exactTex(xx) + "k";
    if (coef && !Q.eq(coef, ONE)) return coefName(Q.mul(coef, xx), "k");
    return name;
  }
  return "?";
}
function addPoly(dst, src) {
  dst.A.k = Q.add(dst.A.k, src.A.k); dst.A.p = Q.add(dst.A.p, src.A.p); dst.A.q = Q.add(dst.A.q, src.A.q);
  dst.B.k = Q.add(dst.B.k, src.B.k); dst.B.p = Q.add(dst.B.p, src.B.p); dst.B.q = Q.add(dst.B.q, src.B.q);
  dst.C = Q.add(dst.C, src.C);
}
function usedVars(poly) {
  var v = [];
  if (!Q.is0(poly.A.k) || !Q.is0(poly.B.k)) v.push("k");
  if (!Q.is0(poly.A.p) || !Q.is0(poly.B.p)) v.push("p");
  if (!Q.is0(poly.A.q) || !Q.is0(poly.B.q)) v.push("q");
  return v;
}
function factorInt(a, b, c, name) {
  var i, s, f, g, h, j, pairs, fa;
  if (!a) return "";
  function facs(n) {
    var o = [], k, an = n < 0n ? -n : n;
    for (k = 1n; k * k <= an; k++) if (an % k === 0n) { o.push(k); o.push(-k); if (k !== an / k) { o.push(an / k); o.push(-(an / k)); } }
    return o;
  }
  fa = facs(a);
  pairs = facs(c || 1n);
  for (i = 0; i < fa.length; i++) {
    f = fa[i]; if (a % f !== 0n) continue;
    h = a / f;
    for (j = 0; j < pairs.length; j++) {
      g = pairs[j];
      if (c && c % g !== 0n) continue;
      s = c ? c / g : 0n;
      if (f * s + g * h === b) {
        var t1 = (f === 1n ? name : (f === -1n ? "-" + name : f.toString() + name)) + (g === 0n ? "" : (g > 0n ? "+" + g.toString() : g.toString()));
        var t2 = (h === 1n ? name : (h === -1n ? "-" + name : h.toString() + name)) + (s === 0n ? "" : (s > 0n ? "+" + s.toString() : s.toString()));
        if (g === 0n) t1 = (f === 1n ? name : (f === -1n ? "-" + name : f.toString() + name));
        return "(" + t1 + ")(" + t2 + ")=0";
      }
    }
  }
  return "";
}
function solveQuad(A, B, C, name) {
  var d = lcmB(lcmB(A[1], B[1]), C[1]);
  var a = A[0] * (d / A[1]), b = B[0] * (d / B[1]), c = C[0] * (d / C[1]);
  var disc = b * b - 4n * a * c;
  var out = { a: a, b: b, c: c, disc: disc, roots: [], fact: factorInt(a, b, c, name) };
  if (disc < 0n) return out;
  var r = isqrt(disc);
  if (r != null && r * r === disc) {
    var den = 2n * a;
    var r1 = Q.make(-b + r, den), r2 = Q.make(-b - r, den);
    out.roots.push({ q: r1, exact: true });
    if (!Q.eq(r1, r2)) out.roots.push({ q: r2, exact: true });
  } else {
    var af = Number(a), bf = Number(b), cf = Number(c);
    var ds = Math.sqrt(Number(disc) / 1);
    if (!isFinite(ds)) ds = Math.sqrt(bf * bf - 4 * af * cf);
    var x1 = (-bf + ds) / (2 * af), x2 = (-bf - ds) / (2 * af);
    out.roots.push({ num: x1, exact: false, sf: formatSf3(x1) });
    out.roots.push({ num: x2, exact: false, sf: formatSf3(x2) });
  }
  return out;
}
function evalP(c, vals) {
  if (c.missing) return null;
  var form = c.form, coef = c.coef, xQ = c.xQ;
  function get(name) {
    var v = vals[name], cf = coef || ONE;
    if (v && v.q) {
      if (form === "kx") return Q.mul(cf, Q.mul(v.q, xQ));
      if (form === "kx2") return Q.mul(cf, Q.mul(v.q, Q.mul(xQ, xQ)));
      if (form === "k2" || form === "p2" || form === "q2") return Q.mul(cf, Q.mul(v.q, v.q));
      return Q.mul(cf, v.q);
    }
    if (v && v.num != null) {
      var u = v.num, cfn = coef ? Number(coef[0]) / Number(coef[1]) : 1, xn = xNum(xQ);
      if (form === "kx") return cfn * u * xn;
      if (form === "kx2") return cfn * u * xn * xn;
      if (form === "k2" || form === "p2" || form === "q2") return cfn * u * u;
      return cfn * u;
    }
    return null;
  }
  if (form === "num") return coef;
  if (form === "k" || form === "k2") return get("k");
  if (form === "p" || form === "p2") return get("p");
  if (form === "q" || form === "q2") return get("q");
  if (form === "kx" || form === "kx2") return get("k");
  return null;
}
function pNum(p) {
  if (p == null) return NaN;
  if (p.q) return Number(p.q[0]) / Number(p.q[1]);
  if (typeof p === "object" && p.length === 2) return Number(p[0]) / Number(p[1]);
  return Number(p);
}
function asDenTex(q, d) {
  if (!q) return "0";
  var n = q[0] * (d / q[1]);
  if (d === 1n) return n.toString();
  return "\\dfrac{" + n.toString() + "}{" + d.toString() + "}";
}
function condPoly(contribs, op, a) {
  var poly = { A: { k: Z, p: Z, q: Z }, B: { k: Z, p: Z, q: Z }, C: Z }, i, c;
  for (i = 0; i < contribs.length; i++) {
    c = contribs[i];
    if (matchOp(c.x, op, a)) addPoly(poly, c);
  }
  return poly;
}
function scalePoly(poly, k) {
  return {
    A: { k: Q.mul(poly.A.k, k), p: Q.mul(poly.A.p, k), q: Q.mul(poly.A.q, k) },
    B: { k: Q.mul(poly.B.k, k), p: Q.mul(poly.B.p, k), q: Q.mul(poly.B.q, k) },
    C: Q.mul(poly.C, k)
  };
}
function subPoly(a, b) {
  return {
    A: { k: Q.sub(a.A.k, b.A.k), p: Q.sub(a.A.p, b.A.p), q: Q.sub(a.A.q, b.A.q) },
    B: { k: Q.sub(a.B.k, b.B.k), p: Q.sub(a.B.p, b.B.p), q: Q.sub(a.B.q, b.B.q) },
    C: Q.sub(a.C, b.C)
  };
}
function solveLinear2(e1p, e1q, e1c, e2p, e2q, e2c) {
  var det = Q.sub(Q.mul(e1p, e2q), Q.mul(e2p, e1q));
  if (!det || Q.is0(det)) return null;
  var p = Q.div(Q.sub(Q.mul(e1c, e2q), Q.mul(e2c, e1q)), det);
  var qv = Q.div(Q.sub(Q.mul(e1p, e2c), Q.mul(e2p, e1c)), det);
  return { p: p, q: qv };
}
function moments(rows) {
  var EX = Z, EX2 = Z, i, x, pq;
  for (i = 0; i < rows.length; i++) {
    if (rows[i].pQ == null) return null;
    x = rows[i].xQ || Q.make(rows[i].x);
    pq = rows[i].pQ;
    EX = Q.add(EX, Q.mul(x, pq));
    EX2 = Q.add(EX2, Q.mul(Q.mul(x, x), pq));
  }
  return { EX: EX, Var: Q.sub(EX2, Q.mul(EX, EX)) };
}
function rejectReason(bad) {
  var neg = false, hi = false, i, n;
  for (i = 0; i < bad.length; i++) {
    n = pNum(bad[i].p);
    if (n < 0) neg = true;
    if (n > 1) hi = true;
  }
  if (neg && hi) return "negative or greater than 1";
  if (neg) return "negative";
  return "greater than 1";
}
function eventTex(allQ, tot, totN) {
  if (allQ) return decStr(tot) || Q.str(tot);
  if (Math.abs(totN - 1) < 1e-9) return "1";
  if (Math.abs(totN) < 1e-12) return "0";
  return formatSf3(totN);
}
function solveTable(spec) {
  var nIn = spec.n != null ? spec.n : (spec.rows || []).length;
  var nParsed = typeof nIn === "number" && Number.isInteger(nIn) ? nIn : parseIntStrict(nIn);
  if (nParsed == null) return { error: "Number of values must be a whole number.", method: [] };
  if (nParsed < 1 || nParsed > 8) return { error: "Number of values must be from 1 to 8.", method: [] };
  var rows = (spec.rows || []).slice(0, nParsed);
  var method = [], i, c, contribs = [], poly = { A: { k: Z, p: Z, q: Z }, B: { k: Z, p: Z, q: Z }, C: Z };
  var missing = 0, missAt = -1;
  if (!rows.length) return { error: "Enter at least one value of x.", method: [] };
  for (i = 0; i < rows.length; i++) {
    if (String(rows[i].x == null ? "" : rows[i].x).trim() === "") return { error: "Enter a value of x.", method: [] };
    c = rowContrib(rows[i]);
    if (!c.xQ) return { error: "x must be a number.", method: [] };
    if (c.badCoef) return { error: "Enter a number for the coefficient.", method: [] };
    contribs.push(c);
    if (c.missing) { missing++; missAt = i; }
    else addPoly(poly, c);
  }
  var terms = contribs.map(termFor);
  var vars = usedVars(poly);
  var eventOp = spec.eventOp || "ge";
  var eventAQ = parseXQ(spec.eventA == null ? "0" : spec.eventA);
  if (!eventAQ) return { error: "Event value a must be a number.", method: [] };
  var eventA = xNum(eventAQ);
  var eventAStr = xLab(eventAQ, spec.eventA == null ? "0" : spec.eventA);
  var enteredBad = [];
  for (i = 0; i < contribs.length; i++) {
    if (contribs[i].form === "num" && !contribs[i].missing && contribs[i].coef && (Q.cmp(contribs[i].coef, Z) < 0 || Q.cmp(contribs[i].coef, ONE) > 0)) {
      enteredBad.push({ x: contribs[i].x, p: contribs[i].coef });
    }
  }
  function finishDist(vals) {
    var dist = [], j, pv, ok = true, bad = [];
    for (j = 0; j < contribs.length; j++) {
      pv = evalP(contribs[j], vals);
      if (contribs[j].missing && vals.miss) pv = vals.miss;
      var qv = pv && pv.length === 2 ? pv : (pv && pv.q);
      var nn = qv ? Number(qv[0]) / Number(qv[1]) : (typeof pv === "number" ? pv : NaN);
      var good = qv ? (Q.cmp(qv, Z) >= 0 && Q.cmp(qv, ONE) <= 0) : (nn >= -1e-12 && nn <= 1 + 1e-12);
      if (!good) { ok = false; bad.push({ x: contribs[j].x, p: qv || nn }); }
      dist.push({
        x: contribs[j].x, xQ: contribs[j].xQ, xStr: contribs[j].xStr,
        pQ: qv || null, pNum: nn, valid: good,
        tex: qv ? exactTex(qv) : formatSf3(nn)
      });
    }
    return { dist: dist, ok: ok, bad: bad };
  }
  function eventOf(dist) {
    var bits = [], tot = Z, totN = 0, allQ = true, j, row, piece;
    for (j = 0; j < dist.length; j++) {
      row = dist[j];
      if (!matchOp(row.x, eventOp, eventA)) continue;
      totN += row.pNum;
      if (row.pQ) tot = Q.add(tot, row.pQ);
      else allQ = false;
    }
    for (j = 0; j < dist.length; j++) {
      row = dist[j];
      if (!matchOp(row.x, eventOp, eventA)) continue;
      if (allQ && row.pQ) bits.push(signedTex(row.pQ));
      else bits.push(row.pQ ? formatSf3(row.pNum) : row.tex);
    }
    var val = bits.length ? eventTex(allQ, tot, totN) : "0";
    var lines = [];
    var head = "P(X" + opTex(eventOp) + eventAStr + ")=";
    if (!bits.length) lines.push(head + "0");
    else if (bits.length === 1) lines.push(head + bits[0]);
    else {
      pushJoined(lines, bits, "");
      if (lines.length === 1) lines[0] = head + lines[0];
      else lines[0] = head + lines[0];
      lines.push("=" + (allQ ? signedTex(tot) : val));
    }
    return { tex: val, line: lines.join(""), lines: lines, q: allQ ? tot : null, num: allQ ? Number(tot[0]) / Number(tot[1]) : totN };
  }
  function failProbs(fd, extra) {
    var why = rejectReason(fd.bad);
    method.push("A probability cannot be " + why + ".");
    return { error: "A probability cannot be " + why + ".", method: method, rejected: extra || fd.bad };
  }
  if (missing > 1) return { error: "Only one missing probability can be found.", method: method };
  if (enteredBad.length) {
    pushJoined(method, terms, "=1");
    return failProbs({ bad: enteredBad });
  }
  if (missing === 1 && !vars.length) {
    var rest = poly.C, missP = Q.sub(ONE, rest);
    pushJoined(method, terms, "=1");
    var subLine = "P(X=" + contribs[missAt].xStr + ")=1", si, piece;
    for (si = 0; si < contribs.length; si++) {
      if (si === missAt) continue;
      piece = exactTex(contribs[si].C);
      subLine += piece.charAt(0) === "(" ? "-" + piece : (piece.charAt(0) === "-" ? piece : "-" + piece);
    }
    if (subLine.length > 44) {
      method.push("P(X=" + contribs[missAt].xStr + ")=");
      method.push(subLine.replace(/^P\(X=[^)]+\)=/, ""));
    } else method.push(subLine);
    method.push("=" + exactTex(missP));
    if (Q.cmp(missP, Z) < 0 || Q.cmp(missP, ONE) > 0) {
      method.push("A probability cannot be " + (Q.cmp(missP, Z) < 0 ? "negative" : "greater than 1") + ".");
      return { error: "The missing probability is not between 0 and 1.", method: method, rejected: [missP] };
    }
    var fd = finishDist({ miss: missP });
    fd.dist[missAt].pQ = missP; fd.dist[missAt].pNum = Number(missP[0]) / Number(missP[1]); fd.dist[missAt].tex = exactTex(missP); fd.dist[missAt].valid = true;
    var ev0 = eventOf(fd.dist), mom0 = moments(fd.dist);
    (ev0.lines || [ev0.line]).forEach(function (ln) { method.push(ln); });
    if (decStr(missP) && decStr(missP).indexOf(".") >= 0) method.push("P(X=" + contribs[missAt].xStr + ")=" + decStr(missP));
    return { method: method, dist: fd.dist, event: ev0, k: null, p: null, q: null, EX: mom0 && mom0.EX, Var: mom0 && mom0.Var, miss: missP };
  }
  if (!vars.length && !missing) {
    var jn, nbad = [];
    for (jn = 0; jn < contribs.length; jn++) {
      if (contribs[jn].coef && (Q.cmp(contribs[jn].coef, Z) < 0 || Q.cmp(contribs[jn].coef, ONE) > 0)) {
        nbad.push({ x: contribs[jn].x, p: contribs[jn].coef });
      }
    }
    pushJoined(method, terms, "=1");
    if (nbad.length) return failProbs({ bad: nbad });
    if (!Q.eq(poly.C, ONE)) {
      method.push("The probabilities do not add up to 1.");
      return { error: "The probabilities do not add up to 1.", method: method, sum: poly.C };
    }
    var fd1 = finishDist({});
    if (!fd1.ok) return failProbs(fd1);
    var ev1 = eventOf(fd1.dist), mom1 = moments(fd1.dist);
    (ev1.lines || [ev1.line]).forEach(function (ln) { method.push(ln); });
    return { method: method, dist: fd1.dist, event: ev1, EX: mom1 && mom1.EX, Var: mom1 && mom1.Var, sum: ONE };
  }
  pushJoined(method, terms, "=1");
  var cond2 = spec.cond2;
  if (vars.length === 2 || (cond2 && cond2.on)) {
    var mul = parseCoef(cond2 && cond2.mul != null ? cond2.mul : "3");
    if (!mul) return { error: "Enter a number for the multiplier.", method: method };
    var aLQ = parseXQ(cond2 && cond2.aL != null ? cond2.aL : "0");
    var aRQ = parseXQ(cond2 && cond2.aR != null ? cond2.aR : "0");
    if (!aLQ || !aRQ) return { error: "Condition values must be numbers.", method: method };
    var aL = xNum(aLQ), aR = xNum(aRQ);
    var opL = (cond2 && cond2.opL) || "ge", opR = (cond2 && cond2.opR) || "lt";
    var left = condPoly(contribs, opL, aL), right = scalePoly(condPoly(contribs, opR, aR), mul);
    var diff = subPoly(left, right);
    var e1 = { p: poly.B.p, q: poly.B.q, c: Q.sub(ONE, poly.C) };
    var e2 = { p: diff.B.p, q: diff.B.q, c: Q.neg(diff.C) };
    if (!Q.is0(poly.A.p) || !Q.is0(poly.A.q) || !Q.is0(poly.A.k) || !Q.is0(diff.A.p) || !Q.is0(diff.A.q)) {
      return { error: "This pair of conditions is not linear in two unknowns.", method: method };
    }
    method.push(coefName(poly.B.p, "p") + (Q.is0(poly.B.q) ? "" : (Q.cmp(poly.B.q, Z) < 0 ? "" : "+") + coefName(poly.B.q, "q")) + (Q.is0(poly.C) ? "" : "+" + exactTex(poly.C)) + "=1");
    method.push("P(X" + opTex(opL) + xLab(aLQ, cond2 && cond2.aL) + ")=" + exactTex(mul) + "P(X" + opTex(opR) + xLab(aRQ, cond2 && cond2.aR) + ")");
    var sol2 = solveLinear2(e1.p, e1.q, e1.c, e2.p, e2.q, e2.c);
    if (!sol2) return { error: "The two equations are dependent or inconsistent.", method: method };
    method.push("p=" + exactTex(sol2.p));
    method.push("q=" + exactTex(sol2.q));
    var fd2 = finishDist({ p: { q: sol2.p }, q: { q: sol2.q } });
    if (!fd2.ok) return failProbs(fd2, [sol2.p, sol2.q]);
    var ev2 = eventOf(fd2.dist), mom2 = moments(fd2.dist);
    (ev2.lines || [ev2.line]).forEach(function (ln) { method.push(ln); });
    return { method: method, dist: fd2.dist, event: ev2, p: sol2.p, q: sol2.q, EX: mom2 && mom2.EX, Var: mom2 && mom2.Var };
  }
  var name = vars[0], A = poly.A[name], B = poly.B[name], Ceq = Q.sub(poly.C, ONE);
  var nm = name === "k" ? "k" : name;
  if (Q.is0(A)) {
    if (Q.is0(B)) return { error: "Cannot solve for the unknown.", method: method };
    var u = Q.div(Q.neg(Ceq), B);
    var lhs = coefName(B, nm);
    method.push(lhs + "=" + signedTex(Q.neg(Ceq)));
    method.push(nm + "=" + exactTex(u));
    var vals = {}; vals[name] = { q: u };
    var fdL = finishDist(vals);
    if (!fdL.ok) return failProbs(fdL, [u]);
    var evL = eventOf(fdL.dist), momL = moments(fdL.dist);
    (evL.lines || [evL.line]).forEach(function (ln) { method.push(ln); });
    var outL = { method: method, dist: fdL.dist, event: evL, EX: momL && momL.EX, Var: momL && momL.Var };
    outL[name] = u;
    return outL;
  }
  method.push(joinTerms([coefName(A, nm + "^{2}"), coefName(B, nm), signedTex(Ceq)]) + "=0");
  var quad = solveQuad(A, B, Ceq, nm);
  if (quad.fact) method.push(quad.fact);
  if (!quad.roots.length) return { error: "No real value.", method: method };
  var bits = quad.roots.map(function (r) { return nm + "=" + (r.exact ? exactTex(r.q) : (r.num < 0 ? "(" + r.sf + ")" : r.sf)); });
  method.push(bits.join("\\text{ or }"));
  var kept = [], rejected = [], rejBad = [];
  for (i = 0; i < quad.roots.length; i++) {
    var rr = quad.roots[i], vls = {};
    vls[name] = rr.exact ? { q: rr.q } : { num: rr.num };
    var chk = finishDist(vls);
    if (chk.ok) kept.push({ root: rr, dist: chk.dist });
    else { rejected.push(rr); rejBad = rejBad.concat(chk.bad); }
  }
  if (!kept.length) return failProbs({ bad: rejBad }, rejected);
  if (rejected.length) {
    var whyR = rejectReason(rejBad), negRoot = rejected.some(function (r) { return r.exact ? Q.cmp(r.q, Z) < 0 : r.num < 0; });
    if (negRoot && whyR !== "greater than 1") whyR = "negative";
    method.push("A probability cannot be " + whyR + ".");
    method.push(nm + " = " + (kept[0].root.exact ? exactTex(kept[0].root.q) : kept[0].root.sf) + ".");
  }
  var use = kept[0];
  var evQ = eventOf(use.dist), momQ = moments(use.dist);
  (evQ.lines || [evQ.line]).forEach(function (ln) { method.push(ln); });
  var outQ = { method: method, dist: use.dist, event: evQ, rejected: rejected, EX: momQ && momQ.EX, Var: momQ && momQ.Var };
  outQ[name] = use.root.exact ? use.root.q : use.root.num;
  outQ[name + "Sf"] = use.root.exact ? (decStr(use.root.q) || Q.str(use.root.q)) : use.root.sf;
  return outQ;
}
function hypQ(nA, nO, m, k) {
  return Q.make(comb(nA, k) * comb(nO, m - k), comb(nA + nO, m));
}
function seqPath(nA, nO, m, k) {
  var nums = [], dens = [], a = nA, o = nO, n = nA + nO, i;
  for (i = 0; i < k; i++) { nums.push(a); dens.push(n); a--; n--; }
  for (i = 0; i < m - k; i++) { nums.push(o); dens.push(n); o--; n--; }
  return { nums: nums, dens: dens, mul: comb(m, k) };
}
function prodRaw(nums, dens) {
  var n = 1n, d = 1n, i;
  for (i = 0; i < nums.length; i++) { n *= BigInt(nums[i]); d *= BigInt(dens[i]); }
  return [n, d];
}
function seqTex(nums, dens) {
  var i, a = [];
  for (i = 0; i < nums.length; i++) a.push("\\dfrac{" + nums[i] + "}{" + dens[i] + "}");
  return a.join("\\times");
}
function readCount(v, label) {
  if (typeof v === "number" && Number.isInteger(v)) return { n: v };
  var p = parseIntStrict(v);
  if (p == null) return { error: label + " must be a whole number." };
  return { n: p };
}
function solveCounters(spec) {
  var a = readCount(spec.nA, "Colour A count"), b = readCount(spec.nB, "Colour B count"), c = readCount(spec.nC == null ? 0 : spec.nC, "Colour C count");
  var mR = readCount(spec.m, "Number taken");
  if (a.error) return { error: a.error, method: [] };
  if (b.error) return { error: b.error, method: [] };
  if (c.error) return { error: c.error, method: [] };
  if (mR.error) return { error: mR.error, method: [] };
  var nA = a.n, nB = b.n, nC = c.n, m = mR.n;
  var nO = nB + nC, N = nA + nO, method = [], k, dist = [];
  if (m < 2 || m > 3) return { error: "Number taken is 2 or 3.", method: [] };
  if (nA < 0 || nB < 0 || nC < 0) return { error: "Counts cannot be negative.", method: [] };
  if (!N) return { error: "There are no counters.", method: [] };
  if (m > N) return { error: "Cannot take more counters than there are.", method: [] };
  for (k = 0; k <= m; k++) {
    if (k > nA || (m - k) > nO) continue;
    var path = seqPath(nA, nO, m, k);
    var raw = prodRaw(path.nums, path.dens);
    if (path.mul > 1) { raw[0] *= BigInt(path.mul); }
    var q = Q.make(raw[0], raw[1]);
    dist.push({ x: k, xQ: Q.make(k), xStr: String(k), pQ: q, n: raw[0], d: raw[1], mul: path.mul, nums: path.nums, dens: path.dens, pNum: Number(q[0]) / Number(q[1]), tex: exactTex(q) });
  }
  var cd = 1n;
  dist.forEach(function (r) { cd = lcmB(cd, r.pQ[1]); });
  dist.forEach(function (r) {
    var line = "P(X=" + r.x + ")=";
    if (r.mul > 1) line += r.mul + "\\times";
    line += seqTex(r.nums, r.dens);
    if (line.length > 44) {
      method.push("P(X=" + r.x + ")=");
      method.push((r.mul > 1 ? r.mul + "\\times" : "") + seqTex(r.nums, r.dens));
    } else method.push(line);
    method.push("=" + asDenTex(r.pQ, r.d > cd ? r.d : cd));
  });
  var check = dist.map(function (r) { return asDenTex(r.pQ, cd); });
  method.push("Check:");
  pushJoined(method, check, "=1");
  var tot = Z;
  dist.forEach(function (r) { tot = Q.add(tot, r.pQ); });
  var mom = moments(dist);
  return { method: method, dist: dist, model: "counters", nA: nA, nB: nB, nC: nC, m: m, sum: tot, EX: mom && mom.EX, Var: mom && mom.Var, commonDen: cd };
}
function solveCoins(spec) {
  var pIn = parseCoef(spec.p), method = [];
  if (String(spec.p == null ? "" : spec.p).trim() === "") return { error: "Enter P(head).", method: [] };
  if (!pIn) return { error: "P(head) must be a number.", method: [] };
  if (Q.cmp(pIn, Z) < 0 || Q.cmp(pIn, ONE) > 0) return { error: "P(head) must be between 0 and 1.", method: [] };
  var qv = Q.sub(ONE, pIn), dist = [], k, toss = 3;
  var pT = exactTex(pIn), qT = exactTex(qv);
  for (k = 0; k <= toss; k++) {
    var c = comb(toss, k), pq = Q.mul(Q.make(c), Q.mul(Q.pow(pIn, k), Q.pow(qv, toss - k)));
    dist.push({ x: k, xQ: Q.make(k), xStr: String(k), pQ: pq, mul: c, pNum: Number(pq[0]) / Number(pq[1]), tex: exactTex(pq) });
  }
  var k2 = dist[2];
  var hht = Q.mul(Q.mul(pIn, pIn), qv);
  method.push("P(HHT)=" + timesJoin([pT, pT, qT]));
  method.push("=" + exactTex(hht));
  method.push("P(X=2)=" + k2.mul + "\\times" + timesJoin([pT, pT, qT]));
  method.push("=" + exactTex(k2.pQ));
  var tot = Z;
  dist.forEach(function (r) { tot = Q.add(tot, r.pQ); });
  method.push("Check: sum=" + exactTex(tot));
  var mom = moments(dist);
  return { method: method, dist: dist, model: "coins", p: pIn, q: qv, EX: mom && mom.EX, Var: mom && mom.Var, p2: k2.pQ, hht: hht };
}
function solve(spec) {
  spec = spec || {};
  var tab = spec.tab || "table";
  if (tab === "table") return solveTable(spec);
  var model = spec.model || "counters";
  if (model === "coins") return solveCoins(spec);
  return solveCounters(spec);
}

var TWE1 = "\\(X\\) takes the values 2, 3 and 5 only, with \\(P(X=x)=kx\\). Find \\(k\\) and \\(P(X\\ge 3)\\).";
var TWE2 = "The probabilities of the values of \\(X\\) are \\(0.2\\), \\(3p\\), \\(p^2\\) and \\(0.4\\). Find \\(p\\).";
var TQC1 = "\\(X\\) takes the values \\(1, 2, 3, 4\\) only, and \\(P(X=x)=kx\\). Find \\(k\\).";
var TQC2 = "\\(X\\) takes the values 0, 1, 2 and 3 only, with \\(P(X=0)=0.15\\), \\(P(X=1)=0.35\\) and \\(P(X=2)=0.3\\). Find \\(P(X=3)\\).";
var TQC3 = "\\(X\\) takes the values \\(1, 2, 3\\) only, and \\(P(X=x)=kx^2\\). Find \\(P(X=3)\\).";
var TON10 = "The discrete random variable \\(X\\) takes the values 1, 4, 5, 7 and 9 only. The probability distribution of \\(X\\) is shown in the table. \\(x=1, 4, 5, 7, 9\\) and \\(P(X=x)=4p, 5p^{2}, 1.5p, 2.5p, 1.5p\\). Find \\(p\\). [3]";
var TMJ21 = "The random variable \\(X\\) can take only the values \\(-2, -1, 0, 1, 2\\). The probability distribution of \\(X\\) is given in the following table. \\(P(X=x)=p, p, 0.1, q, q\\). Given that \\(P(X\\ge 0)=3P(X<0)\\), find the values of \\(p\\) and \\(q\\). [4]";
var BWE1 = "A box contains 4 blue and 2 yellow discs. Two are taken at random without replacement. \\(X\\) is the number of yellow discs taken. Draw up the probability distribution of \\(X\\).";
var BQC1 = "A bag contains 3 red and 5 blue counters. Two are taken at random without replacement. \\(X\\) is the number of red counters taken. Find \\(P(X=1)\\).";
var BQC3 = "A biased coin has \\(P(\\text{head})=0.6\\). It is tossed three times. \\(X\\) is the number of heads. Find \\(P(X=2)\\).";
var BFM16 = "A flower shop has 5 yellow roses, 3 red roses and 2 white roses. Martin chooses 3 roses at random. Draw up the probability distribution table for the number of white roses Martin chooses. [4]";
var BON12 = "Ashok has 3 green pens and 7 red pens. His friend Rod takes 3 of these pens at random, without replacement. Draw up a probability distribution table for the number of green pens Rod takes. [4]";

var TABLE_PRESETS = [
  { id: "we1", label: "Worked example 1", src: "S1-6.1 Worked example 1", text: TWE1, tab: "table", rows: [{ x: "2", form: "kx", coef: "1" }, { x: "3", form: "kx", coef: "1" }, { x: "5", form: "kx", coef: "1" }], eventOp: "ge", eventA: "3" },
  { id: "we2", label: "Worked example 2", src: "S1-6.1 Worked example 2", text: TWE2, tab: "table", rows: [{ x: "1", form: "num", coef: "0.2" }, { x: "2", form: "p", coef: "3" }, { x: "3", form: "p2", coef: "1" }, { x: "4", form: "num", coef: "0.4" }], eventOp: "ge", eventA: "1" },
  { id: "qc1", label: "Quick check 1", src: "S1-6.1 Quick check 1", text: TQC1, tab: "table", n: 4, rows: [{ x: "1", form: "kx", coef: "1" }, { x: "2", form: "kx", coef: "1" }, { x: "3", form: "kx", coef: "1" }, { x: "4", form: "kx", coef: "1" }], eventOp: "ge", eventA: "1" },
  { id: "qc2", label: "Quick check 2", src: "S1-6.1 Quick check 2", text: TQC2, tab: "table", a: 15, b: 35, c: 30, rows: [{ x: "0", form: "num", coef: "0.15" }, { x: "1", form: "num", coef: "0.35" }, { x: "2", form: "num", coef: "0.3" }, { x: "3", form: "num", coef: "" }], eventOp: "ge", eventA: "3" },
  { id: "qc3", label: "Quick check 3", src: "S1-6.1 Quick check 3", text: TQC3, tab: "table", n: 3, rows: [{ x: "1", form: "kx2", coef: "1" }, { x: "2", form: "kx2", coef: "1" }, { x: "3", form: "kx2", coef: "1" }], eventOp: "ge", eventA: "3" },
  { id: "on10", label: "Past paper ON10", src: "Past paper 9709/62/O/N/10 Q1", text: TON10, tab: "table", rows: [{ x: "1", form: "p", coef: "4" }, { x: "4", form: "p2", coef: "5" }, { x: "5", form: "p", coef: "1.5" }, { x: "7", form: "p", coef: "2.5" }, { x: "9", form: "p", coef: "1.5" }], eventOp: "ge", eventA: "1" },
  { id: "mj21", label: "Past paper MJ21", src: "Past paper 9709/53/M/J/21 Q2", text: TMJ21, tab: "table", rows: [{ x: "-2", form: "p", coef: "1" }, { x: "-1", form: "p", coef: "1" }, { x: "0", form: "num", coef: "0.1" }, { x: "1", form: "q", coef: "1" }, { x: "2", form: "q", coef: "1" }], eventOp: "ge", eventA: "0", cond2: { on: true, opL: "ge", aL: "0", mul: "3", opR: "lt", aR: "0" } }
];
var BUILD_PRESETS = [
  { id: "bwe1", label: "Worked example 1", src: "S1-6.2 Worked example 1", text: BWE1, tab: "build", model: "counters", nA: 2, nB: 4, nC: 0, m: 2, labA: "yellow", labB: "blue" },
  { id: "bqc1", label: "Quick check 1", src: "S1-6.2 Quick check 1", text: BQC1, tab: "build", model: "counters", r: 3, b: 5, nA: 3, nB: 5, nC: 0, m: 2, labA: "red", labB: "blue" },
  { id: "bqc3", label: "Quick check 3", src: "S1-6.2 Quick check 3", text: BQC3, tab: "build", model: "coins", p: "0.6" },
  { id: "bfm16", label: "Past paper FM16", src: "Past paper 9709/62/F/M/16 Q2", text: BFM16, tab: "build", model: "counters", nA: 2, nB: 5, nC: 3, m: 3, labA: "white", labB: "yellow", labC: "red" },
  { id: "bon12", label: "Past paper ON12", src: "Past paper 9709/61/O/N/12 Q1", text: BON12, tab: "build", model: "counters", nA: 3, nB: 7, nC: 0, m: 3, labA: "green", labB: "red" }
];
var PRESETS = { "S1-6.1": TABLE_PRESETS, "S1-6.2": BUILD_PRESETS, table: TABLE_PRESETS, build: BUILD_PRESETS };
var SHOW = {
  "S1-6.1-QC1-gen": Object.assign({}, TABLE_PRESETS[2], { n: 4 }),
  "S1-6.1-QC2-gen": Object.assign({}, TABLE_PRESETS[3], { a: 15, b: 35, c: 30 }),
  "S1-6.1-QC3-gen": Object.assign({}, TABLE_PRESETS[4], { n: 3 }),
  "S1-6.1-PP-9709-62-ON10-Q1": TABLE_PRESETS[5],
  "S1-6.1-PP-9709-53-MJ21-Q2": TABLE_PRESETS[6],
  "S1-6.2-QC1-gen": Object.assign({}, BUILD_PRESETS[1], { r: 3, b: 5 }),
  "S1-6.2-QC3-gen": Object.assign({}, BUILD_PRESETS[2], { p: 0.6 }),
  "S1-6.2-PP-9709-62-FM16-Q2": BUILD_PRESETS[3],
  "S1-6.2-PP-9709-61-ON12-Q1": BUILD_PRESETS[4]
};
var QUESTIONS = {
  "S1-6.1": ["S1-6.1-QC1-gen", "S1-6.1-QC2-gen", "S1-6.1-QC3-gen", "S1-6.1-PP-9709-62-ON10-Q1", "S1-6.1-PP-9709-53-MJ21-Q2"],
  "S1-6.2": ["S1-6.2-QC1-gen", "S1-6.2-QC2-gen", "S1-6.2-QC3-gen", "S1-6.2-PP-9709-62-FM16-Q2", "S1-6.2-PP-9709-61-ON12-Q1"]
};
var api = {
  solve: solve, comb: comb, formatSf3: formatSf3, presets: PRESETS, show: SHOW, questions: QUESTIONS,
  Q: Q, showVal: showVal, decStr: decStr, exactTex: exactTex, hypQ: hypQ, seqPath: seqPath, solveTable: solveTable,
  solveCounters: solveCounters, solveCoins: solveCoins
};
root.msDiscreteDist = api;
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
function svgEl(tag, attrs) {
  var n = root.document.createElementNS("http://www.w3.org/2000/svg", tag);
  Object.keys(attrs || {}).forEach(function (k) { n.setAttribute(k, String(attrs[k])); });
  return n;
}
function jax(node) {
  var p = root.msTypeset ? root.msTypeset([node]) : (root.MathJax && root.MathJax.typesetPromise ? root.MathJax.typesetPromise([node]) : null);
  function go() { fitMath(node.closest ? (node.closest("[data-widget]") || node) : node); }
  if (p && p.then) p.then(go, go);
  else go();
}
function splitTop(tex, seps) {
  var rows = [], buf = "", depth = 0, i, ch, prev, cmd;
  tex = String(tex || "");
  for (i = 0; i < tex.length; i++) {
    ch = tex.charAt(i);
    if (ch === "\\") {
      cmd = tex.slice(i).match(/^\\(?:left|right|lvert|rvert|bigl|bigr|Bigl|Bigr|vert)\b|^\\[{}|]/);
      if (cmd) {
        if (/^\\(?:left|lvert|bigl|Bigl|vert|\{)$/.test(cmd[0])) depth++;
        else if (/^\\(?:right|rvert|bigr|Bigr|vert|\||\})$/.test(cmd[0])) depth = Math.max(0, depth - 1);
        buf += cmd[0];
        i += cmd[0].length - 1;
        continue;
      }
    }
    if (ch === "{" || ch === "(" || ch === "[") depth++;
    else if (ch === "}" || ch === ")" || ch === "]") depth = Math.max(0, depth - 1);
    prev = buf.replace(/\s+$/g, "").slice(-1);
    if (depth === 0 && seps.indexOf(ch) >= 0 && buf && !(ch === "-" && (!prev || "+-=(,\\".indexOf(prev) >= 0))) {
      rows.push(buf);
      buf = ch;
    } else buf += ch;
  }
  if (buf) rows.push(buf);
  return rows.length ? rows : [tex];
}
function splitRows(tex, level) {
  var parts = [String(tex || "")], out = [], i, bits, j;
  if (level >= 1) {
    for (i = 0; i < parts.length; i++) {
      bits = splitTop(parts[i], "=");
      for (j = 0; j < bits.length; j++) out.push(bits[j]);
    }
    parts = out;
    out = [];
  }
  if (level >= 2) {
    for (i = 0; i < parts.length; i++) {
      bits = splitTop(parts[i], "+-\u2212");
      for (j = 0; j < bits.length; j++) out.push(bits[j]);
    }
    parts = out;
  }
  return parts;
}
function mjxNatural(mjx) {
  var fit = mjx.getAttribute("data-fit");
  if (fit) mjx.removeAttribute("data-fit");
  var w = Math.max(mjx.scrollWidth || 0, mjx.offsetWidth || 0, Math.ceil(mjx.getBoundingClientRect().width) || 0);
  if (fit) mjx.setAttribute("data-fit", fit);
  return w;
}
function contentWidth(el) {
  if (!el) return 0;
  var cs = root.getComputedStyle ? root.getComputedStyle(el) : null;
  var pad = cs ? (parseFloat(cs.paddingLeft) || 0) + (parseFloat(cs.paddingRight) || 0) : 0;
  return Math.max(0, (el.clientWidth || Math.round(el.getBoundingClientRect().width)) - pad);
}
function lineOverflows(line, box) {
  var room = line.clientWidth || contentWidth(box);
  var nodes = line.querySelectorAll("mjx-container"), i;
  if (!nodes.length) return line.scrollWidth > room + 1;
  for (i = 0; i < nodes.length; i++) {
    if (mjxNatural(nodes[i]) > room + 1) return true;
  }
  return false;
}
function fillLines(box, sources, levels) {
  box.textContent = "";
  sources.forEach(function (tx, idx) {
    splitRows(tx, levels[idx] || 0).forEach(function (row) {
      var d = el("div", "ms-dd-line");
      d.setAttribute("data-src", String(idx));
      d.setAttribute("data-row", row);
      d.textContent = isMathLine(row) || /^[+\-\u2212=]/.test(row) ? "\\(" + row + "\\)" : row;
      box.appendChild(d);
    });
  });
}
function typesetNode(node) {
  var p = root.msTypeset ? root.msTypeset([node]) : (root.MathJax && root.MathJax.typesetPromise ? root.MathJax.typesetPromise([node]) : null);
  if (p && p.then) return p;
  return Promise.resolve();
}
function layoutBox(box, sources) {
  var levels = sources.map(function () { return 0; });
  var gen = (box._gen || 0) + 1;
  box._gen = gen;
  box._src = sources;
  box._laying = true;
  box.setAttribute("data-laid", "0");
  function pass() {
    if (box._gen !== gen) return Promise.resolve();
    fillLines(box, sources, levels);
    return typesetNode(box).then(function () {
      var lines, changed = false, i, idx;
      if (box._gen !== gen) return;
      lines = box.querySelectorAll(".ms-dd-line");
      for (i = 0; i < lines.length; i++) {
        if (!lineOverflows(lines[i], box)) continue;
        idx = Number(lines[i].getAttribute("data-src"));
        if (levels[idx] < 2) {
          levels[idx] += 1;
          changed = true;
        }
      }
      if (changed) return pass();
      box._laying = false;
      box.setAttribute("data-laid", "1");
      fitMath(box.closest("[data-widget]") || box);
    }, function () { if (box._gen === gen) box._laying = false; });
  }
  return pass();
}
function fitMath(node) {
  if (!node || !node.querySelectorAll) return;
  var steps = ["9", "8", "7", "6", "5", "4"];
  node.querySelectorAll("mjx-container").forEach(function (mjx) {
    var room = mjx.parentElement;
    if (!room) return;
    mjx.removeAttribute("data-fit");
    var i, limit = contentWidth(room) || room.clientWidth || room.getBoundingClientRect().width;
    for (i = 0; i < steps.length; i++) {
      if (mjxNatural(mjx) <= limit + 1) return;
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
function stepper(aria, onSet) {
  var wrap = el("label", "ms-dd-field");
  wrap.appendChild(el("span", "ms-dd-flab", aria));
  var row = el("div", "ms-dd-step");
  var minus = btn("\u2212", function () { onSet("dec", inp); }, aria + " decrease");
  var inp = root.document.createElement("input");
  inp.type = "text";
  inp.inputMode = "decimal";
  inp.autocomplete = "off";
  inp.setAttribute("aria-label", aria);
  inp.addEventListener("input", function () { onSet("type", inp); });
  var plus = btn("+", function () { onSet("inc", inp); }, aria + " increase");
  row.appendChild(minus); row.appendChild(inp); row.appendChild(plus);
  wrap.appendChild(row);
  wrap._inp = inp;
  return wrap;
}
function textField(lab, aria, onIn) {
  var wrap = el("label", "ms-dd-field");
  wrap.appendChild(el("span", "ms-dd-flab", lab));
  var inp = root.document.createElement("input");
  inp.type = "text";
  inp.autocomplete = "off";
  inp.setAttribute("aria-label", aria);
  inp.addEventListener("input", function () { onIn(inp); });
  wrap.appendChild(inp);
  wrap._inp = inp;
  return wrap;
}
function selField(lab, aria, opts, onCh) {
  var wrap = el("label", "ms-dd-field");
  wrap.appendChild(el("span", "ms-dd-flab", lab));
  var s = root.document.createElement("select");
  s.setAttribute("aria-label", aria);
  opts.forEach(function (o) {
    var op = root.document.createElement("option");
    op.value = o[0]; op.textContent = o[1];
    s.appendChild(op);
  });
  s.addEventListener("change", function () { onCh(s); });
  wrap.appendChild(s);
  wrap._sel = s;
  return wrap;
}
function emptyRows() {
  var a = [], i;
  for (i = 0; i < 8; i++) a.push({ x: "", form: "num", coef: "" });
  return a;
}
function copyRows(src) {
  var a = emptyRows(), i;
  for (i = 0; i < src.length && i < 8; i++) a[i] = { x: String(src[i].x), form: src[i].form, coef: src[i].coef == null ? "" : String(src[i].coef) };
  return a;
}
function blankMeta() { return { src: "", srcKey: "", quote: "", example: null, edited: false, orig: { n: null, a: null, b: null, c: null, r: null, s: null, p: null } }; }
function isMathLine(tx) {
  if (/cannot|must be|Cannot |Counts |Number of|does not|Only one|Enter |between 0|whole number|no counters|more counters|dependent|real value|linear in two/.test(tx)) return false;
  return /\\|=|\^|\{/.test(tx);
}
function mathWrap(tx) {
  if (!tx) return "";
  if (/\\dfrac|\\frac|\\times|\^|\{|\\ge|\\le/.test(tx)) return "\\(" + tx + "\\)";
  return tx;
}

function mount(host) {
  var sec = sectionId(host) || "S1-6.1";
  var table0 = TABLE_PRESETS[0], build0 = BUILD_PRESETS[0];
  var state = {
    tab: sec === "S1-6.2" ? "build" : "table",
    table: { rows: copyRows(table0.rows), n: table0.rows.length, nRaw: String(table0.rows.length), eventOp: table0.eventOp, eventA: table0.eventA, cond2: false, opL: "ge", aL: "0", mul: "3", opR: "lt", aR: "0" },
    build: { model: "counters", nA: 2, nB: 4, nC: 0, m: 2, nARaw: "2", nBRaw: "4", nCRaw: "0", labA: "yellow", labB: "blue", labC: "red", p: "0.6" },
    tableMeta: blankMeta(), buildMeta: blankMeta()
  };
  host.classList.add("ms-ch6");
  host.tabIndex = 0;
  var head = el("p", "ms-ch6-h", "Discrete distribution");
  var tabs = el("div", "ms-ch6-seg");
  tabs.setAttribute("role", "group");
  tabs.setAttribute("aria-label", "Tab");
  function metaNow() { return state.tab === "table" ? state.tableMeta : state.buildMeta; }
  function switchTab(t) {
    state.tab = t;
    render();
  }
  var tabTable = btn("Table", function () { switchTab("table"); }, "Table");
  var tabBuild = btn("Build", function () { switchTab("build"); }, "Build");
  tabs.appendChild(tabTable); tabs.appendChild(tabBuild);
  var pres = el("div", "ms-dd-pres");
  pres.setAttribute("role", "group");
  pres.setAttribute("aria-label", "Examples");
  var allPre = TABLE_PRESETS.concat(BUILD_PRESETS);
  var preBtns = allPre.map(function (p) {
    var b = btn("", function () { apply(p, false); }, p.label);
    b.className = "ms-dd-pre";
    b.setAttribute("data-tab", p.tab);
    b.setAttribute("data-id", p.id);
    b.setAttribute("aria-label", p.src);
    b.appendChild(el("span", "ms-dd-pname", p.label));
    b.appendChild(el("span", "ms-dd-psrc", "Source: " + p.src));
    pres.appendChild(b);
    return b;
  });
  var editedLab = el("span", "ms-dd-edited", "edited");
  var reset = btn("Reset to example", function () { var m = metaNow(); if (m.example) apply(m.example, false); }, "Reset to example");
  reset.className = "ms-dd-reset";
  var src = el("p", "ms-dd-src", "");
  var quote = el("p", "ms-dd-quote", "");
  var err = el("p", "ms-ch6-err", "");
  var paneT = el("div", "ms-dd-table");
  var nStep = stepper("Number of values", function (how, inp) {
    bump("table", "n", 1, 8, how, inp);
  });
  var rowsBox = el("div", "ms-dd-rows");
  var rowEls = [];
  (function () {
    var i;
    for (i = 0; i < 8; i++) {
      (function (idx) {
        var row = el("div", "ms-dd-trow");
        var fx = textField("x", "x " + (idx + 1), function (inp) { state.table.rows[idx].x = inp.value; metaNow().edited = true; paint(); });
        var fc = textField("coefficient", "coefficient " + (idx + 1), function (inp) { state.table.rows[idx].coef = inp.value; metaNow().edited = true; paint(); });
        var ff = selField("form", "form " + (idx + 1), [["num", "number"], ["k", "k"], ["k2", "k²"], ["p", "p"], ["p2", "p²"], ["q", "q"], ["q2", "q²"], ["kx", "k·x"], ["kx2", "k·x²"]], function (s) { state.table.rows[idx].form = s.value; metaNow().edited = true; paint(); });
        row.appendChild(fx); row.appendChild(fc); row.appendChild(ff);
        rowsBox.appendChild(row);
        rowEls.push({ row: row, x: fx._inp, coef: fc._inp, form: ff._sel });
      })(i);
    }
  })();
  var evOp = selField("Event", "Event inequality", [["ge", "X ≥ a"], ["gt", "X > a"], ["le", "X ≤ a"], ["lt", "X < a"]], function (s) { state.table.eventOp = s.value; metaNow().edited = true; paint(); });
  var evA = textField("a", "Event value a", function (inp) { state.table.eventA = inp.value; metaNow().edited = true; paint(); });
  var condChk = el("label", "ms-dd-chk");
  var condInp = root.document.createElement("input");
  condInp.type = "checkbox";
  condInp.setAttribute("aria-label", "Second condition");
  condInp.addEventListener("change", function () { state.table.cond2 = condInp.checked; metaNow().edited = true; paint(); });
  condChk.appendChild(condInp);
  condChk.appendChild(el("span", "", "Second condition"));
  var cOpL = selField("Left inequality", "Left inequality", [["ge", "X ≥"], ["gt", "X >"], ["le", "X ≤"], ["lt", "X <"]], function (s) { state.table.opL = s.value; metaNow().edited = true; paint(); });
  var cAL = textField("Left a", "Left a", function (inp) { state.table.aL = inp.value; metaNow().edited = true; paint(); });
  var cMul = textField("Multiplier", "Condition multiplier", function (inp) { state.table.mul = inp.value; metaNow().edited = true; paint(); });
  var cOpR = selField("Right inequality", "Right inequality", [["ge", "X ≥"], ["gt", "X >"], ["le", "X ≤"], ["lt", "X <"]], function (s) { state.table.opR = s.value; metaNow().edited = true; paint(); });
  var cAR = textField("Right a", "Right a", function (inp) { state.table.aR = inp.value; metaNow().edited = true; paint(); });
  paneT.appendChild(nStep); paneT.appendChild(rowsBox);
  paneT.appendChild(evOp); paneT.appendChild(evA);
  paneT.appendChild(condChk); paneT.appendChild(cOpL); paneT.appendChild(cAL); paneT.appendChild(cMul); paneT.appendChild(cOpR); paneT.appendChild(cAR);

  var paneB = el("div", "ms-dd-build");
  paneB.hidden = true;
  var chipsM = el("div", "ms-dd-chips");
  chipsM.setAttribute("role", "group");
  chipsM.setAttribute("aria-label", "Model");
  function setModel(m) { return function () { state.build.model = m; metaNow().edited = true; render(); }; }
  var chipC = btn("counters without replacement", setModel("counters"), "counters without replacement");
  var chipK = btn("coin tossed 3 times", setModel("coins"), "coin tossed 3 times");
  [chipC, chipK].forEach(function (c) { c.className = "ms-dd-chip"; chipsM.appendChild(c); });
  var paneC = el("div", "ms-dd-counters");
  var nAStep = stepper("Colour A count", function (how, inp) { bump("build", "nA", 0, 12, how, inp); });
  var nBStep = stepper("Colour B count", function (how, inp) { bump("build", "nB", 0, 12, how, inp); });
  var nCStep = stepper("Colour C count", function (how, inp) { bump("build", "nC", 0, 12, how, inp); });
  var labAf = textField("Colour A label", "Colour A label", function (inp) { state.build.labA = inp.value; metaNow().edited = true; paint(); });
  var labBf = textField("Colour B label", "Colour B label", function (inp) { state.build.labB = inp.value; metaNow().edited = true; paint(); });
  var labCf = textField("Colour C label", "Colour C label", function (inp) { state.build.labC = inp.value; metaNow().edited = true; paint(); });
  var mChips = el("div", "ms-dd-chips");
  mChips.setAttribute("role", "group");
  mChips.setAttribute("aria-label", "Number taken");
  var m2 = btn("take 2", function () { state.build.m = 2; metaNow().edited = true; render(); }, "take 2");
  var m3 = btn("take 3", function () { state.build.m = 3; metaNow().edited = true; render(); }, "take 3");
  m2.className = "ms-dd-chip"; m3.className = "ms-dd-chip";
  mChips.appendChild(m2); mChips.appendChild(m3);
  paneC.appendChild(nAStep); paneC.appendChild(nBStep); paneC.appendChild(nCStep);
  paneC.appendChild(labAf); paneC.appendChild(labBf); paneC.appendChild(labCf); paneC.appendChild(mChips);
  var paneK = el("div", "ms-dd-coins");
  var pF = textField("P(head)", "P(head)", function (inp) { state.build.p = inp.value; metaNow().edited = true; paint(); });
  paneK.appendChild(pF);
  paneB.appendChild(chipsM); paneB.appendChild(paneC); paneB.appendChild(paneK);

  var stage = el("div", "ms-dd-stage");
  var cap = el("p", "ms-dd-cap", "");
  var svg = svgEl("svg", { class: "ms-dd-svg", viewBox: "0 0 320 200", role: "img", "aria-label": "Bar chart of the probability distribution" });
  var coins = el("div", "ms-dd-coinsout");
  var vtab = el("div", "ms-dd-vtab");
  stage.appendChild(cap); stage.appendChild(svg); stage.appendChild(coins); stage.appendChild(vtab);
  var sum = el("div", "ms-dd-sum");
  var formula = el("div", "ms-ch6-formula ms-dd-method");
  var qs = el("details", "ms-dd-qs");
  var ctl = el("div", "ms-dd-ctl");
  ctl.appendChild(tabs); ctl.appendChild(pres); ctl.appendChild(editedLab); ctl.appendChild(reset);
  ctl.appendChild(src); ctl.appendChild(quote); ctl.appendChild(err); ctl.appendChild(paneT); ctl.appendChild(paneB);
  host.appendChild(head); host.appendChild(ctl); host.appendChild(stage); host.appendChild(sum); host.appendChild(formula); host.appendChild(qs);

  function bump(side, key, lo, hi, how, inp) {
    var bag = side === "table" ? state.table : state.build;
    var rawKey = key + "Raw";
    var cur = bag[key];
    var typed = parseIntStrict(inp.value);
    if (how === "type") {
      bag[rawKey] = inp.value;
      if (typed != null) bag[key] = typed;
      metaNow().edited = true;
      paint();
      return;
    }
    var v = typed != null ? typed : cur;
    if (how === "dec") v = v - 1;
    if (how === "inc") v = v + 1;
    if (v < lo) v = lo;
    if (v > hi) v = hi;
    bag[key] = v;
    bag[rawKey] = String(v);
    metaNow().edited = true;
    render();
  }
  function specNow() {
    if (state.tab === "table") {
      return {
        tab: "table",
        n: state.table.nRaw,
        rows: state.table.rows,
        eventOp: state.table.eventOp, eventA: state.table.eventA,
        cond2: { on: state.table.cond2, opL: state.table.opL, aL: state.table.aL, mul: state.table.mul, opR: state.table.opR, aR: state.table.aR }
      };
    }
    var b = state.build;
    return {
      tab: "build", model: b.model, nA: b.nARaw, nB: b.nBRaw, nC: b.nCRaw, m: b.m,
      labA: b.labA, labB: b.labB, labC: b.labC, p: b.p
    };
  }
  function writeMeta(p) {
    var m = (p.tab === "build" || (p.model && p.tab !== "table")) ? state.buildMeta : state.tableMeta;
    if (p.tab === "table" || p.rows) m = state.tableMeta;
    if (p.tab === "build" || p.model) m = state.buildMeta;
    m.example = p;
    m.src = p.src || "";
    m.srcKey = p.id || "";
    m.quote = p.text || "";
    m.edited = false;
    m.orig = { n: p.n, a: p.a, b: p.b, c: p.c, r: p.r, s: p.s, p: p.p };
  }
  function apply(p, fromShow) {
    if (p.tab) state.tab = p.tab;
    else if (p.rows) state.tab = "table";
    else if (p.model) state.tab = "build";
    writeMeta(p);
    if (p.tab === "table" || p.rows) {
      state.table.rows = copyRows(p.rows || []);
      state.table.n = (p.rows || []).length;
      state.table.nRaw = String(state.table.n);
      state.table.eventOp = p.eventOp || "ge";
      state.table.eventA = p.eventA == null ? "0" : String(p.eventA);
      state.table.cond2 = !!(p.cond2 && p.cond2.on);
      if (p.cond2) {
        state.table.opL = p.cond2.opL || "ge"; state.table.aL = p.cond2.aL || "0";
        state.table.mul = p.cond2.mul || "3"; state.table.opR = p.cond2.opR || "lt"; state.table.aR = p.cond2.aR || "0";
      }
    }
    if ((p.tab === "build" || p.model) && p.model) {
      state.build.model = p.model;
      if (p.nA != null) { state.build.nA = p.nA; state.build.nARaw = String(p.nA); }
      if (p.nB != null) { state.build.nB = p.nB; state.build.nBRaw = String(p.nB); }
      if (p.nC != null) { state.build.nC = p.nC; state.build.nCRaw = String(p.nC); }
      if (p.m != null) state.build.m = p.m;
      if (p.labA) state.build.labA = p.labA;
      if (p.labB) state.build.labB = p.labB;
      if (p.labC) state.build.labC = p.labC;
      if (p.p != null) state.build.p = String(p.p);
    }
    render();
  }
  function paintChart(dist) {
    while (svg.firstChild) svg.removeChild(svg.firstChild);
    var W = 320, H = 200, L = 40, R = 308, T = 28, B = 158, i;
    svg.setAttribute("viewBox", "0 0 " + W + " " + H);
    svg.appendChild(svgEl("line", { x1: L, y1: B, x2: R, y2: B, stroke: "#1a1a1a", "stroke-width": "1.2" }));
    svg.appendChild(svgEl("line", { x1: L, y1: B, x2: L, y2: T, stroke: "#1a1a1a", "stroke-width": "1.2" }));
    function txt(x, y, s, extra) {
      var t = svgEl("text", Object.assign({ x: x, y: y, "font-size": "10", "font-family": "sans-serif", fill: "#334155" }, extra || {}));
      t.textContent = s;
      svg.appendChild(t);
    }
    txt(L - 6, T + 4, "1", { "text-anchor": "end" });
    txt(L - 6, (T + B) / 2 + 4, "0.5", { "text-anchor": "end" });
    txt(L - 6, B + 4, "0", { "text-anchor": "end" });
    txt((L + R) / 2, 16, "P(X = x)", { "text-anchor": "middle", "font-size": "11" });
    var n = dist && dist.length ? dist.length : 0;
    if (!n) return;
    var ymax = 1, bw = (R - L) / n;
    function X(i) { return L + (i + 0.5) * bw; }
    function Y(v) { var p = v; if (p < 0) p = 0; if (p > ymax) p = ymax; return B - p * (B - T) / ymax; }
    for (i = 0; i < n; i++) {
      var pv = dist[i].pNum != null && isFinite(dist[i].pNum) ? dist[i].pNum : (dist[i].pQ ? Number(dist[i].pQ[0]) / Number(dist[i].pQ[1]) : 0);
      var y = Y(pv), h = B - y; if (h < 0) { y = B; h = 0; }
      var ok = dist[i].valid !== false && pv >= 0 && pv <= 1;
      var col = ok ? "#0b5cab" : "#dc2626";
      svg.appendChild(svgEl("rect", { x: X(i) - bw * 0.32, y: y, width: bw * 0.64, height: h, fill: col, "fill-opacity": ok ? "0.35" : "0.55", stroke: col }));
      txt(X(i), B + 14, dist[i].xStr || String(dist[i].x), { "text-anchor": "middle" });
    }
    txt((L + R) / 2, H - 6, "x", { "text-anchor": "middle", "font-style": "italic" });
  }
  function paintTree(b) {
    while (svg.firstChild) svg.removeChild(svg.firstChild);
    var nA = parseIntStrict(b.nARaw), nB = parseIntStrict(b.nBRaw), nC = parseIntStrict(b.nCRaw);
    if (nA == null || nB == null || nC == null) return;
    var nO = nB + nC, N = nA + nO, m = b.m | 0;
    var labA = b.labA || "A", labB = nO && nC ? "other" : (b.labB || "B");
    var lines = [];
    function walk(depth, aLeft, oLeft, nLeft, xTaken, prefix, last) {
      if (depth === m) {
        lines.push(prefix + (last ? "\u2514 " : "\u251c ") + "X = " + xTaken);
        return;
      }
      var kids = [];
      if (aLeft > 0) kids.push({ a: true });
      if (oLeft > 0) kids.push({ a: false });
      kids.forEach(function (kid, ix) {
        var end = ix === kids.length - 1;
        var branch = prefix + (end ? "\u2514 " : "\u251c ");
        var next = prefix + (end ? "  " : "\u2502 ");
        if (kid.a) {
          lines.push(branch + labA + " " + aLeft + "/" + nLeft);
          walk(depth + 1, aLeft - 1, oLeft, nLeft - 1, xTaken + 1, next, end);
        } else {
          lines.push(branch + labB + " " + oLeft + "/" + nLeft);
          walk(depth + 1, aLeft, oLeft - 1, nLeft - 1, xTaken, next, end);
        }
      });
    }
    if (N && m <= N && nA >= 0 && nO >= 0) walk(0, nA, nO, N, 0, "", true);
    var H = Math.max(200, 16 + lines.length * 16 + 12);
    svg.setAttribute("viewBox", "0 0 320 " + H);
    svg.setAttribute("aria-label", "Tree of draws without replacement");
    var y = 18;
    lines.forEach(function (ln) {
      var t = svgEl("text", { x: 8, y: y, "font-size": "11", "font-family": "sans-serif", fill: "#1e293b" });
      t.textContent = ln;
      svg.appendChild(t);
      y += 16;
    });
  }
  function paintCoins(m) {
    coins.textContent = "";
    if (!m || !m.dist) return;
    var names = ["TTT", "HTT THT TTH", "HHT HTH THH", "HHH"];
    m.dist.forEach(function (r) {
      var p = el("p", "ms-dd-cout");
      p.textContent = "X = " + r.x + "  (" + names[r.x] + ")  P = " + mathWrap(r.pQ ? Q.tex(r.pQ) : "");
      coins.appendChild(p);
    });
    jax(coins);
  }
  function paintVals(dist) {
    vtab.textContent = "";
    if (!dist || !dist.length) return;
    var tbl = el("table", "ms-dd-vt");
    dist.forEach(function (r) {
      var tr = el("tr", r.valid === false ? "bad" : "");
      tr.appendChild(el("td", "", "x = " + (r.xStr || r.x)));
      var pTex = r.pQ ? Q.tex(r.pQ) : (r.tex || formatSf3(r.pNum));
      tr.appendChild(el("td", "", "P = " + mathWrap(pTex)));
      tbl.appendChild(tr);
    });
    vtab.appendChild(tbl);
    jax(vtab);
  }
  function paint() {
    var spec = specNow();
    var m = solve(spec);
    var dist = (m && !m.error && m.dist) || [];
    var meta = metaNow();
    err.textContent = (m && m.error) || "";
    src.textContent = meta.src ? "Source: " + meta.src : "";
    quote.textContent = meta.quote || "";
    if (meta.quote) jax(quote);
    editedLab.hidden = !meta.edited;
    reset.hidden = !meta.edited || !meta.example;
    var i, nShow = parseIntStrict(state.table.nRaw);
    if (nShow == null || nShow < 1) nShow = 0;
    if (nShow > 8) nShow = 8;
    for (i = 0; i < 8; i++) {
      rowEls[i].row.hidden = i >= nShow;
      setIfFree(rowEls[i].x, state.table.rows[i].x);
      setIfFree(rowEls[i].coef, state.table.rows[i].coef);
      rowEls[i].form.value = state.table.rows[i].form || "num";
    }
    setIfFree(nStep._inp, state.table.nRaw);
    evOp._sel.value = state.table.eventOp;
    setIfFree(evA._inp, state.table.eventA);
    condInp.checked = !!state.table.cond2;
    cOpL._sel.value = state.table.opL; setIfFree(cAL._inp, state.table.aL);
    setIfFree(cMul._inp, state.table.mul); cOpR._sel.value = state.table.opR; setIfFree(cAR._inp, state.table.aR);
    setIfFree(nAStep._inp, state.build.nARaw); setIfFree(nBStep._inp, state.build.nBRaw); setIfFree(nCStep._inp, state.build.nCRaw);
    setIfFree(labAf._inp, state.build.labA); setIfFree(labBf._inp, state.build.labB); setIfFree(labCf._inp, state.build.labC);
    setIfFree(pF._inp, state.build.p);
    paneT.hidden = state.tab !== "table";
    paneB.hidden = state.tab !== "build";
    paneC.hidden = state.build.model !== "counters";
    paneK.hidden = state.build.model !== "coins";
    tabTable.setAttribute("aria-pressed", state.tab === "table" ? "true" : "false");
    tabBuild.setAttribute("aria-pressed", state.tab === "build" ? "true" : "false");
    chipC.setAttribute("aria-pressed", state.build.model === "counters" ? "true" : "false");
    chipK.setAttribute("aria-pressed", state.build.model === "coins" ? "true" : "false");
    m2.setAttribute("aria-pressed", state.build.m === 2 ? "true" : "false");
    m3.setAttribute("aria-pressed", state.build.m === 3 ? "true" : "false");
    preBtns.forEach(function (b, ix) {
      var p = allPre[ix];
      b.hidden = p.tab !== state.tab;
      b.setAttribute("aria-pressed", !meta.edited && meta.srcKey === p.id ? "true" : "false");
    });
    coins.hidden = !(state.tab === "build" && state.build.model === "coins");
    svg.hidden = false;
    if (state.tab === "table") {
      cap.textContent = "Bar chart of P(X = x). Invalid probabilities are red. Values are in the table under the chart.";
      svg.setAttribute("aria-label", cap.textContent);
      paintChart(dist);
    } else if (state.build.model === "counters") {
      cap.textContent = (parseIntStrict(state.build.nARaw) || 0) + " " + (state.build.labA || "A") + " and " + ((parseIntStrict(state.build.nBRaw) || 0) + (parseIntStrict(state.build.nCRaw) || 0)) + " other. Take " + state.build.m + " without replacement. X = number of " + (state.build.labA || "A") + ".";
      if (m && m.error) { while (svg.firstChild) svg.removeChild(svg.firstChild); }
      else paintTree(state.build);
    } else {
      cap.textContent = "Three tosses. X = number of heads.";
      paintChart(dist);
      paintCoins(m && !m.error ? m : null);
    }
    paintVals(dist);
    var meth = (m && m.method) || [];
    formula.setAttribute("data-method", meth.join("|"));
    formula._src = meth;
    if (meth.length) layoutBox(formula, meth);
    else { formula.textContent = ""; formula.setAttribute("data-laid", "1"); }
    var bits = [];
    if (m && !m.error && m.k != null) bits.push("k=" + (typeof m.k === "object" && m.k.length === 2 ? exactTex(m.k) : (m.kSf || m.k)));
    if (m && !m.error && m.p != null && m.p.length === 2) bits.push("p=" + exactTex(m.p));
    if (m && !m.error && m.q != null && m.q.length === 2) bits.push("q=" + exactTex(m.q));
    if (m && !m.error && m.event && m.event.lines) m.event.lines.forEach(function (ln) { bits.push(ln); });
    else if (m && !m.error && m.event) bits.push(m.event.line);
    if (m && !m.error && m.p2) bits.push("P(X=2)=" + exactTex(m.p2));
    if (m && !m.error && m.EX) bits.push("E(X)=" + exactTex(m.EX));
    if (m && !m.error && m.EX) bits.push("for 6.3");
    if (m && !m.error && m.Var) bits.push("Var(X)=" + exactTex(m.Var));
    if (m && !m.error && m.Var) bits.push("for 6.3");
    sum._src = bits;
    if (bits.length) layoutBox(sum, bits);
    else { sum.textContent = ""; sum.setAttribute("data-laid", "1"); }
    host.setAttribute("data-ready", "1");
    host.setAttribute("data-tab", state.tab);
    host.setAttribute("data-source", meta.src || "");
    host.setAttribute("data-edited", meta.edited ? "1" : "0");
    host.setAttribute("data-model", state.tab === "build" ? state.build.model : "table");
    host.setAttribute("data-n", state.tab === "table" ? String(state.table.nRaw) : "");
    host.setAttribute("data-na", String(state.build.nARaw));
    host.setAttribute("data-nb", String(state.build.nBRaw));
    host.setAttribute("data-m", String(state.build.m));
    host.setAttribute("data-phead", state.build.p || "");
    host.setAttribute("data-a", meta.orig.a != null ? String(meta.orig.a) : "");
    host.setAttribute("data-b", meta.orig.b != null ? String(meta.orig.b) : String(state.build.nBRaw));
    host.setAttribute("data-c", meta.orig.c != null ? String(meta.orig.c) : "");
    host.setAttribute("data-r", meta.orig.r != null ? String(meta.orig.r) : String(state.build.nARaw));
    host.setAttribute("data-s", meta.orig.s != null ? String(meta.orig.s) : "");
    host.setAttribute("data-k", m && !m.error && m.k != null ? (typeof m.k === "object" && m.k.length === 2 ? showVal(m.k) : String(m.kSf || m.k)) : "");
    host.setAttribute("data-p", m && !m.error && m.p && m.p.length === 2 ? showVal(m.p) : (m && !m.error && m.p2 ? showVal(m.p2) : (m && !m.error && m.event ? String(m.event.tex) : "")));
    host.setAttribute("data-q", m && !m.error && m.q && m.q.length === 2 ? showVal(m.q) : "");
    host.setAttribute("data-event", m && !m.error && m.event ? String(m.event.tex) : "");
    host.setAttribute("data-err", (m && m.error) || "");
    host.setAttribute("data-quote", meta.quote || "");
    host.setAttribute("data-cap", cap.textContent || "");
    if (root.requestAnimationFrame) root.requestAnimationFrame(function () { root.requestAnimationFrame(refit); });
    else refit();
  }
  function render() { paint(); }
  var laying = false, lastW = 0, lastP = "", pendingRefit = false;
  function refit() {
    var w = Math.round(host.getBoundingClientRect().width);
    var p = host.getAttribute("data-present") || "0";
    fitMath(host);
    if (laying || formula._laying || sum._laying) { pendingRefit = true; return; }
    if (w === lastW && p === lastP) return;
    if (!formula._src && !sum._src) return;
    lastW = w;
    lastP = p;
    laying = true;
    var jobs = [];
    if (formula._src && formula._src.length) jobs.push(layoutBox(formula, formula._src));
    if (sum._src && sum._src.length) jobs.push(layoutBox(sum, sum._src));
    Promise.all(jobs).then(function () {
      laying = false;
      fitMath(host);
      if (pendingRefit) { pendingRefit = false; refit(); }
    }, function () { laying = false; });
  }

  writeMeta(TABLE_PRESETS[0]);
  writeMeta(BUILD_PRESETS[0]);
  apply(sec === "S1-6.2" ? BUILD_PRESETS[0] : TABLE_PRESETS[0], false);
  if (root.msWidget && root.msWidget.armPresent) {
    root.msWidget.armPresent(host, { onChange: function () {
      host.classList.toggle("ms-present", host.getAttribute("data-present") === "1");
      if (root.requestAnimationFrame) root.requestAnimationFrame(function () { root.requestAnimationFrame(refit); });
      else refit();
    } });
  }
  if (root.addEventListener) root.addEventListener("resize", refit);
  if (root.ResizeObserver) new root.ResizeObserver(function () { refit(); }).observe(host);
  if (root.msQBlock && root.msQBlock.mount && QUESTIONS[sec]) {
    root.msQBlock.mount(qs, sec, QUESTIONS[sec], function (id) {
      var spec = SHOW[id];
      if (spec) apply(spec, true);
    });
    if (sec === "S1-6.2") {
      var tries = 0;
      (function dropQc2Show() {
        var card = qs.querySelector('.practice-card[data-task="S1-6.2-QC2-gen"]'), btns, bi;
        if (card) {
          btns = card.querySelectorAll("button");
          for (bi = 0; bi < btns.length; bi++) {
            if ((btns[bi].textContent || "") === "Show on the widget") card.removeChild(btns[bi]);
          }
          return;
        }
        if (tries++ < 80) setTimeout(dropQc2Show, 50);
      })();
    }
  }
}

function register() {
  if (!root.msWidget || !root.msWidget.kinds) { setTimeout(register, 30); return; }
  var W = root.msWidget;
  if (W.kinds.__discretedist) { if (W.scan) W.scan(root.document); return; }
  W.kinds.__discretedist = true;
  W.kinds["discrete-distribution"] = function (node) {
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
