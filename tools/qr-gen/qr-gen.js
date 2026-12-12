import { encodeQR } from "./qr-encoder.js";
import { renderQR } from "./qr-render.js";

/* ------------------------------------------------------------------ */
/* State                                                               */
/* ------------------------------------------------------------------ */

const STEPS = ["Content", "Colors", "Dots", "Markers", "Centers", "Logo", "Export"];
const PREVIEW_SIZE = 1024;
const DEFAULT_HINT =
  "Works with links, plain text, Wi-Fi details, contact cards and more.";

const state = {
  step: 0,
  content: "",
  fg: "#000000",
  bg: "#ffffff",
  dotStyle: "square",
  markerStyle: "square",
  centerStyle: "square",
  logo: null,
  resolution: 1024,
  modules: null,
  encodeError: null,
};

const PRESETS = [
  { name: "Classic", fg: "#000000", bg: "#ffffff" },
  { name: "Ink", fg: "#0f172a", bg: "#f8fafc" },
  { name: "Blue", fg: "#1d4ed8", bg: "#ffffff" },
  { name: "Violet", fg: "#7c3aed", bg: "#f5f3ff" },
  { name: "Emerald", fg: "#047857", bg: "#ecfdf5" },
  { name: "Rose", fg: "#be123c", bg: "#fff1f2" },
  { name: "Inverted", fg: "#ffffff", bg: "#0f172a" },
];

const DOT_STYLES = [
  { value: "square", label: "Square" },
  { value: "dots", label: "Dots" },
  { value: "rounded", label: "Rounded" },
  { value: "extra-rounded", label: "Extra rounded" },
  { value: "classy", label: "Classy" },
  { value: "classy-rounded", label: "Classy rounded" },
];

const MARKER_STYLES = [
  { value: "square", label: "Square" },
  { value: "rounded", label: "Rounded" },
  { value: "extra-rounded", label: "Extra rounded" },
  { value: "dot", label: "Circle" },
  { value: "dots", label: "Dots" },
  { value: "classy", label: "Classy" },
  { value: "classy-rounded", label: "Classy rounded" },
];

const CENTER_STYLES = [
  { value: "square", label: "Square" },
  { value: "dot", label: "Round" },
  { value: "rounded", label: "Rounded" },
  { value: "extra-rounded", label: "Extra rounded" },
  { value: "dots", label: "Dots" },
  { value: "classy", label: "Classy" },
  { value: "classy-rounded", label: "Classy rounded" },
];

/** A 7×7 finder pattern used to render marker thumbnails. */
const FINDER_MODULES = [
  [1, 1, 1, 1, 1, 1, 1],
  [1, 0, 0, 0, 0, 0, 1],
  [1, 0, 0, 0, 0, 0, 1],
  [1, 0, 0, 0, 0, 0, 1],
  [1, 0, 0, 0, 0, 0, 1],
  [1, 0, 0, 0, 0, 0, 1],
  [1, 1, 1, 1, 1, 1, 1],
];

const DOT_PREVIEW_MODULES = encodeQR("QR CODE", "Q");

/* ------------------------------------------------------------------ */
/* Elements                                                            */
/* ------------------------------------------------------------------ */

