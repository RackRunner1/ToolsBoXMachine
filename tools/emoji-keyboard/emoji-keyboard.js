(function() {
const DATA_PATH = "./data/";

const SUPPORT_CANVAS_SIZE = 48;
const supportCanvas = document.createElement("canvas");
supportCanvas.width = SUPPORT_CANVAS_SIZE;
supportCanvas.height = SUPPORT_CANVAS_SIZE;
const supportCtx = supportCanvas.getContext("2d", { willReadFrequently: true });
const EMOJI_FONT =
  '32px "Apple Color Emoji", "Segoe UI Emoji", "Noto Color Emoji", "Twemoji Mozilla", sans-serif';
const supportedCache = new Map();
const missingGlyphMasks = new Map();

function drawEmojiForSupport(emoji, color) {
  supportCtx.clearRect(0, 0, SUPPORT_CANVAS_SIZE, SUPPORT_CANVAS_SIZE);
  supportCtx.fillStyle = color;
  supportCtx.fillText(emoji, 4, 4);
  return supportCtx.getImageData(0, 0, SUPPORT_CANVAS_SIZE, SUPPORT_CANVAS_SIZE).data;
}

function getGlyphMask(pixels) {
  const mask = new Uint8Array(SUPPORT_CANVAS_SIZE * SUPPORT_CANVAS_SIZE);
  for (let i = 0, p = 0; i < pixels.length; i += 4, p++) {
    mask[p] = pixels[i + 3] > 50 ? 1 : 0;
  }
  return mask;
}

function getMissingGlyphMask(emoji) {
  const sample = emoji.codePointAt(0) > 0xffff ? "\u{1EFFF}" : "\u{0378}";
  if (!missingGlyphMasks.has(sample)) {
    missingGlyphMasks.set(sample, getGlyphMask(drawEmojiForSupport(sample, "#000")));
  }
  return missingGlyphMasks.get(sample);
}

function maskSimilarity(a, b) {
  let intersection = 0;
  let total = 0;
  for (let i = 0; i < a.length; i++) {
    if (a[i] && b[i]) intersection++;
    total += a[i] + b[i];
  }
  return total === 0 ? 0 : (2 * intersection) / total;
}

function isEmojiSupported(emoji) {
  if (supportedCache.has(emoji)) return supportedCache.get(emoji);

  let supported = false;
  try {
    supportCtx.textBaseline = "top";
    supportCtx.font = EMOJI_FONT;

    // Unsupported sequences often fall back to their separate components.
    const singleEmojiWidth = supportCtx.measureText("\u{1F600}").width;
    if (
      singleEmojiWidth > 0 &&
      supportCtx.measureText(emoji).width > singleEmojiWidth * 1.4
    ) {
      supported = false;
    } else {
      // Color emoji glyphs ignore fillStyle; missing glyph boxes use it.
      const red = drawEmojiForSupport(emoji, "#f00");
      const blue = drawEmojiForSupport(emoji, "#00f");
      let hasInk = false;
      let usesFillColor = false;

      for (let i = 0; i < red.length; i += 4) {
        if (red[i + 3] !== 0 || blue[i + 3] !== 0) hasInk = true;
        if (
          red[i] !== blue[i] ||
          red[i + 1] !== blue[i + 1] ||
          red[i + 2] !== blue[i + 2] ||
          red[i + 3] !== blue[i + 3]
        ) {
          usesFillColor = true;
          break;
        }
      }

      if (hasInk && !usesFillColor) {
        // Some fallbacks draw the missing-glyph box as a color glyph, ignoring
        // fillStyle. Compare its shape against a known missing glyph.
        const mask = getGlyphMask(red);
        const missingMask = getMissingGlyphMask(emoji);
        supported = maskSimilarity(mask, missingMask) < 0.88;
      }
    }
  } catch {
    supported = true;
  }

  supportedCache.set(emoji, supported);
  return supported;
}

const grid = document.getElementById("emoji-grid");
const tabsContainer = document.getElementById("category-tabs");
const searchInput = document.getElementById("emoji-search");
const toast = document.getElementById("toast");
const pager = document.getElementById("emoji-pager");
const pagerPrev = document.getElementById("pager-prev");
const pagerNext = document.getElementById("pager-next");
const pagerInfo = document.getElementById("pager-info");
const PAGE_SIZE = 300;

let manifest = null;
let categories = [];
let activeCategory = 0;
let view = null;
let currentPage = 0;
let viewId = 0;
let toastTimeout = null;

const dataCache = new Map();
let allEmojis = null;
let allEmojisPromise = null;

function fetchData(file) {
  if (!dataCache.has(file)) {
    const request = fetch(DATA_PATH + file)
      .then((res) => {
        if (!res.ok) throw new Error("Failed to load " + file);
        return res.json();
      })
      .catch((err) => {
        dataCache.delete(file);
        throw err;
      });
    dataCache.set(file, request);
  }
  return dataCache.get(file);
}

function clamp(value, min, max) {
  return Math.min(Math.max(value, min), max);
}

function getPageFromUrl() {
  const page = parseInt(new URLSearchParams(location.search).get("page"), 10);
  return Number.isFinite(page) && page >= 1 ? page - 1 : 0;
}

function setUrlPage(page) {
  const url = new URL(location.href);
  if (page === null) url.searchParams.delete("page");
  else url.searchParams.set("page", page + 1);
  history.replaceState(null, "", url);
}

function showToast(text) {
  toast.textContent = text;
  toast.classList.add("show");
  clearTimeout(toastTimeout);
  toastTimeout = setTimeout(() => toast.classList.remove("show"), 1500);
}

function copyEmoji(emoji, cell) {
  const onCopied = () => {
    cell.classList.add("copied");
    setTimeout(() => cell.classList.remove("copied"), 300);
    showToast("Copied " + emoji + "!");
  };
  navigator.clipboard.writeText(emoji).then(onCopied).catch(() => {
    const range = document.createRange();
    range.selectNodeContents(cell);
    const sel = window.getSelection();
    sel.removeAllRanges();
    sel.addRange(range);
    document.execCommand("copy");
    sel.removeAllRanges();
    onCopied();
  });
}

function buildEmojiCell(emoji) {
  const cell = document.createElement("div");
  cell.className = "emoji-cell";
  cell.dataset.emoji = emoji;
  cell.textContent = emoji;
  return cell;
}

function renderGrid(items) {
  const fragment = document.createDocumentFragment();
  for (const emoji of items) {
    if (isEmojiSupported(emoji)) {
      fragment.appendChild(buildEmojiCell(emoji));
    }
  }
  grid.innerHTML = "";
  grid.appendChild(fragment);
}

grid.addEventListener("click", (event) => {
  const cell = event.target.closest(".emoji-cell");
  if (!cell) return;
  copyEmoji(cell.dataset.emoji, cell);
});

function renderMessage(text) {
  pager.hidden = true;
  grid.textContent = "";
  const message = document.createElement("div");
  message.className = "emoji-grid-message";
  message.textContent = typeof text === "string" ? text : String(text ?? "");
  grid.appendChild(message);
}

function renderPager() {
  const totalPages = view.totalPages;
  pager.hidden = totalPages <= 1;
  pagerInfo.textContent = (currentPage + 1) + " / " + totalPages;
  pagerPrev.disabled = currentPage === 0;
  pagerNext.disabled = currentPage >= totalPages - 1;
}

function renderView() {
  const id = ++viewId;
  view.load(currentPage).then((items) => {
    if (id !== viewId) return;
    renderGrid(items);
    renderPager();
  }).catch(() => {
    if (id === viewId) renderMessage("Could not load emojis");
  });
}

function showAll(page) {
  view = {
    isAll: true,
    totalPages: manifest.totalPages,
    load: (p) => fetchData("pages/" + (p + 1) + ".json"),
  };
  currentPage = clamp(page, 0, view.totalPages - 1);
  setUrlPage(currentPage);
  renderView();
}

function showCategory(index) {
  const cat = categories[index];
  view = {
    isAll: false,
    totalPages: 1,
    load: () => fetchData(cat.file),
  };
  currentPage = 0;
  setUrlPage(null);
  renderView();
}

function renderEmojis(index) {
  if (index === 0) showAll(0);
  else showCategory(index);
}

let activeTabButtons = [];

function renderTabs() {
  const fragment = document.createDocumentFragment();
  activeTabButtons = [];
  categories.forEach((cat, i) => {
    const btn = document.createElement("button");
    btn.className = "category-tab" + (i === activeCategory ? " active" : "");
    btn.textContent = cat.name;
    btn.addEventListener("click", () => {
      setActiveCategory(i);
      searchInput.value = "";
    });
    activeTabButtons.push(btn);
    fragment.appendChild(btn);
  });
  tabsContainer.innerHTML = "";
  tabsContainer.appendChild(fragment);
  scrollActiveTabIntoView();
}

function setActiveCategory(i) {
  activeTabButtons[activeCategory].classList.remove("active");
  activeCategory = i;
  activeTabButtons[i].classList.add("active");
  renderEmojis(i);
  scrollActiveTabIntoView();
}

function scrollActiveTabIntoView() {
  activeTabButtons[activeCategory].scrollIntoView({ behavior: "smooth", block: "nearest", inline: "center" });
}

let emojiNameMap = null;
let emojiNamesPromise = null;

function loadScript(src) {
  return new Promise((resolve) => {
    const script = document.createElement("script");
    script.src = src;
    script.onload = resolve;
    script.onerror = resolve;
    document.head.appendChild(script);
  });
}

function loadEmojiNames() {
  if (!emojiNamesPromise) {
    emojiNamesPromise = Promise.all([
      loadScript("./emoji-names.js"),
      loadScript("./emoji-keywords.js"),
    ]).then(() => {
      const names = window.__emojiNames || {};
      const keywords = window.__emojiKeywords || {};
      emojiNameMap = new Map();
      for (const emoji of new Set([...Object.keys(names), ...Object.keys(keywords)])) {
        emojiNameMap.set(emoji, [names[emoji], keywords[emoji]].filter(Boolean).join(" "));
      }
    });
  }
  return emojiNamesPromise;
}

function loadAllEmojis() {
  if (!allEmojisPromise) {
    const requests = [];
    for (let i = 0; i < manifest.totalPages; i++) {
      requests.push(fetchData("pages/" + (i + 1) + ".json"));
    }
    allEmojisPromise = Promise.all(requests)
      .then((chunks) => {
        allEmojis = chunks.flat();
      })
      .catch((err) => {
        allEmojisPromise = null;
        throw err;
      });
  }
  return allEmojisPromise;
}

function getEmojiName(emoji) {
  return emojiNameMap.get(emoji) || "";
}

function filterEmojis(query) {
  const q = query.toLowerCase().trim();
  if (!q) {
    renderEmojis(activeCategory);
    return;
  }

  const id = ++viewId;
  renderMessage("Loading search data...");
  Promise.all([loadEmojiNames(), loadAllEmojis()]).then(() => {
    if (id !== viewId) return;
    doFilter(q);
  }).catch(() => {
    if (id === viewId) renderMessage("Could not load search data");
  });
}

function doFilter(q) {
  const filtered = [];
  for (const emoji of allEmojis) {
    const matches =
      emoji.includes(q) ||
      emoji.codePointAt(0).toString(16).includes(q) ||
      getEmojiName(emoji).includes(q);
    if (matches && isEmojiSupported(emoji)) {
      filtered.push(emoji);
    }
  }

  if (filtered.length === 0) {
    view = null;
    renderMessage("No emojis found");
    return;
  }

  view = {
    isAll: false,
    totalPages: Math.ceil(filtered.length / PAGE_SIZE),
    load: (p) => Promise.resolve(filtered.slice(p * PAGE_SIZE, (p + 1) * PAGE_SIZE)),
  };
  currentPage = 0;
  setUrlPage(null);
  renderView();
}

let searchDebounce = null;
searchInput.addEventListener("input", () => {
  clearTimeout(searchDebounce);
  searchDebounce = setTimeout(() => filterEmojis(searchInput.value), 150);
});
searchInput.focus();

document.getElementById("tab-arrow-left").addEventListener("click", () => {
  tabsContainer.scrollBy({ left: -200, behavior: "smooth" });
});

document.getElementById("tab-arrow-right").addEventListener("click", () => {
  tabsContainer.scrollBy({ left: 200, behavior: "smooth" });
});

function scrollGridIntoView() {
  // The navbar is fixed, so leave room for it (plus a little breathing space)
  // instead of aligning the grid with the very top of the viewport.
  const navbarHeight = document.querySelector(".navbar")?.offsetHeight || 0;
  const top = grid.getBoundingClientRect().top + window.scrollY - navbarHeight - 16;
  window.scrollTo({ top: Math.max(top, 0), behavior: "smooth" });
}

function changePage(delta) {
  currentPage = clamp(currentPage + delta, 0, view.totalPages - 1);
  if (view.isAll) setUrlPage(currentPage);
  renderView();
  scrollGridIntoView();
}

pagerPrev.addEventListener("click", () => changePage(-1));
pagerNext.addEventListener("click", () => changePage(1));

fetchData("index.json").then((data) => {
  manifest = data;
  categories = [{ name: "All" }, ...manifest.categories];
  renderTabs();
  showAll(getPageFromUrl());
}).catch(() => renderMessage("Could not load emojis"));
})();
