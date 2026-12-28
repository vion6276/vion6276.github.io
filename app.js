(function () {
  function keepHash() {
    var hash = location.hash;
    if (!hash) return;
    document.querySelectorAll(".lang a").forEach(function (link) {
      var url = new URL(link.getAttribute("href"), location.origin);
      link.setAttribute("href", url.pathname + url.search + hash);
    });
  }
  keepHash();
  window.addEventListener("hashchange", keepHash);
})();

(function () {
  var input = document.querySelector("[data-faq-search]");
  var items = Array.prototype.slice.call(document.querySelectorAll("details.faq"));
  var empty = document.querySelector("[data-faq-empty]");
  if (!input || !items.length) return;

  function normalize(value) {
    return (value || "").toLowerCase().replace(/\s+/g, " ").trim();
  }

  input.addEventListener("input", function () {
    var q = normalize(input.value);
    var shown = 0;
    items.forEach(function (item) {
      var hay = normalize(item.getAttribute("data-search") || item.textContent);
      var match = !q || hay.indexOf(q) !== -1;
      item.hidden = !match;
      if (match) shown += 1;
      item.open = Boolean(q && match);
    });
    if (empty) empty.style.display = shown ? "none" : "block";
  });
})();
