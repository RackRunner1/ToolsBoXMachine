(function () {
  var link = document.querySelector('link[rel="icon"]');
  if (!link) return;

  var whiteHref = link.getAttribute("href");
  var blackHref = whiteHref.replace(/fav\.png$/, "fav-black.png");
  var darkQuery = window.matchMedia("(prefers-color-scheme: dark)");

  function updateFavicon() {
    link.setAttribute("href", darkQuery.matches ? whiteHref : blackHref);
  }

  updateFavicon();

  if (darkQuery.addEventListener) {
    darkQuery.addEventListener("change", updateFavicon);
  } else if (darkQuery.addListener) {
    darkQuery.addListener(updateFavicon);
  }
})();
