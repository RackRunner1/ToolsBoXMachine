document.addEventListener("DOMContentLoaded", () => {
  const display = document.getElementById("timer-display");
  const toggleBtn = document.getElementById("timer-toggle");
  const toggleLabel = document.getElementById("timer-toggle-label");
  const playIcon = document.getElementById("timer-play-icon");
  const pauseIcon = document.getElementById("timer-pause-icon");
  const resetBtn = document.getElementById("timer-reset");
  const fullscreenBtn = document.getElementById("timer-fullscreen");
  const card = document.getElementById("timer-card");

  const themeBtn = document.getElementById("timer-theme-btn");
  const songBtn = document.getElementById("timer-song-btn");
  const statsBtn = document.getElementById("timer-stats-btn");

  const soundModal = document.getElementById("sound-modal");
  const soundClose = document.getElementById("sound-close");
  const soundList = document.getElementById("timer-sound-list");
  const volumeInput = document.getElementById("timer-volume");
  const volumeValue = document.getElementById("timer-volume-value");

  const themeModal = document.getElementById("theme-modal");
  const themeClose = document.getElementById("theme-close");
  const themeList = document.getElementById("timer-theme-list");

  const statsModal = document.getElementById("stats-modal");
  const statsClose = document.getElementById("stats-close");
  const statCompleted = document.getElementById("timer-stat-completed");
  const statTotal = document.getElementById("timer-stat-total");

  const finishedModal = document.getElementById("finished-modal");
  const doneBtn = document.getElementById("timer-done");
  const restartBtn = document.getElementById("timer-restart");
  const addMinuteBtn = document.getElementById("timer-add-minute");

  const SETTINGS_KEY = "tbxm_timer_settings";
  const STATS_KEY = "tbxm_timer_stats";

  const pad = (value) => String(value).padStart(2, "0");

  function readJson(key, fallback) {
    try {
      const raw = localStorage.getItem(key);
      const parsed = raw ? JSON.parse(raw) : null;
      return parsed && typeof parsed === "object" ? parsed : fallback;
    } catch {
      return fallback;
    }
  }

  function writeJson(key, value) {
    try {
      localStorage.setItem(key, JSON.stringify(value));
    } catch {
      // Storage can be unavailable (private mode or blocked cookies).
    }
  }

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

  const storedSettings = readJson(SETTINGS_KEY, {});
  const settings = {
    sound:
      typeof storedSettings.sound === "string" &&
      ["digital", "beep", "chime"].includes(storedSettings.sound)
        ? storedSettings.sound
        : "digital",
    volume:
      typeof storedSettings.volume === "number" &&
      storedSettings.volume >= 0 &&
      storedSettings.volume <= 100
        ? Math.round(storedSettings.volume)
        : 70,
    theme: "blue",
  };

  function persistSettings() {
    writeJson(SETTINGS_KEY, { sound: settings.sound, volume: settings.volume });
  }

  // Remove any previously persisted theme now that the color is session-only.
  if (Object.prototype.hasOwnProperty.call(storedSettings, "theme")) {
    persistSettings();
  }

  function applyTheme() {
    card.dataset.timerTheme = settings.theme;
  }

  const storedStats = readJson(STATS_KEY, {});
  const stats = {
    completed:
      typeof storedStats.completed === "number" && storedStats.completed >= 0
        ? Math.floor(storedStats.completed)
        : 0,
    totalSeconds:
      typeof storedStats.totalSeconds === "number" &&
      storedStats.totalSeconds >= 0
        ? Math.floor(storedStats.totalSeconds)
        : 0,
  };

  const SOUNDS = [
    {
      id: "digital",
      name: "Classic Digital",
      description: "Sharp electronic beeps",
    },
    {
      id: "beep",
      name: "Retro Beep",
      description: "Simple low retro pulse",
    },
    {
      id: "chime",
      name: "Gentle Chime",
      description: "Soft ascending notes",
    },
  ];

  /* ---------- Audio ---------- */

  let audioCtx = null;

  function getAudioCtx() {
    const AudioCtor = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtor) return null;
    if (!audioCtx) {
      try {
        audioCtx = new AudioCtor();
      } catch {
        return null;
      }
    }
    if (audioCtx.state === "suspended") {
      audioCtx.resume().catch(() => {});
    }
    return audioCtx;
  }

  function playTone(frequency, duration, level, type, delay = 0) {
    const ctx = getAudioCtx();
    if (!ctx) return;
    const volume = Math.max(0, Math.min(1, settings.volume / 100));
    const gainLevel = Math.max(0.0001, level * volume);
    const start = ctx.currentTime + delay;

    const oscillator = ctx.createOscillator();
    const gain = ctx.createGain();
    oscillator.type = type;
    oscillator.frequency.setValueAtTime(frequency, start);
    gain.gain.setValueAtTime(0.0001, start);
    gain.gain.linearRampToValueAtTime(gainLevel, start + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + duration);

    oscillator.connect(gain);
    gain.connect(ctx.destination);
    oscillator.start(start);
    oscillator.stop(start + duration + 0.03);
  }

  const alarmSounds = {
    digital() {
      [0, 0.36, 0.72].forEach((delay) => {
        playTone(880, 0.14, 0.32, "square", delay);
        playTone(660, 0.14, 0.32, "square", delay + 0.17);
      });
    },
    beep() {
      [0, 0.4, 0.8].forEach((delay) => {
        playTone(440, 0.3, 0.32, "sawtooth", delay);
      });
    },
    chime() {
      [523.25, 659.25, 783.99, 1046.5].forEach((frequency, index) => {
        playTone(frequency, 0.75, 0.24, "sine", index * 0.18);
      });
    },
  };

  function playSound(id) {
    if (settings.volume <= 0) return;
    const sound = alarmSounds[id] || alarmSounds.digital;
    sound();
  }

  /* ---------- Timer state ---------- */

  let durationMs = 0;
  let remainingMs = 0;
  let sessionDurationMs = 0;
  let running = false;
  let endTimestamp = 0;
  let intervalId = null;
  let editing = false;

  function formatTime(totalSeconds) {
    const seconds = Math.max(0, Math.ceil(totalSeconds));
    const hours = Math.floor(seconds / 3600);
    const minutes = Math.floor((seconds % 3600) / 60);
    const secs = seconds % 60;

    if (hours > 0) {
      return `${pad(hours)}:${pad(minutes)}:${pad(secs)}`;
    }
    return `${pad(minutes)}:${pad(secs)}`;
  }

  function currentDisplayText() {
    return formatTime(remainingMs / 1000);
  }

  function updateButtons() {
    toggleLabel.textContent = running ? "Pause" : "Start";
    playIcon.toggleAttribute("hidden", running);
    pauseIcon.toggleAttribute("hidden", !running);
    toggleBtn.setAttribute(
      "aria-label",
      running ? "Pause timer" : "Start timer",
    );
    toggleBtn.disabled = !running && remainingMs <= 0;
    resetBtn.disabled = !running && durationMs <= 0 && remainingMs <= 0;
    display.readOnly = running;
    display.classList.toggle("is-editing", editing);
  }

  function render() {
    if (!editing) {
      display.value = currentDisplayText();
    }
    updateButtons();
  }

  function clearIntervalIfNeeded() {
    if (intervalId !== null) {
      clearInterval(intervalId);
      intervalId = null;
    }
  }

  function startTimer() {
    if (running) return;
    if (editing) commitInput();
    if (remainingMs <= 0) return;

    getAudioCtx();
    running = true;
    endTimestamp = Date.now() + remainingMs;
    intervalId = setInterval(tick, 100);
    render();
  }

  function pauseTimer() {
    if (!running) return;
    const now = Date.now();
    remainingMs = Math.max(0, endTimestamp - now);
    running = false;
    clearIntervalIfNeeded();

    if (remainingMs <= 0) {
      finishTimer();
      return;
    }
    render();
  }

  function tick() {
    if (!running) return;
    remainingMs = Math.max(0, endTimestamp - Date.now());
    if (remainingMs <= 0) {
      remainingMs = 0;
      finishTimer();
      return;
    }
    render();
  }

  function finishTimer() {
    clearIntervalIfNeeded();
    running = false;
    editing = false;
    remainingMs = 0;

    playSound(settings.sound);

    stats.completed += 1;
    stats.totalSeconds += Math.round(sessionDurationMs / 1000);
    writeJson(STATS_KEY, stats);
    updateStatsUI();

    render();
    openModal(finishedModal);
    doneBtn.focus();
  }

  function resetTimer() {
    clearIntervalIfNeeded();
    running = false;
    editing = false;
    display.classList.remove("is-invalid");
    remainingMs = durationMs;
    sessionDurationMs = durationMs;
    render();
  }

  function toggleTimer() {
    if (running) {
      pauseTimer();
    } else {
      startTimer();
    }
  }

  /* ---------- Time input ---------- */

  function formatDigits(digits) {
    // Group digits from the right so the last two digits are always seconds:
    // 2 -> 2, 123 -> 1:23, 12345 -> 1:23:45.
    return digits.replace(/\B(?=(\d{2})+$)/g, ":");
  }

  function parseInput(raw) {
    const digits = String(raw || "").replace(/\D/g, "");
    if (!digits) return { valid: false, seconds: 0 };
    if (digits.length > 6) return { valid: false, seconds: 0 };

    if (digits.length <= 2) {
      return { valid: true, seconds: Number(digits) };
    }

    if (digits.length <= 4) {
      const padded = digits.padStart(4, "0");
      const minutes = Number(padded.slice(0, 2));
      const seconds = Number(padded.slice(2));
      if (seconds >= 60) return { valid: false, seconds: 0 };
      return { valid: true, seconds: minutes * 60 + seconds };
    }

    const hours = Number(digits.slice(0, -4));
    const minutes = Number(digits.slice(-4, -2));
    const seconds = Number(digits.slice(-2));
    if (minutes >= 60 || seconds >= 60) {
      return { valid: false, seconds: 0 };
    }
    return { valid: true, seconds: hours * 3600 + minutes * 60 + seconds };
  }

  let invalidTimeout = null;

  function flashInvalid() {
    display.classList.remove("is-invalid");
    // Restart the shake animation if it is already running.
    void display.offsetWidth;
    display.classList.add("is-invalid");
    clearTimeout(invalidTimeout);
    invalidTimeout = setTimeout(() => {
      display.classList.remove("is-invalid");
    }, 650);
  }

  function beginEditing() {
    if (running || editing) return;
    editing = true;
    display.classList.remove("is-invalid");
    display.value = "";
    render();
  }

  function commitInput() {
    if (!editing) return;

    // Leaving the field empty simply cancels editing and restores the display.
    if (!display.value.trim()) {
      editing = false;
      display.classList.remove("is-invalid");
      render();
      return;
    }

    const parsed = parseInput(display.value);

    if (parsed.valid) {
      editing = false;
      durationMs = parsed.seconds * 1000;
      remainingMs = durationMs;
      sessionDurationMs = durationMs;
      display.classList.remove("is-invalid");
      render();
    } else {
      editing = false;
      flashInvalid();
      render();
    }
  }

  display.addEventListener("focus", () => {
    if (!running) beginEditing();
  });

  // Clear the displayed time as soon as the user clicks/taps the field, before
  // the browser's native focus/click behavior can keep the old value visible.
  display.addEventListener("pointerdown", (event) => {
    if (event.pointerType === "mouse" && event.button !== 0) return;
    if (!running) beginEditing();
  });

  display.addEventListener("click", () => {
    if (!running) beginEditing();
  });

  display.addEventListener("input", () => {
    if (!editing) {
      editing = true;
      display.classList.remove("is-invalid");
    }
    const digits = display.value.replace(/\D/g, "").slice(0, 6);
    const formatted = formatDigits(digits);
    if (display.value !== formatted) {
      display.value = formatted;
    }
    try {
      display.setSelectionRange(formatted.length, formatted.length);
    } catch {
      // Ignore browsers that do not support selection on this input.
    }
  });

  display.addEventListener("keydown", (event) => {
    if (event.key === "Enter" || event.key === "Escape") {
      event.preventDefault();
      event.stopPropagation();
      if (editing) commitInput();
      display.blur();
    }
  });

  display.addEventListener("blur", () => {
    if (editing) commitInput();
  });

  document.addEventListener(
    "pointerdown",
    (event) => {
      if (editing && event.target !== display) {
        commitInput();
        display.blur();
      }
    },
    true,
  );

  toggleBtn.addEventListener("click", toggleTimer);
  resetBtn.addEventListener("click", resetTimer);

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
    document.body.classList.toggle("timer-fullscreen-open", on);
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
    const isOn = card.classList.contains("is-fullscreen");
    if (isOn) {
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

  /* ---------- Modals ---------- */

  function openModal(modal) {
    document.querySelectorAll(".timer-modal.is-open").forEach((open) => {
      if (open !== modal) {
        open.classList.remove("is-open");
        open.setAttribute("aria-hidden", "true");
      }
    });
    modal.classList.add("is-open");
    modal.setAttribute("aria-hidden", "false");
    document.body.style.overflow = "hidden";
  }

  function closeModal(modal) {
    modal.classList.remove("is-open");
    modal.setAttribute("aria-hidden", "true");
    if (!document.querySelector(".timer-modal.is-open")) {
      document.body.style.overflow = "";
    }
  }

  function closeTopModal() {
    const open = document.querySelector(".timer-modal.is-open");
    if (!open) return false;
    if (open === finishedModal) {
      doneBtn.click();
    } else {
      closeModal(open);
    }
    return true;
  }

  document.querySelectorAll(".timer-modal").forEach((modal) => {
    modal.addEventListener("click", (event) => {
      if (event.target === modal && modal !== finishedModal) {
        closeModal(modal);
      }
    });
  });

  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && !editing) {
      if (closeTopModal()) {
        event.preventDefault();
        return;
      }
      if (
        card.classList.contains("is-fullscreen") &&
        !isNativeFullscreen()
      ) {
        applyFullscreenUI(false);
      }
    }
  });

  /* ---------- Sound modal ---------- */

  const CHECK_ICON =
    '<svg xmlns="http://www.w3.org/2000/svg" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 6 9 17l-5-5"></path></svg>';
  const PLAY_ICON =
    '<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><polygon points="6 4 20 12 6 20 6 4"></polygon></svg>';

  function selectSound(id, preview) {
    settings.sound = id;
    persistSettings();
    renderSounds();
    if (preview) playSound(id);
  }

  function renderSounds() {
    soundList.innerHTML = "";
    SOUNDS.forEach((sound) => {
      const option = document.createElement("button");
      option.type = "button";
      option.className = "timer-sound-option";
      option.dataset.sound = sound.id;
      option.setAttribute("role", "radio");
      const active = settings.sound === sound.id;
      option.setAttribute("aria-checked", String(active));
      option.classList.toggle("is-active", active);

      const check = document.createElement("span");
      check.className = "timer-sound-check";
      check.setAttribute("aria-hidden", "true");
      check.innerHTML = CHECK_ICON;

      const info = document.createElement("span");
      info.className = "timer-sound-info";
      const soundName = document.createElement("strong");
      soundName.textContent = sound.name;
      const soundDescription = document.createElement("small");
      soundDescription.textContent = sound.description;
      info.append(soundName, soundDescription);

      const play = document.createElement("span");
      play.className = "timer-sound-play";
      play.setAttribute("aria-hidden", "true");
      play.innerHTML = PLAY_ICON;

      option.append(check, info, play);
      option.addEventListener("click", () => selectSound(sound.id, true));
      soundList.appendChild(option);
    });
  }

  function updateVolumeUI() {
    volumeInput.value = String(settings.volume);
    volumeInput.style.setProperty("--volume-fill", `${settings.volume}%`);
    volumeValue.textContent = `${settings.volume}%`;
  }

  volumeInput.addEventListener("input", () => {
    settings.volume = Number(volumeInput.value);
    persistSettings();
    updateVolumeUI();
  });

  volumeInput.addEventListener("change", () => {
    if (settings.volume > 0) playSound(settings.sound);
  });

  songBtn.addEventListener("click", () => {
    renderSounds();
    updateVolumeUI();
    openModal(soundModal);
  });
  soundClose.addEventListener("click", () => closeModal(soundModal));

  /* ---------- Theme modal ---------- */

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
      option.className = "timer-theme-option";
      option.dataset.theme = theme.id;
      option.setAttribute("role", "radio");
      const active = settings.theme === theme.id;
      option.setAttribute("aria-checked", String(active));
      option.classList.toggle("is-active", active);
      option.setAttribute("aria-label", theme.name);
      option.title = theme.name;

      const preview = document.createElement("span");
      preview.className = "timer-theme-preview";
      preview.setAttribute("aria-hidden", "true");
      const meta = document.createElement("span");
      meta.className = "timer-theme-meta";
      meta.textContent = theme.name;
      option.append(preview, meta);
      option.addEventListener("click", () => selectTheme(theme.id));
      themeList.appendChild(option);
    });
  }

  themeBtn.addEventListener("click", () => {
    renderThemes();
    openModal(themeModal);
  });
  themeClose.addEventListener("click", () => closeModal(themeModal));

  /* ---------- Stats modal ---------- */

  function formatTotalTime(totalSeconds) {
    if (totalSeconds < 60) return `${totalSeconds}s`;
    const hours = Math.floor(totalSeconds / 3600);
    const minutes = Math.floor((totalSeconds % 3600) / 60);
    const seconds = totalSeconds % 60;
    if (hours > 0) {
      return minutes > 0 ? `${hours}h ${minutes}m` : `${hours}h`;
    }
    if (seconds > 0) return `${minutes}m ${seconds}s`;
    return `${minutes}m`;
  }

  function updateStatsUI() {
    statCompleted.textContent = String(stats.completed);
    statTotal.textContent = formatTotalTime(stats.totalSeconds);
  }

  statsBtn.addEventListener("click", () => {
    updateStatsUI();
    openModal(statsModal);
  });
  statsClose.addEventListener("click", () => closeModal(statsModal));

  /* ---------- Finished modal ---------- */

  doneBtn.addEventListener("click", () => {
    closeModal(finishedModal);
    running = false;
    editing = false;
    remainingMs = 0;
    render();
  });

  restartBtn.addEventListener("click", () => {
    closeModal(finishedModal);
    remainingMs = durationMs;
    sessionDurationMs = durationMs;
    render();
    startTimer();
  });

  addMinuteBtn.addEventListener("click", () => {
    closeModal(finishedModal);
    remainingMs = 60 * 1000;
    sessionDurationMs = remainingMs;
    render();
    startTimer();
  });

  /* ---------- Init ---------- */

  applyTheme();
  renderSounds();
  updateVolumeUI();
  updateStatsUI();
  applyFullscreenUI(false);
  resetTimer();
});
