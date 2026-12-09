importScripts("/assets/cache-version.js");
var CACHE = MS_CACHE;
var FONT = "/vendor/mathjax/output/chtml/fonts/woff-v2/";
var FONTS = ["MathJax_AMS-Regular","MathJax_Calligraphic-Bold","MathJax_Calligraphic-Regular","MathJax_Fraktur-Bold","MathJax_Fraktur-Regular","MathJax_Main-Bold","MathJax_Main-Italic","MathJax_Main-Regular","MathJax_Math-BoldItalic","MathJax_Math-Italic","MathJax_Math-Regular","MathJax_SansSerif-Bold","MathJax_SansSerif-Italic","MathJax_SansSerif-Regular","MathJax_Script-Regular","MathJax_Size1-Regular","MathJax_Size2-Regular","MathJax_Size3-Regular","MathJax_Size4-Regular","MathJax_Typewriter-Regular","MathJax_Vector-Bold","MathJax_Vector-Regular","MathJax_Zero"];
var CORE = [
  "/", "/index.html", "/chapter.html", "/course.html", "/vocabulary.html", "/worksheet.html", "/generator.html", "/review.html", "/favicon.svg", "/favicon.ico",
  "/assets/style.css", "/assets/ux.css", "/assets/ux.js", "/assets/widget.css", "/assets/search-index.json",
  "/assets/catalog.js", "/assets/glossary.js", "/assets/widget.js", "/assets/widget-graph-core.js", "/assets/widget-qblock.js",
  "/assets/practice.js", "/assets/theory.js", "/assets/answer-accept.js", "/assets/bank.js", "/assets/display-fmt.js",
  "/assets/analytics.js", "/assets/nav.js", "/assets/home.js", "/assets/app.js",
  "/assets/mathjax-chapter.js", "/assets/mathjax-plain.js", "/assets/mathjax-vocab.js", "/assets/mathjax-dollar.js",
  "/vendor/mathjax/tex-chtml.js",
  "/data/books.json", "/data/courses.json", "/data/glossary.json", "/data/theory.json", "/data/schedule.json", "/data/site-config.json", "/data/published.json"
].concat(FONTS.map(function (n) { return FONT + n + ".woff"; }));

self.addEventListener("install", function (e) {
  e.waitUntil(caches.open(CACHE).then(function (c) { return c.addAll(CORE); }).then(function () { return self.skipWaiting(); }));
});

self.addEventListener("activate", function (e) {
  e.waitUntil(caches.keys().then(function (keys) {
    return Promise.all(keys.filter(function (k) { return k !== CACHE; }).map(function (k) { return caches.delete(k); }));
  }).then(function () { return self.clients.claim(); }));
});

function htmlish(req, url) {
  if (req.mode === "navigate" || url.pathname === "/") return true;
  if (/\.html$/i.test(url.pathname)) return true;
  var accept = req.headers.get("accept") || "";
  return accept.indexOf("text/html") >= 0;
}

self.addEventListener("fetch", function (e) {
  var req = e.request;
  if (req.method !== "GET") return;
  var url;
  try { url = new URL(req.url); } catch (err) { return; }
  if (url.origin !== self.location.origin) return;
  if (url.pathname === "/sw.js" || url.pathname === "/assets/cache-version.js") return;
  if (htmlish(req, url)) {
    e.respondWith(fetch(req).then(function (res) {
      var copy = res.clone();
      if (res.ok) caches.open(CACHE).then(function (c) { c.put(req, copy).catch(function () {}); });
      return res;
    }).catch(function () {
      return caches.open(CACHE).then(function (c) {
        return c.match(req).then(function (hit) {
          if (hit) return hit;
          if (req.mode === "navigate") return c.match("/index.html");
          return new Response("", { status: 504, statusText: "offline" });
        });
      });
    }));
    return;
  }
  e.respondWith(caches.open(CACHE).then(function (c) {
    return c.match(req).then(function (hit) {
      var net = fetch(req).then(function (res) {
        if (res && res.ok) c.put(req, res.clone()).catch(function () {});
        return res;
      }).catch(function () { return hit; });
      return hit || net;
    });
  }));
});
