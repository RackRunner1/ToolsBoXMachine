/* QR Code Reader — decodes QR images and camera frames entirely in the browser. */

import { encodeQR } from "../qr-gen/qr-encoder.js";
import { renderQR } from "../qr-gen/qr-render.js";

const fileInput = document.getElementById("file-input");
const dropzone = document.getElementById("dropzone");
const stage = document.getElementById("qr-stage");
const canvas = document.getElementById("qr-canvas");
const video = document.getElementById("qr-video");
const emptyState = document.getElementById("qr-empty");
const resultEl = document.getElementById("qr-result");
const fieldsEl = document.getElementById("qr-fields");
const openLink = document.getElementById("open-link");
const copyRawBtn = document.getElementById("copy-raw");
const copyRawLabel = document.getElementById("copy-raw-label");
const cameraBtn = document.getElementById("camera-btn");
const cameraModal = document.getElementById("camera-modal");
const cameraClose = document.getElementById("camera-close");
const cameraStop = document.getElementById("camera-stop");
const cameraHint = document.getElementById("camera-hint");
const cameraLoading = document.getElementById("camera-loading");
const errorModal = document.getElementById("error-modal");
const errorMessage = document.getElementById("error-modal-message");
const errorClose = document.getElementById("error-close");

const ctx = canvas.getContext("2d", { willReadFrequently: true });
const scratchCanvas = document.createElement("canvas");
const scratchCtx = scratchCanvas.getContext("2d", { willReadFrequently: true });
const retryCanvas = document.createElement("canvas");
const retryCtx = retryCanvas.getContext("2d", { willReadFrequently: true });

const MAX_DECODE_SIZE = 2400;
const CAMERA_SCAN_INTERVAL = 110;
const REGENERATED_QR_SIZE = 640;
// jsQR is fast but rejects stylised modules (dotted or rounded finder
// patterns). ZXing is slower but tolerant, so it backs up jsQR. While the
// camera runs, limit those fallback attempts to keep the preview smooth.
const ZXING_CAMERA_INTERVAL = 400;
// Dot-shaped modules blur together on very large exports and defeat both
// decoders, so failed uploads are retried on a smaller copy.
const RETRY_MAX_SIZE = 640;

let zxingReader = null;
let lastZXingAttempt = 0;

let cameraStream = null;
let scanFrameId = 0;
let lastScanTime = 0;
let cameraLoopActive = false;
let cameraRequestToken = 0;
let errorReturnFocus = null;
let hasPreview = false;
let currentResult = null;

/* ------------------------------------------------------------------ */
/* Error modal                                                         */
/* ------------------------------------------------------------------ */

function showError(message) {
  errorMessage.textContent = message;

  if (errorModal.hidden) {
    errorReturnFocus = document.activeElement;
    errorModal.hidden = false;
    document.body.classList.add("qr-modal-open");
  }

  errorClose.focus();
}

function closeErrorModal() {
  if (errorModal.hidden) return;

  errorModal.hidden = true;
  // The camera modal shares the body lock, so only release it when both are closed.
  if (cameraModal.hidden) document.body.classList.remove("qr-modal-open");

  if (errorReturnFocus && typeof errorReturnFocus.focus === "function") {
    errorReturnFocus.focus({ preventScroll: true });
  }
  errorReturnFocus = null;

  if (!cameraModal.hidden) cameraClose.focus({ preventScroll: true });
}

/* ------------------------------------------------------------------ */
/* Status and result rendering                                         */
/* ------------------------------------------------------------------ */

function showEmptyState(show) {
  emptyState.hidden = !show;
  canvas.hidden = show;
  stage.classList.toggle("has-image", !show);
}

function setStageImageMode() {
  hasPreview = true;
  showEmptyState(false);
}

function safeHref(value) {
  if (!value) return null;
  try {
    const url = new URL(value);
    if (["http:", "https:", "mailto:", "tel:", "sms:"].includes(url.protocol)) {
      return url.href;
    }
  } catch {
    // Not an absolute URL: do not make it clickable.
  }
  return null;
}

function addField(label, value, options = {}) {
  if (value === undefined || value === null || value === "") return;

  const labelEl = document.createElement("div");
  labelEl.className = "qr-field-label";
  labelEl.textContent = label;

  const valueEl = document.createElement("div");
  valueEl.className = "qr-field-value";
  if (options.mono) valueEl.classList.add("mono");
  if (options.multiline) valueEl.classList.add("multiline");

  const href = options.href === false ? null : safeHref(options.href || value);
  if (href) {
    const link = document.createElement("a");
    link.href = href;
    link.target = "_blank";
    link.rel = "noopener noreferrer";
    link.textContent = value;
    valueEl.appendChild(link);
  } else {
    valueEl.textContent = value;
  }

  fieldsEl.append(labelEl, valueEl);
}

