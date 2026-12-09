const EN_TEXTS = [
  "The quick brown fox jumps over the lazy dog near the riverbank while the sun sets behind the distant hills. Birds return to their nests and the wind carries the scent of pine through the quiet forest. It is a calm evening, perfect for a slow walk home.",
  "Technology has changed the way we communicate, work, and learn. Every day, new tools appear that make tasks easier and faster. Yet the most important skills remain simple: focus, patience, and the willingness to keep improving one step at a time.",
  "Reading a good book can transport you to another world. The characters become friends, and their journeys feel like your own. When the last page is turned, you carry a piece of that story with you for a long time.",
];

const FR_TEXTS = [
  "Le renard brun rapide saute par-dessus le chien paresseux près de la rivière pendant que le soleil se couche derrière les collines. Les oiseaux regagnent leurs nids et le vent porte l'odeur des pins dans la forêt tranquille. C'est une soirée calme, parfaite pour une promenade.",
  "La technologie a changé notre façon de communiquer, de travailler et d'apprendre. Chaque jour, de nouveaux outils apparaissent et rendent les tâches plus simples et plus rapides. Pourtant, les compétences essentielles restent les mêmes : la concentration, la patience et l'envie de progresser pas à pas.",
  "Lire un bon livre peut vous transporter dans un autre monde. Les personnages deviennent des amis et leurs aventures semblent être les vôtres. Lorsque la dernière page est tournée, vous emportez un morceau de cette histoire avec vous pendant longtemps.",
];

const ES_TEXTS = [
  "El rápido zorro marrón salta sobre el perro perezoso junto al río mientras el sol se pone detrás de las colinas lejanas. Los pájaros vuelven a sus nidos y el viento lleva el aroma de los pinos por el bosque tranquilo. Es una tarde serena, perfecta para dar un paseo.",
  "La tecnología ha cambiado la forma en que nos comunicamos, trabajamos y aprendemos. Cada día aparecen nuevas herramientas que hacen las tareas más fáciles y rápidas. Sin embargo, las habilidades más importantes siguen siendo sencillas: la concentración, la paciencia y las ganas de mejorar paso a paso.",
  "Leer un buen libro puede transportarte a otro mundo. Los personajes se convierten en amigos y sus aventuras se sienten como propias. Cuando se pasa la última página, te llevas un pedazo de esa historia contigo durante mucho tiempo.",
];

const ZH_TEXTS = [
  "清晨的阳光穿过树林，照在安静的小路上。远处的山峦被薄雾笼罩，几只小鸟在枝头轻声歌唱。这是散步的好时候，让人感到平静而放松。",
  "科技改变了我们交流、工作和学习的方式。每天都有新的工具让事情变得更快更容易。然而最重要的能力依然简单：专注、耐心，以及愿意一点一点进步的心态。",
  "读一本好书可以带你进入另一个世界。书中的人物像朋友一样，他们的旅程仿佛也是你的旅程。合上最后一页时，这段故事会陪伴你很久很久。",
];

// charsPerWord is the divisor used to turn keystrokes into a speed value.
// Latin scripts count 5 characters as a word; Chinese is measured in characters.
const LANGUAGES = [
  { code: "EN", name: "English", flag: "🇬🇧", texts: EN_TEXTS, charsPerWord: 5, unit: "WPM", aliases: ["anglais"] },
  { code: "FR", name: "Français", flag: "🇫🇷", texts: FR_TEXTS, charsPerWord: 5, unit: "WPM", aliases: ["french"] },
  { code: "ES", name: "Español", flag: "🇪🇸", texts: ES_TEXTS, charsPerWord: 5, unit: "WPM", aliases: ["spanish", "espagnol"] },
  { code: "ZH", name: "中文", flag: "🇨🇳", texts: ZH_TEXTS, charsPerWord: 1, unit: "CPM", aliases: ["chinese", "chinois", "zhongwen"] },
];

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
const langSearch = document.getElementById("lang-search");
const langOptions = document.getElementById("lang-options");

