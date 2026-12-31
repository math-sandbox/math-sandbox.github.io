(function (root) {
"use strict";
if (root.msMathLayout) {
  if (typeof module !== "undefined" && module.exports) module.exports = root.msMathLayout;
  return;
}
function splitTop(tex, seps, options) {
  var extra = options && options.extra || "display";
  var rows = [], buf = "", depth = 0, i, ch, prev, cmd;
  tex = String(tex || "");
  seps = seps == null ? "=" : seps;
  for (i = 0; i < tex.length; i++) {
    ch = tex.charAt(i);
    if (ch === "\\") {
      cmd = extra === "set"
        ? tex.slice(i).match(/^\\(?:left|right|lvert|rvert|bigl|bigr|Bigl|Bigr|vert)\b|^\\[{}|]/)
        : tex.slice(i).match(/^\\(?:left|right|lvert|rvert|bigl|bigr|Bigl|Bigr|vert)\b|^\\[|\\]/);
      if (cmd) {
        if (extra === "set") {
          if (/^\\(?:left|lvert|bigl|Bigl|vert|\{)$/.test(cmd[0])) depth++;
          else if (/^\\(?:right|rvert|bigr|Bigr|vert|\||\})$/.test(cmd[0])) depth = Math.max(0, depth - 1);
        } else {
          if (/^\\(?:left|lvert|bigl|Bigl|vert|\[)$/.test(cmd[0]) || cmd[0] === "\\lvert") depth++;
          else if (/^\\(?:right|rvert|bigr|Bigr|vert|\\])$/.test(cmd[0])) depth = Math.max(0, depth - 1);
        }
        buf += cmd[0];
        i += cmd[0].length - 1;
        continue;
      }
    }
    if (ch === "{" || ch === "(" || ch === "[") depth++;
    else if (ch === "}" || ch === ")" || ch === "]") depth = Math.max(0, depth - 1);
    prev = buf.replace(/\s+$/g, "").slice(-1);
    if (depth === 0 && seps.indexOf(ch) >= 0 && buf && !(ch === "-" && (!prev || "+-=(,\\".indexOf(prev) >= 0))) {
      rows.push(buf);
      buf = ch;
    } else buf += ch;
  }
  if (buf) rows.push(buf);
  return rows.length ? rows : [tex];
}
function splitRows(tex, level, options) {
  var parts = [String(tex || "")], out = [], i, bits, j, seps2;
  options = options || {};
  seps2 = options.seps2 || "+-";
  if (level >= 1) {
    for (i = 0; i < parts.length; i++) {
      bits = splitTop(parts[i], "=", options);
      for (j = 0; j < bits.length; j++) out.push(bits[j]);
    }
    parts = out;
    out = [];
  }
  if (level >= 2) {
    for (i = 0; i < parts.length; i++) {
      bits = splitTop(parts[i], seps2, options);
      for (j = 0; j < bits.length; j++) out.push(bits[j]);
    }
    parts = out;
  }
  return parts;
}
function contentWidth(el) {
  if (!el) return 0;
  var cs = root.getComputedStyle ? root.getComputedStyle(el) : null;
  var pad = cs ? (parseFloat(cs.paddingLeft) || 0) + (parseFloat(cs.paddingRight) || 0) : 0;
  return Math.max(0, (el.clientWidth || Math.round(el.getBoundingClientRect().width)) - pad);
}
function naturalWidth(mjx, options) {
  if (!mjx) return 0;
  options = options || {};
  var fit = mjx.getAttribute("data-fit");
  var w;
  if (options.includeOffset) {
    if (fit) mjx.removeAttribute("data-fit");
    w = Math.max(mjx.scrollWidth || 0, mjx.offsetWidth || 0, Math.ceil(mjx.getBoundingClientRect().width) || 0);
    if (fit) mjx.setAttribute("data-fit", fit);
    return w;
  }
  mjx.removeAttribute("data-fit");
  w = Math.max(mjx.scrollWidth, Math.ceil(mjx.getBoundingClientRect().width));
  if (fit) mjx.setAttribute("data-fit", fit);
  return w;
}
function lineOverflows(line, box, options) {
  options = options || {};
  var room, cs, pad, ls, lpad, nodes, i;
  if (options.overflow === "line") room = line.clientWidth || contentWidth(box);
  else {
    cs = box && root.getComputedStyle ? root.getComputedStyle(box) : null;
    pad = cs ? (parseFloat(cs.paddingLeft) || 0) + (parseFloat(cs.paddingRight) || 0) : 0;
    room = Math.max(0, ((box && box.clientWidth) || 0) - pad);
    if (!room && line) {
      ls = root.getComputedStyle ? root.getComputedStyle(line) : null;
      lpad = ls ? (parseFloat(ls.paddingLeft) || 0) + (parseFloat(ls.paddingRight) || 0) : 0;
      room = Math.max(0, (line.clientWidth || 0) - lpad);
    }
  }
  nodes = line.querySelectorAll("mjx-container");
  if (!nodes.length) return line.scrollWidth > room + 1;
  for (i = 0; i < nodes.length; i++) {
    if (naturalWidth(nodes[i], options) > room + 1) return true;
  }
  return false;
}
function fitMath(node, options) {
  if (!node || !node.querySelectorAll) return;
  options = options || {};
  var steps = options.steps || ["9"];
  node.querySelectorAll("mjx-container").forEach(function (mjx) {
    var room = mjx.parentElement, i, limit, w;
    if (!room) return;
    mjx.removeAttribute("data-fit");
    if (options.contentRoom) limit = contentWidth(room) || room.clientWidth || room.getBoundingClientRect().width;
    else limit = room.clientWidth || room.getBoundingClientRect().width;
    for (i = 0; i < steps.length; i++) {
      w = options.measure === "natural" ? naturalWidth(mjx, options) : mjx.scrollWidth;
      if (w <= limit + 1) return;
      mjx.setAttribute("data-fit", steps[i]);
    }
  });
}
function el(tag, cls, text) {
  var n = root.document.createElement(tag);
  if (cls) n.className = cls;
  if (text != null) n.textContent = text;
  return n;
}
function typeset(node) {
  var p = root.msTypeset ? root.msTypeset([node]) : (root.MathJax && root.MathJax.typesetPromise ? root.MathJax.typesetPromise([node]) : null);
  if (p && p.then) return p;
  return Promise.resolve();
}
function fill(box, sources, levels, mixed, options) {
  var lineClass = options.lineClass || "ms-ml-line";
  var split = options.split || options;
  box.textContent = "";
  sources.forEach(function (tx, idx) {
    splitRows(tx, levels[idx] || 0, split).forEach(function (row) {
      var d = el("div", lineClass);
      d.setAttribute("data-src", String(idx));
      d.setAttribute("data-row", row);
      if (options.renderRow) options.renderRow(d, row, { idx: idx, mixed: mixed, source: tx });
      else d.textContent = "\\(" + row + "\\)";
      box.appendChild(d);
    });
  });
}
function layout(box, sources, options) {
  options = options || {};
  sources = sources || [];
  var genKey = options.genKey || "_gen";
  var gen = (box[genKey] || 0) + 1;
  var levels = sources.map(function () { return 0; });
  var mixed = sources.map(function () { return false; });
  var lineClass = options.lineClass || "ms-ml-line";
  var maxLevel = options.maxLevel == null ? 2 : options.maxLevel;
  box[genKey] = gen;
  if (options.trackSrc !== false) box._src = sources;
  if (options.trackLaying) box._laying = true;
  if (options.markLaid !== false) box.setAttribute("data-laid", "0");
  function pass() {
    if (box[genKey] !== gen) return Promise.resolve();
    fill(box, sources, levels, mixed, options);
    return (options.typeset || typeset)(box).then(function () {
      var lines, changed = false, i, idx, srcLine;
      if (box[genKey] !== gen) return;
      lines = box.querySelectorAll("." + lineClass);
      for (i = 0; i < lines.length; i++) {
        if (!lineOverflows(lines[i], box, options)) continue;
        idx = Number(lines[i].getAttribute("data-src"));
        if (levels[idx] < maxLevel) {
          levels[idx] += 1;
          changed = true;
        } else if (options.allowMixed && !mixed[idx]) {
          srcLine = sources[idx];
          if (!(options.mixedSkip && options.mixedSkip(srcLine))) {
            mixed[idx] = true;
            changed = true;
          }
        }
      }
      if (changed) return pass();
      if (box[genKey] !== gen) return;
      if (options.trackLaying) box._laying = false;
      if (options.afterPass) options.afterPass(box);
      else fitMath(box.closest ? (box.closest("[data-widget]") || box) : box, options.fit);
      box.setAttribute("data-laid", "1");
    }, function () {
      if (options.trackLaying && box[genKey] === gen) box._laying = false;
    });
  }
  return pass();
}
var watched = typeof WeakSet !== "undefined" ? new WeakSet() : null;
function watch(host, callback) {
  if (!host || !callback) return;
  if (watched) {
    if (watched.has(host)) return;
    watched.add(host);
  } else {
    if (host._msMlWatch) return;
    host._msMlWatch = 1;
  }
  if (root.addEventListener) root.addEventListener("resize", callback);
  if (root.ResizeObserver) new root.ResizeObserver(function () { callback(); }).observe(host);
}
var api = {
  splitTop: splitTop,
  splitRows: splitRows,
  contentWidth: contentWidth,
  naturalWidth: naturalWidth,
  lineOverflows: lineOverflows,
  fitMath: fitMath,
  layout: layout,
  watch: watch
};
root.msMathLayout = api;
if (typeof module !== "undefined" && module.exports) module.exports = api;
})(typeof window !== "undefined" ? window : global);
