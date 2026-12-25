async function loadEditionLabel() {
  const label = document.querySelector(".nav-edition");
  if (!label) return;

  try {
    const response = await fetch("/edition.txt", { cache: "no-cache" });
    if (!response.ok) throw new Error(`HTTP ${response.status}`);

    const text = await response.text();
    const edition = (text.split("\n")[0] || "").replace(/\r/g, "").trim();

    if (!edition) {
      label.hidden = true;
      return;
    }

    label.textContent = `${edition} Edition`;
    label.hidden = false;
  } catch {
    label.hidden = true;
  }
}

// The intro is a CSS sprite animation (42 frames at 30fps), see ui/navbar.html.
// A sprite sheet is used instead of a video or animated image because Safari
// does not decode VP9 with an alpha channel, and WebKit does not restart
// animated images on reload.
const LOGO_INTRO_SPRITE = "/.assets/logo/logo-intro-sprite.png";
const LOGO_INTRO_DURATION = 1400;

// Fetch the navbar images in parallel with /ui/navbar.html instead of waiting
// for the markup to be injected, so the logo shows up as early as possible.
new Image().src = "/.assets/logo/logo.png";
new Image().src = LOGO_INTRO_SPRITE;

function playLogoIntro() {
  const link = document.querySelector(".nav-brand a.nav-logo-link");
  const intro = document.querySelector(".nav-logo-intro");
  if (!link || !intro) return;
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

  let timer;
  let isPlaying = false;

  const play = () => {
    if (isPlaying) return; // already animating: do not restart
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    isPlaying = true;
    // Restart the CSS animation.
    link.classList.remove("intro-playing");
    void link.offsetWidth;
    link.classList.add("intro-playing");
    clearTimeout(timer);
    timer = setTimeout(() => {
      // At the end of the animation, just show the static logo.
      link.classList.remove("intro-playing");
      isPlaying = false;
    }, LOGO_INTRO_DURATION + 50);
  };

  // Replay the intro animation on hover only when the static logo is shown.
  link.addEventListener("mouseenter", () => {
    if (link.classList.contains("intro-playing") || isPlaying) return;
    play();
  });

  // The static logo stays visible until the sprite is decoded, so the navbar
  // never goes blank while the image loads.
  const loader = new Image();
  loader.onload = () => {
    if (typeof loader.decode === "function") {
      loader.decode().then(play).catch(() => {});
    } else {
      play();
    }
  };
  loader.src = LOGO_INTRO_SPRITE;
}

// Safari/iOS does not reliably honour `margin-top: auto` on flex items inside a
// `min-height` flex container, so the footer can end up sitting right after the
// content (mostly below the fold) instead of sticking to the bottom of the
// viewport on short pages. This helper pushes it down with an explicit margin.
function stickFooterToBottom() {
  const ph = document.getElementById("footer-placeholder");
  if (!ph) return;

  ph.style.marginTop = "";
  // Let the browser recompute layout before measuring.
  void ph.offsetHeight;

  const viewportH = window.innerHeight || document.documentElement.clientHeight;
  const rect = ph.getBoundingClientRect();
  const gap = viewportH - (rect.top + ph.offsetHeight);

  if (gap > 0) {
    ph.style.marginTop = gap + "px";
  }
}

// The tool catalog (metadata and related tools) lives in
// public/tools/index.json, which is served as /public/tools/index.json. The
// same promise is reused by the navbar search and the "Suggestions" panel so
// the file is fetched once per page. The second URL is a fallback for servers
// whose document root is the public/ folder.
const CATALOG_URLS = ["/public/tools/index.json", "/tools/index.json"];

let catalogPromise = null;

function loadToolCatalog() {
  if (!catalogPromise) {
    catalogPromise = (async () => {
      for (const url of CATALOG_URLS) {
        try {
          const response = await fetch(url, { cache: "no-cache" });
          if (response.ok) return await response.json();
        } catch {
          // Try the next location, then render pages without the catalog.
        }
      }
      return null;
    })();
  }
  return catalogPromise;
}

