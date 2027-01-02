'use strict';

/*
 * Adapted from vCard - Personal portfolio
 * https://github.com/codewithsadee/vcard-personal-portfolio
 * Copyright (c) 2022 codewithsadee — MIT License (see ../LICENSE)
 * Modified for mmmmh2o's personal homepage.
 */

(function () {
  if (window.mmmmh2oHome) return;

  var state = {
    listeners: [],
    initialized: false
  };

  function isEnglish() {
    return (document.documentElement.lang || "").toLowerCase().indexOf("en") === 0;
  }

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

  function initSidebar() {
    var sidebar = document.querySelector("[data-sidebar]");
    var sidebarBtn = document.querySelector("[data-sidebar-btn]");
    var sidebarBtnText = document.querySelector("[data-sidebar-btn-text]");
    if (!sidebar) return;

    function setSidebarOpen(open) {
      sidebar.classList.toggle("active", open);
      if (sidebarBtn) sidebarBtn.setAttribute("aria-expanded", open ? "true" : "false");
      if (sidebarBtnText) {
        sidebarBtnText.textContent = open
          ? (isEnglish() ? "Hide contact" : "收起联系方式")
          : (isEnglish() ? "Show contact" : "显示联系方式");
        if (sidebarBtn) sidebarBtn.setAttribute("aria-label", sidebarBtnText.textContent);
      }
    }

    if (sidebarBtn) {
      on(sidebarBtn, "click", function () {
        setSidebarOpen(!sidebar.classList.contains("active"));
      });
    }
  }

  function initFilters() {
    var select = document.querySelector("[data-select]");
    var selectItems = document.querySelectorAll("[data-select-item]");
    var selectValue = document.querySelector("[data-selecct-value]");
    var filterBtn = document.querySelectorAll("[data-filter-btn]");
    var filterItems = document.querySelectorAll("[data-filter-item]");
    var filterStatus = document.querySelector("[data-filter-status]");
    if (!select && !filterBtn.length && !filterItems.length) return;

    function filterFunc(selectedValue) {
      for (var i = 0; i < filterItems.length; i++) {
        if (selectedValue === "all") {
          filterItems[i].classList.add("active");
        } else if (selectedValue === filterItems[i].dataset.category) {
          filterItems[i].classList.add("active");
        } else {
          filterItems[i].classList.remove("active");
        }
      }
    }

    function applyFilter(selectedValue, label) {
      filterFunc(selectedValue);
      if (selectValue && label) selectValue.textContent = label;
      for (var i = 0; i < filterBtn.length; i++) {
        var isActive = filterBtn[i].dataset.filterBtn === selectedValue;
        filterBtn[i].classList.toggle("active", isActive);
        filterBtn[i].setAttribute("aria-pressed", isActive ? "true" : "false");
      }
      if (filterStatus) {
        var visibleCount = document.querySelectorAll("[data-filter-item].active").length;
        filterStatus.textContent = isEnglish()
          ? "Showing " + visibleCount + " project" + (visibleCount === 1 ? "" : "s")
          : "已显示 " + visibleCount + " 个项目";
      }
    }

    if (select) {
      on(select, "click", function () {
        select.classList.toggle("active");
        select.setAttribute("aria-expanded", select.classList.contains("active") ? "true" : "false");
      });
    }

    for (var i = 0; i < selectItems.length; i++) {
      (function (item) {
        on(item, "click", function () {
          var selectedValue = item.dataset.selectItem;
          applyFilter(selectedValue, item.textContent.trim());
          if (select) {
            select.classList.remove("active");
            select.setAttribute("aria-expanded", "false");
          }
        });
      })(selectItems[i]);
    }

    for (var j = 0; j < filterBtn.length; j++) {
      (function (btn) {
        on(btn, "click", function () {
          applyFilter(btn.dataset.filterBtn, btn.textContent.trim());
        });
      })(filterBtn[j]);
    }

    on(document, "click", function (event) {
      if (select && select.classList.contains("active") && !event.target.closest(".filter-select-box")) {
        select.classList.remove("active");
        select.setAttribute("aria-expanded", "false");
      }
    });

    on(document, "keydown", function (event) {
      if (event.key === "Escape" && select && select.classList.contains("active")) {
        select.classList.remove("active");
        select.setAttribute("aria-expanded", "false");
      }
    });
  }

  function initTabs() {
    var navigationLinks = document.querySelectorAll("[data-nav-link]");
    var pages = document.querySelectorAll("[data-page]");
    if (!pages.length) return;

    function activatePage(target) {
      for (var j = 0; j < pages.length; j++) {
        pages[j].classList.toggle("active", pages[j].dataset.page === target);
      }
      for (var k = 0; k < navigationLinks.length; k++) {
        var isActive = navigationLinks[k].dataset.target === target;
        navigationLinks[k].classList.toggle("active", isActive);
        if (isActive) navigationLinks[k].setAttribute("aria-current", "page");
        else navigationLinks[k].removeAttribute("aria-current");
      }
    }

    function openFromHash() {
      var page = window.location.hash.slice(1);
      if (pages.length && document.querySelector('[data-page="' + page + '"]')) activatePage(page);
    }

    for (var i = 0; i < navigationLinks.length; i++) {
      (function (link) {
        on(link, "click", function (event) {
          event.preventDefault();
          var target = link.dataset.target;
          activatePage(target);
          var sidebar = document.querySelector("[data-sidebar]");
          if (sidebar) sidebar.classList.remove("active");
          var sidebarBtn = document.querySelector("[data-sidebar-btn]");
          if (sidebarBtn) sidebarBtn.setAttribute("aria-expanded", "false");
          if (history.replaceState) history.replaceState(history.state, "", "#" + target);
          var reduceMotion = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
          window.scrollTo({ top: 0, behavior: reduceMotion ? "auto" : "smooth" });
        });
      })(navigationLinks[i]);
    }

    openFromHash();
    on(window, "hashchange", openFromHash);
    state.openFromHash = openFromHash;
  }

  function init() {
    removeListeners();
    state.openFromHash = null;
    initSidebar();
    initFilters();
    initTabs();
    state.initialized = true;
  }

  function destroy() {
    removeListeners();
    state.openFromHash = null;
    state.initialized = false;
  }

  function applyHash() {
    if (typeof state.openFromHash === "function") state.openFromHash();
  }

  window.mmmmh2oHome = { init: init, destroy: destroy, applyHash: applyHash };

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