const el = {
  steps: Array.from(document.querySelectorAll(".qr-step")),
  stepCount: document.getElementById("qr-step-count"),
  stepName: document.getElementById("qr-step-name"),
  progressTrack: document.getElementById("qr-progress-track"),
  progressFill: document.getElementById("qr-progress-fill"),
  text: document.getElementById("qr-text"),
  paste: document.getElementById("qr-paste"),
  hint: document.getElementById("qr-content-hint"),
  colorFg: document.getElementById("qr-color-fg"),
  colorBg: document.getElementById("qr-color-bg"),
  swatchFg: document.getElementById("qr-swatch-fg"),
  swatchBg: document.getElementById("qr-swatch-bg"),
  hexFg: document.getElementById("qr-hex-fg"),
  hexBg: document.getElementById("qr-hex-bg"),
  presets: document.getElementById("qr-presets"),
  contrastWarning: document.getElementById("qr-contrast-warning"),
  dotOptions: document.getElementById("qr-dot-options"),
  markerOptions: document.getElementById("qr-marker-options"),
  centerOptions: document.getElementById("qr-center-options"),
  logoDropzone: document.getElementById("qr-logo-dropzone"),
  logoInput: document.getElementById("qr-logo"),
  logoCard: document.getElementById("qr-logo-card"),
  logoThumb: document.getElementById("qr-logo-thumb"),
  logoName: document.getElementById("qr-logo-name"),
  logoRemove: document.getElementById("qr-logo-remove"),
  resolutionGroup: document.getElementById("qr-resolution"),
  summaryContent: document.getElementById("qr-summary-content"),
  summaryColors: document.getElementById("qr-summary-colors"),
  summaryStyle: document.getElementById("qr-summary-style"),
  summaryLogo: document.getElementById("qr-summary-logo"),
  download: document.getElementById("qr-download"),
  copy: document.getElementById("qr-copy"),
  copyIcon: document.getElementById("qr-copy-icon-copy"),
  copyCheck: document.getElementById("qr-copy-icon-check"),
  copyLabel: document.getElementById("qr-copy-label"),
  exportStatus: document.getElementById("qr-export-status"),
  back: document.getElementById("qr-back"),
  next: document.getElementById("qr-next"),
  restart: document.getElementById("qr-restart"),
  qrcode: document.getElementById("qrcode"),
  container: document.getElementById("qr-container"),
  placeholder: document.getElementById("qr-placeholder"),
  placeholderTitle: document.querySelector("#qr-placeholder strong"),
  placeholderText: document.querySelector("#qr-placeholder span"),
  previewStatus: document.getElementById("qr-preview-status"),
  previewResolution: document.getElementById("qr-preview-resolution"),
};

/* ------------------------------------------------------------------ */
/* QR rendering                                                        */
/* ------------------------------------------------------------------ */

/**
 * Render the code with a proper 4-module quiet zone regardless of the
 * requested output size.
 */
function quietZoneMargin(size, count) {
  const moduleSize = Math.max(1, Math.floor(size / (count + 8)));
  return Math.max(1, Math.floor((size - moduleSize * count) / 2));
}

function renderOptions(size, margin) {
  return {
    size,
    margin,
    bgColor: state.bg,
    dotsColor: state.fg,
    dotsType: state.dotStyle,
    cornersSquareType: state.markerStyle,
    cornersSquareColor: state.fg,
    cornersDotType: state.centerStyle,
    cornersDotColor: state.fg,
    logo: state.logo,
    logoMargin: Math.max(2, Math.round(size * 0.008)),
  };
}

function analyzeContent() {
  const text = state.content.trim();

  if (!text) {
    state.modules = null;
    state.encodeError = null;
    return;
  }

  try {
    state.modules = encodeQR(text, "Q");
    state.encodeError = null;
  } catch (error) {
    state.modules = null;
    state.encodeError = error;
  }
}

function showEmptyPreview() {
  el.qrcode.replaceChildren();
  el.container.classList.add("is-empty");
  el.placeholder.hidden = false;
  el.placeholderTitle.textContent = "Your QR code appears here";
  el.placeholderText.textContent = "Start by adding a link or some text.";
  el.previewStatus.textContent = "Waiting for content";
}

function showErrorPreview() {
  el.qrcode.replaceChildren();
  el.container.classList.add("is-empty");
  el.placeholder.hidden = false;
  el.placeholderTitle.textContent = "Content is too long";
  el.placeholderText.textContent = "Shorten your text so it fits in a single QR code.";
  el.previewStatus.textContent = "Content too long";
}

function previewLabel(text) {
  try {
    const url = new URL(text);
    if (url.hostname) return url.hostname.replace(/^www\./, "");
  } catch {
    /* not a URL — fall through */
  }

  return text.length > 38 ? `${text.slice(0, 38)}…` : text;
}

