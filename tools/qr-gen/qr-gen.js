import { encodeQR } from "./qr-encoder.js";
import { renderQR } from "./qr-render.js";

/* ------------------------------------------------------------------ */
/* State                                                               */
/* ------------------------------------------------------------------ */

const STEPS = ["Type", "Content", "Colors", "Dots", "Markers", "Centers", "Logo", "Export"];
const PREVIEW_SIZE = 1024;

const TYPES = [
  {
    id: "url",
    label: "URL / Link",
    title: "Where should it go?",
    desc: "Enter a link — your QR code will open it when scanned.",
    hint: "Works with any website link. We'll add https:// if you leave it out.",
    empty: "Start by adding a link.",
    icon: '<path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71"/><path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71"/>',
  },
  {
    id: "text",
    label: "Plain text",
    title: "What should it say?",
    desc: "Add any text — a note, a code, or a short message.",
    hint: "Plain text is shown directly on the scanner's screen.",
    empty: "Start by typing some text.",
    icon: '<polyline points="4 7 4 4 20 4 20 7"/><line x1="9" x2="15" y1="20" y2="20"/><line x1="12" x2="12" y1="4" y2="20"/>',
  },
  {
    id: "wifi",
    label: "Wi-Fi",
    title: "Share a Wi-Fi network",
    desc: "Phones can join the network simply by scanning the code.",
    hint: "SSID is the network name. Leave the password empty for open networks.",
    empty: "Start by entering the network name.",
    icon: '<path d="M12 20h.01"/><path d="M2 8.82a15 15 0 0 1 20 0"/><path d="M5 12.859a10 10 0 0 1 14 0"/><path d="M8.5 16.429a5 5 0 0 1 7 0"/>',
  },
  {
    id: "email",
    label: "Email",
    title: "Write an email",
    desc: "Scanning opens a new email addressed to you.",
    hint: "Only the recipient is required — subject and message are optional.",
    empty: "Start by adding a recipient.",
    icon: '<rect width="20" height="16" x="2" y="4" rx="2"/><path d="m22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7"/>',
  },
  {
    id: "sms",
    label: "SMS",
    title: "Send a text message",
    desc: "Scanning starts a text message to your number.",
    hint: "Enter the phone number in international format when possible.",
    empty: "Start by adding a phone number.",
    icon: '<path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/><path d="M8 10h.01"/><path d="M12 10h.01"/><path d="M16 10h.01"/>',
  },
  {
    id: "phone",
    label: "Phone",
    title: "Share a phone number",
    desc: "Scanning opens the dialer with your number ready to call.",
    hint: "Include the country code for international numbers, e.g. +33 6 12 34 56 78.",
    empty: "Start by adding a phone number.",
    icon: '<path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z"/>',
  },
  {
    id: "vcard",
    label: "Contact",
    title: "Create a contact card",
    desc: "Scanning lets people save your details straight to their contacts.",
    hint: "Add at least a first or last name, then any details you want to share.",
    empty: "Start by adding a name.",
    icon: '<path d="M19 21v-2a4 4 0 0 0-4-4H9a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/>',
  },
  {
    id: "event",
    label: "Event",
    title: "Invite people to an event",
    desc: "Scanning adds the event to the phone's calendar.",
    hint: "The event name and start time are required.",
    empty: "Start by naming your event and setting a start time.",
    icon: '<path d="M8 2v4"/><path d="M16 2v4"/><rect width="18" height="18" x="3" y="4" rx="2"/><path d="M3 10h18"/>',
  },
  {
    id: "location",
    label: "Location",
    title: "Pin a location",
    desc: "Scanning opens the coordinates in a maps app.",
    hint: "Enter decimal coordinates, e.g. latitude 48.8584 and longitude 2.2945.",
    empty: "Start by entering latitude and longitude.",
    icon: '<path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0Z"/><circle cx="12" cy="10" r="3"/>',
  },
];