function renderResult(result) {
  currentResult = result;
  fieldsEl.textContent = "";

  result.fields.forEach((field) => {
    addField(field.label, field.value, field);
  });

  const href = result.openHref && safeHref(result.openHref);
  if (href) {
    openLink.href = href;
    openLink.hidden = false;
  } else {
    openLink.hidden = true;
    openLink.removeAttribute("href");
  }

  resultEl.hidden = false;
}

function resetResult() {
  currentResult = null;
  resultEl.hidden = true;
  fieldsEl.textContent = "";
}

/* ------------------------------------------------------------------ */
/* QR detection                                                        */
/* ------------------------------------------------------------------ */

function jsQRAvailable() {
  return typeof window.jsQR === "function";
}

function zxingAvailable() {
  return !!(window.ZXQR && typeof window.ZXQR.QRCodeReader === "function");
}

function decodeWithZXing(imageData) {
  if (!zxingAvailable()) return null;

  const { data, width, height } = imageData;
  const luminances = new Uint8ClampedArray(width * height);
  for (let i = 0, pixel = 0; i < data.length; i += 4, pixel++) {
    luminances[pixel] = 0.2126 * data[i] + 0.7152 * data[i + 1] + 0.0722 * data[i + 2];
  }

  zxingReader = zxingReader || new window.ZXQR.QRCodeReader();

  for (const inverted of [false, true]) {
    try {
      const source = new window.ZXQR.RGBLuminanceSource(luminances, width, height);
      const bitmap = new window.ZXQR.BinaryBitmap(
        new window.ZXQR.HybridBinarizer(inverted ? source.invert() : source),
      );
      const result = zxingReader.decode(bitmap);
      const text = result && result.getText();
      if (text) return { data: text };
    } catch {
      // ZXing throws when it cannot find a readable QR code in the image.
    } finally {
      zxingReader.reset();
    }
  }

  return null;
}

function decodeImageData(imageData, { allowZXing = true, inversionAttempts = "attemptBoth" } = {}) {
  const { data, width, height } = imageData;

  if (jsQRAvailable()) {
    try {
      const result = window.jsQR(data, width, height, { inversionAttempts });
      if (result) return result;
    } catch {
      // Fall through to the ZXing decoder.
    }
  }

  return allowZXing ? decodeWithZXing(imageData) : null;
}

function decodeCanvas(sourceWidth, sourceHeight, { allowRetry = true } = {}) {
  const imageData = ctx.getImageData(0, 0, sourceWidth, sourceHeight);
  let result = decodeImageData(imageData);

  if (!result && allowRetry) {
    const reduced = downscaleImageData(imageData, RETRY_MAX_SIZE);
    if (reduced !== imageData) result = decodeImageData(reduced);
  }

  return result;
}

function downscaleImageData(imageData, maxSize) {
  const scale = Math.min(1, maxSize / Math.max(imageData.width, imageData.height));
  if (scale === 1) return imageData;

  const source = document.createElement("canvas");
  source.width = imageData.width;
  source.height = imageData.height;
  source.getContext("2d").putImageData(imageData, 0, 0);

  const width = Math.max(1, Math.round(imageData.width * scale));
  const height = Math.max(1, Math.round(imageData.height * scale));
  retryCanvas.width = width;
  retryCanvas.height = height;
  retryCtx.imageSmoothingEnabled = true;
  retryCtx.imageSmoothingQuality = "high";
  retryCtx.fillStyle = "#ffffff";
  retryCtx.fillRect(0, 0, width, height);
  retryCtx.drawImage(source, 0, 0, width, height);

  return retryCtx.getImageData(0, 0, width, height);
}

function drawFrame(source, width, height) {
  const scale = Math.min(1, MAX_DECODE_SIZE / Math.max(width, height));
  const drawWidth = Math.max(1, Math.round(width * scale));
  const drawHeight = Math.max(1, Math.round(height * scale));

  canvas.width = drawWidth;
  canvas.height = drawHeight;
  canvas.style.width = "";
  canvas.style.height = "";

  // A white background keeps transparent PNGs readable and looks like a QR card.
  ctx.fillStyle = "#ffffff";
  ctx.fillRect(0, 0, drawWidth, drawHeight);
  ctx.drawImage(source, 0, 0, drawWidth, drawHeight);

  return { scale, drawWidth, drawHeight };
}