function refreshPreview() {
  analyzeContent();
  updateContentHint();
  updateNav();

  if (!state.content.trim()) {
    showEmptyPreview();
    return;
  }

  if (state.encodeError || !state.modules) {
    showErrorPreview();
    return;
  }

  const margin = quietZoneMargin(PREVIEW_SIZE, state.modules.length);
  const { canvas } = renderQR(state.modules, renderOptions(PREVIEW_SIZE, margin));

  el.qrcode.replaceChildren(canvas);
  el.container.classList.remove("is-empty");
  el.placeholder.hidden = true;
  el.previewStatus.textContent = previewLabel(state.content.trim());
}

let rafId = null;
let typingTimer = null;

function schedulePreview() {
  if (rafId) return;
  rafId = requestAnimationFrame(() => {
    rafId = null;
    refreshPreview();
  });
}

function scheduleTypingPreview() {
  clearTimeout(typingTimer);
  typingTimer = setTimeout(refreshPreview, 240);
}

/* ------------------------------------------------------------------ */
/* Navigation                                                          */
/* ------------------------------------------------------------------ */

function isLastStep() {
  return state.step === STEPS.length - 1;
}

function contentReady() {
  return !!state.content.trim() && !state.encodeError;
}

function updateNav() {
  el.back.disabled = state.step === 0;
  el.next.hidden = isLastStep();
  el.restart.hidden = !isLastStep();
  el.next.disabled = !contentReady();
}

function setStep(index) {
  state.step = Math.min(Math.max(index, 0), STEPS.length - 1);

  el.steps.forEach((section, i) => {
    section.hidden = i !== state.step;
  });

  const human = state.step + 1;
  const total = STEPS.length;
  el.stepCount.textContent = `Step ${human} of ${total}`;
  el.stepName.textContent = STEPS[state.step];
  el.progressFill.style.width = `${(human / total) * 100}%`;
  el.progressTrack.setAttribute("aria-valuenow", String(human));
  el.progressTrack.setAttribute("aria-valuetext", `Step ${human} of ${total}: ${STEPS[state.step]}`);

  if (isLastStep()) {
    updateSummary();
    updateResolutionUI();
    el.exportStatus.textContent = "";
  }

  updateNav();

  const heading = el.steps[state.step]?.querySelector(".qr-step-title");
  if (heading) {
    heading.tabIndex = -1;
    heading.focus({ preventScroll: true });
  }
}

/* ------------------------------------------------------------------ */
/* Content step                                                        */
/* ------------------------------------------------------------------ */

function updateContentHint() {
  if (state.encodeError) {
    el.hint.textContent =
      "That's too much content for one QR code. Try shortening it or splitting it up.";
    el.hint.classList.add("is-error");
    el.text.setAttribute("aria-invalid", "true");
    return;
  }

  el.hint.textContent = DEFAULT_HINT;
  el.hint.classList.remove("is-error");
  el.text.setAttribute("aria-invalid", "false");
}

el.text.addEventListener("input", () => {
  state.content = el.text.value;
  analyzeContent();
  updateContentHint();
  updateNav();
  scheduleTypingPreview();
});

el.text.addEventListener("keydown", (event) => {
  if (event.key === "Enter" && !el.next.hidden && !el.next.disabled) {
    event.preventDefault();
    el.next.click();
  }
});

el.paste.addEventListener("click", async () => {
  try {
    const text = await navigator.clipboard.readText();
    if (!text.trim()) {
      el.text.focus();
      return;
    }
    el.text.value = text.trim();
    state.content = el.text.value;
    analyzeContent();
    updateContentHint();
    updateNav();
    refreshPreview();
    el.text.focus();
  } catch {
    el.text.focus();
    el.text.select();
  }
});

/* ------------------------------------------------------------------ */
/* Colors step                                                         */
/* ------------------------------------------------------------------ */

