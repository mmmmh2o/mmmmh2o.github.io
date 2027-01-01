(function () {
  'use strict';

  var prefetched = Object.create(null);
  var stylePrefetched = Object.create(null);
  var cssDiscovered = Object.create(null);
  var count = 0;
  var styleCount = 0;
  var MAX_PREFETCH = 24;
  var MAX_STYLES = 12;
  var origin = window.location.origin;

  function normalize(raw) {
    if (!raw) return null;
    var u;
    try { u = new URL(raw, window.location.href); } catch (e) { return null; }
    if (u.origin !== origin) return null;
    if (u.protocol !== 'http:' && u.protocol !== 'https:') return null;
    if (u.pathname === window.location.pathname && u.search === window.location.search) return null;
    if (/\.[a-z0-9]{2,5}$/i.test(u.pathname) && !/\.html?$/i.test(u.pathname)) return null;
    u.hash = '';
    return u.href;
  }

  function getAttr(tag, name) {
    var re = new RegExp(name + '\\s*=\\s*(?:"([^"]*)"|\'([^\']*)\'|([^\\s>]+))', 'i');
    var m = tag.match(re);
    return m ? (m[1] || m[2] || m[3]) : null;
  }

  function prefetchStyle(raw, base) {
    var u;
    try { u = new URL(raw, base); } catch (e) { return; }
    if (u.origin !== origin) return;
    if (stylePrefetched[u.href] || styleCount >= MAX_STYLES) return;
    stylePrefetched[u.href] = true;
    styleCount += 1;
    var link = document.createElement('link');
    link.rel = 'prefetch';
    link.as = 'style';
    link.href = u.href;
    document.head.appendChild(link);
  }

  function discoverStyles(href) {
    if (cssDiscovered[href]) return;
    cssDiscovered[href] = true;
    if (typeof window.fetch !== 'function') return;
    window.fetch(href, { credentials: 'same-origin', priority: 'low' })
      .then(function (res) { return res && res.ok ? res.text() : ''; })
      .then(function (html) {
        if (!html) return;
        var tags = html.match(/<link\b[^>]*>/gi) || [];
        for (var i = 0; i < tags.length; i++) {
          var rel = getAttr(tags[i], 'rel') || '';
          if (!/\bstylesheet\b/i.test(rel)) continue;
          var cssHref = getAttr(tags[i], 'href');
          if (cssHref) prefetchStyle(cssHref, href);
        }
      })
      .catch(function () {});
  }

  function prefetch(raw) {
    var href = normalize(raw);
    if (!href) return;
    if (!prefetched[href]) {
      if (count >= MAX_PREFETCH) return;
      prefetched[href] = true;
      count += 1;
      var link = document.createElement('link');
      link.rel = 'prefetch';
      link.as = 'document';
      link.href = href;
      if ('fetchPriority' in link) link.fetchPriority = 'low';
      document.head.appendChild(link);
    }
    discoverStyles(href);
  }

  function prefetchAnchor(anchor) {
    if (!anchor || anchor.hasAttribute('download')) return;
    var target = anchor.getAttribute('target');
    if (target && target !== '_self') return;
    prefetch(anchor.href);
  }

  function onPointer(event) {
    var target = event.target;
    if (!target || !target.closest) return;
    var anchor = target.closest('a[href]');
    if (anchor) prefetchAnchor(anchor);
  }

  document.addEventListener('pointerover', onPointer, { capture: true, passive: true });
  document.addEventListener('pointerdown', onPointer, { capture: true, passive: true });
  document.addEventListener('touchstart', onPointer, { capture: true, passive: true });
  document.addEventListener('focusin', onPointer, { capture: true, passive: true });

  function connectionInfo() {
    var c = navigator.connection || navigator.mozConnection || navigator.webkitConnection;
    if (!c) return { saveData: false, slow: false };
    return {
      saveData: !!c.saveData,
      slow: /(^|-)2g$/.test(String(c.effectiveType || ''))
    };
  }

  function scheduleIdle(fn) {
    if ('requestIdleCallback' in window) {
      window.requestIdleCallback(fn, { timeout: 1200 });
    } else {
      window.setTimeout(fn, 600);
    }
  }

  function prefetchNav() {
    var links = document.querySelectorAll('.site-nav a[href]');
    for (var i = 0; i < links.length; i++) prefetchAnchor(links[i]);
  }

  function observeContentLinks() {
    if (!('IntersectionObserver' in window)) return;
    var links = document.querySelectorAll('main a[href]');
    if (!links.length) return;
    var io = new IntersectionObserver(function (entries) {
      for (var i = 0; i < entries.length; i++) {
        if (!entries[i].isIntersecting) continue;
        prefetchAnchor(entries[i].target);
        io.unobserve(entries[i].target);
      }
    }, { rootMargin: '250px 0px' });
    for (var j = 0; j < links.length; j++) io.observe(links[j]);
  }

  function startIdlePrefetch() {
    var info = connectionInfo();
    if (info.saveData || info.slow) return;
    scheduleIdle(function () {
      prefetchNav();
      observeContentLinks();
    });
  }

  if (document.readyState === 'complete') {
    startIdlePrefetch();
  } else {
    window.addEventListener('load', startIdlePrefetch, { once: true });
  }
})();