const state = {
  step: 0,
  type: "url",
  content: "",
  payloadError: null,
  payloadSummary: "—",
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
  typeOptions: document.getElementById("qr-type-options"),
  contentStep: document.querySelector('.qr-step[data-step="1"]'),
  contentTitle: document.getElementById("qr-step-title-1"),
  contentDesc: document.getElementById("qr-step-desc-1"),
  panels: Array.from(document.querySelectorAll(".qr-type-panel")),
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
  resolutionThumb: document.getElementById("qr-resolution-thumb"),
  summaryType: document.getElementById("qr-summary-type"),
  summaryContent: document.getElementById("qr-summary-content"),
  summaryColors: document.getElementById("qr-summary-colors"),
  summaryStyle: document.getElementById("qr-summary-style"),
  summaryLogo: document.getElementById("qr-summary-logo"),
  download: document.getElementById("qr-download"),
  copy: document.getElementById("qr-copy"),
  copyLabel: document.getElementById("qr-copy-label"),
  exportStatus: document.getElementById("qr-export-status"),
  back: document.getElementById("qr-back"),
  next: document.getElementById("qr-next"),
  qrcode: document.getElementById("qrcode"),
  container: document.getElementById("qr-container"),
  placeholder: document.getElementById("qr-placeholder"),
  placeholderTitle: document.querySelector("#qr-placeholder strong"),
  placeholderText: document.querySelector("#qr-placeholder span"),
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
  el.placeholderText.textContent = getActiveType().empty;
}

function showErrorPreview() {
  el.qrcode.replaceChildren();
  el.container.classList.add("is-empty");
  el.placeholder.hidden = false;
  el.placeholderTitle.textContent = "Content is too long";
  el.placeholderText.textContent = "Shorten your content so it fits in a single QR code.";
}

function refreshPreview() {
  syncContentState();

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
  return !!state.content.trim() && !state.encodeError && !state.payloadError;
}

function canLeaveCurrentStep() {
  return state.step === 0 || contentReady();
}