function hexToRgb(hex) {
  const value = hex.replace("#", "");
  const full = value.length === 3 ? value.split("").map((c) => c + c).join("") : value;
  return {
    r: parseInt(full.slice(0, 2), 16),
    g: parseInt(full.slice(2, 4), 16),
    b: parseInt(full.slice(4, 6), 16),
  };
}

function relativeLuminance(hex) {
  const { r, g, b } = hexToRgb(hex);
  const channel = (value) => {
    const s = value / 255;
    return s <= 0.04045 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
  };
  return 0.2126 * channel(r) + 0.7152 * channel(g) + 0.0722 * channel(b);
}

function contrastRatio(a, b) {
  const la = relativeLuminance(a);
  const lb = relativeLuminance(b);
  const lighter = Math.max(la, lb);
  const darker = Math.min(la, lb);
  return (lighter + 0.05) / (darker + 0.05);
}

function syncColors() {
  el.colorFg.value = state.fg;
  el.colorBg.value = state.bg;
  el.swatchFg.style.backgroundColor = state.fg;
  el.swatchBg.style.backgroundColor = state.bg;
  el.hexFg.textContent = state.fg.toUpperCase();
  el.hexBg.textContent = state.bg.toUpperCase();

  Array.from(el.presets.children).forEach((button) => {
    const active = button.dataset.fg === state.fg && button.dataset.bg === state.bg;
    button.classList.toggle("is-active", active);
  });

  el.contrastWarning.hidden = contrastRatio(state.fg, state.bg) >= 3;
}

el.colorFg.addEventListener("input", () => {
  state.fg = el.colorFg.value;
  syncColors();
  schedulePreview();
});

el.colorBg.addEventListener("input", () => {
  state.bg = el.colorBg.value;
  syncColors();
  schedulePreview();
});

PRESETS.forEach((preset) => {
  const button = document.createElement("button");
  button.type = "button";
  button.className = "qr-preset";
  button.title = preset.name;
  button.dataset.fg = preset.fg;
  button.dataset.bg = preset.bg;
  button.style.background = `linear-gradient(135deg, ${preset.fg} 0 50%, ${preset.bg} 50% 100%)`;
  button.setAttribute(
    "aria-label",
    `${preset.name} palette — foreground ${preset.fg}, background ${preset.bg}`,
  );
  button.addEventListener("click", () => {
    state.fg = preset.fg;
    state.bg = preset.bg;
    syncColors();
    refreshPreview();
  });
  el.presets.append(button);
});

/* ------------------------------------------------------------------ */
/* Style steps                                                         */
/* ------------------------------------------------------------------ */

function makeThumb(modules, overrides = {}) {
  const { canvas } = renderQR(modules, {
    size: 168,
    margin: 0,
    bgColor: "#ffffff",
    dotsColor: "#0f172a",
    dotsType: "square",
    cornersSquareType: "square",
    cornersSquareColor: "#0f172a",
    cornersDotType: "square",
    cornersDotColor: "#0f172a",
    logo: null,
    logoMargin: 0,
    ...overrides,
  });

  canvas.setAttribute("aria-hidden", "true");
  return canvas;
}

function buildOptions(container, items, stateKey, thumbFactory) {
  items.forEach((item) => {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "qr-option";
    button.dataset.value = item.value;

    const label = document.createElement("span");
    label.textContent = item.label;

    button.append(thumbFactory(item.value), label);
    button.setAttribute("aria-pressed", String(state[stateKey] === item.value));
    button.classList.toggle("is-active", state[stateKey] === item.value);

    button.addEventListener("click", () => {
      state[stateKey] = item.value;
      Array.from(container.children).forEach((other) => {
        const active = other === button;
        other.classList.toggle("is-active", active);
        other.setAttribute("aria-pressed", String(active));
      });
      refreshPreview();
    });

    container.append(button);
  });
}

