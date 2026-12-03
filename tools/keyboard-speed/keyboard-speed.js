const TEXTS = [
  "The quick brown fox jumps over the lazy dog near the riverbank while the sun sets behind the distant hills. Birds return to their nests and the wind carries the scent of pine through the quiet forest. It is a calm evening, perfect for a slow walk home.",
  "Technology has changed the way we communicate, work, and learn. Every day, new tools appear that make tasks easier and faster. Yet the most important skills remain simple: focus, patience, and the willingness to keep improving one step at a time.",
  "Reading a good book can transport you to another world. The characters become friends, and their journeys feel like your own. When the last page is turned, you carry a piece of that story with you for a long time.",
];

const LANGUAGES = [{ code: "EN", name: "English", flag: "🇬🇧", texts: TEXTS }];

const textEl = document.getElementById("typing-text");
const caretEl = document.getElementById("typing-caret");
const cardEl = document.getElementById("typing-card");
const inputEl = document.getElementById("typing-input");
const restartBtn = document.getElementById("restart-btn");
const changeTextBtn = document.getElementById("change-text-btn");
const resultsModal = document.getElementById("results-modal");
const resultsClose = document.getElementById("results-close");
const resultsRestart = document.getElementById("results-restart");

const langSelect = document.getElementById("lang-select");
const langTrigger = document.getElementById("lang-trigger");
const langFlag = document.getElementById("lang-flag");
const langCode = document.getElementById("lang-code");
const langMenu = document.getElementById("lang-menu");

const liveWpm = document.getElementById("live-wpm");
const liveAcc = document.getElementById("live-acc");
const liveTime = document.getElementById("live-time");

const resWpm = document.getElementById("res-wpm");
const resAcc = document.getElementById("res-acc");
const resTime = document.getElementById("res-time");
const resErrors = document.getElementById("res-errors");

let target = "";
let chars = [];
let spans = [];
let pos = 0;
let status = [];
let started = false;
let finished = false;
let startTime = 0;
let correctKeystrokes = 0;
let totalKeystrokes = 0;
let timerId = null;
let currentLang = LANGUAGES[0];

function generateText() {
  const texts = currentLang.texts;
  // Avoid reusing the exact same text twice in a row
  let idx = Math.floor(Math.random() * texts.length);
  if (texts.length > 1 && texts[idx] === target) {
    idx = (idx + 1 + Math.floor(Math.random() * (texts.length - 1))) % texts.length;
  }
  return texts[idx];
}

function updateLangTrigger() {
  langFlag.textContent = currentLang.flag;
  langCode.textContent = currentLang.code;
}

function openLangMenu() {
  renderLangMenu();
  langMenu.classList.add("show");
  langTrigger.setAttribute("aria-expanded", "true");
}

function closeLangMenu() {
  langMenu.classList.remove("show");
  langTrigger.setAttribute("aria-expanded", "false");
}

function selectLanguage(lang) {
  const changed = lang.code !== currentLang.code;
  currentLang = lang;
  updateLangTrigger();
  closeLangMenu();
  if (changed) reset();
  else inputEl.focus();
}

function renderLangMenu() {
  langMenu.innerHTML = "";
  LANGUAGES.forEach((lang) => {
    const option = document.createElement("button");
    option.type = "button";
    option.className = "lang-option";
    option.setAttribute("role", "option");
    option.setAttribute("aria-selected", String(lang.code === currentLang.code));

    const flag = document.createElement("span");
    flag.className = "lang-flag";
    flag.textContent = lang.flag;

    const name = document.createElement("span");
    name.textContent = lang.name;

    const check = document.createElementNS("http://www.w3.org/2000/svg", "svg");
    check.setAttribute("class", "lang-check");
    check.setAttribute("width", "14");
    check.setAttribute("height", "14");
    check.setAttribute("viewBox", "0 0 24 24");
    check.setAttribute("fill", "none");
    check.setAttribute("stroke", "currentColor");
    check.setAttribute("stroke-width", "3");
    check.setAttribute("stroke-linecap", "round");
    check.setAttribute("stroke-linejoin", "round");
    check.setAttribute("aria-hidden", "true");
    const path = document.createElementNS("http://www.w3.org/2000/svg", "path");
    path.setAttribute("d", "m5 12 5 5 9-9");
    check.appendChild(path);

    option.append(flag, name, check);
    option.addEventListener("click", () => selectLanguage(lang));
    langMenu.appendChild(option);
  });
}


function renderText() {
  textEl.innerHTML = "";
  spans = chars.map((ch, i) => {
    const span = document.createElement("span");
    span.textContent = ch === " " ? " " : ch;
    if (i < pos) {
      if (status[i] === 1) span.classList.add("done");
      else span.classList.add("wrong");
    } else if (i === pos) {
      span.classList.add("current");
    }
    textEl.appendChild(span);
    return span;
  });
  updateCaret();
}

function updateCaret() {
  if (pos >= spans.length) {
    caretEl.style.opacity = "0";
    return;
  }
  const span = spans[pos];
  const cardRect = cardEl.getBoundingClientRect();
  const spanRect = span.getBoundingClientRect();
  caretEl.style.left = spanRect.left - cardRect.left + "px";
  caretEl.style.top = spanRect.bottom - cardRect.top - 6 + "px";
  caretEl.style.width = Math.max(2, spanRect.width) + "px";
  caretEl.style.opacity = "1";
}

