(function (root) {
"use strict";
function add(a, b) { return [a[0] + b[0], a[1] + b[1], a[2] + b[2]]; }
function sub(a, b) { return [a[0] - b[0], a[1] - b[1], a[2] - b[2]]; }
function scale(a, s) { return [a[0] * s, a[1] * s, a[2] * s]; }
function dot(a, b) { return a[0] * b[0] + a[1] * b[1] + a[2] * b[2]; }
function cross(a, b) { return [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]; }
function len(a) { return Math.hypot(a[0], a[1], a[2]); }
function unit(a) { var L = len(a); return L < 1e-12 ? null : scale(a, 1 / L); }
function keyDir(v) {
  var n = unit(v);
  if (!n) return "";
  var i = 0;
  while (i < 3 && Math.abs(n[i]) < 1e-8) i++;
  if (i < 3 && n[i] < 0) n = scale(n, -1);
  return n.map(function (x) { return Math.round(x * 1e6) / 1e6; }).join(",");
}
function nearPt(a, b, tol) { return Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]) < (tol || 1e-9); }
function parallel(a, b) { return len(cross(a, b)) < 1e-8; }
function edgeOk(x) { return typeof x === "number" && isFinite(x) && x >= 1 && x <= 9 && Math.abs(x * 10 - Math.round(x * 10)) < 1e-8; }
function nOk(n) { return Number.isInteger(n) && n >= 3 && n <= 8; }
function reflect(p, n) { var d = 2 * dot(p, n); return [p[0] - d * n[0], p[1] - d * n[1], p[2] - d * n[2]]; }
function rot(p, d, ang) {
  var c = Math.cos(ang), s = Math.sin(ang), cr = cross(d, p), dt = dot(d, p);
  return [p[0] * c + cr[0] * s + d[0] * dt * (1 - c), p[1] * c + cr[1] * s + d[1] * dt * (1 - c), p[2] * c + cr[2] * s + d[2] * dt * (1 - c)];
}
function maps(verts, fn) {
  return verts.every(function (p) {
    var q = fn(p);
    return verts.some(function (r) { return nearPt(q, r); });
  });
}
function orderCycle(v, idx) {
  var c = [0, 0, 0], k;
  idx.forEach(function (t) { c = add(c, v[t]); });
  c = scale(c, 1 / idx.length);
  var a = sub(v[idx[0]], c), n = null, b;
  for (k = 1; k < idx.length; k++) {
    b = sub(v[idx[k]], c);
    n = unit(cross(a, b));
    if (n) break;
  }
  if (!n) return idx.slice();
  var u = unit(a), w = cross(n, u);
  return idx.slice().sort(function (i, j) {
    var pi = sub(v[i], c), pj = sub(v[j], c);
    return Math.atan2(dot(pi, w), dot(pi, u)) - Math.atan2(dot(pj, w), dot(pj, u));
  });
}
function meshFrom(v, faces) {
  faces = faces.map(function (f) { return orderCycle(v, f); });
  var edges = [], seen = {};
  faces.forEach(function (f) {
    var i, a, b, k;
    for (i = 0; i < f.length; i++) {
      a = f[i]; b = f[(i + 1) % f.length];
      k = a < b ? a + "," + b : b + "," + a;
      if (seen[k]) continue;
      seen[k] = 1;
      edges.push([a, b]);
    }
  });
  return { v: v, edges: edges, faces: faces };
}
function cuboidMesh(a, b, c) {
  var v = [], xs = [-a / 2, a / 2], ys = [-b / 2, b / 2], zs = [-c / 2, c / 2];
  xs.forEach(function (x) { ys.forEach(function (y) { zs.forEach(function (z) { v.push([x, y, z]); }); }); });
  var faces = [];
  [0, 1, 2].forEach(function (ax) {
    var dim = [a, b, c][ax];
    [-dim / 2, dim / 2].forEach(function (val) {
      var idx = [];
      v.forEach(function (p, i) { if (Math.abs(p[ax] - val) < 1e-9) idx.push(i); });
      if (idx.length >= 3) faces.push(idx);
    });
  });
  return meshFrom(v, faces);
}
function pyramidMesh(n) {
  var R = 1, H = 2, base = [], k, t, faces;
  for (k = 0; k < n; k++) { t = 2 * Math.PI * k / n; base.push([R * Math.cos(t), R * Math.sin(t), 0]); }
  var verts = base.concat([[0, 0, H]]), g = [0, 0, H / (n + 1)];
  verts = verts.map(function (p) { return sub(p, g); });
  faces = [[]];
  for (k = 0; k < n; k++) faces[0].push(k);
  for (k = 0; k < n; k++) faces.push([n, k, (k + 1) % n]);
  return meshFrom(verts, faces);
}
function prismMesh(n, h) {
  var R = Math.SQRT2, phase = n === 4 ? Math.PI / 4 : 0, bot = [], top = [], k, t, x, y, faces;
  for (k = 0; k < n; k++) {
    t = 2 * Math.PI * k / n + phase;
    x = R * Math.cos(t); y = R * Math.sin(t);
    bot.push([x, y, -h / 2]);
    top.push([x, y, h / 2]);
  }
  var v = bot.concat(top);
  faces = [[], []];
  for (k = 0; k < n; k++) { faces[0].push(k); faces[1].push(n + k); }
  for (k = 0; k < n; k++) faces.push([k, (k + 1) % n, n + (k + 1) % n, n + k]);
  var m = meshFrom(v, faces);
  m.side = len(sub(m.v[m.faces[0][0]], m.v[m.faces[0][1]]));
  return m;
}
function pushDir(list, seen, v) {
  var k = keyDir(v);
  if (!k || seen[k]) return;
  seen[k] = 1;
  list.push(unit(v));
}
function planeCands(mesh) {
  var list = [], seen = {};
  mesh.faces.forEach(function (f) {
    if (f.length < 3) return;
    var nrm = unit(cross(sub(mesh.v[f[1]], mesh.v[f[0]]), sub(mesh.v[f[2]], mesh.v[f[0]])));
    if (nrm) pushDir(list, seen, nrm);
  });
  mesh.edges.forEach(function (e) { pushDir(list, seen, sub(mesh.v[e[1]], mesh.v[e[0]])); });
  mesh.faces.forEach(function (f) {
    var i, j, gap;
    for (i = 0; i < f.length; i++) for (j = i + 1; j < f.length; j++) {
      gap = Math.min(j - i, f.length - (j - i));
      if (gap <= 1) continue;
      pushDir(list, seen, sub(mesh.v[f[j]], mesh.v[f[i]]));
    }
  });
  mesh.faces.forEach(function (f) {
    var i, j, ua, ub;
    for (i = 0; i < f.length; i++) for (j = i + 1; j < f.length; j++) {
      ua = unit(mesh.v[f[i]]); ub = unit(mesh.v[f[j]]);
      if (ua && ub) pushDir(list, seen, add(ua, ub));
    }
  });
  return list.length > 80 ? list.slice(0, 80) : list;
}
function keepPlanes(mesh, cands) {
  var out = [];
  cands.forEach(function (n) {
    if (!mesh.v.some(function (p) { return Math.abs(dot(p, n)) > 1e-8; })) return;
    if (!maps(mesh.v, function (p) { return reflect(p, n); })) return;
    out.push(n);
  });
  out.sort(function (a, b) { return keyDir(a) < keyDir(b) ? -1 : 1; });
  return out;
}
function axisPack(mesh) {
  var dirs = [], meta = [], seen = {};
  function push(v, src) {
    var k = keyDir(v);
    if (!k) return;
    if (seen[k] != null) {
      if (meta[seen[k]].src.indexOf(src) < 0) meta[seen[k]].src.push(src);
      return;
    }
    var u = unit(v);
    if (!mesh.v.some(function (p) { return len(cross(p, u)) > 1e-8; })) return;
    seen[k] = dirs.length;
    dirs.push(u);
    meta.push({ src: [src] });
  }
  mesh.v.forEach(function (p) { push(p, "vertices"); });
  mesh.edges.forEach(function (e) { push(scale(add(mesh.v[e[0]], mesh.v[e[1]]), 0.5), "edge midpoints"); });
  mesh.faces.forEach(function (f) {
    var c = [0, 0, 0];
    f.forEach(function (i) { c = add(c, mesh.v[i]); });
    push(scale(c, 1 / f.length), "face centres");
  });
  return { dirs: dirs, meta: meta };
}
function keepAxes(mesh, pack) {
  var out = [];
  pack.dirs.forEach(function (d, i) {
    var order = 0, k;
    for (k = 2; k <= 12; k++) if (maps(mesh.v, function (p) { return rot(p, d, 2 * Math.PI / k); })) order = k;
    if (order >= 2) out.push({ d: d, order: order, src: pack.meta[i].src });
  });
  out.sort(function (a, b) { return b.order - a.order || (keyDir(a.d) < keyDir(b.d) ? -1 : 1); });
  return out;
}
function classes(mesh, planes) {
  var edges = [], diags = [], es = {}, ds = {}, face = 0, diag = 0, other = 0;
  mesh.edges.forEach(function (e) { pushDir(edges, es, sub(mesh.v[e[1]], mesh.v[e[0]])); });
  mesh.faces.forEach(function (f) {
    var i, j;
    for (i = 0; i < f.length; i++) for (j = i + 1; j < f.length; j++) {
      if (Math.min(j - i, f.length - (j - i)) <= 1) continue;
      pushDir(diags, ds, sub(mesh.v[f[j]], mesh.v[f[i]]));
    }
  });
  planes.forEach(function (n) {
    if (edges.some(function (e) { return parallel(n, e); })) face++;
    else if (diags.some(function (e) { return parallel(n, e); })) diag++;
    else other++;
  });
  return { face: face, diag: diag, other: other };
}
function axialSplit(planes) {
  var axial = 0, mid = 0, axis = [0, 0, 1];
  planes.forEach(function (n) {
    if (Math.abs(dot(n, axis)) < 1e-8) axial++;
    else if (parallel(n, axis)) mid++;
  });
  return { axial: axial, mid: mid };
}
function planesLine(spec, r) {
  if (!isFinite(r.planes)) return "Planes of symmetry: \u221e";
  if (r.face === 3 && r.diag === 6) return "Planes of symmetry: 9 (three parallel to pairs of faces, six through pairs of opposite face-diagonals)";
  if (spec.solid === "prism" && r.mid === 1 && r.planes === spec.n + 1) return "Planes of symmetry: " + r.planes + " \u2014 " + r.axial + " (" + r.planes + " with the mid-height plane)";
  if ((spec.solid === "cuboid" || spec.solid === "cube") && r.face && r.diag) return "Planes of symmetry: " + r.planes + " (" + r.face + " parallel to pairs of faces, " + r.diag + " through pairs of opposite face-diagonals)";
  return "Planes of symmetry: " + r.planes;
}
function axesLine(r) {
  if (!isFinite(r.planes) && r.axes === 1) return "Axes of rotational symmetry: 1, with orders \u221e";
  var keys = Object.keys(r.orders).map(Number).sort(function (a, b) { return b - a; });
  var bits = keys.map(function (k) { return k + ": " + r.orders[k]; });
  return "Axes of rotational symmetry: " + r.axes + ", with orders " + (bits.join(", ") || "none");
}
function methodsFor(spec, r) {
  var m = ["A plane of symmetry cuts the solid into two mirror-image parts"];
  if (spec.solid === "prism" && isFinite(r.planes) && r.planes === spec.n + 1) m.push("Each plane of symmetry of a prism: " + spec.n + " containing the axis + 1 parallel to the ends");
  return m;
}
function quotesFor(spec, r) {
  var q = [];
  if (r.orders && r.orders[4] === 3 && r.orders[3] === 4 && r.orders[2] === 6) q.push("A cube has axes of order 4 through the centres of opposite faces, axes of order 3 through opposite vertices, and axes of order 2 through the midpoints of opposite edges.");
  if (spec.solid === "pyramid" && spec.n === 4) q.push("A square-based pyramid has four planes of symmetry if the four triangular faces are congruent, each containing the apex and a line of symmetry of the base.");
  if (spec.solid === "cylinder") q.push("A cylinder has an axis of rotational symmetry along its length: it looks the same after any rotation about that axis. It also has a plane of symmetry through mid-height, perpendicular to the axis, and infinitely many planes of symmetry that contain the axis.");
  return q;
}
function finish(spec, r) {
  r.line = planesLine(spec, r);
  r.axesLine = axesLine(r);
  r.methods = methodsFor(spec, r);
  r.quotes = quotesFor(spec, r);
  return r;
}
function check(spec) {
  if (!spec || ["cuboid", "cube", "pyramid", "prism", "cylinder"].indexOf(spec.solid) < 0) return "Choose a solid";
  if (spec.solid === "cuboid" && !(edgeOk(spec.a) && edgeOk(spec.b) && edgeOk(spec.c))) return "Edges are from 1 to 9, with at most one decimal place";
  if ((spec.solid === "pyramid" || spec.solid === "prism") && !nOk(spec.n)) return "n is a whole number from 3 to 8";
  if (spec.solid === "prism" && !edgeOk(spec.h)) return "Height is from 1 to 9, with at most one decimal place";
  return "";
}
function analyse(spec) {
  var err = check(spec);
  if (err) return { error: err, planes: 0, axes: 0, orders: {}, line: "", axesLine: "", methods: [], quotes: [], tried: 0, normals: [], axisList: [], mesh: null };
  if (spec.solid === "cylinder") return finish(spec, { error: "", planes: Infinity, axial: Infinity, mid: 1, face: 0, diag: 0, other: 0, axes: 1, orders: {}, orderSrc: {}, tried: 0, side: 0, normals: [], axisList: [{ d: [0, 0, 1], order: Infinity, src: ["length"] }], mesh: null });
  var mesh = spec.solid === "pyramid" ? pyramidMesh(spec.n) : spec.solid === "prism" ? prismMesh(spec.n, spec.h) : cuboidMesh(spec.solid === "cube" ? 2 : spec.a, spec.solid === "cube" ? 2 : spec.b, spec.solid === "cube" ? 2 : spec.c);
  var cands = planeCands(mesh);
  var normals = keepPlanes(mesh, cands);
  var axisList = keepAxes(mesh, axisPack(mesh));
  var cl = classes(mesh, normals);
  var sp = axialSplit(normals);
  var orders = {}, orderSrc = {};
  axisList.forEach(function (ax) {
    var k = String(ax.order);
    orders[k] = (orders[k] || 0) + 1;
    orderSrc[k] = orderSrc[k] || {};
    ax.src.forEach(function (s) { orderSrc[k][s] = (orderSrc[k][s] || 0) + 1; });
  });
  return finish(spec, { error: "", planes: normals.length, axial: sp.axial, mid: sp.mid, face: cl.face, diag: cl.diag, other: cl.other, axes: axisList.length, orders: orders, orderSrc: orderSrc, tried: cands.length, side: mesh.side || 0, normals: normals, axisList: axisList, mesh: mesh });
}
var PRESETS = [
  { label: "Worked example 1", src: "Worked example 1", spec: { solid: "cuboid", a: 2, b: 3, c: 4 } },
  { label: "Worked example 2", src: "Worked example 2", spec: { solid: "cube" } },
  { label: "Quick check 1", src: "IGCSE-19.2-QC1-gen", spec: { solid: "pyramid", n: 4 } },
  { label: "Quick check 2", src: "IGCSE-19.2-QC2-gen", spec: { solid: "prism", n: 3, h: 3 } },
  { label: "Quick check 3", src: "IGCSE-19.2-QC3-gen", spec: { solid: "prism", n: 5, h: 3 } },
  { label: "Cube axes", src: "Page text", spec: { solid: "cube" } },
  { label: "Cylinder", src: "Page text", spec: { solid: "cylinder" } }
];
var SHOW = {
  "IGCSE-19.2-QC1-gen": { solid: "pyramid", n: 4 },
  "IGCSE-19.2-QC2-gen": { solid: "prism", n: 3, h: 3 },
  "IGCSE-19.2-QC3-gen": { solid: "prism", n: 5, h: 3 }
};
var QUESTIONS = { "IGCSE-19.2": ["IGCSE-19.2-QC1-gen", "IGCSE-19.2-QC2-gen", "IGCSE-19.2-QC3-gen"] };
var api = { analyse: analyse, presets: PRESETS, show: SHOW, questions: QUESTIONS };
if (!root || !root.document) {
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  return;
}
var SVG_NS = "http://www.w3.org/2000/svg";
var COLORS = ["#2563eb", "#dc2626", "#059669", "#d97706", "#7c3aed", "#db2777", "#0891b2", "#65a30d", "#ea580c", "#4f46e5", "#0f766e", "#be123c"];
var SOLIDS = ["cuboid", "cube", "pyramid", "prism", "cylinder"];
function el(tag, cls, text) {
  var n = root.document.createElement(tag);
  if (cls) n.className = cls;
  if (text != null) n.textContent = text;
  return n;
}
function ns(name, attrs) {
  var node = root.document.createElementNS(SVG_NS, name);
  Object.keys(attrs || {}).forEach(function (k) { if (attrs[k] != null) node.setAttribute(k, String(attrs[k])); });
  return node;
}
function sectionId(node) {
  var n = node.closest("[data-section]") || node.closest("[data-sec]");
  return n ? (n.getAttribute("data-section") || n.getAttribute("data-sec") || "") : "";
}
function numTxt(x) {
  var n = Math.round(x * 10) / 10;
  return Math.abs(n - Math.round(n)) < 1e-9 ? String(Math.round(n)) : n.toFixed(1);
}
function project(p, rx, ry) {
  var cy = Math.cos(ry), sy = Math.sin(ry);
  var x1 = p[0] * cy + p[2] * sy;
  var z1 = -p[0] * sy + p[2] * cy;
  var cx = Math.cos(rx), sx = Math.sin(rx);
  return [x1, p[1] * cx - z1 * sx, p[1] * sx + z1 * cx];
}
function cylinderDraw() {
  var h = 2.4, n = 36, i, t, bot = [], top = [], edges = [];
  for (i = 0; i < n; i++) {
    t = 2 * Math.PI * i / n;
    bot.push([Math.cos(t), Math.sin(t), -h / 2]);
    top.push([Math.cos(t), Math.sin(t), h / 2]);
  }
  for (i = 0; i < n; i++) {
    edges.push([bot[i], bot[(i + 1) % n]]);
    edges.push([top[i], top[(i + 1) % n]]);
  }
  for (i = 0; i < 8; i++) edges.push([bot[(i * n / 8) | 0], top[(i * n / 8) | 0]]);
  return { edges: edges, pts: bot.concat(top), axis: [[0, 0, -h / 2], [0, 0, h / 2]] };
}
function cuts(mesh, n) {
  var pts = [];
  function addPt(p) { if (!pts.some(function (q) { return nearPt(p, q, 1e-6); })) pts.push(p); }
  mesh.edges.forEach(function (e) {
    var a = mesh.v[e[0]], b = mesh.v[e[1]], da = dot(a, n), db = dot(b, n), t;
    if (Math.abs(da) < 1e-7) addPt(a);
    if (Math.abs(db) < 1e-7) addPt(b);
    else if (da * db < 0) { t = da / (da - db); addPt(add(a, scale(sub(b, a), t))); }
  });
  if (pts.length < 3) return pts;
  var c = [0, 0, 0];
  pts.forEach(function (p) { c = add(c, p); });
  c = scale(c, 1 / pts.length);
  var u = unit(cross(n, Math.abs(n[0]) < 0.9 ? [1, 0, 0] : [0, 1, 0]));
  var w = cross(n, u);
  pts.sort(function (p, q) {
    return Math.atan2(dot(sub(p, c), w), dot(sub(p, c), u)) - Math.atan2(dot(sub(q, c), w), dot(sub(q, c), u));
  });
  return pts;
}
function mount(host) {
  var sec = sectionId(host) || "IGCSE-19.2";
  var state = { solid: "cuboid", a: 2, b: 3, c: 4, n: 4, h: 3, rx: 0.58, ry: -0.95, plane: -1, axis: -1, src: "", edited: false, example: PRESETS[0] };
  host.classList.add("ms-ch6");
  var title = el("p", "ms-ch6-h", "Symmetry in three dimensions");
  var solids = el("div", "ms-sym-solids");
  solids.setAttribute("role", "group");
  solids.setAttribute("aria-label", "Solid");
  var solidBtns = {};
  SOLIDS.forEach(function (name) {
    var label = name.charAt(0).toUpperCase() + name.slice(1);
    var b = el("button", "", label);
    b.type = "button";
    b.setAttribute("aria-label", "Solid " + label);
    b.addEventListener("click", function () {
      state.solid = name;
      if (name === "cube") { state.a = 2; state.b = 2; state.c = 2; }
      state.edited = true;
      state.plane = -1;
      state.axis = -1;
      render();
    });
    solids.appendChild(b);
    solidBtns[name] = b;
  });
  var stage = el("div", "ms-sym-stage");
  var svg = ns("svg", { viewBox: "0 0 280 210", class: "ms-sym-svg", role: "img" });
  stage.appendChild(svg);
  var snaps = el("div", "ms-sym-snaps");
  [["Front", 0, 0], ["Side", 0, Math.PI / 2], ["Top", -Math.PI / 2, 0]].forEach(function (row) {
    var b = el("button", "", row[0]);
    b.type = "button";
    b.setAttribute("aria-label", row[0]);
    b.addEventListener("click", function () { state.rx = row[1]; state.ry = row[2]; render(); });
    snaps.appendChild(b);
  });
  var sliders = el("div", "ms-sym-sliders");
  function slider(label, min, max, step, aria) {
    var lab = el("label", "ms-sym-lab");
    var top = el("span", "ms-sym-labtop");
    top.appendChild(el("span", "ms-sym-k", label));
    var val = el("span", "ms-sym-val", "");
    top.appendChild(val);
    var input = root.document.createElement("input");
    input.type = "range";
    input.min = String(min);
    input.max = String(max);
    input.step = String(step);
    input.setAttribute("aria-label", aria);
    lab.appendChild(top);
    lab.appendChild(input);
    sliders.appendChild(lab);
    return { lab: lab, input: input, val: val };
  }
  var sa = slider("a", 1, 9, 0.1, "Edge a");
  var sb = slider("b", 1, 9, 0.1, "Edge b");
  var sc = slider("c", 1, 9, 0.1, "Edge c");
  var sn = slider("n", 3, 8, 1, "Number of sides n");
  var sh = slider("height", 1, 9, 0.1, "Height");
  var sideNote = el("p", "ms-sym-side", "");
  var err = el("p", "ms-ch6-err", "");
  var formula = el("div", "ms-ch6-formula");
  var legend = el("div", "ms-sym-legend");
  var presets = el("div", "ms-sym-presets");
  var presetBtns = [];
  PRESETS.forEach(function (p) {
    var wrap = el("div", "ms-sym-preset");
    var b = el("button", "");
    b.type = "button";
    b.setAttribute("aria-label", p.label);
    var cap = el("span", "ms-sym-src");
    cap.appendChild(root.document.createTextNode("Source: "));
    cap.appendChild(el("span", "ms-sym-srci", p.src));
    b.appendChild(el("span", "ms-sym-pname", p.label));
    b.appendChild(cap);
    b.addEventListener("click", function () { apply(p.spec, p, true); });
    wrap.appendChild(b);
    presets.appendChild(wrap);
    presetBtns.push(b);
  });
  var reset = el("button", "ms-sym-reset", "Reset to example");
  reset.type = "button";
  reset.setAttribute("aria-label", "Reset to example");
  reset.hidden = true;
  reset.addEventListener("click", function () { apply(state.example.spec, state.example, true); });
  var qs = el("details", "ms-sym-qs");
  var figure = el("div", "ms-sym-figure");
  figure.appendChild(stage);
  figure.appendChild(snaps);
  var panel = el("div", "ms-sym-panel");
  panel.appendChild(sliders);
  panel.appendChild(sideNote);
  panel.appendChild(err);
  panel.appendChild(formula);
  panel.appendChild(legend);
  var body = el("div", "ms-sym-body");
  body.appendChild(figure);
  body.appendChild(panel);
  host.appendChild(title);
  host.appendChild(solids);
  host.appendChild(body);
  host.appendChild(presets);
  host.appendChild(reset);
  host.appendChild(qs);
  function read1(input) { return Math.round(Number(input.value) * 10) / 10; }
  function onSlide() {
    state.a = read1(sa.input);
    state.b = read1(sb.input);
    state.c = read1(sc.input);
    state.n = Math.round(Number(sn.input.value));
    state.h = read1(sh.input);
    state.edited = true;
    state.plane = -1;
    state.axis = -1;
    render();
  }
  [sa, sb, sc, sn, sh].forEach(function (s) { s.input.addEventListener("input", onSlide); });
  var drag = null;
  svg.addEventListener("pointerdown", function (e) {
    if (e.button) return;
    drag = { x: e.clientX, y: e.clientY, rx: state.rx, ry: state.ry, id: e.pointerId };
    svg.classList.add("dragging");
    try { svg.setPointerCapture(e.pointerId); } catch (err2) {}
  });
  svg.addEventListener("pointermove", function (e) {
    if (!drag || e.pointerId !== drag.id) return;
    state.ry = drag.ry + (e.clientX - drag.x) * 0.012;
    state.rx = Math.max(-1.4, Math.min(1.4, drag.rx + (e.clientY - drag.y) * 0.012));
    render();
  });
  function endDrag(e) {
    if (!drag || (e && e.pointerId !== drag.id)) return;
    drag = null;
    svg.classList.remove("dragging");
  }
  svg.addEventListener("pointerup", endDrag);
  svg.addEventListener("pointercancel", endDrag);
  function apply(spec, preset, fromExample) {
    if (spec.solid) state.solid = spec.solid;
    if (spec.a != null) state.a = spec.a;
    if (spec.b != null) state.b = spec.b;
    if (spec.c != null) state.c = spec.c;
    if (spec.n != null) state.n = spec.n;
    if (spec.h != null) state.h = spec.h;
    if (spec.solid === "cube") { state.a = 2; state.b = 2; state.c = 2; }
    state.plane = -1;
    state.axis = -1;
    if (fromExample) {
      state.edited = false;
      state.src = preset && preset.src ? preset.src : (spec.src || "");
      state.example = preset || { src: state.src, spec: spec };
      state.rx = 0.58;
      state.ry = -0.95;
    }
    render();
  }
  function clear(node) { while (node.firstChild) node.removeChild(node.firstChild); }
  function chip(text, color, pressed, fn, aria) {
    var b = el("button", "ms-sym-chip");
    b.type = "button";
    b.setAttribute("aria-pressed", pressed ? "true" : "false");
    b.setAttribute("aria-label", aria || text);
    var sw = ns("svg", { class: "ms-sym-swatch", viewBox: "0 0 14 14", width: "14", height: "14", "aria-hidden": "true" });
    sw.appendChild(ns("rect", { width: "14", height: "14", rx: "3", fill: color }));
    b.appendChild(sw);
    b.appendChild(root.document.createTextNode(text));
    b.addEventListener("click", fn);
    return b;
  }
  function draw(view) {
    clear(svg);
    var pts = [], edges = [], axisSeg = null, hi = null;
    if (!view.mesh) {
      var cyl = cylinderDraw();
      edges = cyl.edges.map(function (e) { return { a: e[0], b: e[1] }; });
      pts = cyl.pts;
      axisSeg = cyl.axis;
    } else {
      view.mesh.edges.forEach(function (e) { edges.push({ a: view.mesh.v[e[0]], b: view.mesh.v[e[1]] }); });
      pts = view.mesh.v;
      if (state.axis >= 0 && view.axisList[state.axis] && isFinite(view.axisList[state.axis].order)) {
        var d = view.axisList[state.axis].d, reach = 0;
        pts.forEach(function (p) { reach = Math.max(reach, len(p)); });
        axisSeg = [scale(d, -reach * 1.15), scale(d, reach * 1.15)];
      }
      if (state.plane >= 0 && view.normals[state.plane]) hi = view.normals[state.plane];
    }
    var tall = (host.classList.contains("ms-present-live") || host.classList.contains("ms-present-fallback")) && root.matchMedia("(max-width: 520px)").matches;
    var vbW = 280, vbH = tall ? 400 : 210;
    svg.setAttribute("viewBox", "0 0 " + vbW + " " + vbH);
    svg.setAttribute("preserveAspectRatio", "xMidYMid meet");
    var maxR = 0.001, minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;
    pts.forEach(function (p) {
      maxR = Math.max(maxR, len(p));
      var q = project(p, state.rx, state.ry);
      if (q[0] < minX) minX = q[0];
      if (q[0] > maxX) maxX = q[0];
      if (q[1] < minY) minY = q[1];
      if (q[1] > maxY) maxY = q[1];
    });
    var s = 78 / maxR, midX = 0, midY = 0;
    if (tall) {
      var extX = Math.max(0.001, maxX - minX), extY = Math.max(0.001, maxY - minY);
      s = Math.min(vbW * 0.96 / extX, vbH * 0.86 / extY);
      midX = (minX + maxX) / 2;
      midY = (minY + maxY) / 2;
    }
    function screen(p) {
      var q = project(p, state.rx, state.ry);
      if (!tall) return [140 + q[0] * s, 105 - q[1] * s, q[2]];
      return [vbW / 2 + (q[0] - midX) * s, vbH / 2 - (q[1] - midY) * s, q[2]];
    }
    var drawn = edges.map(function (e) { return { A: screen(e.a), B: screen(e.b) }; });
    drawn.sort(function (p, q) { return (p.A[2] + p.B[2]) - (q.A[2] + q.B[2]); });
    drawn.forEach(function (e) {
      var far = (e.A[2] + e.B[2]) < 0;
      svg.appendChild(ns("line", { x1: e.A[0].toFixed(2), y1: e.A[1].toFixed(2), x2: e.B[0].toFixed(2), y2: e.B[1].toFixed(2), stroke: far ? "#94a3b8" : "#1e293b", "stroke-width": far ? "1.2" : "1.7", "stroke-linecap": "round" }));
    });
    if (hi) {
      var poly = cuts(view.mesh, hi), color = COLORS[state.plane % COLORS.length];
      if (poly.length >= 3) {
        svg.appendChild(ns("polygon", { points: poly.map(function (p) { var q = screen(p); return q[0].toFixed(2) + "," + q[1].toFixed(2); }).join(" "), fill: color, "fill-opacity": "0.28", stroke: color, "stroke-width": "2", class: "ms-sym-cut" }));
      }
      var ranked = view.mesh.v.map(function (p) { return { p: p, d: Math.abs(dot(p, hi)) }; }).sort(function (a, b) { return b.d - a.d; });
      var used = 0, seenPair = {};
      ranked.forEach(function (row) {
        if (used >= 3 || row.d < 1e-6) return;
        var q = reflect(row.p, hi);
        var pk = function (p) { return p.map(function (x) { return Math.round(x * 1e4); }).join(","); };
        var tag = [pk(row.p), pk(q)].sort().join("|");
        if (seenPair[tag]) return;
        seenPair[tag] = 1;
        var A = screen(row.p), B = screen(q);
        svg.appendChild(ns("line", { x1: A[0].toFixed(2), y1: A[1].toFixed(2), x2: B[0].toFixed(2), y2: B[1].toFixed(2), stroke: color, "stroke-width": "1.2", "stroke-dasharray": "3 2", class: "ms-sym-pair" }));
        svg.appendChild(ns("circle", { cx: A[0].toFixed(2), cy: A[1].toFixed(2), r: "3.2", fill: color, class: "ms-sym-pair" }));
        svg.appendChild(ns("circle", { cx: B[0].toFixed(2), cy: B[1].toFixed(2), r: "3.2", fill: "#fff", stroke: color, "stroke-width": "1.6", class: "ms-sym-pair" }));
        used++;
      });
    }
    if (axisSeg) {
      var A1 = screen(axisSeg[0]), B1 = screen(axisSeg[1]);
      var axisAttrs = { x1: A1[0].toFixed(2), y1: A1[1].toFixed(2), x2: B1[0].toFixed(2), y2: B1[1].toFixed(2), stroke: "#7c3aed", "stroke-width": "2.4", "stroke-linecap": "round", class: "ms-sym-axis" };
      if (!view.mesh) axisAttrs["stroke-dasharray"] = "5 3";
      svg.appendChild(ns("line", axisAttrs));
    }
    var mark = pts.length ? screen(pts[0]) : [140, 105, 0];
    host.setAttribute("data-proj", mark[0].toFixed(1) + "," + mark[1].toFixed(1));
    svg.setAttribute("aria-label", view.line + ". " + view.axesLine);
    host.setAttribute("data-ready", "1");
  }
  function render() {
    var spec = { solid: state.solid, a: state.a, b: state.b, c: state.c, n: state.n, h: state.h };
    var view = analyse(spec);
    SOLIDS.forEach(function (name) { solidBtns[name].setAttribute("aria-pressed", state.solid === name ? "true" : "false"); });
    sa.lab.hidden = sb.lab.hidden = sc.lab.hidden = state.solid !== "cuboid";
    sn.lab.hidden = state.solid !== "pyramid" && state.solid !== "prism";
    sh.lab.hidden = state.solid !== "prism";
    if (root.document.activeElement !== sa.input) sa.input.value = String(state.a);
    if (root.document.activeElement !== sb.input) sb.input.value = String(state.b);
    if (root.document.activeElement !== sc.input) sc.input.value = String(state.c);
    if (root.document.activeElement !== sn.input) sn.input.value = String(state.n);
    if (root.document.activeElement !== sh.input) sh.input.value = String(state.h);
    sa.val.textContent = numTxt(state.a);
    sb.val.textContent = numTxt(state.b);
    sc.val.textContent = numTxt(state.c);
    sn.val.textContent = String(state.n);
    sh.val.textContent = numTxt(state.h);
    var showSide = state.solid === "prism" && view.side && Math.abs(view.side - Math.round(view.side)) < 1e-6;
    sideNote.hidden = !showSide;
    sideNote.textContent = showSide ? "side " + String(Math.round(view.side)) : "";
    err.textContent = view.error || "";
    err.hidden = !view.error;
    clear(formula);
    if (!view.error) {
      formula.appendChild(el("p", "ms-sym-line", view.line));
      formula.appendChild(el("p", "ms-sym-axes", view.axesLine));
      view.methods.forEach(function (m) { formula.appendChild(el("p", "ms-sym-method", m)); });
      view.quotes.forEach(function (m) { formula.appendChild(el("p", "ms-sym-quote", m)); });
      draw(view);
    }
    clear(legend);
    if (!view.error && isFinite(view.planes)) {
      var planeRow = el("div", "ms-sym-chips");
      planeRow.appendChild(el("span", "ms-sym-k", "Planes"));
      view.normals.forEach(function (_, i) {
        planeRow.appendChild(chip("P" + (i + 1), COLORS[i % COLORS.length], state.plane === i, function () {
          state.plane = state.plane === i ? -1 : i;
          state.axis = -1;
          render();
        }, "Plane " + (i + 1)));
      });
      legend.appendChild(planeRow);
    }
    if (!view.error && view.axisList.length && isFinite(view.planes)) {
      var axisRow = el("div", "ms-sym-chips");
      axisRow.appendChild(el("span", "ms-sym-k", "Axes"));
      view.axisList.forEach(function (ax, i) {
        var aria = "Axis " + (i + 1) + ", order " + ax.order + (ax.src.length ? ", " + ax.src.join(", ") : "");
        axisRow.appendChild(chip("A" + (i + 1) + "\u00b7" + ax.order, "#7c3aed", state.axis === i, function () {
          state.axis = state.axis === i ? -1 : i;
          state.plane = -1;
          render();
        }, aria));
      });
      legend.appendChild(axisRow);
    }
    presetBtns.forEach(function (b, i) {
      var p = PRESETS[i], s = p.spec, on = !state.edited && state.src === p.src && state.solid === s.solid;
      if (s.a != null && s.a !== state.a) on = false;
      if (s.b != null && s.b !== state.b) on = false;
      if (s.c != null && s.c !== state.c) on = false;
      if (s.n != null && s.n !== state.n) on = false;
      if (s.h != null && s.h !== state.h) on = false;
      b.setAttribute("aria-pressed", on ? "true" : "false");
    });
    reset.hidden = !state.edited;
    host.setAttribute("data-solid", state.solid);
    host.setAttribute("data-a", numTxt(state.a));
    host.setAttribute("data-b", numTxt(state.b));
    host.setAttribute("data-c", numTxt(state.c));
    host.setAttribute("data-n", String(state.n));
    host.setAttribute("data-h", numTxt(state.h));
    host.setAttribute("data-source", state.src);
    host.setAttribute("data-edited", state.edited ? "1" : "0");
    host.setAttribute("data-planes", view.error ? "" : (isFinite(view.planes) ? String(view.planes) : "\u221e"));
    host.setAttribute("data-axial", view.error || !isFinite(view.axial) ? "" : String(view.axial));
    host.setAttribute("data-line", view.line || "");
    host.setAttribute("data-axes-line", view.axesLine || "");
    host.setAttribute("data-yaw", state.ry.toFixed(3));
    host.setAttribute("data-pitch", state.rx.toFixed(3));
    host.setAttribute("data-plane", state.plane >= 0 ? String(state.plane) : "");
    var orderBits = Object.keys(view.orders || {}).map(Number).sort(function (a, b) { return b - a; }).map(function (k) { return k + ":" + view.orders[k]; });
    host.setAttribute("data-orders", orderBits.join(","));
  }
  apply(PRESETS[0].spec, PRESETS[0], true);
  if (root.msWidget && root.msWidget.armPresent) root.msWidget.armPresent(host, { onChange: function () { render(); } });
  if (root.msQBlock && root.msQBlock.mount) root.msQBlock.mount(qs, sec, QUESTIONS[sec] || QUESTIONS["IGCSE-19.2"], function (id) {
    var spec = SHOW[id];
    if (!spec) return;
    apply(spec, { src: id, spec: spec }, true);
  });
}
function register() {
  if (!root.msGraph || !root.msWidget || !root.msWidget.kinds) { setTimeout(register, 30); return; }
  var W = root.msWidget;
  if (W.kinds.__symmetry3d) { if (W.scan) W.scan(root.document); return; }
  W.kinds.__symmetry3d = true;
  W.kinds["symmetry-3d"] = function (node) {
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
