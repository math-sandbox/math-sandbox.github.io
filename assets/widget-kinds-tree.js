(function (root) {
"use strict";
function gcd(a, b) {
  a = Math.abs(a); b = Math.abs(b);
  while (b) { var t = a % b; a = b; b = t; }
  return a || 1;
}
function frac(n, d) {
  n = Math.round(n); d = Math.round(d);
  if (!d) return [0, 1];
  if (d < 0) { n = -n; d = -d; }
  var g = gcd(n, d);
  return [n / g, d / g];
}
function add(a, b) { return frac(a[0] * b[1] + b[0] * a[1], a[1] * b[1]); }
function mul(a, b) { return frac(a[0] * b[0], a[1] * b[1]); }
function div(a, b) { return b[0] ? frac(a[0] * b[1], a[1] * b[0]) : [0, 1]; }
function eq(a, b) { return a[0] === b[0] && a[1] === b[1]; }
function parseProb(s) {
  var t = String(s == null ? "" : s).trim();
  var f = t.match(/^(-?\d+)\s*\/\s*(-?\d+)$/);
  if (f) return +f[2] ? frac(+f[1], +f[2]) : null;
  if (!/^-?\d*\.\d+$/.test(t) && !/^-?\d+$/.test(t)) return null;
  if (t.indexOf(".") < 0) return frac(+t, 1);
  var neg = t.charAt(0) === "-";
  var parts = t.replace("-", "").split(".");
  var n = Number((parts[0] || "0") + parts[1]);
  if (!isFinite(n)) return null;
  return frac(neg ? -n : n, Math.pow(10, parts[1].length));
}
function formatSf3(x) {
  if (!isFinite(x)) return "";
  var neg = x < 0, ax = Math.abs(x);
  if (ax === 0) return "0";
  var exp = Math.floor(Math.log10(ax));
  var n = Math.round(ax / Math.pow(10, exp - 2) + 1e-9);
  if (n >= 1000) { n = Math.round(n / 10); exp += 1; }
  var digits = String(n);
  while (digits.length < 3) digits = "0" + digits;
  var pos = exp + 1, body;
  if (pos <= 0) body = "0." + new Array(1 - pos).join("0") + digits;
  else if (pos >= digits.length) body = digits + new Array(pos - digits.length + 1).join("0");
  else body = digits.slice(0, pos) + "." + digits.slice(pos);
  return (neg ? "-" : "") + body;
}
function showFrac(f) { return f[1] === 1 ? String(f[0]) : f[0] + "/" + f[1]; }
function texFrac(f) { return f[1] === 1 ? String(f[0]) : "\\dfrac{" + f[0] + "}{" + f[1] + "}"; }
function texRaw(f) { return "\\dfrac{" + f[0] + "}{" + f[1] + "}"; }
function readEdge(cell) {
  if (!cell) return { p: frac(1, 2), raw: [1, 2], label: "1/2" };
  if (cell.p) {
    var raw = cell.raw || cell.p;
    return { p: cell.p, raw: raw, label: cell.text || (raw[0] + "/" + raw[1]) };
  }
  return { p: frac(cell[0], cell[1]), raw: [cell[0], cell[1]], label: cell[0] + "/" + cell[1] };
}
function parseEntry(s) {
  var t = String(s == null ? "" : s).trim();
  var slash = t.match(/^(-?\d+)\s*\/\s*(-?\d+)$/);
  if (slash && +slash[2]) return { p: frac(+slash[1], +slash[2]), raw: [+slash[1], +slash[2]], text: t.replace(/\s+/g, "") };
  var p = parseProb(t);
  if (!p) return null;
  var dec = t.match(/^(-?)(\d*)\.(\d+)$/);
  if (dec) {
    var n = Number((dec[2] || "0") + dec[3]);
    if (dec[1]) n = -n;
    return { p: p, raw: [n, Math.pow(10, dec[3].length)], text: t };
  }
  return { p: p, raw: [p[0], p[1]], text: t };
}
function edge(text, n, d) { return { p: frac(n, d), raw: [n, d], text: text }; }
function tree(spec) {
  var stages = spec.stages || 2;
  if (spec.bag) {
    function walk(left, depth) {
      var total = left[0] + left[1];
      return [0, 1].map(function (i) {
        var raw = total > 0 ? [left[i], total] : [0, 1];
        var p = total > 0 ? frac(left[i], total) : frac(0, 1);
        var next = [left[0], left[1]];
        if (!spec.replace && total > 0) next[i] = Math.max(0, next[i] - 1);
        var node = { i: i, p: p, raw: raw, label: raw[0] + "/" + raw[1] };
        if (depth + 1 < stages) node.kids = walk(next, depth + 1);
        return node;
      });
    }
    return walk([spec.counts[0], spec.counts[1]], 0);
  }
  var edges = spec.edges || {};
  function walkE(key, depth) {
    var pair = edges[key] || [frac(1, 2), frac(1, 2)];
    return [0, 1].map(function (i) {
      var face = readEdge(pair[i]);
      var node = { i: i, p: face.p, raw: face.raw, label: face.label };
      if (depth + 1 < stages) node.kids = walkE(key ? key + "," + i : String(i), depth + 1);
      return node;
    });
  }
  return walkE("", 0);
}
function rawProduct(faces) {
  var n = 1, d = 1;
  (faces || []).forEach(function (f) {
    var r = f.raw || f.p;
    n *= r[0];
    d *= r[1];
  });
  return [n, d];
}
function paths(nodes) {
  var out = [];
  function walk(list, seq, faces, prod) {
    list.forEach(function (node) {
      var face = { p: node.p, raw: node.raw || node.p, label: node.label || showFrac(node.p) };
      var faces2 = faces.concat([face]);
      var p2 = prod ? mul(prod, node.p) : node.p;
      if (node.kids) walk(node.kids, node.i == null ? seq : seq.concat(node.i), faces2, p2);
      else out.push({ seq: seq.concat(node.i), faces: faces2, br: faces2.map(function (f) { return f.p; }), p: p2, id: seq.concat(node.i).join(",") });
    });
  }
  walk(nodes, [], [], null);
  return out;
}
function inEvent(path, id) {
  var bits = String(id || "").split(":");
  return path.seq[+bits[0]] === +bits[1];
}
function conditional(list, a, b) {
  var pB = frac(0, 1), pAB = frac(0, 1);
  list.forEach(function (path) {
    var B = inEvent(path, b), A = inEvent(path, a);
    if (B) pB = add(pB, path.p);
    if (A && B) pAB = add(pAB, path.p);
  });
  return { pB: pB, pAB: pAB, q: pB[0] ? div(pAB, pB) : null };
}
function dfrac(n, m) { return "\\dfrac{" + n + "}{" + m + "}"; }
function faceTex(f) {
  var r = (f && (f.raw || f.p)) || [0, 1];
  return dfrac(r[0], r[1]);
}
function sameRaw(a, b) {
  return a && b && a[0] === b[0] && a[1] === b[1];
}
function texName(s) {
  var t = String(s == null ? "" : s).replace(/[\u0000-\u001f\\{}$&#%_^~]/g, "");
  t = t.replace(/\s+/g, " ").trim();
  return "\\text{" + (t || "event") + "}";
}
function condLines(list, a, b, P, label) {
  P = P || "\\mathrm{P}";
  function called(id) {
    if (typeof label === "function") return label(id);
    return id === a ? "A" : "B";
  }
  function PP(inner) { return P + "(" + inner + ")"; }
  var aN = texName(called(a)), bN = texName(called(b));
  var as = String(a).split(":"), bs = String(b).split(":");
  var aStage = +as[0], bStage = +bs[0];
  var cap = bStage < aStage || (bStage === aStage && +bs[1] <= +as[1]) ? bN + "\\cap " + aN : aN + "\\cap " + bN;
  var given = aN + "\\mid " + bN;
  var c = conditional(list, a, b);
  var divHead = PP(given) + "=\\dfrac{" + PP(cap) + "}{" + PP(bN) + "}";
  if (!c.q) return { steps: [[divHead]], lines: [divHead], mult: "", work: "", plain: "" };
  var both = [], bPaths = [];
  list.forEach(function (p) {
    if (!inEvent(p, b)) return;
    bPaths.push(p);
    if (inEvent(p, a)) both.push(p);
  });
  function shared(paths, stage) {
    if (!paths.length || !paths[0].faces[stage]) return null;
    var raw = paths[0].faces[stage].raw || paths[0].faces[stage].p;
    for (var i = 1; i < paths.length; i++) {
      var f = paths[i].faces[stage];
      if (!f || !sameRaw(f.raw || f.p, raw)) return null;
    }
    return raw;
  }
  var prods = both.map(function (p) { return p.faces.map(faceTex).join("\\times "); });
  var chain = both.length === 1 && aStage === bStage + 1;
  var mult = [];
  if (chain) {
    mult.push(PP(cap) + "=");
    mult.push(PP(bN));
    mult.push("\\times " + PP(given));
  } else mult.push(PP(cap) + "=");
  if (prods.length) prods.forEach(function (bit, i) { mult.push((chain || i ? (i ? "+" : "=") : "") + bit); });
  mult.push("=" + dfrac(c.pAB[0], c.pAB[1]));
  var bRaw = bs.length > 1 ? shared(bPaths, bStage) : null;
  var pB = bRaw || c.pB;
  var aRaw = null;
  if (both.length === 1 && as.length > 1 && both[0].faces[aStage]) aRaw = both[0].faces[aStage].raw || both[0].faces[aStage].p;
  var div = [PP(given) + "=", "\\dfrac{" + PP(cap) + "}{" + PP(bN) + "}"];
  div.push("=" + dfrac(c.pAB[0], c.pAB[1]) + "\\div " + dfrac(pB[0], pB[1]));
  div.push("=" + dfrac(c.pAB[0], c.pAB[1]) + "\\times " + dfrac(pB[1], pB[0]));
  if (aRaw && eq(frac(aRaw[0], aRaw[1]), c.q) && (aRaw[0] !== c.q[0] || aRaw[1] !== c.q[1])) div.push("=" + dfrac(aRaw[0], aRaw[1]));
  else {
    var unN = c.pAB[0] * pB[1], unD = c.pAB[1] * pB[0];
    if (unD < 0) { unN = -unN; unD = -unD; }
    if (unN !== c.q[0] || unD !== c.q[1]) div.push("=" + dfrac(unN, unD));
  }
  div.push("=" + dfrac(c.q[0], c.q[1]) + "\\approx " + formatSf3(c.q[0] / c.q[1]));
  var lines = mult.concat(div);
  var work = lines.join(" ").replace(/\\text\{([^{}]*)\}/g, "$1").replace(/\\dfrac\{(-?\d+)\}\{(-?\d+)\}/g, "$1/$2").replace(/\\[a-zA-Z]+/g, "");
  return { steps: [mult, div], lines: lines, mult: mult.join(" "), work: work, plain: showFrac(c.q) };
}
function siblingFaults(nodes) {
  var n = 0;
  function walk(list) {
    if (!list) return;
    var s = frac(0, 1);
    list.forEach(function (node) { s = add(s, node.p); });
    if (!eq(s, frac(1, 1))) n += 1;
    list.forEach(function (node) { if (node.kids) walk(node.kids); });
  }
  walk(nodes);
  return n;
}
function edgesFrom(nodes) {
  var edges = {};
  function walk(list, key) {
    edges[key] = list.map(function (node) {
      var raw = node.raw || node.p;
      return { p: [node.p[0], node.p[1]], raw: [raw[0], raw[1]], text: node.label || (raw[0] + "/" + raw[1]) };
    });
    list.forEach(function (node) {
      if (node.kids) walk(node.kids, key ? key + "," + node.i : String(node.i));
    });
  }
  walk(nodes, "");
  return edges;
}
var HINT = "The probabilities on the branches from one point always add up to 1.";
var IDLE = {
  "S1-4.5": "\\mathrm{P}(A\\cap B)=\\mathrm{P}(A)\\,\\mathrm{P}(B\\mid A)=\\mathrm{P}(B)\\,\\mathrm{P}(A\\mid B).",
  "S1-4.4": "\\mathrm{P}(A\\mid B)=\\frac{n(A\\cap B)}{n(B)}.",
  "IGCSE-24.2": "P(A\\text{ and }B)=P(A)\\times P(B).",
  "IGCSE-24.4": "P(B\\mid A)=\\dfrac{\\mathrm{n}(A\\cap B)}{\\mathrm{n}(A)}."
};
var ORD = ["1st", "2nd", "3rd"];
var PRESETS = {
  "S1-4.5": { source: "S1-4.5-QC2-gen", bag: true, replace: false, stages: 2, names: ["Red", "Blue"], counts: [4, 6] },
  "S1-4.4": { source: "S1-4.4-QC3-gen", bag: true, replace: false, stages: 2, names: ["Red", "Blue"], counts: [5, 3] },
  "IGCSE-24.4": { source: "IGCSE-24.4-QC3-gen", bag: true, replace: false, stages: 2, names: ["Red", "White"], counts: [3, 5] },
  "IGCSE-24.2": { source: "IGCSE-24.2-QC1-gen", bag: false, replace: true, stages: 2, names: ["Late", "Not late"], edges: { "": [edge("0.3", 3, 10), edge("0.7", 7, 10)], "0": [edge("0.4", 2, 5), edge("0.6", 3, 5)], "1": [edge("0.4", 2, 5), edge("0.6", 3, 5)] } },
  "IGCSE-24.1": { source: "IGCSE-24.1-QC1-gen", bag: false, replace: true, stages: 2, names: ["Late", "Not late"], edges: { "": [edge("0.3", 3, 10), edge("0.7", 7, 10)], "0": [edge("0.3", 3, 10), edge("0.7", 7, 10)], "1": [edge("0.3", 3, 10), edge("0.7", 7, 10)] } }
};
var QUESTIONS = {
  "S1-4.4": ["S1-4.4-QC1-gen", "S1-4.4-QC2-gen", "S1-4.4-QC3-gen", "S1-4.4-QC4-gen"],
  "S1-4.5": ["S1-4.5-QC1-gen", "S1-4.5-QC2-gen", "S1-4.5-QC3-gen", "S1-4.5-QC4-gen"],
  "IGCSE-24.1": ["IGCSE-24.1-QC1-gen", "IGCSE-24.1-QC2-gen", "IGCSE-24.1-QC3-gen"],
  "IGCSE-24.2": ["IGCSE-24.2-QC1-gen", "IGCSE-24.2-QC2-gen", "IGCSE-24.2-QC3-gen"],
  "IGCSE-24.4": ["IGCSE-24.4-QC1-gen", "IGCSE-24.4-QC2-gen", "IGCSE-24.4-QC3-gen"]
};
var SHOW = {
  "S1-4.5-QC2-gen": { bag: true, replace: false, stages: 2, names: ["Red", "Blue"], counts: [4, 6], pick: ["0,0"] },
  "S1-4.5-QC3-gen": { bag: false, stages: 2, stageNames: [["Card", "Cash"], ["Receipt", "No receipt"]], edges: { "": [edge("0.4", 2, 5), edge("0.6", 3, 5)], "0": [edge("0.08", 2, 25), edge("0.92", 23, 25)], "1": [edge("0.03", 3, 100), edge("0.97", 97, 100)] }, pick: ["0,0", "1,0"] },
  "S1-4.5-QC4-gen": { bag: false, stages: 2, stageNames: [["Walk", "Cycle"], ["Late", "Not late"]], edges: { "": [edge("0.7", 7, 10), edge("0.3", 3, 10)], "0": [edge("0.1", 1, 10), edge("0.9", 9, 10)], "1": [edge("0.02", 1, 50), edge("0.98", 49, 50)] }, cond: true, a: "0:0", b: "1:0" },
  "S1-4.4-QC3-gen": { bag: true, replace: false, stages: 2, names: ["Red", "Blue"], counts: [5, 3], cond: true, a: "1:0", b: "0:0" },
  "IGCSE-24.4-QC2-gen": { bag: true, replace: false, stages: 2, names: ["Red", "Green"], counts: [4, 6], pick: ["0,0"] },
  "IGCSE-24.4-QC3-gen": { bag: true, replace: false, stages: 2, names: ["Red", "White"], counts: [3, 5], pick: ["0,1", "1,0"] },
  "IGCSE-24.2-QC1-gen": { bag: false, stages: 2, names: ["Late", "Not late"], edges: { "": [edge("0.3", 3, 10), edge("0.7", 7, 10)], "0": [edge("0.4", 2, 5), edge("0.6", 3, 5)], "1": [edge("0.4", 2, 5), edge("0.6", 3, 5)] }, pick: ["0,0"] },
  "IGCSE-24.2-QC2-gen": { bag: false, stages: 2, names: ["Late", "Not late"], edges: { "": [edge("0.4", 2, 5), edge("0.6", 3, 5)], "0": [edge("0.5", 1, 2), edge("0.5", 1, 2)], "1": [edge("0.5", 1, 2), edge("0.5", 1, 2)] }, pick: ["0,0", "0,1", "1,0"] },
  "IGCSE-24.2-QC3-gen": { bag: false, stages: 2, names: ["Scores", "Misses"], edges: { "": [edge("0.6", 3, 5), edge("0.4", 2, 5)], "0": [edge("0.3", 3, 10), edge("0.7", 7, 10)], "1": [edge("0.3", 3, 10), edge("0.7", 7, 10)] }, pick: ["0,1", "1,0"] },
  "IGCSE-24.1-QC1-gen": { bag: false, stages: 2, names: ["Late", "Not late"], edges: { "": [edge("0.3", 3, 10), edge("0.7", 7, 10)], "0": [edge("0.3", 3, 10), edge("0.7", 7, 10)], "1": [edge("0.3", 3, 10), edge("0.7", 7, 10)] } }
};
var SKIP = ["S1-4.5-QC1-gen", "S1-4.4-QC1-gen", "S1-4.4-QC2-gen", "S1-4.4-QC4-gen", "IGCSE-24.1-QC2-gen", "IGCSE-24.1-QC3-gen", "IGCSE-24.4-QC1-gen"];
var api = {
  frac: frac, add: add, mul: mul, div: div, eq: eq, parseProb: parseProb, parseEntry: parseEntry, formatSf3: formatSf3,
  texFrac: texFrac, rawProduct: rawProduct, tree: tree, paths: paths, conditional: conditional, condLines: condLines, siblingFaults: siblingFaults,
  hint: HINT, idle: IDLE, questions: QUESTIONS, presets: PRESETS, show: SHOW, skip: SKIP
};
if (!root || !root.document) {
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  return;
}
var SVG_NS = "http://www.w3.org/2000/svg";
var SCORE_KEY = "ms-task-score";
function el(tag, cls, text) {
  var n = root.document.createElement(tag);
  if (cls) n.className = cls;
  if (text != null) n.textContent = text;
  return n;
}
function btn(text, fn) {
  var b = el("button", "", text);
  b.type = "button";
  if (fn) b.addEventListener("click", fn);
  return b;
}
function ns(name, attrs) {
  var node = root.document.createElementNS(SVG_NS, name);
  Object.keys(attrs || {}).forEach(function (k) {
    if (attrs[k] != null) node.setAttribute(k, String(attrs[k]));
  });
  return node;
}
function jax(node) {
  var p = root.msTypeset ? root.msTypeset([node]) : (root.MathJax && root.MathJax.typesetPromise ? root.MathJax.typesetPromise([node]) : null);
  if (p && p.catch) p.catch(function () {});
}
function typeset(node, src) {
  if (node._src === src) return;
  node._src = src;
  node.textContent = src;
  jax(node);
}
function readStore(key) {
  try { return JSON.parse(root.localStorage.getItem(key) || "{}") || {}; } catch (e) { return {}; }
}
function saveScore(id, score, total) {
  var all = readStore(SCORE_KEY);
  all[id] = { score: score, total: total, kind: "machine" };
  try { root.localStorage.setItem(SCORE_KEY, JSON.stringify(all)); } catch (e) {}
  var row = { done: total > 0 && score === total, score: score, total: total };
  if (root.Progress && root.Progress.set) root.Progress.set(id, row);
  else {
    var prog = readStore("ms-progress");
    prog[id] = row;
    prog[id].updated = new Date().toISOString();
    try { root.localStorage.setItem("ms-progress", JSON.stringify(prog)); } catch (e2) {}
  }
}
function lastLine(id) {
  var s = readStore(SCORE_KEY)[id];
  return s ? "Last score: " + s.score + "/" + s.total : "";
}
function dataUrl(file) {
  var path = root.location && root.location.pathname || "";
  return (/\/content\/theory\//.test(path) ? "../../" : "") + file;
}
function sectionId(node) {
  var n = node.closest("[data-section]") || node.closest("[data-sec]");
  return n ? (n.getAttribute("data-section") || n.getAttribute("data-sec") || "") : "";
}
function symbols(pair) {
  var a = String(pair[0] || "").trim(), b = String(pair[1] || "").trim();
  var A = a.charAt(0).toUpperCase(), B = b.charAt(0).toUpperCase();
  if (A && B && A !== B) return [A, B];
  function cut(s) { return (s || "?").slice(0, 4); }
  return [cut(a), cut(b)];
}
function texSym(s) {
  return /^[A-Za-z]$/.test(s) ? s : "\\text{" + String(s).replace(/[\\{}$&#%_]/g, "") + "}";
}
function pname(sec) { return sec.indexOf("IGCSE") === 0 ? "P" : "\\mathrm{P}"; }
function namesOf(spec) {
  var base = (spec.names || ["Red", "Blue"]).slice();
  var rows = [];
  for (var s = 0; s < 3; s++) rows.push(spec.stageNames && spec.stageNames[s] ? spec.stageNames[s].slice() : base.slice());
  return rows;
}
function cloneEdges(edges) {
  var out = {};
  Object.keys(edges || {}).forEach(function (k) {
    out[k] = edges[k].map(function (f) {
      if (f && f.p) return { p: [f.p[0], f.p[1]], raw: (f.raw || f.p).slice(), text: f.text };
      return [f[0], f[1]];
    });
  });
  return out;
}
function parentKeys(stages) {
  var keys = [""], level = [""];
  for (var d = 1; d < stages; d++) {
    var next = [];
    level.forEach(function (k) {
      [0, 1].forEach(function (i) {
        var id = k ? k + "," + i : String(i);
        next.push(id);
        keys.push(id);
      });
    });
    level = next;
  }
  return keys;
}
function mount(host) {
  var sec = sectionId(host);
  var preset = PRESETS[sec] || PRESETS["S1-4.5"];
  var state = {
    stages: 2, bag: true, replace: false, counts: [4, 6],
    names: namesOf(preset), edges: {}, picked: {},
    cond: false, a: "1:0", b: "0:0", phase: 2,
    present: false
  };
  var phaseTimer = 0;
  host.classList.add("ms-ch6");
  var plot = el("div", "ms-ch6-plotcard");
  var svg = ns("svg", { role: "group", "aria-label": "Tree diagram", class: "ms-tree-svg" });
  plot.appendChild(svg);
  var formula = el("div", "ms-ch6-formula");
  formula.setAttribute("aria-live", "polite");
  var hint = el("p", "ms-tree-hint", HINT);
  hint.hidden = true;
  plot.appendChild(formula);
  plot.appendChild(hint);
  var card = el("div", "ms-ch6-card");
  card.appendChild(el("p", "ms-ch6-h", "Tree diagram"));
  var stageSeg = el("div", "ms-ch6-seg");
  stageSeg.setAttribute("role", "group");
  stageSeg.setAttribute("aria-label", "Stages");
  var stageBtns = [2, 3].map(function (n) {
    var b = btn(n + " stages", function () { state.stages = n; render(); });
    b.setAttribute("aria-label", n + " stages");
    stageSeg.appendChild(b);
    return b;
  });
  var modeSeg = el("div", "ms-ch6-seg");
  modeSeg.setAttribute("role", "group");
  modeSeg.setAttribute("aria-label", "How the probabilities are set");
  var bagBtn = btn("Bag of counters", function () {
    state.bag = true;
    render();
  });
  bagBtn.setAttribute("aria-label", "Bag of counters");
  var typedBtn = btn("Typed probabilities", function () {
    if (state.bag) state.edges = edgesFrom(model());
    state.bag = false;
    probBox.removeAttribute("data-key");
    render();
  });
  typedBtn.setAttribute("aria-label", "Typed probabilities");
  modeSeg.appendChild(bagBtn);
  modeSeg.appendChild(typedBtn);
  var repSeg = el("div", "ms-ch6-seg");
  repSeg.setAttribute("role", "group");
  repSeg.setAttribute("aria-label", "Replacement");
  var withBtn = btn("with replacement", function () { state.replace = true; render(); });
  var withoutBtn = btn("without replacement", function () { state.replace = false; render(); });
  repSeg.appendChild(withBtn);
  repSeg.appendChild(withoutBtn);
  var nameBox = el("div", "ms-tree-fields");
  var countBox = el("div", "ms-tree-fields");
  var probBox = el("div", "ms-tree-probs");
  var condLab = el("label", "ms-ch6-chk");
  var condIn = root.document.createElement("input");
  condIn.type = "checkbox";
  condIn.setAttribute("aria-label", "Conditional probability");
  condLab.appendChild(condIn);
  condLab.appendChild(root.document.createTextNode(" conditional probability"));
  var evRow = el("div", "ms-tree-evs");
  var selA = root.document.createElement("select");
  var selB = root.document.createElement("select");
  selA.setAttribute("aria-label", "Event A");
  selB.setAttribute("aria-label", "Given event B");
  function evLab(sel, word) {
    var lab = el("label", "ms-tree-ev");
    lab.appendChild(el("span", "", word));
    lab.appendChild(sel);
    return lab;
  }
  evRow.appendChild(evLab(selA, "A"));
  evRow.appendChild(evLab(selB, "given"));
  var resetBtn = btn("Reset", function () { applyPreset(preset); });
  resetBtn.setAttribute("aria-label", "Reset the tree");
  var presentBtn = btn("Present", function () { state.present ? exitPresent() : enterPresent(); });
  presentBtn.setAttribute("aria-label", "Present");
  var actions = el("div", "ms-tree-actions");
  actions.appendChild(presentBtn);
  actions.appendChild(resetBtn);
  card.appendChild(stageSeg);
  card.appendChild(modeSeg);
  card.appendChild(repSeg);
  card.appendChild(nameBox);
  card.appendChild(countBox);
  card.appendChild(probBox);
  card.appendChild(condLab);
  card.appendChild(evRow);
  card.appendChild(actions);
  host.appendChild(plot);
  host.appendChild(card);
  var qs = el("details", "ms-tree-qs");
  host.appendChild(qs);
  condIn.addEventListener("change", function () {
    state.cond = condIn.checked;
    arm();
    render();
  });
  selA.addEventListener("change", function () { state.a = selA.value; arm(); render(); });
  selB.addEventListener("change", function () { state.b = selB.value; arm(); render(); });
  host.addEventListener("keydown", function (e) {
    if (!state.present) return;
    var tag = e.target && e.target.tagName;
    if (tag === "INPUT" || tag === "SELECT" || tag === "TEXTAREA") return;
    if (e.key === "Escape") exitPresent();
  }, true);
  root.document.addEventListener("fullscreenchange", function () {
    if (state.present && root.document.fullscreenElement !== host && !host.classList.contains("ms-tree-fallback")) exitPresent();
  });
  svg.addEventListener("keydown", function (e) {
    if (e.key !== "ArrowDown" && e.key !== "ArrowUp" && e.key !== "ArrowLeft" && e.key !== "ArrowRight") return;
    var list = [].slice.call(svg.querySelectorAll(".ms-tree-btn"));
    if (!list.length) return;
    e.preventDefault();
    var i = list.indexOf(root.document.activeElement);
    var dir = e.key === "ArrowDown" || e.key === "ArrowRight" ? 1 : -1;
    list[(i + dir + list.length) % list.length].focus();
  });
  if (root.ResizeObserver) new root.ResizeObserver(function () { draw(); }).observe(host);
  function model() {
    return tree({ bag: state.bag, replace: state.replace, stages: state.stages, counts: state.counts, edges: state.edges });
  }
  function enterPresent() {
    state.present = true;
    state.phase = 2;
    host.classList.add("ms-tree-live");
    var req = host.requestFullscreen;
    if (req) {
      var pending = req.call(host);
      if (pending && pending.catch) pending.catch(function () { host.classList.add("ms-tree-fallback"); render(); });
    } else host.classList.add("ms-tree-fallback");
    render();
  }
  function exitPresent() {
    if (!state.present) return;
    state.present = false;
    host.classList.remove("ms-tree-live", "ms-tree-fallback");
    if (root.document.fullscreenElement === host && root.document.exitFullscreen) {
      var pending = root.document.exitFullscreen();
      if (pending && pending.catch) pending.catch(function () {});
    }
    render();
  }
  function arm() {
    clearTimeout(phaseTimer);
    if (state.present || !state.cond || (root.matchMedia && root.matchMedia("(prefers-reduced-motion: reduce)").matches)) {
      state.phase = 2;
      return;
    }
    state.phase = 1;
    phaseTimer = setTimeout(function () { state.phase = 2; draw(); showRead(paths(model())); }, 280);
  }
  function fieldKey(box, key) {
    if (box.getAttribute("data-key") === key) return false;
    box.setAttribute("data-key", key);
    box.textContent = "";
    return true;
  }
  function nameInputs() {
    var rows = state.bag ? 1 : state.stages;
    if (!fieldKey(nameBox, (state.bag ? "b" : "t") + rows)) return;
    for (var s = 0; s < rows; s++) {
      var row = el("div", "ms-tree-pair");
      row.appendChild(el("span", "ms-ch6-small", state.bag ? "Outcomes" : ORD[s]));
      [0, 1].forEach(function (i) {
        var inp = root.document.createElement("input");
        inp.type = "text";
        inp.value = state.names[s][i];
        inp.setAttribute("aria-label", (state.bag ? "Outcome " : ORD[s] + " outcome ") + (i + 1));
        inp.setAttribute("data-s", String(state.bag ? -1 : s));
        inp.setAttribute("data-i", String(i));
        inp.addEventListener("input", function () {
          var v = inp.value || (i ? "B" : "A");
          if (state.bag || inp.getAttribute("data-s") === "-1") {
            for (var k = 0; k < 3; k++) state.names[k][i] = v;
          } else state.names[+inp.getAttribute("data-s")][i] = v;
          draw();
          syncEvents();
          syncCounts();
          syncProbs();
          showRead(paths(model()));
        });
        row.appendChild(inp);
      });
      nameBox.appendChild(row);
    }
  }
  function pushNames() {
    [].forEach.call(nameBox.querySelectorAll("input"), function (inp) {
      if (inp === root.document.activeElement) return;
      var s = inp.getAttribute("data-s") === "-1" ? 0 : +inp.getAttribute("data-s");
      var i = +inp.getAttribute("data-i");
      if (inp.value !== state.names[s][i]) inp.value = state.names[s][i];
    });
  }
  function syncCounts() {
    if (!state.bag) return;
    if (fieldKey(countBox, "c")) {
      var row = el("div", "ms-tree-labs");
      [0, 1].forEach(function (i) {
        var lab = el("label", "ms-tree-lab");
        lab.appendChild(el("span", "ms-ch6-small", state.names[0][i]));
        var inp = root.document.createElement("input");
        inp.type = "number";
        inp.min = "0";
        inp.step = "1";
        inp.value = String(state.counts[i]);
        inp.setAttribute("data-i", String(i));
        inp.setAttribute("aria-label", "Number of " + state.names[0][i]);
        inp.addEventListener("input", function () {
          var n = parseInt(inp.value, 10);
          if (!isFinite(n) || n < 0) return;
          state.counts[i] = n;
          draw();
          showRead(paths(model()));
        });
        lab.appendChild(inp);
        row.appendChild(lab);
      });
      countBox.appendChild(row);
    }
    [].forEach.call(countBox.querySelectorAll("label"), function (lab) {
      var inp = lab.querySelector("input");
      var i = +inp.getAttribute("data-i");
      lab.querySelector("span").textContent = state.names[0][i];
      inp.setAttribute("aria-label", "Number of " + state.names[0][i]);
      if (inp !== root.document.activeElement && inp.value !== String(state.counts[i])) inp.value = String(state.counts[i]);
    });
  }
  function edgeLabel(key) {
    if (!key) return ORD[0];
    var bits = key.split(",");
    return ORD[bits.length] + " after " + state.names[bits.length - 1][+bits[bits.length - 1]];
  }
  function syncProbs() {
    if (state.bag) return;
    var keys = parentKeys(state.stages);
    if (!fieldKey(probBox, keys.join("|"))) {
      [].forEach.call(probBox.querySelectorAll(".ms-tree-pair"), function (row, idx) {
        var span = row.querySelector(".ms-ch6-small");
        if (span && keys[idx]) span.textContent = edgeLabel(keys[idx]);
      });
      return;
    }
    keys.forEach(function (key) {
      var pair = state.edges[key] || [frac(1, 2), frac(1, 2)];
      state.edges[key] = pair;
      var row = el("div", "ms-tree-pair");
      row.appendChild(el("span", "ms-ch6-small", edgeLabel(key)));
      [0, 1].forEach(function (i) {
        var inp = root.document.createElement("input");
        inp.type = "text";
        inp.value = readEdge(pair[i]).label;
        inp.setAttribute("data-key", key);
        inp.setAttribute("data-i", String(i));
        inp.setAttribute("aria-label", "Probability, " + edgeLabel(key) + " " + state.names[key ? key.split(",").length : 0][i]);
        inp.addEventListener("input", function () {
          var entry = parseEntry(inp.value);
          if (!entry) return;
          state.edges[key][i] = { p: entry.p, raw: entry.raw, text: entry.text };
          draw();
          showRead(paths(model()));
        });
        row.appendChild(inp);
      });
      probBox.appendChild(row);
    });
  }
  function syncEvents() {
    var list = [];
    for (var s = 0; s < state.stages; s++) {
      for (var i = 0; i < 2; i++) list.push({ id: s + ":" + i, label: ORD[s] + " " + state.names[s][i] });
    }
    var sig = list.map(function (e) { return e.id + "=" + e.label; }).join("|");
    [selA, selB].forEach(function (sel, which) {
      var cur = which ? state.b : state.a;
      if (sel.getAttribute("data-sig") !== sig) {
        sel.textContent = "";
        list.forEach(function (e) {
          var o = root.document.createElement("option");
          o.value = e.id;
          o.textContent = e.label;
          sel.appendChild(o);
        });
        sel.setAttribute("data-sig", sig);
      }
      if (sel !== root.document.activeElement) {
        sel.value = list.some(function (e) { return e.id === cur; }) ? cur : list[0].id;
      }
      if (which) state.b = sel.value; else state.a = sel.value;
    });
  }
  function factorTex(face) {
    if (face.label && face.label.indexOf("/") < 0) return face.label;
    var r = face.raw || face.p;
    return texRaw(r);
  }
  function pathWork(path) {
    var bits = path.faces.map(function (f) { return f.label || showFrac(f.raw || f.p); });
    var raw = rawProduct(path.faces);
    var g = gcd(Math.abs(raw[0]), Math.abs(raw[1] || 1));
    var line = bits.join("×") + "=" + raw[0] + "/" + raw[1];
    if (g > 1) line += "=" + showFrac(path.p);
    return line;
  }
  function pathLines(path) {
    var ev = path.seq.map(function (i, s) { return texSym(symbols(state.names[s])[i]); }).join("\\cap ");
    var factors = path.faces.map(factorTex).join("\\times ");
    var raw = rawProduct(path.faces);
    var g = gcd(Math.abs(raw[0]), Math.abs(raw[1] || 1));
    var head = pname(sec) + "(" + ev + ")=" + factors;
    var simp = texFrac(path.p) + "\\approx " + formatSf3(path.p[0] / path.p[1]);
    return [head, g > 1 ? "=" + texRaw(raw) + "=" + simp : "=" + simp];
  }
  function idleLines() {
    var t = IDLE[sec];
    if (!t) return [];
    var parts = t.split("=");
    if (parts.length < 3) return [t];
    return [parts[0] + "=" + parts[1], "=" + parts.slice(2).join("=")];
  }
  function setFormula(lines, plain, work) {
    formula.setAttribute("data-plain", plain || "");
    formula.setAttribute("data-work", work || "");
    var flat = [];
    lines.forEach(function (line) {
      if (Array.isArray(line)) line.forEach(function (bit) { flat.push(bit); });
      else if (line) flat.push(line);
    });
    var src = (plain || "") + "\n" + (work || "") + "\n" + flat.join("\n");
    if (formula._src === src) return;
    formula._src = src;
    formula.textContent = "";
    var mult = Array.isArray(lines[0]) ? lines[0].join(" ") : "";
    formula.setAttribute("data-mult", mult);
    function piece(parent, bit) {
      if (!bit) return;
      var s = el("span", "ms-tree-line");
      s.textContent = "\\(" + bit + "\\)";
      parent.appendChild(s);
    }
    lines.forEach(function (line) {
      if (Array.isArray(line)) {
        var step = el("div", "ms-tree-step");
        line.forEach(function (bit) { piece(step, bit); });
        formula.appendChild(step);
      } else piece(formula, line);
    });
    if (formula.childNodes.length) jax(formula);
  }
  function showRead(list) {
    var plain = "";
    var work = "";
    var lines = [];
    if (state.cond) {
      var read = condLines(list, state.a, state.b, pname(sec), function (id) {
        var bits = String(id).split(":");
        var row = state.names[+bits[0]] || [];
        return (ORD[+bits[0]] || "") + " " + (row[+bits[1]] || "");
      });
      lines = read.steps;
      plain = read.plain;
      work = read.work;
    } else {
      var chosen = list.filter(function (p) { return state.picked[p.id]; });
      if (chosen.length === 1) {
        lines = pathLines(chosen[0]);
        plain = showFrac(chosen[0].p);
        work = pathWork(chosen[0]);
      } else if (chosen.length > 1) {
        var total = frac(0, 1);
        chosen.forEach(function (p) { total = add(total, p.p); });
        lines = [chosen.map(function (p) {
          return pname(sec) + "(" + p.seq.map(function (i, s) { return texSym(symbols(state.names[s])[i]); }).join("\\cap ") + ")";
        }).join("+")];
        lines.push(chosen.map(function (p) { return p.faces.map(factorTex).join("\\times "); }).join("+"));
        lines.push("=" + texFrac(total) + "\\approx " + formatSf3(total[0] / total[1]));
        plain = showFrac(total);
      } else lines = idleLines();
    }
    setFormula(lines, plain, work);
    hint.hidden = !siblingFaults(model());
  }
  function clsFor(id, list) {
    var hit = list.filter(function (p) { return p.id === id || p.id.indexOf(id + ",") === 0; });
    if (state.cond) {
      var ab = state.phase >= 2 && hit.some(function (p) { return inEvent(p, state.a) && inEvent(p, state.b); });
      var b = hit.some(function (p) { return inEvent(p, state.b); });
      if (ab) return "ab";
      if (b) return "b";
      return "dim";
    }
    var keys = Object.keys(state.picked);
    if (!keys.length) return "";
    return keys.some(function (k) { return k === id || k.indexOf(id + ",") === 0; }) ? "on" : "dim";
  }
  function draw() {
    var w = Math.floor(svg.getBoundingClientRect().width);
    if (!(w > 40)) return;
    var nodes = model();
    var list = paths(nodes);
    var eqAt = {};
    if (state.cond) {
      var cq = conditional(list, state.a, state.b);
      var as = String(state.a).split(":"), bs = String(state.b).split(":");
      if (cq.q && as.length > 1 && bs.length > 1 && +as[0] === +bs[0] + 1) {
        list.forEach(function (p) {
          if (p.seq[+bs[0]] !== +bs[1] || p.seq[+as[0]] !== +as[1]) return;
          var face = p.faces[+as[0]];
          if (face && eq(face.p, cq.q)) eqAt[p.seq.slice(0, +as[0] + 1).join(",")] = 1;
        });
      }
    }
    var live = !!state.present;
    var h = live ? Math.round(Math.min(Math.max(320, root.innerHeight * 0.62), 520)) : (state.stages === 3 ? 280 : (state.cond ? 120 : 176));
    svg.setAttribute("viewBox", "0 0 " + w + " " + h);
    svg.style.height = h + "px";
    host.setAttribute("data-stages", String(state.stages));
    var top = live ? 18 : 8, bot = 8, row = (h - top - bot) / list.length;
    var right = live ? 118 : 62, left = w >= 520 ? 36 : 8;
    var span = Math.max(48, w - left - right);
    function xAt(depth) { return left + span * depth / state.stages; }
    function yLeaf(i) { return top + row * (i + 0.5); }
    function nodePos(prefix) {
      var depth = prefix ? prefix.split(",").length : 0, y = 0, n = 0;
      list.forEach(function (path, i) {
        if (!prefix || path.id === prefix || path.id.indexOf(prefix + ",") === 0) { y += yLeaf(i); n += 1; }
      });
      return { x: xAt(depth), y: n ? y / n : h / 2 };
    }
    var keep = {};
    function take(id, tag, parent) {
      keep[id] = 1;
      var node = svg.querySelector('[data-id="' + id + '"]');
      if (!node) {
        node = ns(tag, { "data-id": id });
        (parent || svg).appendChild(node);
      }
      return node;
    }
    var rootAt = nodePos("");
    var dot = take("root", "circle");
    dot.setAttribute("cx", rootAt.x);
    dot.setAttribute("cy", rootAt.y);
    dot.setAttribute("r", live ? "7" : "4");
    dot.setAttribute("class", "ms-tree-root");
    if (w >= 520) {
      var st = take("start", "text");
      st.textContent = "start";
      st.setAttribute("x", "4");
      st.setAttribute("y", rootAt.y);
      st.setAttribute("class", "ms-tree-start");
    }
    function branch(node, id, from) {
      var at = nodePos(id);
      var g = take("g-" + id.replace(/,/g, "-"), "g");
      g.setAttribute("class", "ms-tree-brg " + clsFor(id, list));
      var d = "M" + from.x + " " + from.y + "C" + ((from.x + at.x) / 2) + " " + from.y + "," + ((from.x + at.x) / 2) + " " + at.y + "," + at.x + " " + at.y;
      var halo = take("h-" + id.replace(/,/g, "-"), "path", g);
      var line = take("l-" + id.replace(/,/g, "-"), "path", g);
      halo.setAttribute("d", d);
      halo.setAttribute("class", "ms-tree-halo");
      line.setAttribute("d", d);
      line.setAttribute("class", "ms-tree-br");
      var circ = take("c-" + id.replace(/,/g, "-"), "circle", g);
      circ.setAttribute("cx", at.x);
      circ.setAttribute("cy", at.y);
      circ.setAttribute("r", live ? "16" : "11");
      circ.setAttribute("class", "ms-tree-node");
      var sym = symbols(state.names[id.split(",").length - 1]);
      var letter = take("s-" + id.replace(/,/g, "-"), "text", g);
      letter.textContent = sym[node.i];
      letter.setAttribute("x", at.x);
      letter.setAttribute("y", at.y);
      letter.setAttribute("class", "ms-tree-sym");
      var prob = take("p-" + id.replace(/,/g, "-"), "text", g);
      prob.textContent = node.label || showFrac(node.p);
      prob.setAttribute("x", (from.x + at.x) / 2);
      prob.setAttribute("y", (from.y + at.y) / 2 + (at.y < from.y ? -11 : 13));
      prob.setAttribute("class", "ms-tree-prob" + (eqAt[id] ? " ms-tree-eq" : ""));
      if (!node.kids) {
        var prod = take("r-" + id.replace(/,/g, "-"), "text", g);
        prod.textContent = showFrac(list.filter(function (p) { return p.id === id; })[0].p);
        prod.setAttribute("x", w - 10);
        prod.setAttribute("y", at.y);
        prod.setAttribute("class", "ms-tree-prod");
      }
      if (node.kids) node.kids.forEach(function (kid) { branch(kid, id + "," + kid.i, at); });
    }
    nodes.forEach(function (node) { branch(node, String(node.i), rootAt); });
    list.forEach(function (path, i) {
      var id = "b-" + path.id.replace(/,/g, "-");
      var g = take(id, "g");
      g.setAttribute("class", "ms-tree-btn");
      g.setAttribute("role", "button");
      g.setAttribute("tabindex", "0");
      g.setAttribute("data-path", path.id);
      var words = path.seq.map(function (k, s) { return state.names[s][k]; }).join(" then ");
      g.setAttribute("aria-label", words + ", " + showFrac(path.p));
      g.setAttribute("aria-pressed", state.picked[path.id] ? "true" : "false");
      if (!g.getAttribute("data-wired")) {
        g.setAttribute("data-wired", "1");
        g.addEventListener("click", function () { toggle(g.getAttribute("data-path")); });
        g.addEventListener("keydown", function (e) {
          if (e.key !== "Enter" && e.key !== " ") return;
          e.preventDefault();
          toggle(g.getAttribute("data-path"));
        });
      }
      var hit = take("hit-" + path.id.replace(/,/g, "-"), "rect", g);
      hit.setAttribute("x", "0");
      hit.setAttribute("y", String(yLeaf(i) - row / 2));
      hit.setAttribute("width", String(w));
      hit.setAttribute("height", String(row));
      hit.setAttribute("class", "ms-tree-hit");
    });
    [].forEach.call(svg.querySelectorAll("[data-id]"), function (node) {
      if (!keep[node.getAttribute("data-id")]) node.remove();
    });
    if (host.getAttribute("data-ready") !== "1") host.setAttribute("data-ready", "1");
  }
  function toggle(id) {
    if (state.cond) return;
    if (state.picked[id]) delete state.picked[id];
    else state.picked[id] = true;
    render();
  }
  function render() {
    host.setAttribute("data-source", preset.source || "");
    host.setAttribute("data-present", state.present ? "1" : "0");
    presentBtn.setAttribute("aria-pressed", state.present ? "true" : "false");
    stageBtns[0].setAttribute("aria-pressed", state.stages === 2 ? "true" : "false");
    stageBtns[1].setAttribute("aria-pressed", state.stages === 3 ? "true" : "false");
    bagBtn.setAttribute("aria-pressed", state.bag ? "true" : "false");
    typedBtn.setAttribute("aria-pressed", state.bag ? "false" : "true");
    withBtn.setAttribute("aria-pressed", state.replace ? "true" : "false");
    withoutBtn.setAttribute("aria-pressed", state.replace ? "false" : "true");
    repSeg.hidden = !state.bag;
    countBox.hidden = !state.bag;
    probBox.hidden = state.bag;
    if (!state.bag) nameBox.setAttribute("data-key", "");
    nameInputs();
    pushNames();
    syncCounts();
    syncProbs();
    syncEvents();
    condIn.checked = state.cond;
    evRow.hidden = !state.cond;
    var list = paths(model());
    draw();
    showRead(list);
  }
  function applyPreset(spec) {
    state.stages = spec.stages || 2;
    state.bag = !!spec.bag;
    state.replace = !!spec.replace;
    state.counts = (spec.counts || [4, 6]).slice();
    state.names = namesOf(spec);
    state.edges = cloneEdges(spec.edges || {});
    state.picked = {};
    (spec.pick || []).forEach(function (id) { state.picked[id] = true; });
    state.cond = !!spec.cond;
    state.a = spec.a || "1:0";
    state.b = spec.b || "0:0";
    if (spec.source) preset = spec;
    nameBox.removeAttribute("data-key");
    countBox.removeAttribute("data-key");
    probBox.removeAttribute("data-key");
    selA.removeAttribute("data-sig");
    arm();
    render();
  }
  applyPreset(preset);
  loadQuestions(qs, sec, QUESTIONS[sec] || [], applyPreset);
}
function fillShow(P, t, env) {
  var out = String(t || "").replace(/\{(\w+)\|(\w+)\}/g, function (_, name, f) { return P.fmt(env[name], f); });
  out = out.replace(/\{\{/g, "{").replace(/\}\}/g, "}");
  if (root.msBank && root.msBank.polishGenerated) out = root.msBank.polishGenerated(out);
  return out;
}
function paintQ(box, task, P, applyPreset) {
  var inst = P.generate(task, "orig", "default") || P.generate(task, 1, "default");
  if (!inst) return;
  var card = el("article", "practice-card");
  card.tabIndex = 0;
  card.setAttribute("data-task", task.id);
  var head = el("div", "pc-head");
  head.appendChild(el("h4", "pc-title", task.title || ""));
  head.appendChild(el("span", "pc-marks", "[" + task.marks + "]"));
  card.appendChild(head);
  var stem = el("div", "pc-stem");
  var shown = fillShow(P, inst.task.stem || task.stem, inst.env);
  stem.innerHTML = root.msDisplayFmt && root.msDisplayFmt.stemToHtml ? root.msDisplayFmt.stemToHtml(shown) : shown;
  card.appendChild(stem);
  if (SHOW[task.id]) {
    card.appendChild(btn("Show on the diagram", function () {
      applyPreset(SHOW[task.id]);
      var plot = box.parentNode && box.parentNode.querySelector(".ms-ch6-plotcard");
      if (plot && plot.scrollIntoView) plot.scrollIntoView({ block: "nearest" });
    }));
  }
  var tools = el("div", "pc-tools");
  var auto = P.canAutoCorrect(inst.task, inst.parts);
  inst.parts.forEach(function (pa, i) {
    var wrap = el("label", "pc-ans");
    wrap.appendChild(el("span", "", pa.part ? String(pa.part) : "Answer"));
    if (!auto) wrap.appendChild(el("span", "pc-self", "Not machine-checked"));
    else {
      var inp = root.document.createElement("input");
      inp.type = "text";
      inp.setAttribute("aria-label", "Answer " + (i + 1));
      inp.autocomplete = "off";
      wrap.appendChild(inp);
      pa._input = inp;
    }
    tools.appendChild(wrap);
  });
  var msg = el("span", "qc-msg");
  if (auto) tools.appendChild(btn("Check", grade));
  tools.appendChild(msg);
  card.appendChild(tools);
  var last = el("p", "pc-last", lastLine(task.id));
  card.appendChild(last);
  var steps = [];
  (inst.task.steps || []).forEach(function (s) { steps.push(s); });
  (inst.task.parts || []).forEach(function (pt) { (pt.steps || []).forEach(function (s) { steps.push(s); }); });
  if (steps.length) {
    var sol = el("ol", "steps pc-sol");
    sol.hidden = true;
    steps.forEach(function (s) {
      var li = el("li", "pc-step");
      var tx = el("div", "pc-step-tex");
      tx.innerHTML = fillShow(P, s.text_tex || "", inst.env);
      li.appendChild(tx);
      sol.appendChild(li);
    });
    var reveal = btn("Show solution", function () {
      sol.hidden = !sol.hidden;
      reveal.textContent = sol.hidden ? "Show solution" : "Hide solution";
      if (!sol.hidden) jax(sol);
    });
    card.appendChild(reveal);
    card.appendChild(sol);
  }
  function grade() {
    var ok = inst.parts.every(function (pa) { return pa._input && P.accept(pa._input.value, pa, pa._value); });
    var score = ok ? task.marks : 0;
    saveScore(task.id, score, task.marks);
    last.textContent = lastLine(task.id);
    msg.textContent = ok ? "Correct" : score + "/" + task.marks;
    msg.className = "qc-msg " + (ok ? "ok" : "bad");
  }
  if (auto) tools.querySelector("button").className = "pc-btn qc-check";
  inst.parts.forEach(function (pa) {
    if (!pa._input) return;
    pa._input.addEventListener("keydown", function (e) {
      if (e.key === "Enter") { e.preventDefault(); grade(); }
    });
  });
  box.appendChild(card);
}
function loadQuestions(box, id, ids, applyPreset) {
  var P = root.msPractice;
  if (!P || !P.generate || !id || !ids.length) return;
  fetch(dataUrl("data/theory.json"), { cache: "no-store" }).then(function (r) { return r.json(); }).then(function (index) {
    var file = index && index.practice && index.practice[id];
    if (!file) return null;
    return fetch(dataUrl(file), { cache: "no-store" }).then(function (r) { return r.json(); });
  }).then(function (list) {
    if (!list) return;
    var added = 0;
    ids.forEach(function (qid) {
      var task = list.filter(function (q) { return q.id === qid; })[0];
      if (!task) return;
      paintQ(box, task, P, applyPreset);
      added += 1;
    });
    if (added) {
      box.insertBefore(el("summary", "ms-tree-sum", "Practice questions (" + added + ")"), box.firstChild);
      jax(box);
      box.setAttribute("data-count", String(added));
    }
  }).catch(function () {});
}
function register() {
  if (!root.msWidget || !root.msWidget.kinds) {
    setTimeout(register, 30);
    return;
  }
  var W = root.msWidget;
  if (W.kinds.__tree) { if (W.scan) W.scan(root.document); return; }
  W.kinds.__tree = true;
  W.kinds["tree-diagram"] = function (node) {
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