window.loadToolCatalog = loadToolCatalog;

// Main layout of each tool. The suggestions panel copies the width of the
// visible tool content so it lines up with the cards instead of the page.
// `contentBox` removes the layout's horizontal padding (most tools use a
// padded wrapper); the calculator is itself the visible card.
const TOOL_LAYOUTS = {
  blur: {
    selector: ".blur-tool-layout",
    contentBox: true,
    insertBefore: ".blur-info-wrap",
  },
  calculator: { selector: ".calculator-container" },
  clock: { selector: ".clock-layout", contentBox: true },
  emoji: { selector: ".emoji-container", contentBox: true },
  "keyboard-speed": { selector: ".typing-layout", contentBox: true },
  "new-year-countdown": {
    selector: ".ny-wrap",
    contentBox: true,
    insertBefore: ".ny-info",
  },
  note: { selector: ".notes-layout", contentBox: true },
  password: { selector: ".blur-tool-layout", contentBox: true },
  qr: { selector: ".qr-studio" },
  "qr-reader": { selector: ".blur-tool-layout", contentBox: true },
  stopwatch: {
    selector: ".stopwatch-layout",
    contentBox: true,
    insertBefore: ".stopwatch-info-wrap",
  },
  timer: {
    selector: ".timer-layout",
    contentBox: true,
    insertBefore: ".timer-info-wrap",
  },
};

function getCurrentTool(catalog) {
  if (!catalog || !Array.isArray(catalog.tools)) return null;

  const path = window.location.pathname
    .replace(/\.html$/, "")
    .replace(/\/$/, "");
  return catalog.tools.find((tool) => tool.url === path) || null;
}