const liveWpm = document.getElementById("live-wpm");
const liveWpmLabel = document.getElementById("live-wpm-label");
const liveAcc = document.getElementById("live-acc");
const liveTime = document.getElementById("live-time");

const resWpm = document.getElementById("res-wpm");
const resWpmLabel = document.getElementById("res-wpm-label");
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
let langQuery = "";
let composing = false;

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
  liveWpmLabel.textContent = currentLang.unit;
  resWpmLabel.textContent = currentLang.unit;
}

function openLangMenu() {
  langQuery = "";
  langSearch.value = "";
  renderLangMenu();
  langMenu.classList.add("show");
  langTrigger.setAttribute("aria-expanded", "true");
  // The search field is ready to type in as soon as the dropdown opens
  langSearch.focus({ preventScroll: true });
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

function normalizeSearch(value) {
  return value
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "")
    .toLowerCase()
    .trim();
}

function renderLangMenu() {
  langOptions.innerHTML = "";
  const query = normalizeSearch(langQuery);
  const matches = LANGUAGES.filter((lang) =>
    [lang.name, lang.code, ...(lang.aliases || [])].some((value) =>
      normalizeSearch(value).includes(query)
    )
  );

  if (matches.length === 0) {
    const empty = document.createElement("div");
    empty.className = "lang-empty";
    empty.textContent = "No language found";
    langOptions.appendChild(empty);
    return;
  }

  matches.forEach((lang) => {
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
    langOptions.appendChild(option);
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
  // Keep the hidden input at the caret so IME candidate windows (Chinese,
  // Japanese...) pop up where the user is typing instead of the card corner.
  inputEl.style.left = caretEl.style.left;
  inputEl.style.top = caretEl.style.top;
}

function computeSpeed(elapsedSeconds) {
  const minutes = elapsedSeconds / 60;
  return minutes > 0
    ? Math.round((correctKeystrokes / currentLang.charsPerWord) / minutes)
    : 0;
}

function updateLiveStats() {
  if (!started) {
    liveWpm.textContent = "0";
    liveAcc.textContent = "100%";
    liveTime.textContent = "0.0s";
    return;
  }
  const elapsed = (performance.now() - startTime) / 1000;
  const wpm = computeSpeed(elapsed);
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
  composing = false;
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
  composing = false;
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
  const wpm = computeSpeed(elapsed);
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

function handleTypedValue(val) {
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
}

inputEl.addEventListener("compositionstart", () => {
  composing = true;
});

// Dead keys (^, ´, ¨, ~...) and IMEs emit intermediate characters while
// composing. Only count the final committed character, never the accent alone.
inputEl.addEventListener("compositionend", () => {
  composing = false;
  const val = inputEl.value;
  inputEl.value = "";
  handleTypedValue(val);
});

inputEl.addEventListener("input", (e) => {
  if (composing || e.isComposing) return;
  const val = inputEl.value;
  inputEl.value = "";
  handleTypedValue(val);
});

inputEl.addEventListener("keydown", (e) => {
  if (composing || e.isComposing) return;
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

langSearch.addEventListener("input", () => {
  langQuery = langSearch.value;
  renderLangMenu();
});

// Enter in the search field selects the first matching language
langSearch.addEventListener("keydown", (e) => {
  if (e.key === "Enter") {
    e.preventDefault();
    const first = langOptions.querySelector(".lang-option");
    if (first) first.click();
  }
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
    const options = Array.from(langOptions.querySelectorAll(".lang-option"));
    if (options.length === 0) return;
    const idx = options.indexOf(document.activeElement);
    let next;
    if (e.key === "ArrowDown") {
      next = idx < 0 ? options[0] : options[(idx + 1) % options.length];
    } else {
      next = idx < 0 ? options[options.length - 1] : options[(idx - 1 + options.length) % options.length];
    }
    next.focus();
    next.scrollIntoView({ block: "nearest" });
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