function drawLocationOverlay(location, width, height) {
  if (!location) return;

  const points = [
    location.topLeftCorner,
    location.topRightCorner,
    location.bottomRightCorner,
    location.bottomLeftCorner,
  ];
  if (points.some((point) => !point)) return;

  const lineWidth = Math.max(3, Math.round(width / 220));

  ctx.save();
  ctx.beginPath();
  points.forEach((point, index) => {
    const x = point.x;
    const y = point.y;
    if (index === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  });
  ctx.closePath();
  ctx.fillStyle = "rgba(59, 130, 246, 0.18)";
  ctx.fill();
  ctx.lineWidth = lineWidth;
  ctx.strokeStyle = "#60a5fa";
  ctx.shadowColor = "rgba(59, 130, 246, 0.75)";
  ctx.shadowBlur = lineWidth * 2;
  ctx.stroke();
  ctx.restore();
}

function decodeImage(source, width, height) {
  if (!jsQRAvailable() && !zxingAvailable()) {
    showError(
      "The QR decoder could not be loaded. Please reload the page and try again."
    );
    return;
  }

  stage.classList.remove("regenerated");

  const { scale } = drawFrame(source, width, height);
  let result = decodeCanvas(canvas.width, canvas.height);

  // If the image was downscaled, retry once at full resolution when it is not
  // too large. This helps with high-resolution photos where the QR code is small.
  if (!result && scale < 1 && width * height <= 24_000_000) {
    canvas.width = width;
    canvas.height = height;
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, width, height);
    ctx.drawImage(source, 0, 0, width, height);
    result = decodeCanvas(width, height, { allowRetry: false });
  }

  if (!result) {
    setStageImageMode();
    resetResult();
    showError(
      "No QR code found in this image. Make sure the code is sharp, well lit, and fully visible."
    );
    return;
  }

  showDecodedResult(result.data, { location: result.location });
}

async function decodeFile(file) {
  if (!file) return;

  if (!file.type.startsWith("image/")) {
    showError("That file is not an image. Please choose a PNG, JPG, WebP, or GIF.");
    return;
  }

  stopCamera();
  if (!cameraModal.hidden) closeCameraModal();

  const objectUrl = URL.createObjectURL(file);
  const image = new Image();

  image.onload = () => {
    URL.revokeObjectURL(objectUrl);
    decodeImage(image, image.naturalWidth || image.width, image.naturalHeight || image.height);
  };

  image.onerror = () => {
    URL.revokeObjectURL(objectUrl);
    showError("This image could not be opened. Try a different file.");
  };

  image.src = objectUrl;
}

/* ------------------------------------------------------------------ */
/* Camera scanning                                                     */
/* ------------------------------------------------------------------ */

function openCameraModal() {
  cameraModal.hidden = false;
  document.body.classList.add("qr-modal-open");
  cameraBtn.classList.add("active");
  cameraBtn.textContent = "Camera open";
  cameraHint.textContent = "Requesting camera access…";
  cameraLoading.hidden = false;
  cameraClose.focus();
}

function stopCamera() {
  cameraRequestToken += 1;
  cameraLoopActive = false;

  if (scanFrameId) {
    cancelAnimationFrame(scanFrameId);
    scanFrameId = 0;
  }

  if (cameraStream) {
    cameraStream.getTracks().forEach((track) => track.stop());
    cameraStream = null;
  }

  if (video.srcObject) video.srcObject = null;
  try {
    video.pause();
  } catch {
    // The video may not have started yet.
  }
  cameraLoading.hidden = true;
}

function closeCameraModal() {
  const wasOpen = !cameraModal.hidden;
  stopCamera();

  cameraModal.hidden = true;
  // The error modal may still be open, so keep the body lock in that case.
  if (errorModal.hidden) document.body.classList.remove("qr-modal-open");
  cameraBtn.classList.remove("active");
  cameraBtn.textContent = "Or use camera";

  if (wasOpen) cameraBtn.focus({ preventScroll: true });
}

function renderRegeneratedQR(raw) {
  let modules;
  try {
    modules = encodeQR(raw, "Q");
  } catch {
    try {
      modules = encodeQR(raw, "L");
    } catch {
      return false;
    }
  }

  const qr = renderQR(modules, {
    size: REGENERATED_QR_SIZE,
    margin: 40,
    bgColor: "#ffffff",
    dotsColor: "#000000",
    dotsType: "square",
    cornersSquareType: "square",
    cornersSquareColor: "#000000",
    cornersDotType: "square",
    cornersDotColor: "#000000",
    logo: null,
    logoMargin: 0,
  });

  canvas.width = qr.canvas.width;
  canvas.height = qr.canvas.height;
  ctx.fillStyle = "#ffffff";
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.drawImage(qr.canvas, 0, 0);

  stage.classList.add("regenerated");
  setStageImageMode();
  return true;
}