function syncOptionGrids() {
  const sync = (container, stateKey) => {
    Array.from(container.children).forEach((button) => {
      const active = button.dataset.value === state[stateKey];
      button.classList.toggle("is-active", active);
      button.setAttribute("aria-pressed", String(active));
    });
  };

  sync(el.dotOptions, "dotStyle");
  sync(el.markerOptions, "markerStyle");
  sync(el.centerOptions, "centerStyle");
}

buildOptions(el.dotOptions, DOT_STYLES, "dotStyle", (value) =>
  makeThumb(DOT_PREVIEW_MODULES, { dotsType: value }),
);

buildOptions(el.markerOptions, MARKER_STYLES, "markerStyle", (value) =>
  makeThumb(FINDER_MODULES, {
    cornersSquareType: value,
    cornersDotType: value === "dot" ? "dot" : "square",
  }),
);

buildOptions(el.centerOptions, CENTER_STYLES, "centerStyle", (value) =>
  makeThumb(FINDER_MODULES, { cornersDotType: value }),
);

/* ------------------------------------------------------------------ */
/* Logo step                                                           */
/* ------------------------------------------------------------------ */

function setLogo(dataUrl, name) {
  state.logo = dataUrl;
  el.logoThumb.src = dataUrl;
  el.logoName.textContent = name;
  el.logoCard.hidden = false;
  el.logoDropzone.hidden = true;
  refreshPreview();
}

function clearLogo() {
  state.logo = null;
  el.logoThumb.removeAttribute("src");
  el.logoCard.hidden = true;
  el.logoDropzone.hidden = false;
  el.logoInput.value = "";
  refreshPreview();
}

function loadLogoFile(file) {
  if (!file || !file.type.startsWith("image/")) return;

  const reader = new FileReader();
  reader.onload = () => setLogo(reader.result, file.name);
  reader.readAsDataURL(file);
}

el.logoInput.addEventListener("change", () => {
  loadLogoFile(el.logoInput.files[0]);
});

["dragenter", "dragover"].forEach((type) => {
  el.logoDropzone.addEventListener(type, (event) => {
    event.preventDefault();
    el.logoDropzone.classList.add("is-dragover");
  });
});

["dragleave", "dragend"].forEach((type) => {
  el.logoDropzone.addEventListener(type, () => {
    el.logoDropzone.classList.remove("is-dragover");
  });
});

el.logoDropzone.addEventListener("drop", (event) => {
  event.preventDefault();
  el.logoDropzone.classList.remove("is-dragover");
  loadLogoFile(event.dataTransfer.files[0]);
});

el.logoRemove.addEventListener("click", clearLogo);

/* ------------------------------------------------------------------ */
/* Export step                                                         */
/* ------------------------------------------------------------------ */

const STYLE_LABELS = {
  square: "Square",
  dots: "Dots",
  rounded: "Rounded",
  "extra-rounded": "Extra rounded",
  dot: "Round",
  classy: "Classy",
  "classy-rounded": "Classy rounded",
};

function makeSwatch(color) {
  const swatch = document.createElement("span");
  swatch.className = "qr-summary-swatch";
  swatch.style.backgroundColor = color;
  swatch.title = color;
  return swatch;
}

function updateSummary() {
  const text = state.content.trim() || "—";
  el.summaryContent.textContent = text;
  el.summaryContent.title = text === "—" ? "" : text;

  el.summaryColors.replaceChildren(makeSwatch(state.fg), makeSwatch(state.bg));

  el.summaryStyle.textContent = [
    STYLE_LABELS[state.dotStyle],
    STYLE_LABELS[state.markerStyle],
    STYLE_LABELS[state.centerStyle],
  ].join(" · ");

  el.summaryLogo.textContent = state.logo ? "Added" : "None";
}

function updateResolutionUI() {
  Array.from(el.resolutionGroup.children).forEach((button) => {
    const active = Number(button.dataset.resolution) === state.resolution;
    button.classList.toggle("is-active", active);
    button.setAttribute("aria-pressed", String(active));
  });

  el.previewResolution.textContent = `${state.resolution} × ${state.resolution} px`;
}

