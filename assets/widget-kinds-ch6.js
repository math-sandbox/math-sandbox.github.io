(function (root) {
"use strict";
if (!root || typeof root.document === "undefined") return;
var bridge = { fx: "", x: 0, k: 2, apply: null };
var Core, COL, reduced, clamp, nice, niceIn, pretty, showEq, typeset, el, btn, fillSelect, dpSelect, check, numRange, textIn, signBadge, watchShow, bindKeys, Plot, drawArrow;
function useCore() {
  var G = root.msGraph;
  Core = G;
  COL = G.COL;
  reduced = G.reduced;
  clamp = G.clamp;
  nice = G.nice;
  niceIn = G.niceIn;
  pretty = G.pretty;
  showEq = G.showEq;
  typeset = G.typeset;
  el = G.el;
  btn = G.btn;
  fillSelect = G.fillSelect;
  dpSelect = G.dpSelect;
  check = G.check;
  numRange = G.numRange;
  textIn = G.textIn;
  signBadge = G.signBadge;
  watchShow = G.watchShow;
  bindKeys = G.bindKeys;
  Plot = G.Plot;
  drawArrow = G.drawArrow;
}
function openSection(id) {
  var sec = document.querySelector('.sec[data-sec="' + id + '"]');
  if (!sec) return;
  if (!sec.classList.contains("open")) {
    var t = sec.querySelector(".sec-toggle");
    if (t) t.click();
  }
  var tab = sec.querySelector('[role="tab"][data-tab="learn"]');
  if (tab && tab.getAttribute("aria-selected") !== "true") tab.click();
}
function mountA(host) {
  var C = Core;
  var A_PRESETS = [
  { label: 'x\u2075 + x \u2212 1  (Worked Example 6.2)', f: 'x\u2075 + x \u2212 1', a: 0, b: 1, r: [-1.6, 2.2, -3, 3], note: 'f(0) = \u22121 < 0 and f(1) = 1 > 0. The graph is continuous, so it must cross the axis between 0 and 1.' },
  { label: 'x\u00b3 + x \u2212 4  (same equation as x\u00b3 = 4 \u2212 x)', f: 'x\u00b3 + x \u2212 4', a: 1, b: 2, r: [-1.5, 3, -7, 7], note: 'The curves y = x\u00b3 and y = 4 \u2212 x meet once, between 1 and 2; rearranged, f(x) = x\u00b3 + x \u2212 4 = 0.' },
  { label: 'cos x \u2212 2x + 1  (radians)', f: 'cos x \u2212 2x + 1', a: 0, b: 1, r: [-1.5, 3, -4, 4], note: 'Trigonometric functions: the calculator must be in radians.' },
  { label: 'e\u02e3 \u2212 x \u2212 6', f: 'e^x \u2212 x \u2212 6', a: 2, b: 3, r: [-3, 4, -9, 14], note: 'f(2) < 0 < f(3). There is a second root near x = \u22126 (try zooming out).' },
  { label: 'TRAP: tan x = 0 on [3.1, 3.2]  (Explore 6.1)', f: 'tan(x)', a: 3.1, b: 3.2, r: [1.9, 4.5, -3, 3], note: 'Explore 6.1: Anil says tan x = 0 has no root between 3.1 and 3.2 because both values are positive. Tick the DEGREES box to reproduce his mistake. Mika is right: in radians tan 3.1 < 0 < tan 3.2 and the root is x = \u03c0.' },
  { label: 'TRAP: tan x on [1, 2]  (asymptote)', f: 'tan(x)', a: 1, b: 2, r: [0, 4.2, -6, 6], note: 'tan x changes sign on [1, 2] only because of the asymptote at x = \u03c0/2 \u2248 1.571. There is no root. Always check that f is continuous on [a, b].' },
  { label: 'TRAP: (x \u2212 1)\u00b2 touches the axis', f: '(x \u2212 1)\u00b2', a: 0, b: 2, r: [-1.5, 3.5, -1.5, 4], note: 'f(0) = 1 and f(2) = 1 have the same sign, but x = 1 IS a root: the graph only touches the axis. The change of sign test cannot find roots like this.' },
  { label: 'Custom function\u2026', f: 'x\u00b2 \u2212 2', a: 1, b: 2, r: [-3, 3, -4, 4], note: 'Type your own f(x) above.' }
];
var A_TWO_PRESETS = [
  { label: 'y = x\u00b3  and  y = 4 \u2212 x  (Worked Example 6.1, one root in (1, 2))',
    g: 'x\u00b3', h: '4 \u2212 x', a: 1, b: 2, r: [-1.2, 3.2, -3.2, 8],
    note: 'Worked Example 6.1: the curves meet once, between 1 and 2. That x-coordinate is the root of x\u00b3 + x \u2212 4 = 0.' },
  { label: 'y = cos x  and  y = 2x \u2212 1  (Worked Example 6.3, radians)',
    g: 'cos x', h: '2x \u2212 1', a: 0, b: 1, r: [-1.5, 3, -4, 4],
    note: 'Worked Example 6.3: one intersection in (0, 1). The calculator must be in radians.' },
  { label: 'y = e\u02e3  and  y = x + 6  (Exercise 6A Q5, two roots)',
    g: 'e^x', h: 'x + 6', a: 2, b: 2.1, r: [-8, 4, -4, 14],
    note: 'Exercise 6A Q5: two intersections \u2014 one just to the right of x = \u22126, and one in (2.0, 2.1). The interval [a, b] is set on the positive root.' },
  { label: 'y = ln(x + 1)  and  y = 3x \u2212 4  (Exercise 6A Q4, two roots)',
    g: 'ln(x + 1)', h: '3x \u2212 4', a: 1, b: 2, r: [-1.6, 3.5, -10, 6],
    note: 'Exercise 6A Q4: two intersections. One is extremely close to the vertical asymptote x = \u22121 (at x \u2248 \u22120.9991); the other is in (1, 2), where [a, b] is set. Domain: x > \u22121.' },
  { label: 'y = \u221a(1 + x)  and  y = x\u00b2  (Exercise 6A Q1, two roots)',
    g: '\u221a(1 + x)', h: 'x\u00b2', a: -1, b: 0, r: [-1.6, 2.6, -1.8, 3.5],
    note: 'Exercise 6A Q1: the square-root curve is defined only for x \u2265 \u22121. They meet once in (\u22121, 0) \u2014 the interval [a, b] \u2014 and once more for x > 0.' },
  { label: 'y = 2\u02e3  and  y = x + 4  (Exercise 6A Q10, two roots)',
    g: '2^x', h: 'x + 4', a: 2.7, b: 2.8, r: [-6, 4.5, -3, 11],
    note: 'Exercise 6A Q10: two intersections \u2014 one just to the right of x = \u22124, and the larger one in (2.7, 2.8), where [a, b] is set.' },
  { label: 'Custom g(x) and h(x)\u2026',
    g: 'x\u00b2', h: '2', a: 1, b: 2, r: [-3, 3, -1, 5],
    note: 'Type your own g(x) and h(x) above. The sign-change test applies to f(x) = g(x) \u2212 h(x).' }
];
  var nodes = {};
  function $(id) { return nodes[id]; }
  host.classList.add("ms-ch6");
  var plot;
  var sh = { card: el("div", "ms-ch6-plotcard"), tools: el("div", "ms-ch6-tools"), canvas: document.createElement("canvas") };
  sh.canvas.setAttribute("aria-label", "Graph of y = f(x), or of y = g(x) and y = h(x)");
  var cv = el("div", "ms-ch6-cv");
  cv.appendChild(sh.canvas);
  var zoomAB = btn("", "Zoom to [a, b]");
  sh.tools.appendChild(btn("ms-ch6-sq", "+", function () { plot.zoomCentre(1.5); }));
  sh.tools.appendChild(btn("ms-ch6-sq", "\u2212", function () { plot.zoomCentre(1 / 1.5); }));
  sh.tools.appendChild(btn("", "Reset view", function () { plot.resetView(); }));
  sh.tools.appendChild(zoomAB);
  sh.tools.appendChild(el("span", "ms-ch6-hint", "drag to pan \u00b7 scroll / pinch to zoom \u00b7 drag the markers a, b"));
  sh.card.appendChild(sh.tools);
  sh.card.appendChild(cv);
  var stack = el("div", "ms-ch6-stack");
  var c1 = el("div", "ms-ch6-card");
  nodes.aTitle = el("p", "ms-ch6-h", "Does f(x) = 0 have a root between a and b?");
  var seg = el("div", "ms-ch6-seg");
  seg.setAttribute("role", "group");
  nodes.aModeOne = btn("", "One function f(x)");
  nodes.aModeTwo = btn("", "Two curves g(x) = h(x)");
  nodes.aModeOne.setAttribute("aria-pressed", "true");
  nodes.aModeTwo.setAttribute("aria-pressed", "false");
  seg.appendChild(nodes.aModeOne);
  seg.appendChild(nodes.aModeTwo);
  nodes.aPreset = document.createElement("select");
  nodes.aPreset.setAttribute("aria-label", "Choose an example");
  nodes.aForm = el("div", "ms-ch6-formula");
  nodes.aOneWrap = el("div", "");
  nodes.aFx = textIn("f of x");
  nodes.aOneWrap.appendChild(el("label", "", "f(x) ="));
  nodes.aOneWrap.appendChild(nodes.aFx);
  nodes.aTwoWrap = el("div", "");
  nodes.aTwoWrap.style.display = "none";
  nodes.aG = textIn("g of x");
  nodes.aH = textIn("h of x");
  var ident = el("div", "ms-ch6-formula", "\\(g(x)=h(x)\\Leftrightarrow g(x)-h(x)=0\\)");
  var showF = check("Show f(x) = g(x) \u2212 h(x) faintly (the difference)", true);
  nodes.aShowF = showF.input;
  nodes.aTwoWrap.appendChild(el("label", "", "g(x) ="));
  nodes.aTwoWrap.appendChild(nodes.aG);
  nodes.aTwoWrap.appendChild(el("label", "", "h(x) ="));
  nodes.aTwoWrap.appendChild(nodes.aH);
  nodes.aTwoWrap.appendChild(ident);
  nodes.aTwoWrap.appendChild(el("div", "ms-ch6-small", "The roots are the x-coordinates of the intersections."));
  nodes.aTwoWrap.appendChild(showF.lab);
  nodes.aErr = el("div", "ms-ch6-err", "");
  var ar = numRange("a", "0.001"), br = numRange("b", "0.001");
  nodes.aA = ar.num; nodes.aAs = ar.range; nodes.aB = br.num; nodes.aBs = br.range;
  var deg = check("Show what a calculator in DEGREES mode would give (a common mistake)", false);
  nodes.aDeg = deg.input;
  c1.appendChild(nodes.aTitle);
  c1.appendChild(seg);
  c1.appendChild(el("label", "ms-ch6-small", "Choose an example"));
  c1.appendChild(nodes.aPreset);
  c1.appendChild(nodes.aForm);
  c1.appendChild(nodes.aOneWrap);
  c1.appendChild(nodes.aTwoWrap);
  c1.appendChild(nodes.aErr);
  c1.appendChild(el("div", "ms-ch6-small", "Use + \u2212 * / ^ , brackets, sin cos tan sec cosec cot ln exp sqrt abs, pi, e. Angles are in radians. Example: x^5 + x \u2212 1, sin(2x)."));
  c1.appendChild(ar.row);
  c1.appendChild(br.row);
  c1.appendChild(deg.lab);
  c1.appendChild(el("div", "ms-ch6-small", "Radians reminder: in Chapter 6 every trig function is in radians. Check that your calculator shows R or rad before you start (Explore 6.1: tan 3.1 < 0 < tan 3.2 in radians, but both are positive in degrees)."));
  var c2 = el("div", "ms-ch6-card");
  c2.appendChild(el("p", "ms-ch6-h", "Values and verdict"));
  nodes.aMeet = el("div", "");
  nodes.aMeet.hidden = true;
  nodes.aVals = el("div", "ms-ch6-vals");
  nodes.aVerdict = el("div", "");
  nodes.aVerdict.setAttribute("aria-live", "polite");
  nodes.aNote = el("div", "ms-ch6-small ms-ch6-note", "");
  c2.appendChild(nodes.aMeet);
  c2.appendChild(nodes.aVals);
  c2.appendChild(nodes.aVerdict);
  c2.appendChild(nodes.aNote);
  var c3 = el("div", "ms-ch6-card");
  c3.appendChild(el("p", "ms-ch6-h", "Bisection (halve the interval)"));
  nodes.aBis = btn("primary", "Bisect once");
  nodes.aBisReset = btn("", "Reset interval");
  nodes.aTblWrap = el("div", "ms-ch6-scroll");
  nodes.aTblWrap.style.display = "none";
  nodes.aTbl = document.createElement("table");
  nodes.aTblWrap.appendChild(nodes.aTbl);
  nodes.aBisMsg = el("div", "ms-ch6-small", "");
  var rowB = el("div", "ms-ch6-row");
  rowB.appendChild(nodes.aBis);
  rowB.appendChild(nodes.aBisReset);
  c3.appendChild(rowB);
  c3.appendChild(nodes.aTblWrap);
  c3.appendChild(nodes.aBisMsg);
  stack.appendChild(c1);
  stack.appendChild(c2);
  stack.appendChild(c3);
  stack.appendChild(el("div", "ms-ch6-small", "A change of sign indicates the presence of a root."));
  host.appendChild(sh.card);
  host.appendChild(stack);
  typeset(ident);
  var A = { f: null, fd: null, g: null, h: null, gd: null, hd: null, a: 0, b: 1, a0: 0, b0: 1, rows: [], preset: 0, presetOne: 0, presetTwo: 0, bisecting: false, mode: "one", showF: true, meets: [], breaks: [], canGo: false, v: null };
  function aPresets() { return A.mode === "two" ? A_TWO_PRESETS : A_PRESETS; }
  function aFill() { fillSelect($("aPreset"), aPresets()); }
  function aRange(lo, hi) { ["aAs", "aBs"].forEach(function (id) { $(id).min = lo; $(id).max = hi; }); }
  function aSetInputs() {
    $("aA").value = niceIn(A.a);
    $("aB").value = niceIn(A.b);
    var lo = +$("aAs").min, hi = +$("aAs").max;
    if (A.a < lo || A.b < lo) aRange(Math.min(A.a, A.b, lo), hi);
    if (A.a > hi || A.b > hi) aRange(+$("aAs").min, Math.max(A.a, A.b, hi));
    $("aAs").value = A.a;
    $("aBs").value = A.b;
  }
  function aCompile() {
    try {
      if (A.mode === "two") {
        A.g = C.compile($("aG").value);
        A.h = C.compile($("aH").value);
        A.gd = C.compile($("aG").value, { deg: true });
        A.hd = C.compile($("aH").value, { deg: true });
        A.f = function (x) { return A.g(x) - A.h(x); };
        A.fd = function (x) { return A.gd(x) - A.hd(x); };
      } else {
        A.f = C.compile($("aFx").value);
        A.fd = C.compile($("aFx").value, { deg: true });
        A.g = A.h = A.gd = A.hd = null;
      }
      $("aErr").textContent = "";
      return true;
    } catch (e) {
      $("aErr").textContent = e.message;
      A.f = null;
      A.g = A.h = null;
      return false;
    }
  }
  function aMeetHTML() {
    var box = $("aMeet"), n = (A.meets || []).length;
    if (A.mode !== "two") { box.hidden = true; box.innerHTML = ""; host.setAttribute("data-meets", "0"); return; }
    box.hidden = false;
    host.setAttribute("data-meets", String(n));
    var word = n === 1 ? "root" : "roots";
    var lis = A.meets.map(function (m, i) {
      return "<li><span class=\"m\">x<sub>" + (i + 1) + "</sub> = " + C.fmt(m.x, 4) + "</span> at <span class=\"m\">y = " + C.fmtSig(m.y, 4) + "</span></li>";
    }).join("");
    var html = '<div class="ms-ch6-box ' + (n ? "ok" : "info") + '"><div class="ms-ch6-big">Number of intersections in view: <b>' + n + "</b> \u21d2 " + n + " " + word + "</div>" +
      (n ? '<ul class="ms-ch6-meet">' + lis + "</ul>" : '<div class="ms-ch6-small">Pan or zoom out to look for more, and check the domain of g and h.</div>') +
      '<div class="ms-ch6-small">The sign-change test below is for f(x) = g(x) \u2212 h(x). The book may write the difference the other way round; the signs swap, but a change of sign is still a change of sign.</div></div>';
    if (box._html !== html) { box.innerHTML = html; box._html = html; }
  }
  function aFindMeets(p) {
    A.meets = [];
    A.breaks = [];
    if (A.mode !== "two" || !A.f || !A.g || p.w < 2) return;
    var lo = Math.min(p.x(0), p.x(p.w)), hi = Math.max(p.x(0), p.x(p.w));
    var yLo = Math.min(p.y(p.h), p.y(0)), yHi = Math.max(p.y(p.h), p.y(0));
    var pad = 0.02 * (yHi - yLo);
    var found = C.intersections(A.f, lo, hi);
    A.breaks = found.breaks || [];
    (found.xs || []).forEach(function (x) {
      var y = A.g(x);
      if (!isFinite(y)) y = A.h(x);
      if (isFinite(y) && y >= yLo - pad && y <= yHi + pad) A.meets.push({ x: x, y: y });
    });
  }
  function aTable() {
    var w = $("aTblWrap");
    if (!A.rows.length) { w.style.display = "none"; return; }
    w.style.display = "";
    $("aTbl").innerHTML = '<tr><th>step</th><th class="m">a</th><th class="m">b</th><th class="m">midpoint m</th><th class="m">f(m)</th><th>root in</th></tr>' +
      A.rows.map(function (r, i) {
        return "<tr" + (i === A.rows.length - 1 ? ' class="last"' : "") + "><td>" + (i + 1) + '</td><td class="m">' + nice(r.a) + '</td><td class="m">' + nice(r.b) + '</td><td class="m">' + nice(r.m) + '</td><td class="m">' + C.fmtSig(r.fm, 4) + '</td><td class="m">(' + nice(r.na) + ", " + nice(r.nb) + ")</td></tr>";
      }).join("");
    w.scrollTop = w.scrollHeight;
  }
  function aBisMsg() {
    var m = $("aBisMsg");
    if (A.rows.length) m.textContent = "Width of the interval: " + C.fmtSig(Math.abs(A.b - A.a), 3) + ". Each step halves it.";
    else if (A.v && A.v.kind === "sign-ok" && !$("aDeg").checked) m.textContent = "Press the button: the midpoint m is tested and the half with the sign change is kept.";
    else m.textContent = "Bisection needs a valid change of sign on [a, b] (and degrees mode off).";
  }
  function aUpdate() {
    var P = aPresets()[A.preset], degOn = $("aDeg").checked;
    $("aNote").textContent = P ? P.note : "";
    if (A.mode === "two") showEq($("aForm"), [["g(x)=", $("aG").value], ["h(x)=", $("aH").value]]);
    else showEq($("aForm"), [["f(x)=", $("aFx").value]]);
    if (!aCompile()) {
      $("aVals").innerHTML = "";
      $("aVerdict").innerHTML = '<div class="ms-ch6-box warn">Fix the function above to continue.</div>';
      A.meets = [];
      aMeetHTML();
      host.setAttribute("data-verdict", "");
      if (plot) plot.requestRender();
      return;
    }
    var f = degOn ? A.fd : A.f, v = C.verdictA(f, A.a, A.b);
    A.v = v;
    var an = nice(A.a), bn = nice(A.b);
    $("aVals").innerHTML =
      '<div class="k m">f(a) = f(' + an + ')</div><div><b class="m">' + C.fmtSig(v.fa, 4) + "</b> " + signBadge(v.fa) + "</div>" +
      '<div class="k m">f(b) = f(' + bn + ')</div><div><b class="m">' + C.fmtSig(v.fb, 4) + "</b> " + signBadge(v.fb) + "</div>";
    var h = "", sc = v.scan, at = function (x) { return nice(+x.toFixed(4)); };
    if (degOn) h += '<div class="ms-ch6-box warn"><b>Degrees mode:</b> the values above come from a calculator set to degrees. For trigonometry in this chapter they are wrong. The graph is still drawn in radians.</div>';
    if (v.kind === "sign-ok") h += '<div class="ms-ch6-box ok"><div class="ms-ch6-big">Change of sign and f continuous \u21d2 root in (' + an + ", " + bn + ')</div><div class="ms-ch6-small">f(a) and f(b) have opposite signs, and a scan of [a, b] found no asymptote or break. Write: \u201cA change of sign indicates the presence of a root.\u201d</div></div>';
    else if (v.kind === "sign-disc") h += '<div class="ms-ch6-box warn"><div class="ms-ch6-big">\u26a0 Sign change, but f is NOT continuous on [a, b]</div><div>f has a break (asymptote) near x = ' + at(sc.disc !== null ? sc.disc : sc.undef) + ". The sign change may be caused by the asymptote, so it does <b>not</b> show a root.</div></div>";
    else if (v.kind === "nosign") h += '<div class="ms-ch6-box info"><div class="ms-ch6-big">No change of sign between f(a) and f(b)</div><div>This does not prove there is no root.' +
      (sc.crossings > 0 ? " <b>Here the graph does cross the axis " + (sc.crossings > 1 ? sc.crossings + " times" : "inside (a, b)") + "</b>: an even number of crossings cancels the sign change." : "") +
      (sc.touch !== null || sc.zero !== null ? " <b>The graph touches the axis near x = " + at(sc.zero !== null ? sc.zero : sc.touch) + "</b>: a root without a change of sign." : "") +
      (sc.crossings === 0 && sc.touch === null && sc.zero === null ? " Look at the graph: it may cross twice, or only touch the axis, outside the points tested." : "") + "</div></div>";
    else if (v.kind === "nosign-disc") h += '<div class="ms-ch6-box warn"><div class="ms-ch6-big">No change of sign, and f has a break</div><div>f is not continuous near x = ' + at(sc.disc !== null ? sc.disc : sc.undef) + ". The test does not apply on this interval.</div></div>";
    else if (v.kind === "zero-end") h += '<div class="ms-ch6-box ok"><div class="ms-ch6-big">f(a) or f(b) is exactly 0</div><div>That end point is itself a root.</div></div>';
    else if (v.kind === "undefined-end") h += '<div class="ms-ch6-box warn"><div class="ms-ch6-big">f is not defined at a or b</div><div>Choose end points inside the domain of f.</div></div>';
    else h += '<div class="ms-ch6-box info">Choose a &lt; b (drag the markers or type values).</div>';
    $("aVerdict").innerHTML = h;
    var canB = v.kind === "sign-ok" && !degOn;
    $("aBis").disabled = !(canB || (A.rows.length && A.canGo));
    host.setAttribute("data-verdict", v.kind);
    host.setAttribute("data-a", String(A.a));
    host.setAttribute("data-b", String(A.b));
    aBisMsg();
    aMeetHTML();
    if (plot) plot.requestRender();
  }
  function aSetPreset(i, keepFx) {
    var list = aPresets(), p = list[i];
    if (!p) return;
    A.preset = i;
    if (A.mode === "two") A.presetTwo = i; else A.presetOne = i;
    if (!keepFx) {
      if (A.mode === "two") { $("aG").value = p.g; $("aH").value = p.h; }
      else $("aFx").value = p.f;
    }
    A.a = p.a;
    A.b = p.b;
    A.rows = [];
    A.canGo = false;
    aTable();
    plot.setRange.apply(plot, p.r);
    aRange(p.r[0], p.r[1]);
    aSetInputs();
    aUpdate();
  }
  function aSetMode(mode) {
    var i = mode === "two" ? A.presetTwo : A.presetOne;
    A.mode = mode;
    $("aModeOne").setAttribute("aria-pressed", mode === "one" ? "true" : "false");
    $("aModeTwo").setAttribute("aria-pressed", mode === "two" ? "true" : "false");
    $("aOneWrap").style.display = mode === "one" ? "" : "none";
    $("aTwoWrap").style.display = mode === "two" ? "" : "none";
    $("aTitle").textContent = mode === "two" ? "Do y = g(x) and y = h(x) intersect?" : "Does f(x) = 0 have a root between a and b?";
    aFill();
    $("aPreset").value = String(i);
    aSetPreset(i, false);
    if (mode === "two") typeset(ident);
  }
  function aInput(which, val) {
    if (!isFinite(val)) return;
    if (!A.bisecting) { A.rows = []; A.canGo = false; aTable(); }
    A[which] = val;
    aSetInputs();
    aUpdate();
  }
  function aBisect() {
    if (!A.f || !A.v || (A.v.kind !== "sign-ok" && !(A.rows.length && A.canGo))) return;
    if (!A.rows.length) { A.a0 = A.a; A.b0 = A.b; }
    var a = Math.min(A.a, A.b), b = Math.max(A.a, A.b), r = C.bisectStep(A.f, a, b);
    if (b - a < 1e-11) { $("aBisMsg").textContent = "The interval is at the limit of calculator precision."; return; }
    A.rows.push({ a: a, b: b, m: r.m, fm: r.fm, na: r.a, nb: r.b });
    A.bisecting = true;
    A.a = r.a;
    A.b = r.b;
    aSetInputs();
    aUpdate();
    A.bisecting = false;
    A.canGo = A.v.kind === "sign-ok" && r.a < r.b;
    $("aBis").disabled = !A.canGo;
    aTable();
    aBisMsg();
  }
  function aDraw(c, p) {
    if (!A.f) return;
    var two = A.mode === "two", v = A.v, lo = Math.min(A.a, A.b), hi = Math.max(A.a, A.b), degOn = $("aDeg").checked;
    if (two) aFindMeets(p);
    if (v && v.kind === "sign-ok") { c.fillStyle = "rgba(37,99,235,.12)"; c.fillRect(p.X(lo), 0, p.X(hi) - p.X(lo), p.h); }
    if (two) {
      (A.breaks || []).forEach(function (x) { p.vline(x, -1e12, 1e12, "rgba(107,114,128,.55)", [5, 5], 1.3); });
      if (A.showF && $("aShowF").checked) p.curve(A.f, "rgba(107,114,128,.75)", 1.6, [6, 5]);
      if (A.g) p.curve(A.g, COL.navy, 2.6);
      if (A.h) p.curve(A.h, COL.curveH, 2.6);
      var items = [{ color: COL.navy, label: "y = g(x) = " + pretty($("aG").value) }, { color: COL.curveH, label: "y = h(x) = " + pretty($("aH").value) }];
      if (A.showF && $("aShowF").checked) items.push({ color: "rgba(107,114,128,.9)", label: "y = f(x) = g(x) \u2212 h(x)", dash: [6, 5] });
      p.legend(items);
      A.meets.forEach(function (m, i) {
        p.vline(m.x, 0, m.y, "rgba(185,28,28,.35)", [3, 4], 1.2);
        p.dot(m.x, m.y, 7, COL.red, "#fff", true);
        var X = p.X(m.x), Y = clamp(p.Y(m.y), 16, p.h - 16);
        var side = X > p.w - 40 ? -1 : 1;
        p.text(String(i + 1), X + side * 12, Y - 4, COL.red, side > 0 ? "left" : "right", 15, false);
      });
      aMeetHTML();
    } else {
      p.legend([{ color: COL.navy, label: "y = " + pretty($("aFx").value) }]);
      p.curve(A.f, COL.navy, 2.6);
    }
    A.rows.forEach(function (r) { p.vline(r.m, 0, 0, COL.gold); var X = p.X(r.m), Y = p.Y(0); c.fillStyle = COL.gold; c.fillRect(X - 1, Y - 6, 2, 12); });
    var pts = [["a", A.a, v ? v.fa : NaN], ["b", A.b, v ? v.fb : NaN]];
    var closeAB = Math.abs(p.X(A.a) - p.X(A.b)) < 72;
    pts.forEach(function (q) {
      var X = p.X(q[1]), Y0 = p.Y(0), col = q[2] > 0 ? COL.teal : COL.amber;
      if (isFinite(q[2])) { p.vline(q[1], 0, q[2], col, [5, 4], 1.6); p.dot(q[1], q[2], 6.5, col, "#fff", degOn); }
      c.fillStyle = COL.navy;
      c.beginPath();
      c.moveTo(X, Y0 - 2);
      c.lineTo(X - 7, Y0 + 11);
      c.lineTo(X + 7, Y0 + 11);
      c.closePath();
      c.fill();
      var narrow = p.w < 420;
      var nameA = "center", nameX = X;
      if (X < 36) { nameA = "left"; nameX = 4; }
      else if (X > p.w - 36) { nameA = "right"; nameX = p.w - 4; }
      p.text(q[0] + " = " + nice(q[1]), nameX, Math.min(p.h - 8, Y0 + (closeAB && q[0] === "b" ? 48 : 32)), COL.navy, nameA, narrow ? 12 : 14, false);
      if (isFinite(q[2]) && !narrow) {
        var Yd = clamp(p.Y(q[2]), 18, p.h - 14);
        var toRight = X < p.w * 0.55;
        if (X < 72) toRight = true;
        if (X > p.w - 72) toRight = false;
        var fA = toRight ? "left" : "right";
        var fX = toRight ? Math.min(p.w - 4, X + 8) : Math.max(4, X - 8);
        var fY = Yd + (Math.abs(Yd - Y0) < 28 ? (q[2] >= 0 ? -14 : 16) : (q[2] > 0 ? -10 : 14));
        p.text((degOn ? "deg " : "") + "f(" + q[0] + ")=" + C.fmtSig(q[2], 4), fX, clamp(fY, 14, p.h - 6), col, fA, 13);
      }
    });
  }
  function aHit(px, py) {
    var best = null, bd = 18;
    [["a", "fa"], ["b", "fb"]].forEach(function (q) {
      var X = plot.X(A[q[0]]);
      var fy = A.v ? plot.Y(A.v[q[1]]) : plot.Y(0);
      var d2 = Math.min(Math.hypot(px - X, py - plot.Y(0)), isFinite(fy) ? Math.hypot(px - X, py - clamp(fy, 8, plot.h - 8)) : 1e9);
      if (d2 < bd) { bd = d2; best = q[0]; }
    });
    if (!best) return null;
    return { move: function (x) { aInput(best, +x.toFixed(Math.max(3, Math.ceil(-Math.log10(1 / plot.view.sx)) + 1))); } };
  }
  function typed() {
    var last = aPresets().length - 1;
    if (A.preset !== last) {
      $("aPreset").value = String(last);
      A.preset = last;
      if (A.mode === "two") A.presetTwo = last; else A.presetOne = last;
    }
    A.rows = [];
    A.canGo = false;
    aTable();
    aUpdate();
  }
  plot = new Plot(sh.canvas, aDraw, {
    hit: aHit,
    focus: function () { host.focus({ preventScroll: true }); },
    avoid: function () { return [plot.X(A.a), plot.X(A.b)]; }
  });
  $("aModeOne").addEventListener("click", function () { if (A.mode !== "one") aSetMode("one"); });
  $("aModeTwo").addEventListener("click", function () { if (A.mode !== "two") aSetMode("two"); });
  $("aPreset").addEventListener("change", function () { aSetPreset(+this.value, false); });
  $("aFx").addEventListener("input", typed);
  $("aG").addEventListener("input", typed);
  $("aH").addEventListener("input", typed);
  $("aShowF").addEventListener("change", function () { A.showF = this.checked; plot.requestRender(); });
  $("aA").addEventListener("input", function () { aInput("a", parseFloat(this.value)); });
  $("aB").addEventListener("input", function () { aInput("b", parseFloat(this.value)); });
  $("aAs").addEventListener("input", function () { aInput("a", parseFloat(this.value)); });
  $("aBs").addEventListener("input", function () { aInput("b", parseFloat(this.value)); });
  $("aDeg").addEventListener("change", function () { A.rows = []; A.canGo = false; aTable(); aUpdate(); });
  $("aBis").addEventListener("click", aBisect);
  zoomAB.addEventListener("click", function () {
    var lo = Math.min(A.a, A.b), hi = Math.max(A.a, A.b), w = hi - lo;
    if (!(w > 0) || !A.v) return;
    var ym = Math.max(Math.abs(A.v.fa), Math.abs(A.v.fb));
    if (!isFinite(ym) || ym === 0) ym = w;
    ym *= 1.8;
    plot.animateTo(plot.viewFor(lo - w * 0.3, hi + w * 0.3, -ym, ym), 800);
  });
  $("aBisReset").addEventListener("click", function () {
    if (!A.rows.length) return;
    A.rows = [];
    A.canGo = false;
    A.a = A.a0;
    A.b = A.b0;
    aTable();
    aSetInputs();
    aUpdate();
  });
  bindKeys(host, { space: aBisect, zoom: function (f) { plot.zoomCentre(f); }, reset: function () { plot.resetView(); } });
  aFill();
  aSetPreset(0);
  watchShow(host, plot);
  host.setAttribute("data-ready", "1");
}

function mountB(host) {
  var C = Core;
  var B_PRESETS = [
  { label: 'x = \u2075\u221a(1 \u2212 x),  x\u2081 = 0.5   (spiral, root \u2248 0.7549)', F: '(1 \u2212 x)^(1/5)', x1: 0.5, k: 2, r: [-0.4, 1.4, -0.4, 1.4], sr: [-0.5, 1.5] },
  { label: 'x = 3/x \u2212 1,  x\u2081 = \u22122.5   (Worked Example 6.4, \u03b1 = \u22122.30)', F: '3/x \u2212 1', x1: -2.5, k: 2, r: [-3.5, -1.2, -3.5, -1.2], sr: [-4, -1] },
  { label: 'x = ln(2x + 1),  x\u2081 = 1   (staircase, \u03b2 \u2248 1.2564)', F: 'ln(2x + 1)', x1: 1, k: 3, r: [-0.2, 2, -0.2, 2], sr: [-0.4, 2.2], tip: 'Tip: change the stop rule to 2 d.p. and run again. It stops at x<sub>8</sub> with 1.25 and 1.25, yet β = 1.26 to 2 d.p. Slow convergence can fool “same when rounded”: that is why the proof uses a change of sign.' },
  { label: 'Exercise 6B Q1: x = (7 \u2212 x\u00b3)/5,  x\u2081 = 1.1', F: '(7 \u2212 x\u00b3)/5', x1: 1.1, k: 2, r: [0.9, 1.3, 0.9, 1.3], sr: [0.8, 1.4] },
  { label: 'CONTRAST: x = 1 \u2212 x\u2075,  x\u2081 = 0.5   (does not converge)', F: '1 \u2212 x\u2075', x1: 0.5, k: 2, r: [-0.4, 1.4, -0.4, 1.4], sr: [-0.5, 1.5] },
  { label: 'CONTRAST: x = (e\u02e3 \u2212 1)/2,  x\u2081 = 1.3   (runs away from \u03b2)', F: '(e^x \u2212 1)/2', x1: 1.3, k: 2, r: [-0.4, 2.6, -0.4, 2.6], sr: [0, 2.5] },
  { label: 'Custom F(x)\u2026', F: '\u221a(x + 2)', x1: 0, k: 2, r: [-3, 5, -3, 5], sr: [-3, 5] }
];
  var nodes = {};
  function $(id) { return nodes[id]; }
  host.classList.add("ms-ch6");
  var plot;
  var card = el("div", "ms-ch6-plotcard");
  var tools = el("div", "ms-ch6-tools");
  var canvas = document.createElement("canvas");
  canvas.setAttribute("aria-label", "Cobweb or staircase diagram");
  var cv = el("div", "ms-ch6-cv");
  cv.appendChild(canvas);
  var zoomX = btn("", "Zoom to latest x\u2099");
  tools.appendChild(btn("ms-ch6-sq", "+", function () { plot.zoomCentre(1.5); }));
  tools.appendChild(btn("ms-ch6-sq", "\u2212", function () { plot.zoomCentre(1 / 1.5); }));
  tools.appendChild(btn("", "Reset view", function () { plot.resetView(); }));
  tools.appendChild(zoomX);
  tools.appendChild(el("span", "ms-ch6-hint", "drag to pan \u00b7 scroll / pinch to zoom"));
  card.appendChild(tools);
  card.appendChild(cv);
  var stack = el("div", "ms-ch6-stack");
  var c1 = el("div", "ms-ch6-card");
  c1.appendChild(el("p", "ms-ch6-h", "Iterate x\u2099\u208a\u2081 = F(x\u2099)"));
  var note = el("div", "ms-ch6-small", "Here the two curves are \\(y=x\\) and \\(y=F(x)\\). A root of \\(x=F(x)\\) is an intersection of these graphs.");
  nodes.bPreset = document.createElement("select");
  nodes.bPreset.setAttribute("aria-label", "Choose an example");
  nodes.bForm = el("div", "ms-ch6-formula");
  nodes.bFx = textIn("F of x");
  nodes.bErr = el("div", "ms-ch6-err", "");
  var xr = numRange("x\u2081", "0.01");
  nodes.bX1 = xr.num;
  nodes.bX1s = xr.range;
  nodes.bStep = btn("primary", "Step");
  nodes.bRun = btn("", "Run to convergence");
  nodes.bReset = btn("", "Reset");
  nodes.bSpeed = document.createElement("input");
  nodes.bSpeed.type = "range";
  nodes.bSpeed.min = "1";
  nodes.bSpeed.max = "10";
  nodes.bSpeed.value = "5";
  nodes.bSpeed.setAttribute("aria-label", "Speed");
  nodes.bSpeedL = el("span", "ms-ch6-small", "level 5");
  nodes.bDp = dpSelect();
  nodes.bDp.setAttribute("aria-label", "Stop when consecutive values agree to");
  var speedRow = el("div", "ms-ch6-row");
  speedRow.appendChild(el("label", "", "Speed"));
  speedRow.appendChild(nodes.bSpeed);
  speedRow.appendChild(nodes.bSpeedL);
  var dpRow = el("div", "ms-ch6-row");
  dpRow.appendChild(el("label", "", "Stop when consecutive values agree to"));
  dpRow.appendChild(nodes.bDp);
  var stepRow = el("div", "ms-ch6-row");
  stepRow.appendChild(nodes.bStep);
  stepRow.appendChild(nodes.bRun);
  stepRow.appendChild(nodes.bReset);
  c1.appendChild(note);
  c1.appendChild(el("label", "ms-ch6-small", "Choose an example"));
  c1.appendChild(nodes.bPreset);
  c1.appendChild(nodes.bForm);
  c1.appendChild(el("label", "", "F(x) ="));
  c1.appendChild(nodes.bFx);
  c1.appendChild(nodes.bErr);
  c1.appendChild(xr.row);
  c1.appendChild(stepRow);
  c1.appendChild(speedRow);
  c1.appendChild(dpRow);
  var c2 = el("div", "ms-ch6-card");
  c2.appendChild(el("p", "ms-ch6-h", "What is happening?"));
  nodes.bStatus = el("div", "");
  nodes.bStatus.setAttribute("aria-live", "polite");
  var teacher = check("Teacher note (beyond the syllabus)", false);
  nodes.bTeacher = teacher.input;
  nodes.bTeacherNote = el("div", "ms-ch6-box info", "");
  nodes.bTeacherNote.style.display = "none";
  c2.appendChild(nodes.bStatus);
  c2.appendChild(teacher.lab);
  c2.appendChild(nodes.bTeacherNote);
  var c3 = el("div", "ms-ch6-card");
  c3.appendChild(el("p", "ms-ch6-h", "Table of values"));
  var full = check("Show full precision (instead of 4 d.p.)", false);
  nodes.bFull = full.input;
  nodes.bTblWrap = el("div", "ms-ch6-scroll");
  nodes.bTbl = document.createElement("table");
  nodes.bTblWrap.appendChild(nodes.bTbl);
  c3.appendChild(full.lab);
  c3.appendChild(nodes.bTblWrap);
  stack.appendChild(c1);
  stack.appendChild(c2);
  stack.appendChild(c3);
  stack.appendChild(el("div", "ms-ch6-small", "The new guess comes from the old guess. Same when rounded is not the proof."));
  host.appendChild(card);
  host.appendChild(stack);
  typeset(note);
  var Bs = { F: null, xs: [], preset: 0, k: 2, timer: null, running: false, alpha: null };
  function bFill() { fillSelect($("bPreset"), B_PRESETS); }
  function bCompile() {
    try { Bs.F = C.compile($("bFx").value); $("bErr").textContent = ""; return true; }
    catch (e) { $("bErr").textContent = e.message; Bs.F = null; return false; }
  }
  function bStop() {
    if (Bs.timer) clearTimeout(Bs.timer);
    Bs.timer = null;
    Bs.running = false;
    $("bRun").textContent = "Run to convergence";
  }
  function bStatus() { return C.analyse(Bs.xs, Bs.k); }
  function sub(n) { return "x<sub>" + n + "</sub>"; }
  function bRefresh() {
    var st = Bs.xs.length ? bStatus() : { status: "none" }, n = Bs.xs.length, k = Bs.k, h = "";
    var xn = Bs.xs[n - 1], fullOn = $("bFull").checked;
    showEq($("bForm"), [["x_{n+1}=", $("bFx").value]]);
    bridge.fx = $("bFx").value;
    bridge.k = k;
    bridge.x = n ? xn : 0;
    if (!Bs.F) h = '<div class="ms-ch6-box warn">Fix F(x) above to continue.</div>';
    else {
      h += '<div class="m">Current: ' + sub(n) + " = <b>" + (fullOn ? C.fmtFull(xn) : C.fmt(xn, 4)) + "</b></div>";
      if (st.status === "converged") {
        var r = C.fmt(C.roundTo(xn, k), k);
        h += '<div class="ms-ch6-box ok"><div class="ms-ch6-big">Converged: ' + sub(n - 1) + " and " + sub(n) + " agree to " + k + " d.p. (both give " + r + ')</div><div class="ms-ch6-small">The values agree when rounded, but <b>same when rounded is not the proof</b>. Prove it with the change of sign test.</div><div class="ms-ch6-row"><button type="button" class="primary ms-ch6-prove">Prove it in 6.3 \u2192</button></div></div>';
      } else if (st.status === "diverging") h += '<div class="ms-ch6-box warn"><div class="ms-ch6-big">Not converging</div><div>The values move away from the root or bounce around. This rearrangement does not find the root; try another one.</div></div>';
      else if (st.status === "undefined") h += '<div class="ms-ch6-box warn"><div class="ms-ch6-big">F(x) is undefined at ' + sub(n - 1) + "</div><div>For example a logarithm of a negative number, or division by zero. The iteration stops.</div></div>";
      else h += '<div class="ms-ch6-box info">Press <b>Step</b>: the new guess comes from the old guess.</div>';
      var slope = null, where = "";
      if (Bs.alpha !== null) { slope = C.deriv(Bs.F, Bs.alpha); where = "near the root \u2248 " + C.fmt(Bs.alpha, 4); }
      else if (isFinite(xn)) { slope = C.deriv(Bs.F, xn); where = "near " + sub(n); }
      if (slope !== null && isFinite(slope)) {
        h += "<div>Shape: <b>" + (slope >= 0 ? "staircase" : "cobweb (spiral)") + "</b> \u2014 the curve y = F(x) " + (slope >= 0 ? "slopes upwards" : "slopes downwards") + " where it meets y = x, so the path " + (slope >= 0 ? "climbs monotonically from one side." : "alternates from side to side.") + "</div>";
      }
      var tn = "";
      if (slope !== null && isFinite(slope)) {
        tn = "F\u2032 " + where + " \u2248 <b class=\"m\">" + C.fmtSig(slope, 3) + "</b>. ";
        tn += Math.abs(slope) < 1 ? "Since |F\u2032| < 1 the steps shrink and the iteration converges to the root. " : "Since |F\u2032| > 1 the steps grow and the iteration moves away from the root. ";
        tn += '<br><span class="ms-ch6-small">The rule |F\u2032(\u03b1)| &lt; 1 is not in the 9709 syllabus: students show convergence from a graph and from the numbers.</span>';
      } else tn = "No fixed point found near the start.";
      $("bTeacherNote").innerHTML = tn;
      if (B_PRESETS[Bs.preset] && B_PRESETS[Bs.preset].tip) h += '<div class="ms-ch6-box info ms-ch6-small">' + B_PRESETS[Bs.preset].tip + "</div>";
    }
    $("bStatus").innerHTML = h;
    var prove = $("bStatus").querySelector(".ms-ch6-prove");
    if (prove) prove.addEventListener("click", function (e) {
      e.preventDefault();
      openSection("P23-6.3");
      if (bridge.apply) bridge.apply();
      var w = document.querySelector('[data-widget="ch6-accuracy"]');
      if (w) w.scrollIntoView({ block: "nearest" });
    });
    var rows = "<tr><th>n</th><th class=\"m\">x<sub>n</sub>" + (fullOn ? "" : " (4 d.p.)") + "</th><th class=\"m\">to " + k + " d.p.</th><th>same as previous?</th></tr>";
    for (var i = 0; i < n; i++) {
      var v = Bs.xs[i], rd = C.roundTo(v, k), same = i > 0 && isFinite(v) && rd === C.roundTo(Bs.xs[i - 1], k);
      rows += '<tr class="' + (i === n - 1 ? "last " : "") + (same ? "yes" : "") + '"><td>' + (i + 1) + '</td><td class="m">' + (fullOn ? C.fmtFull(v) : C.fmt(v, 4)) + '</td><td class="m">' + (isFinite(v) ? C.fmt(rd, k) : "\u2014") + "</td><td>" + (i === 0 ? "" : same ? "Yes" : "No") + "</td></tr>";
    }
    $("bTbl").innerHTML = rows;
    $("bTblWrap").scrollTop = $("bTblWrap").scrollHeight;
    $("bStep").disabled = !Bs.F || (Bs.xs.length && !isFinite(xn));
    host.setAttribute("data-status", st.status || "");
    host.setAttribute("data-n", String(n));
    host.setAttribute("data-last", n && isFinite(xn) ? String(xn) : "");
    if (plot) plot.requestRender();
  }
  function bReset() {
    bStop();
    if (!bCompile()) { Bs.xs = []; bRefresh(); return; }
    var x1 = parseFloat($("bX1").value);
    if (!isFinite(x1)) x1 = 0;
    Bs.xs = [x1];
    Bs.k = +$("bDp").value;
    Bs.alpha = null;
    var fp = C.fixedPoints(Bs.F, x1 - 6, x1 + 6);
    fp.sort(function (u, v) { return Math.abs(u - x1) - Math.abs(v - x1); });
    Bs.alpha = fp.length ? fp[0] : null;
    bRefresh();
  }
  function bSetPreset(i) {
    var p = B_PRESETS[i];
    Bs.preset = i;
    $("bFx").value = p.F;
    $("bX1").value = niceIn(p.x1);
    $("bDp").value = String(p.k);
    $("bX1s").min = p.sr[0];
    $("bX1s").max = p.sr[1];
    $("bX1s").value = p.x1;
    plot.setRange.apply(plot, p.r);
    bReset();
  }
  function bStep() {
    if (!Bs.F || !Bs.xs.length) return false;
    var last = Bs.xs[Bs.xs.length - 1];
    if (!isFinite(last) || Math.abs(last) > 1e12) return false;
    Bs.xs.push(Bs.F(last));
    bRefresh();
    return true;
  }
  function bRun() {
    if (Bs.running) { bStop(); return; }
    if (!Bs.F) return;
    Bs.running = true;
    $("bRun").textContent = "Pause";
    var speed = +$("bSpeed").value;
    var delays = [1100, 800, 600, 450, 320, 220, 140, 80, 40, 0];
    function tick() {
      if (!Bs.running) return;
      if (bStatus().status !== "running" || Bs.xs.length >= 200) { bStop(); return; }
      if (reduced() || speed >= 10) {
        var guard = 0;
        while (guard++ < 200 && bStatus().status === "running") Bs.xs.push(Bs.F(Bs.xs[Bs.xs.length - 1]));
        bRefresh();
        bStop();
        return;
      }
      bStep();
      Bs.timer = setTimeout(tick, delays[speed - 1]);
    }
    tick();
  }
  function bDraw(c, p) {
    if (!Bs.F) return;
    p.legend([{ color: COL.axis, label: "y = x", dash: [6, 5] }, { color: COL.navy, label: "y = F(x) = " + pretty($("bFx").value) }]);
    p.curve(function (x) { return x; }, COL.axis, 1.8, [7, 5]);
    p.curve(Bs.F, COL.navy, 2.6);
    var xs = Bs.xs, n = xs.length;
    if (!n) return;
    var pts = [[xs[0], 0]];
    for (var i = 0; i < n - 1; i++) { pts.push([xs[i], xs[i + 1]]); pts.push([xs[i + 1], xs[i + 1]]); }
    var LIM = 1e6;
    c.lineWidth = 2;
    c.lineJoin = "round";
    for (var j = 1; j < pts.length; j++) {
      var a = pts[j - 1], b = pts[j];
      if (!isFinite(a[0] + a[1] + b[0] + b[1])) break;
      var x0 = clamp(p.X(a[0]), -LIM, LIM), y0 = clamp(p.Y(a[1]), -LIM, LIM), x1 = clamp(p.X(b[0]), -LIM, LIM), y1 = clamp(p.Y(b[1]), -LIM, LIM);
      var latest = j >= pts.length - 2;
      c.strokeStyle = latest ? COL.red : "rgba(37,99,235,.55)";
      c.fillStyle = latest ? COL.red : "rgba(37,99,235,.85)";
      c.beginPath();
      c.moveTo(x0, y0);
      c.lineTo(x1, y1);
      c.stroke();
      if (Math.hypot(x1 - x0, y1 - y0) > 26) drawArrow(c, x0, y0, x1, y1, 6);
    }
    var subs = "\u2080\u2081\u2082\u2083\u2084\u2085\u2086\u2087\u2088\u2089";
    for (var q = 0; q < Math.min(n, 9); q++) {
      var v = xs[q];
      if (!isFinite(v)) break;
      var Y = q === 0 ? p.Y(0) : p.Y(v);
      p.dot(v, q === 0 ? 0 : v, 3.6, COL.navy);
      p.text("x" + subs.charAt(q + 1), p.X(v) + 6, Y + (q === 0 ? 20 : (q > 0 && xs[q] > xs[q - 1] ? -9 : 17)), COL.navy, "left", 13, true);
    }
    if (bStatus().status === "converged" && Bs.alpha !== null) p.dot(Bs.alpha, Bs.alpha, 7, COL.red, "#fff", true);
    if (isFinite(xs[n - 1])) p.dot(xs[n - 1], xs[n - 1], 5.5, COL.red);
  }
  plot = new Plot(canvas, bDraw, { square: true, focus: function () { host.focus({ preventScroll: true }); } });
  $("bPreset").addEventListener("change", function () { bSetPreset(+this.value); });
  $("bFx").addEventListener("input", function () { var last = B_PRESETS.length - 1; $("bPreset").value = String(last); Bs.preset = last; bReset(); });
  $("bX1").addEventListener("input", function () {
    var v = parseFloat(this.value);
    if (!isFinite(v)) return;
    var s = $("bX1s");
    if (v < +s.min) s.min = v;
    if (v > +s.max) s.max = v;
    s.value = v;
    bReset();
  });
  $("bX1s").addEventListener("input", function () { $("bX1").value = niceIn(parseFloat(this.value)); bReset(); });
  $("bDp").addEventListener("change", function () { Bs.k = +this.value; bRefresh(); });
  $("bStep").addEventListener("click", function () { bStop(); bStep(); });
  $("bRun").addEventListener("click", bRun);
  $("bReset").addEventListener("click", bReset);
  $("bFull").addEventListener("change", bRefresh);
  $("bTeacher").addEventListener("change", function () { $("bTeacherNote").style.display = this.checked ? "" : "none"; });
  $("bSpeed").addEventListener("input", function () {
    $("bSpeedL").textContent = this.value >= 10 ? "instant" : "level " + this.value;
    if (Bs.running) { bStop(); bRun(); }
  });
  zoomX.addEventListener("click", function () {
    var n = Bs.xs.length, v = Bs.xs[n - 1];
    if (!isFinite(v)) return;
    var w = Math.max(Math.abs(Bs.xs[n - 1] - (Bs.xs[n - 2] !== undefined ? Bs.xs[n - 2] : v)) * 6, 1e-4);
    plot.animateTo(plot.viewFor(v - w, v + w, v - w * plot.h / plot.w, v + w * plot.h / plot.w), 700);
  });
  bindKeys(host, { space: function () { bStop(); bStep(); }, zoom: function (f) { plot.zoomCentre(f); }, reset: function () { plot.resetView(); }, again: bReset });
  bFill();
  bSetPreset(0);
  watchShow(host, plot);
  host.setAttribute("data-ready", "1");
}
function mountC(host) {
  var C = Core;
  var C_PRESETS = [
  { label: 'Worked Example 6.4:  x\u00b2 + x \u2212 3 = 0,  x = 3/x \u2212 1,  x\u2081 = \u22122.5', f: 'x\u00b2 + x \u2212 3', F: '3/x \u2212 1', x1: -2.5, letter: '\u03b1', k: 2, note: 'Book form: f(x) = x\u00b2 + x \u2212 3.' },
  { label: 'Worked Example 6.5:  e\u02e3 \u2212 1 = 2x,  x = ln(2x + 1),  x\u2081 = 1', f: 'e^x \u2212 1 \u2212 2x', F: 'ln(2x + 1)', x1: 1, letter: '\u03b2', k: 2, note: 'Book form: f(x) = e\u02e3 \u2212 1 \u2212 2x. Bounds 1.255 and 1.265 for \u03b2 = 1.26.' },
  { label: 'Exercise 6B Q1:  x\u00b3 + 5x \u2212 7 = 0,  x = (7 \u2212 x\u00b3)/5,  x\u2081 = 1.1', f: 'x\u00b3 + 5x \u2212 7', F: '(7 \u2212 x\u00b3)/5', x1: 1.1, letter: '\u03b1', k: 2, note: 'f(x) = x\u00b3 + 5x \u2212 7.' },
  { label: 'Worked Example 6.2 equation:  x\u2075 + x \u2212 1 = 0,  x = \u2075\u221a(1 \u2212 x)', f: 'x\u2075 + x \u2212 1', F: '(1 \u2212 x)^(1/5)', x1: 0.5, letter: '\u03b1', k: 2, note: 'f(x) = x\u2075 + x \u2212 1; root \u2248 0.7549, so 0.75 to 2 d.p.' },
  { label: 'From tab B: use the F(x) there, f(x) = x \u2212 F(x)', f: null, F: null, x1: 0, letter: '\u03b1', k: 2, note: 'Here f(x) = x \u2212 F(x). The signs may be the other way round from the book\u2019s form, but there must still be a change of sign.' },
  { label: 'Custom f(x)\u2026', f: 'x\u00b2 \u2212 2', F: null, x1: 1, letter: '\u03b1', k: 2, manual: 1.4142, note: 'Type f(x) and the root value yourself.' }
];
  var nodes = {};
  function $(id) { return nodes[id]; }
  host.classList.add("ms-ch6");
  var plot;
  var card = el("div", "ms-ch6-plotcard");
  var tools = el("div", "ms-ch6-tools");
  var canvas = document.createElement("canvas");
  canvas.setAttribute("aria-label", "Graph of f with the two bounds");
  var cv = el("div", "ms-ch6-cv");
  cv.appendChild(canvas);
  var zoomB = btn("primary", "Zoom to bounds");
  tools.appendChild(btn("ms-ch6-sq", "+", function () { plot.zoomCentre(1.5); }));
  tools.appendChild(btn("ms-ch6-sq", "\u2212", function () { plot.zoomCentre(1 / 1.5); }));
  tools.appendChild(btn("", "Reset view", function () { plot.resetView(); }));
  tools.appendChild(zoomB);
  tools.appendChild(el("span", "ms-ch6-hint", "drag to pan \u00b7 scroll / pinch to zoom"));
  card.appendChild(tools);
  card.appendChild(cv);
  var stack = el("div", "ms-ch6-stack");
  var c1 = el("div", "ms-ch6-card");
  var title = el("p", "ms-ch6-h", "Prove the answer is correct to \\(k\\) d.p.");
  nodes.cPreset = document.createElement("select");
  nodes.cPreset.setAttribute("aria-label", "Choose an example");
  nodes.cForm = el("div", "ms-ch6-formula");
  nodes.cFx = textIn("f of x");
  nodes.cErr = el("div", "ms-ch6-err", "");
  nodes.cFnote = el("div", "ms-ch6-small", "");
  nodes.cVal = document.createElement("input");
  nodes.cVal.type = "number";
  nodes.cVal.step = "any";
  nodes.cVal.setAttribute("aria-label", "Root from the iteration");
  nodes.cK = dpSelect();
  nodes.cK.setAttribute("aria-label", "rounded to");
  var vrow = el("div", "ms-ch6-row");
  vrow.appendChild(el("label", "", "Root from the iteration"));
  vrow.appendChild(nodes.cVal);
  vrow.appendChild(el("label", "", "rounded to"));
  vrow.appendChild(nodes.cK);
  c1.appendChild(title);
  c1.appendChild(el("label", "ms-ch6-small", "Choose an example"));
  c1.appendChild(nodes.cPreset);
  c1.appendChild(nodes.cForm);
  c1.appendChild(el("label", "", "f(x) ="));
  c1.appendChild(nodes.cFx);
  c1.appendChild(nodes.cErr);
  c1.appendChild(nodes.cFnote);
  c1.appendChild(vrow);
  c1.appendChild(el("div", "ms-ch6-small", "Try a wrong value (for example \u22122.31): the proof then fails."));
  var c2 = el("div", "ms-ch6-card");
  c2.appendChild(el("p", "ms-ch6-h", "Change of sign test"));
  nodes.cVals = el("div", "ms-ch6-vals");
  nodes.cVerdict = el("div", "");
  nodes.cVerdict.setAttribute("aria-live", "polite");
  nodes.cSentence = el("div", "ms-ch6-sentence", "");
  var copy = btn("", "Copy sentence");
  nodes.cCopied = el("span", "ms-ch6-small", "");
  var crow = el("div", "ms-ch6-row");
  crow.appendChild(copy);
  crow.appendChild(nodes.cCopied);
  c2.appendChild(nodes.cVals);
  c2.appendChild(nodes.cVerdict);
  c2.appendChild(el("p", "ms-ch6-h", "Model exam sentence"));
  c2.appendChild(nodes.cSentence);
  c2.appendChild(crow);
  c2.appendChild(el("div", "ms-ch6-small", "In the exam also write: f is continuous (or sketch the graph)."));
  stack.appendChild(c1);
  stack.appendChild(c2);
  stack.appendChild(el("div", "ms-ch6-small", "The sign change on the bounds is the proof."));
  host.appendChild(card);
  host.appendChild(stack);
  typeset(title);
  var Cs = { f: null, preset: 0, letter: "\u03b1", r: null, needView: false };
  function cFill() { fillSelect($("cPreset"), C_PRESETS); }
  function cFromB() { return "x \u2212 (" + (bridge.fx || "3/x \u2212 1") + ")"; }
  function cCompile() {
    try { Cs.f = C.compile($("cFx").value); $("cErr").textContent = ""; return true; }
    catch (e) { $("cErr").textContent = e.message; Cs.f = null; return false; }
  }
  function cCompute() {
    if (!Cs.f) return null;
    var val = parseFloat($("cVal").value), k = +$("cK").value;
    if (!isFinite(val)) return null;
    var r = C.proof(Cs.f, val, k, Cs.letter);
    r.k = k;
    r.val = val;
    return r;
  }
  function cViewFor(r, wide) {
    var w = r.b.upper - r.b.lower, pad = wide ? 1.2 : 0.4;
    var ym = Math.max(Math.abs(r.fl), Math.abs(r.fu)) * 1.7;
    if (!isFinite(ym) || ym === 0) ym = w;
    return [r.b.lower - w * pad, r.b.upper + w * pad, -ym, ym];
  }
  function cUpdate(resetView) {
    showEq($("cForm"), [["f(x)=", $("cFx").value]]);
    if (!cCompile()) {
      $("cVals").innerHTML = "";
      $("cVerdict").innerHTML = '<div class="ms-ch6-box warn">Fix f(x) above to continue.</div>';
      $("cSentence").textContent = "";
      Cs.r = null;
      host.setAttribute("data-ok", "0");
      if (plot) plot.requestRender();
      return;
    }
    var r = cCompute();
    Cs.r = r;
    if (!r) {
      $("cVals").innerHTML = "";
      $("cVerdict").innerHTML = '<div class="ms-ch6-box info">Enter the root value from your iteration.</div>';
      $("cSentence").textContent = "";
      host.setAttribute("data-ok", "0");
      if (plot) plot.requestRender();
      return;
    }
    var k = r.k, L = C.fmt(r.b.lower, k + 1), U = C.fmt(r.b.upper, k + 1), ltr = Cs.letter;
    $("cVals").innerHTML =
      '<div class="k">Value rounded to ' + k + ' d.p.</div><div class="m"><b>' + ltr + " = " + C.fmt(r.b.rounded, k) + "</b></div>" +
      '<div class="k">Bounds</div><div class="m">' + L + " &lt; " + ltr + " &lt; " + U + "</div>" +
      '<div class="k m">f(' + L + ')</div><div><b class="m">' + C.fmtSig(r.fl, 4) + "</b> " + signBadge(r.fl) + "</div>" +
      '<div class="k m">f(' + U + ')</div><div><b class="m">' + C.fmtSig(r.fu, 4) + "</b> " + signBadge(r.fu) + "</div>";
    if (r.ok) {
      $("cVerdict").innerHTML = '<div class="ms-ch6-box ok"><div class="ms-ch6-big">Change of sign \u21d2 root between ' + L + " and " + U + "</div><div>So " + ltr + " = " + C.fmt(r.b.rounded, k) + " to " + k + " d.p. \u2014 <b>the sign change on the bounds is the proof.</b></div></div>";
      $("cSentence").textContent = r.sentence;
    } else {
      $("cVerdict").innerHTML = '<div class="ms-ch6-box bad"><div class="ms-ch6-big">No change of sign: the proof fails</div><div>' + (isFinite(r.fl) && isFinite(r.fu) ? "f has the same sign at both bounds, so this value is not shown to be correct to " + k + " d.p. Check the iteration, the rounding, or the function f." : "f is undefined at a bound.") + "</div></div>";
      $("cSentence").textContent = "\u2014";
    }
    host.setAttribute("data-ok", r.ok ? "1" : "0");
    host.setAttribute("data-lower", String(r.b.lower));
    host.setAttribute("data-upper", String(r.b.upper));
    if ((resetView === true || Cs.needView) && plot) {
      var vr = cViewFor(r, true);
      plot.setRange(vr[0], vr[1], vr[2], vr[3]);
      Cs.needView = false;
      plot.range = cViewFor(r, true);
    } else if (plot) plot.requestRender();
  }
  function cSetPresetByIndex(i, keepB) {
    var p = C_PRESETS[i];
    Cs.preset = i;
    $("cPreset").value = String(i);
    Cs.letter = p.letter;
    var fx = p.f;
    if (p.f === null) fx = cFromB();
    $("cFx").value = fx;
    $("cK").value = String(p.k);
    var val;
    if (p.F) {
      var rr = C.runUntil(C.compile(p.F), p.x1, 8, 500);
      val = rr.xs[rr.xs.length - 1];
    } else if (p.f === null) val = bridge.x;
    else val = p.manual;
    if (!keepB) $("cVal").value = niceIn(val);
    $("cFnote").textContent = p.note;
    cUpdate(true);
  }
  function cDraw(c, p) {
    if (!Cs.f) return;
    p.legend([{ color: COL.navy, label: "y = f(x) = " + pretty($("cFx").value) }]);
    var r = Cs.r;
    if (r) {
      var X0 = p.X(r.b.lower), X1 = p.X(r.b.upper);
      c.fillStyle = "rgba(37,99,235,.12)";
      c.fillRect(X0, 0, X1 - X0, p.h);
      c.strokeStyle = COL.navy;
      c.lineWidth = 5;
      c.lineCap = "round";
      c.beginPath();
      c.moveTo(X0, p.Y(0));
      c.lineTo(X1, p.Y(0));
      c.stroke();
      c.lineCap = "butt";
    }
    p.curve(Cs.f, COL.navy, 2.6);
    if (!r) return;
    [[r.b.lower, r.fl], [r.b.upper, r.fu]].forEach(function (q) {
      var col = q[1] > 0 ? COL.teal : COL.amber;
      if (isFinite(q[1])) { p.vline(q[0], 0, q[1], col, [5, 4], 1.6); p.dot(q[0], q[1], 6.5, col); }
      var Yd = clamp(p.Y(isFinite(q[1]) ? q[1] : 0), 24, p.h - 14);
      p.vline(q[0], -1e12, 1e12, "rgba(37,99,235,.45)", [2, 4], 1.2);
      p.text(C.fmt(q[0], r.k + 1), p.X(q[0]), p.h - 12, COL.navy, "center", 14, false);
      if (isFinite(q[1])) p.text("f = " + C.fmtSig(q[1], 3), p.X(q[0]) + 10, Yd + (q[1] > 0 ? -10 : 18), col, "left", 13);
    });
    if (isFinite(r.val)) p.dot(r.val, 0, 4.2, COL.red);
  }
  plot = new Plot(canvas, cDraw, { focus: function () { host.focus({ preventScroll: true }); } });
  $("cPreset").addEventListener("change", function () { Cs.needView = false; cSetPresetByIndex(+this.value); });
  $("cFx").addEventListener("input", function () {
    var last = C_PRESETS.length - 1;
    $("cPreset").value = String(last);
    Cs.preset = last;
    Cs.letter = C_PRESETS[last].letter;
    $("cFnote").textContent = C_PRESETS[last].note;
    cUpdate(true);
  });
  $("cVal").addEventListener("input", function () { cUpdate(true); });
  $("cK").addEventListener("change", function () { cUpdate(true); });
  zoomB.addEventListener("click", function () {
    var r = Cs.r;
    if (!r) return;
    var v = cViewFor(r, false);
    plot.animateTo(plot.viewFor(v[0], v[1], v[2], v[3]), reduced() ? 0 : 900);
  });
  copy.addEventListener("click", function () {
    var t = $("cSentence").textContent;
    function done(ok) {
      $("cCopied").textContent = ok ? "Copied." : "Select the text and copy it.";
      setTimeout(function () { $("cCopied").textContent = ""; }, 2500);
    }
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(t).then(function () { done(true); }, function () { done(false); });
    else done(false);
  });
  bindKeys(host, { zoom: function (f) { plot.zoomCentre(f); }, reset: function () { plot.resetView(); } });
  bridge.apply = function () {
    var i = C_PRESETS.length - 2;
    cSetPresetByIndex(i, true);
    $("cVal").value = niceIn(bridge.x);
    $("cK").value = String(bridge.k || 2);
    cUpdate(true);
    host.setAttribute("data-from", "iteration");
  };
  cFill();
  cSetPresetByIndex(0);
  watchShow(host, plot);
  host.setAttribute("data-ready", "1");
}
function register() {
  if (!root.msGraph) { setTimeout(register, 30); return; }
  useCore();
  var W = root.msWidget;
  if (!W || !W.kinds) { setTimeout(register, 30); return; }
  if (W.kinds.__ch6) { if (W.scan) W.scan(root.document); return; }
  W.kinds.__ch6 = true;
  function kind(name, mount) {
    W.kinds[name] = function (host) {
      if (!host || host.getAttribute("data-mounted") === "1") return null;
      host.setAttribute("data-mounted", "1");
      host.querySelectorAll(".ms-widget-fallback").forEach(function (f) { f.hidden = true; });
      mount(host);
      return null;
    };
  }
  kind("ch6-change-of-sign", mountA);
  kind("ch6-iteration", mountB);
  kind("ch6-accuracy", mountC);
  if (W.scan) W.scan(root.document);
}
if (root.document.readyState === "loading") root.document.addEventListener("DOMContentLoaded", register);
else register();

})(typeof window !== "undefined" ? window : global);