function showDecodedResult(raw, { location = null } = {}) {
  const parsed = parsePayload(raw);
  const rebuilt = renderRegeneratedQR(parsed.raw);

  // If the payload cannot be re-encoded (extremely long content), keep the
  // original image with the detection frame as a fallback.
  if (!rebuilt && location) {
    drawLocationOverlay(location, canvas.width, canvas.height);
    setStageImageMode();
  }

  renderResult(parsed);

  if (!rebuilt) {
    showError(
      "QR code detected, but its content is too large to rebuild as a QR code."
    );
  }
}

async function startCamera() {
  if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
    showError(
      "Camera access is not available in this browser. Upload an image or paste one instead."
    );
    return;
  }

  if (!jsQRAvailable() && !zxingAvailable()) {
    showError("The QR decoder could not be loaded. Please reload the page.");
    return;
  }

  stopCamera();
  openCameraModal();

  const token = ++cameraRequestToken;

  let stream;
  try {
    stream = await navigator.mediaDevices.getUserMedia({
      audio: false,
      video: {
        facingMode: { ideal: "environment" },
        width: { ideal: 1280 },
        height: { ideal: 720 },
      },
    });
  } catch (error) {
    if (token !== cameraRequestToken) return;

    const denied = error && (error.name === "NotAllowedError" || error.name === "SecurityError");
    closeCameraModal();
    showError(
      denied
        ? "Camera access was denied. Allow it in your browser settings, or upload an image instead."
        : "No camera could be started. Upload an image or paste one instead."
    );
    return;
  }

  if (token !== cameraRequestToken || cameraModal.hidden) {
    stream.getTracks().forEach((track) => track.stop());
    return;
  }

  cameraStream = stream;
  video.srcObject = cameraStream;
  cameraHint.textContent = "Point the camera at a QR code…";

  try {
    await video.play();
  } catch {
    // Some browsers start playback on their own; scanning will start once there is a frame.
  }

  if (token !== cameraRequestToken || cameraModal.hidden) return;

  cameraLoading.hidden = true;
  cameraLoopActive = true;
  lastScanTime = 0;
  scanFrameId = requestAnimationFrame(scanCameraFrame);
}

function scanCameraFrame(timestamp) {
  if (!cameraLoopActive) return;

  scanFrameId = requestAnimationFrame(scanCameraFrame);

  if (timestamp - lastScanTime < CAMERA_SCAN_INTERVAL) return;
  lastScanTime = timestamp;

  const width = video.videoWidth;
  const height = video.videoHeight;
  if (!width || !height) return;

  scratchCanvas.width = width;
  scratchCanvas.height = height;
  scratchCtx.drawImage(video, 0, 0, width, height);

  let result = null;
  try {
    const imageData = scratchCtx.getImageData(0, 0, width, height);
    const allowZXing = timestamp - lastZXingAttempt >= ZXING_CAMERA_INTERVAL;
    if (allowZXing) lastZXingAttempt = timestamp;
    result = decodeImageData(imageData, { allowZXing, inversionAttempts: "dontInvert" });
  } catch {
    return;
  }

  if (!result) return;

  // jsQR can report a bogus, empty decode when the camera sees no QR code
  // (e.g. a dark or low-contrast scene). Keep scanning instead of showing the
  // "Empty QR code" result and stopping the camera loop.
  if (!result.data || !result.data.trim()) return;

  cameraLoopActive = false;
  closeCameraModal();
  showDecodedResult(result.data);
}

function toggleCamera() {
  if (!cameraModal.hidden) closeCameraModal();
  else startCamera();
}

/* ------------------------------------------------------------------ */
/* Clipboard and drag & drop                                           */
/* ------------------------------------------------------------------ */

dropzone.addEventListener("dragover", (event) => {
  event.preventDefault();
  stage.classList.add("dragover");
});

dropzone.addEventListener("dragleave", () => {
  stage.classList.remove("dragover");
});

dropzone.addEventListener("drop", (event) => {
  event.preventDefault();
  stage.classList.remove("dragover");
  const file = event.dataTransfer && event.dataTransfer.files && event.dataTransfer.files[0];
  decodeFile(file);
});

stage.addEventListener("dragover", (event) => {
  event.preventDefault();
  stage.classList.add("dragover");
});

stage.addEventListener("dragleave", () => {
  stage.classList.remove("dragover");
});

stage.addEventListener("drop", (event) => {
  event.preventDefault();
  stage.classList.remove("dragover");
  const file = event.dataTransfer && event.dataTransfer.files && event.dataTransfer.files[0];
  decodeFile(file);
});

document.addEventListener("dragover", (event) => event.preventDefault());
document.addEventListener("drop", (event) => event.preventDefault());

