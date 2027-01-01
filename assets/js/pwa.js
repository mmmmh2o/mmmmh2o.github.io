(function () {
  if (!("serviceWorker" in navigator)) return;
  var link = document.querySelector('link[rel="manifest"]');
  if (!link) return;
  var manifestUrl;
  try {
    manifestUrl = new URL(link.href, location.href);
  } catch (error) {
    return;
  }
  var swUrl = new URL("sw.js", manifestUrl);
  if (swUrl.origin !== location.origin) return;
  var scope = new URL("./", manifestUrl).pathname;
  window.addEventListener("load", function () {
    navigator.serviceWorker.register(swUrl.href, { scope: scope }).catch(function () {});
  });
})();
