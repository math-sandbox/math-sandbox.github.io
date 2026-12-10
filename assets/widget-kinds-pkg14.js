/* pkg14 widget kinds. Registers on msWidget.kinds (the public registry
   in assets/widget.js) without editing widget.js. After registering,
   scan() is called again so mounts that were skipped on the first pass
   (script load is async) are picked up. */
(function (root) {
  "use strict";

  function gcd(a, b) {
    a = Math.abs(a); b = Math.abs(b);
    while (b) { var t = a % b; a = b; b = t; }
    return a || 1;
  }
  function frac(n, d) {
    if (!d) return "0";
    if (d < 0) { n = -n; d = -d; }
    var g = gcd(n, d);
    n = Math.round(n / g); d = Math.round(d / g);
    if (d === 1) return String(n);
    return (n < 0 ? "-" : "") + Math.abs(n) + "/" + d;
  }
  function halfPlain(v) { return frac(Math.round(v * 2), 2); }
  function halfTex(v) {
    var s = halfPlain(v), m = /^(-?)(\d+)\/(\d+)$/.exec(s);
    return m ? m[1] + "\\frac{" + m[2] + "}{" + m[3] + "}" : s;
  }
  function norm(st) {
    var fn = st.fn === 2 || st.fn === "cos" ? "cos" : st.fn === 3 || st.fn === "tan" ? "tan" : "sin";
    var a = +st.a, b = Math.abs(+st.b), c = Math.round(+st.c || 0), d = +st.d || 0;
    if (!isFinite(a) || !a) a = 1;
    if (!isFinite(b) || !b) b = 1;
    if (!isFinite(d)) d = 0;
    return { fn: fn, a: a, b: b, c: c, d: d, ry: !!st.ry };
  }
  function coefTex(a) {
    if (Math.abs(a - 1) < 1e-9) return "";
    if (Math.abs(a + 1) < 1e-9) return "-";
    var t = halfTex(Math.abs(a));
    return a < 0 ? "-" + t : t;
  }
  function argBody(m) {
    var b1 = Math.abs(m.b - 1) < 1e-9, c0 = !m.c, bInt = Math.abs(m.b - Math.round(m.b)) < 1e-9;
    var bTex = b1 ? "" : halfTex(m.b);
    if (c0 && !m.ry) {
      if (b1) return "x";
      return bInt ? bTex + "x" : "\\left(" + bTex + "x\\right)";
    }
    if (c0 && m.ry) {
      if (b1) return "(-x)";
      return bInt ? "(-" + bTex + "x)" : "\\left(-" + bTex + "x\\right)";
    }
    var core = (m.ry ? "-x" : "x") + (m.c > 0 ? "+" : "-") + Math.abs(m.c) + "^\\circ";
    if (b1) return "(" + core + ")";
    if (bInt) return "(" + bTex + "(" + core + "))";
    return "\\left(" + bTex + "(" + core + ")\\right)";
  }
  function colVec(top, bot) {
    return "\\(\\begin{pmatrix}" + top + "\\\\" + bot + "\\end{pmatrix}\\)";
  }
  function degComp(n) {
    return (n < 0 ? "-" : "") + Math.abs(Math.round(n)) + "^\\circ";
  }
  function eqTex(m) {
    var cmd = m.fn === "cos" ? "\\cos" : m.fn === "tan" ? "\\tan" : "\\sin";
    var arg = argBody(m);
    var y = "y=" + coefTex(m.a) + cmd + (arg.charAt(0) === "(" || arg.indexOf("\\left") === 0 ? arg : " " + arg);
    if (m.d > 1e-9) y += "+" + halfTex(m.d);
    else if (m.d < -1e-9) y += "-" + halfTex(Math.abs(m.d));
    return "\\(" + y + "\\)";
  }
  function stepsOf(m) {
    var steps = [];
    if (Math.abs(m.b - 1) > 1e-9) steps.push("stretch factor " + frac(2, Math.round(m.b * 2)) + " parallel to the x-axis");
    if (m.c) steps.push("translation by vector " + colVec(degComp(-m.c), "0"));
    if (m.ry) steps.push("reflection in the y-axis");
    if (m.a < 0) steps.push("reflection in the x-axis");
    if (Math.abs(Math.abs(m.a) - 1) > 1e-9) steps.push("stretch factor " + halfPlain(Math.abs(m.a)) + " parallel to the y-axis");
    if (m.d) steps.push("translation by vector " + colVec("0", halfTex(m.d)));
    if (!steps.length) steps.push("no transformation");
    return steps;
  }
  function model(st) {
    var m = norm(st);
    m.steps = stepsOf(m);
    m.line = m.steps.join(", ");
    m.tex = eqTex(m);
    m.amp = m.fn === "tan" ? null : Math.abs(m.a);
    m.period = frac(m.fn === "tan" ? 360 : 720, Math.round(m.b * 2));
    m.yBound = m.fn === "tan" ? Math.max(4, Math.abs(m.d) + 2) : Math.max(2.2, Math.abs(m.a) + Math.abs(m.d) + 0.6);
    m.meta = (m.fn === "tan" ? "no amplitude, period " : "amplitude " + halfPlain(m.amp) + ", period ") + m.period + "° · dashed y = " + m.fn + " x";
    return m;
  }
  function yAt(st, deg) {
    var m = norm(st);
    var arg = m.b * ((m.ry ? -1 : 1) * deg + m.c) * Math.PI / 180;
    var u = m.fn === "sin" ? Math.sin(arg) : m.fn === "cos" ? Math.cos(arg) : Math.tan(arg);
    return m.a * u + m.d;
  }
  var PRESETS = [
    { id: "ex1", label: "Ex 1", aria: "Worked example 1", quote: ["State the amplitude, the period and the greatest and least values of \\(y=4\\sin 3x-1\\)."], st: { fn: "sin", a: 4, b: 3, c: 0, d: -1, ry: false } },
    { id: "ex2", label: "Ex 2", aria: "Worked example 2", quote: ["Sketch the graph of \\(y=2\\sin 3x\\) for \\(0\\le x\\le\\dfrac{2\\pi}{3}\\), and state the greatest and least values of \\(y\\)."], st: { fn: "sin", a: 2, b: 3, c: 0, d: 0, ry: false } },
    { id: "ex3", label: "Ex 3", aria: "Worked example 3", quote: ["State the period of \\(y=\\tan 2x\\) and the equations of the vertical asymptotes in the interval \\(0\\le x\\le\\pi\\)."], st: { fn: "tan", a: 1, b: 2, c: 0, d: 0, ry: false } },
    { id: "left90", label: "+90°", aria: "Sine translated 90 degrees to the left", quote: ["The cosine graph is the sine graph translated by \\(90^\\circ\\) (or \\(\\frac{\\pi}{2}\\) radians) to the left:"], st: { fn: "sin", a: 1, b: 1, c: 90, d: 0, ry: false } },
    { id: "cos32", label: "3cos+2", aria: "Example y = 3 cos 2x + 2", quote: ["For example, \\(y=3\\cos 2x+2\\) has amplitude \\(3\\), period \\(\\pi\\) (or \\(180^\\circ\\)), and a midpoint line \\(y=2\\)."], st: { fn: "cos", a: 3, b: 2, c: 0, d: 2, ry: false } },
    { id: "g", label: "g(x)", aria: "Past paper, g from f", quote: ["\\[f(x)=3\\cos 2x+2,\\]", "\\[g(x)=f(2x)+4,\\]", "(d) Describe fully a sequence of transformations that maps the graph of \\(y=f(x)\\) on to \\(y=g(x)\\). [2]"], st: { fn: "cos", a: 3, b: 4, c: 0, d: 6, ry: false } },
    { id: "h", label: "h(x)", aria: "Past paper, h from f", quote: ["\\[f(x)=3\\cos 2x+2,\\]", "\\[h(x)=2f\\bigl(x+\\tfrac{1}{2}\\pi\\bigr).\\]", "(e) Describe fully a sequence of transformations that maps the graph of \\(y=f(x)\\) on to \\(y=h(x)\\). [2]"], st: { fn: "cos", a: 6, b: 2, c: 90, d: 4, ry: false } }
  ];
  var BASE_F = { fn: "cos", a: 3, b: 2, c: 0, d: 2, ry: false };
  var MAPS = {
    g: { line: "stretch factor 1/2 parallel to the x-axis, translation by vector " + colVec("0", "4"), base: BASE_F },
    h: { line: "translation by vector " + colVec(degComp(-90), "0") + ", stretch factor 2 parallel to the y-axis", base: BASE_F }
  };
  var QUESTIONS = ["P1-5.4-QC1-gen", "P1-5.4-QC2-gen", "P1-5.4-QC3-gen"];
  var SHOW = {
    "P1-5.4-QC1-gen": { fn: "sin", a: 2, b: 1, c: 0, d: 0, ry: false },
    "P1-5.4-QC2-gen": { fn: "sin", a: 1, b: 2, c: 0, d: 0, ry: false },
    "P1-5.4-QC3-gen": { fn: "cos", a: 3, b: 1, c: 0, d: 2, ry: false }
  };
  var api = { model: model, yAt: yAt, presets: PRESETS, questions: QUESTIONS, show: SHOW, maps: MAPS, colVec: colVec };
  if (!root || !root.document) {
    if (typeof module !== "undefined" && module.exports) module.exports = api;
    return;
  }

  function register() {
    var W = root.msWidget;
    if (!W || !W.kinds) {
      setTimeout(register, 30);
      return;
    }
    if (W.kinds.__pkg14) {
      if (W.scan) W.scan(document);
      return;
    }
    var kinds = W.kinds;
    kinds.__pkg14 = true;

    function degStr(x) {
      return String(Math.round(x));
    }

    kinds["trig-graph-family"] = function (node) {
      if (!node || node.getAttribute("data-mounted") === "1") return null;
      if (!root.msGraph || !root.msGraph.Plot) return null;
      node.setAttribute("data-mounted", "1");
      node.querySelectorAll(".ms-widget-fallback").forEach(function (f) { f.hidden = true; });
      mountFamily(node);
      return null;
    };

    kinds["reflection-symmetry-2d"] = function () {
      return {
        viewBox: "0 0 360 240",
        label: "A flag shape and its image in a vertical or horizontal or diagonal line of symmetry",
        sliders: [
          { id: "mode", label: "Mirror (1 vertical, 2 horizontal, 3 diagonal)", min: 1, max: 3, step: 1, value: 1 }
        ],
        metrics: function (st) {
          return { mode: Math.round(st.mode) };
        },
        formula: function (st) {
          var m = Math.round(st.mode);
          var name = m === 1 ? "vertical line" : m === 2 ? "horizontal line" : "diagonal line at 45°";
          return ["Line of symmetry: " + name];
        },
        draw: function (svg, st) {
          var mode = Math.round(st.mode);
          function add(tag, attrs) {
            var el = document.createElementNS("http://www.w3.org/2000/svg", tag);
            Object.keys(attrs).forEach(function (k) { el.setAttribute(k, attrs[k]); });
            svg.appendChild(el);
            return el;
          }
          var cx = 180, cy = 120;
          if (mode === 1) add("line", { x1: cx, y1: 20, x2: cx, y2: 220, stroke: "#c0392b", "stroke-width": "1.5", "stroke-dasharray": "5 3" });
          if (mode === 2) add("line", { x1: 30, y1: cy, x2: 330, y2: cy, stroke: "#c0392b", "stroke-width": "1.5", "stroke-dasharray": "5 3" });
          // Falling 45° line through the centre: this is the line (dx, dy) → (dy, dx) reflects in (SVG y down).
          if (mode === 3) add("line", { x1: cx - 100, y1: cy - 100, x2: cx + 100, y2: cy + 100, stroke: "#c0392b", "stroke-width": "1.5", "stroke-dasharray": "5 3" });
          function refl(x, y) {
            var dx = x - cx, dy = y - cy;
            if (mode === 1) return [cx - dx, cy + dy];
            if (mode === 2) return [cx + dx, cy - dy];
            return [cx + dy, cy + dx];
          }
          var pts = [[cx + 20, cy - 50], [cx + 70, cy - 50], [cx + 70, cy - 20], [cx + 45, cy - 20], [cx + 45, cy + 50], [cx + 20, cy + 50]];
          var pts2 = pts.map(function (p) { return refl(p[0], p[1]); });
          add("polygon", { points: pts.map(function (p) { return p[0] + "," + p[1]; }).join(" "), fill: "#0b5cab", "fill-opacity": "0.25", stroke: "#0b5cab", "stroke-width": "2" });
          add("polygon", { points: pts2.map(function (p) { return p[0] + "," + p[1]; }).join(" "), fill: "#2e7d32", "fill-opacity": "0.25", stroke: "#2e7d32", "stroke-width": "2" });
        }
      };
    };

    kinds["circle-angle-theorem"] = function () {
      return {
        viewBox: "0 0 360 260",
        label: "Angle at the centre and angle at the circumference standing on the same arc",
        sliders: [
          { id: "ang", label: "Angle at the circumference, in degrees", min: 20, max: 70, step: 1, value: 35 }
        ],
        metrics: function (st) {
          var a = st.ang;
          return { a: a, centre: 2 * a };
        },
        formula: function (st) {
          var m = kinds["circle-angle-theorem"]().metrics(st);
          return [
            "Angle at the circumference = " + degStr(m.a) + "°",
            "Angle at the centre = " + degStr(m.centre) + "°"
          ];
        },
        draw: function (svg, st) {
          var a = st.ang * Math.PI / 180;
          var cx = 180, cy = 130, r = 90;
          function add(tag, attrs) {
            var el = document.createElementNS("http://www.w3.org/2000/svg", tag);
            Object.keys(attrs).forEach(function (k) { el.setAttribute(k, attrs[k]); });
            svg.appendChild(el);
            return el;
          }
          add("circle", { cx: cx, cy: cy, r: r, fill: "none", stroke: "#1a1a1a", "stroke-width": "1.5" });
          var mid = -Math.PI / 2;
          var A = { x: cx + r * Math.cos(mid - a), y: cy + r * Math.sin(mid - a) };
          var B = { x: cx + r * Math.cos(mid + a), y: cy + r * Math.sin(mid + a) };
          var P = { x: cx + r * Math.cos(Math.PI / 2 + 0.35), y: cy + r * Math.sin(Math.PI / 2 + 0.35) };
          function line(p, q, color) {
            add("line", { x1: p.x, y1: p.y, x2: q.x, y2: q.y, stroke: color || "#1a1a1a", "stroke-width": "1.5" });
          }
          line(A, { x: cx, y: cy }, "#c0392b");
          line(B, { x: cx, y: cy }, "#c0392b");
          line(A, P, "#0b5cab");
          line(B, P, "#0b5cab");
          add("circle", { cx: cx, cy: cy, r: 3, fill: "#1a1a1a" });
          add("text", { x: cx + 8, y: cy - 8, "font-size": "12", "font-family": "sans-serif" }).textContent = "O";
          add("text", { x: A.x - 14, y: A.y - 4, "font-size": "12", "font-family": "sans-serif" }).textContent = "A";
          add("text", { x: B.x + 6, y: B.y - 4, "font-size": "12", "font-family": "sans-serif" }).textContent = "B";
          add("text", { x: P.x - 4, y: P.y + 16, "font-size": "12", "font-family": "sans-serif" }).textContent = "P";
        }
      };
    };

    if (W.scan) W.scan(document);
  }

  var SCORE_KEY = "ms-task-score";
  function el(tag, cls, text) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text != null) n.textContent = text;
    return n;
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
  function fillShow(P, t, env) {
    var out = String(t || "").replace(/\{(\w+)\|(\w+)\}/g, function (_, name, f) { return P.fmt(env[name], f); });
    out = out.replace(/\{\{/g, "{").replace(/\}\}/g, "}");
    if (root.msBank && root.msBank.polishGenerated) out = root.msBank.polishGenerated(out);
    return out;
  }
  function snap(v, step, min, max) {
    var n = Math.round(Math.round(v / step) * step * 1000) / 1000;
    if (n < min) n = min;
    if (n > max) n = max;
    return n;
  }
  function paintQ(box, task, P, apply) {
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
    if (root.msDisplayFmt && root.msDisplayFmt.stemToHtml) stem.innerHTML = root.msDisplayFmt.stemToHtml(shown);
    else stem.textContent = shown;
    card.appendChild(stem);
    if (SHOW[task.id]) {
      var show = el("button", "pc-btn", "Show on the widget");
      show.type = "button";
      show.setAttribute("aria-label", "Show on the widget");
      show.addEventListener("click", function () {
        apply(SHOW[task.id], task.id);
        var plot = box.parentNode && box.parentNode.querySelector(".ms-ch6-plotcard");
        if (plot && plot.scrollIntoView) plot.scrollIntoView({ block: "nearest" });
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
    function grade() {
      var ok = inst.parts.every(function (pa) { return pa._input && P.accept(pa._input.value, pa, pa._value); });
      var score = ok ? task.marks : 0;
      saveScore(task.id, score, task.marks);
      last.textContent = lastLine(task.id);
      msg.textContent = ok ? "Correct" : score + "/" + task.marks;
      msg.className = "qc-msg " + (ok ? "ok" : "bad");
    }
    if (auto) {
      var check = el("button", "pc-btn qc-check", "Check");
      check.type = "button";
      check.setAttribute("aria-label", "Check");
      check.addEventListener("click", grade);
      tools.appendChild(check);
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
      var reveal = el("button", "pc-btn show-sol", "Show solution");
      reveal.type = "button";
      reveal.setAttribute("aria-label", "Show solution");
      reveal.addEventListener("click", function () {
        sol.hidden = !sol.hidden;
        reveal.textContent = sol.hidden ? "Show solution" : "Hide solution";
        if (!sol.hidden) jax([sol]);
      });
      card.appendChild(reveal);
      card.appendChild(sol);
    }
    inst.parts.forEach(function (pa) {
      if (!pa._input) return;
      pa._input.addEventListener("keydown", function (e) {
        if (e.key === "Enter") { e.preventDefault(); grade(); }
      });
    });
    box.appendChild(card);
  }
  function loadQuestions(box, id, apply) {
    var P = root.msPractice;
    if (!P || !P.generate || id !== "P1-5.4") return;
    fetch(dataUrl("data/theory.json"), { cache: "no-store" }).then(function (r) { return r.json(); }).then(function (index) {
      var file = index && index.practice && index.practice[id];
      if (!file) return null;
      return fetch(dataUrl(file), { cache: "no-store" }).then(function (r) { return r.json(); });
    }).then(function (list) {
      if (!list) return;
      var added = 0;
      QUESTIONS.forEach(function (qid) {
        var task = list.filter(function (q) { return q.id === qid; })[0];
        if (!task) return;
        paintQ(box, task, P, apply);
        added += 1;
      });
      if (!added) return;
      box.insertBefore(el("summary", "ms-trigfam-sum", "Practice questions (" + added + ")"), box.firstChild);
      jax([box]);
      box.setAttribute("data-count", String(added));
    }).catch(function () {});
  }
  function mountFamily(host) {
    var G = root.msGraph;
    var state = { fn: "sin", a: 1, b: 1, c: 0, d: 0, ry: false, step: 15, quoteId: "", source: "" };
    var view = model(state);
    var shownQuote = null;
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
    host.classList.add("ms-ch6");
    var plotCard = G.el("div", "ms-ch6-plotcard");
    var head = G.el("div", "ms-present-head");
    head.appendChild(G.el("p", "ms-ch6-h", "Trigonometric graphs"));
    var presentBtn = G.btn("ms-present-btn", "Present");
    presentBtn.setAttribute("aria-label", "Present");
    head.appendChild(presentBtn);
    var cv = G.el("div", "ms-ch6-cv");
    var canvas = document.createElement("canvas");
    canvas.setAttribute("role", "img");
    cv.appendChild(canvas);
    var formula = G.el("div", "ms-ch6-formula");
    var eqEl = G.el("span", "ms-trigfam-eq");
    formula.appendChild(eqEl);
    var lineEl = G.el("p", "ms-trigfam-line");
    lineEl.setAttribute("aria-live", "polite");
    var metaEl = G.el("p", "ms-trigfam-meta");
    plotCard.appendChild(head);
    plotCard.appendChild(cv);
    plotCard.appendChild(formula);
    plotCard.appendChild(lineEl);
    plotCard.appendChild(metaEl);
    var card = G.el("div", "ms-ch6-card");
    var fnSeg = G.el("div", "ms-ch6-seg");
    fnSeg.setAttribute("role", "group");
    fnSeg.setAttribute("aria-label", "Function");
    var fnBtns = {};
    ["sin", "cos", "tan"].forEach(function (name) {
      var b = G.btn("", name, function () { state.fn = name; render(); });
      b.setAttribute("aria-label", name);
      fnSeg.appendChild(b);
      fnBtns[name] = b;
    });
    function rangeRow(id, label, aria, min, max, step) {
      var row = G.el("div", "ms-trigfam-row");
      row.appendChild(G.el("span", "ms-trigfam-k", label));
      if (id === "c") {
        var down = G.btn("ms-ch6-sq", "−", function () { bumpC(-1); });
        down.setAttribute("aria-label", "Decrease c");
        row.appendChild(down);
      }
      var range = document.createElement("input");
      range.type = "range";
      range.min = String(min);
      range.max = String(max);
      range.step = String(step);
      range.setAttribute("aria-label", aria);
      row.appendChild(range);
      if (id === "c") {
        var up = G.btn("ms-ch6-sq", "+", function () { bumpC(1); });
        up.setAttribute("aria-label", "Increase c");
        row.appendChild(up);
      }
      var val = G.el("span", "ms-trigfam-val");
      row.appendChild(val);
      range.addEventListener("input", function () {
        var n = +range.value;
        if (id === "a") state.a = (state.a < 0 ? -1 : 1) * snap(n, 0.5, 0.5, 6);
        else if (id === "b") state.b = snap(n, 0.5, 0.5, 4);
        else if (id === "d") state.d = snap(n, 0.5, -4, 6);
        else state.c = snap(n, state.step, -180, 180);
        kickSlide();
      });
      return { row: row, range: range, val: val };
    }
    var aRow = rangeRow("a", "a", "Vertical scale a", 0.5, 6, 0.5);
    var bRow = rangeRow("b", "b", "Horizontal coefficient b", 0.5, 4, 0.5);
    var cRow = rangeRow("c", "c", "Horizontal shift c in degrees", -180, 180, 15);
    var dRow = rangeRow("d", "d", "Vertical shift d", -4, 6, 0.5);
    host.tabIndex = 0;
    var steps = G.el("div", "ms-trigfam-steps");
    steps.setAttribute("role", "group");
    steps.setAttribute("aria-label", "Step for c");
    var stepBtns = {};
    [15, 30, 45, 90].forEach(function (step) {
      var b = G.btn("", step + "°", function () {
        state.step = step;
        state.c = snap(state.c, step, -180, 180);
        render();
      });
      b.setAttribute("aria-label", "Step " + step + " degrees");
      steps.appendChild(b);
      stepBtns[step] = b;
    });
    var refl = G.el("div", "ms-trigfam-refl");
    refl.setAttribute("role", "group");
    refl.setAttribute("aria-label", "Reflections");
    refl.appendChild(G.el("span", "ms-trigfam-lab", "Reflect"));
    var rxBtn = G.btn("", "x-axis", function () { state.a = -state.a; render(); });
    rxBtn.setAttribute("aria-label", "Reflection in the x-axis");
    var ryBtn = G.btn("", "y-axis", function () { state.ry = !state.ry; render(); });
    ryBtn.setAttribute("aria-label", "Reflection in the y-axis");
    refl.appendChild(rxBtn);
    refl.appendChild(ryBtn);
    var presets = G.el("div", "ms-trigfam-presets");
    presets.setAttribute("role", "group");
    presets.setAttribute("aria-label", "Examples");
    var presetBtns = {};
    PRESETS.forEach(function (item) {
      var b = G.btn("", item.label, function () { apply(item.st, item.id); });
      b.setAttribute("aria-label", item.aria);
      presets.appendChild(b);
      presetBtns[item.id] = b;
    });
    var resetBtn = G.btn("", "Reset", function () { apply({ fn: "sin", a: 1, b: 1, c: 0, d: 0, ry: false }, ""); });
    resetBtn.setAttribute("aria-label", "Reset");
    presets.appendChild(resetBtn);
    var quote = G.el("div", "ms-trigfam-quote");
    card.appendChild(fnSeg);
    card.appendChild(aRow.row);
    card.appendChild(bRow.row);
    card.appendChild(cRow.row);
    card.appendChild(dRow.row);
    card.appendChild(steps);
    card.appendChild(refl);
    card.appendChild(presets);
    card.appendChild(quote);
    var qs = G.el("details", "ms-trigfam-qs");
    host.appendChild(plotCard);
    host.appendChild(card);
    host.appendChild(qs);
    function bumpC(dir) {
      state.c = snap(state.c + dir * state.step, state.step, -180, 180);
      render();
    }
    function fdeg(name, deg) {
      var rad = deg * Math.PI / 180;
      if (name === "tan" && Math.abs(Math.cos(rad)) < 1e-3) return NaN;
      return name === "sin" ? Math.sin(rad) : name === "cos" ? Math.cos(rad) : Math.tan(rad);
    }
    var X0 = -60, X1 = 400;
    function draw(ctx, p) {
      var m = view, yb = m.yBound, s = m.ry ? -1 : 1, yt, k, x, sy;
      if (p.w > 2 && p.h > 2 && yb > 0) {
        p.view = { cx: (X0 + X1) / 2, cy: 0, sx: p.w / (X1 - X0), sy: p.h / (2 * yb) };
        p.range = [X0, X1, -yb, yb];
        p.viewAt = { w: p.w, h: p.h };
      }
      sy = p.view.sy || 1;
      ctx.save();
      ctx.strokeStyle = "#e5e7eb";
      ctx.lineWidth = 1;
      ctx.beginPath();
      for (yt = 0; yt <= 360; yt += 90) { ctx.moveTo(p.X(yt), p.Y(yb)); ctx.lineTo(p.X(yt), p.Y(-yb)); }
      var stepY = sy >= 18 ? 1 : sy >= 10 ? 2 : 4;
      for (yt = stepY; yt <= yb + 1e-6; yt += stepY) {
        ctx.moveTo(p.X(X0), p.Y(yt)); ctx.lineTo(p.X(X1), p.Y(yt));
        ctx.moveTo(p.X(X0), p.Y(-yt)); ctx.lineTo(p.X(X1), p.Y(-yt));
      }
      ctx.stroke();
      ctx.strokeStyle = "#1d2433";
      ctx.lineWidth = 1.3;
      ctx.beginPath();
      ctx.moveTo(p.X(X0), p.Y(0)); ctx.lineTo(p.X(X1), p.Y(0));
      ctx.moveTo(p.X(0), p.Y(-yb)); ctx.lineTo(p.X(0), p.Y(yb));
      ctx.stroke();
      ctx.restore();
      p.text("y", p.X(0) + 8, 14, "#1d2433", "left", 13, true);
      p.text("x", p.X(360), p.Y(0) - 10, "#1d2433", "left", 13, true);
      [0, 90, 180, 270, 360].forEach(function (d) {
        p.text(d === 0 ? "0" : d + "°", p.X(d), Math.min(p.h - 4, p.Y(0) + 14), "#6b7280", d === 360 ? "right" : d === 0 ? "left" : "center", 11, false);
      });
      for (yt = stepY; yt <= yb + 1e-6; yt += stepY) {
        if (p.Y(yt) < 12 || p.Y(-yt) > p.h - 8) continue;
        p.text(String(yt), p.X(0) - 6, p.Y(yt), "#6b7280", "right", 11, false);
        p.text(String(-yt), p.X(0) - 6, p.Y(-yt), "#6b7280", "right", 11, false);
      }
      if (m.fn === "tan") {
        for (k = -8; k <= 12; k++) {
          x = s * ((90 + 180 * k) / m.b - m.c);
          if (x > 2 && x < 358) p.vline(x, -yb, yb, "#b91c1c", [4, 3], 1.2);
        }
      }
      function stroke(fn, color, lw, dash) {
        var pen = false, prev = 0, px, yv, py;
        ctx.save();
        ctx.strokeStyle = color;
        ctx.lineWidth = lw;
        ctx.setLineDash(dash || []);
        ctx.beginPath();
        for (px = 0; px <= p.w; px++) {
          yv = fn(p.x(px));
          if (!isFinite(yv)) { pen = false; continue; }
          py = p.Y(yv);
          if (pen && Math.abs(py - prev) > p.h * 0.45) pen = false;
          if (py < -2 || py > p.h + 2) { pen = false; continue; }
          if (!pen) ctx.moveTo(px, py); else ctx.lineTo(px, py);
          pen = true;
          prev = py;
        }
        ctx.stroke();
        ctx.restore();
      }
      var base = m.base;
      stroke(function (deg) { return fdeg(m.fn, m.b * (s * deg + m.c)) * m.a + m.d; }, "#2563eb", 2.3, []);
      stroke(function (deg) {
        if (!base) return fdeg(m.fn, deg);
        return fdeg(base.fn, base.b * deg) * base.a + base.d;
      }, "rgba(100,116,139,.95)", 1.6, [5, 4]);
      canvas.setAttribute("aria-label", m.line + ". " + (m.baseLabel || ("Dashed curve is y = " + m.fn + " x.")) );
    }
    var plot = G.Plot(canvas, draw, { bare: true, focus: function () { host.focus({ preventScroll: true }); } });
    function paintLine(text) {
      if (lineEl.getAttribute("data-tex") === text) return;
      lineEl.setAttribute("data-tex", text);
      jax([lineEl]);
    }
    function paintEq(tex) {
      if (eqEl.getAttribute("data-tex") === tex) return;
      eqEl.setAttribute("data-tex", tex);
      jax([eqEl]);
    }
    function paintQuote() {
      if (shownQuote === state.quoteId) return;
      shownQuote = state.quoteId;
      while (quote.firstChild) quote.removeChild(quote.firstChild);
      var item = null;
      PRESETS.forEach(function (p) { if (p.id === state.quoteId) item = p; });
      if (!item) {
        quote.textContent = "Choose an example, then change a, b, c, d or a reflection.";
        return;
      }
      item.quote.forEach(function (line) {
        quote.appendChild(el("p", "", line));
      });
      jax([quote]);
    }
    function matches(item) {
      var s = item.st;
      return state.fn === s.fn && state.a === s.a && state.b === s.b && state.c === s.c && state.d === s.d && state.ry === !!s.ry;
    }
    function render() {
      view = model(state);
      var hit = "";
      PRESETS.forEach(function (item) { if (matches(item)) hit = item.id; });
      if (MAPS[hit]) {
        view.line = MAPS[hit].line;
        view.base = MAPS[hit].base;
        view.baseLabel = "Dashed curve is y = f(x) = 3 cos 2x + 2.";
        view.yBound = Math.max(view.yBound, Math.abs(view.base.a) + Math.abs(view.base.d) + 0.8);
        view.meta = (view.fn === "tan" ? "no amplitude, period " : "amplitude " + halfPlain(view.amp) + ", period ") + view.period + "° · dashed y = f(x) = 3 cos 2x + 2";
      }
      host.setAttribute("data-fn", view.fn);
      host.setAttribute("data-a", String(view.a));
      host.setAttribute("data-b", String(view.b));
      host.setAttribute("data-c", String(view.c));
      host.setAttribute("data-d", String(view.d));
      host.setAttribute("data-rx", view.a < 0 ? "1" : "0");
      host.setAttribute("data-ry", view.ry ? "1" : "0");
      host.setAttribute("data-line", view.line);
      host.setAttribute("data-preset", hit);
      host.setAttribute("data-source", state.source);
      host.setAttribute("data-ready", "1");
      ["sin", "cos", "tan"].forEach(function (name) { fnBtns[name].setAttribute("aria-pressed", state.fn === name ? "true" : "false"); });
      rxBtn.setAttribute("aria-pressed", view.a < 0 ? "true" : "false");
      ryBtn.setAttribute("aria-pressed", view.ry ? "true" : "false");
      Object.keys(stepBtns).forEach(function (step) { stepBtns[step].setAttribute("aria-pressed", +step === state.step ? "true" : "false"); });
      Object.keys(presetBtns).forEach(function (id) {
        var item = null;
        PRESETS.forEach(function (p) { if (p.id === id) item = p; });
        presetBtns[id].setAttribute("aria-pressed", matches(item) ? "true" : "false");
      });
      if (document.activeElement !== aRow.range) aRow.range.value = String(Math.abs(state.a));
      if (document.activeElement !== bRow.range) bRow.range.value = String(state.b);
      cRow.range.min = "-180";
      cRow.range.max = "180";
      cRow.range.step = String(state.step);
      if (document.activeElement !== cRow.range) cRow.range.value = String(state.c);
      if (document.activeElement !== dRow.range) dRow.range.value = String(state.d);
      aRow.val.textContent = halfPlain(state.a);
      bRow.val.textContent = halfPlain(state.b);
      cRow.val.textContent = state.c + "°";
      dRow.val.textContent = halfPlain(state.d);
      paintEq(view.tex);
      paintLine(view.line);
      metaEl.textContent = view.meta;
      paintQuote();
      host.setAttribute("data-xmin", String(X0));
      host.setAttribute("data-xmax", String(X1));
      host.setAttribute("data-yb", String(view.yBound));
      host.setAttribute("data-base", view.base ? "f" : "trig");
      plot.setRange(X0, X1, -view.yBound, view.yBound);
    }
    function apply(st, id) {
      state.fn = st.fn === "cos" || st.fn === "tan" || st.fn === "sin" ? st.fn : "sin";
      state.a = +st.a;
      state.b = Math.abs(+st.b);
      state.c = st.c == null ? 0 : Math.round(+st.c);
      state.d = st.d == null ? 0 : +st.d;
      state.ry = !!st.ry;
      state.step = 15;
      state.quoteId = PRESETS.some(function (p) { return p.id === id; }) ? id : "";
      state.source = id || "";
      render();
    }
    root.msWidget.armPresent(host, { button: presentBtn, onChange: function () { requestAnimationFrame(function () { plot.resize(); }); } });
    if (G.watchShow) G.watchShow(host, plot);
    render();
    loadQuestions(qs, sectionId(host), apply);
    host._apply = apply;
  }

  register();
})(typeof window !== "undefined" ? window : this);
