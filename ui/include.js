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

// Tool metadata used by the "Suggestions" panel shown at the bottom of every
// tool page. Keep descriptions in sync with the cards on the homepage.
const TOOL_CATALOG = {
  blur: {
    href: "/tools/blur/blur",
    emoji: "🎨",
    title: "Blur Image",
    description: "Protect privacy by blurring sensitive parts.",
  },
  calculator: {
    href: "/tools/calculator/calculator",
    emoji: "🧮",
    title: "Calculator",
    description: "Perform basic arithmetic calculations.",
  },
  clock: {
    href: "/tools/clock/clock",
    emoji: "🕐",
    title: "Clock",
    description: "A customizable clock with analog and digital display.",
  },
  "emoji-keyboard": {
    href: "/tools/emoji-keyboard/emoji-keyboard",
    emoji: "😀",
    title: "Emoji Keyboard",
    description: "Browse and copy emojis with one click.",
  },
  "keyboard-speed": {
    href: "/tools/keyboard-speed/keyboard-speed",
    emoji: "⌨️",
    title: "Typing Speed Test",
    description: "Measure your typing speed and accuracy.",
  },
  "new-year-countdown": {
    href: "/tools/new-year-countdown/new-year-countdown",
    emoji: "🎆",
    title: "New Year Countdown",
    description: "Time until and since New Year, in your timezone.",
  },
  note: {
    href: "/tools/note/note",
    emoji: "📝",
    title: "Notes",
    description: "Create, save, and manage your notes.",
  },
  "password-gen": {
    href: "/tools/password-gen/password-gen",
    emoji: "🔐",
    title: "Password Generator",
    description: "Generate secure passwords or passphrases.",
  },
  "qr-gen": {
    href: "/tools/qr-gen/qr-gen",
    emoji: "📱",
    title: "QR Generator",
    description: "Create custom QR codes for any link or text.",
  },
  timer: {
    href: "/tools/timer/timer",
    emoji: "⏱️",
    title: "Pomodoro Timer",
    description: "Stay focused with timed work sessions.",
  },
};

// Main layout of each tool. The suggestions panel copies the width of the
// visible tool content so it lines up with the cards instead of the page.
// `contentBox` removes the layout's horizontal padding (most tools use a
// padded wrapper); the calculator is itself the visible card.
const TOOL_LAYOUTS = {
  blur: { selector: ".blur-tool-layout", contentBox: true },
  calculator: { selector: ".calculator-container" },
  clock: { selector: ".clock-layout", contentBox: true },
  "emoji-keyboard": { selector: ".emoji-container", contentBox: true },
  "keyboard-speed": { selector: ".typing-layout", contentBox: true },
  "new-year-countdown": { selector: ".ny-wrap", contentBox: true },
  note: { selector: ".notes-layout", contentBox: true },
  "password-gen": { selector: ".blur-tool-layout", contentBox: true },
  "qr-gen": { selector: ".blur-tool-layout", contentBox: true },
  timer: { selector: ".blur-tool-layout", contentBox: true },
};

// Related tools for each tool page, most relevant first. Two to four entries
// are shown so the row never feels padded with irrelevant suggestions.
const TOOL_SUGGESTIONS = {
  blur: ["password-gen", "qr-gen"],
  calculator: ["note", "timer", "clock"],
  clock: ["timer", "new-year-countdown"],
  "emoji-keyboard": ["note", "keyboard-speed"],
  "keyboard-speed": ["note", "emoji-keyboard", "timer", "clock"],
  "new-year-countdown": ["clock", "timer", "note"],
  note: ["emoji-keyboard", "keyboard-speed", "timer", "calculator"],
  "password-gen": ["blur", "qr-gen"],
  "qr-gen": ["blur", "password-gen", "note"],
  timer: ["clock", "new-year-countdown", "keyboard-speed", "note"],
};

function getCurrentToolKey() {
  const match = window.location.pathname.match(/\/tools\/([^/]+)(?:\/|\.html)?/);
  return match ? match[1] : null;
}

function renderToolSuggestions() {
  const footerEl = document.getElementById("footer-placeholder");
  const toolKey = getCurrentToolKey();
  if (!footerEl || !toolKey) return;

  const keys = TOOL_SUGGESTIONS[toolKey];
  if (!keys || !keys.length) return;

  const cards = keys
    .map((key) => TOOL_CATALOG[key])
    .filter(Boolean)
    .map(
      (tool) => `
        <a class="suggestion-card" href="${tool.href}">
          <span class="suggestion-card-emoji" aria-hidden="true">${tool.emoji}</span>
          <span class="suggestion-card-title">${tool.title}</span>
          <span class="suggestion-card-desc">${tool.description}</span>
        </a>`
    )
    .join("");

  if (!cards) return;

  const section = document.createElement("section");
  section.className = "suggestions-panel";
  section.setAttribute("aria-labelledby", "suggestions-title");
  section.innerHTML = `
    <h2 class="suggestions-title" id="suggestions-title">Suggestions</h2>
    <div class="suggestions-grid">${cards}</div>
  `;

  footerEl.before(section);

  const layoutConfig = TOOL_LAYOUTS[toolKey];
  const layout = layoutConfig
    ? document.querySelector(layoutConfig.selector)
    : null;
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

async function includeHTML() {
  const navbarEl = document.getElementById("navbar-placeholder");
  const footerEl = document.getElementById("footer-placeholder");

  renderToolSuggestions();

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
        .catch(() => {
          // Fallback so the footer still shows if the fetch fails.
          footerEl.innerHTML = `<footer class="footer">
  <div class="footer-content">
    <div class="footer-copyright">
      Created by Drayko and maintained by RackRunner. Project under Unlicense.
    </div>
    <div class="footer-links">
      <a href="/pages/about" class="footer-link">About</a>
      <a href="/pages/philosophy" class="footer-link">Philosophy</a>
      <a href="/pages/privacy" class="footer-link">Privacy Policy</a>
      <a href="/pages/legal" class="footer-link">Legal Notice</a>
      <a href="/pages/terms" class="footer-link">Terms of Service</a>
    </div>
  </div>
</footer>`;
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
      })
  );

  await Promise.all(promises);

  // Stick the footer to the bottom on short pages, including on resize/rotation.
  stickFooterToBottom();
  window.addEventListener("resize", stickFooterToBottom);
  window.addEventListener("orientationchange", stickFooterToBottom);

  document.dispatchEvent(new Event("components-loaded"));
}

includeHTML();