function updateNav() {
  el.back.disabled = state.step === 0;
  el.next.hidden = isLastStep();
  el.next.disabled = !canLeaveCurrentStep();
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
/* Type step                                                           */
/* ------------------------------------------------------------------ */

function getActiveType() {
  return TYPES.find((type) => type.id === state.type) || TYPES[0];
}

function buildTypeOptions() {
  TYPES.forEach((type) => {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "qr-type-option";
    button.dataset.type = type.id;
    button.title = type.desc;
    button.setAttribute("aria-pressed", "false");

    const icon = document.createElement("span");
    icon.className = "qr-type-icon";
    icon.setAttribute("aria-hidden", "true");
    const parsed = new DOMParser().parseFromString(
      `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">${type.icon}</svg>`,
      "image/svg+xml"
    );
    if (parsed.documentElement && parsed.documentElement.nodeName !== "parsererror") {
      icon.appendChild(document.importNode(parsed.documentElement, true));
    }

    const label = document.createElement("span");
    label.className = "qr-type-label";
    label.textContent = type.label;

    button.append(icon, label);
    button.addEventListener("click", () => {
      if (state.type === type.id) return;
      state.type = type.id;
      clearTimeout(typingTimer);
      syncTypeUI();
      refreshPreview();
    });

    el.typeOptions.append(button);
  });
}

function syncTypeUI() {
  const type = getActiveType();

  Array.from(el.typeOptions.children).forEach((button) => {
    const active = button.dataset.type === type.id;
    button.classList.toggle("is-active", active);
    button.setAttribute("aria-pressed", String(active));
  });

  el.panels.forEach((panel) => {
    panel.hidden = panel.dataset.panel !== type.id;
  });

  el.contentTitle.textContent = type.title;
  el.contentDesc.textContent = type.desc;
}

/* ------------------------------------------------------------------ */
/* Content step                                                        */
/* ------------------------------------------------------------------ */

function fieldValue(id) {
  const input = document.getElementById(id);
  return input ? input.value.trim() : "";
}

function getActivePanel() {
  return el.contentStep.querySelector(`.qr-type-panel[data-panel="${state.type}"]`);
}

function normalizeUrlValue(value) {
  if (/^[a-z][a-z0-9+.-]*:/i.test(value)) return value;
  if (value.startsWith("//")) return `https:${value}`;
  if (!/\s/.test(value)) return `https://${value}`;
  return value;
}

function normalizePhone(value) {
  return value.replace(/[\s().-]+/g, "");
}

function escapeWifi(value) {
  return value.replace(/([\\;,:"])/g, "\\$1");
}

function escapeVCard(value) {
  return value
    .replace(/\\/g, "\\\\")
    .replace(/\r?\n/g, "\\n")
    .replace(/;/g, "\\;")
    .replace(/,/g, "\\,");
}

function escapeICS(value) {
  return value
    .replace(/\\/g, "\\\\")
    .replace(/\r?\n/g, "\\n")
    .replace(/;/g, "\\;")
    .replace(/,/g, "\\,");
}

function formatICSDate(value) {
  const [date, time = "00:00"] = value.split("T");
  const cleanTime = time.replace(/:/g, "");
  const withSeconds = cleanTime.length === 4 ? `${cleanTime}00` : cleanTime.slice(0, 6);
  return `${date.replace(/-/g, "")}T${withSeconds}`;
}

function buildPayload() {
  const empty = { ready: false, value: "", summary: "—", error: null };

  switch (state.type) {
    case "url": {
      const raw = fieldValue("qr-url");
      if (!raw) return empty;
      const value = normalizeUrlValue(raw);
      return { ready: true, value, summary: value, error: null };
    }

    case "text": {
      const value = fieldValue("qr-text-value");
      if (!value) return empty;
      return { ready: true, value, summary: value, error: null };
    }

    case "wifi": {
      const ssid = fieldValue("qr-wifi-ssid");
      const password = fieldValue("qr-wifi-password");
      const encryption = document.getElementById("qr-wifi-encryption").value;
      const hidden = document.getElementById("qr-wifi-hidden").checked;
      if (!ssid) return empty;

      let value = `WIFI:T:${encryption};S:${escapeWifi(ssid)};`;
      if (encryption !== "nopass" && password) value += `P:${escapeWifi(password)};`;
      if (hidden) value += "H:true;";
      value += ";";
      return { ready: true, value, summary: `Wi-Fi · ${ssid}`, error: null };
    }

    case "email": {
      const to = fieldValue("qr-email-to");
      if (!to) return empty;
      const subject = fieldValue("qr-email-subject");
      const body = fieldValue("qr-email-body");
      const params = [];
      if (subject) params.push(`subject=${encodeURIComponent(subject)}`);
      if (body) params.push(`body=${encodeURIComponent(body)}`);
      const value = `mailto:${to}${params.length ? `?${params.join("&")}` : ""}`;
      return { ready: true, value, summary: `Email · ${to}`, error: null };
    }

    case "sms": {
      const phone = fieldValue("qr-sms-phone");
      if (!phone) return empty;
      const message = fieldValue("qr-sms-message");
      const cleanPhone = normalizePhone(phone);
      const value = message ? `SMSTO:${cleanPhone}:${message}` : `SMSTO:${cleanPhone}`;
      return { ready: true, value, summary: `SMS · ${phone}`, error: null };
    }

    case "phone": {
      const phone = fieldValue("qr-phone-number");
      if (!phone) return empty;
      const value = `tel:${normalizePhone(phone)}`;
      return { ready: true, value, summary: `Phone · ${phone}`, error: null };
    }

    case "vcard": {
      const first = fieldValue("qr-vcard-first");
      const last = fieldValue("qr-vcard-last");
      const phone = fieldValue("qr-vcard-phone");
      const email = fieldValue("qr-vcard-email");
      const org = fieldValue("qr-vcard-org");
      const title = fieldValue("qr-vcard-title");
      if (!first && !last) return empty;

      const fullName = [first, last].filter(Boolean).join(" ");
      const lines = [
        "BEGIN:VCARD",
        "VERSION:3.0",
        `N:${escapeVCard(last)};${escapeVCard(first)};;;`,
        `FN:${escapeVCard(fullName)}`,
      ];
      if (org) lines.push(`ORG:${escapeVCard(org)}`);
      if (title) lines.push(`TITLE:${escapeVCard(title)}`);
      if (phone) lines.push(`TEL;TYPE=CELL:${escapeVCard(normalizePhone(phone))}`);
      if (email) lines.push(`EMAIL;TYPE=INTERNET:${escapeVCard(email)}`);
      lines.push("END:VCARD");

      return {
        ready: true,
        value: lines.join("\r\n"),
        summary: `Contact · ${fullName}`,
        error: null,
      };
    }

    case "event": {
      const title = fieldValue("qr-event-title");
      const location = fieldValue("qr-event-location");
      const start = fieldValue("qr-event-start");
      const end = fieldValue("qr-event-end");
      const description = fieldValue("qr-event-desc");
      if (!title || !start) return empty;

      if (end) {
        const startTime = new Date(start).getTime();
        const endTime = new Date(end).getTime();
        if (Number.isFinite(startTime) && Number.isFinite(endTime) && endTime <= startTime) {
          return {
            ready: false,
            value: "",
            summary: "—",
            error: "The end time must be after the start time.",
          };
        }
      }

      const lines = [
        "BEGIN:VCALENDAR",
        "VERSION:2.0",
        "PRODID:-//ToolsBoXMachine//QR Code Generator//EN",
        "BEGIN:VEVENT",
        `SUMMARY:${escapeICS(title)}`,
        `DTSTART:${formatICSDate(start)}`,
      ];
      if (end) lines.push(`DTEND:${formatICSDate(end)}`);
      if (location) lines.push(`LOCATION:${escapeICS(location)}`);
      if (description) lines.push(`DESCRIPTION:${escapeICS(description)}`);
      lines.push("END:VEVENT", "END:VCALENDAR");

      return {
        ready: true,
        value: lines.join("\r\n"),
        summary: `Event · ${title}`,
        error: null,
      };
    }

    case "location": {
      const latRaw = fieldValue("qr-location-lat");
      const lngRaw = fieldValue("qr-location-lng");
      const label = fieldValue("qr-location-label");
      if (!latRaw || !lngRaw) return empty;

      const lat = Number(latRaw);
      const lng = Number(lngRaw);
      if (!Number.isFinite(lat) || lat < -90 || lat > 90) {
        return {
          ready: false,
          value: "",
          summary: "—",
          error: "Latitude must be between -90 and 90.",
        };
      }
      if (!Number.isFinite(lng) || lng < -180 || lng > 180) {
        return {
          ready: false,
          value: "",
          summary: "—",
          error: "Longitude must be between -180 and 180.",
        };
      }

      const coords = `${lat},${lng}`;
      const value = label
        ? `geo:${coords}?q=${coords}(${encodeURIComponent(label)})`
        : `geo:${coords}`;
      return {
        ready: true,
        value,
        summary: `Location · ${coords}${label ? ` · ${label}` : ""}`,
        error: null,
      };
    }

    default:
      return empty;
  }
}

function syncContentState() {
  const payload = buildPayload();
  state.content = payload.ready ? payload.value : "";
  state.payloadError = payload.error;
  state.payloadSummary = payload.ready ? payload.summary : "—";
  analyzeContent();
  updateContentHint();
  updateNav();
  return payload;
}

function updateContentHint() {
  const invalid = Boolean(state.payloadError || state.encodeError);
  const type = getActiveType();

  if (state.payloadError) {
    el.hint.textContent = state.payloadError;
  } else if (state.encodeError) {
    el.hint.textContent =
      "That's too much content for one QR code. Try shortening it or splitting it up.";
  } else {
    el.hint.textContent = type.hint;
  }

  el.hint.classList.toggle("is-error", invalid);

  const activePanel = getActivePanel();
  if (activePanel) {
    activePanel.querySelectorAll("input, textarea, select").forEach((input) => {
      input.setAttribute("aria-invalid", String(invalid));
    });
  }
}

el.contentStep.addEventListener("input", (event) => {
  if (!event.target.closest(".qr-type-panel")) return;
  syncContentState();
  scheduleTypingPreview();
});

el.contentStep.addEventListener("change", (event) => {
  if (!event.target.closest(".qr-type-panel")) return;
  syncContentState();
  scheduleTypingPreview();
});

el.contentStep.addEventListener("keydown", (event) => {
  if (event.key !== "Enter") return;
  if (event.target.tagName !== "INPUT" || event.target.type === "checkbox") return;
  if (!el.next.hidden && !el.next.disabled) {
    event.preventDefault();
    el.next.click();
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
  button.style.background = `linear-gradient(135deg, ${preset.fg} 50%, ${preset.bg} 50%)`;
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
    bgColor: "transparent",
    dotsColor: "#ffffff",
    dotsType: "square",
    cornersSquareType: "square",
    cornersSquareColor: "#ffffff",
    cornersDotType: "square",
    cornersDotColor: "#ffffff",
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
  el.summaryType.textContent = getActiveType().label;
  const text = state.payloadSummary || "—";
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
  const buttons = Array.from(
    el.resolutionGroup.querySelectorAll("button[data-resolution]"),
  );
  let activeButton = null;

  buttons.forEach((button) => {
    const active = Number(button.dataset.resolution) === state.resolution;
    button.classList.toggle("is-active", active);
    button.setAttribute("aria-pressed", String(active));
    if (active) activeButton = button;
  });

  const thumb = el.resolutionThumb;
  if (!thumb || !activeButton) return;

  const groupRect = el.resolutionGroup.getBoundingClientRect();
  const buttonRect = activeButton.getBoundingClientRect();

  // Skip while the control is hidden (the step isn't visible yet).
  if (!buttonRect.width) return;

  const offset =
    buttonRect.left - groupRect.left - el.resolutionGroup.clientLeft;
  const firstPlacement = !thumb.dataset.ready;

  // Place the thumb without animating the very first time it appears.
  if (firstPlacement) thumb.style.transition = "none";

  thumb.style.width = `${buttonRect.width}px`;
  thumb.style.transform = `translateX(${offset}px)`;

  if (firstPlacement) {
    void thumb.offsetWidth;
    thumb.style.transition = "";
    thumb.dataset.ready = "true";
  }
}

el.resolutionGroup.addEventListener("click", (event) => {
  const button = event.target.closest("button[data-resolution]");
  if (!button) return;

  state.resolution = Number(button.dataset.resolution);
  updateResolutionUI();
});

window.addEventListener("resize", updateResolutionUI);

function buildExportQR() {
  const text = state.content.trim();
  if (!text) throw new Error("No content available");

  const modules = encodeQR(text, "Q");
  const size = state.resolution;
  const margin = quietZoneMargin(size, modules.length);
  return renderQR(modules, renderOptions(size, margin));
}

function exportFilename() {
  if (state.type === "url") {
    try {
      const url = new URL(state.content.trim());
      if (url.hostname) {
        const host = url.hostname.replace(/^www\./, "").replace(/[^a-z0-9.-]+/gi, "-");
        return `${host}-qr-code.png`;
      }
    } catch {
      /* not a URL */
    }
  }

  const typeName = state.type === "vcard" ? "contact" : state.type;
  return `tbxm-${typeName}-qr-code.png`;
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
  el.copy.classList.add("copied");
  el.copyLabel.textContent = "Copied!";

  copyResetTimer = setTimeout(() => {
    el.copy.classList.remove("copied");
    el.copyLabel.textContent = "Copy image";
  }, 2000);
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
  if (!canLeaveCurrentStep()) return;
  if (!isLastStep()) setStep(state.step + 1);
});

/* ------------------------------------------------------------------ */
/* Init                                                                */
/* ------------------------------------------------------------------ */

buildTypeOptions();
syncTypeUI();
syncColors();
updateResolutionUI();
setStep(0);
refreshPreview();
