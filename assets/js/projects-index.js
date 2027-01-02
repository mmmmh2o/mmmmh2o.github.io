(function () {
  "use strict";

  if (window.mmmmh2oProjectsIndex) return;

  var state = {
    root: null,
    listeners: []
  };

  function on(target, type, handler, options) {
    if (!target) return;
    target.addEventListener(type, handler, options);
    state.listeners.push({ target: target, type: type, handler: handler, options: options });
  }

  function removeListeners() {
    for (var i = 0; i < state.listeners.length; i++) {
      var item = state.listeners[i];
      item.target.removeEventListener(item.type, item.handler, item.options);
    }
    state.listeners = [];
  }

  function init() {
    destroy();
    var root = document.querySelector("[data-projects-index]");
    if (!root) return;
    state.root = root;

    var isEn = (root.getAttribute("data-lang") || "zh") === "en";
    var languageSelect = root.querySelector("[data-language-filter]");
    var sortSelect = root.querySelector("[data-sort]");
    var portfolioButtons = Array.prototype.slice.call(root.querySelectorAll("[data-portfolio-filter]"));
    var status = root.querySelector("[data-projects-status]");
    var list = root.querySelector("[data-projects-list]");
    var empty = root.querySelector("[data-projects-empty]");
    var reset = root.querySelector("[data-projects-reset]");
    if (!list) return;

    var items = Array.prototype.slice.call(list.querySelectorAll("[data-project-item]"));
    var portfolioFilter = "all";

    function setPortfolioFilter(value) {
      portfolioFilter = value || "all";
      for (var i = 0; i < portfolioButtons.length; i++) {
        var active = portfolioButtons[i].getAttribute("data-portfolio-filter") === portfolioFilter;
        portfolioButtons[i].classList.toggle("is-active", active);
        portfolioButtons[i].setAttribute("aria-pressed", active ? "true" : "false");
      }
    }

    function apply() {
      var language = languageSelect ? languageSelect.value : "__all__";
      var sort = sortSelect ? sortSelect.value : "updated";
      var visible = 0;
      var sorted = items.slice();

      sorted.sort(function (a, b) {
        var aUpdated = a.getAttribute("data-updated") || "";
        var bUpdated = b.getAttribute("data-updated") || "";
        var aStars = Number(a.getAttribute("data-stars") || 0);
        var bStars = Number(b.getAttribute("data-stars") || 0);
        var aName = a.getAttribute("data-name") || "";
        var bName = b.getAttribute("data-name") || "";
        if (sort === "stars") {
          if (bStars !== aStars) return bStars - aStars;
          if (bUpdated !== aUpdated) return bUpdated.localeCompare(aUpdated);
          return aName.localeCompare(bName);
        }
        if (bUpdated !== aUpdated) return bUpdated.localeCompare(aUpdated);
        if (bStars !== aStars) return bStars - aStars;
        return aName.localeCompare(bName);
      });

      for (var i = 0; i < sorted.length; i++) {
        var item = sorted[i];
        var itemLang = item.getAttribute("data-language") || "__other__";
        var itemPortfolio = item.getAttribute("data-portfolio") || "false";
        var match = (language === "__all__" || itemLang === language) &&
          (portfolioFilter === "all" || itemPortfolio === portfolioFilter);
        item.hidden = !match;
        list.appendChild(item);
        if (match) visible += 1;
      }

      if (status) {
        status.textContent = isEn
          ? "Showing " + visible + " of " + items.length + " projects"
          : "显示 " + visible + " / " + items.length + " 个项目";
      }
      if (empty) empty.hidden = visible !== 0;
      if (list) list.hidden = visible === 0;
    }

    if (languageSelect) on(languageSelect, "change", apply);
    if (sortSelect) on(sortSelect, "change", apply);
    for (var i = 0; i < portfolioButtons.length; i++) {
      (function (button) {
        on(button, "click", function () {
          setPortfolioFilter(button.getAttribute("data-portfolio-filter") || "all");
          apply();
        });
      })(portfolioButtons[i]);
    }
    if (reset) {
      on(reset, "click", function () {
        if (languageSelect) languageSelect.value = "__all__";
        if (sortSelect) sortSelect.value = "updated";
        setPortfolioFilter("all");
        apply();
        if (languageSelect) languageSelect.focus();
      });
    }

    setPortfolioFilter("all");
    apply();
  }

  function destroy() {
    removeListeners();
    state.root = null;
  }

  window.mmmmh2oProjectsIndex = { init: init, destroy: destroy };

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
