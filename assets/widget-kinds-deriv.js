(function (root) {
"use strict";
var NAMES = "sqrt|sin|cos|tan|sec|cosec|cot|ln|log|exp|abs|pi";
function fillRaw(t, env) {
  return String(t || "").replace(/\{(\w+)\|(\w+)\}/g, function (_, name) {
    var v = env[name];
    if (typeof v === "number" && isFinite(v) && Math.abs(v - Math.round(v)) < 1e-9) return String(Math.round(v));
    return String(v);
  });
}
function latexToExpr(src) {
  var s = String(src).replace(/\s+/g, ""), guard = 0;
  while (guard++ < 8 && /\\[dt]frac\{/.test(s)) s = s.replace(/\\[dt]frac\{([^{}]*)\}\{([^{}]*)\}/g, "($1)/($2)");
  s = s.replace(/\\sqrt\{([^{}]*)\}/g, "sqrt($1)");
  s = s.replace(/\\left|\\right|\\,|\\!/g, "");
  s = s.replace(/\\mathrm\{([^{}]*)\}/g, "$1");
  s = s.replace(/\^\{([^{}]*)\}/g, "^($1)");
  s = s.replace(/[{}]/g, "");
  s = s.replace(/\\times/g, "*").replace(/\u2212/g, "-");
  return s;
}
function curveFromMath(src) {
  var re = /\\\(([\s\S]*?)\\\)|\\\[([\s\S]*?)\\\]/g, m, found = null;
  while ((m = re.exec(String(src)))) {
    var body = (m[1] || m[2] || "").replace(/\s+/g, "");
    var hit = body.match(/^(?:y|f\(x\))=(.+)$/);
    if (hit) { found = hit[1]; break; }
  }
  if (!found) return null;
  var expr = latexToExpr(found);
  var rest = expr.replace(new RegExp(NAMES, "g"), "").replace(/[x0-9eE+\-*/^().]/g, "");
  if (!expr || rest) return null;
  return expr;
}
if (!root || !root.document) {
  if (typeof module !== "undefined" && module.exports) module.exports = { fillRaw: fillRaw, curveFromMath: curveFromMath, latexToExpr: latexToExpr };
  return;
}
var G, C, COL, el, btn, fillSelect, check, numRange, textIn, typeset, watchShow, bindKeys, Plot;
function useCore() {
  G = root.msGraph;
  C = G; COL = G.COL; el = G.el; btn = G.btn; fillSelect = G.fillSelect; check = G.check;
  numRange = G.numRange; textIn = G.textIn; typeset = G.typeset; watchShow = G.watchShow; bindKeys = G.bindKeys; Plot = G.Plot;
}
function shortNum(v) {
  if (!isFinite(v)) return "undefined";
  var s = C.nice(v);
  return s.length > 8 ? C.fmt(v, 3) : s;
}
function plain(v) {
  if (!isFinite(v)) return "\\text{undefined}";
  return C.nice(v).replace(/\u2212/g, "-");
}
function tangentTex(x, y, m) {
  if (!isFinite(x) || !isFinite(y) || !isFinite(m)) return "\\text{no tangent}";
  var c = y - m * x;
  var ms = plain(m), cs = plain(Math.abs(c));
  var term = ms === "0" ? "" : ms === "1" ? "x" : ms === "-1" ? "-x" : ms + "x";
  if (cs === "0") return "y=" + (term || "0");
  if (!term) return "y=" + (c < 0 ? "-" : "") + cs;
  return "y=" + term + (c < 0 ? "-" : "+") + cs;
}
function row(label, f, x, r) { return { label: label, f: f, x: x, r: r }; }
var SECTIONS = {
  "IGCSE-18.7": { second: true, qs: ["IGCSE-18.7-QC1-gen", "IGCSE-18.7-QC2-gen", "IGCSE-18.7-QC3-gen"], presets: [
    row("y = x\u00b2", "x^2", 1, [-3, 3, -1, 9]),
    row("y = 3x\u2074 \u2212 5x + 2", "3x^4-5x+2", 1, [-1.6, 1.6, -4, 10]),
    row("y = x\u00b3 \u2212 4x", "x^3-4x", 2, [-3, 3, -6, 6]),
    row("y = x\u00b2 \u2212 x", "x^2-x", 3, [-2, 4, -1, 8]),
    row("y = x\u00b3 \u2212 3x + 1", "x^3-3x+1", 0, [-2.5, 2.5, -4, 6]),
    row("y = x\u2074 \u2212 4x\u00b3", "x^4-4x^3", 2, [-1.2, 4.6, -32, 6])
  ]},
  "P1-7.1": { second: false, qs: ["P1-7.1-QC1-gen", "P1-7.1-QC2-gen", "P1-7.1-QC3-gen"], presets: [
    row("y = 4x\u00b3 \u2212 2/x + 5", "4x^3-2/x+5", 1, [-2, 2, -8, 16]),
    row("y = x\u00b3 \u2212 4x\u00b2", "x^3-4x^2", 1, [-1, 5, -12, 4]),
    row("y = 2x\u00b3 \u2212 5x", "2x^3-5x", 2, [-2.5, 2.5, -8, 8]),
    row("y = 6\u221ax + 2x\u00b2", "6sqrt(x)+2x^2", 4, [-0.2, 6, -1, 40]),
    row("y = x\u00b2 + 3x", "x^2+3x", 2, [-5, 2, -4, 6]),
    row("y = 3x\u00b3 \u2212 6x\u00b2 + 4x + 2", "3x^3-6x^2+4x+2", 1, [-1, 3, -1, 12])
  ]},
  "P1-7.3": { second: false, normal: true, qs: ["P1-7.3-QC1-gen", "P1-7.3-QC2-gen", "P1-7.3-QC3-gen"], presets: [
    row("y = x\u00b3 \u2212 2x", "x^3-2x", 2, [-2.2, 2.6, -4, 8]),
    row("y = x\u00b2 \u2212 4x + 7", "x^2-4x+7", 3, [-1, 5, 2, 12]),
    row("y = 2x\u00b2 + 3x + 1", "2x^2+3x+1", 1, [-3, 2, -1, 12]),
    row("y = x\u00b2 + 2x + 1", "x^2+2x+1", 1, [-4, 2, -1, 8]),
    row("y = 3/(2x\u00b2 \u2212 5)", "3/(2x^2-5)", 2, [-3, 3, -8, 8])
  ]},
  "P1-7.4": { second: true, qs: ["P1-7.4-QC1-gen", "P1-7.4-QC2-gen", "P1-7.4-QC3-gen"], presets: [
    row("y = x\u2074 \u2212 3x\u00b2", "x^4-3x^2", 0.4, [-2.2, 2.2, -4, 6]),
    row("y = 2x\u2074 \u2212 x\u00b3 + 5x", "2x^4-x^3+5x", -1, [-1.8, 1.8, -8, 12]),
    row("y = 6/x\u00b2 + 4\u221ax", "6/x^2+4sqrt(x)", 1, [0.25, 4, 0, 24]),
    row("y = 2x\u00b3 + 3x\u00b2", "2x^3+3x^2", 1, [-2.5, 1.5, -2, 8])
  ]},
  "P1-8.1": { second: false, qs: ["P1-8.1-QC1-gen", "P1-8.1-QC2-gen", "P1-8.1-QC3-gen"], presets: [
    row("y = 2x\u00b3 \u2212 9x\u00b2 + 12x", "2x^3-9x^2+12x", 1.5, [-0.5, 4, -2, 8]),
    row("y = x\u00b3 + 3x\u00b2 + 5x", "x^3+3x^2+5x", 0, [-4, 2, -8, 12]),
    row("y = 1/(3x + 2) + x\u00b2", "1/(3x+2)+x^2", -2, [-4, -1.05, -1, 16]),
    row("y = x\u2075 \u2212 10x\u00b3 + 50x", "x^5-10x^3+50x", 1, [-2.5, 2.5, -40, 40])
  ]},
  "P1-8.2": { second: true, qs: ["P1-8.2-QC1-gen", "P1-8.2-QC2-gen", "P1-8.2-QC3-gen"], presets: [
    row("y = x\u00b3 \u2212 6x\u00b2 + 9x + 1", "x^3-6x^2+9x+1", 1, [-0.5, 5, -1, 10]),
    row("y = x + 4/x", "x+4/x", 2, [0.4, 6, 0, 12]),
    row("y = 2x + 1/(x \u2212 1)\u00b2", "2x+1/(x-1)^2", 2, [-1, 4, -2, 14])
  ]}
};
var SCORE_KEY = "ms-task-score";
function readStore(key) {
  try { return JSON.parse(localStorage.getItem(key) || "{}") || {}; } catch (e) { return {}; }
}
function saveScore(id, score, total) {
  var all = readStore(SCORE_KEY);
  all[id] = { score: score, total: total, kind: "machine" };
  try { localStorage.setItem(SCORE_KEY, JSON.stringify(all)); } catch (e) {}
  var row = { done: total > 0 && score === total, score: score, total: total };
  if (root.Progress && root.Progress.set) root.Progress.set(id, row);
  else {
    var prog = readStore("ms-progress");
    prog[id] = row;
    prog[id].updated = new Date().toISOString();
    try { localStorage.setItem("ms-progress", JSON.stringify(prog)); } catch (e2) {}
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
function sectionId(host) {
  var n = host.closest("[data-section]") || host.closest("[data-sec]");
  return n ? (n.getAttribute("data-section") || n.getAttribute("data-sec") || "") : "";
}
function mount(host) {
  var spec = SECTIONS[sectionId(host)] || SECTIONS["IGCSE-18.7"];
  var presets = spec.presets.concat([row("Custom function\u2026", spec.presets[0].f, spec.presets[0].x, spec.presets[0].r.slice())]);
  var state = { f: C.compile(presets[0].f), src: presets[0].f, x: presets[0].x, r: presets[0].r.slice(), dy: false, d2: false, normal: false, stats: [] };
  var nodes = {};
  host.classList.add("ms-ch6");
  var sh = { card: el("div", "ms-ch6-plotcard"), tools: el("div", "ms-ch6-tools"), canvas: document.createElement("canvas") };
  sh.canvas.setAttribute("aria-label", "Graph of y = f(x) with a draggable point and its tangent");
  var cv = el("div", "ms-ch6-cv");
  cv.appendChild(sh.canvas);
  sh.tools.appendChild(btn("ms-ch6-sq", "+", function () { plot.zoomCentre(1.5); }));
  sh.tools.appendChild(btn("ms-ch6-sq", "\u2212", function () { plot.zoomCentre(1 / 1.5); }));
  sh.tools.appendChild(btn("", "Reset view", function () { plot.resetView(); }));
  sh.tools.appendChild(el("span", "ms-ch6-hint", "drag the point \u00b7 drag empty space to pan \u00b7 scroll to zoom"));
  sh.card.appendChild(sh.tools);
  sh.card.appendChild(cv);
  nodes.stats = el("div", "ms-ch6-small");
  nodes.stats.setAttribute("aria-live", "polite");
  sh.card.appendChild(nodes.stats);
  var stack = el("div", "ms-ch6-stack");
  var card = el("div", "ms-ch6-card");
  card.appendChild(el("p", "ms-ch6-h", "Derivative explorer"));
  nodes.sel = document.createElement("select");
  nodes.sel.setAttribute("aria-label", "Choose a curve");
  fillSelect(nodes.sel, presets);
  nodes.fx = textIn("f of x");
  nodes.err = el("div", "ms-ch6-err", "");
  var xr = numRange("x", "0.01");
  nodes.xNum = xr.num;
  nodes.xRange = xr.range;
  var dy = check("Show the graph of y'", false);
  nodes.dy = dy.input;
  var d2 = spec.second ? check("Show the graph of y''", false) : null;
  if (d2) nodes.d2 = d2.input;
  var nm = spec.normal ? check("Show the normal", false) : null;
  if (nm) nodes.normal = nm.input;
  nodes.read = el("div", "ms-ch6-formula");
  nodes.read.setAttribute("aria-live", "polite");
  card.appendChild(el("label", "ms-ch6-small", "Choose a curve"));
  card.appendChild(nodes.sel);
  var form = el("div", "ms-ch6-row");
  form.appendChild(el("label", "", "f(x) ="));
  form.appendChild(nodes.fx);
  card.appendChild(form);
  card.appendChild(nodes.err);
  card.appendChild(el("div", "ms-ch6-small", "Use + \u2212 * / ^ , brackets, sin cos tan ln exp sqrt abs, pi, e."));
  card.appendChild(xr.row);
  card.appendChild(dy.lab);
  if (d2) card.appendChild(d2.lab);
  if (nm) card.appendChild(nm.lab);
  card.appendChild(nodes.read);
  stack.appendChild(card);
  host.appendChild(sh.card);
  host.appendChild(stack);
  var qs = el("details", "ms-deriv-qs");
  host.appendChild(qs);
  function windowOf() {
    var r = state.r, pad = Math.max(2, (r[1] - r[0]) * 0.35);
    return [r[0] - pad, r[1] + pad];
  }
  function refreshStats() {
    var w = windowOf();
    state.stats = C.stationaryPoints(state.f, w[0], w[1]);
    if (!state.stats.length) nodes.stats.textContent = "No stationary points in this window.";
    else nodes.stats.textContent = state.stats.map(function (s) {
      var name = s.kind === "max" ? "maximum" : s.kind === "min" ? "minimum" : "point of inflection";
      return name + " (" + shortNum(s.x) + ", " + shortNum(s.y) + ")";
    }).join("; ");
  }
  function paintRead() {
    var t = C.tangentAt(state.f, state.x);
    var parts = ["x=" + plain(t.x), "f(x)=" + plain(t.y), "f'(x)=" + plain(t.m), tangentTex(t.x, t.y, t.m)];
    var key = parts.join("|");
    if (nodes.read._key === key) return;
    nodes.read._key = key;
    clearTimeout(nodes.read._timer);
    nodes.read._timer = setTimeout(function () {
      if (nodes.read._key !== key) return;
      nodes.read.textContent = "";
      parts.forEach(function (tex) {
        var s = document.createElement("span");
        s.textContent = "\\(" + tex + "\\)";
        nodes.read.appendChild(s);
      });
      typeset(nodes.read);
    }, 40);
  }
  function syncX() {
    nodes.xNum.value = C.niceIn(state.x);
    nodes.xRange.min = state.r[0];
    nodes.xRange.max = state.r[1];
    var x = state.x;
    if (x < state.r[0]) x = state.r[0];
    if (x > state.r[1]) x = state.r[1];
    nodes.xRange.value = String(x);
  }
  function setX(x) {
    if (!isFinite(x)) return;
    state.x = x;
    syncX();
    paintRead();
    plot.requestRender();
  }
  function useFunction(src, x, range, keepView) {
    var f;
    try { f = C.compile(src); } catch (e) { nodes.err.textContent = e.message || "Check the expression."; return false; }
    nodes.err.textContent = "";
    state.f = f;
    state.src = src;
    if (nodes.fx.value !== src) nodes.fx.value = src;
    if (range) state.r = range.slice();
    if (isFinite(x)) state.x = x;
    refreshStats();
    syncX();
    paintRead();
    if (!keepView && state.r) plot.setRange(state.r[0], state.r[1], state.r[2], state.r[3]);
    else plot.requestRender();
    return true;
  }
  function loadCurve(expr, x) {
    nodes.sel.value = String(presets.length - 1);
    var f;
    try { f = C.compile(expr); } catch (e) { nodes.err.textContent = e.message || "Check the expression."; return; }
    var at = isFinite(x) ? x : 0;
    var near = C.stationaryPoints(f, at - 8, at + 8).filter(function (p) { return Math.abs(p.x - at) <= 5 && isFinite(p.y); });
    if (!isFinite(x) && near[0]) at = near[0].x;
    var xs = [at - 2, at + 2];
    near.forEach(function (p) { xs.push(p.x); });
    var x0 = Math.min.apply(null, xs), x1 = Math.max.apply(null, xs), span = Math.max(2, x1 - x0);
    x0 -= 0.3 * span; x1 += 0.3 * span;
    var core = [f(at)].filter(isFinite);
    near.forEach(function (p) { if (p.x >= x0 && p.x <= x1) core.push(p.y); });
    var clo = Math.min.apply(null, core), chi = Math.max.apply(null, core);
    if (!(chi > clo)) { clo = -4; chi = 4; }
    var limit = Math.max(8, (chi - clo) * 3), ys = core.slice(), i, t, y;
    for (i = 0; i <= 60; i++) {
      t = x0 + (x1 - x0) * i / 60;
      y = f(t);
      if (isFinite(y) && Math.abs(y) <= limit) ys.push(y);
    }
    if (!ys.length) ys = [-4, 4];
    var lo = Math.min.apply(null, ys), hi = Math.max.apply(null, ys), pad = 0.22 * (hi - lo) + 0.6;
    useFunction(expr, at, [x0, x1, lo - pad, hi + pad], false);
  }
  function draw(c, p) {
    if (!state.f) return;
    var items = [{ color: COL.navy, label: "y = f(x)" }];
    if (state.dy) items.push({ color: COL.teal, label: "y'", dash: [6, 4] });
    if (state.d2) items.push({ color: COL.red, label: "y''", dash: [2, 3] });
    if (state.normal) items.push({ color: COL.gold, label: "normal", dash: [4, 3] });
    items.push({ color: COL.amber, label: "tangent", dash: [5, 4] });
    p.legend(items);
    p.curve(state.f, COL.navy, 2.6);
    if (state.dy) p.curve(function (x) { return C.deriv(state.f, x); }, COL.teal, 2, [6, 4]);
    if (state.d2) p.curve(function (x) { return C.deriv(function (t) { return C.deriv(state.f, t); }, x); }, COL.red, 1.8, [2, 3]);
    (state.stats || []).forEach(function (s) {
      var col = s.kind === "max" ? COL.red : s.kind === "min" ? COL.teal : COL.ink;
      if (!isFinite(s.y)) return;
      p.dot(s.x, s.y, 5, col);
      var lab = s.kind === "max" ? "max" : s.kind === "min" ? "min" : "infl.";
      p.text(lab, p.X(s.x) + 8, Math.max(16, p.Y(s.y) - 10), col, "left", 12);
    });
    var t = C.tangentAt(state.f, state.x);
    if (isFinite(t.y) && isFinite(t.m)) p.curve(function (u) { return t.y + t.m * (u - t.x); }, COL.amber, 1.8, [5, 4]);
    if (state.normal && isFinite(t.y) && isFinite(t.m)) {
      if (Math.abs(t.m) < 1e-8) p.vline(t.x, -1e6, 1e6, COL.gold, [4, 3], 1.6);
      else {
        var mn = -1 / t.m;
        p.curve(function (u) { return t.y + mn * (u - t.x); }, COL.gold, 1.6, [4, 3]);
      }
    }
    if (isFinite(t.y)) {
      p.dot(t.x, t.y, 7, COL.ink);
      p.text("P", p.X(t.x) + 10, Math.max(18, p.Y(t.y) - 12), COL.ink, "left", 13);
    }
  }
  var plot = Plot(sh.canvas, draw, {
    focus: function () { host.focus({ preventScroll: true }); },
    hit: function (px, py) {
      var y = state.f(state.x);
      if (!isFinite(y)) return null;
      var X = plot.X(state.x), Y = Math.max(8, Math.min(plot.h - 8, plot.Y(y)));
      if (Math.hypot(px - X, py - Y) > 18) return null;
      return { move: function (x) { setX(x); } };
    }
  });
  nodes.sel.addEventListener("change", function () {
    var i = +nodes.sel.value;
    if (i === presets.length - 1) return;
    var p = presets[i];
    useFunction(p.f, p.x, p.r, false);
  });
  nodes.fx.addEventListener("input", function () {
    nodes.sel.value = String(presets.length - 1);
    useFunction(nodes.fx.value, state.x, null, true);
  });
  nodes.xNum.addEventListener("input", function () { setX(Number(nodes.xNum.value)); });
  nodes.xRange.addEventListener("input", function () { setX(Number(nodes.xRange.value)); });
  nodes.dy.addEventListener("change", function () { state.dy = nodes.dy.checked; plot.requestRender(); });
  if (nodes.d2) nodes.d2.addEventListener("change", function () { state.d2 = nodes.d2.checked; plot.requestRender(); });
  if (nodes.normal) nodes.normal.addEventListener("change", function () { state.normal = nodes.normal.checked; plot.requestRender(); });
  bindKeys(host, {
    zoom: function (f) { plot.zoomCentre(f); },
    reset: function () { plot.resetView(); },
    space: function () {
      nodes.dy.checked = !nodes.dy.checked;
      nodes.dy.dispatchEvent(new Event("change"));
    }
  });
  host.addEventListener("keydown", function (e) {
    var t = e.target;
    if (!t || t.tagName === "INPUT" || t.tagName === "SELECT" || t.tagName === "TEXTAREA" || t.tagName === "BUTTON") return;
    if (e.key !== "ArrowLeft" && e.key !== "ArrowRight") return;
    e.preventDefault();
    var span = plot.w > 2 ? (plot.x(plot.w) - plot.x(0)) / 40 : 0.1;
    setX(state.x + (e.key === "ArrowLeft" ? -span : span));
  });
  useFunction(presets[0].f, presets[0].x, presets[0].r, false);
  watchShow(host, plot);
  loadQuestions(qs, sectionId(host), spec.qs || [], loadCurve);
  host.setAttribute("data-ready", "1");
}
function fillShow(P, t, env) {
  var out = String(t || "").replace(/\{(\w+)\|(\w+)\}/g, function (_, name, f) { return P.fmt(env[name], f); });
  out = out.replace(/\{\{/g, "{").replace(/\}\}/g, "}");
  if (root.msBank && root.msBank.polishGenerated) out = root.msBank.polishGenerated(out);
  return out;
}
function paintQ(box, task, P, loadCurve) {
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
  var html = root.msDisplayFmt && root.msDisplayFmt.stemToHtml ? root.msDisplayFmt.stemToHtml(shown) : shown;
  stem.innerHTML = html;
  card.appendChild(stem);
  var raw = fillRaw(inst.task.stem || task.stem, inst.env);
  var expr = curveFromMath(raw);
  var xHit = raw.match(/[^A-Za-z]x=([+-]?\d+(?:\.\d+)?)/);
  if (expr) {
    try { C.compile(expr); } catch (e) { expr = null; }
  }
  if (expr) {
    var show = btn("pc-btn", "Show on the graph", function () {
      loadCurve(expr, xHit ? Number(xHit[1]) : NaN);
      var plotCard = box.parentNode && box.parentNode.querySelector(".ms-ch6-plotcard");
      if (plotCard && plotCard.scrollIntoView) plotCard.scrollIntoView({ block: "nearest" });
    });
    card.appendChild(show);
  }
  var tools = el("div", "pc-tools");
  var auto = P.canAutoCorrect(inst.task, inst.parts);
  inst.parts.forEach(function (pa, i) {
    var wrap = el("label", "pc-ans");
    wrap.appendChild(el("span", "", pa.part ? String(pa.part) : "Answer"));
    if (!auto) wrap.appendChild(el("span", "pc-self", "Not machine-checked"));
    else {
      var inp = document.createElement("input");
      inp.type = "text";
      inp.setAttribute("aria-label", "Answer " + (i + 1));
      inp.autocomplete = "off";
      wrap.appendChild(inp);
      pa._input = inp;
    }
    tools.appendChild(wrap);
  });
  var msg = el("span", "qc-msg");
  var checkBtn = null;
  if (auto) {
    checkBtn = btn("pc-btn qc-check", "Check", grade);
    tools.appendChild(checkBtn);
  }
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
    var reveal = btn("pc-btn show-sol", "Show solution", function () {
      sol.hidden = !sol.hidden;
      reveal.textContent = sol.hidden ? "Show solution" : "Hide solution";
      if (!sol.hidden) typeset(sol);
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
  inst.parts.forEach(function (pa) {
    if (!pa._input) return;
    pa._input.addEventListener("keydown", function (e) {
      if (e.key === "Enter") { e.preventDefault(); grade(); }
    });
  });
  box.appendChild(card);
}
function loadQuestions(box, id, ids, loadCurve) {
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
      paintQ(box, task, P, loadCurve);
      added++;
    });
    if (added) {
      box.insertBefore(el("summary", "ms-deriv-sum", "Practice questions (" + added + ")"), box.firstChild);
      typeset(box);
      box.setAttribute("data-count", String(added));
    }
  }).catch(function () {});
}
function register() {
  if (!root.msGraph || !root.msWidget || !root.msWidget.kinds) return;
  useCore();
  var W = root.msWidget;
  if (W.kinds.__deriv) { if (W.scan) W.scan(root.document); return; }
  W.kinds.__deriv = true;
  W.kinds["derivative-explorer"] = function (host) {
    if (!host || host.getAttribute("data-mounted") === "1") return null;
    host.setAttribute("data-mounted", "1");
    host.querySelectorAll(".ms-widget-fallback").forEach(function (f) { f.hidden = true; });
    mount(host);
    return null;
  };
  if (W.scan) W.scan(root.document);
}
if (root.document.readyState === "loading") root.document.addEventListener("DOMContentLoaded", register);
else register();
})(typeof window !== "undefined" ? window : global);
