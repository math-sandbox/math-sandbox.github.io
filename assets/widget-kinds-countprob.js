(function (root) {
"use strict";
var E = root.msExact;
if (!E && typeof require === "function") E = require("./widget-exact.js");
var Q = E.Q, ONE = Q.make(1);
var RESTW = ["", "one", "two", "three", "four", "five", "six", "seven"];
function fact(n) {
  if (n < 0) return 0;
  var p = 1, i;
  for (i = 2; i <= n; i++) p *= i;
  return p;
}
function comb(n, r) {
  n = n | 0; r = r | 0;
  if (r < 0 || n < 0 || r > n) return 0;
  if (r > n - r) r = n - r;
  var c = 1, i;
  for (i = 1; i <= r; i++) c = c * (n - r + i) / i;
  return Math.round(c);
}
function formatSf3(x) {
  if (!isFinite(x)) return "";
  if (x === 0) return "0";
  var neg = x < 0, ax = Math.abs(x);
  return (neg ? "-" : "") + ax.toPrecision(3);
}
function safe(s) { return String(s == null ? "" : s).replace(/[\\{}$&#%_^~]/g, "").replace(/\s+/g, " ").trim(); }
function nameAt(spec, i) {
  var n = spec && spec.names && spec.names[i];
  n = safe(n);
  return n || ("person " + (i + 1));
}
function namesList(spec, n) {
  var a = [], i;
  for (i = 0; i < n; i++) a.push(nameAt(spec, i));
  return a;
}
function cTex(n, r) { return "{}^{" + n + "}C_{" + r + "}"; }
function rawEq(num, den) {
  var q = Q.make(num, den);
  if (q[1] === 1n) {
    if (BigInt(den) === 1n && q[0] === BigInt(num)) return q[0].toString();
    return "\\dfrac{" + num + "}{" + den + "}=" + q[0].toString();
  }
  if (q[0] === BigInt(num) && q[1] === BigInt(den)) return Q.tex(q);
  return "\\dfrac{" + num + "}{" + den + "}=" + Q.tex(q);
}
function pLine(fav, pos) {
  if (!pos) return "\\mathrm{P}\\text{ is not defined}";
  if (fav === 0) return "\\mathrm{P}=0";
  var q = Q.make(fav, pos);
  if (q[1] === 1n) {
    if (q[0] === BigInt(fav) && pos === 1) return "\\mathrm{P}=" + q[0].toString();
    return "\\mathrm{P}=" + rawEq(fav, pos);
  }
  if (q[0] === BigInt(fav) && q[1] === BigInt(pos)) return "\\mathrm{P}=" + Q.tex(q);
  return "\\mathrm{P}=" + rawEq(fav, pos);
}
function noneLab(lab) {
  var s = String(lab || "").toLowerCase();
  if (s === "women" || s === "woman") return "No woman";
  if (s === "girls" || s === "girl") return "No girl";
  if (s === "men" || s === "man") return "No man";
  if (s === "boys" || s === "boy") return "No boy";
  return "None from " + (lab || "B");
}
function finish(o) {
  if (o.error) { o.method = o.method || []; return o; }
  o.method = o.method || [];
  if (o.skipP) { o.p = ""; o.sf = ""; return o; }
  var q = o.pQ || (o.possible ? Q.make(o.favourable, o.possible) : null);
  o.pQ = q;
  o.p = q ? Q.str(q) : "";
  o.sf = q ? formatSf3(Number(q[0]) / Number(q[1])) : "";
  return o;
}

function adj(row, a, b) { return Math.abs(row.indexOf(a) - row.indexOf(b)) === 1; }
function atEnds(row, a, b) {
  var n = row.length, pa = row.indexOf(a), pb = row.indexOf(b);
  return (pa === 0 && pb === n - 1) || (pb === 0 && pa === n - 1);
}
function onEnd(row, a) { var p = row.indexOf(a); return p === 0 || p === row.length - 1; }
function okRow(spec, row) {
  var i0 = spec.i0 || 0, i1 = spec.i1 == null ? 1 : spec.i1, named = spec.named || 0;
  if (spec.ends && !atEnds(row, i0, i1)) return false;
  if (spec.together && !adj(row, i0, i1)) return false;
  if (spec.apart && adj(row, i0, i1)) return false;
  if (spec.atEnd && !onEnd(row, named)) return false;
  return true;
}
function permute(n) {
  var out = [], used = [], cur = [];
  function walk() {
    var i;
    if (cur.length === n) { out.push(cur.slice()); return; }
    for (i = 0; i < n; i++) if (!used[i]) {
      used[i] = 1; cur.push(i); walk(); cur.pop(); used[i] = 0;
    }
  }
  walk();
  return out;
}
function exampleOrder(spec) {
  var n = spec.n | 0, i;
  if (n < 1 || n > 9) {
    var id = [];
    for (i = 0; i < n; i++) id.push(i);
    return id;
  }
  var rows = permute(n);
  for (i = 0; i < rows.length; i++) if (okRow(spec, rows[i])) return rows[i];
  var fallback = [];
  for (i = 0; i < n; i++) fallback.push(i);
  return fallback;
}
function seatNote(spec) {
  var a = nameAt(spec, spec.i0 || 0), b = nameAt(spec, spec.i1 == null ? 1 : spec.i1);
  var named = nameAt(spec, spec.named || 0), bits = [];
  if (spec.ends) bits.push(a + " and " + b + " at the two end seats");
  if (spec.together) bits.push(a + " and " + b + " together as one unit");
  if (spec.apart) bits.push(a + " and " + b + " not together");
  if (spec.atEnd) bits.push(named + " at an end");
  return bits.join("; ");
}
function listFavourable(spec) {
  var n = spec.n | 0;
  if (n < 3 || n > 9 || fact(n) > 720) return [];
  var rows = permute(n), names = namesList(spec, n), list = [], i;
  for (i = 0; i < rows.length; i++) {
    if (!okRow(spec, rows[i])) continue;
    list.push(rows[i].map(function (j) { return names[j]; }).join(" "));
    if (list.length > 60) return [];
  }
  return list;
}

function arrSolve(spec) {
  var n = spec.n;
  if (n !== (n | 0) || n < 3 || n > 9) return finish({ error: "n is from 3 to 9." });
  var ends = !!spec.ends, tog = !!spec.together, apart = !!spec.apart, atEnd = !!spec.atEnd;
  if (tog && apart) return finish({ error: "Together and not together cannot both apply." });
  if (ends && tog) return finish({ error: "Those conditions cannot both apply." });
  var a = nameAt(spec, spec.i0 || 0), b = nameAt(spec, spec.i1 == null ? 1 : spec.i1);
  var namedIdx = spec.named || 0, named = nameAt(spec, namedIdx);
  var i1 = spec.i1 == null ? 1 : spec.i1;
  var inPair = namedIdx === (spec.i0 || 0) || namedIdx === i1;
  var possible = fact(n), fav, method, units = "";
  var rest = n - 2, restW = RESTW[rest] || String(rest);
  if (ends) {
    fav = (atEnd && !inPair) ? 0 : 2 * fact(rest);
    if (atEnd && !inPair) {
      method = [
        "\\text{Possible arrangements: }" + n + "!=" + possible,
        "\\text{The two end seats are taken,}",
        "\\text{so " + named + " cannot sit at an end.}",
        "\\mathrm{P}=0"
      ];
    } else {
      method = [
        "\\text{Possible arrangements: }" + n + "!=" + possible,
        "\\text{Favourable: " + a + " and " + b + "}",
        "\\text{at the ends in }2\\text{ ways,}",
        "\\text{the other " + restW + " in }" + rest + "!\\text{ ways,}",
        "\\text{so }2\\times" + rest + "!=" + fav,
        pLine(fav, possible)
      ];
    }
    units = "[" + a + " \u2026 " + b + "]";
  } else if (tog && atEnd) {
    if (inPair) {
      fav = 2 * fact(n - 2);
      method = [
        "\\text{Possible arrangements: }" + n + "!=" + possible,
        "\\text{Favourable: " + a + " and " + b + "}",
        "\\text{together, " + named + " at an end:}",
        "2\\times" + (n - 2) + "!=" + fav,
        pLine(fav, possible)
      ];
    } else {
      fav = 4 * fact(n - 2);
      method = [
        "\\text{Possible arrangements: }" + n + "!=" + possible,
        "\\text{Favourable: " + named + " at an end and}",
        "\\text{" + a + " and " + b + " together: }",
        "4\\times" + (n - 2) + "!=" + fav,
        pLine(fav, possible)
      ];
    }
    units = "[" + a + " " + b + "]";
  } else if (tog) {
    fav = 2 * fact(n - 1);
    method = [
      "\\text{Possible arrangements: }" + n + "!=" + possible,
      "\\text{Favourable: " + a + " and " + b + "}",
      "\\text{together as one unit,}",
      "2\\times" + (n - 1) + "!=" + fav,
      pLine(fav, possible)
    ];
    units = "[" + a + " " + b + "]";
  } else if (apart && atEnd) {
    var endC = 2 * fact(n - 1);
    var both = inPair ? 2 * fact(n - 2) : 4 * fact(n - 2);
    fav = endC - both;
    method = [
      "\\text{Possible arrangements: }" + n + "!=" + possible,
      "\\text{" + named + " at an end: }2\\times" + (n - 1) + "!=" + endC,
      "\\text{together and at an end: }" + both,
      "\\text{Favourable: }" + endC + "-" + both + "=" + fav,
      pLine(fav, possible)
    ];
  } else if (apart) {
    var togC = 2 * fact(n - 1);
    fav = possible - togC;
    method = [
      "\\text{Possible arrangements: }" + n + "!=" + possible,
      "\\text{Together: }2\\times" + (n - 1) + "!=" + togC,
      "\\text{Favourable: }" + n + "!-" + togC + "=" + fav,
      pLine(fav, possible)
    ];
  } else if (atEnd) {
    fav = 2 * fact(n - 1);
    method = [
      "\\text{Possible arrangements: }" + n + "!=" + possible,
      "\\text{Favourable: " + named + "}",
      "\\text{at an end in }2\\text{ ways,}",
      "\\text{the others in }" + (n - 1) + "!\\text{ ways,}",
      "\\text{so }2\\times" + (n - 1) + "!=" + fav,
      pLine(fav, possible)
    ];
  } else {
    fav = possible;
    method = [
      "\\text{Possible arrangements: }" + n + "!=" + possible,
      "\\mathrm{P}=1"
    ];
  }
  return finish({
    error: "", possible: possible, favourable: fav, method: method, units: units,
    names: namesList(spec, n), tab: "arr", mode: "people", listable: fact(n) <= 720 && fav <= 60 && fav > 0
  });
}

function selSolve(spec) {
  var A = spec.sizeA, B = spec.sizeB, r = spec.r, cond = spec.cond || "exact", k = spec.k;
  if (A !== (A | 0) || A < 0 || A > 10) return finish({ error: "Group A size is from 0 to 10." });
  if (B !== (B | 0) || B < 0 || B > 10) return finish({ error: "Group B size is from 0 to 10." });
  if (r !== (r | 0) || r < 1 || r > 8) return finish({ error: "r is from 1 to 8." });
  var tot = A + B;
  if (r > tot) return finish({ error: "r cannot be more than the group size" });
  var possible = comb(tot, r), labA = spec.labelA || "group A", labB = spec.labelB || "group B";
  var fav, method, split = "";
  if (cond === "allA") {
    fav = comb(A, r);
    method = [
      "\\text{Possible selections: }" + cTex(tot, r) + "=" + possible,
      "\\text{Favourable: }" + cTex(A, r) + "=" + fav,
      pLine(fav, possible)
    ];
    split = "0 from " + labB + ", " + r + " from " + labA;
  } else if (cond === "allB") {
    fav = comb(B, r);
    method = [
      "\\text{Possible selections: }" + cTex(tot, r) + "=" + possible,
      "\\text{Favourable: }" + cTex(B, r) + "=" + fav,
      pLine(fav, possible)
    ];
    split = r + " from " + labB + ", 0 from " + labA;
  } else if (cond === "atLeastB") {
    var none = comb(A, r);
    var noneQ = Q.make(none, possible);
    var pQ = Q.sub(ONE, noneQ);
    fav = possible - none;
    method = [
      "\\text{" + noneLab(labB) + ": }" + cTex(A, r) + "/" + cTex(tot, r),
      "=" + rawEq(none, possible),
      "1-" + Q.tex(noneQ) + "=" + Q.tex(pQ)
    ];
    split = "at least one from " + labB;
    return finish({
      error: "", possible: possible, favourable: fav, method: method, split: split,
      none: none, pQ: pQ, tab: "sel", mode: "select", sizeA: A, sizeB: B, r: r, cond: cond,
      labelA: labA, labelB: labB
    });
  } else {
    if (k !== (k | 0) || k < 0 || k > r) return finish({ error: "k is from 0 to r." });
    var fromA = r - k, cB = comb(B, k), cA = comb(A, fromA);
    fav = cB * cA;
    method = [
      "\\text{Possible selections: }" + cTex(tot, r) + "=" + possible,
      "\\text{Favourable: }" + cTex(B, k) + "\\times" + cTex(A, fromA),
      "=" + cB + "\\times" + cA + "=" + fav,
      pLine(fav, possible)
    ];
    split = k + " from " + labB + ", " + fromA + " from " + labA;
  }
  return finish({
    error: "", possible: possible, favourable: fav, method: method, split: split,
    tab: "sel", mode: "select", sizeA: A, sizeB: B, r: r, k: k, cond: cond,
    labelA: labA, labelB: labB
  });
}

function wordSolve(spec) {
  var w = String(spec.word || "").toUpperCase().replace(/[^A-Z]/g, "");
  if (!w) return finish({ error: "Enter a word." });
  var counts = {}, i, ch, dens = [], n = w.length, den = 1, all;
  for (i = 0; i < n; i++) {
    ch = w.charAt(i);
    counts[ch] = (counts[ch] || 0) + 1;
  }
  Object.keys(counts).sort().forEach(function (c) {
    if (counts[c] > 1) { dens.push(counts[c] + "!"); den *= fact(counts[c]); }
  });
  all = fact(n) / den;
  var method, b = all;
  if (w === "TOMORROW") {
    method = [
      "\\text{(a) }\\dfrac{8!}{2!\\,3!}=" + all,
      "\\text{(b) R at each end: }\\dfrac{6!}{3!}=120",
      "\\text{Os together: }4!=24",
      "120-24=96"
    ];
    b = 96;
  } else {
    method = [
      "\\text{(a) }\\dfrac{" + n + "!}{" + (dens.join("\\,") || "1") + "}=" + all
    ];
  }
  return finish({
    error: "", possible: all, favourable: b, a: all, b: b, method: method, skipP: true,
    tab: "arr", mode: "word", word: w, letters: w.split(""), names: w.split("")
  });
}

function scenSolve(spec) {
  var groups = spec.groups || [], team = spec.team, rows = spec.scenarios || [], i, j;
  var method = [], listed = [], sum = 0, partA = spec.partA, aVal = 0;
  if (partA) {
    var pa = partA, c1 = comb(pa.n1, pa.r1), c2 = comb(pa.n2, pa.r2);
    aVal = c1 * c2;
    method.push(pa.line || ("\\text{(a) }" + cTex(pa.n1, pa.r1) + "\\times" + cTex(pa.n2, pa.r2) + "=" + aVal));
    method.push("\\text{(b) at least 2 boys and 1 girl}");
  }
  for (i = 0; i < rows.length; i++) {
    var row = rows[i], prod = row.value, vals = row.factors || [];
    if (prod == null && vals.length) {
      prod = 1;
      for (j = 0; j < vals.length; j++) prod *= vals[j];
    }
    if (prod == null) prod = 0;
    sum += prod;
    listed.push({ label: row.label, value: prod, counts: row.counts });
    if (row.lines) row.lines.forEach(function (ln) { method.push(ln); });
    else method.push(row.line || ("\\text{" + row.label + ": }" + vals.join("\\times") + "=" + prod));
  }
  if (listed.length && spec.possible == null) {
    var bits = listed.map(function (x) { return x.value; });
    method.push("\\text{sum }" + bits.join("+") + "=" + sum);
  }
  if (spec.possibleLine) method.push(spec.possibleLine);
  if (spec.possible != null) {
    method.push("\\text{total }" + sum);
    method.push(pLine(sum, spec.possible));
  }
  return finish({
    error: "", possible: spec.possible, favourable: sum, a: partA ? aVal : null, b: sum, method: method,
    scenarios: listed, tab: "sel", mode: "scenarios", groups: groups, team: team, partA: partA ? aVal : null
  });
}

function solve(spec) {
  spec = spec || {};
  if (spec.word) return wordSolve(spec);
  if (spec.scenarios) return scenSolve(spec);
  if (spec.tab === "sel") return selSolve(spec);
  return arrSolve(spec);
}

var FM22_G = [
  { name: "boys", size: 3, letter: "B" },
  { name: "girls", size: 4, letter: "G" },
  { name: "adults", size: 5, letter: "A" }
];
var FM22_SCEN = [
  { label: "2B 1G 2A", counts: [2, 1, 2], factors: [3, 4, 10], value: 120, line: "\\text{2B 1G 2A: }3\\times4\\times10=120" },
  { label: "2B 2G 1A", counts: [2, 2, 1], factors: [3, 6, 5], value: 90, line: "\\text{2B 2G 1A: }3\\times6\\times5=90" },
  { label: "2B 3G", counts: [2, 3, 0], factors: [3, 4], value: 12, line: "\\text{2B 3G: }3\\times4=12" },
  { label: "3B 1G 1A", counts: [3, 1, 1], factors: [1, 4, 5], value: 20, line: "\\text{3B 1G 1A: }1\\times4\\times5=20" },
  { label: "3B 2G", counts: [3, 2, 0], factors: [1, 6], value: 6, line: "\\text{3B 2G: }1\\times6=6" }
];
var MJ21_SCEN = [
  { label: "OORR", counts: [2, 2, 0], value: 3, line: "\\text{OORR: }{}^{3}C_{2}\\times{}^{2}C_{2}=3" },
  { label: "ORR_", counts: [1, 2, 1], value: 9, lines: ["\\text{ORR\\_: }{}^{3}C_{1}\\times{}^{2}C_{2}\\times{}^{3}C_{1}", "=9"] },
  { label: "OOR_", counts: [2, 1, 1], value: 18, lines: ["\\text{OOR\\_: }{}^{3}C_{2}\\times{}^{2}C_{1}\\times{}^{3}C_{1}", "=18"] },
  { label: "OR__", counts: [1, 1, 2], value: 18, lines: ["\\text{OR\\_\\_: }{}^{3}C_{1}\\times{}^{2}C_{1}\\times{}^{3}C_{2}", "=18"] },
  { label: "OOOR", counts: [3, 1, 0], value: 2, line: "\\text{OOOR: }{}^{3}C_{3}\\times{}^{2}C_{1}=2" }
];
function people(n, names) {
  var a = (names || []).slice(), i;
  for (i = a.length; i < n; i++) a.push("person " + (i + 1));
  return a.slice(0, n);
}
var PRESETS = {
  "S1-5.4": [
    { id: "we1", label: "Worked example 1", src: "S1-5.4 Worked example 1", text: "Five friends, including Dev and Eva, sit in a row of five seats in a random order. Find the probability that Dev and Eva sit in the two end seats.", tab: "arr", n: 5, names: people(5, ["Dev", "Eva"]), ends: true },
    { id: "we2", label: "Worked example 2", src: "S1-5.4 Worked example 2", text: "Three people are chosen at random from 5 boys and 4 girls. Find the probability that exactly two girls are chosen.", tab: "sel", sizeA: 5, sizeB: 4, labelA: "boys", labelB: "girls", r: 3, k: 2, cond: "exact" },
    { id: "qc1", label: "Quick check 1", src: "S1-5.4 Quick check 1", text: "6 people, including Ali and Ben, sit in a row of 6 seats in a random order. Find the probability that Ali and Ben sit next to each other.", tab: "arr", n: 6, names: people(6, ["Ali", "Ben"]), together: true },
    { id: "qc2", label: "Quick check 2", src: "S1-5.4 Quick check 2", text: "4 people are chosen at random from a group of 5 men and 6 women. Find the probability that all 4 people chosen are women.", tab: "sel", sizeA: 5, sizeB: 6, labelA: "men", labelB: "women", r: 4, cond: "allB" },
    { id: "qc3", label: "Quick check 3", src: "S1-5.4 Quick check 3", text: "3 people are chosen at random from a group of 6 men and 4 women. Find the probability that at least one woman is chosen.", tab: "sel", sizeA: 6, sizeB: 4, labelA: "men", labelB: "women", r: 3, cond: "atLeastB" },
    { id: "fm22", label: "Past paper FM22", src: "Past paper 9709/52/F/M/22 Q5", text: "A group of 12 people consists of 3 boys, 4 girls and 5 adults. (a) In how many ways can a team of 5 people be chosen from the group if exactly one adult is included? [2] (b) In how many ways can a team of 5 people be chosen from the group if the team includes at least 2 boys and at least 1 girl? [4]", tab: "sel", scenarios: FM22_SCEN, groups: FM22_G, team: 5, partA: { n1: 5, r1: 1, n2: 7, r2: 4 } },
    { id: "mj21ab", label: "Past paper MJ21 (a)(b)", src: "Past paper 9709/52/M/J/21 Q6", text: "(a) Find the total number of different arrangements of the 8 letters in the word TOMORROW. [2] (b) Find the total number of different arrangements of the 8 letters in the word TOMORROW that have an R at the beginning and an R at the end, and in which the three Os are not all together. [3]", tab: "arr", word: "TOMORROW" },
    { id: "mj21c", label: "Past paper MJ21 (c)", src: "Past paper 9709/52/M/J/21 Q6", text: "Four letters are selected at random from the 8 letters of the word TOMORROW. (c) Find the probability that the selection contains at least one O and at least one R. [5]", tab: "sel", scenarios: MJ21_SCEN, groups: [{ name: "O", size: 3 }, { name: "R", size: 2 }, { name: "other", size: 3 }], team: 4, possible: 70, possibleLine: "\\text{Possible: }{}^{8}C_{4}=70" }
  ]
};
var SHOW = {
  "S1-5.4-QC1-gen": { tab: "arr", n: 6, names: people(6, ["Ali", "Ben"]), together: true, src: "S1-5.4 Quick check 1", label: "Quick check 1", text: "6 people, including Ali and Ben, sit in a row of 6 seats in a random order. Find the probability that Ali and Ben sit next to each other." },
  "S1-5.4-QC2-gen": { tab: "sel", sizeA: 5, sizeB: 6, labelA: "men", labelB: "women", r: 4, cond: "allB", src: "S1-5.4 Quick check 2", label: "Quick check 2", text: "4 people are chosen at random from a group of 5 men and 6 women. Find the probability that all 4 people chosen are women." },
  "S1-5.4-QC3-gen": { tab: "sel", sizeA: 6, sizeB: 4, labelA: "men", labelB: "women", r: 3, cond: "atLeastB", src: "S1-5.4 Quick check 3", label: "Quick check 3", text: "3 people are chosen at random from a group of 6 men and 4 women. Find the probability that at least one woman is chosen." },
  "S1-5.4-PP-9709-52-FM22-Q5": { tab: "sel", scenarios: FM22_SCEN, groups: FM22_G, team: 5, partA: { n1: 5, r1: 1, n2: 7, r2: 4 }, src: "Past paper 9709/52/F/M/22 Q5", label: "Past paper FM22", text: "A group of 12 people consists of 3 boys, 4 girls and 5 adults. (a) In how many ways can a team of 5 people be chosen from the group if exactly one adult is included? [2] (b) In how many ways can a team of 5 people be chosen from the group if the team includes at least 2 boys and at least 1 girl? [4]" },
  "S1-5.4-PP-9709-52-MJ21-Q6": { tab: "arr", word: "TOMORROW", src: "Past paper 9709/52/M/J/21 Q6", label: "Past paper MJ21 (a)(b)", text: "(a) Find the total number of different arrangements of the 8 letters in the word TOMORROW. [2] (b) Find the total number of different arrangements of the 8 letters in the word TOMORROW that have an R at the beginning and an R at the end, and in which the three Os are not all together. [3]" }
};
var QUESTIONS = {
  "S1-5.4": ["S1-5.4-QC1-gen", "S1-5.4-QC2-gen", "S1-5.4-QC3-gen", "S1-5.4-PP-9709-52-FM22-Q5", "S1-5.4-PP-9709-52-MJ21-Q6"]
};
var api = {
  solve: solve, fact: fact, comb: comb, formatSf3: formatSf3, pLine: pLine, rawEq: rawEq, cTex: cTex,
  listFavourable: listFavourable, exampleOrder: exampleOrder, seatNote: seatNote, okRow: okRow, permute: permute, presets: PRESETS, show: SHOW,
  questions: QUESTIONS, Q: Q
};
root.msCountProb = api;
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
  node.querySelectorAll(".ms-cp-line > mjx-container").forEach(function (mjx) {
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
function sectionId(node) {
  var n = node.closest("[data-section]") || node.closest("[data-sec]");
  return n ? (n.getAttribute("data-section") || n.getAttribute("data-sec") || "") : "";
}
function stepper(aria, onSet) {
  var wrap = el("label", "ms-cp-field");
  wrap.appendChild(el("span", "ms-cp-flab", aria));
  var row = el("div", "ms-cp-step");
  var minus = btn("\u2212", function () { onSet("dec", inp); }, aria + " decrease");
  var inp = root.document.createElement("input");
  inp.type = "text";
  inp.inputMode = "numeric";
  inp.autocomplete = "off";
  inp.setAttribute("aria-label", aria);
  inp.addEventListener("input", function () { onSet("type", inp); });
  var plus = btn("+", function () { onSet("inc", inp); }, aria + " increase");
  row.appendChild(minus);
  row.appendChild(inp);
  row.appendChild(plus);
  wrap.appendChild(row);
  wrap._inp = inp;
  return wrap;
}
function textField(lab, aria, onIn) {
  var wrap = el("label", "ms-cp-field");
  wrap.appendChild(el("span", "ms-cp-flab", lab));
  var inp = root.document.createElement("input");
  inp.type = "text";
  inp.autocomplete = "off";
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
  var sec = sectionId(host) || "S1-5.4";
  var list = PRESETS[sec] || PRESETS["S1-5.4"];
  var state = {
    tab: "arr", n: 5, names: people(5, ["Dev", "Eva"]), ends: true, together: false, apart: false, atEnd: false,
    sizeA: 5, sizeB: 4, labelA: "boys", labelB: "girls", r: 3, k: 2, cond: "exact",
    word: "", scenarios: null, groups: null, team: 5, partA: null, possible: null,
    edited: false, src: "", srcKey: "", listing: false
  };
  host.classList.add("ms-ch6");
  host.tabIndex = 0;
  var head = el("p", "ms-ch6-h", "Counting probability");
  var tabs = el("div", "ms-ch6-seg");
  tabs.setAttribute("role", "group");
  tabs.setAttribute("aria-label", "Tab");
  var tabArr = btn("Arrangements", function () { state.tab = "arr"; state.word = ""; state.scenarios = null; state.edited = true; render(); }, "Arrangements");
  var tabSel = btn("Selections", function () { state.tab = "sel"; state.word = ""; state.scenarios = null; state.edited = true; render(); }, "Selections");
  tabs.appendChild(tabArr);
  tabs.appendChild(tabSel);
  var pres = el("div", "ms-cp-pres");
  pres.setAttribute("role", "group");
  pres.setAttribute("aria-label", "Examples");
  var preBtns = list.map(function (p) {
    var b = btn("", function () { apply(p, false); }, p.label);
    b.className = "ms-cp-pre";
    b.appendChild(el("span", "ms-cp-pname", p.label));
    b.appendChild(el("span", "ms-cp-psrc", "Source: " + p.src));
    pres.appendChild(b);
    return b;
  });
  var editedLab = el("span", "ms-cp-edited", "edited");
  var reset = btn("Reset to example", function () { if (state.example) apply(state.example, false); }, "Reset to example");
  reset.className = "ms-cp-reset";
  var src = el("p", "ms-cp-src", "");
  var quote = el("p", "ms-cp-quote", "");
  var err = el("p", "ms-ch6-err", "");
  var paneArr = el("div", "ms-cp-arr");
  var nStep = stepper("Number of people n", function (how, inp) {
    var v = parseInt(inp.value, 10);
    if (how === "dec") v = (Number.isInteger(v) ? v : state.n) - 1;
    if (how === "inc") v = (Number.isInteger(v) ? v : state.n) + 1;
    if (how === "type") {
      state.nRaw = inp.value;
      var t = parseInt(inp.value, 10);
      if (Number.isInteger(t)) {
        state.n = t;
        while (state.names.length < t) state.names.push("person " + (state.names.length + 1));
      }
      state.edited = true;
      render();
      return;
    }
    if (!Number.isInteger(v)) v = state.n;
    if (v < 3) v = 3;
    if (v > 9) v = 9;
    state.n = v;
    state.nRaw = String(v);
    while (state.names.length < v) state.names.push("person " + (state.names.length + 1));
    state.edited = true;
    render();
  });
  var nameBox = el("div", "ms-cp-names");
  var nameFields = [];
  (function () {
    var i;
    for (i = 0; i < 9; i++) {
      (function (idx) {
        var f = textField("Name " + (idx + 1), "Name " + (idx + 1), function (inp) {
          state.names[idx] = inp.value;
          state.edited = true;
          render();
        });
        nameBox.appendChild(f);
        nameFields.push(f);
      })(i);
    }
  })();
  var chipsArr = el("div", "ms-cp-chips");
  chipsArr.setAttribute("role", "group");
  chipsArr.setAttribute("aria-label", "Arrangement conditions");
  function toggleChip(key) {
    return function () {
      state[key] = !state[key];
      state.edited = true;
      render();
    };
  }
  var chipEnds = btn("two named people at the two ends", toggleChip("ends"), "two named people at the two ends");
  var chipTog = btn("two named people together", toggleChip("together"), "two named people together");
  var chipApart = btn("two named people not together", toggleChip("apart"), "two named people not together");
  var chipEnd = btn("named person at an end", toggleChip("atEnd"), "named person at an end");
  [chipEnds, chipTog, chipApart, chipEnd].forEach(function (c) { c.className = "ms-cp-chip"; chipsArr.appendChild(c); });
  var listBtn = btn("List favourable", function () { state.listing = !state.listing; render(); }, "List favourable");
  listBtn.className = "ms-cp-listbtn";
  var listBox = el("div", "ms-cp-list");
  paneArr.appendChild(nStep);
  paneArr.appendChild(nameBox);
  paneArr.appendChild(chipsArr);
  paneArr.appendChild(listBtn);
  paneArr.appendChild(listBox);

  var paneSel = el("div", "ms-cp-sel");
  paneSel.hidden = true;
  var aStep = stepper("Group A size", function (how, inp) { bump("sizeA", 0, 10, how, inp); });
  var bStep = stepper("Group B size", function (how, inp) { bump("sizeB", 0, 10, how, inp); });
  var rStep = stepper("Number chosen r", function (how, inp) { bump("r", 1, 8, how, inp); });
  var kStep = stepper("Number from group B", function (how, inp) { bump("k", 0, 8, how, inp); });
  var labA = textField("Group A label", "Group A label", function (inp) { state.labelA = inp.value; state.edited = true; render(); });
  var labB = textField("Group B label", "Group B label", function (inp) { state.labelB = inp.value; state.edited = true; render(); });
  function bump(key, lo, hi, how, inp) {
    var v = parseInt(inp.value, 10);
    if (how === "type") {
      state[key + "Raw"] = inp.value;
      var t = parseInt(inp.value, 10);
      if (Number.isInteger(t)) state[key] = t;
      if (key === "r" && Number.isInteger(t) && state.k > t) state.k = t;
      state.edited = true;
      render();
      return;
    }
    if (how === "dec") v = (Number.isInteger(v) ? v : state[key]) - 1;
    if (how === "inc") v = (Number.isInteger(v) ? v : state[key]) + 1;
    if (!Number.isInteger(v)) v = state[key];
    if (v < lo) v = lo;
    if (v > hi) v = hi;
    state[key] = v;
    state[key + "Raw"] = String(v);
    if (key === "r" && state.k > v) state.k = v;
    state.edited = true;
    render();
  }
  var chipsSel = el("div", "ms-cp-chips");
  chipsSel.setAttribute("role", "group");
  chipsSel.setAttribute("aria-label", "Selection conditions");
  function setCond(c) {
    return function () { state.cond = c; state.scenarios = null; state.edited = true; render(); };
  }
  var chipK = btn("exactly k from group B", setCond("exact"), "exactly k from group B");
  var chipAllA = btn("all from group A", setCond("allA"), "all from group A");
  var chipAllB = btn("all from group B", setCond("allB"), "all from group B");
  var chipLeast = btn("at least one from group B", setCond("atLeastB"), "at least one from group B");
  [chipK, chipAllA, chipAllB, chipLeast].forEach(function (c) { c.className = "ms-cp-chip"; chipsSel.appendChild(c); });
  paneSel.appendChild(aStep);
  paneSel.appendChild(labA);
  paneSel.appendChild(bStep);
  paneSel.appendChild(labB);
  paneSel.appendChild(rStep);
  paneSel.appendChild(kStep);
  paneSel.appendChild(chipsSel);

  var stage = el("div", "ms-cp-stage");
  var seats = el("div", "ms-cp-seats");
  var counters = el("div", "ms-cp-counters");
  var note = el("p", "ms-cp-note", "");
  var scen = el("div", "ms-cp-scen");
  stage.appendChild(seats);
  stage.appendChild(counters);
  stage.appendChild(note);
  stage.appendChild(scen);
  var formula = el("div", "ms-ch6-formula ms-cp-method");
  formula.setAttribute("aria-live", "polite");
  var sum = el("p", "ms-cp-sum", "");
  var qs = el("details", "ms-cp-qs");
  var ctl = el("div", "ms-cp-ctl");
  [pres, editedLab, reset, src, quote, paneArr, paneSel, err].forEach(function (n) { ctl.appendChild(n); });
  host.appendChild(head);
  host.appendChild(tabs);
  host.appendChild(ctl);
  host.appendChild(stage);
  host.appendChild(formula);
  host.appendChild(sum);
  host.appendChild(qs);

  function specNow() {
    if (state.word) return { word: state.word, src: state.src };
    if (state.scenarios) {
      return { tab: "sel", scenarios: state.scenarios, groups: state.groups, team: state.team, partA: state.partA, possible: state.possible, possibleLine: state.possibleLine, src: state.src };
    }
    if (state.tab === "sel") {
      return {
        tab: "sel", sizeA: state.sizeA, sizeB: state.sizeB, r: state.r, k: state.k, cond: state.cond,
        labelA: state.labelA, labelB: state.labelB
      };
    }
    return {
      tab: "arr", n: state.n, names: namesList(state, state.n),
      ends: state.ends, together: state.together, apart: state.apart, atEnd: state.atEnd
    };
  }
  function apply(p, fromShow) {
    state.tab = p.tab || "arr";
    state.word = p.word || "";
    state.scenarios = p.scenarios || null;
    state.groups = p.groups || null;
    state.team = p.team != null ? p.team : 5;
    state.partA = p.partA || null;
    state.possible = p.possible != null ? p.possible : null;
    state.possibleLine = p.possibleLine || "";
    state.n = p.n != null ? p.n : state.n;
    state.nRaw = String(state.n);
    state.names = p.names ? p.names.slice() : (state.word ? String(state.word).split("") : people(state.n, p.names));
    state.ends = !!p.ends;
    state.together = !!p.together;
    state.apart = !!p.apart;
    state.atEnd = !!p.atEnd;
    state.sizeA = p.sizeA != null ? p.sizeA : state.sizeA;
    state.sizeB = p.sizeB != null ? p.sizeB : state.sizeB;
    state.labelA = p.labelA != null ? p.labelA : state.labelA;
    state.labelB = p.labelB != null ? p.labelB : state.labelB;
    state.r = p.r != null ? p.r : state.r;
    state.k = p.k != null ? p.k : state.k;
    state.cond = p.cond || state.cond;
    state.sizeARaw = String(state.sizeA);
    state.sizeBRaw = String(state.sizeB);
    state.rRaw = String(state.r);
    state.kRaw = String(state.k);
    state.src = p.src || "";
    state.srcKey = p.id || p.src || "";
    state.text = p.text || "";
    state.edited = false;
    state.listing = false;
    if (!fromShow) state.example = p;
    render();
  }
  function paintSeats(m) {
    seats.textContent = "";
    counters.textContent = "";
    scen.textContent = "";
    var isWord = !!state.word;
    var isScen = !!state.scenarios;
    var showSeats = state.tab === "arr" && !isScen;
    var showCount = state.tab === "sel" && !isScen;
    seats.hidden = !showSeats;
    counters.hidden = !showCount;
    scen.hidden = !isScen;
    var i;
    if (showSeats) {
      var spec = specNow();
      var order = isWord ? null : exampleOrder(spec);
      var nms = isWord ? String(state.word).split("") : order.map(function (j) { return nameAt(spec, j); });
      var i0 = spec.i0 || 0, i1 = spec.i1 == null ? 1 : spec.i1, named = spec.named || 0;
      for (i = 0; i < nms.length; i++) {
        var box = el("div", "ms-cp-seat", nms[i]);
        if (!isWord && m && !m.error && order) {
          var who = order[i];
          if (state.ends && (i === 0 || i === nms.length - 1)) box.classList.add("on");
          if (state.atEnd && who === named) box.classList.add("on");
          if (state.together && (who === i0 || who === i1)) box.classList.add("unit");
        }
        seats.appendChild(box);
      }
    }
    if (showCount) {
      function row(lab, n, cls, take) {
        var r = el("div", "ms-cp-crow");
        r.appendChild(el("span", "ms-cp-clab", lab));
        var dots = el("div", "ms-cp-dots");
        var j;
        for (j = 0; j < n; j++) {
          var d = el("span", "ms-cp-dot " + cls, "");
          if (j < take) d.classList.add("on");
          dots.appendChild(d);
        }
        r.appendChild(dots);
        counters.appendChild(r);
      }
      var kTake = 0, aTake = 0;
      if (state.cond === "exact") { kTake = state.k; aTake = state.r - state.k; }
      else if (state.cond === "allB") { kTake = Math.min(state.r, state.sizeB); aTake = 0; }
      else if (state.cond === "allA") { kTake = 0; aTake = Math.min(state.r, state.sizeA); }
      else { kTake = 1; aTake = Math.max(0, state.r - 1); }
      row(state.labelA || "A", state.sizeA, "a", aTake);
      row(state.labelB || "B", state.sizeB, "b", kTake);
    }
    if (isScen && m && m.scenarios) {
      m.scenarios.forEach(function (row) {
        scen.appendChild(el("p", "ms-cp-sline", row.label + ": " + row.value));
      });
      if (m.groups) {
        m.groups.forEach(function (g) {
          var r = el("div", "ms-cp-crow");
          r.appendChild(el("span", "ms-cp-clab", g.name));
          var dots = el("div", "ms-cp-dots");
          for (i = 0; i < g.size; i++) dots.appendChild(el("span", "ms-cp-dot", ""));
          r.appendChild(dots);
          counters.hidden = false;
          counters.appendChild(r);
        });
      }
    }
  }
  function render() {
    tabArr.setAttribute("aria-pressed", state.tab === "arr" ? "true" : "false");
    tabSel.setAttribute("aria-pressed", state.tab === "sel" ? "true" : "false");
    paneArr.hidden = state.tab !== "arr" || !!state.word || !!state.scenarios;
    paneSel.hidden = state.tab !== "sel" || !!state.scenarios;
    nStep.hidden = !!state.word;
    nameBox.hidden = !!state.word;
    var nShow = Number.isInteger(state.n) ? state.n : 5;
    nameFields.forEach(function (f, i) { f.hidden = i >= nShow; });
    chipEnds.setAttribute("aria-pressed", state.ends ? "true" : "false");
    chipTog.setAttribute("aria-pressed", state.together ? "true" : "false");
    chipApart.setAttribute("aria-pressed", state.apart ? "true" : "false");
    chipEnd.setAttribute("aria-pressed", state.atEnd ? "true" : "false");
    chipK.setAttribute("aria-pressed", state.cond === "exact" ? "true" : "false");
    chipAllA.setAttribute("aria-pressed", state.cond === "allA" ? "true" : "false");
    chipAllB.setAttribute("aria-pressed", state.cond === "allB" ? "true" : "false");
    chipLeast.setAttribute("aria-pressed", state.cond === "atLeastB" ? "true" : "false");
    kStep.hidden = state.cond !== "exact" || !!state.scenarios;
    preBtns.forEach(function (b, i) {
      b.setAttribute("aria-pressed", !state.edited && state.srcKey === (list[i].id || list[i].src) ? "true" : "false");
    });
    reset.hidden = !state.edited;
    editedLab.hidden = !state.edited;
    src.textContent = state.src ? "Source: " + state.src : "";
    quote.textContent = state.text || "";
    setIfFree(nStep._inp, state.nRaw != null ? state.nRaw : String(state.n));
    nameFields.forEach(function (f, i) { setIfFree(f._inp, state.names[i] || ""); });
    setIfFree(aStep._inp, state.sizeARaw != null ? state.sizeARaw : String(state.sizeA));
    setIfFree(bStep._inp, state.sizeBRaw != null ? state.sizeBRaw : String(state.sizeB));
    setIfFree(rStep._inp, state.rRaw != null ? state.rRaw : String(state.r));
    setIfFree(kStep._inp, state.kRaw != null ? state.kRaw : String(state.k));
    setIfFree(labA._inp, state.labelA);
    setIfFree(labB._inp, state.labelB);
    var m = solve(specNow());
    err.textContent = m.error || "";
    paintSeats(m);
    note.textContent = "";
    if (m && !m.error && state.tab === "arr" && !state.word && !state.scenarios) note.textContent = seatNote(specNow());
    if (m && !m.error && m.split) note.textContent = m.split;
    listBox.textContent = "";
    listBtn.hidden = !(state.tab === "arr" && !state.word && !state.scenarios);
    if (state.listing && m && m.listable) {
      var rows = listFavourable(specNow());
      rows.forEach(function (line) { listBox.appendChild(el("p", "ms-cp-lrow", line)); });
    } else if (state.listing && m && !m.listable) {
      listBox.appendChild(el("p", "ms-cp-lrow", "Counts only (too many to list)."));
    }
    formula.textContent = "";
    var meth = (m && m.method) || [];
    meth.forEach(function (tx) {
      var d = el("div", "ms-cp-line");
      d.textContent = "\\(" + tx + "\\)";
      formula.appendChild(d);
    });
    formula.setAttribute("data-method", meth.join("|"));
    jax(formula);
    var bits = [];
    if (m && !m.error) {
      if (m.possible != null) bits.push("possible " + m.possible);
      if (m.favourable != null) bits.push("favourable " + m.favourable);
      if (m.p) bits.push("P = " + m.p + (m.sf && m.p.indexOf("/") >= 0 ? " \u2248 " + m.sf : ""));
      if (m.a) bits.push("(a) " + m.a);
      if (m.b && m.mode === "word") bits.push("(b) " + m.b);
      if (m.b && m.mode === "scenarios" && m.partA) bits.push("sum " + m.b);
    }
    sum.textContent = bits.join(" \u00b7 ");
    host.setAttribute("data-ready", "1");
    host.setAttribute("data-tab", state.tab);
    host.setAttribute("data-source", state.src || "");
    host.setAttribute("data-edited", state.edited ? "1" : "0");
    host.setAttribute("data-n", String(state.n));
    host.setAttribute("data-possible", m && m.possible != null ? String(m.possible) : "");
    host.setAttribute("data-favourable", m && m.favourable != null ? String(m.favourable) : "");
    host.setAttribute("data-p", m && m.p ? m.p : "");
    host.setAttribute("data-sf", m && m.sf ? m.sf : "");
    host.setAttribute("data-cond", state.scenarios ? "scenarios" : state.word ? "word" : (state.tab === "arr" ? [state.ends && "ends", state.together && "together", state.apart && "apart", state.atEnd && "atEnd"].filter(Boolean).join("+") : state.cond));
    host.setAttribute("data-a", m && m.a != null ? String(m.a) : String(state.sizeA));
    host.setAttribute("data-b", m && m.b != null && (m.mode === "word" || m.mode === "scenarios") ? String(m.b) : String(state.sizeB));
    host.setAttribute("data-r", String(state.r));
    host.setAttribute("data-k", String(state.k));
    host.setAttribute("data-together", state.together ? "1" : "0");
    host.setAttribute("data-err", m.error || "");
    host.setAttribute("data-mode", m.mode || state.tab);
    host.setAttribute("data-seats", [...seats.querySelectorAll(".ms-cp-seat")].map(function (n) { return n.textContent; }).join("|"));
    host.setAttribute("data-note", note.textContent || "");
    host.setAttribute("data-quote", quote.textContent || "");
  }
  apply(list[0], false);
  function refit() {
    fitMath(host);
  }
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
  }
}

function register() {
  if (!root.msWidget || !root.msWidget.kinds) { setTimeout(register, 30); return; }
  var W = root.msWidget;
  if (W.kinds.__countprob) { if (W.scan) W.scan(root.document); return; }
  W.kinds.__countprob = true;
  W.kinds["counting-probability"] = function (node) {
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
