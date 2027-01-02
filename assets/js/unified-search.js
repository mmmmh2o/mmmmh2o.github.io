(function () {
  "use strict";

  if (window.mmmmh2oSearch) return;

  var lang = (document.documentElement.lang || "zh").toLowerCase().indexOf("en") === 0 ? "en" : "zh";
  function currentLang() {
    return (document.documentElement.lang || "zh").toLowerCase().indexOf("en") === 0 ? "en" : "zh";
  }
  function resolveSiteRoot() {
    var notesLink = document.querySelector('.site-menu a[href*="notes/"]');
    if (notesLink) {
      try {
        var notesUrl = new URL(notesLink.getAttribute("href"), location.href);
        var notesPath = notesUrl.pathname;
        var index = notesPath.indexOf("/notes/");
        if (index !== -1) return notesUrl.origin + notesPath.slice(0, index + 1);
        if (notesPath.indexOf("notes/") === 0) return notesUrl.origin + "/";
      } catch (error) {}
    }
    var brand = document.querySelector(".site-brand");
    try {
      var brandUrl = new URL(brand ? brand.getAttribute("href") : "/", location.href);
      var brandPath = brandUrl.pathname;
      if (brandPath.endsWith("/en/")) brandPath = brandPath.slice(0, -3);
      if (brandPath.charAt(brandPath.length - 1) !== "/") brandPath += "/";
      return brandUrl.origin + brandPath;
    } catch (error) {
      return location.origin + "/";
    }
  }
  var siteRoot = resolveSiteRoot();
  var fuseUrl = new URL("assets/js/fuse.basic.min.js", siteRoot).href;
  var fusePromise = null;
  var dataPromises = Object.create(null);

  function fetchJson(url) {
    return fetch(url)
      .then(function (response) {
        if (!response.ok) throw new Error("HTTP " + response.status);
        return response.json();
      })
      .catch(function () {
        return null;
      });
  }

  function ensureFuse() {
    if (typeof window.Fuse !== "undefined") return Promise.resolve(window.Fuse);
    if (!fusePromise) {
      fusePromise = new Promise(function (resolve) {
        var script = document.createElement("script");
        script.src = fuseUrl;
        script.async = true;
        script.onload = function () {
          resolve(typeof window.Fuse !== "undefined" ? window.Fuse : null);
        };
        script.onerror = function () {
          resolve(null);
        };
        document.head.appendChild(script);
      });
    }
    return fusePromise;
  }

  function ensureData() {
    var activeLang = currentLang();
    if (!dataPromises[activeLang]) {
      var notesIndexUrl = new URL("notes/" + (activeLang === "en" ? "en/" : "") + "index.json", siteRoot).href;
      var projectsIndexUrl = new URL("assets/data/projects-search.json", siteRoot).href;
      dataPromises[activeLang] = Promise.all([fetchJson(notesIndexUrl), fetchJson(projectsIndexUrl), ensureFuse()]).then(function (results) {
        var notes = Array.isArray(results[0]) ? results[0] : [];
        var projects = Array.isArray(results[1]) ? results[1] : [];
        var FuseCtor = results[2];
        var entries = [];

        projects.forEach(function (project) {
          if (!project || project.lang !== activeLang) return;
          entries.push({
            type: "project",
            title: project.title || "",
            summary: project.summary || "",
            content: project.content || "",
            meta: project.meta || "",
            url: new URL(project.path || "", siteRoot).href
          });
        });

        notes.forEach(function (note) {
          if (!note) return;
          entries.push({
            type: "note",
            title: note.title || "",
            summary: note.summary || "",
            content: note.content || "",
            meta: "",
            url: new URL(note.permalink || "", siteRoot).href
          });
        });

        var fuse = null;
        if (typeof FuseCtor === "function" && entries.length) {
          try {
            fuse = new FuseCtor(entries, {
              includeScore: true,
              threshold: 0.35,
              distance: 100,
              ignoreLocation: true,
              minMatchCharLength: 1,
              keys: [
                { name: "title", weight: 0.45 },
                { name: "summary", weight: 0.3 },
                { name: "content", weight: 0.25 }
              ]
            });
          } catch (error) {
            fuse = null;
          }
        }

        return {
          entries: entries,
          fuse: fuse,
          failed: results[0] === null && results[1] === null
        };
      });
    }
    return dataPromises[activeLang];
  }

  function searchEntries(data, rawQuery) {
    var query = rawQuery.trim();
    if (!query) return [];
    var lower = query.toLowerCase();
    var tokens = lower.split(/\s+/).filter(Boolean);
    var exact = [];
    var seen = new Set();

    data.entries.forEach(function (entry) {
      var title = entry.title.toLowerCase();
      var haystack = title + " " + entry.summary.toLowerCase() + " " + entry.content.toLowerCase();
      var allTokens = tokens.every(function (token) {
        return haystack.indexOf(token) !== -1;
      });
      if (allTokens) {
        exact.push({ entry: entry, rank: title.indexOf(lower) !== -1 ? 3 : 2 });
        seen.add(entry);
      }
    });

    exact.sort(function (a, b) {
      if (b.rank !== a.rank) return b.rank - a.rank;
      if (a.entry.type !== b.entry.type) return a.entry.type === "project" ? -1 : 1;
      return 0;
    });

    var results = exact.map(function (item) {
      return item.entry;
    });

    if (data.fuse) {
      try {
        data.fuse.search(query).forEach(function (result) {
          if (result && result.item && !seen.has(result.item)) {
            seen.add(result.item);
            results.push(result.item);
          }
        });
      } catch (error) {}
    }

    return results;
  }

  function createResultItem(entry) {
    var activeLang = currentLang();
    var item = document.createElement("li");
    item.className = "unified-search-result";

    var link = document.createElement("a");
    link.className = "unified-search-result-link";
    link.href = entry.url;

    var top = document.createElement("span");
    top.className = "unified-search-result-top";

    var badge = document.createElement("span");
    badge.className = "unified-search-type unified-search-type--" + entry.type;
    badge.textContent = entry.type === "project"
      ? (activeLang === "en" ? "Project" : "项目")
      : (activeLang === "en" ? "Note" : "笔记");

    var title = document.createElement("span");
    title.className = "unified-search-result-title";
    title.textContent = entry.title;

    top.appendChild(badge);
    top.appendChild(title);
    link.appendChild(top);

    if (entry.summary) {
      var summary = document.createElement("span");
      summary.className = "unified-search-result-summary";
      summary.textContent = entry.summary;
      link.appendChild(summary);
    }

    if (entry.meta) {
      var meta = document.createElement("span");
      meta.className = "unified-search-result-meta";
      meta.textContent = entry.meta;
      link.appendChild(meta);
    }

    item.appendChild(link);
    return item;
  }

  function initContainer(container) {
    if (!container || container.getAttribute("data-unified-search-init") === "1") return;
    var input = container.querySelector('input[type="search"]');
    var resultsList = container.querySelector(".unified-search-results");
    var status = container.querySelector(".unified-search-status");
    if (!input || !resultsList) return;
    container.setAttribute("data-unified-search-init", "1");

    function setStatus(message) {
      if (!status) return;
      status.textContent = message || "";
    }

    function clearResults() {
      resultsList.textContent = "";
      setStatus("");
    }

    function runSearch() {
      var activeLang = currentLang();
      var query = input.value;
      if (!query.trim()) {
        clearResults();
        return;
      }
      setStatus(activeLang === "en" ? "Searching…" : "正在搜索…");
      ensureData().then(function (data) {
        if (input.value !== query) return;
        if (data.failed) {
          resultsList.textContent = "";
          setStatus(activeLang === "en" ? "Could not load the search index. Please try again later." : "搜索索引加载失败，请稍后重试。");
          return;
        }
        var matches = searchEntries(data, query);
        resultsList.textContent = "";
        if (!matches.length) {
          setStatus(activeLang === "en" ? "No matching projects or notes." : "没有找到匹配的项目或笔记。");
          return;
        }
        var projectCount = 0;
        var noteCount = 0;
        var fragment = document.createDocumentFragment();
        matches.forEach(function (entry) {
          if (entry.type === "project") projectCount += 1;
          else noteCount += 1;
          fragment.appendChild(createResultItem(entry));
        });
        resultsList.appendChild(fragment);
        if (activeLang === "en") {
          setStatus("Found " + matches.length + " result" + (matches.length === 1 ? "" : "s") + " (" + projectCount + " project" + (projectCount === 1 ? "" : "s") + " · " + noteCount + " note" + (noteCount === 1 ? "" : "s") + ")");
        } else {
          setStatus("找到 " + matches.length + " 个结果（" + projectCount + " 个项目 · " + noteCount + " 篇笔记）");
        }
      });
    }

    function startLoading() {
      ensureData();
    }

    input.addEventListener("focus", startLoading);
    input.addEventListener("pointerdown", startLoading);
    input.addEventListener("input", runSearch);
    input.addEventListener("search", function () {
      if (!input.value) clearResults();
      else runSearch();
    });
    input.addEventListener("keydown", function (event) {
      if (event.key === "Escape") {
        event.preventDefault();
        input.value = "";
        clearResults();
        input.blur();
        return;
      }
      if (event.key === "Enter") {
        var firstLink = resultsList.querySelector("a");
        if (firstLink) {
          event.preventDefault();
          firstLink.click();
        }
      }
    });

    var params = new URLSearchParams(location.search);
    var initialQuery = params.get("q");
    if (initialQuery) {
      input.value = initialQuery;
      runSearch();
    } else if (document.activeElement === input) {
      startLoading();
    }
  }

  var primaryInput = null;
  var shortcutBound = false;

  function isEditableTarget(target) {
    if (!target || !target.tagName) return false;
    var tag = target.tagName.toLowerCase();
    return tag === "input" || tag === "textarea" || tag === "select" || target.isContentEditable === true;
  }

  function bindShortcuts() {
    if (shortcutBound) return;
    shortcutBound = true;
    document.addEventListener("keydown", function (event) {
      if (!primaryInput || event.defaultPrevented || event.isComposing || event.altKey) return;
      var target = event.target;
      var editable = isEditableTarget(target);
      var key = event.key || "";
      if (key === "/" && !event.ctrlKey && !event.metaKey) {
        if (editable) return;
        event.preventDefault();
        primaryInput.focus();
        return;
      }
      if ((event.ctrlKey || event.metaKey) && !event.shiftKey && key.toLowerCase() === "k") {
        if (editable && target !== primaryInput) return;
        event.preventDefault();
        primaryInput.focus();
      }
    });
  }

  function refresh() {
    var containers = document.querySelectorAll("[data-unified-search]");
    var firstInput = null;
    for (var i = 0; i < containers.length; i++) {
      initContainer(containers[i]);
      if (!firstInput) {
        var input = containers[i].querySelector('input[type="search"]');
        if (input) firstInput = input;
      }
    }
    primaryInput = firstInput;
    bindShortcuts();
  }

  window.mmmmh2oSearch = { refresh: refresh };

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", refresh);
  } else {
    refresh();
  }
})();
