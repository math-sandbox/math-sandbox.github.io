(function (root) {
"use strict";
var S2 = Math.SQRT1_2, S3 = Math.sqrt(3);
var SIN = [["3/2", "\\frac{3}{2}", 1.5], ["1", "1", 1], ["sqrt3/2", "\\frac{\\sqrt{3}}{2}", S3 / 2], ["sqrt2/2", "\\frac{\\sqrt{2}}{2}", S2], ["1/2", "\\frac{1}{2}", 0.5], ["5/13", "\\frac{5}{13}", 5 / 13], ["0", "0", 0]];
var TAN = [["sqrt3", "\\sqrt{3}", S3], ["1", "1", 1], ["4/5", "\\frac{4}{5}", 4 / 5], ["1/sqrt3", "\\frac{1}{\\sqrt{3}}", 1 / S3], ["0", "0", 0]];
var EXACT = {
  sin: [[-1, -90], [-S3 / 2, -60], [-S2, -45], [-0.5, -30], [0, 0], [0.5, 30], [S2, 45], [S3 / 2, 60], [1, 90]],
  cos: [[-1, 180], [-S3 / 2, 150], [-S2, 135], [-0.5, 120], [0, 90], [0.5, 60], [S2, 45], [S3 / 2, 30], [1, 0]],
  tan: [[-S3, -60], [-1, -45], [-1 / S3, -30], [0, 0], [1 / S3, 30], [1, 45], [S3, 60]]
};
function catalog(fn) {
  var rows = fn === "tan" ? TAN : fn === "cos" ? SIN.filter(function (r) { return r[0] !== "5/13"; }) : SIN;
  var out = [];
  rows.forEach(function (r) {
    if (r[2] !== 0) out.push({ key: "-" + r[0], tex: "-" + r[1], v: -r[2] });
    out.push({ key: r[0], tex: r[1], v: r[2] });
  });
  out.sort(function (a, b) { return a.v - b.v; });
  return out;
}
function kItem(fn, key) {
  var list = catalog(fn), i;
  for (i = 0; i < list.length; i++) if (list[i].key === key) return list[i];
  return null;
}
function nearest(fn, v) {
  var list = catalog(fn), best = list[0], d = 1e9, i, dd;
  for (i = 0; i < list.length; i++) {
    dd = Math.abs(list[i].v - v);
    if (dd < d) { d = dd; best = list[i]; }
  }
  return best.key;
}
function fmtDeg(x) {
  if (!isFinite(x)) return "";
  var ax = Math.abs(x), twice = Math.round(ax * 2), t, n, w;
  if (Math.abs(ax * 2 - twice) < 1e-5) {
    if (twice % 2 === 0) {
      n = (x < 0 ? -1 : 1) * (twice / 2);
      return n === 0 ? "0" : String(n);
    }
    w = Math.floor(twice / 2);
    return (x < 0 ? "-" : "") + w + ".5";
  }
  t = Math.floor(ax * 10 + 0.5 + 1e-9);
  if (t === 0) return "0";
  return (x < 0 ? "-" : "") + (t / 10).toFixed(1);
}
function degTex(x) {
  var s = fmtDeg(x);
  return (s.charAt(0) === "-" ? "-" + s.slice(1) : s) + "^\\circ";
}
function kPlain(key) {
  var neg = key.charAt(0) === "-", body = neg ? key.slice(1) : key;
  var map = { "0": "0", "1/2": "1/2", "sqrt2/2": "√2/2", "sqrt3/2": "√3/2", "1": "1", "3/2": "3/2", "5/13": "5/13", "1/sqrt3": "1/√3", "4/5": "4/5", "sqrt3": "√3" };
  return (neg ? "−" : "") + (map[body] || body);
}
function principal(fn, k) {
  if ((fn === "sin" || fn === "cos") && (k < -1 - 1e-12 || k > 1 + 1e-12)) return null;
  var rows = EXACT[fn], i, c, rad;
  for (i = 0; i < rows.length; i++) if (Math.abs(rows[i][0] - k) < 1e-9) return { deg: rows[i][1], exact: true };
  c = fn === "tan" ? k : Math.max(-1, Math.min(1, k));
  rad = fn === "sin" ? Math.asin(c) : fn === "cos" ? Math.acos(c) : Math.atan(c);
  if (!isFinite(rad)) return null;
  return { deg: rad * 180 / Math.PI, exact: false };
}
function nearMod(d, p) {
  var r = Math.abs(d) % p;
  return r < 1e-6 || Math.abs(r - p) < 1e-6;
}
function inside(th, lo, hi, openL, openR) {
  var e = 1e-7;
  if (th < lo - e || th > hi + e) return false;
  if (Math.abs(th - lo) <= e) return !openL;
  if (Math.abs(th - hi) <= e) return !openR;
  return th > lo && th < hi;
}
function asymptotes(n, lo, hi) {
  var out = [], m0 = Math.floor((n * lo - 90) / 180) - 2, m1 = Math.ceil((n * hi - 90) / 180) + 2, m, th;
  for (m = m0; m <= m1; m++) {
    th = (90 + 180 * m) / n;
    if (th > lo + 1e-8 && th < hi - 1e-8) out.push(th);
  }
  return out;
}
function solve(fn, n, k, lo, hi, openL, openR) {
  var out = { impossible: false, sols: [], alpha: null, second: null, same: false, exact: false };
  var p, period, second, same, bases, raw, seen;
  if (!(n > 0) || !(hi > lo)) { out.impossible = true; return out; }
  p = principal(fn, k);
  if (!p) { out.impossible = true; return out; }
  period = fn === "tan" ? 180 : 360;
  second = fn === "sin" ? 180 - p.deg : fn === "cos" ? 360 - p.deg : p.deg + 180;
  same = fn === "tan" || nearMod(second - p.deg, period);
  bases = same ? [p.deg] : [p.deg, second];
  raw = [];
  bases.forEach(function (b) {
    var m0 = Math.floor((lo * n - b) / period) - 1, m1 = Math.ceil((hi * n - b) / period) + 1, m, th;
    for (m = m0; m <= m1; m++) {
      th = (b + period * m) / n;
      if (fn === "tan" && Math.abs(Math.cos(n * th * Math.PI / 180)) < 1e-8) continue;
      if (inside(th, lo, hi, openL, openR)) raw.push(th);
    }
  });
  raw.sort(function (a, b) { return a - b; });
  seen = [];
  raw.forEach(function (th) { if (!seen.length || Math.abs(th - seen[seen.length - 1]) > 1e-6) seen.push(th); });
  out.sols = seen;
  out.alpha = p.deg;
  out.second = second;
  out.same = same;
  out.exact = p.exact;
  return out;
}
function intervalFor(id, n, fn) {
  if (id === "full") return { id: id, lo: 0, hi: 360, openL: false, openR: false };
  if (id === "half") return { id: id, lo: 0, hi: 180, openL: true, openR: true };
  if (id === "turns") return { id: id, lo: 0, hi: n * 360, openL: false, openR: false };
  if (id === "sym") return { id: id, lo: -180, hi: 180, openL: false, openR: false };
  if (fn === "cos") return { id: "principal", lo: 0, hi: 180, openL: false, openR: false };
  if (fn === "tan") return { id: "principal", lo: -90, hi: 90, openL: true, openR: true };
  return { id: "principal", lo: -90, hi: 90, openL: false, openR: false };
}
function fnCmd(fn) { return fn === "sin" ? "\\sin" : fn === "cos" ? "\\cos" : "\\tan"; }
function eqTex(fn, n, L, tex) { return fnCmd(fn) + " " + (n === 1 ? L : n + L) + "=" + tex; }
function boundTex(iv, L) { return degTex(iv.lo) + (iv.openL ? "<" : "\\le") + L + (iv.openR ? "<" : "\\le") + degTex(iv.hi); }
function invOf(fn, tex) { return fnCmd(fn) + "^{-1}\\left(" + tex + "\\right)"; }
function genTex(L, num, per, n) {
  var body = num + "+" + per + "^\\circ m";
  return n === 1 ? L + "=" + body : L + "=\\frac{" + body + "}{" + n + "}";
}
function magTex(fn, key) {
  var item = kItem(fn, key);
  if (!item || item.v === 0) return "0";
  if (item.v < 0) {
    var pos = kItem(fn, key.slice(1));
    return pos ? pos.tex : item.tex.slice(1);
  }
  return item.tex;
}
function norm360(d) {
  var x = ((d % 360) + 360) % 360;
  return x < 1e-6 || Math.abs(x - 360) < 1e-6 ? 0 : x;
}
function castBases(fn, k, alpha) {
  var raw;
  if (fn === "sin") {
    if (k > 1e-12) raw = [["\\alpha", alpha], ["180^\\circ-\\alpha", 180 - alpha]];
    else if (k < -1e-12) raw = [["180^\\circ+\\alpha", 180 + alpha], ["360^\\circ-\\alpha", 360 - alpha]];
    else raw = [["\\alpha", 0], ["180^\\circ-\\alpha", 180]];
  } else if (fn === "cos") {
    if (Math.abs(k) <= 1e-12) raw = [["\\alpha", 90], ["180^\\circ+\\alpha", 270]];
    else if (k > 0) raw = [["\\alpha", alpha], ["360^\\circ-\\alpha", 360 - alpha]];
    else raw = [["180^\\circ-\\alpha", 180 - alpha], ["180^\\circ+\\alpha", 180 + alpha]];
  } else if (Math.abs(k) <= 1e-12) raw = [["\\alpha", 0]];
  else if (k > 0) raw = [["\\alpha", alpha], ["\\alpha+180^\\circ", alpha + 180]];
  else raw = [["180^\\circ-\\alpha", 180 - alpha], ["360^\\circ-\\alpha", 360 - alpha]];
  var out = [], seen = [];
  raw.forEach(function (row) {
    var nrm = norm360(row[1]);
    if (seen.some(function (s) { return Math.abs(s - nrm) < 1e-4; })) return;
    seen.push(nrm);
    out.push({ expr: row[0], deg: row[1] });
  });
  return out;
}
function castLines(fn, key, k, n, L) {
  var acute = principal(fn, Math.abs(k));
  var lines = [fnCmd(fn) + "\\alpha=" + magTex(fn, key), "\\alpha=" + degTex(acute.deg)];
  var bases = castBases(fn, k, acute.deg);
  var per = fn === "tan" ? "180" : "360";
  var gens = fn === "tan" ? [bases[0]] : bases;
  bases.forEach(function (b) {
    if (b.expr !== "\\alpha") lines.push(b.expr + "=" + degTex(b.deg));
  });
  gens.forEach(function (b) { lines.push(genTex(L, b.expr, per, n)); });
  return lines;
}
function showPrincipal(spec, iv) {
  return iv.id === "principal" && spec.section !== "P1-5.6" && spec.section !== "P1-5.8";
}
function model(spec) {
  var fn = spec.fn, n = spec.n, item = kItem(fn, spec.key), k = item ? item.v : 0, tex = item ? item.tex : "0";
  var L = spec.letter === "x" ? "x" : "\\theta";
  var iv = spec.lo != null ? { id: "custom", lo: +spec.lo, hi: +spec.hi, openL: !!spec.openL, openR: !!spec.openR } : intervalFor(spec.interval, n, fn);
  var sol = solve(fn, n, k, iv.lo, iv.hi, iv.openL, iv.openR);
  var lines = [eqTex(fn, n, L, tex), boundTex(iv, L)];
  if (!sol.impossible && showPrincipal(spec, iv)) {
    lines.push("\\alpha=" + invOf(fn, tex));
    if (n === 1) lines.push(L + "=\\alpha");
    lines.push("\\alpha=" + degTex(sol.alpha));
    lines.push((fn === "sin" ? "180^\\circ-\\alpha" : fn === "cos" ? "360^\\circ-\\alpha" : "\\alpha+180^\\circ") + "=" + degTex(sol.second));
    lines.push(genTex(L, "\\alpha", fn === "tan" ? "180" : "360", n));
    if (!sol.same) lines.push(genTex(L, fn === "cos" ? "360^\\circ-\\alpha" : "180^\\circ-\\alpha", fn === "tan" ? "180" : "360", n));
  } else if (!sol.impossible) lines.push.apply(lines, castLines(fn, spec.key, k, n, L));
  return { lines: lines, sols: sol.sols, count: sol.sols.length, impossible: sol.impossible, plain: sol.sols.length ? sol.sols.map(fmtDeg).join(",") : "none", iv: iv, k: k, key: spec.key, fn: fn, n: n, alpha: sol.alpha };
}
var PRESETS = {
  "P1-5.5": { source: "P1-5.5-QC1-gen", fn: "sin", n: 1, key: "5/13", interval: "principal", letter: "θ" },
  "P1-5.6": { source: "P1-5.6-QC1-gen", fn: "sin", n: 2, key: "1/2", interval: "full", letter: "θ" },
  "P1-5.8": { source: "P1-5.8-QC2-gen", fn: "tan", n: 3, key: "1", interval: "half", letter: "x" }
};
var SHOW = {
  "P1-5.6-QC1-gen": { fn: "sin", n: 2, key: "1/2", interval: "full" },
  "P1-5.6-QC2-gen": { fn: "cos", n: 1, key: "1/2", lo: 0, hi: 720, openL: false, openR: false },
  "P1-5.6-QC3-gen": { fn: "tan", n: 1, key: "1", interval: "full" },
  "P1-5.8-QC1-gen": { fn: "tan", n: 1, key: "4/5", interval: "half" },
  "P1-5.8-QC2-gen": { fn: "tan", n: 3, key: "1", interval: "half" },
  "P1-5.8-QC3-gen": { fn: "tan", n: 2, key: "sqrt3", interval: "half" }
};
var QUESTIONS = {
  "P1-5.5": ["P1-5.5-QC1-gen", "P1-5.5-QC2-gen", "P1-5.5-QC3-gen"],
  "P1-5.6": ["P1-5.6-QC1-gen", "P1-5.6-QC2-gen", "P1-5.6-QC3-gen"],
  "P1-5.8": ["P1-5.8-QC1-gen", "P1-5.8-QC2-gen", "P1-5.8-QC3-gen"]
};
var SKIP = ["P1-5.5-QC1-gen", "P1-5.5-QC2-gen", "P1-5.5-QC3-gen"];
var api = { catalog: catalog, kItem: kItem, nearest: nearest, fmtDeg: fmtDeg, kPlain: kPlain, solve: solve, asymptotes: asymptotes, intervalFor: intervalFor, model: model, presets: PRESETS, show: SHOW, questions: QUESTIONS, skip: SKIP };
if (!root || !root.document) {
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  return;
}
var SVG_NS = "http://www.w3.org/2000/svg";
var SCORE_KEY = "ms-task-score";
var clipSeq = 0;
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
function ns(name, attrs) {
  var node = root.document.createElementNS(SVG_NS, name);
  Object.keys(attrs || {}).forEach(function (k) { if (attrs[k] != null) node.setAttribute(k, String(attrs[k])); });
  return node;
}
function jax(nodes) {
  var p = root.msTypeset ? root.msTypeset(nodes) : (root.MathJax && root.MathJax.typesetPromise ? root.MathJax.typesetPromise(nodes) : null);
  if (p && p.catch) p.catch(function () {});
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
function yOf(fn, n, th) {
  var a = n * th * Math.PI / 180;
  if (fn === "tan" && Math.abs(Math.cos(a)) < 1e-3) return NaN;
  return fn === "sin" ? Math.sin(a) : fn === "cos" ? Math.cos(a) : Math.tan(a);
}
function yBoundFor(fn, k) {
  var a = Math.abs(k);
  return fn === "tan" ? Math.max(2.4, a + 0.7) : Math.max(1.45, a + 0.4);
}
function tickStep(span) {
  if (span <= 200) return 45;
  if (span <= 420) return 90;
  if (span <= 900) return 180;
  if (span <= 1500) return 360;
  return 720;
}
function ticks(lo, hi) {
  var step = tickStep(hi - lo), out = [], t = Math.ceil((lo - 1e-6) / step) * step, seen = {};
  for (; t <= hi + 1e-6; t += step) out.push(t);
  if (!out.length || Math.abs(out[0] - lo) > step * 0.25) out.unshift(lo);
  if (Math.abs(out[out.length - 1] - hi) > step * 0.25) out.push(hi);
  return out.filter(function (v) {
    var k = fmtDeg(v);
    if (seen[k]) return false;
    seen[k] = 1;
    return true;
  });
}
function mount(host) {
  var sec = sectionId(host);
  var preset = PRESETS[sec] || PRESETS["P1-5.6"];
  var state = { fn: preset.fn, n: preset.n, key: preset.key, interval: preset.interval, custom: null, present: false, letter: preset.letter };
  var clip = "msTrigClip" + (++clipSeq);
  host.classList.add("ms-ch6");
  var plot = el("div", "ms-ch6-plotcard");
  var svg = ns("svg", { role: "img", class: "ms-trig-svg" });
  var formula = el("div", "ms-ch6-formula");
  var countEl = el("p", "ms-trig-count", "");
  countEl.setAttribute("aria-live", "polite");
  var solsEl = el("p", "ms-trig-sols", "");
  plot.appendChild(svg);
  plot.appendChild(formula);
  plot.appendChild(countEl);
  plot.appendChild(solsEl);
  var card = el("div", "ms-ch6-card");
  card.appendChild(el("p", "ms-ch6-h", "Trigonometric equation"));
  var fnSeg = el("div", "ms-ch6-seg");
  fnSeg.setAttribute("role", "group");
  fnSeg.setAttribute("aria-label", "Function");
  var fnBtns = {};
  ["sin", "cos", "tan"].forEach(function (name) {
    var b = btn(name, function () { setFn(name); }, name);
    fnSeg.appendChild(b);
    fnBtns[name] = b;
  });
  var nRow = el("div", "ms-trig-row");
  var nDown = btn("−", function () { state.n = Math.max(1, state.n - 1); touch(); }, "Decrease n");
  var nUp = btn("+", function () { state.n = Math.min(6, state.n + 1); touch(); }, "Increase n");
  var nVal = el("span", "ms-trig-val", "");
  nRow.appendChild(el("span", "ms-trig-k", "n"));
  nRow.appendChild(nDown);
  nRow.appendChild(nVal);
  nRow.appendChild(nUp);
  var kRow = el("div", "ms-trig-row");
  var kDown = btn("−", function () { stepK(-1); }, "Decrease k");
  var kUp = btn("+", function () { stepK(1); }, "Increase k");
  var kSlider = root.document.createElement("input");
  kSlider.type = "range";
  kSlider.min = "0";
  kSlider.step = "1";
  kSlider.setAttribute("aria-label", "Value of k");
  var kVal = el("span", "ms-trig-kval", "");
  kRow.appendChild(el("span", "ms-trig-k", "k"));
  kRow.appendChild(kDown);
  kRow.appendChild(kSlider);
  kRow.appendChild(kUp);
  kRow.appendChild(kVal);
  var presets = el("div", "ms-trig-presets");
  presets.setAttribute("role", "group");
  presets.setAttribute("aria-label", "Interval");
  var letter = state.letter;
  var presetBtns = {};
  [["full", "0 ≤ " + letter + " ≤ 360", "0 to 360 degrees, including the ends"], ["half", "0 < " + letter + " < 180", "0 to 180 degrees, excluding the ends"], ["turns", "0 ≤ " + letter + " ≤ n×360", "0 to n times 360 degrees, including the ends"], ["sym", "−180 to 180", "negative 180 degrees to 180 degrees"], ["principal", "principal", "Principal range"]].forEach(function (row) {
    var b = btn(row[1], function () { state.interval = row[0]; state.custom = null; touch(); }, row[2]);
    presets.appendChild(b);
    presetBtns[row[0]] = b;
  });
  var presentBtn = btn("Present", function () { state.present ? exitPresent() : enterPresent(); }, "Present");
  var resetBtn = btn("Reset", function () { applySpec(preset); }, "Reset");
  var actions = el("div", "ms-trig-actions");
  actions.appendChild(presentBtn);
  actions.appendChild(resetBtn);
  card.appendChild(fnSeg);
  card.appendChild(nRow);
  card.appendChild(kRow);
  card.appendChild(presets);
  card.appendChild(actions);
  var qs = el("details", "ms-trig-qs");
  host.appendChild(plot);
  host.appendChild(card);
  host.appendChild(qs);
  kSlider.addEventListener("input", function () {
    var list = catalog(state.fn);
    state.key = (list[+kSlider.value] || list[0]).key;
    touch();
  });
  host.addEventListener("keydown", function (e) {
    if (!state.present || e.key !== "Escape") return;
    var tag = e.target && e.target.tagName;
    if (tag === "INPUT" || tag === "SELECT" || tag === "TEXTAREA") return;
    exitPresent();
  }, true);
  root.document.addEventListener("fullscreenchange", function () {
    if (state.present && root.document.fullscreenElement !== host && !host.classList.contains("ms-trig-fallback")) exitPresent();
  });
  if (root.ResizeObserver) new root.ResizeObserver(function () { draw(model(specNow())); }).observe(host);
  function specNow() {
    var spec = { fn: state.fn, n: state.n, key: state.key, letter: state.letter, section: sec };
    if (state.interval === "custom" && state.custom) {
      spec.lo = state.custom.lo;
      spec.hi = state.custom.hi;
      spec.openL = state.custom.openL;
      spec.openR = state.custom.openR;
    } else spec.interval = state.interval;
    return spec;
  }
  function setFn(fn) {
    var cur = kItem(state.fn, state.key);
    state.fn = fn;
    state.key = nearest(fn, cur ? cur.v : 0);
    touch();
  }
  function stepK(d) {
    var list = catalog(state.fn), i = 0;
    list.forEach(function (it, idx) { if (it.key === state.key) i = idx; });
    state.key = list[Math.max(0, Math.min(list.length - 1, i + d))].key;
    touch();
  }
  function touch() {
    host.setAttribute("data-source", "");
    render();
  }
  function enterPresent() {
    state.present = true;
    host.classList.add("ms-trig-live");
    var req = host.requestFullscreen;
    if (req) {
      var pending = req.call(host);
      if (pending && pending.catch) pending.catch(function () { host.classList.add("ms-trig-fallback"); render(); });
    } else host.classList.add("ms-trig-fallback");
    render();
  }
  function exitPresent() {
    if (!state.present) return;
    state.present = false;
    host.classList.remove("ms-trig-live", "ms-trig-fallback");
    if (root.document.fullscreenElement === host && root.document.exitFullscreen) {
      var pending = root.document.exitFullscreen();
      if (pending && pending.catch) pending.catch(function () {});
    }
    render();
  }
  function paintMath(lines) {
    var key = lines.join("\n");
    if (formula.getAttribute("data-tex") === key) return;
    formula.setAttribute("data-tex", key);
    while (formula.firstChild) formula.removeChild(formula.firstChild);
    var nodes = lines.map(function (line) {
      var s = el("span", "ms-trig-eq");
      s.textContent = "\\(" + line + "\\)";
      formula.appendChild(s);
      return s;
    });
    jax(nodes);
  }
  function draw(view) {
    var w = svg.clientWidth, h = svg.clientHeight;
    if (!(w > 40) || !(h > 40)) return;
    var iv = view.iv, lo = iv.lo, hi = iv.hi, fn = view.fn, n = view.n, k = view.k;
    var bound = yBoundFor(fn, k), padL = 34, padR = 14, padT = 8, padB = 18;
    var plotH = h - padT - padB;
    function X(th) { return padL + (th - lo) / (hi - lo) * (w - padL - padR); }
    function Y(v) { return padT + (bound - v) / (2 * bound) * plotH; }
    while (svg.firstChild) svg.removeChild(svg.firstChild);
    svg.setAttribute("viewBox", "0 0 " + w + " " + h);
    function add(tag, attrs) {
      var node = ns(tag, attrs);
      svg.appendChild(node);
      return node;
    }
    var defs = add("defs", {});
    var cp = ns("clipPath", { id: clip });
    cp.appendChild(ns("rect", { x: padL, y: padT, width: w - padL - padR, height: plotH }));
    defs.appendChild(cp);
    add("rect", { x: padL, y: padT, width: w - padL - padR, height: plotH, class: "ms-trig-bg" });
    var band = fn === "cos" ? [0, 180 / n] : [-90 / n, 90 / n];
    var b0 = Math.max(lo, band[0]), b1 = Math.min(hi, band[1]);
    if (b1 - b0 > (hi - lo) * 0.004) add("rect", { x: X(b0), y: padT, width: Math.max(1, X(b1) - X(b0)), height: plotH, class: "ms-trig-band" });
    if (fn !== "tan") [-1, 1].forEach(function (v) {
      add("line", { x1: padL, y1: Y(v), x2: w - padR, y2: Y(v), class: "ms-trig-grid", "clip-path": "url(#" + clip + ")" });
    });
    add("line", { x1: padL, y1: Y(0), x2: w - padR, y2: Y(0), class: "ms-trig-axis" });
    add("line", { x1: padL, y1: padT + plotH, x2: padL, y2: padT, class: "ms-trig-axis" });
    if (fn === "tan") asymptotes(n, lo, hi).forEach(function (th) {
      add("line", { x1: X(th), y1: padT, x2: X(th), y2: padT + plotH, class: "ms-trig-asym", "clip-path": "url(#" + clip + ")" });
    });
    var step = (hi - lo) / 640, pts = [], branches = [], t, y;
    for (t = lo; t <= hi + step * 0.5; t += step) {
      y = yOf(fn, n, Math.min(t, hi));
      if (!isFinite(y) || Math.abs(y) > bound * 1.05) {
        if (pts.length > 1) branches.push(pts);
        pts = [];
      } else pts.push(X(Math.min(t, hi)).toFixed(1) + "," + Y(y).toFixed(1));
    }
    if (pts.length > 1) branches.push(pts);
    branches.forEach(function (p) {
      add("polyline", { points: p.join(" "), class: "ms-trig-curve", "clip-path": "url(#" + clip + ")" });
    });
    add("line", { x1: padL, y1: Y(k), x2: w - padR, y2: Y(k), class: "ms-trig-k", "clip-path": "url(#" + clip + ")" });
    var fs = state.present ? 16 : 11;
    ticks(lo, hi).forEach(function (th) {
      var x = X(th), anchor = x < padL + 14 ? "start" : x > w - padR - 16 ? "end" : "middle";
      add("line", { x1: x, y1: Y(0) - 3, x2: x, y2: Y(0) + 3, class: "ms-trig-tick" });
      var lab = add("text", { x: x, y: h - 4, "text-anchor": anchor, "font-size": fs, class: "ms-trig-lab" });
      var s = fmtDeg(th);
      lab.textContent = (s.charAt(0) === "-" ? "−" + s.slice(1) : s) + "°";
    });
    [-1, 0, 1].concat(fn === "tan" ? [-2, 2] : []).forEach(function (v) {
      if (v === 0 || Math.abs(v) > bound - 0.2) return;
      add("text", { x: padL - 4, y: Y(v) + 3, "text-anchor": "end", "font-size": fs, class: "ms-trig-lab" }).textContent = String(v);
    });
    if (Math.abs(k) > 1 && fn !== "tan") {
      add("text", { x: w - padR - 2, y: Math.max(padT + 12, Y(k) - 4), "text-anchor": "end", "font-size": fs, class: "ms-trig-lab" }).textContent = kPlain(view.key);
    }
    add("circle", { cx: X(lo), cy: Y(0), r: iv.openL ? 3.2 : 2.5, class: iv.openL ? "ms-trig-open" : "ms-trig-shut" });
    add("circle", { cx: X(hi), cy: Y(0), r: iv.openR ? 3.2 : 2.5, class: iv.openR ? "ms-trig-open" : "ms-trig-shut" });
    var closed = solve(fn, n, k, lo, hi, false, false);
    closed.sols.forEach(function (th) {
      if ((iv.openL && Math.abs(th - lo) < 1e-5) || (iv.openR && Math.abs(th - hi) < 1e-5)) {
        add("circle", { cx: X(th), cy: Y(k), r: state.present ? 6 : 4.2, class: "ms-trig-excl" });
      }
    });
    view.sols.forEach(function (th) {
      add("circle", { cx: X(th), cy: Y(k), r: state.present ? 6 : 4.2, class: "ms-trig-dot" });
    });
    svg.setAttribute("aria-label", "Graph of y = " + fn + (n === 1 ? " " + state.letter : " " + n + state.letter) + " and y = " + kPlain(view.key) + ", " + (view.count ? view.count + (view.count === 1 ? " solution" : " solutions") : "no solutions"));
    host.setAttribute("data-ready", "1");
  }
  function render() {
    var view = model(specNow());
    var list = catalog(state.fn), idx = 0;
    list.forEach(function (it, i) { if (it.key === state.key) idx = i; });
    host.setAttribute("data-present", state.present ? "1" : "0");
    host.setAttribute("data-fn", state.fn);
    host.setAttribute("data-n", String(state.n));
    host.setAttribute("data-k", state.key);
    host.setAttribute("data-interval", view.iv.id);
    host.setAttribute("data-sols", view.plain);
    host.setAttribute("data-nsols", String(view.count));
    host.setAttribute("data-none", view.impossible ? "1" : "0");
    presentBtn.setAttribute("aria-pressed", state.present ? "true" : "false");
    ["sin", "cos", "tan"].forEach(function (name) { fnBtns[name].setAttribute("aria-pressed", state.fn === name ? "true" : "false"); });
    Object.keys(presetBtns).forEach(function (id) { presetBtns[id].setAttribute("aria-pressed", view.iv.id === id ? "true" : "false"); });
    presetBtns.principal.textContent = state.fn === "cos" ? "0 ≤ " + state.letter + " ≤ 180" : state.fn === "tan" ? "−90 < " + state.letter + " < 90" : "−90 ≤ " + state.letter + " ≤ 90";
    nVal.textContent = String(state.n);
    nDown.disabled = state.n <= 1;
    nUp.disabled = state.n >= 6;
    kSlider.max = String(list.length - 1);
    if (root.document.activeElement !== kSlider) kSlider.value = String(idx);
    kSlider.setAttribute("aria-valuetext", kPlain(state.key));
    kVal.textContent = kPlain(state.key);
    kDown.disabled = idx <= 0;
    kUp.disabled = idx >= list.length - 1;
    paintMath(view.lines);
    formula.setAttribute("data-plain", view.plain);
    countEl.textContent = view.count === 1 ? "1 solution" : view.count ? view.count + " solutions" : "no solutions";
    countEl.className = "ms-trig-count" + (view.count ? "" : " none");
    solsEl.hidden = !view.count;
    solsEl.textContent = view.sols.map(function (th) {
      var s = fmtDeg(th);
      return (s.charAt(0) === "-" ? "−" + s.slice(1) : s) + "°";
    }).join(", ");
    draw(view);
  }
  function applySpec(spec) {
    state.fn = spec.fn;
    state.n = spec.n;
    state.key = spec.key;
    if (spec.letter) state.letter = spec.letter;
    if (spec.lo != null) {
      state.interval = "custom";
      state.custom = { lo: +spec.lo, hi: +spec.hi, openL: !!spec.openL, openR: !!spec.openR };
    } else {
      state.interval = spec.interval;
      state.custom = null;
    }
    host.setAttribute("data-source", spec.source || "");
    render();
  }
  applySpec(preset);
  loadQuestions(qs, sec, QUESTIONS[sec] || [], function (spec) { applySpec(spec); });
  host._apply = applySpec;
}
function fillShow(P, t, env) {
  var out = String(t || "").replace(/\{(\w+)\|(\w+)\}/g, function (_, name, f) { return P.fmt(env[name], f); });
  out = out.replace(/\{\{/g, "{").replace(/\}\}/g, "}");
  if (root.msBank && root.msBank.polishGenerated) out = root.msBank.polishGenerated(out);
  return out;
}
function paintQ(box, task, P, applySpec) {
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
    card.appendChild(btn("Show on the widget", function () {
      applySpec(Object.assign({ source: task.id }, SHOW[task.id]));
      var plot = box.parentNode && box.parentNode.querySelector(".ms-ch6-plotcard");
      if (plot && plot.scrollIntoView) plot.scrollIntoView({ block: "nearest" });
    }, "Show on the widget"));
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
  if (auto) tools.appendChild(btn("Check", grade, "Check"));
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
      if (!sol.hidden) jax([sol]);
    }, "Show solution");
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
function loadQuestions(box, id, ids, applySpec) {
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
      paintQ(box, task, P, applySpec);
      added += 1;
    });
    if (added) {
      box.insertBefore(el("summary", "ms-trig-sum", "Practice questions (" + added + ")"), box.firstChild);
      jax([box]);
      box.setAttribute("data-count", String(added));
    }
  }).catch(function () {});
}
function register() {
  if (!root.msGraph || !root.msWidget || !root.msWidget.kinds) {
    setTimeout(register, 30);
    return;
  }
  var W = root.msWidget;
  if (W.kinds.__trigsolve) { if (W.scan) W.scan(root.document); return; }
  W.kinds.__trigsolve = true;
  W.kinds["trig-equation"] = function (node) {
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