function isSafeInternalUrl(value) {
  if (typeof value !== "string" || value.length === 0) return false;
  if (value.charAt(0) !== "/" || value.startsWith("//")) return false;
  if (value.includes("\\")) return false;
  if (/[\u0000-\u001f\u007f]/.test(value)) return false;

  let decoded = value;
  try {
    decoded = decodeURIComponent(value);
  } catch {
    return false;
  }
  if (decoded.startsWith("//")) return false;
  if (decoded.includes("\\")) return false;
  if (/[\u0000-\u001f\u007f]/.test(decoded)) return false;
  if (/^\/*(?:javascript|data|vbscript|file):/i.test(decoded)) return false;

  return true;
}

function safeCatalogText(value, fallback = "") {
  return typeof value === "string" ? value : fallback;
}

function renderToolSuggestions(catalog) {
  const footerEl = document.getElementById("footer-placeholder");
  const tool = getCurrentTool(catalog);
  if (!footerEl || !tool) return;

  const relatedIds = Array.isArray(catalog.suggestions?.[tool.id])
    ? catalog.suggestions[tool.id]
    : [];
  const toolsById = new Map(
    catalog.tools
      .filter((item) => item && typeof item === "object")
      .map((item) => [item.id, item])
  );
  const cards = relatedIds
    .map((id) => toolsById.get(id))
    .filter((item) => item && isSafeInternalUrl(item.url))
    .map((item) => {
      const card = document.createElement("a");
      card.className = "suggestion-card";
      card.href = item.url;

      const emoji = document.createElement("span");
      emoji.className = "suggestion-card-emoji";
      emoji.setAttribute("aria-hidden", "true");
      emoji.textContent = safeCatalogText(item.emoji, "🧰") || "🧰";

      const title = document.createElement("span");
      title.className = "suggestion-card-title";
      title.textContent = safeCatalogText(item.name, "Untitled tool") || "Untitled tool";

      const desc = document.createElement("span");
      desc.className = "suggestion-card-desc";
      desc.textContent = safeCatalogText(item.description);

      card.append(emoji, title, desc);
      return card;
    });

  if (cards.length === 0) return;

  const section = document.createElement("section");
  section.className = "suggestions-panel";
  section.setAttribute("aria-labelledby", "suggestions-title");

  const heading = document.createElement("h2");
  heading.className = "suggestions-title";
  heading.id = "suggestions-title";
  heading.textContent = "Suggestions";

  const grid = document.createElement("div");
  grid.className = "suggestions-grid";
  cards.forEach((card) => grid.appendChild(card));

  section.append(heading, grid);

  const layoutConfig = TOOL_LAYOUTS[tool.id];
  const layout = layoutConfig
    ? document.querySelector(layoutConfig.selector)
    : null;
  const insertBeforeTarget =
    layout && layoutConfig.insertBefore
      ? document.querySelector(layoutConfig.insertBefore)
      : null;

  if (insertBeforeTarget) {
    insertBeforeTarget.before(section);
  } else {
    footerEl.before(section);
  }

  if (!layout) return;

  const syncPanelWidth = () => {
    const styles = window.getComputedStyle(layout);
    const horizontalPadding = layoutConfig.contentBox
      ? (parseFloat(styles.paddingLeft) || 0) +
        (parseFloat(styles.paddingRight) || 0)
      : 0;
    const width = Math.round(
      layout.getBoundingClientRect().width - horizontalPadding
    );
    if (width > 0) section.style.maxWidth = `${width}px`;
  };

  syncPanelWidth();

  if ("ResizeObserver" in window) {
    new ResizeObserver(syncPanelWidth).observe(layout);
  } else {
    window.addEventListener("resize", syncPanelWidth);
  }
}

function initUpPageButton() {
  const btn = document.getElementById("up-page-btn");
  if (!btn) return;

  const baseBottom = parseFloat(getComputedStyle(btn).bottom) || 0;

  const toggle = () => {
    btn.classList.toggle("visible", window.scrollY > 300);
  };

  const pushAboveFooter = () => {
    const footer = document.querySelector(".footer");
    const overlap = footer
      ? window.innerHeight - footer.getBoundingClientRect().top
      : 0;
    btn.style.bottom = overlap > 0 ? `${baseBottom + overlap}px` : "";
  };

  const update = () => {
    toggle();
    pushAboveFooter();
  };

  window.addEventListener("scroll", update, { passive: true });
  window.addEventListener("resize", update);
  document.addEventListener("components-loaded", update);
  btn.addEventListener("click", () => {
    window.scrollTo({ top: 0, behavior: "smooth" });
  });
  update();
}

async function includeHTML() {
  const navbarEl = document.getElementById("navbar-placeholder");
  const footerEl = document.getElementById("footer-placeholder");

  const catalogPromise = loadToolCatalog();

  const promises = [];

  if (navbarEl) {
    promises.push(
      fetch("/ui/navbar.html")
        .then((r) => r.text())
        .then((html) => {
          navbarEl.innerHTML = html;
          playLogoIntro();
          return loadEditionLabel();
        })
    );
  }

  if (footerEl) {
    promises.push(
      fetch("/ui/footer.html")
        .then((r) => {
          if (!r.ok) throw new Error(`HTTP ${r.status}`);
          return r.text();
        })
        .then((html) => {
          footerEl.innerHTML = html;
          // Force a layout recalculation: Safari/iOS does not always reflow
          // flex containers when their innerHTML changes dynamically, which
          // could leave the footer unrendered or stuck off-screen.
          void footerEl.offsetHeight;
          stickFooterToBottom();
        })
    );
  }

  promises.push(
    fetch("/ui/up-page.html")
      .then((r) => r.text())
      .then((html) => {
        document.body.append(document.createRange().createContextualFragment(html));
        initUpPageButton();
      })
  );

  await Promise.all(promises);

  // Render the suggestions before measuring the footer again.
  renderToolSuggestions(await catalogPromise);

  // Stick the footer to the bottom on short pages, including on resize/rotation.
  stickFooterToBottom();
  window.addEventListener("resize", stickFooterToBottom);
  window.addEventListener("orientationchange", stickFooterToBottom);

  document.dispatchEvent(new Event("components-loaded"));
}

includeHTML();