function updateLiveStats() {
  if (!started) {
    liveWpm.textContent = "0";
    liveAcc.textContent = "100%";
    liveTime.textContent = "0.0s";
    return;
  }
  const elapsed = (performance.now() - startTime) / 1000;
  const minutes = elapsed / 60;
  const wpm = minutes > 0 ? Math.round((correctKeystrokes / 5) / minutes) : 0;
  const acc = totalKeystrokes > 0
    ? Math.round((correctKeystrokes / totalKeystrokes) * 100)
    : 100;
  liveWpm.textContent = String(wpm);
  liveAcc.textContent = acc + "%";
  liveTime.textContent = elapsed.toFixed(1) + "s";
}

function reset() {
  target = generateText();
  chars = target.split("");
  pos = 0;
  status = new Array(chars.length).fill(0);
  started = false;
  finished = false;
  startTime = 0;
  restartBtn.disabled = true;
  correctKeystrokes = 0;
  totalKeystrokes = 0;
  if (timerId) {
    clearInterval(timerId);
    timerId = null;
  }
  renderText();
  updateLiveStats();
  resultsModal.classList.remove("show");
  // focus input shortly
  setTimeout(() => inputEl.focus(), 50);
}

function restartCurrentText() {
  pos = 0;
  status = new Array(chars.length).fill(0);
  started = false;
  finished = false;
  startTime = 0;
  restartBtn.disabled = true;
  correctKeystrokes = 0;
  totalKeystrokes = 0;
  if (timerId) {
    clearInterval(timerId);
    timerId = null;
  }
  renderText();
  updateLiveStats();
  resultsModal.classList.remove("show");
  setTimeout(() => inputEl.focus(), 50);
}

function finish() {
  if (finished) return;
  finished = true;
  if (timerId) {
    clearInterval(timerId);
    timerId = null;
  }
  const elapsed = (performance.now() - startTime) / 1000;
  const minutes = elapsed / 60;
  const wpm = minutes > 0 ? Math.round((correctKeystrokes / 5) / minutes) : 0;
  const acc = totalKeystrokes > 0
    ? Math.round((correctKeystrokes / totalKeystrokes) * 100)
    : 100;
  resWpm.textContent = String(wpm);
  resAcc.textContent = acc + "%";
  resTime.textContent = elapsed.toFixed(1) + "s";
  resErrors.textContent = String(totalKeystrokes - correctKeystrokes);
  resultsModal.classList.add("show");
}

function startTimer() {
  if (started) return;
  started = true;
  startTime = performance.now();
  timerId = setInterval(updateLiveStats, 200);
  restartBtn.disabled = false;
}

inputEl.addEventListener("input", (e) => {
  const val = inputEl.value;
  inputEl.value = "";
  if (finished) return;
  if (val.length === 0) return;
  if (!started) startTimer();
  for (const ch of val) {
    if (pos >= chars.length) break;
    totalKeystrokes += 1;
    if (ch === chars[pos]) {
      correctKeystrokes += 1;
      status[pos] = 1;
    } else {
      status[pos] = -1;
    }
    pos += 1;
  }
  renderText();
  updateLiveStats();
  if (pos >= chars.length) finish();
});

inputEl.addEventListener("keydown", (e) => {
  if (e.key === "Backspace") {
    e.preventDefault();
    if (finished) return;
    if (pos > 0) {
      pos -= 1;
      status[pos] = 0;
      renderText();
      updateLiveStats();
    }
  }
});

cardEl.addEventListener("click", () => inputEl.focus());

restartBtn.addEventListener("click", () => {
  if (restartBtn.disabled) return;
  restartCurrentText();
});
changeTextBtn.addEventListener("click", reset);
resultsClose.addEventListener("click", reset);
resultsRestart.addEventListener("click", reset);

langTrigger.addEventListener("click", () => {
  if (langMenu.classList.contains("show")) closeLangMenu();
  else openLangMenu();
});

// Close the language dropdown when clicking anywhere outside it
document.addEventListener("click", (e) => {
  if (!langSelect.contains(e.target)) closeLangMenu();
});

// Keyboard support for the language dropdown
document.addEventListener("keydown", (e) => {
  if (!langMenu.classList.contains("show")) return;
  if (e.key === "Escape") {
    closeLangMenu();
    langTrigger.focus();
    return;
  }
  if (e.key === "ArrowDown" || e.key === "ArrowUp") {
    e.preventDefault();
    const options = Array.from(langMenu.querySelectorAll(".lang-option"));
    if (options.length === 0) return;
    const idx = options.indexOf(document.activeElement);
    const next =
      e.key === "ArrowDown"
        ? options[(idx + 1) % options.length]
        : options[(idx - 1 + options.length) % options.length];
    next.focus();
  }
});

// Close (and reset) when clicking on the backdrop
resultsModal.addEventListener("click", (e) => {
  if (e.target === resultsModal) reset();
});

// Close (and reset) with Escape
document.addEventListener("keydown", (e) => {
  if (e.key === "Escape" && resultsModal.classList.contains("show")) {
    reset();
  }
});

window.addEventListener("resize", () => {
  // recompute caret position after layout changes
  requestAnimationFrame(updateCaret);
});

updateLangTrigger();
renderLangMenu();
reset();
