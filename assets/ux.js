(function () {
  var THEME_KEY = "ms-theme";
  var root = document.documentElement;

  function storedTheme() {
    try { return localStorage.getItem(THEME_KEY) || "auto"; } catch (e) { return "auto"; }
  }
  function systemDark() {
    return !!(window.matchMedia && matchMedia("(prefers-color-scheme: dark)").matches);
  }
  function reduce() {
    return !!(window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches);
  }
  function applyTheme(mode) {
    if (mode !== "light" && mode !== "dark") mode = "auto";
    root.setAttribute("data-theme", mode);
    root.setAttribute("data-resolved", mode === "auto" ? (systemDark() ? "dark" : "light") : mode);
  }
  applyTheme(storedTheme());
  if (window.matchMedia) {
    matchMedia("(prefers-color-scheme: dark)").addEventListener("change", function () {
      if (root.getAttribute("data-theme") === "auto") applyTheme("auto");
    });
  }

  function el(tag, cls, text) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text != null) n.textContent = text;
    return n;
  }
  function pageKey() {
    return location.pathname + location.search;
  }
  function readState() {
    try { return JSON.parse(localStorage.getItem("ms-page:" + pageKey()) || "{}"); } catch (e) { return {}; }
  }
  function writeState(patch) {
    var s = readState();
    Object.keys(patch).forEach(function (k) { s[k] = patch[k]; });
    try { localStorage.setItem("ms-page:" + pageKey(), JSON.stringify(s)); } catch (e) {}
  }

  var allowSave = false;
  var scrollDone = false;
  var userTouched = false;
  var lastToc = "";
  var lastNav = "";
  var topics = null;
  var searchData = null;
  var started = Date.now();

  function saveScroll() {
    if (!allowSave) return;
    writeState({ scroll: window.scrollY, hash: location.hash });
  }
  function saveFolds() {
    if (!allowSave) return;
    var ids = [];
    document.querySelectorAll("details[data-ms-fold][open]").forEach(function (d) { ids.push(d.dataset.msFold); });
    document.querySelectorAll(".worked-example[data-ms-fold]").forEach(function (w) {
      var sol = w.querySelector(".sol");
      if (sol && !sol.hidden) ids.push(w.dataset.msFold);
    });
    writeState({ open: ids });
  }
  function applyFolds() {
    if (userTouched) return;
    var open = readState().open || [];
    open.forEach(function (id) {
      var d = document.querySelector('details[data-ms-fold="' + id + '"]');
      if (d) d.open = true;
      var w = document.querySelector('.worked-example[data-ms-fold="' + id + '"]');
      if (!w) return;
      var sol = w.querySelector(".sol");
      var btn = w.querySelector(".show-sol");
      if (sol) sol.hidden = false;
      if (btn) btn.textContent = "Hide solution";
    });
  }
  function hashId() {
    var raw = (location.hash || "").slice(1);
    try { return decodeURIComponent(raw); } catch (e) { return raw; }
  }
  function revealHash() {
    var id = hashId();
    if (!id) return;
    var node = document.getElementById(id);
    if (!node) return;
    var sec = node.closest(".sec");
    if (sec && !sec.classList.contains("open")) {
      var t = sec.querySelector(".sec-toggle");
      if (t) t.click();
      if (!/-(learn|examples|practice)$/.test(id)) history.replaceState(null, "", location.pathname + location.search + "#" + id);
    }
    var toc = document.querySelector(".ms-toc");
    if (toc) {
      toc.classList.remove("is-open");
      var toggle = toc.querySelector(".ms-toc-toggle");
      if (toggle) toggle.setAttribute("aria-expanded", "false");
    }
    node.scrollIntoView({ block: "start", behavior: reduce() ? "auto" : "smooth" });
  }
  function maybeRestore() {
    applyFolds();
    if (scrollDone || userTouched) { allowSave = true; return; }
    var chapter = document.getElementById("chapter");
    var ready = !chapter || !!chapter.querySelector("mjx-container, .worked-example, .ms-widget, .chips") || (chapter.querySelector(".sec") && Date.now() - started > 2200) || Date.now() - started > 4500;
    if (!ready) return;
    scrollDone = true;
    allowSave = true;
    var s = readState();
    if (location.hash && location.hash !== (s.hash || "")) revealHash();
    else if (s.scroll) window.scrollTo(0, s.scroll);
    else if (location.hash) revealHash();
  }

  var toastTimer = 0;
  function toast(msg) {
    var t = document.querySelector(".ms-toast");
    if (!t) {
      t = el("div", "ms-toast");
      t.setAttribute("role", "status");
      document.body.appendChild(t);
    }
    t.textContent = msg;
    t.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { t.hidden = true; }, 1400);
  }
  function copyUrl(id) {
    return location.origin + location.pathname + location.search + "#" + id;
  }
  function copyBtn(id) {
    var b = el("button", "ms-copy", "#");
    b.type = "button";
    b.setAttribute("aria-label", "Copy link");
    b.addEventListener("click", function (e) {
      e.preventDefault();
      e.stopPropagation();
      var finish = function () { toast("Copied"); };
      if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(copyUrl(id)).then(finish, finish);
      else finish();
    });
    return b;
  }
  function place(host, id) {
    if (!host || host.querySelector(".ms-copy")) return;
    host.appendChild(copyBtn(id));
  }
  function plain(el) {
    var t = "";
    el.childNodes.forEach(function (n) {
      if (n.nodeType === 3) t += n.textContent;
      else if (n.nodeType === 1 && !(n.classList && n.classList.contains("ms-copy"))) t += n.textContent;
    });
    return t.replace(/\s+/g, " ").trim();
  }
  function nthId(node, sel, prefix) {
    var sec = node.closest("[data-sec]");
    var scope = sec || document;
    var all = scope.querySelectorAll(sel);
    var i, k = 0;
    for (i = 0; i < all.length; i++) {
      if (all[i].closest(".ms-toc, .ms-search, .ms-ux")) continue;
      k += 1;
      if (all[i] === node) return (sec ? sec.getAttribute("data-sec") : "p") + "-" + prefix + k;
    }
    return prefix;
  }
  function markFold(node, id) {
    if (!node.dataset.msFold) node.dataset.msFold = id;
  }
  function decorate() {
    document.querySelectorAll("#chapter .sec").forEach(function (sec) {
      var id = sec.getAttribute("data-sec");
      if (!id || sec.querySelector(":scope > .ms-copy")) return;
      var b = copyBtn(id + "-learn");
      b.classList.add("ms-copy-sec");
      sec.appendChild(b);
    });
    document.querySelectorAll(".worked-example").forEach(function (node) {
      var id = node.id || nthId(node, ".worked-example", "ex");
      if (!node.id) node.id = id;
      markFold(node, id);
      place(node.querySelector("h2, h3, h4") || node, id);
    });
    document.querySelectorAll(".quick-check").forEach(function (node) {
      var id = node.id || nthId(node, ".quick-check", "qc");
      if (!node.id) node.id = id;
      place(node.querySelector("h2, h3, h4") || node, id);
    });
    document.querySelectorAll(".practice-card").forEach(function (node) {
      var id = node.id || nthId(node, ".practice-card", "pc");
      if (!node.id) node.id = id;
      place(node.querySelector(".pc-title") || node.querySelector("h2, h3, h4") || node, id);
    });
    document.querySelectorAll(".wq").forEach(function (node) {
      var id = node.id || nthId(node, ".wq", "wq");
      if (!node.id) node.id = id;
      place(node.querySelector(".wq-n") || node.querySelector("h2, h3, h4") || node, id);
    });
    document.querySelectorAll("[data-widget]").forEach(function (node) {
      var id = node.id || nthId(node, "[data-widget]", "w");
      if (!node.id) node.id = id;
      var title = node.querySelector(".ms-pf-title, .ms-w-caption, .ms-crv-title");
      if (!title) {
        var head = node.querySelector(".ms-ch6-h");
        var span = head && head.querySelector("span");
        title = span && !span.querySelector("button") ? span : head;
      }
      if (title) place(title, id);
    });
    document.querySelectorAll("#chapter h2, #chapter h3, #chapter h4, #app h2, #app h3, #app h4, #vocab h2, #vocab h3, #out h2, #out h3, #out h4").forEach(function (h) {
      if (h.querySelector(".ms-copy") || h.closest(".ms-toc, .ms-search, .ms-ux, .quick-check, .worked-example, .practice-card, .wq, [data-widget]")) return;
      var id = h.id || nthId(h, "h2, h3, h4", "h");
      if (!h.id) h.id = id;
      place(h, h.id);
    });
    document.querySelectorAll("details").forEach(function (d) {
      if (d.closest(".ms-toc, .ms-search")) return;
      markFold(d, d.dataset.msFold || nthId(d, "details", "d"));
    });
  }

  function tocItems() {
    var out = [];
    var chapter = document.getElementById("chapter");
    if (!chapter) return out;
    chapter.querySelectorAll(".sec").forEach(function (sec) {
      var id = sec.getAttribute("data-sec");
      var title = sec.querySelector(".sec-title");
      if (!id || !title) return;
      out.push({ id: id + "-learn", text: plain(title), kind: "sec", sec: id });
      sec.querySelectorAll("h2, h3, h4").forEach(function (h) {
        if (!h.id) return;
        out.push({ id: h.id, text: plain(h), kind: "h", sec: id });
      });
    });
    return out;
  }
  function tocCollapsed() {
    try { return localStorage.getItem("ms-toc") === "0"; } catch (e) { return false; }
  }
  function applyToc(nav) {
    if (!nav) return;
    var collapsed = tocCollapsed();
    nav.classList.toggle("is-collapsed", collapsed);
    var hide = nav.querySelector(".ms-toc-hide");
    var show = nav.querySelector(".ms-toc-show");
    if (hide) hide.setAttribute("aria-expanded", collapsed ? "false" : "true");
    if (show) show.setAttribute("aria-expanded", collapsed ? "false" : "true");
  }
  var shownSec = "";
  function paintSubs() {
    var open = document.querySelector("#chapter .sec.open");
    var sec = open ? (open.getAttribute("data-sec") || "") : "";
    if (sec === shownSec) return;
    shownSec = sec;
    document.querySelectorAll(".ms-toc a.ms-toc-h").forEach(function (a) {
      a.classList.toggle("is-on", !!sec && a.dataset.tocSec === sec);
    });
  }
  function toggleToc(moveFocus) {
    if (document.querySelector('[data-present="1"]')) return;
    var nav = document.querySelector(".ms-toc");
    if (!nav) return;
    var collapsed = !nav.classList.contains("is-collapsed");
    try { localStorage.setItem("ms-toc", collapsed ? "0" : "1"); } catch (e) {}
    applyToc(nav);
    if (!moveFocus) return;
    var btn = nav.querySelector(collapsed ? ".ms-toc-show" : ".ms-toc-hide");
    if (btn) btn.focus();
  }
  function buildToc() {
    var chapter = document.getElementById("chapter");
    var main = document.querySelector("main");
    if (!chapter || !main) return;
    var items = tocItems();
    var secs = chapter.querySelectorAll(".sec").length;
    var key = items.map(function (it) { return it.id; }).join("|");
    if (secs < 2 && items.length < 3) {
      var old = document.querySelector(".ms-toc");
      if (old) old.remove();
      lastToc = "";
      return;
    }
    if (key === lastToc && document.querySelector(".ms-toc")) {
      applyToc(document.querySelector(".ms-toc"));
      shownSec = "";
      paintSubs();
      return;
    }
    lastToc = key;
    var nav = document.querySelector(".ms-toc");
    if (!nav) {
      nav = el("nav", "ms-toc");
      nav.setAttribute("aria-label", "On this page");
      var hide = el("button", "ms-toc-hide", "\u2039");
      hide.type = "button";
      hide.setAttribute("aria-label", "Hide contents");
      hide.setAttribute("aria-controls", "ms-toc-list");
      hide.addEventListener("click", function () { toggleToc(true); });
      var show = el("button", "ms-toc-show", "\u2630");
      show.type = "button";
      show.setAttribute("aria-label", "Show contents");
      show.setAttribute("aria-controls", "ms-toc-list");
      show.addEventListener("click", function () { toggleToc(true); });
      var toggle = el("button", "ms-toc-toggle", "On this page");
      toggle.type = "button";
      toggle.setAttribute("aria-expanded", "false");
      toggle.setAttribute("aria-controls", "ms-toc-list");
      toggle.addEventListener("click", function () {
        var open = nav.classList.toggle("is-open");
        toggle.setAttribute("aria-expanded", open ? "true" : "false");
      });
      nav.appendChild(hide);
      nav.appendChild(show);
      nav.appendChild(toggle);
      nav.appendChild(el("div", "ms-toc-list"));
      nav.querySelector(".ms-toc-list").id = "ms-toc-list";
      nav.addEventListener("click", function (e) {
        if (!e.target.closest("a")) return;
        nav.classList.remove("is-open");
        toggle.setAttribute("aria-expanded", "false");
      });
    }
    var list = nav.querySelector(".ms-toc-list");
    while (list.firstChild) list.removeChild(list.firstChild);
    items.forEach(function (it) {
      var a = el("a", it.kind === "h" ? "ms-toc-h" : "", it.text);
      a.href = "#" + it.id;
      a.dataset.toc = it.id;
      a.dataset.tocSec = it.sec;
      list.appendChild(a);
    });
    var page = document.querySelector(".ms-page");
    if (!page) {
      page = el("div", "ms-page");
      chapter.parentNode.insertBefore(page, chapter);
      page.appendChild(nav);
      page.appendChild(chapter);
    } else if (nav.parentNode !== page) page.insertBefore(nav, page.firstChild);
    applyToc(nav);
    shownSec = "";
    paintSubs();
    spy(items);
  }
  var spyObs = null;
  function spy(items) {
    if (spyObs) spyObs.disconnect();
    if (!items.length) return;
    spyObs = new IntersectionObserver(function (entries) {
      var current = "";
      entries.forEach(function (en) { if (en.isIntersecting) current = en.target.id; });
      if (!current) return;
      document.querySelectorAll(".ms-toc a").forEach(function (a) {
        var on = a.dataset.toc === current;
        if (on) a.setAttribute("aria-current", "true");
        else a.removeAttribute("aria-current");
      });
    }, { rootMargin: "-20% 0px -70% 0px", threshold: [0, 1] });
    items.forEach(function (it) {
      var n = document.getElementById(it.id);
      if (n) spyObs.observe(n);
    });
  }

  function loadTopics() {
    if (topics) return Promise.resolve(topics);
    if (searchData) { topics = searchData.topics || []; return Promise.resolve(topics); }
    return fetch("/assets/search-index.json").then(function (r) { return r.json(); }).then(function (j) {
      searchData = j || { topics: [], terms: [] };
      topics = searchData.topics || [];
      return topics;
    }).catch(function () { topics = []; return topics; });
  }
  function currentTopicId() {
    var open = document.querySelector("#chapter .sec.open");
    if (open) return open.getAttribute("data-sec") || "";
    var hash = hashId().replace(/-(learn|examples|practice)$/, "");
    if (hash && document.querySelector('#chapter .sec[data-sec="' + hash + '"]')) return hash;
    var first = document.querySelector("#chapter .sec");
    return first ? first.getAttribute("data-sec") || "" : "";
  }
  var navToken = 0;
  function buildTopicNav() {
    var chapter = document.getElementById("chapter");
    if (!chapter) return;
    var token = ++navToken;
    loadTopics().then(function (list) {
      if (token !== navToken) return;
      var course = new URLSearchParams(location.search).get("c") || "";
      var rows = list.filter(function (t) { return !course || t.course === course; });
      var id = currentTopicId();
      var i = -1;
      rows.forEach(function (t, n) { if (t.id === id) i = n; });
      var prev = i > 0 ? rows[i - 1] : null;
      var next = i >= 0 && i < rows.length - 1 ? rows[i + 1] : null;
      var key = (prev && prev.id) + ">" + id + ">" + (next && next.id);
      if (key === lastNav && document.querySelector(".ms-topic-nav")) return;
      lastNav = key;
      var nav = document.querySelector(".ms-topic-nav");
      if (!nav) nav = el("nav", "ms-topic-nav");
      nav.setAttribute("aria-label", "Topics");
      while (nav.firstChild) nav.removeChild(nav.firstChild);
      function item(topic, dir) {
        if (!topic) return;
        var a = el("a", "ms-topic-" + dir, (dir === "prev" ? "Previous " : "Next ") + (topic.num ? topic.num + " " : "") + topic.title);
        a.href = topic.href;
        nav.appendChild(a);
      }
      item(prev, "prev");
      item(next, "next");
      var page = document.querySelector(".ms-page") || chapter.parentNode;
      if (nav.parentNode !== page) page.appendChild(nav);
    });
  }

  function excerpt(s) {
    var raw = String(s || "").replace(/<[^>]*>/g, " ");
    var head = raw.split(/\\\(|\\\[|\$\$/)[0].replace(/\\[a-zA-Z]+/g, " ").replace(/[{}]/g, " ").replace(/\s+/g, " ").trim();
    var t = head.length >= 24 ? head : raw.replace(/\\\(|\\\)|\\\[|\\\]|\$\$/g, " ").replace(/\\[a-zA-Z]+/g, " ").replace(/[{}]/g, " ").replace(/\s+/g, " ").trim();
    if (t.length > 88) t = t.slice(0, 88).replace(/\s+\S*$/, "").replace(/[.,;:]+$/, "") + "\u2026";
    return t;
  }
  function bootSearch(panel, input, out, openBtn) {
    function hits() { return [...out.querySelectorAll("a")]; }
    function render(q) {
      while (out.firstChild) out.removeChild(out.firstChild);
      var query = String(q || "").trim().toLowerCase();
      if (!searchData || query.length < 2) return;
      var n = 0;
      (searchData.topics || []).forEach(function (t) {
        if (n >= 8) return;
        var hay = (t.num + " " + t.title + " " + t.chapter + " " + t.id).toLowerCase();
        if (hay.indexOf(query) < 0) return;
        n += 1;
        var a = el("a", "ms-hit");
        a.href = t.href;
        a.appendChild(el("span", "ms-hit-title", (t.num ? t.num + " " : "") + t.title));
        a.appendChild(el("span", "ms-hit-meta", t.chapter || "Topic"));
        out.appendChild(a);
      });
      (searchData.terms || []).forEach(function (t) {
        if (n >= 16) return;
        if (!t.term || String(t.term).toLowerCase().indexOf(query) < 0) return;
        n += 1;
        var a = el("a", "ms-hit");
        a.href = t.href || ("/vocabulary.html#" + encodeURIComponent(t.id || ""));
        if (t.id) a.setAttribute("data-term", t.id);
        a.appendChild(el("strong", "ms-hit-title", t.term));
        var snip = excerpt(t.def);
        if (snip) a.appendChild(el("span", "ms-hit-snip", snip));
        a.appendChild(el("span", "ms-hit-meta", "Glossary"));
        out.appendChild(a);
      });
      if (!n) out.appendChild(el("p", "ms-none", "No matches"));
    }
    function ensure() {
      return loadTopics().then(function () { return searchData; });
    }
    function closeSearch() {
      panel.hidden = true;
      openBtn.setAttribute("aria-expanded", "false");
      openBtn.focus();
    }
    openBtn.addEventListener("click", function () {
      var show = panel.hidden;
      panel.hidden = !show;
      openBtn.setAttribute("aria-expanded", show ? "true" : "false");
      if (show) ensure().then(function () { input.focus(); render(input.value); });
    });
    input.addEventListener("input", function () { ensure().then(function () { render(input.value); }); });
    panel.addEventListener("keydown", function (e) {
      var list = hits();
      var i = list.indexOf(document.activeElement);
      if (e.key === "ArrowDown" && list.length) {
        e.preventDefault();
        (list[i + 1] || list[0]).focus();
      } else if (e.key === "ArrowUp" && list.length) {
        e.preventDefault();
        if (i <= 0) input.focus();
        else list[i - 1].focus();
      } else if (e.key === "Enter" && i < 0 && list.length) {
        e.preventDefault();
        list[0].click();
      }
    });
    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape" && !panel.hidden) closeSearch();
    });
  }

  function paintOffline() {
    var badge = document.querySelector(".ms-offline");
    if (!badge) return;
    var on = !!(navigator.serviceWorker && navigator.serviceWorker.controller);
    badge.hidden = !on;
  }
  function warm() {
    if (warms >= 2 || !window.caches || !navigator.onLine) return;
    warms += 1;
    fetch("/assets/cache-version.js", { cache: "no-store" }).then(function (r) { return r.text(); }).then(function (t) {
      var m = /MS_CACHE="([^"]+)"/.exec(t || "");
      if (!m) return;
      return caches.open(m[1]).then(function (cache) {
        var urls = [location.href];
        var jobs = [];
        var seen = {};
        performance.getEntriesByType("resource").forEach(function (e) {
          if (String(e.name).indexOf(location.origin) === 0) urls.push(e.name);
        });
        urls.forEach(function (u) {
          if (seen[u] || /\/sw\.js(?:\?|$)/.test(u) || /cache-version\.js/.test(u)) return;
          seen[u] = 1;
          jobs.push(cache.add(u).catch(function () {}));
        });
        return Promise.all(jobs).then(function () { root.setAttribute("data-ms-warm", "1"); });
      });
    }).catch(function () {});
  }
  function revealForPrint() {
    var saved = [];
    document.querySelectorAll(".sec-body[hidden], [role=tabpanel][hidden], .sol[hidden]").forEach(function (n) {
      saved.push(n);
      n.hidden = false;
    });
    var details = [];
    document.querySelectorAll("details:not([open])").forEach(function (d) {
      details.push(d);
      d.open = true;
    });
    return { saved: saved, details: details };
  }
  function restoreAfterPrint(state) {
    if (!state) return;
    state.saved.forEach(function (n) { n.hidden = true; });
    state.details.forEach(function (d) { d.open = false; });
  }
  var printState = null;
  function typesetForPrint() {
    var MJ = window.MathJax;
    printState = revealForPrint();
    if (!MJ) return;
    try {
      if (MJ.typeset) MJ.typeset();
    } catch (e) {
      if (MJ.startup && MJ.startup.promise && MJ.typesetPromise) {
        MJ.startup.promise = MJ.startup.promise.then(function () { return MJ.typesetPromise(); }).catch(function () {});
      }
    }
  }
  function armPrint() {
    window.addEventListener("beforeprint", typesetForPrint);
    window.addEventListener("afterprint", function () {
      restoreAfterPrint(printState);
      printState = null;
    });
    if (!window.matchMedia) return;
    var mq = matchMedia("print");
    var onMq = function (e) {
      if (e.matches) typesetForPrint();
      else { restoreAfterPrint(printState); printState = null; }
    };
    if (mq.addEventListener) mq.addEventListener("change", onMq);
  }
  function registerSW() {
    if (!("serviceWorker" in navigator)) return;
    if (location.protocol !== "http:" && location.protocol !== "https:") return;
    navigator.serviceWorker.register("/sw.js", { scope: "/", updateViaCache: "none" }).then(function () { paintOffline(); }).catch(function () {});
    navigator.serviceWorker.addEventListener("controllerchange", paintOffline);
    navigator.serviceWorker.ready.then(function () { paintOffline(); warm(); });
  }

  var lastBackY = 0;
  var backIdle = 0;
  var backFade = 0;
  function hideBack(back, delay) {
    clearTimeout(backIdle);
    var fade = reduce() ? 0 : 280;
    backIdle = setTimeout(function () {
      back.classList.remove("is-on");
      clearTimeout(backFade);
      backFade = setTimeout(function () {
        if (!back.classList.contains("is-on")) back.hidden = true;
      }, fade);
    }, delay);
  }
  function placeBack(fromScroll) {
    var back = document.querySelector(".ms-back");
    if (!back) return;
    var y = window.scrollY;
    var present = !!document.querySelector('[data-present="1"]');
    var narrow = window.matchMedia("(max-width: 600px)").matches;
    var past = !present && y > window.innerHeight * 0.9;
    if (!past) {
      clearTimeout(backIdle);
      clearTimeout(backFade);
      back.classList.remove("is-on");
      back.hidden = true;
      lastBackY = y;
      return;
    }
    if (!narrow) {
      clearTimeout(backIdle);
      clearTimeout(backFade);
      back.classList.remove("is-on");
      back.hidden = false;
      lastBackY = y;
      return;
    }
    if (!fromScroll) {
      lastBackY = y;
      return;
    }
    var dy = y - lastBackY;
    if (dy < -4) {
      clearTimeout(backFade);
      back.hidden = false;
      back.classList.add("is-on");
      hideBack(back, 1500);
    } else if (dy > 4) hideBack(back, 0);
    lastBackY = y;
  }

  var refreshTimer = 0;
  var warms = 0;
  function refresh() {
    decorate();
    buildToc();
    buildTopicNav();
    maybeRestore();
    placeBack();
  }

  function boot() {
    var host = document.querySelector("header") || document.body;
    var bar = el("div", "ms-ux");
    var searchBtn = el("button", "ms-search-open", "Search");
    searchBtn.type = "button";
    searchBtn.setAttribute("aria-expanded", "false");
    searchBtn.setAttribute("aria-controls", "ms-search");
    var theme = el("div", "ms-theme");
    theme.setAttribute("role", "group");
    theme.setAttribute("aria-label", "Theme");
    ["light", "dark", "auto"].forEach(function (mode) {
      var b = el("button", "", mode.charAt(0).toUpperCase() + mode.slice(1));
      b.type = "button";
      b.setAttribute("data-theme", mode);
      b.setAttribute("aria-pressed", root.getAttribute("data-theme") === mode ? "true" : "false");
      theme.appendChild(b);
    });
    theme.addEventListener("click", function (e) {
      var b = e.target.closest("button");
      if (!b) return;
      var mode = b.getAttribute("data-theme");
      applyTheme(mode);
      try { localStorage.setItem(THEME_KEY, mode); } catch (err) {}
      theme.querySelectorAll("button").forEach(function (n) {
        n.setAttribute("aria-pressed", n === b ? "true" : "false");
      });
    });
    var badge = el("span", "ms-offline", "Available offline");
    badge.hidden = true;
    bar.appendChild(searchBtn);
    bar.appendChild(theme);
    bar.appendChild(badge);
    var panel = el("div", "ms-search");
    panel.id = "ms-search";
    panel.hidden = true;
    var input = document.createElement("input");
    input.type = "search";
    input.setAttribute("aria-label", "Search topics and terms");
    input.placeholder = "Search topics and terms";
    var results = el("div", "ms-results");
    panel.appendChild(input);
    panel.appendChild(results);
    host.appendChild(bar);
    host.appendChild(panel);
    bootSearch(panel, input, results, searchBtn);
    var back = el("button", "ms-back", "\u2191");
    back.type = "button";
    back.hidden = true;
    back.setAttribute("aria-label", "Back to top");
    back.addEventListener("click", function () {
      window.scrollTo({ top: 0, behavior: reduce() ? "auto" : "smooth" });
    });
    document.body.appendChild(back);
    window.addEventListener("scroll", function () {
      placeBack(true);
      clearTimeout(refreshTimer);
      refreshTimer = setTimeout(saveScroll, 200);
    }, { passive: true });
    window.addEventListener("resize", placeBack);
    window.addEventListener("pagehide", function () { saveScroll(); saveFolds(); });
    document.addEventListener("pointerdown", function () { userTouched = true; }, { capture: true, once: true });
    document.addEventListener("keydown", function () { userTouched = true; }, { capture: true, once: true });
    document.addEventListener("keydown", function (e) {
      if (e.key !== "t" && e.key !== "T") return;
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      var node = e.target;
      var tag = node && node.tagName;
      if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT" || (node && node.isContentEditable)) return;
      if (window.matchMedia("(max-width: 800px)").matches) return;
      e.preventDefault();
      toggleToc(false);
    });
    document.addEventListener("toggle", function (e) {
      if (e.target && e.target.tagName === "DETAILS") saveFolds();
    }, true);
    document.addEventListener("click", function (e) {
      var b = e.target.closest && e.target.closest(".show-sol, .sec-toggle");
      if (!b) return;
      setTimeout(function () { saveFolds(); lastNav = ""; buildTopicNav(); paintSubs(); }, 0);
    });
    window.addEventListener("hashchange", function () {
      var id = hashId();
      var node = id && document.getElementById(id);
      if (!node) return;
      var sec = node.closest(".sec");
      if (sec && !sec.classList.contains("open")) {
        var t = sec.querySelector(".sec-toggle");
        if (t) t.click();
        if (!/-(learn|examples|practice)$/.test(id)) history.replaceState(null, "", location.pathname + location.search + "#" + id);
      }
    });
    window.addEventListener("online", paintOffline);
    window.addEventListener("offline", paintOffline);
    registerSW();
    armPrint();
    refresh();
    var obs = new MutationObserver(function (records) {
      var i, r, keep = false;
      for (i = 0; i < records.length; i++) {
        r = records[i];
        if (r.target && r.target.closest && r.target.closest("[data-widget], mjx-container, mjx-assistive-mml")) continue;
        keep = true;
        break;
      }
      if (!keep) return;
      clearTimeout(refreshTimer);
      refreshTimer = setTimeout(refresh, 120);
    });
    obs.observe(document.getElementById("chapter") || document.getElementById("app") || document.getElementById("vocab") || document.getElementById("out") || document.querySelector("main") || document.body, { childList: true, subtree: true });
    window.addEventListener("load", function () { setTimeout(warm, 1500); });
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot);
  else boot();
})();
