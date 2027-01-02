(function () {
  "use strict";

  if (window.mmmmh2oRouter) return;

  var currentScript = document.currentScript || document.querySelector('script[src*="app-router.js"]');
  var siteRoot = location.origin + "/";
  if (currentScript && currentScript.src) {
    siteRoot = currentScript.src.replace(/assets\/js\/app-router\.js(?:\?.*)?$/, "");
  }

  var scriptPromises = Object.create(null);
  var pageCache = new Map();
  var MAX_CACHE = 12;
  var scrollPositions = new Map();
  var navSeq = 0;
  var activeController = null;
  var initialized = false;
  var lastRenderedUrl = location.href;

  function prefersReducedMotion() {
    return window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  }

  function apiFor(name) {
    switch (name) {
      case "theme.js": return window.mmmmh2oTheme;
      case "lang-suggest.js": return window.mmmmh2oLangSuggest;
      case "unified-search.js": return window.mmmmh2oSearch;
      case "reading.js": return window.mmmmh2oReading;
      case "projects-index.js": return window.mmmmh2oProjectsIndex;
      case "script.js": return window.mmmmh2oHome;
      default: return null;
    }
  }

  function ensureScript(name) {
    if (apiFor(name)) return Promise.resolve(apiFor(name));
    if (scriptPromises[name]) return scriptPromises[name];
    scriptPromises[name] = new Promise(function (resolve) {
      var script = document.createElement("script");
      script.src = siteRoot + "assets/js/" + name;
      script.async = true;
      script.onload = function () { resolve(apiFor(name)); };
      script.onerror = function () { delete scriptPromises[name]; resolve(null); };
      document.head.appendChild(script);
    });
    return scriptPromises[name];
  }

  function ensureForDocument(doc) {
    var names = [];
    if (!window.mmmmh2oTheme) names.push("theme.js");
    if (!window.mmmmh2oLangSuggest) names.push("lang-suggest.js");
    if (doc.querySelector("[data-unified-search]") && !window.mmmmh2oSearch) names.push("unified-search.js");
    if ((doc.querySelector(".post-content") || doc.querySelector(".toc")) && !window.mmmmh2oReading) names.push("reading.js");
    if (doc.querySelector("[data-projects-index]") && !window.mmmmh2oProjectsIndex) names.push("projects-index.js");
    if ((doc.querySelector("[data-page]") || doc.querySelector("[data-filter-item]") || doc.querySelector("[data-sidebar]") || doc.querySelector("[data-select]")) && !window.mmmmh2oHome) names.push("script.js");
    return Promise.all(names.map(ensureScript));
  }

  function stylesheetUrls(doc, baseUrl) {
    var urls = [];
    var links = doc.querySelectorAll('link[rel~="stylesheet"]');
    for (var i = 0; i < links.length; i++) {
      var href = links[i].getAttribute("href");
      if (!href) continue;
      try {
        var url = new URL(href, baseUrl);
        if (url.origin === location.origin) urls.push(url.href);
      } catch (error) {}
    }
    return urls;
  }

  function absolutizeHeadUrls() {
    var links = document.head.querySelectorAll("link[href]");
    for (var i = 0; i < links.length; i++) {
      var link = links[i];
      var abs = link.href;
      if (!abs) continue;
      if (link.rel && /(^|\s)stylesheet(\s|$)/.test(link.rel)) {
        link.dataset.spaHref = abs;
        if (link.sheet) link.dataset.loaded = "1";
      }
      if (link.getAttribute("href") !== abs) link.setAttribute("href", abs);
    }
    var scripts = document.head.querySelectorAll("script[src]");
    for (var j = 0; j < scripts.length; j++) {
      var script = scripts[j];
      if (script.src && script.getAttribute("src") !== script.src) script.setAttribute("src", script.src);
    }
  }

  function ensureStylesheet(href) {
    return new Promise(function (resolve) {
      var links = document.querySelectorAll('link[rel~="stylesheet"]');
      var existing = null;
      for (var i = 0; i < links.length; i++) {
        if ((links[i].dataset.spaHref || links[i].href) === href) { existing = links[i]; break; }
      }
      if (existing) {
        if (existing.dataset.loaded === "1" || existing.sheet) {
          existing.dataset.loaded = "1";
          resolve(existing);
          return;
        }
        var doneExisting = function () { existing.dataset.loaded = "1"; resolve(existing); };
        existing.addEventListener("load", doneExisting, { once: true });
        existing.addEventListener("error", doneExisting, { once: true });
        return;
      }
      var link = document.createElement("link");
      link.rel = "stylesheet";
      link.href = href;
      link.dataset.spaHref = href;
      link.media = "not all";
      link.dataset.spaStylesheet = "1";
      var done = function () {
        if (link.dataset.loaded === "1") return;
        link.dataset.loaded = "1";
        resolve(link);
      };
      link.addEventListener("load", done, { once: true });
      link.addEventListener("error", done, { once: true });
      document.head.appendChild(link);
      setTimeout(done, 3000);
    });
  }

  function prepareStylesheets(doc, targetUrl) {
    var urls = stylesheetUrls(doc, targetUrl);
    return Promise.all(urls.map(ensureStylesheet)).then(function () { return urls; });
  }

  function activateStylesheets(urls) {
    var links = document.querySelectorAll('link[rel~="stylesheet"]');
    for (var i = 0; i < links.length; i++) {
      var link = links[i];
      var active = urls.indexOf(link.dataset.spaHref || link.href) !== -1;
      if (active) {
        link.media = "all";
        link.disabled = false;
      } else {
        link.disabled = true;
        link.media = "not all";
      }
    }
  }

  function fetchPage(url) {
    var key = url.pathname + url.search;
    if (pageCache.has(key)) return Promise.resolve(pageCache.get(key));
    if (activeController) activeController.abort();
    activeController = new AbortController();
    var controller = activeController;
    return fetch(url.href, {
      credentials: "same-origin",
      headers: { "Accept": "text/html" },
      signal: controller.signal
    }).then(function (response) {
      if (!response.ok) {
        var contentType = response.headers.get("content-type") || "";
        if (response.status === 404 && contentType.indexOf("text/html") !== -1) {
          return response.text();
        }
        throw new Error("HTTP " + response.status);
      }
      return response.text();
    }).then(function (html) {
      pageCache.set(key, html);
      if (pageCache.size > MAX_CACHE) {
        var firstKey = pageCache.keys().next().value;
        pageCache.delete(firstKey);
      }
      return html;
    });
  }

  function parsePage(html) {
    var doc = new DOMParser().parseFromString(html, "text/html");
    if (!doc.querySelector("main")) throw new Error("Missing main content");
    return doc;
  }

  function metaKeyOf(meta) {
    return meta.getAttribute("property") || meta.getAttribute("name") || "";
  }

  function resolveUrl(value, baseUrl) {
    if (!value) return value;
    try { return new URL(value, baseUrl || location.href).href; } catch (error) { return value; }
  }

  function syncMeta(newDoc, targetUrl) {
    document.title = newDoc.title;

    var newHtml = newDoc.documentElement;
    if (newHtml.lang) document.documentElement.lang = newHtml.lang;
    if (newHtml.getAttribute("dir")) document.documentElement.setAttribute("dir", newHtml.getAttribute("dir"));
    else document.documentElement.removeAttribute("dir");

    var keys = [
      "description", "author", "robots",
      "og:title", "og:description", "og:type", "og:url", "og:image",
      "og:image:type", "og:image:width", "og:image:height", "og:image:alt",
      "og:locale", "og:site_name",
      "article:section", "article:published_time", "article:modified_time",
      "twitter:card", "twitter:title", "twitter:description", "twitter:image", "twitter:image:alt"
    ];
    for (var i = 0; i < keys.length; i++) {
      var key = keys[i];
      var source = null;
      var newMetas = newDoc.head.querySelectorAll("meta");
      for (var j = 0; j < newMetas.length; j++) {
        if (metaKeyOf(newMetas[j]) === key) { source = newMetas[j]; break; }
      }
      var liveMetas = document.head.querySelectorAll("meta");
      for (var k = liveMetas.length - 1; k >= 0; k--) {
        if (metaKeyOf(liveMetas[k]) === key) liveMetas[k].remove();
      }
      if (source) {
        var clone = source.cloneNode(true);
        if (key === "og:url" || key === "og:image" || key === "twitter:image") {
          clone.setAttribute("content", resolveUrl(clone.getAttribute("content"), targetUrl));
        }
        document.head.appendChild(clone);
      }
    }

    var canonical = newDoc.head.querySelector('link[rel="canonical"]');
    var liveCanonical = document.head.querySelector('link[rel="canonical"]');
    if (canonical && liveCanonical) {
      liveCanonical.setAttribute("href", resolveUrl(canonical.getAttribute("href") || "", targetUrl));
    } else if (canonical) {
      var canonicalClone = canonical.cloneNode(true);
      canonicalClone.setAttribute("href", resolveUrl(canonical.getAttribute("href") || "", targetUrl));
      document.head.appendChild(canonicalClone);
    } else if (liveCanonical) {
      liveCanonical.remove();
    }

    var liveAlternates = document.head.querySelectorAll('link[rel="alternate"][hreflang]');
    for (var a = 0; a < liveAlternates.length; a++) liveAlternates[a].remove();
    var newAlternates = newDoc.head.querySelectorAll('link[rel="alternate"][hreflang]');
    for (var b = 0; b < newAlternates.length; b++) {
      var alternateClone = newAlternates[b].cloneNode(true);
      alternateClone.setAttribute("href", resolveUrl(alternateClone.getAttribute("href") || "", targetUrl));
      document.head.appendChild(alternateClone);
    }

    var liveJsonLd = document.head.querySelectorAll('script[type="application/ld+json"]');
    for (var s = 0; s < liveJsonLd.length; s++) liveJsonLd[s].remove();
    var newJsonLd = newDoc.head.querySelectorAll('script[type="application/ld+json"]');
    for (var t = 0; t < newJsonLd.length; t++) document.head.appendChild(newJsonLd[t].cloneNode(true));
  }

  function syncSkipLink(newDoc) {
    var live = document.querySelector(".skip-link");
    var incoming = newDoc.querySelector(".skip-link");
    if (!live && incoming) {
      live = incoming.cloneNode(true);
      var header = document.querySelector("header.site-header");
      if (header && header.parentNode) header.parentNode.insertBefore(live, header);
      else document.body.insertBefore(live, document.body.firstChild);
    } else if (live) {
      if (incoming) {
        live.setAttribute("href", incoming.getAttribute("href") || "#main-content");
        live.innerHTML = incoming.innerHTML;
      } else if (!live.textContent.trim()) {
        var isEn = (document.documentElement.lang || "").toLowerCase().indexOf("en") === 0;
        live.textContent = isEn ? "Skip to main content" : "跳到主要内容";
      }
    }
  }

  function syncTopLink(newDoc) {
    var live = document.querySelector(".top-link, #top-link");
    var incoming = newDoc.querySelector(".top-link, #top-link");
    if (live && incoming) {
      var attrs = ["aria-label", "title", "accesskey"];
      for (var i = 0; i < attrs.length; i++) {
        var value = incoming.getAttribute(attrs[i]);
        if (value !== null) live.setAttribute(attrs[i], value);
      }
      live.innerHTML = incoming.innerHTML;
    }
  }

  function replaceShell(newDoc, targetUrl) {
    var newHeader = newDoc.querySelector("header.site-header");
    var liveHeader = document.querySelector("header.site-header");
    if (liveHeader && newHeader) {
      liveHeader.className = newHeader.className;
      liveHeader.innerHTML = newHeader.innerHTML;
    }

    syncSkipLink(newDoc);

    var newMain = newDoc.querySelector("main");
    var liveMain = document.querySelector("main");
    if (liveMain && newMain) {
      liveMain.className = newMain.className;
      liveMain.setAttribute("id", "main-content");
      liveMain.setAttribute("tabindex", "-1");
      liveMain.innerHTML = newMain.innerHTML;
    }

    var newFooter = newDoc.querySelector("footer.footer");
    var liveFooter = document.querySelector("footer.footer");
    if (liveFooter && newFooter) {
      liveFooter.className = newFooter.className;
      liveFooter.innerHTML = newFooter.innerHTML;
    }

    syncTopLink(newDoc);

    document.body.className = newDoc.body.className;
    if (newDoc.body.id) document.body.id = newDoc.body.id;
    syncMeta(newDoc, targetUrl);
  }

  function isHomeTabHash(hash) {
    return hash === "#about" || hash === "#portfolio" || hash === "#contact";
  }

  function scrollToHash(hash, smooth) {
    var behavior = smooth && !prefersReducedMotion() ? "smooth" : "auto";
    var raw = String(hash || "").replace(/^#/, "");
    var id = raw;
    try { id = decodeURIComponent(raw); } catch (error) {}
    if (!id || id === "top") {
      window.scrollTo({ top: 0, behavior: behavior });
      return;
    }
    var element = document.getElementById(id);
    if (element) {
      if (behavior === "smooth") element.scrollIntoView({ behavior: "smooth", block: "start" });
      else element.scrollIntoView({ block: "start" });
    } else {
      window.scrollTo({ top: 0, behavior: behavior });
    }
  }

  function applySwap(newDoc, targetUrl, opts) {
    if (window.mmmmh2oReading && window.mmmmh2oReading.destroy) window.mmmmh2oReading.destroy();
    if (window.mmmmh2oProjectsIndex && window.mmmmh2oProjectsIndex.destroy) window.mmmmh2oProjectsIndex.destroy();
    if (window.mmmmh2oHome && window.mmmmh2oHome.destroy) window.mmmmh2oHome.destroy();

    replaceShell(newDoc, targetUrl);
    activateStylesheets(opts.stylesheets || stylesheetUrls(newDoc, targetUrl));

    if (window.mmmmh2oTheme) window.mmmmh2oTheme.init();
    if (window.mmmmh2oHome) window.mmmmh2oHome.init();
    if (window.mmmmh2oSearch) window.mmmmh2oSearch.refresh();
    if (window.mmmmh2oReading) window.mmmmh2oReading.init();
    if (window.mmmmh2oProjectsIndex) window.mmmmh2oProjectsIndex.init();
    if (window.mmmmh2oLangSuggest) window.mmmmh2oLangSuggest.refresh();

    if (opts && opts.popstate && typeof opts.restoreScroll === "number") {
      window.scrollTo(0, opts.restoreScroll);
    } else if (targetUrl.hash) {
      if (isHomeTabHash(targetUrl.hash)) window.scrollTo(0, 0);
      else scrollToHash(targetUrl.hash, false);
    } else {
      window.scrollTo(0, 0);
    }

    updateTopLinks();
  }

  function focusMain() {
    var main = document.querySelector("main");
    if (!main) return;
    if (!main.hasAttribute("tabindex")) main.setAttribute("tabindex", "-1");
    try {
      main.focus({ preventScroll: true });
    } catch (error) {
      try { main.focus(); } catch (e) {}
    }
  }

  function scrollKey(url) {
    var u = url instanceof URL ? url : new URL(url, location.href);
    return u.pathname + u.search + u.hash;
  }

  function saveScroll(url) {
    var target = url || location.href;
    scrollPositions.set(scrollKey(target), window.scrollY);
    try {
      if (history.replaceState) {
        history.replaceState(Object.assign({}, history.state || {}, { mmmmh2o: true, scrollY: window.scrollY }), "");
      }
    } catch (error) {}
  }

  function isHtmlLink(url) {
    if (url.protocol !== "http:" && url.protocol !== "https:") return false;
    var last = url.pathname.split("/").pop() || "";
    if (!last) return true;
    if (!/\.[a-z0-9]{1,8}$/i.test(last)) return true;
    return /\.html?$/i.test(last);
  }

  function navigate(url, opts) {
    opts = opts || {};
    var target = new URL(url, location.href);
    if (target.origin !== location.origin) return;
    var seq = ++navSeq;

    fetchPage(target).then(function (html) {
      if (seq !== navSeq) return;
      var newDoc = parsePage(html);
      return Promise.all([prepareStylesheets(newDoc, target), ensureForDocument(newDoc)]).then(function (results) {
        if (seq !== navSeq) return;
        var stylesheets = results[0];
        if (opts.push) {
          saveScroll(lastRenderedUrl);
          try {
            history.pushState({ mmmmh2o: true, scrollY: 0 }, "", target.href);
          } catch (error) {}
        }
        lastRenderedUrl = target.href;
        var swapOpts = Object.assign({}, opts, { stylesheets: stylesheets });
        var apply = function () { applySwap(newDoc, target, swapOpts); };

        if (!prefersReducedMotion() && typeof document.startViewTransition === "function") {
          var transition;
          try {
            transition = document.startViewTransition(apply);
          } catch (error) {
            apply();
            focusMain();
            return;
          }
          return Promise.resolve(transition.finished).catch(function () {}).then(function () {
            if (seq !== navSeq) return;
            updateTopLinks();
            focusMain();
          });
        }
        apply();
        updateTopLinks();
        focusMain();
      });
    }).catch(function (error) {
      if (seq !== navSeq) return;
      if (error && error.name === "AbortError") return;
      window.location.href = target.href;
    });
  }

  function onDocumentClick(event) {
    if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    var target = event.target;
    var anchor = target && target.closest ? target.closest("a[href]") : null;
    if (!anchor) return;
    if (anchor.target && anchor.target !== "_self") return;
    if (anchor.hasAttribute("download")) return;
    if (anchor.hasAttribute("data-no-spa") || anchor.closest("[data-no-spa]")) return;
    if (anchor.matches("[data-nav-link]")) return;
    var href = anchor.getAttribute("href");
    if (!href || /^javascript:/i.test(href)) return;

    var url;
    try { url = new URL(anchor.href, location.href); } catch (error) { return; }
    if (url.origin !== location.origin) return;
    if (!isHtmlLink(url)) return;

    if (url.pathname === location.pathname && url.search === location.search && url.hash) {
      event.preventDefault();
      if (url.hash === "#top" || anchor.id === "top-link") {
        saveScroll();
        scrollToHash("#top", false);
        try { history.replaceState(history.state, "", location.pathname + location.search); } catch (error) {}
        lastRenderedUrl = location.href;
        updateTopLinks();
        return;
      }
      if (url.href === location.href) {
        scrollToHash(url.hash, true);
        return;
      }
      saveScroll();
      try { history.pushState({ mmmmh2o: true, scrollY: 0 }, "", url.href); } catch (error) {}
      lastRenderedUrl = url.href;
      scrollToHash(url.hash, true);
      updateTopLinks();
      return;
    }

    if (url.pathname === location.pathname && url.search === location.search && !url.hash) {
      event.preventDefault();
      window.scrollTo({ top: 0, behavior: prefersReducedMotion() ? "auto" : "smooth" });
      return;
    }

    event.preventDefault();
    navigate(url.href, { push: true });
  }

  function onSkipLinkClick(event) {
    var anchor = event.target && event.target.closest ? event.target.closest("a.skip-link") : null;
    if (!anchor) return;
    var main = document.getElementById("main-content") || document.querySelector("main");
    if (!main) return;
    event.preventDefault();
    event.stopPropagation();
    if (!main.hasAttribute("tabindex")) main.setAttribute("tabindex", "-1");
    try {
      main.focus({ preventScroll: true });
    } catch (error) {
      try { main.focus(); } catch (e) {}
    }
    main.scrollIntoView({ block: "start" });
  }

  function onPopState(event) {
    var target = new URL(location.href);
    var old = new URL(lastRenderedUrl || location.href);
    if (lastRenderedUrl) scrollPositions.set(scrollKey(old), window.scrollY);

    if (target.origin === location.origin && target.pathname === old.pathname && target.search === old.search) {
      lastRenderedUrl = target.href;
      if (window.mmmmh2oHome && typeof window.mmmmh2oHome.applyHash === "function") {
        window.mmmmh2oHome.applyHash();
      }
      if (target.hash) scrollToHash(target.hash, false);
      else window.scrollTo(0, 0);
      updateTopLinks();
      return;
    }

    var key = scrollKey(target);
    var restore = scrollPositions.has(key)
      ? scrollPositions.get(key)
      : (event.state && typeof event.state.scrollY === "number" ? event.state.scrollY : undefined);
    navigate(target.href, { popstate: true, restoreScroll: restore });
  }

  function updateTopLinks() {
    var show = window.scrollY > 800;
    var links = document.querySelectorAll(".top-link, #top-link");
    for (var i = 0; i < links.length; i++) {
      links[i].style.visibility = show ? "visible" : "hidden";
      links[i].style.opacity = show ? "1" : "0";
      if (show) {
        links[i].removeAttribute("aria-hidden");
        if (links[i].getAttribute("data-spa-tabindex") === "1") {
          links[i].removeAttribute("tabindex");
          links[i].removeAttribute("data-spa-tabindex");
        }
      } else {
        if (document.activeElement !== links[i]) links[i].setAttribute("aria-hidden", "true");
        if (!links[i].hasAttribute("tabindex")) {
          links[i].setAttribute("tabindex", "-1");
          links[i].setAttribute("data-spa-tabindex", "1");
        }
      }
    }
  }

  function ensureShellAccessibility() {
    var main = document.querySelector("main");
    if (main) {
      if (!main.id) main.id = "main-content";
      if (!main.hasAttribute("tabindex")) main.setAttribute("tabindex", "-1");
    }
    if (!document.querySelector(".skip-link")) {
      var isEn = (document.documentElement.lang || "").toLowerCase().indexOf("en") === 0;
      var skip = document.createElement("a");
      skip.className = "skip-link";
      skip.href = "#main-content";
      skip.textContent = isEn ? "Skip to main content" : "跳到主要内容";
      var header = document.querySelector("header.site-header");
      if (header && header.parentNode) header.parentNode.insertBefore(skip, header);
      else document.body.insertBefore(skip, document.body.firstChild);
    }
  }

  function init() {
    if (initialized) return;
    initialized = true;
    absolutizeHeadUrls();
    if ("scrollRestoration" in history) history.scrollRestoration = "manual";
    try {
      if (!history.state || !history.state.mmmmh2o) {
        history.replaceState(Object.assign({}, history.state || {}, { mmmmh2o: true, scrollY: window.scrollY }), "");
      }
    } catch (error) {}

    ensureShellAccessibility();
    lastRenderedUrl = location.href;

    document.addEventListener("click", onSkipLinkClick, true);
    document.addEventListener("click", onDocumentClick);
    window.addEventListener("popstate", onPopState);
    window.addEventListener("scroll", updateTopLinks, { passive: true });

    updateTopLinks();

    ensureForDocument(document).then(function () {
      if (window.mmmmh2oTheme) window.mmmmh2oTheme.init();
      if (window.mmmmh2oHome) window.mmmmh2oHome.init();
      if (window.mmmmh2oSearch) window.mmmmh2oSearch.refresh();
      if (window.mmmmh2oReading) window.mmmmh2oReading.init();
      if (window.mmmmh2oProjectsIndex) window.mmmmh2oProjectsIndex.init();
      if (window.mmmmh2oLangSuggest) window.mmmmh2oLangSuggest.refresh();
      updateTopLinks();
    });
  }

  window.mmmmh2oRouter = { navigate: navigate };

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
