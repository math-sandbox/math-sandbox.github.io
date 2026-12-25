(function (root) {
"use strict";
function fact(n) {
  var p = 1, i;
  for (i = 2; i <= n; i++) p *= i;
  return p;
}
function kept(n, d) {
  var a = [], i;
  for (i = n; i > d; i--) a.push(i);
  return a;
}
function prod(list) {
  var p = 1, i;
  for (i = 0; i < list.length; i++) p *= list[i];
  return list.length ? p : 1;
}
function quot(n, d) { return prod(kept(n, d)); }
function perm(n, r) { return quot(n, n - r); }
function diff(n) { return n * n; }
function arrange(counts) {
  var n = 0, d = 1, i;
  for (i = 0; i < counts.length; i++) { n += counts[i]; d *= fact(counts[i]); }
  return fact(n) / d;
}
function down(n) {
  var a = [], i;
  for (i = n; i >= 1; i--) a.push(i);
  return a;
}
function work(counts) {
  var live = [], i, n = 0, k = 0, top = [], rest = [], used = false, den = 1;
  for (i = 0; i < counts.length; i++) if (counts[i] > 0) live.push(counts[i]);
  for (i = 0; i < live.length; i++) { n += live[i]; if (live[i] > k) k = live[i]; }
  for (i = n; i > k; i--) top.push(i);
  for (i = 0; i < live.length; i++) {
    if (!used && live[i] === k) { used = true; continue; }
    if (live[i] > 1) rest.push(live[i]);
  }
  for (i = 0; i < rest.length; i++) den *= fact(rest[i]);
  return { n: n, k: k, top: top, rest: rest, num: prod(top), den: den, value: prod(top) / den };
}
function letterAt(i) { return String.fromCharCode(65 + i); }
function commas(n) {
  var s = String(Math.abs(n | 0)), i = s.length, out = "";
  while (i > 3) { out = "," + s.slice(i - 3, i) + out; i -= 3; }
  return (n < 0 ? "-" : "") + s.slice(0, i) + out;
}
var SMALLW = ["zero", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine"];
function smallw(n) { return SMALLW[n] || String(n); }
function isBlock(row, group) {
  var p = [], i, j;
  if (!group || !group.length) return false;
  for (i = 0; i < group.length; i++) {
    j = row.indexOf(group[i]);
    if (j < 0) return false;
    p.push(j);
  }
  p.sort(function (a, b) { return a - b; });
  for (i = 1; i < p.length; i++) if (p[i] !== p[0] + i) return false;
  return true;
}
function onEnd(row, fixed, end) {
  var p = row.indexOf(fixed);
  if (p < 0) return false;
  if (end === "first") return p === 0;
  if (end === "last") return p === row.length - 1;
  return p === 0 || p === row.length - 1;
}
function accepts(spec, row) {
  if (!row || row.length !== spec.n) return false;
  if (spec.together && !isBlock(row, spec.group)) return false;
  if (spec.apart && isBlock(row, spec.group)) return false;
  if (spec.fixedOn && !onEnd(row, spec.fixed, spec.end || "either")) return false;
  return true;
}
function nameList(spec) {
  return (spec.group || []).map(function (i) {
    return spec.names && spec.names[i] ? spec.names[i] : letterAt(i);
  });
}
function joinThe(list) {
  var a = list.map(function (s) { return "the " + s; });
  if (a.length <= 1) return a[0] || "";
  if (a.length === 2) return a[0] + " and " + a[1];
  return a.slice(0, -1).join(", ") + " and " + a[a.length - 1];
}
function joinTimes(list) { return (list.length ? list : [1]).join("×"); }
function joinTimesSp(list) { return (list.length ? list : [1]).join(" × "); }
function joinTex(list) { return (list.length ? list : [1]).join("\\times "); }
function densBang(counts, skipOne) {
  var a = [], i;
  for (i = 0; i < counts.length; i++) if (counts[i] > (skipOne ? 1 : 0)) a.push(counts[i] + "!");
  return a;
}
var ENDRULE = "Objects in fixed places, such as at the ends: fill the fixed places first, then arrange the rest.";
var BOOK = "Six different books, including a dictionary and an atlas, are arranged in a row on a shelf. Find the number of arrangements in which (a) the dictionary and the atlas are next to each other, (b) the dictionary and the atlas are not next to each other.";
function lineToTex(line) {
  var m = /^\(([ab])\) /.exec(line || "");
  var body = m ? line.slice(m[0].length) : (line || "");
  body = body.split(" × ").join("\\times ");
  body = body.replace(/(\d),(\d{3})/g, "$1{,}$2");
  return (m ? "\\text{(" + m[1] + ") }" : "") + body;
}
function restrict(spec) {
  spec = spec || {};
  var n = spec.n, group = spec.group || [], g = group.length, i, seen = {}, end = spec.end || "either";
  var together = !!spec.together, apart = !!spec.apart, fixedOn = !!spec.fixedOn, fixed = spec.fixed;
  var total, units, tg, inG, ends, both, value, line, method, coef;
  if (n !== (n | 0) || n < 3 || n > 9) return { ok: false, error: "n is from 3 to 9." };
  if (together && apart) return { ok: false, error: "Together and not together cannot both apply." };
  for (i = 0; i < g; i++) {
    if (group[i] !== (group[i] | 0) || group[i] < 0 || group[i] >= n || seen[group[i]]) return { ok: false, error: "Choose each object in the group once." };
    seen[group[i]] = 1;
  }
  if ((together || apart) && (g < 2 || g > 4)) return { ok: false, error: "The group has 2 to 4 objects." };
  if (fixedOn && (fixed !== (fixed | 0) || fixed < 0 || fixed >= n)) return { ok: false, error: "Choose the token fixed at an end." };
  if (fixedOn && end !== "first" && end !== "last" && end !== "either") return { ok: false, error: "Choose the first end, the last end, or either end." };
  total = fact(n);
  units = n - g + 1;
  tg = g ? fact(units) * fact(g) : 0;
  inG = !!(fixedOn && seen[fixed]);
  ends = fixedOn ? (end === "either" ? 2 : 1) * fact(n - 1) : 0;
  both = 0;
  coef = end === "either" ? "2 × " : "";
  if (fixedOn && (together || apart)) both = inG ? (end === "either" ? 2 : 1) * fact(g - 1) * fact(n - g) : (end === "either" ? 2 : 1) * fact(n - g) * fact(g);
  value = total;
  line = n + "! = " + commas(total);
  method = "The number of arrangements of " + n + " different objects in a line is " + n + "!.";
  if (together && !fixedOn) {
    value = tg;
    line = units + "! × " + g + "! = " + commas(value);
    method = "Treat " + joinThe(nameList(spec)) + " as one unit: " + units + " units in " + units + "! ways, and the " + smallw(g) + " books inside the unit in " + g + "! ways.";
  } else if (apart && !fixedOn) {
    value = total - tg;
    line = n + "! - " + commas(tg) + " = " + commas(value);
    method = g > 2
      ? "This counts arrangements where the group is not all together as one unit (" + n + "! minus the block count): " + commas(total) + " - " + commas(tg) + "."
      : "Total " + n + "! = " + commas(total) + ", so the number not together is " + commas(total) + " - " + commas(tg) + ".";
  } else if (fixedOn && !together && !apart) {
    value = ends;
    line = coef + (n - 1) + "! = " + commas(value);
    method = ENDRULE;
  } else if (fixedOn && together) {
    value = both;
    line = coef + (inG ? (g - 1) + "! × " + (n - g) + "!" : (n - g) + "! × " + g + "!") + " = " + commas(value);
    method = ENDRULE;
  } else if (fixedOn && apart) {
    value = ends - both;
    line = coef + (n - 1) + "! - " + commas(both) + " = " + commas(value);
    method = ENDRULE;
  }
  if (spec.part === "a" || spec.part === "b") line = "(" + spec.part + ") " + line;
  var out = { ok: true, value: value, total: total, together: tg, line: line, method: method, error: "" };
  out.steps = restrictSteps(spec, out);
  if (fixedOn && (together || apart)) out.method = out.steps.join(" ");
  return out;
}
function restrictSteps(spec, model) {
  var n = spec.n, group = spec.group || [], g = group.length, together = !!spec.together, apart = !!spec.apart;
  var fixedOn = !!spec.fixedOn, end = spec.end || "either", inG = !!(fixedOn && group.indexOf(spec.fixed) >= 0);
  var units = n - g + 1, coef = end === "either" ? "2 × " : "", pin = end === "either" ? "either end (2 choices)" : "the " + end + " end";
  var ends = (end === "either" ? 2 : 1) * fact(n - 1);
  var both = inG ? (end === "either" ? 2 : 1) * fact(g - 1) * fact(n - g) : (end === "either" ? 2 : 1) * fact(n - g) * fact(g);
  if (together && !fixedOn) return ["Treat the grouped tokens as 1 unit (" + g + "! internal).", units + " units in " + units + "! ways, so " + units + "! × " + g + "! = " + commas(model.value) + "."];
  if (apart && !fixedOn) return ["Total arrangements n! = " + commas(model.total) + ".", "Not together = total − together = " + commas(model.total) + " − " + commas(model.together) + " = " + commas(model.value) + "."];
  if (fixedOn && !together && !apart) return ["Pin the chosen token at " + pin + ".", "Arrange the rest in (n − 1)! ways: " + coef + (n - 1) + "! = " + commas(model.value) + "."];
  if (together && fixedOn && inG) return ["The chosen token is in the group, so the super-unit sits at " + pin + ".", "Arrange the remaining " + (g - 1) + " token" + ((g - 1) === 1 ? "" : "s") + " inside the unit in " + (g - 1) + "! ways, and the other " + (n - g) + " objects in " + (n - g) + "! ways: " + coef + (g - 1) + "! × " + (n - g) + "! = " + commas(model.value) + "."];
  if (together && fixedOn) return ["Pin the chosen token at " + pin + ", then treat the group as 1 unit.", "Arrange the remaining units in " + (n - g) + "! ways and the group internally in " + g + "! ways: " + coef + (n - g) + "! × " + g + "! = " + commas(model.value) + "."];
  if (apart && fixedOn) return ["Arrangements with the chosen token at " + pin + ": " + coef + (n - 1) + "! = " + commas(ends) + ".", "Subtract those where the group is together: " + commas(ends) + " − " + commas(both) + " = " + commas(model.value) + "."];
  return [];
}
function factTex(n, d) { return "\\dfrac{" + n + "!}{" + d + "!}=" + joinTex(kept(n, d)) + "=" + quot(n, d); }
function factMethod(n, d) {
  return "Cancel the shared " + d + "! from " + n + "! / " + d + "! to leave " + joinTimesSp(kept(n, d)) + " = " + quot(n, d) + ".";
}
function rowTex(counts) {
  var w = work(counts);
  var dens = densBang(counts, true).join("\\times ");
  var s;
  if (!dens) return w.n + "!=" + joinTex(w.top.length ? w.top : [1]) + "=" + w.value;
  s = "\\dfrac{" + w.n + "!}{" + dens + "}";
  if (w.rest.length) s += "=\\dfrac{" + joinTex(w.top) + "}{" + w.rest.map(function (c) { return c + "!"; }).join("\\times ") + "}=\\dfrac{" + w.num + "}{" + w.den + "}=" + w.value;
  else s += "=" + joinTex(w.top.length ? w.top : [1]) + "=" + w.value;
  return s;
}
function rowMethodParts(counts) {
  var n = 0, i, bits = [];
  for (i = 0; i < counts.length; i++) if (counts[i] > 0) n += counts[i];
  for (i = 0; i < counts.length; i++) if (counts[i] > 1) bits.push(counts[i] + "!");
  if (!bits.length) return ["Treat all " + n + " objects as distinct → " + n + "! = " + fact(n) + "."];
  return ["Treat all " + n + " objects as distinct → " + n + "!.", "Divide by swaps within each identical letter: " + n + "! / (" + bits.join(" × ") + ") = " + arrange(counts) + "."];
}
function rowMethod(counts) { return rowMethodParts(counts).join(" "); }
var RPRESETS = [
  { id: "we2a", label: "WE2 (a) Together", aria: "Worked example 2 together", src: "Worked example 2", quote: BOOK, n: 6, group: [0, 1], names: ["dictionary", "atlas"], together: true, apart: false, fixedOn: false, fixed: 0, end: "either", part: "a", mode: "restrict" },
  { id: "we2b", label: "WE2 (b) Not together", aria: "Worked example 2 not together", src: "Worked example 2", quote: BOOK, n: 6, group: [0, 1], names: ["dictionary", "atlas"], together: false, apart: true, fixedOn: false, fixed: 0, end: "either", part: "b", mode: "restrict" },
  { id: "ends", label: "Fixed at either end", aria: "Page rule fixed at an end", src: "Textbook rule", quote: "", n: 6, group: [], names: null, together: false, apart: false, fixedOn: true, fixed: 0, end: "either", part: "", mode: "restrict" }
];
var BEADL = ["R", "B", "G"], BEADN = ["red", "blue", "green"];
var FACT_PRESETS = [
  { id: "fqc1", label: "9! / 7!", aria: "Quick check 1: 9!/7!", src: "S1-5.1-QC1-gen", mode: "fact", fn: 9, fd: 7 },
  { id: "fqc2", label: "10! / 8!", aria: "Quick check 2: 10!/8!", src: "S1-5.1-QC2-gen", mode: "fact", fn: 10, fd: 8 },
  { id: "fqc3", label: "(n+1)! − n!", aria: "Quick check 3: difference n = 6", src: "S1-5.1-QC3-gen", mode: "diff", dn: 6 }
];
var ROW_PRESETS = [
  { id: "pepper", label: "PEPPER", aria: "Worked example 1: PEPPER", src: "Worked example 1", mode: "row", distinct: false, counts: [3, 2, 1], letters: ["P", "E", "R"], names: ["P", "E", "R"] },
  { id: "rqc1", label: "7 distinct", aria: "Quick check 1: 7 distinct", src: "S1-5.2-QC1-gen", mode: "row", distinct: true, bn: 7 },
  { id: "rqc2", label: "3, 2, 2 beads", aria: "Quick check 2: 3, 2, 2 beads", src: "S1-5.2-QC2-gen", mode: "row", distinct: false, counts: [3, 2, 2], letters: BEADL.slice(), names: BEADN.slice() }
];
var PERM_PRESETS = [
  { id: "we3", label: "¹⁰P₃ = 720", aria: "Worked example 3: 10P3 = 720", src: "Worked example 3", mode: "perm", pn: 10, pr: 3 },
  { id: "pqc3", label: "⁸P₃ = 336", aria: "Quick check 3: 8P3 = 336", src: "S1-5.2-QC3-gen", mode: "perm", pn: 8, pr: 3 }
];
var BASE = { fn: 9, fd: 7, dn: 6, bn: 7, pn: 8, pr: 3, counts: [3, 2, 2], distinct: false, letters: BEADL.slice(), names: BEADN.slice() };
var PRESETS = {
  "S1-5.1": { source: "S1-5.1-QC1-gen", mode: "fact", fn: 9, fd: 7, dn: 6, bn: 7, pn: 8, pr: 3, counts: [3, 2, 2], distinct: false, letters: BEADL.slice(), names: BEADN.slice() },
  "S1-5.2": { source: "S1-5.2-QC2-gen", mode: "row", fn: 9, fd: 7, dn: 6, bn: 7, pn: 8, pr: 3, counts: [3, 2, 2], distinct: false, letters: BEADL.slice(), names: BEADN.slice() }
};
var QUESTIONS = {
  "S1-5.1": ["S1-5.1-QC1-gen", "S1-5.1-QC2-gen", "S1-5.1-QC3-gen"],
  "S1-5.2": ["S1-5.2-QC1-gen", "S1-5.2-QC2-gen", "S1-5.2-QC3-gen"]
};
var SHOW = {
  "S1-5.1-QC1-gen": { source: "S1-5.1-QC1-gen", mode: "fact", fn: 9, fd: 7 },
  "S1-5.1-QC2-gen": { source: "S1-5.1-QC2-gen", mode: "fact", fn: 10, fd: 8 },
  "S1-5.1-QC3-gen": { source: "S1-5.1-QC3-gen", mode: "diff", dn: 6 },
  "S1-5.2-QC1-gen": { source: "S1-5.2-QC1-gen", mode: "row", distinct: true, bn: 7 },
  "S1-5.2-QC2-gen": { source: "S1-5.2-QC2-gen", mode: "row", distinct: false, counts: [3, 2, 2], letters: BEADL.slice(), names: BEADN.slice() },
  "S1-5.2-QC3-gen": { source: "S1-5.2-QC3-gen", mode: "perm", pn: 8, pr: 3 }
};
var api = {
  fact: fact, kept: kept, quot: quot, perm: perm, diff: diff, arrange: arrange, work: work, prod: prod,
  questions: QUESTIONS, presets: PRESETS, show: SHOW, base: BASE,
  restrict: restrict, restrictPresets: RPRESETS, commas: commas, accepts: accepts,
  factTex: factTex, factMethod: factMethod, rowTex: rowTex, rowMethod: rowMethod, rowMethodParts: rowMethodParts, lineToTex: lineToTex, restrictSteps: restrictSteps
};
if (!root || !root.document) {
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  return;
}
var el, btn, typeset;
function useCore() {
  var G = root.msGraph;
  el = G.el;
  btn = G.btn;
  typeset = G.typeset;
}
var TIP_BOTH = "Together and not together cannot both apply.";
function shuffleArr(a) {
  var i, j, t;
  for (i = a.length - 1; i > 0; i--) {
    j = Math.floor(Math.random() * (i + 1));
    t = a[i]; a[i] = a[j]; a[j] = t;
  }
  return a;
}
function lexSamples(spec, limit) {
  var out = [], n = spec.n, cur = [], used = [], i;
  for (i = 0; i < n; i++) used.push(false);
  function walk() {
    var j;
    if (out.length >= limit) return;
    if (cur.length === n) { if (accepts(spec, cur)) out.push(cur.slice()); return; }
    for (j = 0; j < n; j++) if (!used[j]) {
      used[j] = true; cur.push(j); walk(); cur.pop(); used[j] = false;
      if (out.length >= limit) return;
    }
  }
  walk();
  return out;
}
function blockRow(ids, group) {
  var g = [], rest = [], i, units = [], row = [];
  for (i = 0; i < ids.length; i++) (group.indexOf(ids[i]) >= 0 ? g : rest).push(ids[i]);
  shuffleArr(g);
  shuffleArr(rest);
  rest.forEach(function (x) { units.push([x]); });
  units.push(g);
  shuffleArr(units);
  units.forEach(function (u) { u.forEach(function (x) { row.push(x); }); });
  return row;
}
function sideOf(end) { return end === "either" ? (Math.random() < 0.5 ? "first" : "last") : end; }
function randomRow(spec) {
  var n = spec.n, i, ids = [], side, row, fixed = spec.fixed, restG, others, block, mid, guard;
  for (i = 0; i < n; i++) ids.push(i);
  if (!spec.together && !spec.apart && !spec.fixedOn) return shuffleArr(ids.slice());
  if (spec.fixedOn && spec.together) {
    side = sideOf(spec.end || "either");
    if ((spec.group || []).indexOf(fixed) >= 0) {
      restG = spec.group.filter(function (x) { return x !== fixed; });
      others = [];
      for (i = 0; i < n; i++) if (i !== fixed && spec.group.indexOf(i) < 0) others.push(i);
      shuffleArr(restG);
      shuffleArr(others);
      block = side === "last" ? restG.concat([fixed]) : [fixed].concat(restG);
      return side === "first" ? block.concat(others) : others.concat(block);
    }
    ids = [];
    for (i = 0; i < n; i++) if (i !== fixed) ids.push(i);
    mid = blockRow(ids, spec.group || []);
    return side === "first" ? [fixed].concat(mid) : mid.concat([fixed]);
  }
  if (spec.fixedOn && spec.apart) {
    for (guard = 0; guard < 400; guard++) {
      side = sideOf(spec.end || "either");
      ids = [];
      for (i = 0; i < n; i++) if (i !== fixed) ids.push(i);
      shuffleArr(ids);
      row = side === "first" ? [fixed].concat(ids) : ids.concat([fixed]);
      if (!isBlock(row, spec.group)) return row;
    }
    return null;
  }
  if (spec.fixedOn) {
    side = sideOf(spec.end || "either");
    ids = [];
    for (i = 0; i < n; i++) if (i !== fixed) ids.push(i);
    shuffleArr(ids);
    return side === "first" ? [fixed].concat(ids) : ids.concat([fixed]);
  }
  if (spec.together) return blockRow(ids, spec.group || []);
  for (guard = 0; guard < 400; guard++) {
    row = shuffleArr(ids.slice());
    if (!isBlock(row, spec.group)) return row;
  }
  return null;
}
function specKey(spec) {
  return [spec.n, (spec.group || []).join("."), spec.together ? 1 : 0, spec.apart ? 1 : 0, spec.fixedOn ? 1 : 0, spec.fixed, spec.end || "either"].join("|");
}
function sectionId(node) {
  var n = node.closest("[data-section]") || node.closest("[data-sec]");
  return n ? (n.getAttribute("data-section") || n.getAttribute("data-sec") || "") : "";
}
function texChunks(list) {
  var out = [], i, src = list.length ? list : [1];
  for (i = 0; i < src.length; i += 4) out.push(src.slice(i, i + 4).join("\\times "));
  return out;
}
function ord(i) { return i === 0 ? "1st" : i === 1 ? "2nd" : i === 2 ? "3rd" : (i + 1) + "th"; }
function mount(host) {
  var sec = sectionId(host);
  var preset = PRESETS[sec] || PRESETS["S1-5.1"];
  var state = {
    mode: preset.mode, fn: preset.fn, fd: preset.fd, dn: preset.dn, bn: preset.bn,
    pn: preset.pn, pr: preset.pr, counts: preset.counts.slice(), distinct: preset.distinct,
    letters: (preset.letters || BEADL).slice(), names: (preset.names || BEADN).slice(),
    order: [], pick: -1, pickIds: [], note: "", source: preset.source, present: false,
    rn: 6, group: [0, 1], rnames: null, together: false, apart: false, fixedOn: false,
    fixed: 0, end: "either", part: "", rid: "", edited: false, plan: [], row: null, sampleAt: 0, skey: "", example: preset
  };
  host.classList.add("ms-ch6");
  var plot = el("div", "ms-ch6-plotcard");
  var stage = el("div", "ms-fact-stage");
  var methodBox = el("ol", "ms-fact-method");
  var note = el("p", "ms-fact-note", "");
  note.setAttribute("aria-live", "polite");
  var formula = el("div", "ms-ch6-formula");
  formula.setAttribute("aria-live", "polite");
  plot.appendChild(stage);
  plot.appendChild(methodBox);
  plot.appendChild(note);
  plot.appendChild(formula);
  var card = el("div", "ms-ch6-card");
  card.appendChild(el("p", "ms-ch6-h", "Factorials and arrangements"));
  var modeBox = el("div", "ms-fact-modes");
  modeBox.setAttribute("role", "tablist");
  modeBox.setAttribute("aria-label", "Widget tab");
  var modeBtns = {};
  [["fact", "n! / d!", "Factorials (n!/d!)"], ["row", "Row", "Row & Repeats"], ["perm", "Slots", "Slots (\u207FP\u1D63)"], ["restrict", "Restrict", "Restrictions"]].forEach(function (pair) {
    var b = btn("", pair[1], function () { goTab(pair[0]); });
    b.setAttribute("aria-label", pair[2]);
    modeBox.appendChild(b);
    modeBtns[pair[0]] = b;
  });
  var subSeg = el("div", "ms-ch6-seg");
  subSeg.setAttribute("role", "group");
  subSeg.setAttribute("aria-label", "Variant");
  var subA = btn("", "Quotient", function () {
    state.note = "";
    if (tabOf() === "row") { state.distinct = false; state.order = buildOrder(); }
    else state.mode = "fact";
    touch(true);
  });
  var subB = btn("", "Difference", function () {
    state.note = "";
    if (tabOf() === "row") { state.distinct = true; state.pick = -1; state.order = buildOrder(); }
    else state.mode = "diff";
    touch(true);
  });
  subSeg.appendChild(subA);
  subSeg.appendChild(subB);
  var presets = el("div", "ms-fact-presets");
  presets.setAttribute("role", "group");
  presets.setAttribute("aria-label", "Examples");
  var presetBtns = {};
  var quote = el("p", "ms-fact-quote", "");
  var edit = el("div", "ms-fact-edit");
  var steps = el("div", "ms-fact-steps");
  function addStep(key, label, aria, get, set, lo, hi) {
    var row = el("div", "ms-fact-step");
    row.setAttribute("data-stepper", key);
    var lab = el("span", "ms-fact-lab", label);
    var down = btn("", "−", function () {
      var v = get();
      if (v <= lo()) return;
      state.note = "";
      set(v - 1);
    });
    var val = el("span", "ms-fact-val", "");
    var up = btn("", "+", function () {
      var v = get();
      if (v >= hi()) return;
      state.note = "";
      set(v + 1);
    });
    down.setAttribute("aria-label", "Decrease " + aria);
    up.setAttribute("aria-label", "Increase " + aria);
    row.appendChild(lab);
    row.appendChild(down);
    row.appendChild(val);
    row.appendChild(up);
    steps.appendChild(row);
    return function (labText, ariaText) {
      var v = get();
      if (labText) lab.textContent = labText;
      if (ariaText) {
        down.setAttribute("aria-label", "Decrease " + ariaText);
        up.setAttribute("aria-label", "Increase " + ariaText);
      }
      val.textContent = String(v);
      down.disabled = v <= lo();
      up.disabled = v >= hi();
      row.hidden = false;
    };
  }
  var sync = {
    fn: addStep("n", "n", "n", function () { return state.fn; }, function (v) { state.fn = v; if (state.fd > v) state.fd = v; touch(true); }, function () { return 1; }, function () { return 12; }),
    fd: addStep("d", "d", "d", function () { return state.fd; }, function (v) { state.fd = v; touch(true); }, function () { return 0; }, function () { return state.fn; }),
    dn: addStep("dn", "n", "n in the difference", function () { return state.dn; }, function (v) { state.dn = v; touch(true); }, function () { return 2; }, function () { return 10; }),
    bn: addStep("bn", "n objects", "n, distinct objects", function () { return state.bn; }, function (v) { state.bn = v; state.order = buildOrder(); touch(true); }, function () { return 2; }, function () { return 9; }),
    pn: addStep("pn", "n", "n", function () { return state.pn; }, function (v) { state.pn = v; if (state.pr > v) state.pr = v; buildPick(); touch(true); }, function () { return 2; }, function () { return 12; }),
    pr: addStep("pr", "r", "r", function () { return state.pr; }, function (v) { state.pr = v; touch(true); }, function () { return 1; }, function () { return state.pn; })
  };
  [0, 1, 2].forEach(function (i) {
    sync["c" + i] = addStep("c" + i, "group", "group", function () { return state.counts[i]; }, function (v) {
      var next = state.counts.slice(), sum, k;
      next[i] = v;
      sum = 0;
      for (k = 0; k < next.length; k++) sum += next[k];
      if (sum > 9 || sum < 2) return;
      state.counts = next;
      state.pick = -1;
      state.order = buildOrder();
      touch(true);
    }, function () {
      var o = 0;
      state.counts.forEach(function (c, k) { if (k !== i) o += c; });
      return Math.max(0, 2 - o);
    }, function () {
      var o = 0;
      state.counts.forEach(function (c, k) { if (k !== i) o += c; });
      return 9 - o;
    });
  });
  var nStep = el("div", "ms-fact-step");
  var nLab = el("span", "ms-fact-lab", "Objects n");
  var nDown = btn("", "−", function () { if (state.rn <= 3) return; setN(state.rn - 1); });
  var nVal = el("span", "ms-fact-val", "6");
  var nUp = btn("", "+", function () { if (state.rn >= 9) return; setN(state.rn + 1); });
  nDown.setAttribute("aria-label", "Decrease the number of objects");
  nUp.setAttribute("aria-label", "Increase the number of objects");
  nStep.appendChild(nLab);
  nStep.appendChild(nDown);
  nStep.appendChild(nVal);
  nStep.appendChild(nUp);
  var groupLab = el("p", "ms-fact-labline", "Group");
  var groupBox = el("div", "ms-fact-tokens");
  var chipRow = el("div", "ms-fact-chipsel");
  chipRow.setAttribute("role", "group");
  chipRow.setAttribute("aria-label", "Restriction");
  var togetherBtn = btn("", "Together", function () { if (state.apart) return; state.together = !state.together; touch(true); });
  var apartBtn = btn("", "Not together", function () { if (state.together) return; state.apart = !state.apart; touch(true); });
  var endBtn = btn("", "Fixed at an end", function () { state.fixedOn = !state.fixedOn; touch(true); });
  togetherBtn.setAttribute("aria-label", "Together");
  apartBtn.setAttribute("aria-label", "Not together");
  endBtn.setAttribute("aria-label", "Fixed at an end");
  chipRow.appendChild(togetherBtn);
  chipRow.appendChild(apartBtn);
  chipRow.appendChild(endBtn);
  var endOps = el("div", "ms-fact-endops");
  var fixLab = el("p", "ms-fact-labline", "Fixed token");
  var fixBox = el("div", "ms-fact-tokens");
  var endSeg = el("div", "ms-ch6-seg");
  endSeg.setAttribute("role", "group");
  endSeg.setAttribute("aria-label", "Which end");
  var endBtns = {};
  [["first", "First", "First end"], ["last", "Last", "Last end"], ["either", "Either", "Either end"]].forEach(function (pair) {
    var b = btn("", pair[1], function () { state.end = pair[0]; touch(true); });
    b.setAttribute("aria-label", pair[2]);
    endSeg.appendChild(b);
    endBtns[pair[0]] = b;
  });
  endOps.appendChild(fixLab);
  endOps.appendChild(fixBox);
  endOps.appendChild(endSeg);
  var err = el("p", "ms-ch6-err", "");
  err.setAttribute("aria-live", "polite");
  var restrictEdit = el("div", "ms-fact-redit");
  restrictEdit.appendChild(nStep);
  restrictEdit.appendChild(groupLab);
  restrictEdit.appendChild(groupBox);
  restrictEdit.appendChild(chipRow);
  restrictEdit.appendChild(endOps);
  restrictEdit.appendChild(err);
  edit.appendChild(subSeg);
  edit.appendChild(steps);
  edit.appendChild(restrictEdit);
  var actions = el("div", "ms-fact-actions");
  var shuffleBtn = btn("", "Shuffle arrangement", function () { doShuffle(); });
  shuffleBtn.setAttribute("aria-label", "Shuffle arrangement");
  var resetEx = btn("ms-fact-resetex", "Reset to example", function () { applySpec(state.example || preset); });
  resetEx.setAttribute("aria-label", "Reset to example");
  actions.appendChild(shuffleBtn);
  actions.appendChild(resetEx);
  card.appendChild(modeBox);
  card.appendChild(presets);
  card.appendChild(quote);
  card.appendChild(edit);
  card.appendChild(actions);
  host.appendChild(plot);
  host.appendChild(card);
  var qs = el("details", "ms-fact-qs");
  host.appendChild(qs);
  function tabOf() {
    if (state.mode === "restrict") return "restrict";
    if (state.mode === "perm") return "perm";
    if (state.mode === "row") return "row";
    return "fact";
  }
  function tabList() {
    var t = tabOf();
    return t === "restrict" ? RPRESETS : t === "perm" ? PERM_PRESETS : t === "row" ? ROW_PRESETS : FACT_PRESETS;
  }
  function goTab(tab) {
    state.note = "";
    state.pick = -1;
    if (tab === "restrict") {
      if (!state.rid) applySpec(RPRESETS[0]);
      else { state.mode = "restrict"; render(); }
      return;
    }
    if (tab === "perm") { if (state.mode !== "perm") { state.mode = "perm"; buildPick(); } }
    else if (tab === "row") { if (state.mode !== "row") { state.mode = "row"; state.order = buildOrder(); } }
    else if (state.mode !== "fact" && state.mode !== "diff") state.mode = "fact";
    render();
  }
  function findPreset(id) {
    var i, lists = [RPRESETS, FACT_PRESETS, ROW_PRESETS, PERM_PRESETS];
    for (i = 0; i < lists.length; i++) {
      var hit = lists[i].filter(function (p) { return p.id === id; })[0];
      if (hit) return hit;
    }
    return null;
  }
  function stateSpec() {
    return {
      n: state.rn, group: state.group.slice(), names: state.rnames,
      together: state.together, apart: state.apart, fixedOn: state.fixedOn,
      fixed: state.fixed, end: state.end, part: state.edited ? "" : state.part
    };
  }
  function setN(v) {
    state.rn = v;
    state.group = state.group.filter(function (i) { return i < v; });
    if (state.fixed >= v) state.fixed = v - 1;
    touch(true);
  }
  function touch(mark) {
    if (mark) state.edited = true;
    render();
  }
  function paintPresets() {
    presets.textContent = "";
    presetBtns = {};
    tabList().forEach(function (p) {
      var wrap = el("div", "ms-fact-pre");
      var b = btn("", p.label, function () { applySpec(p); });
      b.setAttribute("aria-label", p.aria);
      wrap.appendChild(b);
      wrap.appendChild(el("span", "ms-fact-src", "Source: " + p.src));
      presets.appendChild(wrap);
      presetBtns[p.id] = b;
    });
  }
  function legendText(spec) {
    var bits = [], i, name;
    if (!spec.names) return "";
    for (i = 0; i < spec.n; i++) {
      name = spec.names[i];
      if (name && name !== letterAt(i)) bits.push(letterAt(i) + " " + name);
    }
    return bits.join(" · ");
  }
  function tokenFace(id, spec) {
    var name = spec && spec.names && spec.names[id];
    if (!name) return letterAt(id);
    if (name === "dictionary") return "Dic";
    if (name === "atlas") return "Atl";
    return letterAt(id);
  }
  function barSvg(frac, cls) {
    var svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
    var bg = document.createElementNS("http://www.w3.org/2000/svg", "rect");
    var fg = document.createElementNS("http://www.w3.org/2000/svg", "rect");
    var w = Math.max(0, Math.min(100, Math.round((frac || 0) * 100)));
    svg.setAttribute("class", "ms-fact-bar-svg" + (cls ? " " + cls : ""));
    svg.setAttribute("viewBox", "0 0 100 10");
    svg.setAttribute("aria-hidden", "true");
    bg.setAttribute("x", "0"); bg.setAttribute("y", "0"); bg.setAttribute("width", "100"); bg.setAttribute("height", "10"); bg.setAttribute("rx", "2"); bg.setAttribute("fill", "#e5e7eb");
    fg.setAttribute("x", "0"); fg.setAttribute("y", "0"); fg.setAttribute("width", String(w)); fg.setAttribute("height", "10"); fg.setAttribute("rx", "2"); fg.setAttribute("fill", cls === "ms-fact-bar-tog" ? "#7c3aed" : cls === "ms-fact-bar-not" ? "#2563eb" : "#0f766e");
    svg.appendChild(bg);
    svg.appendChild(fg);
    return svg;
  }
  function barRow(label, value, frac, cls) {
    var row = el("div", "ms-fact-cmp-row");
    row.appendChild(el("span", "ms-fact-cmp-k", label));
    row.appendChild(barSvg(frac, cls));
    row.appendChild(el("span", "ms-fact-cmp-v", commas(value)));
    return row;
  }
  function paintRestrict(model) {
    var spec = stateSpec(), row, box, wrap, i, id, face, start, leg, cmp, at, pin, slot;
    if (!model || !model.ok) return;
    if (state.plan.length) {
      at = state.sampleAt % state.plan.length;
      state.sampleAt = at;
      row = state.plan[at];
    } else row = state.row;
    if (spec.fixedOn) {
      pin = el("div", "ms-fact-pins");
      for (i = 0; i < spec.n; i++) {
        slot = el("span", "ms-fact-pin" + ((i === 0 && spec.end !== "last") || (i === spec.n - 1 && spec.end !== "first") ? " ms-fact-pinon" : ""), i === 0 ? "first" : i === spec.n - 1 ? "last" : "·");
        pin.appendChild(slot);
      }
      stage.appendChild(pin);
    }
    if (!row) stage.appendChild(el("p", "ms-fact-sample", "No arrangement"));
    else {
      box = el("div", "ms-fact-row ms-fact-deal");
      box.setAttribute("role", "img");
      box.setAttribute("aria-label", row.map(function (x) { return tokenFace(x, spec); }).join(" "));
      start = -1;
      if (spec.together && isBlock(row, spec.group)) {
        start = row.length;
        spec.group.forEach(function (g) { var p = row.indexOf(g); if (p < start) start = p; });
      }
      wrap = null;
      for (i = 0; i < row.length; i++) {
        id = row[i];
        face = el("span", "ms-fact-token ms-fact-d" + (id % 10), tokenFace(id, spec));
        if (spec.names && spec.names[id]) face.setAttribute("aria-label", spec.names[id]);
        if (spec.group.indexOf(id) >= 0) face.classList.add("ms-fact-on");
        if (spec.fixedOn && id === spec.fixed) face.classList.add("ms-fact-end");
        if (start >= 0 && i === start) {
          wrap = el("span", "ms-fact-unit");
          wrap.appendChild(el("span", "ms-fact-unitlab", "1 unit (" + spec.group.length + "! internal)"));
          wrap.appendChild(el("span", "ms-fact-unittok"));
          box.appendChild(wrap);
        }
        if (wrap && i >= start && i < start + spec.group.length) wrap.lastChild.appendChild(face);
        else box.appendChild(face);
      }
      stage.appendChild(box);
      leg = legendText(spec);
      var meta = el("p", "ms-fact-legendline", "");
      var sampleOn = model.value > 0 && model.value <= 720 && state.plan.length;
      if (leg) meta.appendChild(root.document.createTextNode(leg + (sampleOn ? " · " : "")));
      if (sampleOn) meta.appendChild(el("span", "ms-fact-sample", "sample " + (state.sampleAt + 1) + " of " + model.value));
      if (leg || sampleOn) stage.appendChild(meta);
    }
    cmp = el("div", "ms-fact-cmp");
    cmp.setAttribute("role", "img");
    cmp.setAttribute("aria-label", "Total " + commas(model.total) + ", restricted " + commas(model.value));
    cmp.appendChild(barRow("Total n!", model.total, 1, ""));
    if (spec.apart && !spec.fixedOn) {
      cmp.appendChild(barRow("Together", model.together, model.total ? model.together / model.total : 0, "ms-fact-bar-tog"));
      cmp.appendChild(barRow("Not together", model.value, model.total ? model.value / model.total : 0, "ms-fact-bar-not"));
    } else cmp.appendChild(barRow(spec.together && !spec.fixedOn ? "Together" : "Restricted", model.value, model.total ? model.value / model.total : 0, spec.together ? "ms-fact-bar-tog" : "ms-fact-bar-not"));
    stage.appendChild(cmp);
    if (row) host.setAttribute("data-row", row.map(function (x) { return tokenFace(x, spec); }).join(""));
    else host.removeAttribute("data-row");
  }
  function fillTokens(box, mode) {
    var i, b, on;
    box.textContent = "";
    for (i = 0; i < state.rn; i++) {
      on = mode === "group" ? state.group.indexOf(i) >= 0 : state.fixed === i;
      b = btn("ms-fact-token ms-fact-d" + (i % 10) + (on ? " ms-fact-on" : ""), letterAt(i), (function (k) {
        return function () {
          var at;
          if (mode === "group") {
            at = state.group.indexOf(k);
            if (at >= 0) {
              if (state.group.length <= 2 && (state.together || state.apart)) return;
              state.group.splice(at, 1);
            } else {
              if (state.group.length >= 4) return;
              state.group.push(k);
            }
            state.group.sort(function (a, c) { return a - c; });
          } else state.fixed = k;
          touch(true);
        };
      })(i));
      b.setAttribute("aria-pressed", on ? "true" : "false");
      b.setAttribute("aria-label", (state.rnames && state.rnames[i] ? state.rnames[i] : "Object " + letterAt(i)) + (mode === "group" ? ", group" : ", fixed at an end"));
      box.appendChild(b);
    }
  }
  function syncRestrict(model) {
    var spec, key, next;
    nVal.textContent = String(state.rn);
    nDown.disabled = state.rn <= 3;
    nUp.disabled = state.rn >= 9;
    groupLab.textContent = "Special group g = " + state.group.length + " (tap to toggle)";
    fillTokens(groupBox, "group");
    fillTokens(fixBox, "fixed");
    togetherBtn.setAttribute("aria-pressed", state.together ? "true" : "false");
    apartBtn.setAttribute("aria-pressed", state.apart ? "true" : "false");
    endBtn.setAttribute("aria-pressed", state.fixedOn ? "true" : "false");
    togetherBtn.disabled = !!state.apart;
    apartBtn.disabled = !!state.together;
    if (state.apart) togetherBtn.title = TIP_BOTH;
    else togetherBtn.removeAttribute("title");
    if (state.together) apartBtn.title = TIP_BOTH;
    else apartBtn.removeAttribute("title");
    endOps.hidden = !state.fixedOn;
    Object.keys(endBtns).forEach(function (k) { endBtns[k].setAttribute("aria-pressed", state.end === k ? "true" : "false"); });
    quote.hidden = !(state.rid && !state.edited && findPreset(state.rid) && findPreset(state.rid).quote);
    quote.textContent = quote.hidden ? "" : findPreset(state.rid).quote;
    err.textContent = model && !model.ok ? model.error : "";
    if (!model || !model.ok) {
      state.skey = "";
      state.plan = [];
      state.row = null;
      host.removeAttribute("data-row");
      return;
    }
    spec = stateSpec();
    key = specKey(spec);
    if (key !== state.skey) {
      state.skey = key;
      state.sampleAt = 0;
      state.plan = [];
      state.row = null;
      if (model.value > 0 && model.value <= 720 && state.rn <= 7) state.plan = lexSamples(spec, model.value);
      else if (model.value > 0 && model.value <= 720) {
        while (state.plan.length < Math.min(12, model.value)) {
          next = randomRow(spec);
          if (!next) break;
          state.plan.push(next);
        }
      } else if (model.value > 720) state.row = randomRow(spec);
    }
  }
  function buildOrder() {
    var o = [], i, k;
    if (state.mode === "row" && state.distinct) { for (i = 0; i < state.bn; i++) o.push(i); return o; }
    if (state.mode !== "row") return state.order.slice();
    for (i = 0; i < state.counts.length; i++) for (k = 0; k < state.counts[i]; k++) o.push(i);
    return o;
  }
  function buildPick() {
    var a = [], i;
    for (i = 0; i < state.pn; i++) a.push(i);
    state.pickIds = shuffleArr(a);
  }
  function answer() {
    if (state.mode === "restrict") return state.model && state.model.ok ? state.model.value : 0;
    if (state.mode === "fact") return quot(state.fn, state.fd);
    if (state.mode === "diff") return diff(state.dn);
    if (state.mode === "perm") return perm(state.pn, state.pr);
    if (state.distinct) return fact(state.bn);
    return arrange(state.counts);
  }
  function chain() {
    var w, dens, seq, i;
    if (state.mode === "restrict") return state.model && state.model.ok ? state.model.line : "";
    if (state.mode === "fact") return state.fn + "!/" + state.fd + "!=" + joinTimes(kept(state.fn, state.fd)) + "=" + quot(state.fn, state.fd);
    if (state.mode === "diff") return "(" + (state.dn + 1) + "!-" + state.dn + "!)/" + (state.dn - 1) + "!=" + state.dn + "×" + state.dn + "=" + diff(state.dn);
    if (state.mode === "perm") {
      seq = [];
      for (i = 0; i < state.pr; i++) seq.push(state.pn - i);
      return state.pn + "!/" + (state.pn - state.pr) + "!=" + joinTimes(seq) + "=" + perm(state.pn, state.pr);
    }
    if (state.distinct) return state.bn + "!=" + fact(state.bn);
    w = work(state.counts);
    dens = densBang(state.counts, true).join("");
    var mid = joinTimes(w.top);
    if (!dens) return w.n + "!=" + mid + "=" + w.value;
    if (w.rest.length) mid += "/(" + w.rest.map(function (c) { return c + "!"; }).join("×") + ")=" + w.num + "/" + w.den;
    return w.n + "!/(" + dens + ")=" + mid + "=" + w.value;
  }
  function lines() {
    var L = [], ans = String(answer()), w, seq, i;
    if (state.mode === "restrict") return state.model && state.model.ok ? [lineToTex(state.model.line)] : [];
    if (state.mode === "fact") {
      L.push("\\dfrac{" + state.fn + "!}{" + state.fd + "!}");
      texChunks(kept(state.fn, state.fd)).forEach(function (p, i) { L.push((i ? "\\times " : "=") + p); });
      L.push("=" + ans);
    } else if (state.mode === "diff") {
      L.push("\\dfrac{" + (state.dn + 1) + "!-" + state.dn + "!}{" + (state.dn - 1) + "!}");
      L.push("=" + state.dn + "\\times " + state.dn);
      L.push("=" + ans);
    } else if (state.mode === "perm") {
      seq = [];
      for (i = 0; i < state.pr; i++) seq.push(state.pn - i);
      L.push("{}^{" + state.pn + "}P_{" + state.pr + "}=\\dfrac{" + state.pn + "!}{" + (state.pn - state.pr) + "!}");
      texChunks(seq).forEach(function (p, i) { L.push((i ? "\\times " : "=") + p); });
      L.push("=" + ans);
    } else if (state.distinct) {
      L.push(state.bn + "!");
      texChunks(down(state.bn)).forEach(function (p, i) { L.push((i ? "\\times " : "=") + p); });
      L.push("=" + ans);
    } else rowTex(state.counts).split("=").forEach(function (p, i) { L.push((i ? "=" : "") + p); });
    return L;
  }
  function setFormula(list, plain, workText) {
    formula.setAttribute("data-plain", plain);
    formula.setAttribute("data-work", workText);
    var src = list.join("\n");
    if (formula._src === src) return;
    formula._src = src;
    formula.textContent = "";
    list.forEach(function (line) {
      var s = el("span", "ms-fact-line");
      s.textContent = "\\(" + line + "\\)";
      formula.appendChild(s);
    });
    if (list.length) typeset(formula);
  }
  function pill(text, cut) {
    return el("span", "ms-fact-pill" + (cut ? " ms-fact-cut" : " ms-fact-keep"), String(text));
  }
  function addPills(parent, facs, cut) {
    facs.forEach(function (v, i) {
      if (i) parent.appendChild(el("span", "ms-fact-op", "×"));
      parent.appendChild(pill(v, cut(v)));
    });
  }
  function addChips(parent, facs, cut) {
    facs.forEach(function (v, i) {
      if (i) parent.appendChild(el("span", "ms-fact-op", "×"));
      parent.appendChild(el("span", (cut(v) ? "ms-fact-chip ms-fact-cut" : "ms-fact-chip"), String(v)));
    });
  }
  function paintQuot() {
    var box = el("div", "ms-fact-frac");
    var top = el("div", "ms-fact-chips");
    addPills(top, down(state.fn), function (v) { return v <= state.fd; });
    var bot = el("div", "ms-fact-chips");
    if (!state.fd) bot.appendChild(pill("1", true));
    else addPills(bot, down(state.fd), function () { return true; });
    box.appendChild(top);
    box.appendChild(el("div", "ms-fact-bar"));
    box.appendChild(bot);
    stage.appendChild(box);
    stage.appendChild(el("p", "ms-fact-eqline", joinTimesSp(kept(state.fn, state.fd)) + " = " + commas(quot(state.fn, state.fd))));
  }
  function term(facs, cut) {
    var t = el("span", "ms-fact-term");
    addChips(t, facs, cut);
    return t;
  }
  function paintDiff() {
    var n = state.dn;
    var box = el("div", "ms-fact-frac");
    var top = el("div", "ms-fact-terms");
    top.appendChild(term(down(n + 1), function (v) { return v <= n - 1; }));
    top.appendChild(el("span", "ms-fact-op", "−"));
    top.appendChild(term(down(n), function (v) { return v <= n - 1; }));
    var bot = el("div", "ms-fact-terms");
    bot.appendChild(term(down(Math.max(n - 1, 1)), function () { return true; }));
    box.appendChild(top);
    box.appendChild(el("div", "ms-fact-bar"));
    box.appendChild(bot);
    stage.appendChild(box);
    stage.appendChild(el("p", "ms-fact-eqline", n + " × " + n + " = " + commas(diff(n))));
  }
  function paintTiles() {
    var tiles = el("div", "ms-fact-tiles");
    var letters = state.letters || BEADL;
    state.order.forEach(function (id, i) {
      var rep = !state.distinct && state.counts[id] > 1;
      var cls = "ms-fact-tile " + (state.distinct ? "ms-fact-d" + (id % 10) : "ms-fact-c" + id);
      if (rep) cls += " ms-fact-rep";
      if (state.pick === i) cls += " ms-fact-on";
      var b = btn(cls, state.distinct ? String(id + 1) : letters[id], function () { onTile(i); });
      b.setAttribute("aria-label", state.distinct ? "Object " + (id + 1) : (state.names[id] || letters[id]) + " tile");
      b.setAttribute("aria-pressed", state.pick === i ? "true" : "false");
      tiles.appendChild(b);
    });
    stage.appendChild(tiles);
    if (state.distinct) return;
    var w = work(state.counts);
    var box = el("div", "ms-fact-frac");
    var top = el("div", "ms-fact-terms");
    top.appendChild(term(w.top.length ? w.top : [1], function () { return false; }));
    box.appendChild(top);
    if (w.rest.length) {
      var bot = el("div", "ms-fact-terms");
      var bangs = el("span", "ms-fact-term");
      w.rest.forEach(function (c, i) {
        if (i) bangs.appendChild(el("span", "ms-fact-op", "×"));
        bangs.appendChild(el("span", "ms-fact-chip", c + "!"));
      });
      bot.appendChild(bangs);
      box.appendChild(el("div", "ms-fact-bar"));
      box.appendChild(bot);
    }
    stage.appendChild(box);
  }
  function paintPerm() {
    var row = el("div", "ms-fact-slots");
    var i, slot, seq = [], ids, chosen, rest, pool, face;
    for (i = 0; i < state.pr; i++) {
      seq.push(state.pn - i);
      slot = el("div", "ms-fact-slot");
      slot.appendChild(el("span", "ms-fact-choice", String(state.pn - i)));
      slot.appendChild(el("span", "ms-fact-place", ord(i)));
      row.appendChild(slot);
      if (i < state.pr - 1) row.appendChild(el("span", "ms-fact-op", "×"));
    }
    var eq = el("span", "ms-fact-eqpair");
    eq.appendChild(el("span", "ms-fact-op", "="));
    eq.appendChild(el("span", "ms-fact-ans", commas(perm(state.pn, state.pr))));
    row.appendChild(eq);
    stage.appendChild(row);
    ids = state.pickIds.length === state.pn ? state.pickIds : (buildPick(), state.pickIds);
    chosen = ids.slice(0, state.pr);
    rest = ids.slice(state.pr);
    pool = el("div", "ms-fact-tiles");
    chosen.forEach(function (id, k) {
      face = el("span", "ms-fact-tile ms-fact-d" + (id % 10) + " ms-fact-on", String(id + 1));
      face.setAttribute("aria-label", "Chosen in slot " + ord(k));
      pool.appendChild(face);
    });
    rest.forEach(function (id) {
      face = el("span", "ms-fact-tile ms-fact-d" + (id % 10) + " ms-fact-idle", String(id + 1));
      face.setAttribute("aria-label", "Unused object " + (id + 1));
      pool.appendChild(face);
    });
    stage.appendChild(pool);
  }
  function onTile(i) {
    if (state.pick < 0) { state.pick = i; state.note = ""; render(); return; }
    if (state.pick === i) { state.pick = -1; state.note = ""; render(); return; }
    var before = state.order.join(",");
    var t = state.order[state.pick];
    state.order[state.pick] = state.order[i];
    state.order[i] = t;
    state.note = before === state.order.join(",") ? "Same arrangement: those tiles are identical." : "New arrangement.";
    state.pick = -1;
    render();
  }
  function doShuffle() {
    var before, a, i, j, t, spec, next;
    if (state.mode === "restrict") {
      if (state.plan.length) state.sampleAt = (state.sampleAt + 1) % state.plan.length;
      else if (state.model && state.model.ok && state.model.value > 720) {
        spec = stateSpec();
        next = randomRow(spec);
        if (next) state.row = next;
      }
      render();
      return;
    }
    if (state.mode === "perm") { buildPick(); state.note = "New sample of r from n."; render(); return; }
    before = state.order.join(",");
    a = state.order;
    for (i = a.length - 1; i > 0; i--) {
      j = Math.floor(Math.random() * (i + 1));
      t = a[i]; a[i] = a[j]; a[j] = t;
    }
    state.note = before === a.join(",") ? "Same arrangement: those tiles are identical." : "New arrangement.";
    state.pick = -1;
    render();
  }
  function methodLines() {
    var n, bits, seq, i, units, g;
    if (state.mode === "fact") return [factMethod(state.fn, state.fd)];
    if (state.mode === "diff") return ["(n+1)! − n! = n × n!, so [(n+1)! − n!] / (n−1)! = n × n = n².", "Here n = " + state.dn + ", so " + (state.dn + 1) + "! − " + state.dn + "! over " + (state.dn - 1) + "! is " + state.dn + " × " + state.dn + " = " + diff(state.dn) + "."];
    if (state.mode === "perm") {
      seq = [];
      for (i = 0; i < state.pr; i++) seq.push(state.pn - i);
      return ["Fill r slots: " + joinTimesSp(seq) + ".", "That product is n! / (n − r)! = " + state.pn + "! / " + (state.pn - state.pr) + "! = " + commas(perm(state.pn, state.pr)) + "."];
    }
    if (state.mode === "row") {
      if (state.distinct) {
        bits = [];
        for (i = 0; i < state.bn; i++) bits.push(1);
        return rowMethodParts(bits);
      }
      return rowMethodParts(state.counts);
    }
    if (state.model && state.model.ok && state.model.steps && state.model.steps.length) return state.model.steps;
    return [];
  }
  function presetPressed(p) {
    if (state.edited) return false;
    if (p.mode && p.mode !== state.mode) return false;
    if (p.id && p.id === state.rid && state.mode === "restrict") return true;
    if (state.mode === "fact") return p.fn === state.fn && p.fd === state.fd;
    if (state.mode === "diff") return p.dn === state.dn;
    if (state.mode === "perm") return p.pn === state.pn && p.pr === state.pr;
    if (state.mode === "row" && p.distinct) return state.distinct && p.bn === state.bn;
    if (state.mode === "row") return !state.distinct && p.counts && p.counts.join() === state.counts.join();
    return false;
  }
  function render() {
    var on = state.mode === "restrict", model = on ? restrict(stateSpec()) : null, tab = tabOf(), shuf;
    state.model = model;
    if (state.mode === "row" && state.order.length !== (state.distinct ? state.bn : state.counts[0] + state.counts[1] + state.counts[2])) state.order = buildOrder();
    if (state.mode === "perm" && state.pickIds.length !== state.pn) buildPick();
    host.setAttribute("data-source", state.source || "");
    host.setAttribute("data-mode", state.mode);
    host.setAttribute("data-present", state.present ? "1" : "0");
    host.setAttribute("data-edited", state.edited ? "1" : "0");
    Object.keys(modeBtns).forEach(function (k) { modeBtns[k].setAttribute("aria-pressed", tab === k ? "true" : "false"); });
    paintPresets();
    Object.keys(presetBtns).forEach(function (id) {
      var p = findPreset(id);
      presetBtns[id].setAttribute("aria-pressed", p && presetPressed(p) ? "true" : "false");
    });
    resetEx.hidden = !state.edited;
    shuf = on ? "Shuffle valid arrangement" : state.mode === "perm" ? "Shuffle sample" : "Shuffle arrangement";
    shuffleBtn.hidden = tab === "fact";
    shuffleBtn.textContent = shuf;
    shuffleBtn.setAttribute("aria-label", shuf);
    restrictEdit.hidden = !on;
    steps.hidden = on;
    if (on || state.mode === "perm") subSeg.hidden = true;
    else if (state.mode === "row") {
      subSeg.hidden = false;
      subA.textContent = "Repeated";
      subB.textContent = "Distinct";
      subA.setAttribute("aria-label", "Repeated objects");
      subB.setAttribute("aria-label", "All distinct");
      subA.setAttribute("aria-pressed", state.distinct ? "false" : "true");
      subB.setAttribute("aria-pressed", state.distinct ? "true" : "false");
    } else {
      subSeg.hidden = false;
      subA.textContent = "Quotient n!/d!";
      subB.textContent = "Difference";
      subA.setAttribute("aria-label", "Quotient");
      subB.setAttribute("aria-label", "Difference");
      subA.setAttribute("aria-pressed", state.mode === "fact" ? "true" : "false");
      subB.setAttribute("aria-pressed", state.mode === "diff" ? "true" : "false");
    }
    [].forEach.call(steps.children, function (row) { row.hidden = true; });
    if (on) syncRestrict(model);
    else if (state.mode === "fact") { sync.fn(); sync.fd(); }
    else if (state.mode === "diff") sync.dn();
    else if (state.mode === "perm") { sync.pn(); sync.pr(); }
    else if (state.distinct) sync.bn();
    else {
      sync.c0(state.letters[0] || "A", "the number of " + (state.names[0] || "A"));
      sync.c1(state.letters[1] || "B", "the number of " + (state.names[1] || "B"));
      sync.c2(state.letters[2] || "C", "the number of " + (state.names[2] || "C"));
    }
    if (!on) { quote.hidden = true; quote.textContent = ""; }
    stage.textContent = "";
    if (on) {
      paintRestrict(model);
      if (model && model.ok) {
        host.setAttribute("data-restrict", String(model.value));
        host.setAttribute("data-line", model.line);
      } else {
        host.removeAttribute("data-restrict");
        host.removeAttribute("data-line");
      }
    } else {
      host.removeAttribute("data-restrict");
      host.removeAttribute("data-line");
      host.removeAttribute("data-row");
      if (state.mode === "row") paintTiles();
      else if (state.mode === "perm") paintPerm();
      else if (state.mode === "diff") paintDiff();
      else paintQuot();
    }
    methodBox.textContent = "";
    methodLines().forEach(function (line) { methodBox.appendChild(el("li", "", line)); });
    methodBox.hidden = !methodBox.childNodes.length;
    note.textContent = on ? (model && model.ok ? model.method : "") : (state.note || "");
    if (on && (!model || !model.ok)) setFormula([], "", "");
    else setFormula(lines(), String(answer()), chain());
    if (host.getAttribute("data-ready") !== "1") host.setAttribute("data-ready", "1");
  }
  function applySpec(spec) {
    if (!spec) return;
    if (spec.mode) state.mode = spec.mode;
    ["fn", "fd", "dn", "bn", "pn", "pr"].forEach(function (k) { if (spec[k] != null) state[k] = spec[k]; });
    if (spec.counts) state.counts = spec.counts.slice();
    if (spec.letters) state.letters = spec.letters.slice();
    else if (spec.counts) state.letters = BEADL.slice();
    if (spec.names && spec.mode === "row") state.names = spec.names.slice();
    else if (spec.counts && spec.mode === "row") state.names = BEADN.slice();
    if (spec.distinct != null) state.distinct = spec.distinct;
    if (spec.source) state.source = spec.source;
    else if (spec.src) state.source = spec.src;
    if (spec.mode === "restrict" || spec.together || spec.apart || spec.fixedOn) {
      state.mode = "restrict";
      state.rn = spec.n;
      state.group = (spec.group || []).slice();
      state.rnames = spec.names ? spec.names.slice() : null;
      state.together = !!spec.together;
      state.apart = !!spec.apart;
      state.fixedOn = !!spec.fixedOn;
      state.fixed = spec.fixed || 0;
      state.end = spec.end || "either";
      state.part = spec.part || "";
      state.rid = spec.id || "";
      state.skey = "";
      state.plan = [];
      state.row = null;
      state.sampleAt = 0;
    } else {
      state.rid = "";
      state.rnames = null;
    }
    state.example = spec;
    state.edited = false;
    state.pick = -1;
    state.note = "";
    state.order = buildOrder();
    if (state.mode === "perm") buildPick();
    formula._src = "";
    render();
  }
  root.msWidget.armPresent(host, { live: "ms-fact-live", fallback: "ms-fact-fallback", onChange: function (open) { state.present = open; render(); } });
  state.order = buildOrder();
  applySpec(preset);
  if (root.msQBlock && root.msQBlock.mount && QUESTIONS[sec]) {
    root.msQBlock.mount(qs, sec, QUESTIONS[sec], function (id) {
      if (SHOW[id]) applySpec(SHOW[id]);
      if (plot.scrollIntoView) plot.scrollIntoView({ block: "nearest" });
    });
  }
}
function register() {
  if (!root.msGraph || !root.msWidget || !root.msWidget.kinds) {
    setTimeout(register, 30);
    return;
  }
  useCore();
  var W = root.msWidget;
  if (W.kinds.__fact) { if (W.scan) W.scan(root.document); return; }
  W.kinds.__fact = true;
  W.kinds["factorial-arrangements"] = function (node) {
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