el.resolutionGroup.addEventListener("click", (event) => {
  const button = event.target.closest("button[data-resolution]");
  if (!button) return;

  state.resolution = Number(button.dataset.resolution);
  updateResolutionUI();
});

function buildExportQR() {
  const text = state.content.trim();
  if (!text) throw new Error("No content available");

  const modules = encodeQR(text, "Q");
  const size = state.resolution;
  const margin = quietZoneMargin(size, modules.length);
  return renderQR(modules, renderOptions(size, margin));
}

function exportFilename() {
  try {
    const url = new URL(state.content.trim());
    if (url.hostname) {
      const host = url.hostname.replace(/^www\./, "").replace(/[^a-z0-9.-]+/gi, "-");
      return `${host}-qr-code.png`;
    }
  } catch {
    /* not a URL */
  }
  return "tbxm-qr-code.png";
}

function setExportStatus(message, isError = false) {
  el.exportStatus.textContent = message;
  el.exportStatus.classList.toggle("is-error", isError);
}

el.download.addEventListener("click", async () => {
  try {
    const { toBlob } = buildExportQR();
    const blob = await toBlob();
    if (!blob) throw new Error("Empty export");

    const link = document.createElement("a");
    link.href = URL.createObjectURL(blob);
    link.download = exportFilename();
    document.body.append(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(link.href), 1000);

    setExportStatus(`PNG saved · ${state.resolution} × ${state.resolution} px`);
  } catch {
    setExportStatus("Couldn't build the QR code — check your content first.", true);
  }
});

let copyResetTimer = null;

function showCopiedState() {
  clearTimeout(copyResetTimer);
  el.copyIcon.hidden = true;
  el.copyCheck.hidden = false;
  el.copyLabel.textContent = "Copied to clipboard!";

  copyResetTimer = setTimeout(() => {
    el.copyIcon.hidden = false;
    el.copyCheck.hidden = true;
    el.copyLabel.textContent = "Copy image";
  }, 2200);
}

el.copy.addEventListener("click", async () => {
  if (!navigator.clipboard?.write || typeof ClipboardItem === "undefined") {
    setExportStatus("Copying isn't supported in this browser — use Download instead.", true);
    return;
  }

  try {
    const { toBlob } = buildExportQR();
    const blob = await toBlob();
    if (!blob) throw new Error("Empty export");

    await navigator.clipboard.write([new ClipboardItem({ "image/png": blob })]);
    setExportStatus("");
    showCopiedState();
  } catch {
    setExportStatus("Couldn't copy the image — use Download instead.", true);
  }
});

/* ------------------------------------------------------------------ */
/* Navigation events                                                   */
/* ------------------------------------------------------------------ */

el.back.addEventListener("click", () => {
  if (state.step > 0) setStep(state.step - 1);
});

el.next.addEventListener("click", () => {
  if (!contentReady()) return;
  if (!isLastStep()) setStep(state.step + 1);
});

function resetAll() {
  state.step = 0;
  state.content = "";
  state.fg = "#000000";
  state.bg = "#ffffff";
  state.dotStyle = "square";
  state.markerStyle = "square";
  state.centerStyle = "square";
  state.logo = null;
  state.resolution = 1024;

  el.text.value = "";
  el.logoInput.value = "";
  el.logoThumb.removeAttribute("src");
  el.logoCard.hidden = true;
  el.logoDropzone.hidden = false;
  setExportStatus("");
  clearTimeout(copyResetTimer);
  el.copyIcon.hidden = false;
  el.copyCheck.hidden = true;
  el.copyLabel.textContent = "Copy image";

  syncColors();
  syncOptionGrids();
  updateResolutionUI();
  setStep(0);
  refreshPreview();
  el.text.focus({ preventScroll: true });
}

el.restart.addEventListener("click", resetAll);

/* ------------------------------------------------------------------ */
/* Init                                                                */
/* ------------------------------------------------------------------ */

syncColors();
updateResolutionUI();
setStep(0);
refreshPreview();
