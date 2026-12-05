(function (root) {
"use strict";
var TAU = Math.PI * 2;
function wrap(a) {
  var t = a % TAU;
  return t < 0 ? t + TAU : t;
}
function ccw(a, b) { return wrap(b - a); }
function pt(a) { return { x: Math.cos(a), y: Math.sin(a) }; }
function angleAt(v, a, c) {
  var ux = a.x - v.x, uy = a.y - v.y, vx = c.x - v.x, vy = c.y - v.y;
  var m = Math.hypot(ux, uy) * Math.hypot(vx, vy);
  if (!(m > 1e-12)) return NaN;
  var k = (ux * vx + uy * vy) / m;
  if (k > 1) k = 1;
  if (k < -1) k = -1;
  return Math.acos(k);
}
function centralArc(a, b, p) {
  var short = ccw(a, b);
  var on = ccw(a, p) > 1e-8 && ccw(a, p) < short - 1e-8;
  return { rad: on ? TAU - short : short, sweep: on ? short - TAU : short, start: a };
}
function chordFacts(a, b) {
  var A = pt(a), B = pt(b);
  var M = { x: (A.x + B.x) / 2, y: (A.y + B.y) / 2 };
  var am = Math.hypot(A.x - M.x, A.y - M.y);
  var bm = Math.hypot(B.x - M.x, B.y - M.y);
  var dist = Math.hypot(M.x, M.y);
  return { A: A, B: B, M: M, am: am, bm: bm, len: am + bm, dot: M.x * (B.x - A.x) + M.y * (B.y - A.y), dist: dist, pyth: Math.abs(1 - (dist * dist + am * am)) };
}
function minorSigned(a, b) {
  var d = ccw(a, b);
  return d > Math.PI ? d - TAU : d;
}
function equalChords(a, b, c) {
  var phi = minorSigned(a, b);
  var d = wrap(c + phi);
  var f1 = chordFacts(a, b), f2 = chordFacts(c, d);
  return { d: d, len1: f1.len, len2: f2.len, dist1: f1.dist, dist2: f2.dist, M: f1.M, N: f2.M, A: f1.A, B: f1.B, C: f2.A, D: f2.B };
}
function tangentRight(a) {
  var T = pt(a);
  var dir = { x: -T.y, y: T.x };
  var end = { x: T.x + dir.x, y: T.y + dir.y };
  return { T: T, dir: dir, right: angleAt(T, { x: 0, y: 0 }, end) };
}
function twoTangents(x, y) {
  var d = Math.hypot(x, y);
  if (!(d > 1.001)) return null;
  var phi = Math.atan2(y, x);
  var alpha = Math.acos(Math.max(-1, Math.min(1, 1 / d)));
  var A = pt(phi + alpha), B = pt(phi - alpha), P = { x: x, y: y }, O = { x: 0, y: 0 };
  return {
    A: A, B: B, P: P,
    len1: Math.hypot(P.x - A.x, P.y - A.y),
    len2: Math.hypot(P.x - B.x, P.y - B.y),
    right1: angleAt(A, O, P),
    right2: angleAt(B, O, P)
  };
}
function alternateMatch(a, b, c) {
  var A = pt(a), B = pt(b), C = pt(c);
  var d1 = { x: -A.y, y: A.x }, d2 = { x: A.y, y: -A.x };
  var inscribed = angleAt(C, A, B);
  var g1 = angleAt(A, { x: A.x + d1.x, y: A.y + d1.y }, B);
  var g2 = angleAt(A, { x: A.x + d2.x, y: A.y + d2.y }, B);
  var use1 = Math.abs(g1 - inscribed) <= Math.abs(g2 - inscribed);
  return { A: A, B: B, C: C, inscribed: inscribed, tangent: use1 ? g1 : g2, dir: use1 ? d1 : d2, diff: Math.abs((use1 ? g1 : g2) - inscribed) };
}
var FORMULA = "OA^2=OM^2+AM^2.";
var THEOREMS = [
  { id: "bisect", html: "The perpendicular from the centre of a circle to a chord bisects the chord.", active: "B", A: -0.95, B: 0.7 },
  { id: "midpoint", html: "The line from the centre to the midpoint of a chord is perpendicular to the chord.", active: "A", A: -1.15, B: 0.45 },
  { id: "perp-bisector", html: "The perpendicular bisector of a chord passes through the centre of the circle.", active: "B", A: -0.8, B: 1.05 },
  { id: "equal", html: "Equal chords of a circle are equidistant from the centre, and chords that are equidistant from the centre are equal.", active: "C", A: -0.55, B: 0.55, C: Math.PI - 0.15 },
  { id: "centre", html: "The angle at the centre is twice the angle at the circumference when both angles stand on the same arc.", active: "P", A: -1.05, B: 0.5, P: 2.55 },
  { id: "semicircle", html: "The angle in a semicircle is a right angle: an angle at the circumference standing on a diameter is \\(90^\\circ\\).", active: "P", A: -0.35, P: 1.65 },
  { id: "segment", html: "Angles in the same segment, standing on the same chord, are equal.", active: "Q", A: -0.45, B: 0.55, P: 2.15, Q: 3.45 },
  { id: "cyclic", html: "Opposite angles of a cyclic quadrilateral add to \\(180^\\circ\\).", active: "C", A: 0.35, B: 1.55, C: 3.15, D: 5.05 },
  { id: "tangent-radius", html: "The tangent at a point is perpendicular to the radius at that point.", active: "T", T: 0.85 },
  { id: "tangents", html: "Tangents from an external point to a circle are equal in length, and the two triangles formed with the centre are congruent.", active: "Pex", ex: { x: 1.55, y: 0.72 } },
  { id: "alternate", html: "The angle between a tangent and a chord is equal to the angle in the <strong>alternate segment</strong>.", active: "C", A: -0.35, B: 1.45, C: 3.55 }
];
var SHOW = {
  "IGCSE-19.3-QC1-gen": "bisect",
  "IGCSE-19.3-QC2-gen": "midpoint",
  "IGCSE-19.3-QC3-gen": "equal",
  "IGCSE-19.4-QC1-gen": "centre",
  "IGCSE-19.4-QC2-gen": "cyclic",
  "IGCSE-19.4-QC3-gen": "alternate"
};
var QS = {
  "IGCSE-19.3": ["IGCSE-19.3-QC1-gen", "IGCSE-19.3-QC2-gen", "IGCSE-19.3-QC3-gen"],
  "IGCSE-19.4": ["IGCSE-19.4-QC1-gen", "IGCSE-19.4-QC2-gen", "IGCSE-19.4-QC3-gen"]
};
if (!root || !root.document) {
  if (typeof module !== "undefined" && module.exports) {
    module.exports = {
      pt: pt, angleAt: angleAt, centralArc: centralArc, chordFacts: chordFacts, equalChords: equalChords,
      tangentRight: tangentRight, twoTangents: twoTangents, alternateMatch: alternateMatch,
      statements: THEOREMS, show: SHOW, questions: QS, formula: FORMULA
    };
  }
  return;
}
var COL, el, btn, typeset, watchShow, bindKeys, Plot;
function useCore() {
  var G = root.msGraph;
  COL = G.COL;
  el = G.el;
  btn = G.btn;
  typeset = G.typeset;
  watchShow = G.watchShow;
  bindKeys = G.bindKeys;
  Plot = G.Plot;
}
function toPlain(html) {
  return String(html).replace(/<[^>]+>/g, "").replace(/\\\(|\\\)/g, "").replace(/\^\\circ/g, "\u00b0");
}
function byId(id) {
  for (var i = 0; i < THEOREMS.length; i++) if (THEOREMS[i].id === id) return THEOREMS[i];
  return THEOREMS[0];
}
function nTex(v) {
  return (Math.round(v * 100) / 100).toFixed(2).replace(/\.?0+$/, "");
}
function dTex(rad) {
  return (Math.round(rad * 1800 / Math.PI) / 10).toFixed(1).replace(/\.0$/, "");
}
function degStr(rad) { return dTex(rad) + "\u00b0"; }
function major(a, b) { return ccw(a, b) >= Math.PI ? [a, b] : [b, a]; }
function pushAway(a, b, min) {
  var d = ccw(a, b);
  if (d < min) return wrap(a + min);
  if (d > TAU - min) return wrap(a - min);
  return b;
}
function clampArc(x, a, b) {
  var span = ccw(a, b);
  var t = ccw(a, x);
  var g = Math.min(0.22, span * 0.18);
  if (!(span > g * 2)) return wrap(a + span / 2);
  if (t < g || t > span) t = g;
  if (t > span - g) t = span - g;
  return wrap(a + t);
}
function clampEx(x, y) {
  var d = Math.hypot(x, y);
  if (!(d > 1e-6)) return { x: 1.5, y: 0.4 };
  var n = d < 1.28 ? 1.28 : d > 1.9 ? 1.9 : d;
  return { x: x / d * n, y: y / d * n };
}
function seedOf(th) {
  var s = { id: th.id, active: th.active };
  if (th.ex) s.ex = { x: th.ex.x, y: th.ex.y };
  ["A", "B", "C", "D", "P", "Q", "T"].forEach(function (k) { if (th[k] != null) s[k] = th[k]; });
  return s;
}
function mount(box) {
var state, nodes = {}, sh = {}, plot, host = box;
function separate(drag, keys, min) {
  var i, k;
  for (i = 0; i < 4; i++) {
    for (k = 0; k < keys.length; k++) {
      if (keys[k] === drag) continue;
      state[drag] = pushAway(state[keys[k]], state[drag], min);
    }
  }
}
function fix(drag) {
  var id = state.id;
  if (id === "tangents") { state.ex = clampEx(state.ex.x, state.ex.y); return; }
  if (id === "tangent-radius") return;
  if (id === "semicircle") {
    state.P = pushAway(state.A, state.P, 0.5);
    state.P = pushAway(wrap(state.A + Math.PI), state.P, 0.5);
    return;
  }
  if (id === "cyclic") {
    var names = ["A", "B", "C", "D"];
    var i = names.indexOf(drag);
    if (i >= 0) state[drag] = clampArc(state[drag], state[names[(i + 3) % 4]], state[names[(i + 1) % 4]]);
    return;
  }
  if (id === "segment") {
    if (drag === "A" || drag === "B") state.B = pushAway(state.A, state.B, 0.5);
    var arc = major(state.A, state.B);
    state.P = clampArc(state.P, arc[0], arc[1]);
    state.Q = clampArc(state.Q, arc[0], arc[1]);
    if (ccw(state.P, state.Q) < 0.35 || ccw(state.Q, state.P) < 0.35) state.Q = clampArc(wrap(state.P + 0.8), arc[0], arc[1]);
    return;
  }
  if (id === "equal") {
    state.B = pushAway(state.A, state.B, 0.45);
    if (drag === "C" || drag === "D") separate(drag === "D" ? "C" : drag, ["A", "B", "C"], 0.35);
    return;
  }
  if (id === "centre") { separate(drag && state[drag] != null ? drag : "P", ["A", "B", "P"], 0.42); return; }
  if (id === "alternate") { separate(drag && state[drag] != null ? drag : "C", ["A", "B", "C"], 0.42); return; }
  state.B = pushAway(state.A, state.B, 0.45);
}
function handles() {
  var out = [];
  function add(key, x, y) { out.push({ key: key, x: x, y: y }); }
  var id = state.id;
  if (id === "tangents") { add("Pex", state.ex.x, state.ex.y); return out; }
  if (state.A != null) add("A", pt(state.A).x, pt(state.A).y);
  if (id === "semicircle") { var b = pt(state.A + Math.PI); add("B", b.x, b.y); }
  else if (state.B != null) add("B", pt(state.B).x, pt(state.B).y);
  if (state.C != null) add("C", pt(state.C).x, pt(state.C).y);
  if (id === "equal") { var d = pt(equalChords(state.A, state.B, state.C).d); add("D", d.x, d.y); }
  else if (state.D != null) add("D", pt(state.D).x, pt(state.D).y);
  if (state.P != null) add("P", pt(state.P).x, pt(state.P).y);
  if (state.Q != null) add("Q", pt(state.Q).x, pt(state.Q).y);
  if (state.T != null) add("T", pt(state.T).x, pt(state.T).y);
  return out;
}
function moveKey(key, x, y) {
  state.active = key;
  if (key === "Pex") state.ex = { x: x, y: y };
  else if (key === "B" && state.id === "semicircle") state.A = wrap(Math.atan2(y, x) + Math.PI);
  else if (key === "D" && state.id === "equal") state.C = wrap(Math.atan2(y, x) - minorSigned(state.A, state.B));
  else state[key] = Math.atan2(y, x);
  fix(key === "Pex" ? "P" : key === "D" && state.id === "equal" ? "C" : key);
  paintRead();
  plot.requestRender();
}
function factsTex() {
  var id = state.id;
  if (id === "bisect" || id === "midpoint" || id === "perp-bisector") {
    var f = chordFacts(state.A, state.B);
    var parts = ["\\(|AM|=" + nTex(f.am) + "\\)", "\\(|BM|=" + nTex(f.bm) + "\\)", "\\(\\angle OMA=90^\\circ\\)", "\\(" + FORMULA + "\\)", "\\(1=" + nTex(f.dist * f.dist) + "+" + nTex(f.am * f.am) + "\\)"];
    return parts;
  }
  if (id === "equal") {
    var e = equalChords(state.A, state.B, state.C);
    return ["\\(|AB|=" + nTex(e.len1) + "\\)", "\\(|CD|=" + nTex(e.len2) + "\\)", "\\(|OM|=" + nTex(e.dist1) + "\\)", "\\(|ON|=" + nTex(e.dist2) + "\\)"];
  }
  if (id === "centre") {
    var arc = centralArc(state.A, state.B, state.P);
    var ins = angleAt(pt(state.P), pt(state.A), pt(state.B));
    return ["\\(\\angle AOB=" + dTex(arc.rad) + "^\\circ\\)", "\\(\\angle APB=" + dTex(ins) + "^\\circ\\)"];
  }
  if (id === "semicircle") {
    return ["\\(\\angle APB=" + dTex(angleAt(pt(state.P), pt(state.A), pt(state.A + Math.PI))) + "^\\circ\\)"];
  }
  if (id === "segment") {
    return ["\\(\\angle APB=" + dTex(angleAt(pt(state.P), pt(state.A), pt(state.B))) + "^\\circ\\)", "\\(\\angle AQB=" + dTex(angleAt(pt(state.Q), pt(state.A), pt(state.B))) + "^\\circ\\)"];
  }
  if (id === "cyclic") {
    var A = pt(state.A), B = pt(state.B), C = pt(state.C), D = pt(state.D);
    return [
      "\\(\\angle ABC+\\angle ADC=" + dTex(angleAt(B, A, C) + angleAt(D, A, C)) + "^\\circ\\)",
      "\\(\\angle BAD+\\angle BCD=" + dTex(angleAt(A, B, D) + angleAt(C, B, D)) + "^\\circ\\)"
    ];
  }
  if (id === "tangent-radius") return ["\\(\\angle OTA=" + dTex(tangentRight(state.T).right) + "^\\circ\\)"];
  if (id === "tangents") {
    var t = twoTangents(state.ex.x, state.ex.y);
    if (!t) return [];
    return ["\\(|PA|=" + nTex(t.len1) + "\\)", "\\(|PB|=" + nTex(t.len2) + "\\)", "\\(\\angle OAP=" + dTex(t.right1) + "^\\circ\\)", "\\(\\angle OBP=" + dTex(t.right2) + "^\\circ\\)"];
  }
  var m = alternateMatch(state.A, state.B, state.C);
  return ["\\(\\angle TAB=" + dTex(m.tangent) + "^\\circ\\)", "\\(\\angle ACB=" + dTex(m.inscribed) + "^\\circ\\)"];
}
function paintRead() {
  var parts = factsTex();
  var key = parts.join("|");
  if (nodes.read._key === key) return;
  nodes.read._key = key;
  clearTimeout(nodes.read._timer);
  nodes.read._timer = setTimeout(function () {
    if (nodes.read._key !== key) return;
    nodes.read.textContent = "";
    parts.forEach(function (tex) {
      var s = document.createElement("span");
      s.textContent = tex;
      nodes.read.appendChild(s);
    });
    typeset(nodes.read);
  }, 40);
}
function seg(c, p, a, b, color, w, dash) {
  c.save();
  c.strokeStyle = color;
  c.lineWidth = w || 1.7;
  c.lineCap = "round";
  c.setLineDash(dash || []);
  c.beginPath();
  c.moveTo(p.X(a.x), p.Y(a.y));
  c.lineTo(p.X(b.x), p.Y(b.y));
  c.stroke();
  c.restore();
}
function ring(c, p) {
  c.save();
  c.strokeStyle = COL.ink;
  c.lineWidth = 1.6;
  c.beginPath();
  var i, a, x, y;
  for (i = 0; i <= 96; i++) {
    a = i / 96 * TAU;
    x = p.X(Math.cos(a));
    y = p.Y(Math.sin(a));
    if (i) c.lineTo(x, y); else c.moveTo(x, y);
  }
  c.stroke();
  c.restore();
}
function ringArc(c, p, start, sweep, color) {
  c.save();
  c.strokeStyle = color;
  c.lineWidth = 4;
  c.lineCap = "round";
  c.beginPath();
  var n = Math.max(6, Math.ceil(Math.abs(sweep) * 18)), i, a;
  for (i = 0; i <= n; i++) {
    a = start + sweep * i / n;
    var x = p.X(Math.cos(a)), y = p.Y(Math.sin(a));
    if (i) c.lineTo(x, y); else c.moveTo(x, y);
  }
  c.stroke();
  c.restore();
}
function strokeSweep(c, p, v, start, sweep, rPx, color) {
  c.save();
  c.strokeStyle = color;
  c.lineWidth = 1.8;
  c.beginPath();
  c.arc(p.X(v.x), p.Y(v.y), rPx, -start, -(start + sweep), sweep > 0);
  c.stroke();
  c.restore();
}
function shortSweep(a, b) {
  var d = b - a;
  while (d <= -Math.PI) d += TAU;
  while (d > Math.PI) d -= TAU;
  return d;
}
function armAng(v, q) { return Math.atan2(q.y - v.y, q.x - v.x); }
function mark(c, p, v, arm, other, color, label, sweep, outPx) {
  var a1 = armAng(v, arm);
  var sw = sweep == null ? shortSweep(a1, armAng(v, other)) : sweep;
  strokeSweep(c, p, v, a1, sw, 20, color);
  var mid = a1 + sw / 2;
  var sc = (outPx || 36) / Math.max((p.view.sx + p.view.sy) / 2, 1);
  p.text(label, p.X(v.x + Math.cos(mid) * sc), p.Y(v.y + Math.sin(mid) * sc) + 4, color, "center", 12, false);
}
function rightMark(c, p, v, a, b, color) {
  var ux = a.x - v.x, uy = a.y - v.y, vx = b.x - v.x, vy = b.y - v.y;
  var lu = Math.hypot(ux, uy) || 1, lv = Math.hypot(vx, vy) || 1;
  var s = 0.12;
  ux /= lu; uy /= lu; vx /= lv; vy /= lv;
  var p1 = { x: v.x + ux * s, y: v.y + uy * s };
  var p3 = { x: v.x + vx * s, y: v.y + vy * s };
  var p2 = { x: p1.x + vx * s, y: p1.y + vy * s };
  seg(c, p, p1, p2, color, 1.5);
  seg(c, p, p2, p3, color, 1.5);
}
function tick(c, p, a, b) {
  var mx = (a.x + b.x) / 2, my = (a.y + b.y) / 2;
  var dx = b.x - a.x, dy = b.y - a.y, L = Math.hypot(dx, dy) || 1;
  var nx = -dy / L * 0.08, ny = dx / L * 0.08;
  seg(c, p, { x: mx - nx, y: my - ny }, { x: mx + nx, y: my + ny }, COL.ink, 1.6);
}
function poly(c, p, pts, fill) {
  c.save();
  c.fillStyle = fill;
  c.beginPath();
  pts.forEach(function (q, i) {
    var x = p.X(q.x), y = p.Y(q.y);
    if (i) c.lineTo(x, y); else c.moveTo(x, y);
  });
  c.closePath();
  c.fill();
  c.restore();
}
function tag(p, x, y, text) {
  var L = Math.hypot(x, y) || 1;
  p.text(text, p.X(x / L * (L + 0.18)), p.Y(y / L * (L + 0.18)) + 4, COL.ink, "center", 14, true);
}
function knob(p, x, y, on) { p.dot(x, y, on ? 8 : 5.5, on ? COL.navy : COL.ink); }
function on(key) { return state.active === key; }
function draw(c, p) {
  var id = state.id, O = { x: 0, y: 0 };
  ring(c, p);
  if (id === "bisect" || id === "midpoint" || id === "perp-bisector") {
    var f = chordFacts(state.A, state.B);
    var dx = f.B.x - f.A.x, dy = f.B.y - f.A.y, L = Math.hypot(dx, dy) || 1;
    var nx = -dy / L, ny = dx / L;
    if (id === "perp-bisector") seg(c, p, { x: f.M.x - nx * 1.25, y: f.M.y - ny * 1.25 }, { x: f.M.x + nx * 1.25, y: f.M.y + ny * 1.25 }, COL.red, 1.6, [5, 4]);
    seg(c, p, f.A, f.B, COL.navy, 2);
    seg(c, p, O, f.M, COL.red, 1.7);
    rightMark(c, p, f.M, O, f.A, COL.red);
    if (id === "bisect") { tick(c, p, f.A, f.M); tick(c, p, f.M, f.B); }
    knob(p, f.A.x, f.A.y, on("A"));
    knob(p, f.B.x, f.B.y, on("B"));
    knob(p, 0, 0, false);
    p.dot(f.M.x, f.M.y, 4, COL.amber);
    tag(p, f.A.x, f.A.y, "A");
    tag(p, f.B.x, f.B.y, "B");
    p.text("O", p.X(0.12), p.Y(0.12), COL.ink, "left", 14, true);
    p.text("M", p.X(f.M.x) + 8, p.Y(f.M.y) - 8, COL.ink, "left", 14, true);
    return;
  }
  if (id === "equal") {
    var e = equalChords(state.A, state.B, state.C);
    seg(c, p, O, e.M, COL.amber, 1.4, [4, 3]);
    seg(c, p, O, e.N, COL.amber, 1.4, [4, 3]);
    seg(c, p, e.A, e.B, COL.navy, 2.2);
    seg(c, p, e.C, e.D, COL.teal, 2.2);
    tick(c, p, e.A, e.B);
    tick(c, p, e.C, e.D);
    knob(p, e.A.x, e.A.y, on("A"));
    knob(p, e.B.x, e.B.y, on("B"));
    knob(p, e.C.x, e.C.y, on("C"));
    knob(p, e.D.x, e.D.y, on("D"));
    knob(p, 0, 0, false);
    tag(p, e.A.x, e.A.y, "A");
    tag(p, e.B.x, e.B.y, "B");
    tag(p, e.C.x, e.C.y, "C");
    tag(p, e.D.x, e.D.y, "D");
    p.text("O", p.X(0.12), p.Y(-0.08), COL.ink, "left", 14, true);
    p.text("M", p.X(e.M.x) + 8, p.Y(e.M.y) - 6, COL.ink, "left", 13, true);
    p.text("N", p.X(e.N.x) + 8, p.Y(e.N.y) - 6, COL.ink, "left", 13, true);
    return;
  }
  if (id === "centre") {
    var A = pt(state.A), B = pt(state.B), P = pt(state.P);
    var arc = centralArc(state.A, state.B, state.P);
    ringArc(c, p, arc.start, arc.sweep, COL.amber);
    seg(c, p, O, A, COL.red, 1.8);
    seg(c, p, O, B, COL.red, 1.8);
    seg(c, p, A, P, COL.navy, 1.8);
    seg(c, p, B, P, COL.navy, 1.8);
    mark(c, p, O, A, B, COL.red, degStr(arc.rad), arc.sweep, p.view.sx * 0.62);
    mark(c, p, P, A, B, COL.navy, degStr(angleAt(P, A, B)));
    knob(p, A.x, A.y, on("A"));
    knob(p, B.x, B.y, on("B"));
    knob(p, P.x, P.y, on("P"));
    knob(p, 0, 0, false);
    tag(p, A.x, A.y, "A");
    tag(p, B.x, B.y, "B");
    tag(p, P.x, P.y, "P");
    p.text("O", p.X(0.14), p.Y(-0.08), COL.ink, "left", 14, true);
    return;
  }
  if (id === "semicircle") {
    var As = pt(state.A), Bs = pt(state.A + Math.PI), Ps = pt(state.P);
    seg(c, p, As, Bs, COL.red, 2);
    seg(c, p, As, Ps, COL.navy, 1.8);
    seg(c, p, Bs, Ps, COL.navy, 1.8);
    rightMark(c, p, Ps, As, Bs, COL.red);
    p.text("90\u00b0", p.X(Ps.x * 0.72), p.Y(Ps.y * 0.72), COL.red, "center", 12, false);
    knob(p, As.x, As.y, on("A"));
    knob(p, Bs.x, Bs.y, on("B"));
    knob(p, Ps.x, Ps.y, on("P"));
    knob(p, 0, 0, false);
    tag(p, As.x, As.y, "A");
    tag(p, Bs.x, Bs.y, "B");
    tag(p, Ps.x, Ps.y, "P");
    p.text("O", p.X(0.12), p.Y(0.16), COL.ink, "left", 14, true);
    return;
  }
  if (id === "segment") {
    var SA = pt(state.A), SB = pt(state.B), SP = pt(state.P), SQ = pt(state.Q);
    var sarc = major(state.A, state.B);
    ringArc(c, p, sarc[0], ccw(sarc[0], sarc[1]), COL.teal);
    poly(c, p, [SA, SP, SB], "rgba(37,99,235,0.08)");
    poly(c, p, [SA, SQ, SB], "rgba(4,120,87,0.1)");
    seg(c, p, SA, SB, COL.ink, 2);
    seg(c, p, SA, SP, COL.navy, 1.6);
    seg(c, p, SB, SP, COL.navy, 1.6);
    seg(c, p, SA, SQ, COL.teal, 1.6);
    seg(c, p, SB, SQ, COL.teal, 1.6);
    mark(c, p, SP, SA, SB, COL.navy, degStr(angleAt(SP, SA, SB)));
    mark(c, p, SQ, SA, SB, COL.teal, degStr(angleAt(SQ, SA, SB)));
    knob(p, SA.x, SA.y, on("A"));
    knob(p, SB.x, SB.y, on("B"));
    knob(p, SP.x, SP.y, on("P"));
    knob(p, SQ.x, SQ.y, on("Q"));
    tag(p, SA.x, SA.y, "A");
    tag(p, SB.x, SB.y, "B");
    tag(p, SP.x, SP.y, "P");
    tag(p, SQ.x, SQ.y, "Q");
    return;
  }
  if (id === "cyclic") {
    var CA = pt(state.A), CB = pt(state.B), CC = pt(state.C), CD = pt(state.D);
    poly(c, p, [CA, CB, CC, CD], "rgba(37,99,235,0.08)");
    seg(c, p, CA, CB, COL.navy, 1.8);
    seg(c, p, CB, CC, COL.navy, 1.8);
    seg(c, p, CC, CD, COL.navy, 1.8);
    seg(c, p, CD, CA, COL.navy, 1.8);
    mark(c, p, CB, CA, CC, COL.red, degStr(angleAt(CB, CA, CC)));
    mark(c, p, CD, CA, CC, COL.red, degStr(angleAt(CD, CA, CC)));
    mark(c, p, CA, CB, CD, COL.teal, degStr(angleAt(CA, CB, CD)));
    mark(c, p, CC, CB, CD, COL.teal, degStr(angleAt(CC, CB, CD)));
    knob(p, CA.x, CA.y, on("A"));
    knob(p, CB.x, CB.y, on("B"));
    knob(p, CC.x, CC.y, on("C"));
    knob(p, CD.x, CD.y, on("D"));
    tag(p, CA.x, CA.y, "A");
    tag(p, CB.x, CB.y, "B");
    tag(p, CC.x, CC.y, "C");
    tag(p, CD.x, CD.y, "D");
    return;
  }
  if (id === "tangent-radius") {
    var tr = tangentRight(state.T);
    var tip = { x: tr.T.x + tr.dir.x * 0.85, y: tr.T.y + tr.dir.y * 0.85 };
    var tail = { x: tr.T.x - tr.dir.x * 0.85, y: tr.T.y - tr.dir.y * 0.85 };
    seg(c, p, tail, tip, COL.teal, 1.8);
    seg(c, p, O, tr.T, COL.red, 1.8);
    rightMark(c, p, tr.T, O, tip, COL.red);
    knob(p, tr.T.x, tr.T.y, on("T"));
    knob(p, 0, 0, false);
    tag(p, tr.T.x, tr.T.y, "T");
    p.text("A", p.X(tip.x), p.Y(tip.y), COL.ink, "center", 14, true);
    p.text("O", p.X(0.12), p.Y(-0.1), COL.ink, "left", 14, true);
    return;
  }
  if (id === "tangents") {
    var tt = twoTangents(state.ex.x, state.ex.y);
    if (!tt) return;
    poly(c, p, [O, tt.A, tt.P], "rgba(37,99,235,0.1)");
    poly(c, p, [O, tt.B, tt.P], "rgba(4,120,87,0.1)");
    seg(c, p, tt.P, tt.A, COL.teal, 1.8);
    seg(c, p, tt.P, tt.B, COL.teal, 1.8);
    seg(c, p, O, tt.A, COL.red, 1.6);
    seg(c, p, O, tt.B, COL.red, 1.6);
    seg(c, p, O, tt.P, COL.amber, 1.3, [4, 3]);
    rightMark(c, p, tt.A, O, tt.P, COL.red);
    rightMark(c, p, tt.B, O, tt.P, COL.red);
    tick(c, p, tt.P, tt.A);
    tick(c, p, tt.P, tt.B);
    knob(p, tt.A.x, tt.A.y, false);
    knob(p, tt.B.x, tt.B.y, false);
    knob(p, tt.P.x, tt.P.y, on("Pex"));
    knob(p, 0, 0, false);
    tag(p, tt.A.x, tt.A.y, "A");
    tag(p, tt.B.x, tt.B.y, "B");
    tag(p, tt.P.x, tt.P.y, "P");
    p.text("O", p.X(0.12), p.Y(-0.08), COL.ink, "left", 14, true);
    return;
  }
  var alt = alternateMatch(state.A, state.B, state.C);
  var AT = { x: alt.A.x + alt.dir.x * 0.9, y: alt.A.y + alt.dir.y * 0.9 };
  var AB = { x: alt.A.x - alt.dir.x * 0.55, y: alt.A.y - alt.dir.y * 0.55 };
  ringArc(c, p, state.A, centralArc(state.A, state.B, state.C).sweep, COL.amber);
  seg(c, p, AB, AT, COL.teal, 1.8);
  seg(c, p, alt.A, alt.B, COL.navy, 2);
  seg(c, p, alt.A, alt.C, COL.amber, 1.6);
  seg(c, p, alt.B, alt.C, COL.amber, 1.6);
  mark(c, p, alt.A, AT, alt.B, COL.teal, degStr(alt.tangent));
  mark(c, p, alt.C, alt.A, alt.B, COL.amber, degStr(alt.inscribed));
  knob(p, alt.A.x, alt.A.y, on("A"));
  knob(p, alt.B.x, alt.B.y, on("B"));
  knob(p, alt.C.x, alt.C.y, on("C"));
  tag(p, alt.A.x, alt.A.y, "A");
  tag(p, alt.B.x, alt.B.y, "B");
  tag(p, alt.C.x, alt.C.y, "C");
  p.text("T", p.X(AT.x), p.Y(AT.y), COL.ink, "center", 14, true);
}
function loadTheorem(id) {
  var th = byId(id);
  state = seedOf(th);
  fix(state.active);
  if (nodes.sel.value !== th.id) nodes.sel.value = th.id;
  host.setAttribute("data-theorem", th.id);
  nodes.say.innerHTML = th.html;
  typeset(nodes.say);
  sh.canvas.setAttribute("aria-label", toPlain(th.html));
  nodes.read._key = "";
  paintRead();
  if (plot && plot.range) plot.resetView();
  if (plot) plot.requestRender();
}
  useCore();
  host.classList.add("ms-ch6");
  host.setAttribute("aria-label", "Circle theorems");
  sh.card = el("div", "ms-ch6-plotcard");
  sh.tools = el("div", "ms-ch6-tools");
  sh.canvas = document.createElement("canvas");
  var cv = el("div", "ms-ch6-cv");
  cv.appendChild(sh.canvas);
  sh.tools.appendChild(btn("ms-ch6-sq", "+", function () { plot.zoomCentre(1.25); }));
  sh.tools.appendChild(btn("ms-ch6-sq", "\u2212", function () { plot.zoomCentre(1 / 1.25); }));
  sh.tools.appendChild(btn("", "Reset", resetAll));
  sh.tools.appendChild(el("span", "ms-ch6-hint", "drag a point \u00b7 space changes point \u00b7 arrows move it"));
  sh.card.appendChild(sh.tools);
  sh.card.appendChild(cv);
  var stack = el("div", "ms-ch6-stack");
  var card = el("div", "ms-ch6-card");
  card.appendChild(el("p", "ms-ch6-h", "Circle theorems"));
  nodes.sel = document.createElement("select");
  nodes.sel.setAttribute("aria-label", "Circle theorem");
  THEOREMS.forEach(function (th) {
    var o = document.createElement("option");
    o.value = th.id;
    o.textContent = toPlain(th.html);
    nodes.sel.appendChild(o);
  });
  nodes.say = el("div", "ms-ch6-sentence");
  nodes.read = el("div", "ms-ch6-formula");
  nodes.read.setAttribute("aria-live", "polite");
  card.appendChild(el("label", "ms-ch6-small", "Theorem"));
  card.appendChild(nodes.sel);
  card.appendChild(nodes.say);
  card.appendChild(nodes.read);
  stack.appendChild(card);
  host.appendChild(sh.card);
  host.appendChild(stack);
  var qs = el("details", "ms-circle-qs");
  host.appendChild(qs);
  plot = Plot(sh.canvas, draw, {
    bare: true,
    square: true,
    cursor: "grab",
    focus: function () { host.focus({ preventScroll: true }); },
    hit: function (px, py) {
      var best = null, bestD = 22, hs = handles(), i, d;
      for (i = 0; i < hs.length; i++) {
        d = Math.hypot(px - plot.X(hs[i].x), py - plot.Y(hs[i].y));
        if (d < bestD) { best = hs[i]; bestD = d; }
      }
      if (!best) return null;
      var key = best.key;
      return { move: function (x, y) { moveKey(key, x, y); } };
    }
  });
  plot.setRange(-2.05, 2.05, -1.95, 1.95);
  nodes.sel.addEventListener("change", function () { loadTheorem(nodes.sel.value); });
  bindKeys(host, {
    zoom: function (f) { plot.zoomCentre(f); },
    reset: resetAll,
    space: function () {
      var hs = handles(), i = 0;
      hs.forEach(function (h, k) { if (h.key === state.active) i = k; });
      state.active = hs[(i + 1) % hs.length].key;
      plot.requestRender();
    }
  });
  host.addEventListener("keydown", function (e) {
    if (e.target !== host) return;
    if (e.key !== "ArrowLeft" && e.key !== "ArrowRight" && e.key !== "ArrowUp" && e.key !== "ArrowDown") return;
    e.preventDefault();
    var dir = e.key === "ArrowLeft" || e.key === "ArrowDown" ? -1 : 1;
    var key = state.active;
    if (key === "Pex") {
      var a = Math.atan2(state.ex.y, state.ex.x);
      var dist = Math.hypot(state.ex.x, state.ex.y);
      if (e.key === "ArrowUp" || e.key === "ArrowDown") dist += (e.key === "ArrowUp" ? 0.06 : -0.06);
      else a += dir * 0.06;
      state.ex = clampEx(Math.cos(a) * dist, Math.sin(a) * dist);
      fix("P");
    } else moveKey(key, Math.cos(stepAngle(key, dir)), Math.sin(stepAngle(key, dir)));
    if (key === "Pex") { paintRead(); plot.requestRender(); }
  });
  function stepAngle(key, dir) {
    if (key === "B" && state.id === "semicircle") return state.A + Math.PI + dir * 0.05;
    if (key === "D" && state.id === "equal") return equalChords(state.A, state.B, state.C).d + dir * 0.05;
    return state[key] + dir * 0.05;
  }
  function resetAll() {
    loadTheorem(state.id);
    plot.setRange(-2.05, 2.05, -1.95, 1.95);
  }
  var sec = sectionId(host);
  loadTheorem(sec === "IGCSE-19.4" ? "centre" : "bisect");
  watchShow(host, plot);
  loadQuestions(qs, sec, QS[sec] || [], loadTheorem);
  host.setAttribute("data-ready", "1");
}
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
function paintQ(box, task, P, showTheorem) {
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
    card.appendChild(btn("pc-btn", "Show on the diagram", function () {
      showTheorem(SHOW[task.id]);
      var plotCard = box.parentNode && box.parentNode.querySelector(".ms-ch6-plotcard");
      if (plotCard && plotCard.scrollIntoView) plotCard.scrollIntoView({ block: "nearest" });
    }));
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
  if (auto) tools.appendChild(btn("pc-btn qc-check", "Check", grade));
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
function loadQuestions(box, id, ids, showTheorem) {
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
      paintQ(box, task, P, showTheorem);
      added++;
    });
    if (added) {
      box.insertBefore(el("summary", "ms-circle-sum", "Practice questions (" + added + ")"), box.firstChild);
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
  if (W.kinds.__circle) { if (W.scan) W.scan(root.document); return; }
  W.kinds.__circle = true;
  W.kinds["circle-theorems"] = function (node) {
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
