(function () {
  "use strict";

  var root = document.documentElement;
  var isEn = (root.lang || "").toLowerCase().indexOf("en") === 0;
  var labels = isEn
    ? {
        copy: "Copy code",
        copied: "Copied!",
        zoom: "Zoom image",
        preview: "Image preview",
        close: "Close image preview"
      }
    : {
        copy: "复制代码",
        copied: "已复制！",
        zoom: "放大图片",
        preview: "图片预览",
        close: "关闭图片预览"
      };

  function initCopyButtons() {
    var codeBlocks = document.querySelectorAll(".post-content pre > code");
    for (var i = 0; i < codeBlocks.length; i++) {
      var code = codeBlocks[i];
      var pre = code.parentElement;
      var highlight = pre ? pre.closest(".highlight") : null;
      var host = highlight || pre;
      if (!host || host.querySelector(".copy-code")) continue;

      var button = document.createElement("button");
      button.type = "button";
      button.className = "copy-code";
      button.textContent = labels.copy;
      button.setAttribute("aria-label", labels.copy);
      button.setAttribute("title", labels.copy);
      button.setAttribute("aria-live", "polite");

      (function (block, btn) {
        var timer = null;

        function showDone() {
          btn.textContent = labels.copied;
          btn.setAttribute("aria-label", labels.copied);
          btn.setAttribute("title", labels.copied);
          if (timer) clearTimeout(timer);
          timer = setTimeout(function () {
            btn.textContent = labels.copy;
            btn.setAttribute("aria-label", labels.copy);
            btn.setAttribute("title", labels.copy);
            timer = null;
          }, 2000);
        }

        function fallbackCopy() {
          try {
            var range = document.createRange();
            range.selectNodeContents(block);
            var selection = window.getSelection();
            if (!selection) return;
            selection.removeAllRanges();
            selection.addRange(range);
            var ok = document.execCommand("copy");
            selection.removeAllRanges();
            if (ok) showDone();
          } catch (error) {}
        }

        btn.addEventListener("click", function () {
          var text = block.innerText || block.textContent || "";
          if (navigator.clipboard && window.isSecureContext) {
            navigator.clipboard.writeText(text).then(showDone).catch(fallbackCopy);
          } else {
            fallbackCopy();
          }
        });
      })(code, button);

      host.appendChild(button);
    }
  }

  function initLightbox() {
    var images = Array.prototype.slice.call(document.querySelectorAll(".post-content img"));
    if (!images.length) return;

    var dialog = document.createElement("dialog");
    dialog.className = "image-lightbox";
    dialog.setAttribute("aria-label", labels.preview);
    dialog.setAttribute("aria-modal", "true");
    dialog.innerHTML =
      '<button type="button" class="image-lightbox-close" aria-label="' +
      labels.close +
      '" title="' +
      labels.close +
      '">&times;</button>' +
      '<figure class="image-lightbox-figure">' +
      '<img class="image-lightbox-img" alt="">' +
      '<figcaption class="image-lightbox-caption" hidden></figcaption>' +
      "</figure>";
    document.body.appendChild(dialog);

    var lightboxImg = dialog.querySelector(".image-lightbox-img");
    var caption = dialog.querySelector(".image-lightbox-caption");
    var closeButton = dialog.querySelector(".image-lightbox-close");
    var lastFocus = null;

    function restoreFocus() {
      root.classList.remove("lightbox-open");
      if (lastFocus && typeof lastFocus.focus === "function") {
        lastFocus.focus();
      }
      lastFocus = null;
    }

    function close() {
      if (typeof dialog.close === "function") {
        if (dialog.open) dialog.close();
      } else {
        dialog.removeAttribute("open");
        restoreFocus();
      }
    }

    closeButton.addEventListener("click", close);
    dialog.addEventListener("click", function (event) {
      if (event.target === dialog) close();
    });
    dialog.addEventListener("cancel", function (event) {
      event.preventDefault();
      close();
    });
    dialog.addEventListener("close", restoreFocus);
    dialog.addEventListener("keydown", function (event) {
      if (event.key === "Escape") {
        event.preventDefault();
        close();
      }
    });

    function open(image) {
      lastFocus = image;
      lightboxImg.src = image.currentSrc || image.src;
      lightboxImg.alt = image.alt || "";
      var text = image.getAttribute("alt") || image.getAttribute("title") || "";
      caption.textContent = text;
      caption.hidden = !text;
      root.classList.add("lightbox-open");
      if (typeof dialog.showModal === "function") {
        if (!dialog.open) dialog.showModal();
      } else {
        dialog.setAttribute("open", "");
      }
      closeButton.focus();
    }

    for (var i = 0; i < images.length; i++) {
      var image = images[i];
      if (image.closest("a")) continue;
      image.classList.add("zoomable-image");
      image.setAttribute("role", "button");
      image.setAttribute("tabindex", "0");
      var label = labels.zoom + (image.alt ? ": " + image.alt : "");
      image.setAttribute("aria-label", label);
      (function (img) {
        img.addEventListener("click", function (event) {
          event.preventDefault();
          open(img);
        });
        img.addEventListener("keydown", function (event) {
          if (event.key === "Enter" || event.key === " ") {
            event.preventDefault();
            open(img);
          }
        });
      })(image);
    }
  }

  function initTocScrollSpy() {
    var links = Array.prototype.slice.call(document.querySelectorAll('.toc a[href^="#"]'));
    if (!links.length) return;

    var pairs = [];
    for (var i = 0; i < links.length; i++) {
      var raw = links[i].getAttribute("href").slice(1);
      var id = raw;
      try {
        id = decodeURIComponent(raw);
      } catch (error) {}
      var heading = document.getElementById(id);
      if (heading && heading.closest(".post-content")) {
        pairs.push({ heading: heading, link: links[i] });
      }
    }
    if (!pairs.length) return;

    pairs.sort(function (a, b) {
      return a.heading.getBoundingClientRect().top - b.heading.getBoundingClientRect().top;
    });

    var active = null;

    function setActive(pair) {
      if (pair === active) return;
      if (active) {
        active.link.classList.remove("is-active");
        active.link.removeAttribute("aria-current");
      }
      active = pair;
      if (active) {
        active.link.classList.add("is-active");
        active.link.setAttribute("aria-current", "location");
      }
    }

    function update() {
      var offset = 140;
      var current = pairs[0];
      for (var j = 0; j < pairs.length; j++) {
        if (pairs[j].heading.getBoundingClientRect().top <= offset) {
          current = pairs[j];
        } else {
          break;
        }
      }
      if (window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 4) {
        current = pairs[pairs.length - 1];
      }
      setActive(current);
    }

    var ticking = false;
    function onScroll() {
      if (ticking) return;
      ticking = true;
      window.requestAnimationFrame(function () {
        ticking = false;
        update();
      });
    }

    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    window.addEventListener("hashchange", update);
    update();
  }

  function init() {
    initCopyButtons();
    initLightbox();
    initTocScrollSpy();
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
