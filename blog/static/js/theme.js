(function () {
  "use strict";

  var KEY = "mmmmh2o-theme";
  var root = document.documentElement;
  var mq = window.matchMedia ? window.matchMedia("(prefers-color-scheme: light)") : null;
  var bound = false;

  function storedTheme() {
    try {
      var value = localStorage.getItem(KEY);
      return value === "light" || value === "dark" ? value : null;
    } catch (error) {
      return null;
    }
  }

  function systemTheme() {
    return mq && mq.matches ? "light" : "dark";
  }

  function updateMeta(theme) {
    var meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute("content", theme === "light" ? "#faf8f5" : "#0f0f0f");
  }

  function updateButtons(theme) {
    var isEn = (root.lang || "").toLowerCase().indexOf("en") === 0;
    var next = theme === "light" ? "dark" : "light";
    var label;
    if (isEn) {
      label = next === "light" ? "Switch to light theme" : "Switch to dark theme";
    } else {
      label = next === "light" ? "切换到浅色主题" : "切换到深色主题";
    }
    var buttons = document.querySelectorAll("[data-theme-toggle]");
    for (var i = 0; i < buttons.length; i++) {
      buttons[i].setAttribute("aria-label", label);
      buttons[i].setAttribute("title", label);
      buttons[i].setAttribute("data-current-theme", theme);
    }
  }

  function applyTheme(theme, persist) {
    root.setAttribute("data-theme", theme);
    updateMeta(theme);
    updateButtons(theme);
    if (persist) {
      try {
        localStorage.setItem(KEY, theme);
      } catch (error) {}
    }
  }

  function onToggleClick(event) {
    var target = event.target;
    var button = target && target.closest ? target.closest("[data-theme-toggle]") : null;
    if (!button) return;
    var next = root.getAttribute("data-theme") === "light" ? "dark" : "light";
    applyTheme(next, true);
  }

  function init() {
    applyTheme(root.getAttribute("data-theme") || storedTheme() || systemTheme(), false);
    if (bound) return;
    bound = true;
    document.addEventListener("click", onToggleClick);

    if (mq) {
      var onSystemChange = function (event) {
        if (!storedTheme()) applyTheme(event.matches ? "light" : "dark", false);
      };
      if (mq.addEventListener) mq.addEventListener("change", onSystemChange);
      else if (mq.addListener) mq.addListener(onSystemChange);
    }

    window.addEventListener("storage", function (event) {
      if (event.key === KEY) applyTheme(storedTheme() || systemTheme(), false);
    });
  }

  window.mmmmh2oTheme = { init: init, applyTheme: applyTheme };

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