document.addEventListener("paste", (event) => {
  const items = event.clipboardData && event.clipboardData.items;
  if (!items) return;

  for (const item of items) {
    if (item.kind === "file" && item.type.startsWith("image/")) {
      event.preventDefault();
      decodeFile(item.getAsFile());
      return;
    }
  }
});

/* ------------------------------------------------------------------ */
/* Payload parsing                                                     */
/* ------------------------------------------------------------------ */

function splitEscaped(input, separator) {
  const parts = [];
  let current = "";
  let escaped = false;

  for (const char of input) {
    if (escaped) {
      current += char;
      escaped = false;
      continue;
    }
    if (char === "\\") {
      escaped = true;
      continue;
    }
    if (char === separator) {
      parts.push(current);
      current = "";
      continue;
    }
    current += char;
  }

  parts.push(current);
  return parts;
}

function parseKeyValueList(input, separator = ";") {
  const values = new Map();
  splitEscaped(input, separator).forEach((part) => {
    if (!part) return;
    const index = part.indexOf(":");
    if (index === -1) return;
    const key = part.slice(0, index).trim().toUpperCase();
    const value = part.slice(index + 1);
    if (!values.has(key)) values.set(key, []);
    values.get(key).push(value);
  });
  return values;
}

function firstValue(map, key) {
  const values = map.get(key);
  return values && values.length ? values[0] : "";
}

function safeDecode(value) {
  try {
    return decodeURIComponent(value);
  } catch {
    return value;
  }
}

function parseWifi(raw) {
  const body = raw.replace(/^WIFI:/i, "");
  const values = parseKeyValueList(body);
  const ssid = firstValue(values, "S") || "(hidden network)";
  const security = firstValue(values, "T");
  const password = firstValue(values, "P");
  const hidden = /^true$/i.test(firstValue(values, "H"));

  const fields = [{ label: "Network", value: ssid }];
  fields.push({
    label: "Security",
    value: !security || /^nopass$/i.test(security) ? "Open (no password)" : security,
  });
  if (password) fields.push({ label: "Password", value: password, mono: true });
  if (hidden) fields.push({ label: "Hidden", value: "Yes" });

  const identity = firstValue(values, "I");
  if (identity) fields.push({ label: "Identity", value: identity });
  const eap = firstValue(values, "E") || firstValue(values, "A");
  if (eap) fields.push({ label: "Method", value: eap });

  return {
    type: "wifi",
    label: "Wi-Fi network",
    emoji: "📶",
    fields,
    raw,
  };
}

function parseUrl(raw) {
  let candidate = raw.trim();
  if (/^www\./i.test(candidate)) candidate = `https://${candidate}`;

  let url;
  try {
    url = new URL(candidate);
  } catch {
    return null;
  }

  if (url.protocol !== "http:" && url.protocol !== "https:") return null;

  const fields = [{ label: "Website", value: url.href }];
  fields.push({ label: "Domain", value: url.hostname });
  const path = `${url.pathname}${url.search}${url.hash}`;
  if (path && path !== "/") fields.push({ label: "Path", value: path });

  const queryKeys = [...url.searchParams.keys()];
  if (queryKeys.length) {
    const params = queryKeys
      .map((key) => {
        const values = url.searchParams.getAll(key);
        return `${key} = ${values.join(", ")}`;
      })
      .join("\n");
    fields.push({ label: "Parameters", value: params, multiline: true });
  }

  return {
    type: "url",
    label: "URL",
    emoji: "🌐",
    fields,
    raw,
    openHref: url.href,
  };
}

