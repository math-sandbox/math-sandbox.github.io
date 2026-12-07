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
var BASE = { fn: 9, fd: 7, dn: 6, bn: 7, pn: 8, pr: 3, counts: [3, 2, 2], distinct: false };
var PRESETS = {
  "S1-5.1": { source: "S1-5.1-QC1-gen", mode: "fact", fn: 9, fd: 7, dn: 6, bn: 7, pn: 8, pr: 3, counts: [3, 2, 2], distinct: false },
  "S1-5.2": { source: "S1-5.2-QC2-gen", mode: "row", fn: 9, fd: 7, dn: 6, bn: 7, pn: 8, pr: 3, counts: [3, 2, 2], distinct: false }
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
  "S1-5.2-QC2-gen": { source: "S1-5.2-QC2-gen", mode: "row", distinct: false, counts: [3, 2, 2] },
  "S1-5.2-QC3-gen": { source: "S1-5.2-QC3-gen", mode: "perm", pn: 8, pr: 3 }
};
var api = {
  fact: fact, kept: kept, quot: quot, perm: perm, diff: diff, arrange: arrange, work: work, prod: prod,
  questions: QUESTIONS, presets: PRESETS, show: SHOW, base: BASE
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
var SCORE_KEY = "ms-task-score";
var NAMES = ["Red", "Blue", "Green"];
var LETTERS = ["R", "B", "G"];
var ORDS = ["1st", "2nd", "3rd", "4th", "5th"];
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
function texChunks(list) {
  var out = [], i;
  var src = list.length ? list : [1];
  for (i = 0; i < src.length; i += 4) out.push(src.slice(i, i + 4).join("\\times "));
  return out;
}
function joinTimes(list) { return (list.length ? list : [1]).join("×"); }
function mount(host) {
  var sec = sectionId(host);
  var preset = PRESETS[sec] || PRESETS["S1-5.1"];
  var state = {
    mode: preset.mode, fn: preset.fn, fd: preset.fd, dn: preset.dn, bn: preset.bn,
    pn: preset.pn, pr: preset.pr, counts: preset.counts.slice(), distinct: preset.distinct,
    order: [], pick: -1, note: "", source: preset.source, present: false
  };
  host.classList.add("ms-ch6");
  var plot = el("div", "ms-ch6-plotcard");
  var stage = el("div", "ms-fact-stage");
  var note = el("p", "ms-fact-note", "");
  note.setAttribute("aria-live", "polite");
  var formula = el("div", "ms-ch6-formula");
  formula.setAttribute("aria-live", "polite");
  plot.appendChild(stage);
  plot.appendChild(note);
  plot.appendChild(formula);
  var card = el("div", "ms-ch6-card");
  card.appendChild(el("p", "ms-ch6-h", "Factorials and arrangements"));
  var modeBox = el("div", "ms-fact-modes");
  modeBox.setAttribute("role", "group");
  modeBox.setAttribute("aria-label", "Widget mode");
  var modeBtns = {};
  [["fact", "Factorial", "Factorial"], ["row", "Arrange", "Arrangements"], ["perm", "r from n", "r from n"]].forEach(function (pair) {
    var b = btn("", pair[1], function () {
      state.note = "";
      state.pick = -1;
      if (pair[0] === "fact") { if (state.mode !== "diff") state.mode = "fact"; }
      else state.mode = pair[0];
      if (state.mode === "row") state.order = buildOrder();
      render();
    });
    b.setAttribute("aria-label", pair[2]);
    modeBox.appendChild(b);
    modeBtns[pair[0]] = b;
  });
  var subSeg = el("div", "ms-ch6-seg");
  subSeg.setAttribute("role", "group");
  subSeg.setAttribute("aria-label", "Variant");
  var subA = btn("", "Quotient", function () {
    state.note = "";
    if (state.mode === "row") { state.distinct = false; state.order = buildOrder(); }
    else state.mode = "fact";
    render();
  });
  var subB = btn("", "Difference", function () {
    state.note = "";
    if (state.mode === "row") { state.distinct = true; state.pick = -1; state.order = buildOrder(); }
    else state.mode = "diff";
    render();
  });
  subSeg.appendChild(subA);
  subSeg.appendChild(subB);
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
    return function () {
      var v = get();
      val.textContent = String(v);
      down.disabled = v <= lo();
      up.disabled = v >= hi();
      row.hidden = false;
    };
  }
  var sync = {
    fn: addStep("n", "n", "n", function () { return state.fn; }, function (v) { state.fn = v; if (state.fd > v) state.fd = v; render(); }, function () { return 1; }, function () { return 12; }),
    fd: addStep("m", "m", "the denominator", function () { return state.fd; }, function (v) { state.fd = v; render(); }, function () { return 0; }, function () { return state.fn; }),
    dn: addStep("dn", "n", "n in the difference", function () { return state.dn; }, function (v) { state.dn = v; render(); }, function () { return 2; }, function () { return 10; }),
    bn: addStep("bn", "objects", "the number of objects", function () { return state.bn; }, function (v) { state.bn = v; state.order = buildOrder(); render(); }, function () { return 1; }, function () { return 10; }),
    pn: addStep("pn", "n", "n", function () { return state.pn; }, function (v) { state.pn = v; if (state.pr > v - 1) state.pr = Math.max(1, v - 1); render(); }, function () { return 2; }, function () { return 12; }),
    pr: addStep("pr", "r", "r", function () { return state.pr; }, function (v) { state.pr = v; render(); }, function () { return 1; }, function () { return Math.min(5, state.pn - 1); })
  };
  [0, 1, 2].forEach(function (i) {
    sync["c" + i] = addStep("c" + i, NAMES[i].toLowerCase(), "the number of " + NAMES[i].toLowerCase(), function () { return state.counts[i]; }, function (v) {
      var next = state.counts.slice();
      next[i] = v;
      var sum = next[0] + next[1] + next[2];
      if (sum > 10 || sum < 1) return;
      state.counts = next;
      state.pick = -1;
      state.order = buildOrder();
      render();
    }, function () {
      var o = 0;
      state.counts.forEach(function (c, k) { if (k !== i) o += c; });
      return o === 0 ? 1 : 0;
    }, function () {
      var o = 0;
      state.counts.forEach(function (c, k) { if (k !== i) o += c; });
      return 10 - o;
    });
  });
  var actions = el("div", "ms-fact-actions");
  var shuffleBtn = btn("", "Shuffle", function () {
    var before = state.order.join(",");
    var a = state.order, i, j, t;
    for (i = a.length - 1; i > 0; i--) {
      j = Math.floor(Math.random() * (i + 1));
      t = a[i]; a[i] = a[j]; a[j] = t;
    }
    state.note = before === a.join(",") ? "Same arrangement: those tiles are identical." : "New arrangement.";
    state.pick = -1;
    render();
  });
  shuffleBtn.setAttribute("aria-label", "Shuffle");
  var presentBtn = btn("", "Present", function () { state.present ? exitPresent() : enterPresent(); });
  presentBtn.setAttribute("aria-label", "Present");
  var resetBtn = btn("", "Reset", function () { applySpec(preset); });
  resetBtn.setAttribute("aria-label", "Reset");
  actions.appendChild(shuffleBtn);
  actions.appendChild(presentBtn);
  actions.appendChild(resetBtn);
  card.appendChild(modeBox);
  card.appendChild(subSeg);
  card.appendChild(steps);
  card.appendChild(actions);
  host.appendChild(plot);
  host.appendChild(card);
  var qs = el("details", "ms-fact-qs");
  host.appendChild(qs);
  host.addEventListener("keydown", function (e) {
    if (!state.present) return;
    var tag = e.target && e.target.tagName;
    if (tag === "INPUT" || tag === "SELECT" || tag === "TEXTAREA") return;
    if (e.key === "Escape") exitPresent();
  }, true);
  root.document.addEventListener("fullscreenchange", function () {
    if (state.present && root.document.fullscreenElement !== host && !host.classList.contains("ms-fact-fallback")) exitPresent();
  });
  function buildOrder() {
    var o = [], i, k;
    if (state.mode === "row" && state.distinct) { for (i = 0; i < state.bn; i++) o.push(i); return o; }
    if (state.mode !== "row") return state.order.slice();
    for (i = 0; i < state.counts.length; i++) for (k = 0; k < state.counts[i]; k++) o.push(i);
    return o;
  }
  function answer() {
    if (state.mode === "fact") return quot(state.fn, state.fd);
    if (state.mode === "diff") return diff(state.dn);
    if (state.mode === "perm") return perm(state.pn, state.pr);
    if (state.distinct) return fact(state.bn);
    return arrange(state.counts);
  }
  function chain() {
    var w, dens, seq, i;
    if (state.mode === "fact") return state.fn + "!/" + state.fd + "!=" + joinTimes(kept(state.fn, state.fd)) + "=" + quot(state.fn, state.fd);
    if (state.mode === "diff") return "(" + (state.dn + 1) + "!-" + state.dn + "!)/" + (state.dn - 1) + "!=" + state.dn + "×" + state.dn + "=" + diff(state.dn);
    if (state.mode === "perm") {
      seq = [];
      for (i = 0; i < state.pr; i++) seq.push(state.pn - i);
      return state.pn + "!/" + (state.pn - state.pr) + "!=" + joinTimes(seq) + "=" + perm(state.pn, state.pr);
    }
    if (state.distinct) return state.bn + "!=" + fact(state.bn);
    w = work(state.counts);
    dens = state.counts.filter(function (c) { return c > 0; }).map(function (c) { return c + "!"; }).join("");
    var mid = joinTimes(w.top);
    if (w.rest.length) mid += "/(" + w.rest.map(function (c) { return c + "!"; }).join("×") + ")=" + w.num + "/" + w.den;
    return w.n + "!/(" + dens + ")=" + mid + "=" + w.value;
  }
  function lines() {
    var L = [], ans = String(answer()), w, seq, i;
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
    } else {
      w = work(state.counts);
      L.push("\\dfrac{" + w.n + "!}{" + state.counts.filter(function (c) { return c > 0; }).map(function (c) { return c + "!"; }).join("\\,") + "}");
      L.push("=\\dfrac{" + w.n + "!}{" + w.k + "!}=" + (w.top.length ? w.top.join("\\times ") : "1"));
      if (w.rest.length) {
        L.push("=\\dfrac{" + (w.top.length ? w.top.join("\\times ") : "1") + "}{" + w.rest.map(function (c) { return c + "!"; }).join("\\times ") + "}");
        L.push("=\\dfrac{" + w.num + "}{" + w.den + "}=" + ans);
      } else L.push("=" + ans);
    }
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
  function chipClass(cut) { return cut ? "ms-fact-chip ms-fact-cut" : "ms-fact-chip"; }
  function addChips(parent, facs, cut) {
    facs.forEach(function (v, i) {
      if (i) parent.appendChild(el("span", "ms-fact-op", "×"));
      parent.appendChild(el("span", chipClass(cut(v)), String(v)));
    });
  }
  function paintQuot() {
    var box = el("div", "ms-fact-frac");
    var top = el("div", "ms-fact-chips");
    addChips(top, down(state.fn), function (v) { return v <= state.fd; });
    var bot = el("div", "ms-fact-chips");
    if (!state.fd) bot.appendChild(el("span", "ms-fact-chip", "1"));
    else addChips(bot, down(state.fd), function () { return true; });
    box.appendChild(top);
    box.appendChild(el("div", "ms-fact-bar"));
    box.appendChild(bot);
    stage.appendChild(box);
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
  }
  function paintTiles() {
    var tiles = el("div", "ms-fact-tiles");
    state.order.forEach(function (id, i) {
      var rep = !state.distinct && state.counts[id] > 1;
      var cls = "ms-fact-tile " + (state.distinct ? "ms-fact-d" + (id % 10) : "ms-fact-c" + id);
      if (rep) cls += " ms-fact-rep";
      if (state.pick === i) cls += " ms-fact-on";
      var b = btn(cls, state.distinct ? String(id + 1) : LETTERS[id], function () { onTile(i); });
      b.setAttribute("aria-label", state.distinct ? "Object " + (id + 1) : NAMES[id] + " tile");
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
    var i, slot;
    for (i = 0; i < state.pr; i++) {
      slot = el("div", "ms-fact-slot");
      slot.appendChild(el("span", "ms-fact-choice", String(state.pn - i)));
      slot.appendChild(el("span", "ms-fact-place", ORDS[i] || (i + 1) + "th"));
      row.appendChild(slot);
    }
    stage.appendChild(row);
    var tail = state.pn - state.pr;
    var box = el("div", "ms-fact-frac");
    var top = el("div", "ms-fact-chips");
    addChips(top, down(state.pn), function (v) { return v <= tail; });
    var bot = el("div", "ms-fact-chips");
    if (!tail) bot.appendChild(el("span", "ms-fact-chip", "1"));
    else addChips(bot, down(tail), function () { return true; });
    box.appendChild(top);
    box.appendChild(el("div", "ms-fact-bar"));
    box.appendChild(bot);
    stage.appendChild(box);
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
  function defaultNote() {
    if (state.mode === "row" && !state.distinct) return "Identical tiles swapped = same arrangement.";
    if (state.mode === "row") return "All different: every order is a new arrangement.";
    if (state.mode === "perm") return "Each slot has one fewer choice than the slot before it.";
    return "The shared tail cancels.";
  }
  function enterPresent() {
    state.present = true;
    host.classList.add("ms-fact-live");
    var req = host.requestFullscreen;
    if (req) {
      var pending = req.call(host);
      if (pending && pending.catch) pending.catch(function () { host.classList.add("ms-fact-fallback"); render(); });
    } else host.classList.add("ms-fact-fallback");
    render();
  }
  function exitPresent() {
    if (!state.present) return;
    state.present = false;
    host.classList.remove("ms-fact-live", "ms-fact-fallback");
    if (root.document.fullscreenElement === host && root.document.exitFullscreen) {
      var pending = root.document.exitFullscreen();
      if (pending && pending.catch) pending.catch(function () {});
    }
    render();
  }
  function render() {
    if (state.mode === "row" && state.order.length !== (state.distinct ? state.bn : state.counts[0] + state.counts[1] + state.counts[2])) state.order = buildOrder();
    host.setAttribute("data-source", state.source || "");
    host.setAttribute("data-mode", state.mode);
    host.setAttribute("data-present", state.present ? "1" : "0");
    presentBtn.setAttribute("aria-pressed", state.present ? "true" : "false");
    shuffleBtn.hidden = state.mode !== "row";
    modeBtns.fact.setAttribute("aria-pressed", state.mode === "fact" || state.mode === "diff" ? "true" : "false");
    modeBtns.row.setAttribute("aria-pressed", state.mode === "row" ? "true" : "false");
    modeBtns.perm.setAttribute("aria-pressed", state.mode === "perm" ? "true" : "false");
    if (state.mode === "perm") subSeg.hidden = true;
    else if (state.mode === "row") {
      subSeg.hidden = false;
      subA.textContent = "Repeated";
      subB.textContent = "All different";
      subA.setAttribute("aria-label", "Repeated colours");
      subB.setAttribute("aria-label", "All different");
      subA.setAttribute("aria-pressed", state.distinct ? "false" : "true");
      subB.setAttribute("aria-pressed", state.distinct ? "true" : "false");
    } else {
      subSeg.hidden = false;
      subA.textContent = "Quotient";
      subB.textContent = "Difference";
      subA.setAttribute("aria-label", "Quotient");
      subB.setAttribute("aria-label", "Difference");
      subA.setAttribute("aria-pressed", state.mode === "fact" ? "true" : "false");
      subB.setAttribute("aria-pressed", state.mode === "diff" ? "true" : "false");
    }
    [].forEach.call(steps.children, function (row) { row.hidden = true; });
    if (state.mode === "fact") { sync.fn(); sync.fd(); }
    else if (state.mode === "diff") sync.dn();
    else if (state.mode === "perm") { sync.pn(); sync.pr(); }
    else if (state.distinct) sync.bn();
    else { sync.c0(); sync.c1(); sync.c2(); }
    stage.textContent = "";
    if (state.mode === "row") paintTiles();
    else if (state.mode === "perm") paintPerm();
    else if (state.mode === "diff") paintDiff();
    else paintQuot();
    note.textContent = state.note || defaultNote();
    setFormula(lines(), String(answer()), chain());
    if (host.getAttribute("data-ready") !== "1") host.setAttribute("data-ready", "1");
  }
  function applySpec(spec) {
    if (spec.mode) state.mode = spec.mode;
    ["fn", "fd", "dn", "bn", "pn", "pr"].forEach(function (k) { if (spec[k] != null) state[k] = spec[k]; });
    if (spec.counts) state.counts = spec.counts.slice();
    if (spec.distinct != null) state.distinct = spec.distinct;
    if (spec.source) state.source = spec.source;
    state.pick = -1;
    state.note = "";
    state.order = buildOrder();
    formula._src = "";
    render();
  }
  state.order = buildOrder();
  applySpec(preset);
  loadQuestions(qs, sec, QUESTIONS[sec] || [], applySpec);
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
    card.appendChild(btn("", "Show on the widget", function () {
      applySpec(SHOW[task.id]);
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
  if (auto) tools.appendChild(btn("", "Check", grade));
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
    var reveal = btn("", "Show solution", function () {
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
      box.insertBefore(el("summary", "ms-fact-sum", "Practice questions (" + added + ")"), box.firstChild);
      typeset(box);
      box.setAttribute("data-count", String(added));
    }
  }).catch(function () {});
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
