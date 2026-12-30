(function (root) {
"use strict";
if (root.msQBlock) return;
var SCORE_KEY = "ms-task-score";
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
function fillShow(P, t, env) {
  var out = String(t || "").replace(/\{(\w+)\|(\w+)\}/g, function (_, name, f) { return P.fmt(env[name], f); });
  out = out.replace(/\{\{/g, "{").replace(/\}\}/g, "}");
  if (root.msBank && root.msBank.polishGenerated) out = root.msBank.polishGenerated(out);
  return out;
}
function titleEl(text) {
  var h = el("h4", "pc-title"), s = String(text || ""), re = /\^(\d+)/g, last = 0, m;
  if (s.indexOf("^") < 0) { h.textContent = s; return h; }
  while ((m = re.exec(s))) {
    if (m.index > last) h.appendChild(root.document.createTextNode(s.slice(last, m.index)));
    h.appendChild(el("sup", "", m[1]));
    last = m.index + m[0].length;
  }
  if (last < s.length) h.appendChild(root.document.createTextNode(s.slice(last)));
  return h;
}
function paintQ(box, task, P, showFn) {
  var inst = P.generate(task, "orig", "default") || P.generate(task, 1, "default");
  if (!inst) return;
  var card = el("article", "practice-card");
  card.tabIndex = 0;
  card.setAttribute("data-task", task.id);
  var head = el("div", "pc-head");
  head.appendChild(titleEl(task.title || ""));
  head.appendChild(el("span", "pc-marks", "[" + task.marks + "]"));
  card.appendChild(head);
  var stem = el("div", "pc-stem");
  var shown = fillShow(P, inst.task.stem || task.stem, inst.env);
  stem.innerHTML = root.msDisplayFmt && root.msDisplayFmt.stemToHtml ? root.msDisplayFmt.stemToHtml(shown) : shown;
  card.appendChild(stem);
  if (showFn) {
    card.appendChild(btn("Show on the widget", function () {
      showFn(task.id);
      var plot = box.parentNode && (box.parentNode.querySelector(".ms-sym-stage") || box.parentNode.querySelector(".ms-ch6-plotcard"));
      if (plot && plot.scrollIntoView) plot.scrollIntoView({ block: "nearest" });
    }, "Show on the widget"));
  }
  var tools = el("div", "pc-tools");
  var auto = P.canAutoCorrect(inst.task, inst.parts);
  if (!inst.parts.length && !auto) {
    var empty = el("label", "pc-ans");
    empty.appendChild(el("span", "pc-self", "Not machine-checked"));
    tools.appendChild(empty);
  }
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
function mount(host, secId, ids, showFn) {
  var P = root.msPractice;
  if (!P || !P.generate || !host || !secId || !ids || !ids.length) return;
  fetch(dataUrl("data/theory.json"), { cache: "no-store" }).then(function (r) { return r.json(); }).then(function (index) {
    var file = index && index.practice && index.practice[secId];
    if (!file) return null;
    return fetch(dataUrl(file), { cache: "no-store" }).then(function (r) { return r.json(); });
  }).then(function (list) {
    if (!list) return;
    var added = 0;
    ids.forEach(function (qid) {
      var task = list.filter(function (q) { return q.id === qid; })[0];
      if (!task) return;
      paintQ(host, task, P, showFn);
      added += 1;
    });
    if (added) {
      host.insertBefore(el("summary", "ms-q-sum", "Practice questions (" + added + ")"), host.firstChild);
      jax([host]);
      host.setAttribute("data-count", String(added));
    }
  }).catch(function () {});
}
root.msQBlock = { mount: mount };
})(typeof window !== "undefined" ? window : global);