function looksLikeBareUrl(value) {
  return (
    !/\s/.test(value) &&
    /^(?:[a-z0-9-]+\.)+[a-z]{2,}(?::\d+)?(?:[/?#]\S*)?$/i.test(value)
  );
}

function decodeQuotedPrintable(value) {
  return value
    .replace(/=\r?\n/g, "")
    .replace(/=([0-9A-F]{2})/gi, (_, hex) => String.fromCharCode(parseInt(hex, 16)));
}

function unescapeVCard(value) {
  return value.replace(/\\n/gi, "\n").replace(/\\([\\,;:])/g, "$1");
}

function parseVCard(raw) {
  const unfolded = raw.replace(/\r\n?/g, "\n").replace(/\n[ \t]/g, "");
  const props = [];

  unfolded.split("\n").forEach((line) => {
    const trimmed = line.trim();
    if (!trimmed || /^(BEGIN|END|VERSION|PRODID):/i.test(trimmed)) return;

    const index = trimmed.indexOf(":");
    if (index === -1) return;

    const keyPart = trimmed.slice(0, index);
    const valuePart = trimmed.slice(index + 1);
    const [rawKey, ...params] = keyPart.split(";");
    const key = rawKey.trim().toUpperCase();
    const isQuotedPrintable = params.some((param) => /ENCODING=QUOTED-PRINTABLE/i.test(param));

    props.push({
      key,
      params,
      value: unescapeVCard(isQuotedPrintable ? decodeQuotedPrintable(valuePart) : valuePart),
    });
  });

  const all = (key) => props.filter((prop) => prop.key === key).map((prop) => prop.value);
  const first = (key) => all(key)[0] || "";

  const formattedName = first("FN");
  let name = formattedName;
  if (!name) {
    const parts = first("N").split(";");
    name = [parts[1], parts[0], parts[2], parts[3], parts[4]]
      .filter(Boolean)
      .join(" ")
      .trim();
  }

  const fields = [];
  if (name) fields.push({ label: "Name", value: name });
  if (first("ORG")) fields.push({ label: "Organization", value: first("ORG") });
  if (first("TITLE")) fields.push({ label: "Title", value: first("TITLE") });

  all("TEL").forEach((value) => fields.push({ label: "Phone", value, href: false }));
  all("EMAIL").forEach((value) =>
    fields.push({ label: "Email", value, href: `mailto:${value}` })
  );
  all("URL").forEach((value) => fields.push({ label: "Website", value }));
  all("ADR").forEach((value) => {
    const address = value
      .split(";")
      .filter(Boolean)
      .join(", ");
    if (address) fields.push({ label: "Address", value: address });
  });
  if (first("NOTE")) fields.push({ label: "Note", value: first("NOTE"), multiline: true });

  return {
    type: "vcard",
    label: "Contact",
    emoji: "👤",
    fields,
    raw,
  };
}

function parseMeCard(raw) {
  const values = parseKeyValueList(raw.replace(/^MECARD:/i, ""));
  let name = firstValue(values, "N");
  if (name.includes(",")) {
    const [last, first] = name.split(",");
    name = `${first} ${last}`.trim();
  }

  const fields = [];
  if (name) fields.push({ label: "Name", value: name });
  if (firstValue(values, "ORG")) fields.push({ label: "Organization", value: firstValue(values, "ORG") });

  values.get("TEL")?.forEach((value) => fields.push({ label: "Phone", value, href: false }));
  values.get("TEL-AV")?.forEach((value) => fields.push({ label: "Video call", value, href: false }));
  values
    .get("EMAIL")
    ?.forEach((value) => fields.push({ label: "Email", value, href: `mailto:${value}` }));
  values.get("URL")?.forEach((value) => fields.push({ label: "Website", value }));
  if (firstValue(values, "ADR")) fields.push({ label: "Address", value: firstValue(values, "ADR") });
  if (firstValue(values, "NOTE")) {
    fields.push({ label: "Note", value: firstValue(values, "NOTE"), multiline: true });
  }
  if (firstValue(values, "BDAY")) fields.push({ label: "Birthday", value: firstValue(values, "BDAY") });

  return {
    type: "vcard",
    label: "Contact",
    emoji: "👤",
    fields,
    raw,
  };
}

function parseMailto(raw) {
  let url;
  try {
    url = new URL(raw);
  } catch {
    return null;
  }

  const recipient = safeDecode(url.pathname).replace(/^\/+/, "");
  const fields = [];
  if (recipient) fields.push({ label: "To", value: recipient, href: false });

  const query = url.searchParams;
  if (query.get("cc")) fields.push({ label: "CC", value: query.get("cc"), href: false });
  if (query.get("bcc")) fields.push({ label: "BCC", value: query.get("bcc"), href: false });
  if (query.get("subject")) fields.push({ label: "Subject", value: query.get("subject") });
  if (query.get("body")) fields.push({ label: "Message", value: query.get("body"), multiline: true });

  return {
    type: "email",
    label: "Email",
    emoji: "✉️",
    fields,
    raw,
    openHref: raw,
  };
}

function parseMatmsg(raw) {
  const values = parseKeyValueList(raw.replace(/^MATMSG:/i, ""));
  const fields = [];
  if (firstValue(values, "TO")) fields.push({ label: "To", value: firstValue(values, "TO"), href: false });
  if (firstValue(values, "SUB")) fields.push({ label: "Subject", value: firstValue(values, "SUB") });
  if (firstValue(values, "BODY")) {
    fields.push({ label: "Message", value: firstValue(values, "BODY"), multiline: true });
  }

  return {
    type: "email",
    label: "Email",
    emoji: "✉️",
    fields,
    raw,
  };
}

function parsePhone(raw) {
  const number = safeDecode(raw.replace(/^tel:/i, ""));
  return {
    type: "phone",
    label: "Phone number",
    emoji: "📞",
    fields: [{ label: "Number", value: number, mono: true }],
    raw,
    openHref: raw,
  };
}

function parseSms(raw) {
  let number = "";
  let message = "";

  if (/^SMSTO:/i.test(raw)) {
    const body = raw.replace(/^SMSTO:/i, "");
    const index = body.indexOf(":");
    number = index === -1 ? body : body.slice(0, index);
    message = index === -1 ? "" : body.slice(index + 1);
  } else {
    const body = raw.replace(/^sms:/i, "");
    const [numberPart, queryPart] = body.split("?");
    number = safeDecode(numberPart);
    const params = new URLSearchParams(queryPart || "");
    message = params.get("body") || "";
  }

  const fields = [];
  if (number) fields.push({ label: "Number", value: number, mono: true });
  if (message) fields.push({ label: "Message", value: message, multiline: true });

  return {
    type: "sms",
    label: "SMS",
    emoji: "💬",
    fields,
    raw,
    openHref: raw,
  };
}

function parseGeo(raw) {
  const body = raw.replace(/^geo:/i, "");
  const [coords, queryPart] = body.split("?");
  const [latitude, longitude, altitude] = coords.split(",");
  const params = new URLSearchParams(queryPart || "");

  const fields = [];
  if (latitude) fields.push({ label: "Latitude", value: latitude, mono: true });
  if (longitude) fields.push({ label: "Longitude", value: longitude, mono: true });
  if (altitude) fields.push({ label: "Altitude", value: `${altitude} m`, mono: true });
  if (params.get("q")) fields.push({ label: "Place", value: params.get("q") });

  let openHref = null;
  const lat = Number(latitude);
  const lon = Number(longitude);
  if (Number.isFinite(lat) && Number.isFinite(lon) && (lat !== 0 || lon !== 0)) {
    openHref = `https://www.openstreetmap.org/?mlat=${lat}&mlon=${lon}#map=16/${lat}/${lon}`;
  } else if (params.get("q")) {
    openHref = `https://www.openstreetmap.org/search?query=${encodeURIComponent(params.get("q"))}`;
  }

  return {
    type: "geo",
    label: "Location",
    emoji: "📍",
    fields,
    raw,
    openHref,
  };
}

function parseOtp(raw) {
  let url;
  try {
    url = new URL(raw);
  } catch {
    return null;
  }

  const type = url.hostname.toUpperCase();
  const path = safeDecode(url.pathname.replace(/^\/+/, ""));
  const query = url.searchParams;
  const issuerParam = query.get("issuer") || "";
  const [labelIssuer, labelAccount] = path.includes(":")
    ? path.split(/:(.*)/s)
    : ["", path];
  const issuer = issuerParam || labelIssuer || "";
  const account = labelAccount || (labelIssuer ? "" : path);

  const fields = [{ label: "Type", value: type === "HOTP" ? "HOTP (counter-based)" : "TOTP (time-based)" }];
  if (issuer) fields.push({ label: "Service", value: issuer });
  if (account) fields.push({ label: "Account", value: account });
  if (query.get("secret")) fields.push({ label: "Secret", value: query.get("secret"), mono: true });
  if (query.get("algorithm")) fields.push({ label: "Algorithm", value: query.get("algorithm").toUpperCase() });
  if (query.get("digits")) fields.push({ label: "Digits", value: query.get("digits") });
  if (type === "HOTP") {
    if (query.get("counter")) fields.push({ label: "Counter", value: query.get("counter") });
  } else if (query.get("period")) {
    fields.push({ label: "Period", value: `${query.get("period")} seconds` });
  }

  return {
    type: "otp",
    label: "One-time password",
    emoji: "🔑",
    fields,
    raw,
  };
}

function parseBitcoin(raw) {
  const body = raw.replace(/^bitcoin:/i, "");
  const [address, queryPart] = body.split("?");
  const params = new URLSearchParams(queryPart || "");

  const fields = [{ label: "Address", value: address, mono: true }];
  if (params.get("amount")) fields.push({ label: "Amount", value: `${params.get("amount")} BTC` });
  if (params.get("label")) fields.push({ label: "Label", value: params.get("label") });
  if (params.get("message")) fields.push({ label: "Message", value: params.get("message"), multiline: true });

  return {
    type: "bitcoin",
    label: "Bitcoin payment",
    emoji: "₿",
    fields,
    raw,
  };
}

function formatIcsDate(value) {
  const match = value.match(/^(\d{4})(\d{2})(\d{2})(?:T(\d{2})(\d{2})(\d{2}))?(Z?)$/);
  if (!match) return value;
  const [, year, month, day, hour, minute, second, utc] = match;
  if (!hour) return `${year}-${month}-${day}`;
  return `${year}-${month}-${day} ${hour}:${minute}:${second}${utc ? " UTC" : ""}`;
}

function parseEvent(raw) {
  const unfolded = raw.replace(/\r\n?/g, "\n").replace(/\n[ \t]/g, "");
  const props = new Map();

  unfolded.split("\n").forEach((line) => {
    const index = line.indexOf(":");
    if (index === -1) return;
    const key = line.slice(0, index).split(";")[0].trim().toUpperCase();
    const value = line.slice(index + 1);
    if (!props.has(key)) props.set(key, value);
  });

  const fields = [];
  const get = (key) => props.get(key) || "";
  if (get("SUMMARY")) fields.push({ label: "Title", value: get("SUMMARY") });
  if (get("DTSTART")) fields.push({ label: "Starts", value: formatIcsDate(get("DTSTART")) });
  if (get("DTEND")) fields.push({ label: "Ends", value: formatIcsDate(get("DTEND")) });
  if (get("LOCATION")) fields.push({ label: "Location", value: get("LOCATION") });
  if (get("DESCRIPTION")) fields.push({ label: "Description", value: get("DESCRIPTION"), multiline: true });
  if (get("URL")) fields.push({ label: "Website", value: get("URL") });

  return {
    type: "event",
    label: "Calendar event",
    emoji: "📅",
    fields,
    raw,
  };
}

function parsePayload(raw) {
  const value = raw.trim();

  if (/^WIFI:/i.test(value)) return parseWifi(value);

  if (/^BEGIN:VCARD/i.test(value)) return parseVCard(value);

  if (/^MECARD:/i.test(value)) return parseMeCard(value);

  if (/^BEGIN:VEVENT/i.test(value)) return parseEvent(value);

  if (/^MATMSG:/i.test(value)) return parseMatmsg(value);

  if (/^mailto:/i.test(value)) {
    const parsed = parseMailto(value);
    if (parsed) return parsed;
  }

  if (/^tel:/i.test(value)) return parsePhone(value);

  if (/^(sms:|smsto:)/i.test(value)) return parseSms(value);

  if (/^geo:/i.test(value)) return parseGeo(value);

  if (/^otpauth:\/\//i.test(value)) {
    const parsed = parseOtp(value);
    if (parsed) return parsed;
  }

  if (/^bitcoin:/i.test(value)) return parseBitcoin(value);

  if (/^https?:\/\//i.test(value) || looksLikeBareUrl(value)) {
    const parsed = parseUrl(value);
    if (parsed) return parsed;
  }

  return {
    type: "text",
    label: value ? "Text / other" : "Empty QR code",
    emoji: "📝",
    fields: value ? [{ label: "Content", value, multiline: true }] : [],
    raw: value,
  };
}

/* ------------------------------------------------------------------ */
/* Events                                                              */
/* ------------------------------------------------------------------ */

fileInput.addEventListener("change", () => {
  decodeFile(fileInput.files && fileInput.files[0]);
  fileInput.value = "";
});

dropzone.addEventListener("keydown", (event) => {
  if (event.key === "Enter" || event.key === " ") {
    event.preventDefault();
    fileInput.click();
  }
});

cameraBtn.addEventListener("click", toggleCamera);

cameraClose.addEventListener("click", () => closeCameraModal());

cameraStop.addEventListener("click", () => closeCameraModal());

cameraModal.addEventListener("click", (event) => {
  if (event.target === cameraModal) closeCameraModal();
});

errorClose.addEventListener("click", closeErrorModal);

errorModal.addEventListener("click", (event) => {
  if (event.target === errorModal) closeErrorModal();
});

document.addEventListener("keydown", (event) => {
  if (event.key !== "Escape") return;
  if (!errorModal.hidden) closeErrorModal();
  else if (!cameraModal.hidden) closeCameraModal();
});

copyRawBtn.addEventListener("click", async () => {
  if (!currentResult) return;
  const text = currentResult.raw;
  const original = copyRawLabel.textContent;

  try {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      await navigator.clipboard.writeText(text);
    } else {
      const helper = document.createElement("textarea");
      helper.value = text;
      helper.style.position = "fixed";
      helper.style.opacity = "0";
      document.body.appendChild(helper);
      helper.select();
      document.execCommand("copy");
      helper.remove();
    }
    copyRawBtn.classList.add("copied");
    copyRawLabel.textContent = "Copied!";
    setTimeout(() => {
      copyRawBtn.classList.remove("copied");
      copyRawLabel.textContent = original;
    }, 2000);
  } catch {
    showError("Could not copy to the clipboard. Your browser may have blocked it.");
  }
});

stage.addEventListener("click", () => {
  if (!hasPreview && !cameraLoopActive) fileInput.click();
});

window.addEventListener("pagehide", () => {
  if (!cameraModal.hidden) closeCameraModal();
  else stopCamera();
});

resetResult();
