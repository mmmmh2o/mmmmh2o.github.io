'use strict';

/*
 * Adapted from vCard - Personal portfolio
 * https://github.com/codewithsadee/vcard-personal-portfolio
 * Copyright (c) 2022 codewithsadee — MIT License (see ../LICENSE)
 * Modified for mmmmh2o's personal homepage.
 */



// element toggle function
const elementToggleFunc = function (elem) { elem.classList.toggle("active"); }



// sidebar variables
const sidebar = document.querySelector("[data-sidebar]");
const sidebarBtn = document.querySelector("[data-sidebar-btn]");
const sidebarBtnText = document.querySelector("[data-sidebar-btn-text]");
const isEnglish = document.documentElement.lang.toLowerCase().startsWith("en");

const setSidebarOpen = function (open) {

  if (!sidebar) return;

  sidebar.classList.toggle("active", open);

  if (sidebarBtn) sidebarBtn.setAttribute("aria-expanded", open ? "true" : "false");

  if (sidebarBtnText) {
    sidebarBtnText.textContent = open
      ? (isEnglish ? "Hide contact" : "收起联系方式")
      : (isEnglish ? "Show contact" : "显示联系方式");
    if (sidebarBtn) sidebarBtn.setAttribute("aria-label", sidebarBtnText.textContent);
  }

}

// sidebar toggle functionality for mobile
if (sidebarBtn) {
  sidebarBtn.addEventListener("click", function () {
    setSidebarOpen(!sidebar.classList.contains("active"));
  });
}



// custom select variables
const select = document.querySelector("[data-select]");
const selectItems = document.querySelectorAll("[data-select-item]");
const selectValue = document.querySelector("[data-selecct-value]");
const filterBtn = document.querySelectorAll("[data-filter-btn]");

// filter variables
const filterItems = document.querySelectorAll("[data-filter-item]");
const filterStatus = document.querySelector("[data-filter-status]");

const filterFunc = function (selectedValue) {

  for (let i = 0; i < filterItems.length; i++) {

    if (selectedValue === "all") {
      filterItems[i].classList.add("active");
    } else if (selectedValue === filterItems[i].dataset.category) {
      filterItems[i].classList.add("active");
    } else {
      filterItems[i].classList.remove("active");
    }

  }

}

const applyFilter = function (selectedValue, label) {

  filterFunc(selectedValue);

  if (selectValue && label) selectValue.textContent = label;

  for (let i = 0; i < filterBtn.length; i++) {
    const isActive = filterBtn[i].dataset.filterBtn === selectedValue;
    filterBtn[i].classList.toggle("active", isActive);
    filterBtn[i].setAttribute("aria-pressed", isActive ? "true" : "false");
  }

  if (filterStatus) {
    const visibleCount = document.querySelectorAll("[data-filter-item].active").length;
    filterStatus.textContent = isEnglish
      ? `Showing ${visibleCount} project${visibleCount === 1 ? "" : "s"}`
      : `已显示 ${visibleCount} 个项目`;
  }

}

if (select) {
  select.addEventListener("click", function () {
    elementToggleFunc(this);
    this.setAttribute("aria-expanded", this.classList.contains("active") ? "true" : "false");
  });
}

// add event in all select items
for (let i = 0; i < selectItems.length; i++) {

  selectItems[i].addEventListener("click", function () {

    const selectedValue = this.dataset.selectItem;
    applyFilter(selectedValue, this.textContent.trim());

    if (select) {
      select.classList.remove("active");
      select.setAttribute("aria-expanded", "false");
    }

  });

}

// add event in all filter button items for large screen
for (let i = 0; i < filterBtn.length; i++) {

  filterBtn[i].addEventListener("click", function () {

    applyFilter(this.dataset.filterBtn, this.textContent.trim());

  });

}

// close custom select when clicking outside or pressing Escape
document.addEventListener("click", function (event) {

  if (select && select.classList.contains("active") && !event.target.closest(".filter-select-box")) {
    select.classList.remove("active");
    select.setAttribute("aria-expanded", "false");
  }

});

document.addEventListener("keydown", function (event) {

  if (event.key === "Escape" && select && select.classList.contains("active")) {
    select.classList.remove("active");
    select.setAttribute("aria-expanded", "false");
  }

});



// page navigation variables
const navigationLinks = document.querySelectorAll("[data-nav-link]");
const pages = document.querySelectorAll("[data-page]");

const activatePage = function (target) {

  for (let j = 0; j < pages.length; j++) {
    pages[j].classList.toggle("active", pages[j].dataset.page === target);
  }

  for (let j = 0; j < navigationLinks.length; j++) {
    const isActive = navigationLinks[j].dataset.target === target;
    navigationLinks[j].classList.toggle("active", isActive);
    if (isActive) navigationLinks[j].setAttribute("aria-current", "page");
    else navigationLinks[j].removeAttribute("aria-current");
  }

}

// add event to all nav link
for (let i = 0; i < navigationLinks.length; i++) {

  navigationLinks[i].addEventListener("click", function (event) {

    event.preventDefault();
    const target = this.dataset.target;
    activatePage(target);
    setSidebarOpen(false);
    if (history.replaceState) history.replaceState(null, "", "#" + target);
    const reduceMotion = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    window.scrollTo({ top: 0, behavior: reduceMotion ? "auto" : "smooth" });

  });

}

// open a tab directly via URL hash, e.g. /#portfolio
const openFromHash = function () {
  const page = window.location.hash.slice(1);
  if (pages.length && document.querySelector(`[data-page="${page}"]`)) activatePage(page);
};

openFromHash();
window.addEventListener("hashchange", openFromHash);

const topLink = document.getElementById("top-link");
if (topLink) {
  const toggleTopLink = function () {
    const show = window.scrollY > 800;
    topLink.style.visibility = show ? "visible" : "hidden";
    topLink.style.opacity = show ? "1" : "0";
  };
  window.addEventListener("scroll", toggleTopLink, { passive: true });
  toggleTopLink();
}
