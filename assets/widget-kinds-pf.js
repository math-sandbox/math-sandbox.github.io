(function (root) {
"use strict";
var E = root.msExact;
if (!E && typeof require === "function") E = require("./widget-exact.js");
var Q = E.Q, P = E.poly;
var Z = Q.make(0), ONE = Q.make(1);
function is0(q) { return Q.is0(q); }
function eq(a, b) { return Q.eq(a, b); }
function asQ(v) { return Array.isArray(v) ? v : Q.make(v); }
function asPoly(a) {
  return P.trim((a || []).map(function (c) { return asQ(c); }));
}
function polyPieces(p, v, tight) {
  var out = [], i, c, sign, body, x;
  p = P.trim(p);
  for (i = p.length - 1; i >= 0; i--) {
    c = P.coef(p, i);
    if (is0(c)) continue;
    sign = c[0] < 0n ? -1 : 1;
    if (sign < 0) c = Q.neg(c);
    x = i === 0 ? "" : i === 1 ? v : v + "^" + i;
    if (i === 0) body = Q.str(c);
    else if (eq(c, ONE)) body = x;
    else if (c[1] === 1n) body = c[0].toString() + x;
    else body = "(" + Q.str(c) + ")" + x;
    out.push({ sign: sign, text: body });
  }
  return out;
}
function joinPieces(parts) {
  var s = "", i, p;
  for (i = 0; i < parts.length; i++) {
    p = parts[i];
    if (!s) s = (p.sign < 0 ? "-" : "") + p.text;
    else s += (p.sign < 0 ? " - " : " + ") + p.text;
  }
  return s || "0";
}
function polyPlain(p, v) { return joinPieces(polyPieces(p, v, false)); }
function tight(p, v) { return polyPlain(p, v).replace(/ \+ /g, "+").replace(/ - /g, "-"); }
function wrapT(t) {
  if (t === "0" || t === "1" || /^-?\d+(\/\d+)?$/.test(t)) return t;
  return "(" + t + ")";
}
function denPart(denText, pow, v) {
  if (pow === 1 && denText === v) return v;
  if (pow === 1) return "(" + denText + ")";
  return "(" + denText + ")^" + pow;
}
function fracText(numText, denText, pow, v) {
  var paren = /[+\-/]/.test(numText);
  var n = numText === "1" ? "1" : paren ? "(" + numText + ")" : numText;
  return n + "/" + denPart(denText, pow, v);
}
function wrapped(s) {
  if (s.length < 2 || s[0] !== "(" || s[s.length - 1] !== ")") return false;
  var d = 0, i;
  for (i = 0; i < s.length; i++) {
    if (s[i] === "(") d++;
    else if (s[i] === ")") d--;
    if (d === 0 && i < s.length - 1) return false;
  }
  return d === 0;
}
function stripWrap(s) { while (wrapped(s)) s = s.slice(1, -1); return s; }
function topSlash(s) {
  var d = 0, i;
  for (i = 0; i < s.length; i++) {
    if (s[i] === "(") d++;
    else if (s[i] === ")") d--;
    else if (s[i] === "/" && d === 0) return i;
  }
  return -1;
}
function plainToTex(s) {
  return String(s).split(" = ").map(sideTex).join(" = ");
}
function sideTex(s) {
  var terms = [], cur = "", depth = 0, i, ch;
  s = s.trim();
  for (i = 0; i < s.length; i++) {
    ch = s[i];
    if (ch === "(") depth++;
    else if (ch === ")") depth--;
    if (depth === 0 && (s.slice(i, i + 3) === " + " || s.slice(i, i + 3) === " - ")) {
      terms.push(cur);
      terms.push(s.slice(i, i + 3));
      cur = "";
      i += 2;
      continue;
    }
    cur += ch;
  }
  if (cur) terms.push(cur);
  return terms.map(function (t) { return t === " + " || t === " - " ? t : termToTex(t.trim()); }).join("");
}
function termToTex(t) {
  t = t.trim();
  if (!t) return "";
  if (t[0] === "-") return "-" + termToTex(t.slice(1).trim());
  var fact = t.match(/^\(([^()]*)\)\((.*)\)$/);
  if (fact && fact[1].indexOf("/") >= 0) return termToTex(fact[1]) + "\\left(" + sideTex(fact[2]) + "\\right)";
  var coef = t.match(/^\(([^()]*)\)([A-H])$/);
  if (coef && coef[1].indexOf("/") >= 0) return termToTex(coef[1]) + coef[2];
  var sl = topSlash(t);
  if (sl < 0) return t.replace(/\^(\d+)/g, "^{$1}");
  return "\\dfrac{" + stripWrap(t.slice(0, sl)).replace(/\^(\d+)/g, "^{$1}") + "}{" + stripWrap(t.slice(sl + 1)).replace(/\^(\d+)/g, "^{$1}") + "}";
}
function coefName(k, name) {
  if (eq(k, ONE)) return name;
  if (eq(k, Q.make(-1))) return "-" + name;
  if (k[0] < 0n) return "-" + Q.str(Q.neg(k)) + name;
  if (k[1] === 1n) return k[0].toString() + name;
  return "(" + Q.str(k) + ")" + name;
}
function linKey(a, b) {
  if (!a || is0(a)) return null;
  var A = a[0] * b[1], B = b[0] * a[1], g, s;
  g = A < 0n ? -A : A;
  s = B < 0n ? -B : B;
  while (s) { var t = g % s; g = s; s = t; }
  g = g || 1n;
  A /= g; B /= g;
  if (A < 0n) { A = -A; B = -B; }
  return A.toString() + "," + B.toString();
}
function solveRect(rows, rhs) {
  var n = rows.length ? rows[0].length : 0, m = rows.length, M = [], i, j;
  if (!n) return [];
  for (i = 0; i < m; i++) {
    M.push(rows[i].concat([rhs[i]]));
  }
  var where = [], row = 0, col, piv, rr, f, c, all0;
  for (col = 0; col < n && row < m; col++) {
    piv = row;
    while (piv < m && is0(M[piv][col])) piv++;
    if (piv === m) return null;
    rr = M[row]; M[row] = M[piv]; M[piv] = rr;
    for (i = 0; i < m; i++) {
      if (i === row || is0(M[i][col])) continue;
      f = Q.div(M[i][col], M[row][col]);
      for (c = col; c <= n; c++) M[i][c] = Q.sub(M[i][c], Q.mul(f, M[row][c]));
    }
    where[col] = row;
    row++;
  }
  if (row < n) return null;
  for (i = 0; i < m; i++) {
    all0 = true;
    for (j = 0; j < n; j++) if (!is0(M[i][j])) all0 = false;
    if (all0 && !is0(M[i][n])) return null;
  }
  var ans = [];
  for (col = 0; col < n; col++) ans.push(Q.div(M[where[col]][n], M[where[col]][col]));
  return ans;
}
function powLin(a, b, m) {
  var p = [ONE], i, base = [b, a];
  for (i = 0; i < m; i++) p = P.mul(p, base);
  return p;
}
function emptyAns(err) {
  return { error: err, plain: "", oracle: "", cases: [], classify: "", divide: "", form: "", clear: "", sub: [], coef: [], consts: {}, subVals: [], coefVals: [], remPlain: "", quotPlain: "", bPlain: "", check: { ok: false, left: "", right: "", msg: "" }, hence: false, roots: [], terms: [], varName: "x" };
}
function solve(input) {
  var v = input.varName || "x";
  var num = asPoly(input.num);
  var raw = input.factors || [];
  var focus = input.focus || "plain";
  var x0 = input.x0 == null ? Q.make(2) : asQ(input.x0);
  if (!x0) return emptyAns("Enter a rational, such as 3/2 or -1");
  if (P.deg(num) > 4) return emptyAns("degree of the numerator is at most 4");
  if (raw.length > 3) return emptyAns("at most 3 factors");
  var groups = [], gi, f, key, hit, a, b, c, m, disc, err;
  for (gi = 0; gi < raw.length; gi++) {
    f = raw[gi];
    if (!f || f.k === "none" || f.kind === "none") continue;
    var kind = f.k || f.kind;
    if (kind === "q" || kind === "quad") {
      a = asQ(f.a); b = asQ(f.b == null ? 0 : f.b); c = asQ(f.c);
      if (!a || !b || !c) return emptyAns("Enter a rational, such as 3/2 or -1");
      if (is0(a)) return emptyAns("a must not be 0");
      disc = Q.sub(Q.mul(b, b), Q.mul(Q.make(4), Q.mul(a, c)));
      if (Q.cmp(disc, Z) >= 0) return emptyAns("this factorises: enter it as two linear factors");
      groups.push({ k: "q", a: a, b: b, c: c, m: 1, poly: P.trim([c, b, a]) });
    } else {
      a = asQ(f.a); b = asQ(f.b == null ? 0 : f.b); m = Number(f.m == null ? 1 : f.m);
      if (!a || !b) return emptyAns("Enter a rational, such as 3/2 or -1");
      if (is0(a)) return emptyAns("a must not be 0");
      if (!Number.isInteger(m) || m < 1 || m > 3) return emptyAns("m is 1, 2 or 3");
      key = linKey(a, b);
      hit = null;
      for (var hj = 0; hj < groups.length; hj++) if (groups[hj].k === "l" && groups[hj].key === key) hit = groups[hj];
      if (!hit) groups.push({ k: "l", key: key, a: a, b: b, m: m, merged: false });
      else {
        hit.m += m;
        hit.merged = true;
        var primA = Q.make(BigInt(key.split(",")[0])), primB = Q.make(BigInt(key.split(",")[1]));
        var c1 = Q.div(hit.a, primA), c2 = Q.div(a, primA);
        hit.content = Q.mul(hit.content || c1, c2);
        hit.a = primA;
        hit.b = primB;
        if (hit.m > 3) return emptyAns("m is 1, 2 or 3");
      }
    }
  }
  var num2 = num, den = [ONE], fi;
  for (fi = 0; fi < groups.length; fi++) {
    var g = groups[fi];
    if (g.k === "l") {
      if (g.merged && g.content) num2 = P.scale(num2, Q.div(ONE, g.content));
      g.poly = powLin(g.a, g.b, g.m);
      g.text = tight([g.b, g.a], v);
    } else g.text = tight(g.poly, v);
    den = P.mul(den, g.poly);
  }
  den = P.trim(den);
  if (P.deg(den) > 4) return emptyAns("degree of the denominator is at most 4");
  if (P.deg(den) <= 0) {
    var scale = Q.div(ONE, P.coef(den, 0));
    var only = P.scale(num2, scale);
    var plain0 = polyPlain(only, v);
    var out0 = emptyAns("");
    out0.plain = plain0;
    out0.oracle = focus === "plain" ? plain0 : plain0;
    out0.classify = "Denominator is constant, so this is a polynomial.";
    out0.quotPlain = plain0;
    out0.remPlain = "0";
    out0.bPlain = Q.str(P.coef(only, 0));
    out0.check = checkAt(only, [ONE], [], x0, v);
    out0.num = only;
    out0.den = [ONE];
    out0.varName = v;
    return out0;
  }
  var div = P.divmod(num2, den);
  var quot = div.q, rem = div.r;
  if (P.trim(rem).length) {
    for (fi = 0; fi < groups.length; fi++) {
      g = groups[fi];
      if (g.k === "l") {
        var root = Q.div(Q.neg(g.b), g.a);
        if (is0(P.eval(rem, root))) return emptyAns("cancel (" + g.text + ") first");
      } else {
        var dv = P.divmod(rem, g.poly);
        if (dv && !dv.r.length) return emptyAns("cancel (" + g.text + ") first");
      }
    }
  }
  var improper = P.deg(num2) >= P.deg(den);
  var cases = [];
  if (improper) cases.push("improper");
  var distinct = false, repeated = false, quadratic = false;
  groups.forEach(function (g) {
    if (g.k === "q") quadratic = true;
    else if (g.m >= 2) repeated = true;
    else distinct = true;
  });
  if (distinct) cases.push("distinct");
  if (repeated) cases.push("repeated");
  if (quadratic) cases.push("quadratic");
  var names = [], cols = [], terms = [], ti;
  function nextName() { var n = "ABCDEFGH"[names.length]; names.push(n); return n; }
  for (fi = 0; fi < groups.length; fi++) {
    g = groups[fi];
    if (g.k === "l") {
      for (var k = 1; k <= g.m; k++) {
        var dp = powLin(g.a, g.b, k);
        var cof = P.divmod(den, dp).q;
        var nm = nextName();
        cols.push(cof);
        terms.push({ name: nm, quad: false, text: g.text, pow: k, cof: cof, group: fi });
      }
    } else {
      var cofq = P.divmod(den, g.poly).q;
      var nb = nextName(), nc = nextName();
      cols.push(P.mul(cofq, [Z, ONE]));
      cols.push(cofq);
      terms.push({ name: nb, quad: true, mate: nc, text: g.text, pow: 1, cof: cofq, group: fi });
    }
  }
  var degD = P.deg(den);
  var cRows = [], cRhs = [];
  for (k = 0; k < degD; k++) {
    cRows.push(cols.map(function (col) { return P.coef(col, k); }));
    cRhs.push(P.coef(rem, k));
  }
  var coefAns = names.length ? solveRect(cRows, cRhs) : [];
  var roots = [];
  groups.forEach(function (g) { if (g.k === "l") roots.push(Q.div(Q.neg(g.b), g.a)); });
  var sRows = [], sRhs = [];
  function addPt(x) {
    var row = cols.map(function (col) { return P.eval(col, x); });
    if (row.every(is0)) return;
    sRows.push(row);
    sRhs.push(P.eval(rem, x));
  }
  roots.forEach(addPt);
  [0, 1, -3, 2, 3, -4, 4, 5, -5, 6, -6, 7].forEach(function (n) {
    if (sRows.length >= names.length + 3) return;
    var x = Q.make(n);
    if (roots.some(function (r) { return eq(r, x); })) return;
    addPt(x);
  });
  var subAns = names.length ? solveRect(sRows, sRhs) : [];
  if (names.length && (!coefAns || !subAns)) return emptyAns("could not solve");
  var subVals = (subAns || []).map(Q.str);
  var coefVals = (coefAns || []).map(Q.str);
  var mismatch = subVals.join(",") !== coefVals.join(",");
  if (mismatch) return emptyAns("method mismatch");
  var vals = coefAns || [];
  var consts = {};
  names.forEach(function (nm, i) { consts[nm] = Q.str(vals[i]); });
  var pieces = polyPieces(quot, v);
  var vi = 0;
  terms.forEach(function (t) {
    if (!t.quad) {
      var val = vals[vi] || Z;
      vi++;
      t.value = val;
      if (is0(val)) return;
      var sign = val[0] < 0n ? -1 : 1;
      var numT = Q.str(sign < 0 ? Q.neg(val) : val);
      pieces.push({ sign: sign, text: fracText(numT, t.text, t.pow, v) });
    } else {
      var B = vals[vi] || Z, C = vals[vi + 1] || Z;
      vi += 2;
      t.B = B; t.C = C;
      var np = P.trim([C, B]);
      if (!np.length) return;
      var lead = np[np.length - 1];
      var sign2 = lead[0] < 0n ? -1 : 1;
      var shown = sign2 < 0 ? P.scale(np, Q.make(-1)) : np;
      pieces.push({ sign: sign2, text: fracText(tight(shown, v), t.text, 1, v) });
    }
  });
  var plain = joinPieces(pieces);
  var quotPlain = polyPlain(quot, v);
  var remPlain = polyPlain(rem, v);
  var bPlain = Q.str(P.coef(quot, 0));
  var oracle = plain;
  if (focus === "rem") oracle = "remainder " + remPlain;
  else if (focus === "c") oracle = "c = " + remPlain;
  else if (focus === "b") oracle = "b = " + bPlain;
  else if (focus === "quot") oracle = "quotient " + quotPlain + ", remainder " + remPlain;
  else if (focus === "A") oracle = "A = " + (consts.A || "0");
  else if (focus === "B") oracle = "B = " + (consts.B || "0");
  var classify = improper ? "Degree of numerator \u2265 degree of denominator, so divide first." : "Proper fraction.";
  var divide = "";
  if (improper) {
    var left = polyPlain(num2, v);
    var qShow = wrapT(quotPlain);
    var denShow = groups.map(function (g) { return "(" + g.text + ")" + (g.m > 1 ? "^" + g.m : ""); }).join("");
    if (!P.trim(rem).length) divide = left + " = " + qShow + denShow;
    else {
      var rLead = P.coef(P.trim(rem), P.deg(rem));
      if (rLead[0] < 0n) divide = left + " = " + qShow + denShow + " - " + wrapT(polyPlain(P.scale(rem, Q.make(-1)), v));
      else divide = left + " = " + qShow + denShow + " + " + wrapT(remPlain);
    }
  }
  var formBits = [];
  vi = 0;
  var namei = 0;
  groups.forEach(function (g) {
    if (g.k === "l") {
      for (k = 1; k <= g.m; k++) {
        formBits.push(names[namei] + "/" + denPart(g.text, k, v));
        namei++;
      }
    } else {
      formBits.push("(" + names[namei] + v + "+" + names[namei + 1] + ")/(" + g.text + ")");
      namei += 2;
    }
  });
  var denProd = groups.map(function (g) { return g.m > 1 ? "(" + g.text + ")^" + g.m : "(" + g.text + ")"; }).join("");
  var unk = formBits.join(" + ");
  var form = "";
  if (unk && (P.trim(rem).length || !improper)) {
    var lhsNum = improper ? num2 : (P.trim(rem).length ? rem : num2);
    var rhs = unk;
    if (improper && P.trim(quot).length) rhs = polyPlain(quot, v) + " + " + unk;
    form = "(" + tight(lhsNum, v) + ")/(" + denProd + ") = " + rhs;
  }
  var clearR = [];
  namei = 0;
  terms.forEach(function (t) {
    if (!t.quad) {
      clearR.push(coefName(ONE, t.name) === t.name ? t.name + wrapT(tight(t.cof, v)) : t.name + wrapT(tight(t.cof, v)));
      if (tight(t.cof, v) === "1") clearR[clearR.length - 1] = t.name;
      else clearR[clearR.length - 1] = t.name + "(" + tight(t.cof, v) + ")";
    } else {
      clearR.push("(" + t.name + v + "+" + t.mate + ")(" + tight(t.cof, v) + ")");
    }
  });
  var clear = form ? polyPlain(rem, v) + " = " + clearR.join(" + ") : "";
  var sub = [];
  if (form) {
    roots.forEach(function (rt) {
      var val = P.eval(rem, rt);
      var row = cols.map(function (col) { return P.eval(col, rt); });
      var nz = [];
      row.forEach(function (cc, i) { if (!is0(cc)) nz.push(i); });
      if (nz.length === 1) {
        var i = nz[0];
        sub.push("Let " + v + " = " + Q.str(rt) + ": " + Q.str(val) + " = " + coefName(row[i], names[i]) + ", so " + names[i] + " = " + Q.str(Q.div(val, row[i])));
      }
    });
    if (sub.length < names.length) {
      sub.push("equate coefficients of " + v);
      coefLines(cRows, cRhs, names, v).forEach(function (ln) { sub.push(ln); });
      names.forEach(function (nm) { sub.push(nm + " = " + consts[nm]); });
    }
  }
  var coef = [];
  if (form) {
    coef = coefLines(cRows, cRhs, names, v);
    names.forEach(function (nm) { coef.push(nm + " = " + consts[nm]); });
  }
  var numRoots = [];
  groups.forEach(function (g) {
    if (g.k === "l") numRoots.push(Number(Q.div(Q.neg(g.b), g.a)[0]) / Number(Q.div(Q.neg(g.b), g.a)[1]));
  });
  var check = checkAt(num2, den, termFns(terms, vals, v), x0, v);
  var hence = !improper && !is0(P.coef(den, 0)) && !err;
  var out = emptyAns("");
  out.plain = plain;
  out.oracle = oracle;
  out.cases = cases;
  out.classify = classify;
  out.divide = divide;
  out.form = form;
  out.clear = clear;
  out.sub = sub;
  out.coef = coef;
  out.consts = consts;
  out.subVals = subVals;
  out.coefVals = coefVals;
  out.remPlain = remPlain;
  out.quotPlain = quotPlain;
  out.bPlain = bPlain;
  out.check = check;
  out.hence = hence;
  out.roots = numRoots;
  out.terms = terms;
  out.vals = vals;
  out.num = num2;
  out.den = den;
  out.quot = quot;
  out.rem = rem;
  out.varName = v;
  out.improper = improper;
  return out;
}
function coefLines(rows, rhs, names, v) {
  var lines = [], k, i, bits, left, pow;
  for (k = rows.length - 1; k >= 0; k--) {
    bits = [];
    for (i = 0; i < names.length; i++) if (!is0(rows[k][i])) bits.push({ sign: rows[k][i][0] < 0n ? -1 : 1, text: coefName(rows[k][i][0] < 0n ? Q.neg(rows[k][i]) : rows[k][i], names[i]).replace(/^-/, "") });
    if (!bits.length && is0(rhs[k])) continue;
    left = Q.str(rhs[k]);
    pow = k === 0 ? "the constant term" : k === 1 ? v : v + "^" + k;
    lines.push("Equate coefficients of " + pow + ": " + left + " = " + (joinPieces(bits) || "0"));
  }
  return lines;
}
function termFns(terms, vals, v) {
  var fns = [], vi = 0;
  terms.forEach(function (t) {
    if (!t.quad) {
      var c = vals[vi++] || Z;
      fns.push(function (x) {
        var d = P.eval(powLin(asQFromText(t), x), x);
        return Q.div(c, d);
      });
      t.eval = (function (c0, poly) {
        return function (x) { var d = P.eval(poly, x); return is0(d) ? null : Q.div(c0, d); };
      })(c, powLinFromTerm(t));
    } else {
      var B = vals[vi++] || Z, C = vals[vi++] || Z;
      t.eval = (function (B0, C0, poly) {
        return function (x) {
          var d = P.eval(poly, x);
          return is0(d) ? null : Q.div(Q.add(Q.mul(B0, x), C0), d);
        };
      })(B, C, t.cof && t.quad ? quadPoly(t) : [ONE]);
    }
  });
  return fns;
}
function powLinFromTerm(t) {
  var bits = t.text.split("x");
  return powLin(Q.make(1), Q.make(0), t.pow);
}
function asQFromText() { return Q.make(0); }
function quadPoly(t) { return [ONE]; }
function checkAt(num, den, fns, x0, v) {
  var d = P.eval(den, x0);
  if (is0(d)) return { ok: false, left: "", right: "", msg: "undefined at x = x\u2080" };
  var left = Q.div(P.eval(num, x0), d);
  var right = Z;
  var i;
  for (i = 0; i < (fns || []).length; i++) {
    var part = fns[i](x0);
    if (!part) return { ok: false, left: Q.str(left), right: "", msg: "undefined at x = x\u2080" };
    right = Q.add(right, part);
  }
  return { ok: eq(left, right), left: Q.str(left), right: Q.str(right), msg: eq(left, right) ? "\u2713" : "not equal" };
}
function fixTerms(res) {
  var vi = 0, vals = res.vals || [];
  (res.terms || []).forEach(function (t) {
    if (!t.quad) {
      var c = vals[vi++] || Z;
      var poly = powLin(groupA(res, t), groupB(res, t), t.pow);
      t.eval = function (x) { var d = P.eval(poly, x); return is0(d) ? null : Q.div(c, d); };
      t.poly = poly;
    } else {
      var B = vals[vi++] || Z, C = vals[vi++] || Z;
      var qp = t.quadPoly;
      t.eval = function (x) { var d = P.eval(qp, x); return is0(d) ? null : Q.div(Q.add(Q.mul(B, x), C), d); };
      t.poly = qp;
    }
  });
  var fns = (res.terms || []).map(function (t) { return t.eval; });
  var quot = res.quot || [];
  res.check = (function () {
    var x0 = res._x0 || Q.make(2);
    var d = P.eval(res.den, x0);
    if (is0(d)) return { ok: false, left: "", right: "", msg: "undefined at x = x\u2080" };
    var left = Q.div(P.eval(res.num, x0), d);
    var right = P.eval(quot, x0);
    for (var i = 0; i < fns.length; i++) {
      var part = fns[i](x0);
      if (!part) return { ok: false, left: Q.str(left), right: "", msg: "undefined at x = x\u2080" };
      right = Q.add(right, part);
    }
    return { ok: eq(left, right), left: Q.str(left), right: Q.str(right), msg: eq(left, right) ? "\u2713" : "not equal" };
  })();
  return res;
}
function groupA(res, t) { return t._a || ONE; }
function groupB(res, t) { return t._b || Z; }
function solve2(input) {
  var res = solve(input);
  if (res.error) return res;
  res._x0 = input.x0 == null ? Q.make(2) : asQ(input.x0);
  var gi = 0, namei = 0, groups = rebuildGroups(input, res.varName);
  if (!groups) return res;
  (res.terms || []).forEach(function (t) {
    var g = groups[t.group];
    if (!t.quad && g) { t._a = g.a; t._b = g.b; t.poly = powLin(g.a, g.b, t.pow); }
    if (t.quad && g) t.quadPoly = g.poly;
  });
  return fixTerms(res);
}
function rebuildGroups(input, v) {
  var raw = input.factors || [], groups = [], fi, f, a, b, c, m, key, hit;
  for (fi = 0; fi < raw.length; fi++) {
    f = raw[fi];
    if (!f || (f.k || f.kind) === "none") continue;
    if ((f.k || f.kind) === "q" || (f.k || f.kind) === "quad") {
      a = asQ(f.a); b = asQ(f.b == null ? 0 : f.b); c = asQ(f.c);
      groups.push({ k: "q", a: a, b: b, c: c, poly: P.trim([c, b, a]) });
    } else {
      a = asQ(f.a); b = asQ(f.b == null ? 0 : f.b); m = Number(f.m == null ? 1 : f.m);
      key = linKey(a, b);
      hit = null;
      for (var hj = 0; hj < groups.length; hj++) if (groups[hj].k === "l" && groups[hj].key === key) hit = groups[hj];
      if (!hit) groups.push({ k: "l", key: key, a: a, b: b, m: m });
      else {
        var primA = Q.make(BigInt(key.split(",")[0])), primB = Q.make(BigInt(key.split(",")[1]));
        hit.m += m; hit.a = primA; hit.b = primB; hit.key = key;
      }
    }
  }
  return groups;
}
function linShift(b, a) { return Q.div(b, a); }
function termDen(K, s) {
  var a = K[0] < 0n ? -K[0] : K[0], b = K[1];
  var den;
  if (s === 0) den = b === 1n ? "n" : b.toString() + "n";
  else if (b === 1n) den = "(n+" + s + ")";
  else den = "(" + b.toString() + "(n+" + s + "))";
  return (a === 1n ? "1/" : a.toString() + "/") + den;
}
function telescope(spec) {
  var A = typeof spec.A === "string" || typeof spec.A === "number" ? Q.parse(String(spec.A)) : asQ(spec.A);
  var p = Number(spec.p), q = Number(spec.q), n = Number(spec.n == null ? 5 : spec.n);
  if (!A) return { error: "Enter a rational, such as 3/2 or -1" };
  if (is0(A)) return { error: "A = 0" };
  if (!Number.isInteger(p) || !Number.isInteger(q) || p < -6 || p > 6 || q < -6 || q > 6) return { error: "p and q are integers from -6 to 6" };
  if (p === q) return { error: "factors must be distinct, otherwise the term is a repeated factor, not a telescoping difference" };
  if (!Number.isInteger(n) || n < 1 || n > 40) return { error: "n is from 1 to 40" };
  var res = solve2({ num: [A], factors: [{ k: "l", a: 1, b: p, m: 1 }, { k: "l", a: 1, b: q, m: 1 }], varName: "r", x0: Q.make(2), focus: "plain" });
  if (res.error) return { error: res.error };
  var C = res.vals[0], D = res.vals[1];
  var pf = telPf(C, p, q);
  var closed = telClosed(C, p, q);
  var val = closed.value(n);
  var direct = Q.make(0), r;
  for (r = 1; r <= n; r++) direct = Q.add(direct, Q.div(A, Q.mul(Q.make(r + p), Q.make(r + q))));
  return { error: "", pf: pf, sum: closed.text, single: closed.single, limit: Q.str(closed.limit), limitQ: closed.limit, value: closed.value, at: val, direct: direct, ok: eq(val, direct), n: n, A: A, p: p, q: q, plain: res.plain, C: C, D: D };
}
function telPf(C, p, q) {
  function one(shift) {
    if (shift === 0) return "1/r";
    if (shift > 0) return "1/(r+" + shift + ")";
    return "1/(r-" + (-shift) + ")";
  }
  if (eq(C, ONE)) return one(p) + " - " + one(q);
  if (eq(C, Q.make(-1))) return one(q) + " - " + one(p);
  var sign = C[0] < 0n ? -1 : 1;
  var mag = Q.str(sign < 0 ? Q.neg(C) : C);
  var a = sign < 0 ? q : p, b = sign < 0 ? p : q;
  return "(" + mag + ")(" + one(a) + " - " + one(b) + ")";
}
function telClosed(C, p, q) {
  var lo = p, hi = q, K = C;
  if (q < p) { lo = q; hi = p; K = Q.neg(C); }
  var g = hi - lo, j, c0 = Z, negs = [];
  for (j = 1; j <= g; j++) {
    c0 = Q.add(c0, Q.div(K, Q.make(lo + j)));
    negs.push(termDen(K, lo + j));
  }
  var expr = Q.str(c0) + " - " + negs.join(" - ");
  var den = [ONE], shifts = [];
  for (j = 1; j <= g; j++) shifts.push(lo + j);
  shifts.forEach(function (s) { den = P.mul(den, [Q.make(s), ONE]); });
  var num = P.scale(den, c0);
  shifts.forEach(function (s) {
    var cof = P.divmod(den, [Q.make(s), ONE]).q;
    num = P.sub(num, P.scale(cof, K));
  });
  var gd = pgcd(num, den);
  if (P.deg(gd) >= 0 && !(P.deg(gd) === 0 && eq(P.coef(gd, 0), ONE))) {
    num = P.divmod(num, gd).q;
    den = P.divmod(den, gd).q;
  }
  var Ni = intPoly(num), Di = intPoly(den);
  var numC = Ni.p.map(function (c) { return c * Di.l; });
  var denC = Di.p.map(function (c) { return c * Ni.l; });
  var gAll = 0n;
  numC.concat(denC).forEach(function (c) { var a = c < 0n ? -c : c; gAll = gAll ? gcdBig(gAll, a) : a; });
  if (!gAll) gAll = 1n;
  num = numC.map(function (c) { return Q.make(c / gAll); });
  den = denC.map(function (c) { return Q.make(c / gAll); });
  num = P.trim(num);
  den = P.trim(den);
  var single = P.deg(den) <= 0 ? Q.str(Q.div(P.coef(num, 0), P.coef(den, 0) || ONE)) : fracText(tight(num, "n"), tight(den, "n"), 1, "n");
  return {
    text: expr + " = " + single,
    expr: expr,
    single: single,
    limit: c0,
    value: function (n) {
      var s = c0, t;
      for (t = 1; t <= g; t++) s = Q.sub(s, Q.div(K, Q.make(n + lo + t)));
      return s;
    }
  };
}
function gcdBig(a, b) {
  a = a < 0n ? -a : a;
  b = b < 0n ? -b : b;
  while (b) { var t = a % b; a = b; b = t; }
  return a || 1n;
}
function intPoly(poly) {
  var l = 1n, i, c;
  for (i = 0; i < poly.length; i++) {
    c = P.coef(poly, i)[1];
    l = l / gcdBig(l, c) * c;
  }
  return { p: poly.map(function (c) { return c[0] * (l / c[1]); }), l: l };
}
function pgcd(a, b) {
  a = P.trim(a); b = P.trim(b);
  var guard = 0;
  while (b.length && guard < 12) {
    var r = P.divmod(a, b);
    a = b;
    b = r ? r.r : [];
    guard++;
  }
  if (!a.length) return [ONE];
  var lead = a[a.length - 1];
  return P.scale(a, Q.div(ONE, lead));
}
function decompose(num, factors) {
  return solve2({ num: num, factors: factors, x0: Q.make(2), focus: "plain" });
}
function fac(k, a, b, c, m) {
  return k === "q" ? { k: "q", a: a, b: b, c: c } : { k: "l", a: a, b: b, m: m || 1 };
}
var PRESETS = {
  "P23-7.1": [
    { label: "Worked example 1", src: "Worked example 1", num: [1, 3, 1], factors: [fac("l", 1, 1, 0, 1)], focus: "plain", expect: "x + 2 - 1/(x+1)", tab: "improper" },
    { label: "Worked example 2", src: "Worked example 2", num: [3, 5, 1], factors: [fac("l", 1, 1, 0, 1)], focus: "rem", expect: "remainder -1", tab: "improper" },
    { label: "Quick check 1", src: "P23-7.1-QC1-gen", num: [2, 5, 1], factors: [fac("l", 1, 2, 0, 1)], focus: "c", expect: "c = -4", tab: "improper" },
    { label: "Quick check 2", src: "P23-7.1-QC2-gen", num: [5, 7, 1], factors: [fac("l", 1, 2, 0, 1)], focus: "rem", expect: "remainder -5", tab: "improper" },
    { label: "Quick check 3", src: "P23-7.1-QC3-gen", num: [2, 5, 1], factors: [fac("l", 1, 2, 0, 1)], focus: "b", expect: "b = 3", tab: "improper" },
    { label: "Divide x^3+1 by x+1", src: "divide x^3+1 by x+1", num: [1, 0, 0, 1], factors: [fac("l", 1, 1, 0, 1)], focus: "quot", expect: "quotient x^2 - x + 1, remainder 0", tab: "improper" }
  ],
  "P23-7.2": [
    { label: "Worked example 1", src: "Worked example 1", num: [5, 1], factors: [fac("l", 1, 1, 0, 1), fac("l", 1, 2, 0, 1)], focus: "plain", expect: "4/(x+1) - 3/(x+2)", tab: "linear" },
    { label: "Worked example 2", src: "Worked example 2", num: [1, 3], factors: [fac("l", 1, 1, 0, 2)], focus: "plain", expect: "3/(x+1) - 2/(x+1)^2", tab: "linear" },
    { label: "Quick check 1", src: "P23-7.2-QC1-gen", num: [7, 1], factors: [fac("l", 1, 1, 0, 1), fac("l", 1, 3, 0, 1)], focus: "A", expect: "A = 3", tab: "linear" },
    { label: "Quick check 2", src: "P23-7.2-QC2-gen", num: [7, 1], factors: [fac("l", 1, 1, 0, 1), fac("l", 1, 3, 0, 1)], focus: "B", expect: "B = -2", tab: "linear" },
    { label: "Quick check 3", src: "P23-7.2-QC3-gen", num: [3, 2], factors: [fac("l", 1, 1, 0, 2)], focus: "B", expect: "B = 1", tab: "linear" },
    { label: "Exit ticket", src: "Worked example 7.4", num: [8, 2, -1], factors: [fac("l", 1, -1, 0, 1), fac("q", 1, 0, 2)], focus: "plain", expect: "3/(x-1) - (4x+2)/(x^2+2)", tab: "quad" },
    { label: "Improper, then fractions", src: "Own example", num: [1, 0, 2, 1], factors: [fac("l", 1, 1, 0, 1), fac("l", 1, 2, 0, 1)], focus: "plain", expect: "x - 1 + 2/(x+1) - 1/(x+2)", tab: "improper" },
    { label: "Irreducible quadratic", src: "Own example", num: [1, 1], factors: [fac("l", 1, -1, 0, 1), fac("q", 1, 0, 1)], focus: "plain", expect: "1/(x-1) - x/(x^2+1)", tab: "quad" }
  ]
};
var TEL = [
  { label: "Sum 1/(r(r+1))", src: "Own example", A: "1", p: "0", q: "1", pf: "1/r - 1/(r+1)", sum: "1 - 1/(n+1) = n/(n+1)", limit: "1" },
  { label: "Sum 2/((r+1)(r+3))", src: "Own example", A: "2", p: "1", q: "3", pf: "1/(r+1) - 1/(r+3)", sum: "5/6 - 1/(n+2) - 1/(n+3)", limit: "5/6" },
  { label: "Sum 1/(r(r+2))", src: "Own example", A: "1", p: "0", q: "2", pf: "(1/2)(1/r - 1/(r+2))", sum: "3/4 - 1/(2(n+1)) - 1/(2(n+2))", limit: "3/4" }
];
var SHOW = {
  "P23-7.1-QC1-gen": PRESETS["P23-7.1"][2],
  "P23-7.1-QC2-gen": PRESETS["P23-7.1"][3],
  "P23-7.1-QC3-gen": PRESETS["P23-7.1"][4],
  "P23-7.2-QC1-gen": PRESETS["P23-7.2"][2],
  "P23-7.2-QC2-gen": PRESETS["P23-7.2"][3],
  "P23-7.2-QC3-gen": PRESETS["P23-7.2"][4]
};
var QUESTIONS = {
  "P23-7.1": ["P23-7.1-QC1-gen", "P23-7.1-QC2-gen", "P23-7.1-QC3-gen"],
  "P23-7.2": ["P23-7.2-QC1-gen", "P23-7.2-QC2-gen", "P23-7.2-QC3-gen"]
};
var api = { solve: solve2, decompose: decompose, telescope: telescope, presets: PRESETS, tel: TEL, show: SHOW, questions: QUESTIONS, Q: Q, plainToTex: plainToTex };
root.msPF = { decompose: decompose, solve: solve2, telescope: telescope };
if (!root.document) {
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  return;
}
var COLS = ["#dc2626", "#059669", "#d97706", "#7c3aed", "#0891b2"];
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
function jax(node) {
  var p = root.msTypeset ? root.msTypeset([node]) : (root.MathJax && root.MathJax.typesetPromise ? root.MathJax.typesetPromise([node]) : null);
  if (p && p.catch) p.catch(function () {});
}
function sectionId(node) {
  var n = node.closest("[data-section]") || node.closest("[data-sec]");
  return n ? (n.getAttribute("data-section") || n.getAttribute("data-sec") || "") : "";
}
function mount(host) {
  var sec = sectionId(host) || "P23-7.1";
  var state = { tab: sec === "P23-7.2" ? "linear" : "improper", coeffs: ["0", "0", "0", "0", "0"], factors: [], x0: "2", method: "sub", edited: false, src: "", focus: "plain", A: "1", p: "0", q: "1", n: 5, custom: false, example: null };
  host.classList.add("ms-ch6");
  var head = el("div", "ms-ch6-h");
  head.appendChild(el("span", "ms-pf-title", "Partial fractions"));
  var tabs = el("div", "ms-pf-tabs");
  tabs.setAttribute("role", "group");
  tabs.setAttribute("aria-label", "Case");
  var tabBtns = {};
  [["improper", "Improper: divide first"], ["linear", "Distinct / repeated linear"], ["quad", "Irreducible quadratic"], ["tel", "Telescoping sum"]].forEach(function (row) {
    var b = btn(row[1], function () { setTab(row[0]); }, row[1]);
    tabs.appendChild(b);
    tabBtns[row[0]] = b;
  });
  head.appendChild(tabs);
  var pres = el("div", "ms-pf-pres");
  pres.setAttribute("role", "group");
  pres.setAttribute("aria-label", "Examples");
  var reset = btn("Reset to example", function () { if (state.example) apply(state.example, true); }, "Reset to example");
  reset.className = "ms-pf-reset";
  var chips = el("div", "ms-pf-chips");
  var err = el("p", "ms-pf-err", "");
  var editor = el("div", "ms-pf-edit");
  var numRow = el("div", "ms-pf-num");
  numRow.appendChild(el("span", "ms-pf-k", "Numerator"));
  var powers = [["x\u2074", "x^4"], ["x\u00b3", "x^3"], ["x\u00b2", "x^2"], ["x", "x"], ["1", "x^0"]];
  var numInputs = powers.map(function (pair, i) {
    var lab = el("label", "ms-pf-field");
    lab.appendChild(el("span", "", pair[0]));
    var inp = root.document.createElement("input");
    inp.type = "text";
    inp.setAttribute("aria-label", "Coefficient of " + pair[1]);
    inp.autocomplete = "off";
    inp.addEventListener("input", function () { state.coeffs[i] = inp.value; state.edited = true; state.focus = "plain"; render(); });
    lab.appendChild(inp);
    numRow.appendChild(lab);
    return inp;
  });
  editor.appendChild(numRow);
  var facBox = el("div", "ms-pf-facs");
  editor.appendChild(facBox);
  editor.appendChild(btn("Add factor", function () {
    if (state.factors.length >= 3) return;
    state.factors.push({ kind: "lin", a: "1", b: "0", c: "1", m: "1" });
    state.edited = true;
    paintFactors();
    render();
  }, "Add factor"));
  var xRow = el("div", "ms-pf-x");
  var xLab = el("label", "ms-pf-field");
  xLab.appendChild(el("span", "", "x\u2080"));
  var xInp = root.document.createElement("input");
  xInp.type = "text";
  xInp.setAttribute("aria-label", "Evaluation point");
  xInp.addEventListener("input", function () { state.x0 = xInp.value; state.edited = true; state.focus = "plain"; render(); });
  xLab.appendChild(xInp);
  var xRange = root.document.createElement("input");
  xRange.type = "range";
  xRange.min = "-8";
  xRange.max = "8";
  xRange.step = "0.5";
  xRange.setAttribute("aria-label", "Evaluation slider");
  xRange.addEventListener("input", function () { state.x0 = xRange.value; state.edited = true; kickSlide(); });
  xRow.appendChild(xLab);
  xRow.appendChild(xRange);
  editor.appendChild(xRow);
  var telBox = el("div", "ms-pf-tel");
  function field(name, aria, fn) {
    var lab = el("label", "ms-pf-field");
    lab.appendChild(el("span", "", name));
    var inp = root.document.createElement("input");
    inp.type = "text";
    inp.setAttribute("aria-label", aria);
    inp.addEventListener("input", function () { fn(inp.value); state.edited = true; render(); });
    lab.appendChild(inp);
    return { lab: lab, inp: inp };
  }
  var fA = field("A", "A", function (v) { state.A = v; });
  var fP = field("p", "p", function (v) { state.p = v; });
  var fQ = field("q", "q", function (v) { state.q = v; });
  var apq = el("div", "ms-pf-apq");
  apq.appendChild(fA.lab);
  apq.appendChild(fP.lab);
  apq.appendChild(fQ.lab);
  telBox.appendChild(apq);
  var customBtn = btn("Custom factors", function () { state.custom = !state.custom; state.edited = true; render(); }, "Custom factors");
  telBox.appendChild(customBtn);
  var nRow = el("div", "ms-pf-n");
  var nLab = el("label", "ms-pf-field");
  nLab.appendChild(el("span", "", "n"));
  var nInp = root.document.createElement("input");
  nInp.type = "number";
  nInp.min = "1";
  nInp.max = "40";
  nInp.step = "1";
  nInp.setAttribute("aria-label", "n");
  nInp.addEventListener("input", function () { state.n = Number(nInp.value); state.edited = true; render(); });
  nLab.appendChild(nInp);
  nRow.appendChild(btn("\u2212", function () { state.n = Math.max(1, Number(state.n) - 1); state.edited = true; render(); }, "Decrease n"));
  nRow.appendChild(nLab);
  nRow.appendChild(btn("+", function () { state.n = Math.min(40, Number(state.n) + 1); state.edited = true; render(); }, "Increase n"));
  telBox.appendChild(nRow);
  var steps = el("div", "ms-pf-steps");
  var plotCard = el("div", "ms-ch6-plotcard");
  var cv = el("div", "ms-ch6-cv");
  var canvas = root.document.createElement("canvas");
  cv.appendChild(canvas);
  plotCard.appendChild(cv);
  var hence = el("p", "ms-pf-hence");
  var link = root.document.createElement("a");
  link.href = "#P23-7.3-learn";
  link.textContent = "Expand in 7.3-7.5";
  hence.appendChild(link);
  var qs = el("details", "ms-pf-qs");
  var side = el("div", "ms-pf-side");
  var body = el("div", "ms-pf-body");
  side.appendChild(pres);
  side.appendChild(reset);
  side.appendChild(chips);
  side.appendChild(err);
  side.appendChild(editor);
  side.appendChild(telBox);
  body.appendChild(side);
  body.appendChild(steps);
  host.appendChild(head);
  host.appendChild(body);
  host.appendChild(plotCard);
  chips.appendChild(hence);
  host.appendChild(qs);
  var plot = new root.msGraph.Plot(canvas, draw, {});
  var view = null;
  var sig = "";
  var slideGen = 0, slideDrawn = 0, slideRaf = 0;
  function kickSlide() {
    if (root.msTypeset) root.msTypeset([]);
    slideGen += 1;
    if (!slideRaf) {
      render();
      slideDrawn = slideGen;
      slideRaf = requestAnimationFrame(function () {
        slideRaf = 0;
        if (slideDrawn !== slideGen) render();
      });
    }
  }
  function paintFactors() {
    facBox.textContent = "";
    state.factors.forEach(function (f, idx) {
      var card = el("div", "ms-pf-card");
      var kind = root.document.createElement("select");
      kind.setAttribute("aria-label", "Factor " + (idx + 1) + " kind");
      [["lin", "linear"], ["quad", "quadratic"]].forEach(function (opt) {
        var o = root.document.createElement("option");
        o.value = opt[0];
        o.textContent = opt[1];
        kind.appendChild(o);
      });
      kind.className = "ms-pf-kind";
      kind.value = f.kind;
      kind.addEventListener("change", function () { f.kind = kind.value; state.edited = true; paintFactors(); render(); });
      card.appendChild(kind);
      function mini(aria, val, set) {
        var lab = el("label", "ms-pf-field");
        lab.appendChild(el("span", "", aria));
        var inp = root.document.createElement("input");
        inp.type = "text";
        inp.value = val;
        inp.setAttribute("aria-label", "Factor " + (idx + 1) + " " + aria);
        inp.placeholder = aria;
        inp.addEventListener("input", function () { set(inp.value); state.edited = true; render(); });
        lab.appendChild(inp);
        card.appendChild(lab);
      }
      mini("a", f.a, function (v) { f.a = v; });
      mini("b", f.b, function (v) { f.b = v; });
      if (f.kind === "quad") mini("c", f.c, function (v) { f.c = v; });
      else {
        var m = root.document.createElement("select");
        m.setAttribute("aria-label", "Factor " + (idx + 1) + " m");
        ["1", "2", "3"].forEach(function (k) {
          var o = root.document.createElement("option");
          o.value = k;
          o.textContent = "m=" + k;
          m.appendChild(o);
        });
        m.className = "ms-pf-m";
        m.value = f.m;
        m.addEventListener("change", function () { f.m = m.value; state.edited = true; render(); });
        card.appendChild(m);
      }
      card.appendChild(btn("\u00d7", function () { state.factors.splice(idx, 1); state.edited = true; paintFactors(); render(); }, "Remove factor " + (idx + 1)));
      facBox.appendChild(card);
    });
  }
  function readNum() {
    var poly = [], bad = "";
    for (var i = 4; i >= 0; i--) {
      var t = String(state.coeffs[4 - i] || "").trim();
      if (!t) t = "0";
      var q = Q.parse(t);
      if (!q) bad = "Enter a rational, such as 3/2 or -1";
      poly[i] = q || Z;
    }
    return { poly: poly, bad: bad };
  }
  function readFactors() {
    var list = [], bad = "";
    state.factors.forEach(function (f) {
      var a = Q.parse(String(f.a).trim() || "0");
      var b = Q.parse(String(f.b).trim() || "0");
      var c = Q.parse(String(f.c).trim() || "0");
      if (!a || !b || !c) bad = "Enter a rational, such as 3/2 or -1";
      if (f.kind === "quad") list.push({ k: "q", a: a || Z, b: b || Z, c: c || Z });
      else list.push({ k: "l", a: a || Z, b: b || Z, m: Number(f.m) });
    });
    return { list: list, bad: bad };
  }
  function apply(pre, keep) {
    if (pre.A != null) {
      state.tab = "tel";
      state.A = pre.A;
      state.p = pre.p;
      state.q = pre.q;
      state.custom = false;
      state.n = 5;
    } else {
      state.tab = pre.tab || state.tab;
      var coeffs = ["0", "0", "0", "0", "0"];
      (pre.num || []).forEach(function (c, i) { coeffs[4 - i] = String(c); });
      state.coeffs = coeffs;
      state.factors = (pre.factors || []).map(function (f) {
        return { kind: f.k === "q" ? "quad" : "lin", a: String(f.a), b: String(f.b == null ? 0 : f.b), c: String(f.c == null ? 0 : f.c), m: String(f.m || 1) };
      });
      state.x0 = "2";
      paintFactors();
    }
    state.src = pre.src || "";
    state.focus = pre.focus || "plain";
    state.edited = false;
    if (!keep) state.example = pre;
    else state.example = pre;
    render();
  }
  function setTab(id) {
    state.tab = id;
    var list = id === "tel" ? TEL : (PRESETS[sec] || []).filter(function (p) { return p.tab === id; });
    if (list[0]) apply(list[0]);
    else render();
  }
  function paintRich(node, text) {
    String(text).split(/(\^\d+)/).forEach(function (part) {
      var m = part.match(/^\^(\d+)$/);
      if (m) node.appendChild(el("sup", "", m[1]));
      else if (part) node.appendChild(root.document.createTextNode(part));
    });
  }
  function paintPresets() {
    pres.textContent = "";
    var list = state.tab === "tel" ? TEL : (PRESETS[sec] || []);
    list.forEach(function (p) {
      var b = el("button", "ms-pf-pre");
      b.type = "button";
      b.setAttribute("aria-label", p.label);
      var name = el("span", "ms-pf-pname");
      paintRich(name, p.label);
      var src = el("span", "ms-pf-src");
      paintRich(src, "Source: " + p.src);
      b.appendChild(name);
      b.appendChild(src);
      b.addEventListener("click", function () { apply(p); });
      pres.appendChild(b);
    });
  }
  function T(s) { return { k: "t", s: s }; }
  function M(s) { return { k: "m", s: s }; }
  function renderParts(parts) {
    var line = el("div", "ms-pf-line");
    parts.forEach(function (p) {
      if (p.k === "m") {
        var s = el("span", "ms-pf-math");
        s.setAttribute("data-tex", p.s);
        s.textContent = "\\(" + p.s + "\\)";
        line.appendChild(s);
      } else line.appendChild(root.document.createTextNode(p.s));
    });
    return line;
  }
  function letParts(s) {
    var m = String(s).match(/^Let (.+): (.+), so (.+)$/);
    if (!m) return null;
    return [T("Let "), M(plainToTex(m[1])), T(": "), M(plainToTex(m[2])), T(", so "), M(plainToTex(m[3]))];
  }
  function eqParts(s) {
    var m = String(s).match(/^[Ee]quate coefficients of ([^:]+): (.+)$/);
    if (m) {
      var of = m[1].trim();
      if (of === "the constant term") return [T("Equate coefficients of the constant term: "), M(plainToTex(m[2]))];
      return [T("Equate coefficients of "), M(plainToTex(of)), T(": "), M(plainToTex(m[2]))];
    }
    var bare = String(s).match(/^[Ee]quate coefficients of (.+)$/);
    if (bare) return [T("Equate coefficients of "), M(plainToTex(bare[1].trim())), T(".")];
    return [M(plainToTex(s))];
  }
  function focusParts(res) {
    if (!res.oracle || res.oracle === res.plain) return null;
    if (res.oracle.indexOf("remainder ") === 0 && res.oracle.indexOf("quotient ") !== 0) return [T("remainder "), M(plainToTex(res.remPlain))];
    if (res.oracle.indexOf("c = ") === 0) return [T("c = "), M(plainToTex(res.remPlain))];
    if (res.oracle.indexOf("b = ") === 0) return [T("b = "), M(plainToTex(res.bPlain))];
    if (res.oracle.indexOf("quotient ") === 0) return [T("quotient "), M(plainToTex(res.quotPlain)), T(", remainder "), M(plainToTex(res.remPlain))];
    if (res.oracle.indexOf("A = ") === 0 || res.oracle.indexOf("B = ") === 0) return [T(res.oracle.slice(0, 4)), M(plainToTex(res.oracle.slice(4)))];
    return [M(plainToTex(res.oracle))];
  }
  function block(title, lines) {
    var box = el("section", "ms-pf-step");
    box.appendChild(el("h3", "ms-pf-ht", title));
    lines.forEach(function (ln) {
      if (ln && ln.node) box.appendChild(ln.node);
      else if (Array.isArray(ln)) box.appendChild(renderParts(ln));
      else if (ln) box.appendChild(renderParts([T(String(ln))]));
    });
    return box;
  }
  function draw(ctx, plot) {
    if (!view) return;
    if (view.tel) {
      plot.curve(function () { return view.limit; }, "#64748b", 1.5, [6, 4]);
      var c = ctx;
      c.save();
      c.strokeStyle = "#1d4ed8";
      c.lineWidth = 2.4;
      c.beginPath();
      view.ys.forEach(function (y, i) {
        var X = plot.X(i + 1), Y = plot.Y(y);
        if (!i) c.moveTo(X, Y);
        else c.lineTo(X, Y);
      });
      c.stroke();
      c.restore();
      return;
    }
    view.roots.forEach(function (x) { plot.vline(x, -40, 40, "#94a3b8", [4, 3], 1.2); });
    plot.curve(view.y, "#1d4ed8", 2.6, []);
    view.parts.forEach(function (fn, i) { plot.curve(fn, COLS[i % COLS.length], 1.3, []); });
    if (view.sum) plot.curve(view.sum, "#111827", 1.6, [7, 4]);
    if (isFinite(view.x0) && isFinite(view.y0)) plot.dot(view.x0, view.y0, 5, "#b45309");
  }
  function numEval(poly, x) {
    var r = 0, i;
    for (i = poly.length - 1; i >= 0; i--) r = r * x + (poly[i] ? Number(poly[i][0]) / Number(poly[i][1]) : 0);
    return r;
  }
  function render() {
    var tel = state.tab === "tel";
    editor.hidden = tel && !state.custom;
    telBox.hidden = !tel;
    apq.hidden = state.custom;
    customBtn.setAttribute("aria-pressed", state.custom ? "true" : "false");
    Object.keys(tabBtns).forEach(function (k) { tabBtns[k].setAttribute("aria-pressed", state.tab === k ? "true" : "false"); });
    numInputs.forEach(function (inp, i) { if (root.document.activeElement !== inp) inp.value = state.coeffs[i]; });
    if (root.document.activeElement !== xInp) xInp.value = state.x0;
    if (root.document.activeElement !== xRange) xRange.value = String(Number(state.x0));
    if (root.document.activeElement !== fA.inp) fA.inp.value = state.A;
    if (root.document.activeElement !== fP.inp) fP.inp.value = state.p;
    if (root.document.activeElement !== fQ.inp) fQ.inp.value = state.q;
    if (root.document.activeElement !== nInp) nInp.value = String(state.n);
    reset.hidden = !state.edited;
    paintPresets();
    pres.querySelectorAll("button").forEach(function (b) {
      b.setAttribute("aria-pressed", !state.edited && b.getAttribute("aria-label") && state.src && b.querySelector(".ms-pf-src") && b.querySelector(".ms-pf-src").textContent === "Source: " + state.src ? "true" : "false");
    });
    steps.textContent = "";
    chips.textContent = "";
    err.textContent = "";
    hence.hidden = true;
    view = null;
    if (tel && !state.custom) {
      var tr = telescope({ A: state.A, p: state.p, q: state.q, n: state.n });
      if (tr.error) err.textContent = tr.error;
      else {
        steps.appendChild(block("Decompose", [[M(plainToTex(tr.pf))]]));
        var sumNode = el("div", "ms-pf-sum");
        writeSum(sumNode, tr);
        steps.appendChild(block("Sum", [{ node: sumNode }, [M(plainToTex(tr.sum))]]));
        var chk = el("p", "ms-pf-check");
        chk.appendChild(renderParts([T("Partial sum "), M("S_{" + tr.n + "}"), T(" = "), M(plainToTex(Q.str(tr.direct))), T(" and the closed form is "), M(plainToTex(Q.str(tr.at))), T(" ")]));
        chk.appendChild(el("span", "ms-pf-tick", tr.ok ? "\u2713" : ""));
        steps.appendChild(block("Check", [{ node: chk }]));
        steps.appendChild(block("Limit", [[T("as "), M("n \\to \\infty"), T(", the sum tends to "), M(plainToTex(tr.limit)), T(".")]]));
        var ys = [], k, mx = Math.abs(Number(tr.limitQ[0]) / Number(tr.limitQ[1]));
        for (k = 1; k <= 40; k++) {
          var yv = Number(tr.value(k)[0]) / Number(tr.value(k)[1]);
          ys.push(yv);
          mx = Math.max(mx, Math.abs(yv));
        }
        view = { tel: true, ys: ys, limit: Number(tr.limitQ[0]) / Number(tr.limitQ[1]) };
        plot.setRange(0.5, 40.5, Math.min(0, view.limit) - mx * 0.15, mx * 1.25);
        host.setAttribute("data-plain", tr.pf);
        host.setAttribute("data-oracle", tr.sum);
        host.setAttribute("data-limit", tr.limit);
        host.setAttribute("data-check", tr.ok ? "1" : "0");
      }
    } else {
      var rd = readNum();
      var rf = readFactors();
      var xq = Q.parse(String(state.x0).trim());
      var bad = rd.bad || rf.bad || (!xq ? "Enter a rational, such as 3/2 or -1" : "");
      if (tel && state.custom) {
        if (rf.list.length !== 2 || rf.list.some(function (f) { return f.k !== "l" || f.m !== 1; })) bad = bad || "use two linear factors, as in the examples";
        if (P.deg(rd.poly) >= 2) bad = bad || "use two linear factors, as in the examples";
      }
      if (bad) err.textContent = bad;
      else {
        var res = solve2({ num: rd.poly, factors: rf.list, x0: xq, focus: state.edited ? "plain" : (state.focus || "plain"), varName: tel ? "r" : "x" });
        if (res.error) err.textContent = res.error;
        else {
          var caseNames = { improper: "Improper", distinct: "Distinct linear", repeated: "Repeated linear", quadratic: "Irreducible quadratic" };
          var lit = ["improper", "distinct", "repeated", "quadratic"].filter(function (id) { return res.cases.indexOf(id) >= 0; });
          if (lit.length) chips.appendChild(el("span", "ms-pf-cases", "Cases:"));
          lit.forEach(function (id) { chips.appendChild(el("span", "ms-pf-chip", caseNames[id])); });
          steps.appendChild(block("Classify", [[T(res.classify)]]));
          if (res.divide) steps.appendChild(block("Divide", [[M(plainToTex(res.divide))]]));
          if (res.form) steps.appendChild(block("Form", [[M(plainToTex(res.form))]]));
          if (res.clear) steps.appendChild(block("Clear fractions", [[M(plainToTex(res.clear))]]));
          if (res.sub.length) {
            var meth = el("div", "ms-pf-meth");
            var sb = btn("Substitute", function () { state.method = "sub"; render(); }, "Substitute");
            var cb = btn("Equate coefficients", function () { state.method = "coef"; render(); }, "Equate coefficients");
            sb.setAttribute("aria-pressed", state.method === "sub" ? "true" : "false");
            cb.setAttribute("aria-pressed", state.method === "coef" ? "true" : "false");
            meth.appendChild(sb);
            meth.appendChild(cb);
            var lines = state.method === "coef" ? res.coef : res.sub;
            var box = block("Find the constants", []);
            box.appendChild(meth);
            lines.forEach(function (ln) { box.appendChild(renderParts(letParts(ln) || eqParts(ln))); });
            steps.appendChild(box);
          }
          var result = el("div", "ms-pf-result");
          result.setAttribute("data-plain", res.oracle || res.plain);
          result.appendChild(renderParts([M(plainToTex(res.plain))]));
          var focus = focusParts(res);
          if (focus) result.appendChild(renderParts(focus));
          var chk2 = el("p", "ms-pf-check");
          if (res.check.msg.indexOf("undefined") === 0) chk2.textContent = res.check.msg;
          else {
            chk2.appendChild(renderParts([T("At "), M("x_{0}"), T(", left "), M(plainToTex(res.check.left)), T(", right "), M(plainToTex(res.check.right)), T(" ")]));
            if (res.check.ok) chk2.appendChild(el("span", "ms-pf-tick", "\u2713"));
          }
          steps.appendChild(block("Result", [{ node: result }, { node: chk2 }]));
          hence.hidden = !res.hence;
          var yN = res.num, yD = res.den;
          function yOf(x) {
            var d = numEval(yD, x);
            if (Math.abs(d) < 1e-9) return NaN;
            return numEval(yN, x) / d;
          }
          var parts = (res.terms || []).map(function (t) {
            return function (x) {
              var q = t.eval(Q.make(Math.round(x * 1000), 1000));
              return q ? Number(q[0]) / Number(q[1]) : NaN;
            };
          });
          var sum = function (x) {
            var s = numEval(res.quot || [], x), i;
            for (i = 0; i < parts.length; i++) {
              var u = parts[i](x);
              if (!isFinite(u)) return NaN;
              s += u;
            }
            return s;
          };
          view = { tel: false, y: yOf, parts: parts, sum: sum, roots: res.roots, x0: Number(xq[0]) / Number(xq[1]), y0: yOf(Number(xq[0]) / Number(xq[1])) };
          plot.setRange(-6, 6, -8, 8);
          host.setAttribute("data-plain", res.plain);
          host.setAttribute("data-oracle", res.oracle);
          host.setAttribute("data-check", res.check.ok ? "1" : "0");
          host.setAttribute("data-cases", res.cases.join(","));
        }
      }
    }
    if (err.textContent) {
      host.setAttribute("data-plain", "");
      host.setAttribute("data-oracle", "");
      host.setAttribute("data-check", "0");
    }
    host.setAttribute("data-ready", "1");
    host.setAttribute("data-tab", state.tab);
    host.setAttribute("data-source", state.src || "");
    host.setAttribute("data-edited", state.edited ? "1" : "0");
    host.setAttribute("data-err", err.textContent || "");
    jax(steps);
    plot.requestRender();
  }
  function writeSum(node, tr) {
    var p = tr.p, q = tr.q, C = tr.C, n = tr.n, K, lo, hi;
    if (q < p) { lo = q; hi = p; K = Q.neg(C); }
    else { lo = p; hi = q; K = C; }
    var g = hi - lo;
    function piece(r, shift, cancel) {
      var s = el("span", cancel ? "ms-pf-strike" : "", Q.str(K) === "1" ? oneTerm(r, shift) : "(" + Q.str(K) + ")" + oneTerm(r, shift));
      node.appendChild(s);
    }
    function oneTerm(r, shift) {
      var t = r + shift;
      return t === 0 ? "1/0" : "1/" + t;
    }
    var show = [];
    var r;
    for (r = 1; r <= n; r++) show.push(r);
    var use = n <= 5 ? show : show.slice(0, 3).concat(show.slice(-2));
    var seen = {};
    use.forEach(function (r, idx) {
      if (seen[r]) return;
      seen[r] = 1;
      if (idx && !(n > 5 && idx === 3)) node.appendChild(el("span", "", " + "));
      if (n > 5 && idx === 3) node.appendChild(el("span", "", " \u2026 "));
      var posCancel = r > g;
      var negCancel = r + g <= n;
      node.appendChild(el("span", "", "("));
      piece(r, lo, posCancel);
      node.appendChild(el("span", "", " \u2212 "));
      piece(r, hi, negCancel);
      node.appendChild(el("span", "", ")"));
    });
  }
  var first = (PRESETS[sec] || PRESETS["P23-7.1"]).filter(function (p) { return p.tab === state.tab; })[0] || PRESETS[sec][0];
  apply(first);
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
  if (W.kinds.__pf) { if (W.scan) W.scan(root.document); return; }
  W.kinds.__pf = true;
  W.kinds["partial-fractions"] = function (node) {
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
