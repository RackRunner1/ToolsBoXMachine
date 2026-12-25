document.addEventListener("DOMContentLoaded", () => {
  const card = document.getElementById("stopwatch-card");
  const display = document.getElementById("stopwatch-display");
  const toggleBtn = document.getElementById("stopwatch-toggle");
  const toggleLabel = document.getElementById("stopwatch-toggle-label");
  const playIcon = document.getElementById("stopwatch-play-icon");
  const pauseIcon = document.getElementById("stopwatch-pause-icon");
  const lapBtn = document.getElementById("stopwatch-lap");
  const resetBtn = document.getElementById("stopwatch-reset");
  const fullscreenBtn = document.getElementById("stopwatch-fullscreen");

  const lapsWrap = document.getElementById("stopwatch-laps-wrap");
  const lapsList = document.getElementById("stopwatch-laps");

  const themeBtn = document.getElementById("stopwatch-theme-btn");
  const themeModal = document.getElementById("theme-modal");
  const themeClose = document.getElementById("theme-close");
  const themeList = document.getElementById("stopwatch-theme-list");

  const THEMES = [
    { id: "blue", name: "Midnight" },
    { id: "nebula", name: "Nebula" },
    { id: "ocean", name: "Ocean" },
    { id: "forest", name: "Forest" },
    { id: "sunset", name: "Sunset" },
    { id: "sakura", name: "Sakura" },
    { id: "crimson", name: "Crimson" },
    { id: "mono", name: "Mono" },
  ];

  // Theme selection is session-only and nothing is stored on the device.
  const settings = { theme: "blue" };

  function applyTheme() {
    card.dataset.stopwatchTheme = settings.theme;
  }

  /* ---------- Stopwatch state ---------- */

  let running = false;
  let elapsedMs = 0;
  let startedAt = 0;
  let laps = [];
  let rafId = null;
  let lastDisplay = "";

  function pad(value, length = 2) {
    return String(value).padStart(length, "0");
  }

  function currentElapsed() {
    return running ? elapsedMs + (Date.now() - startedAt) : elapsedMs;
  }

  function formatTime(ms) {
    const total = Math.max(0, Math.floor(ms));
    const centiseconds = Math.floor((total % 1000) / 10);
    const totalSeconds = Math.floor(total / 1000);
    const seconds = totalSeconds % 60;
    const minutes = Math.floor(totalSeconds / 60) % 60;
    const hours = Math.floor(totalSeconds / 3600);
    return `${pad(hours)}:${pad(minutes)}:${pad(seconds)}.${pad(centiseconds)}`;
  }

  function renderClock(force = false) {
    const text = formatTime(currentElapsed());
    if (force || text !== lastDisplay) {
      lastDisplay = text;
      display.textContent = text;
    }
  }

  function updateButtons() {
    toggleLabel.textContent = running ? "Pause" : "Start";
    playIcon.toggleAttribute("hidden", running);
    pauseIcon.toggleAttribute("hidden", !running);
    toggleBtn.setAttribute(
      "aria-label",
      running ? "Pause stopwatch" : "Start stopwatch",
    );
    lapBtn.disabled = !running;
    resetBtn.disabled = !running && elapsedMs === 0 && laps.length === 0;
  }

  function renderLaps() {
    if (laps.length === 0) {
      lapsWrap.hidden = true;
      lapsList.innerHTML = "";
      return;
    }

    let bestIndex = -1;
    if (laps.length >= 2) {
      bestIndex = 0;
      laps.forEach((lap, index) => {
        if (lap.lapMs < laps[bestIndex].lapMs) bestIndex = index;
      });
    }

    lapsWrap.hidden = false;
    lapsList.innerHTML = "";

    laps.forEach((lap, index) => {
      const item = document.createElement("li");
      item.className = "stopwatch-lap";
      if (index === bestIndex) item.classList.add("is-best");

      const number = document.createElement("span");
      number.className = "stopwatch-lap-number";
      number.textContent = `Lap ${index + 1}`;

      if (index === bestIndex) {
        const badge = document.createElement("span");
        badge.className = "stopwatch-best-badge";
        badge.textContent = "Best";
        number.appendChild(badge);
      }

      const lapTime = document.createElement("span");
      lapTime.className = "stopwatch-lap-time";
      lapTime.textContent = formatTime(lap.lapMs);

      const totalTime = document.createElement("span");
      totalTime.className = "stopwatch-lap-total";
      totalTime.textContent = formatTime(lap.totalMs);

      item.append(number, lapTime, totalTime);
      lapsList.appendChild(item);
    });

    lapsWrap.scrollTop = lapsWrap.scrollHeight;
  }

  function frame() {
    if (!running) return;
    renderClock();
    rafId = requestAnimationFrame(frame);
  }

  function start() {
    if (running) return;
    running = true;
    startedAt = Date.now();
    updateButtons();
    renderClock();
    rafId = requestAnimationFrame(frame);
  }

  function pause() {
    if (!running) return;
    elapsedMs += Date.now() - startedAt;
    running = false;
    if (rafId !== null) {
      cancelAnimationFrame(rafId);
      rafId = null;
    }
    renderClock();
    updateButtons();
  }

  function toggle() {
    if (running) {
      pause();
    } else {
      start();
    }
  }

  function addLap() {
    if (!running) return;
    const totalMs = currentElapsed();
    const previousTotal = laps.length ? laps[laps.length - 1].totalMs : 0;
    laps.push({ totalMs, lapMs: totalMs - previousTotal });
    renderLaps();
    updateButtons();
  }

  function reset() {
    if (rafId !== null) {
      cancelAnimationFrame(rafId);
      rafId = null;
    }
    running = false;
    elapsedMs = 0;
    startedAt = 0;
    laps = [];
    renderClock(true);
    renderLaps();
    updateButtons();
  }

  toggleBtn.addEventListener("click", toggle);
  lapBtn.addEventListener("click", addLap);
  resetBtn.addEventListener("click", reset);

  /* ---------- Fullscreen ---------- */

  const ICON_EXPAND = fullscreenBtn.innerHTML;
  const ICON_COMPRESS =
    '<svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M8 3v3a2 2 0 0 1-2 2H3m18 0h-3a2 2 0 0 1-2-2V3m0 18v-3a2 2 0 0 1 2-2h3M3 16h3a2 2 0 0 1 2 2v3"></path></svg>';

  function isNativeFullscreen() {
    return Boolean(
      document.fullscreenElement || document.webkitFullscreenElement,
    );
  }

  function applyFullscreenUI(on) {
    card.classList.toggle("is-fullscreen", on);
    document.body.classList.toggle("stopwatch-fullscreen-open", on);
    fullscreenBtn.innerHTML = on ? ICON_COMPRESS : ICON_EXPAND;
    fullscreenBtn.setAttribute(
      "aria-label",
      on ? "Exit fullscreen" : "Enter fullscreen",
    );
    fullscreenBtn.title = on ? "Exit fullscreen" : "Fullscreen";
  }

  function enterFullscreen() {
    const root = document.documentElement;
    const request =
      root.requestFullscreen || root.webkitRequestFullscreen || null;

    if (request) {
      try {
        const result = request.call(root);
        if (result && typeof result.catch === "function") {
          result
            .then(() => applyFullscreenUI(true))
            .catch(() => applyFullscreenUI(true));
        } else {
          applyFullscreenUI(true);
        }
      } catch {
        applyFullscreenUI(true);
      }
    } else {
      applyFullscreenUI(true);
    }
  }

  function exitFullscreen() {
    if (isNativeFullscreen()) {
      if (document.exitFullscreen) {
        document.exitFullscreen().catch(() => applyFullscreenUI(false));
      } else if (document.webkitExitFullscreen) {
        document.webkitExitFullscreen();
      }
    }
    applyFullscreenUI(false);
  }

  fullscreenBtn.addEventListener("click", () => {
    if (card.classList.contains("is-fullscreen")) {
      exitFullscreen();
    } else {
      enterFullscreen();
    }
  });

  function syncFullscreen() {
    applyFullscreenUI(isNativeFullscreen());
  }

  document.addEventListener("fullscreenchange", syncFullscreen);
  document.addEventListener("webkitfullscreenchange", syncFullscreen);

  /* ---------- Theme modal ---------- */

  function openThemeModal() {
    renderThemes();
    themeModal.classList.add("is-open");
    themeModal.setAttribute("aria-hidden", "false");
    document.body.style.overflow = "hidden";
    themeClose.focus();
  }

  function closeThemeModal() {
    if (!themeModal.classList.contains("is-open")) return;
    themeModal.classList.remove("is-open");
    themeModal.setAttribute("aria-hidden", "true");
    document.body.style.overflow = "";
  }

  function selectTheme(id) {
    settings.theme = id;
    applyTheme();
    renderThemes();
  }

  function renderThemes() {
    themeList.innerHTML = "";
    THEMES.forEach((theme) => {
      const option = document.createElement("button");
      option.type = "button";
      option.className = "stopwatch-theme-option";
      option.dataset.theme = theme.id;
      option.setAttribute("role", "radio");
      const active = settings.theme === theme.id;
      option.setAttribute("aria-checked", String(active));
      option.classList.toggle("is-active", active);
      option.setAttribute("aria-label", theme.name);
      option.title = theme.name;

      const preview = document.createElement("span");
      preview.className = "stopwatch-theme-preview";
      preview.setAttribute("aria-hidden", "true");
      const meta = document.createElement("span");
      meta.className = "stopwatch-theme-meta";
      meta.textContent = theme.name;
      option.append(preview, meta);
      option.addEventListener("click", () => selectTheme(theme.id));
      themeList.appendChild(option);
    });
  }

  themeBtn.addEventListener("click", openThemeModal);
  themeClose.addEventListener("click", closeThemeModal);

  themeModal.addEventListener("click", (event) => {
    if (event.target === themeModal) closeThemeModal();
  });

  /* ---------- Keyboard shortcuts ---------- */

  document.addEventListener("keydown", (event) => {
    if (event.defaultPrevented) return;
    if (event.ctrlKey || event.metaKey || event.altKey) return;

    if (event.key === "Escape") {
      if (themeModal.classList.contains("is-open")) {
        closeThemeModal();
        themeBtn.focus();
        event.preventDefault();
      } else if (
        card.classList.contains("is-fullscreen") &&
        !isNativeFullscreen()
      ) {
        applyFullscreenUI(false);
        event.preventDefault();
      }
      return;
    }

    if (themeModal.classList.contains("is-open")) return;

    const target = event.target;
    const tag = target && target.tagName ? target.tagName : "";
    const isTextInput =
      tag === "INPUT" ||
      tag === "TEXTAREA" ||
      tag === "SELECT" ||
      Boolean(target && target.isContentEditable);
    if (isTextInput) return;

    const isButtonLike = tag === "BUTTON" || tag === "A";

    if (event.code === "Space" || event.key === " ") {
      if (isButtonLike || event.repeat) return;
      event.preventDefault();
      toggle();
      return;
    }

    if (event.repeat) return;
    const key = event.key.toLowerCase();
    if (key === "l") {
      event.preventDefault();
      addLap();
    } else if (key === "r") {
      event.preventDefault();
      reset();
    }
  });

  /* ---------- Init ---------- */

  applyTheme();
  applyFullscreenUI(false);
  renderLaps();
  renderClock(true);
  updateButtons();
});
