(function () {
  "use strict";

  var KEY = "mmmmh2o-lang-preference";
  var styleInjected = false;

  function storedPreference() {
    try {
      return localStorage.getItem(KEY);
    } catch (error) {
      return null;
    }
  }

  function remember(value) {
    try {
      localStorage.setItem(KEY, value);
    } catch (error) {}
  }

  function removeBanners() {
    var banners = document.querySelectorAll(".lang-suggest");
    for (var i = 0; i < banners.length; i++) {
      if (banners[i].parentNode) banners[i].parentNode.removeChild(banners[i]);
    }
  }

  function injectStyle() {
    if (styleInjected || document.getElementById("lang-suggest-style")) return;
    styleInjected = true;
    var style = document.createElement("style");
    style.id = "lang-suggest-style";
    style.textContent =
      ".lang-suggest{position:fixed;left:max(12px,env(safe-area-inset-left,0px));right:max(12px,env(safe-area-inset-right,0px));bottom:16px;bottom:max(16px,env(safe-area-inset-bottom,0px));z-index:98;" +
      "display:flex;flex-wrap:wrap;align-items:center;justify-content:center;gap:8px 12px;" +
      "width:auto;max-width:720px;box-sizing:border-box;margin:0 auto;padding:8px 12px 8px 16px;" +
      "border:1px solid var(--home-border,var(--jet,#383838));border-radius:14px;" +
      "background:var(--home-card,var(--eerie-black-2,#1b1b1b));" +
      "color:var(--home-text,var(--light-gray,#d6d6d6));font-family:inherit;font-size:13px;line-height:1.5;" +
      "box-shadow:var(--home-shadow,0 12px 32px hsla(0,0%,0%,0.28));}" +
      ".lang-suggest-message{color:inherit;}" +
      ".lang-suggest-link{display:inline-flex;align-items:center;min-height:44px;color:var(--home-gold,var(--orange-yellow-crayola,#f5d77a));font-weight:500;" +
      "text-decoration:underline;text-underline-offset:3px;padding:8px 4px;border-radius:6px;}" +
      ".lang-suggest-link:hover,.lang-suggest-link:focus-visible{color:var(--home-gold-dark,var(--orange-yellow-crayola,#f5d77a));}" +
      ".lang-suggest-close{display:inline-flex;align-items:center;justify-content:center;width:44px;height:44px;flex:none;" +
      "padding:0;border:1px solid var(--home-border,var(--jet,#383838));border-radius:10px;background:transparent;" +
      "color:inherit;font-size:22px;line-height:1;cursor:pointer;}" +
      ".lang-suggest-close:hover,.lang-suggest-close:focus-visible{border-color:var(--home-gold,var(--orange-yellow-crayola,#f5d77a));" +
      "color:var(--home-gold,var(--orange-yellow-crayola,#f5d77a));}" +
      ".lang-suggest-link:focus-visible,.lang-suggest-close:focus-visible{outline:2px solid var(--home-gold,var(--orange-yellow-crayola,#f5d77a));outline-offset:2px;}" +
      "@media(max-width:480px){.lang-suggest{justify-content:flex-start;padding-right:58px;}" +
      ".lang-suggest-close{position:absolute;top:8px;right:8px;}}";
    document.head.appendChild(style);
  }

  function refresh() {
    removeBanners();

    var htmlLang = (document.documentElement.lang || "").toLowerCase();
    var pageLang = htmlLang.indexOf("zh") === 0 ? "zh" : htmlLang.indexOf("en") === 0 ? "en" : null;
    if (!pageLang) return;

    var browserLang = (navigator.language || "").toLowerCase();
    var suggestedLang = browserLang.indexOf("zh") === 0 ? "zh" : browserLang.indexOf("en") === 0 ? "en" : null;

    var switchLink = document.querySelector(".site-lang");
    var targetHref = switchLink ? switchLink.getAttribute("href") : null;
    var hreflang = switchLink ? (switchLink.getAttribute("hreflang") || "").toLowerCase() : "";
    var switchTargetLang = hreflang.indexOf("zh") === 0 ? "zh" : hreflang.indexOf("en") === 0 ? "en" : null;
    if (!switchTargetLang) switchTargetLang = suggestedLang && suggestedLang !== pageLang ? suggestedLang : (pageLang === "zh" ? "en" : "zh");
    if (switchLink && targetHref && switchLink.getAttribute("data-lang-suggest-bound") !== "1") {
      switchLink.setAttribute("data-lang-suggest-bound", "1");
      switchLink.addEventListener("click", function () {
        remember(switchTargetLang);
      });
    }

    if (!suggestedLang || suggestedLang === pageLang) return;
    if (storedPreference()) return;
    if (!switchLink || !targetHref) return;
    var targetLang = hreflang.indexOf("zh") === 0 ? "zh" : hreflang.indexOf("en") === 0 ? "en" : suggestedLang;
    if (targetLang === pageLang) targetLang = suggestedLang;

    var copy = suggestedLang === "en"
      ? {
          region: "Language suggestion",
          message: "This site is also available in English.",
          link: "切换到 English",
          linkTitle: "Switch to English",
          close: "Dismiss language suggestion"
        }
      : {
          region: "语言建议",
          message: "本站也提供中文版。",
          link: "切换到中文",
          linkTitle: "切换到中文",
          close: "关闭语言建议"
        };

    injectStyle();

    var banner = document.createElement("aside");
    banner.className = "lang-suggest";
    banner.setAttribute("role", "region");
    banner.setAttribute("aria-label", copy.region);

    var message = document.createElement("span");
    message.className = "lang-suggest-message";
    message.lang = suggestedLang === "en" ? "en" : "zh-CN";
    message.textContent = copy.message;

    var link = document.createElement("a");
    link.className = "lang-suggest-link";
    link.href = targetHref;
    link.lang = suggestedLang === "en" ? "en" : "zh-CN";
    link.setAttribute("hreflang", suggestedLang === "en" ? "en" : "zh-CN");
    link.textContent = copy.link;
    link.title = copy.linkTitle;
    link.addEventListener("click", function () {
      remember(targetLang);
    });

    var closeButton = document.createElement("button");
    closeButton.type = "button";
    closeButton.className = "lang-suggest-close";
    closeButton.setAttribute("aria-label", copy.close);
    closeButton.title = copy.close;
    closeButton.innerHTML = "&times;";
    closeButton.addEventListener("click", function () {
      remember(pageLang);
      if (banner.parentNode) banner.parentNode.removeChild(banner);
    });

    banner.appendChild(message);
    banner.appendChild(link);
    banner.appendChild(closeButton);

    var skipLink = document.querySelector(".skip-link");
    if (skipLink && skipLink.parentNode) {
      skipLink.parentNode.insertBefore(banner, skipLink.nextSibling);
    } else {
      document.body.insertBefore(banner, document.body.firstChild);
    }
  }

  window.mmmmh2oLangSuggest = { refresh: refresh };

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", refresh);
  } else {
    refresh();
  }
})();
