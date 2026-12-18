(() => {
  "use strict";

  var ELAPSED_WINDOW_MS = 48 * 60 * 60 * 1000;
  var DAY_MS = 24 * 60 * 60 * 1000;
  var WEEK_MS = 7 * DAY_MS;

  var I18N = {
    en: {
      locale: "en-US",
      timeZoneFallback: "Local time",
      statusCountdown: "Time until New Year",
      statusElapsed: "Time since New Year",
      yearCountdown: "Counting down to <strong>{year}</strong>",
      yearElapsed: "Welcome to <strong>{year}</strong>",
      targetCountdown: "New Year: <strong>{date}</strong>",
      targetElapsed: "New Year was: <strong>{date}</strong>",
      progressCountdown: "Year progress",
      progressElapsed: "New Year progress",
      faqCountdown:
        "There are {remaining} until New Year, on {day} at 00:00 in your timezone.",
      faqElapsed: "New Year started {remaining} ago, on {date} at 00:00.",
      staticCountdown:
        "New Year {year} is on {date}. There are currently {remaining} left until New Year in your timezone.",
      staticElapsed:
        "Happy New Year! New Year {year} started {remaining} ago, on {date}.",
      andWord: "and",
      units: {
        day: { one: "day", other: "days" },
        hour: { one: "hour", other: "hours" },
        minute: { one: "minute", other: "minutes" },
      },
      calendarSummary: "New Year's Day {year}",
      calendarDescription:
        "New Year countdown by TBXM: https://www.tbxm.org/tools/new-year-countdown/new-year-countdown",
      copied: "Copied!",
      copyFailed: "Copy failed — select the code manually.",
    },
    fr: {
      locale: "fr-FR",
      timeZoneFallback: "Heure locale",
      statusCountdown: "Temps avant le Nouvel An",
      statusElapsed: "Temps depuis le Nouvel An",
      yearCountdown: "Compte à rebours jusqu’à <strong>{year}</strong>",
      yearElapsed: "Bienvenue en <strong>{year}</strong>",
      targetCountdown: "Nouvel An : <strong>{date}</strong>",
      targetElapsed: "Le Nouvel An était : <strong>{date}</strong>",
      progressCountdown: "Progression de l’année",
      progressElapsed: "Progression du Nouvel An",
      faqCountdown:
        "Il reste {remaining} avant le Nouvel An, le {day} à 00:00 dans votre fuseau horaire.",
      faqElapsed:
        "Le Nouvel An a commencé il y a {remaining}, le {date} à 00:00.",
      staticCountdown:
        "Le Nouvel An {year} tombe le {date}. Il reste actuellement {remaining} avant le Nouvel An dans votre fuseau horaire.",
      staticElapsed:
        "Bonne année ! Le Nouvel An {year} a commencé il y a {remaining}, le {date}.",
      andWord: "et",
      units: {
        day: { one: "jour", other: "jours" },
        hour: { one: "heure", other: "heures" },
        minute: { one: "minute", other: "minutes" },
      },
      calendarSummary: "Jour de l’an {year}",
      calendarDescription:
        "Compte à rebours du Nouvel An par TBXM : https://www.tbxm.org/tools/new-year-countdown/new-year-countdown",
      copied: "Copié !",
      copyFailed: "Échec de la copie — sélectionnez le code manuellement.",
    },
    es: {
      locale: "es-ES",
      timeZoneFallback: "Hora local",
      statusCountdown: "Tiempo hasta Año Nuevo",
      statusElapsed: "Tiempo desde Año Nuevo",
      yearCountdown: "Cuenta atrás para <strong>{year}</strong>",
      yearElapsed: "Bienvenido a <strong>{year}</strong>",
      targetCountdown: "Año Nuevo: <strong>{date}</strong>",
      targetElapsed: "El Año Nuevo fue: <strong>{date}</strong>",
      progressCountdown: "Progreso del año",
      progressElapsed: "Progreso del Año Nuevo",
      faqCountdown:
        "Faltan {remaining} para Año Nuevo, el {day} a las 00:00 en tu zona horaria.",
      faqElapsed:
        "El Año Nuevo comenzó hace {remaining}, el {date} a las 00:00.",
      staticCountdown:
        "El Año Nuevo {year} es el {date}. Actualmente quedan {remaining} para Año Nuevo en tu zona horaria.",
      staticElapsed:
        "¡Feliz Año Nuevo! El Año Nuevo {year} comenzó hace {remaining}, el {date}.",
      andWord: "y",
      units: {
        day: { one: "día", other: "días" },
        hour: { one: "hora", other: "horas" },
        minute: { one: "minuto", other: "minutos" },
      },
      calendarSummary: "Año Nuevo {year}",
      calendarDescription:
        "Cuenta atrás de Año Nuevo por TBXM: https://www.tbxm.org/tools/new-year-countdown/new-year-countdown",
      copied: "¡Copiado!",
      copyFailed:
        "No se pudo copiar — selecciona el código manualmente.",
    },
    pt: {
      locale: "pt-BR",
      timeZoneFallback: "Hora local",
      statusCountdown: "Tempo até o Ano Novo",
      statusElapsed: "Tempo desde o Ano Novo",
      yearCountdown: "Contagem regressiva para <strong>{year}</strong>",
      yearElapsed: "Bem-vindo a <strong>{year}</strong>",
      targetCountdown: "Ano Novo: <strong>{date}</strong>",
      targetElapsed: "O Ano Novo foi: <strong>{date}</strong>",
      progressCountdown: "Progresso do ano",
      progressElapsed: "Progresso do Ano Novo",
      faqCountdown:
        "Faltam {remaining} para o Ano Novo, em {day} às 00:00 no seu fuso horário.",
      faqElapsed:
        "O Ano Novo começou há {remaining}, em {date} às 00:00.",
      staticCountdown:
        "O Ano Novo de {year} é em {date}. Atualmente faltam {remaining} para o Ano Novo no seu fuso horário.",
      staticElapsed:
        "Feliz Ano Novo! O Ano Novo de {year} começou há {remaining}, em {date}.",
      andWord: "e",
      units: {
        day: { one: "dia", other: "dias" },
        hour: { one: "hora", other: "horas" },
        minute: { one: "minuto", other: "minutos" },
      },
      calendarSummary: "Ano Novo {year}",
      calendarDescription:
        "Contagem regressiva de Ano Novo por TBXM: https://www.tbxm.org/tools/new-year-countdown/new-year-countdown",
      copied: "Copiado!",
      copyFailed: "Falha ao copiar — selecione o código manualmente.",
    },
    tr: {
      locale: "tr-TR",
      timeZoneFallback: "Yerel saat",
      statusCountdown: "Yeni Yıla Kalan Süre",
      statusElapsed: "Yeni Yıldan Geçen Süre",
      yearCountdown: "<strong>{year}</strong> yılına geri sayım",
      yearElapsed: "<strong>{year}</strong> yılına hoş geldiniz",
      targetCountdown: "Yeni Yıl: <strong>{date}</strong>",
      targetElapsed: "Yeni Yıl tarihi: <strong>{date}</strong>",
      progressCountdown: "Yıl ilerlemesi",
      progressElapsed: "Yeni Yıl ilerlemesi",
      faqCountdown:
        "Yeni Yıla {remaining} kaldı. Yeni Yıl, saat diliminizde {day} tarihinde 00:00'da başlıyor.",
      faqElapsed:
        "Yeni Yıl {remaining} önce, {date} tarihinde 00:00'da başladı.",
      staticCountdown:
        "{year} Yeni Yılı {date} tarihinde. Saat diliminizde Yeni Yıla şu anda {remaining} kaldı.",
      staticElapsed:
        "Mutlu Yıllar! {year} Yeni Yılı {remaining} önce, {date} tarihinde başladı.",
      andWord: "ve",
      units: {
        day: { other: "gün" },
        hour: { other: "saat" },
        minute: { other: "dakika" },
      },
      calendarSummary: "Yeni Yıl {year}",
      calendarDescription:
        "TBXM Yeni Yıl geri sayımı: https://www.tbxm.org/tools/new-year-countdown/new-year-countdown",
      copied: "Kopyalandı!",
      copyFailed: "Kopyalanamadı — kodu manuel olarak seçin.",
    },
    id: {
      locale: "id-ID",
      timeZoneFallback: "Waktu lokal",
      statusCountdown: "Waktu Menuju Tahun Baru",
      statusElapsed: "Waktu Sejak Tahun Baru",
      yearCountdown: "Hitung mundur menuju <strong>{year}</strong>",
      yearElapsed: "Selamat datang di <strong>{year}</strong>",
      targetCountdown: "Tahun Baru: <strong>{date}</strong>",
      targetElapsed: "Tahun Baru jatuh pada: <strong>{date}</strong>",
      progressCountdown: "Kemajuan tahun",
      progressElapsed: "Kemajuan Tahun Baru",
      faqCountdown:
        "Tinggal {remaining} menuju Tahun Baru, pada {day} pukul 00:00 di zona waktu Anda.",
      faqElapsed:
        "Tahun Baru dimulai {remaining} yang lalu, pada {date} pukul 00:00.",
      staticCountdown:
        "Tahun Baru {year} jatuh pada {date}. Saat ini tersisa {remaining} menuju Tahun Baru di zona waktu Anda.",
      staticElapsed:
        "Selamat Tahun Baru! Tahun Baru {year} dimulai {remaining} yang lalu, pada {date}.",
      andWord: "dan",
      units: {
        day: { other: "hari" },
        hour: { other: "jam" },
        minute: { other: "menit" },
      },
      calendarSummary: "Tahun Baru {year}",
      calendarDescription:
        "Hitung mundur Tahun Baru oleh TBXM: https://www.tbxm.org/tools/new-year-countdown/new-year-countdown",
      copied: "Disalin!",
      copyFailed: "Gagal menyalin — pilih kode secara manual.",
    },
    ru: {
      locale: "ru-RU",
      timeZoneFallback: "Местное время",
      statusCountdown: "Время до Нового года",
      statusElapsed: "Время с Нового года",
      yearCountdown: "Обратный отсчёт до <strong>{year}</strong>",
      yearElapsed: "С Новым <strong>{year}</strong> годом",
      targetCountdown: "Новый год: <strong>{date}</strong>",
      targetElapsed: "Новый год был: <strong>{date}</strong>",
      progressCountdown: "Прогресс года",
      progressElapsed: "Прогресс Нового года",
      faqCountdown:
        "До Нового года осталось {remaining} — {day} в 00:00 по вашему часовому поясу.",
      faqElapsed:
        "Новый год начался {remaining} назад, {date} в 00:00.",
      staticCountdown:
        "Новый год {year} — это {date}. Сейчас до Нового года осталось {remaining} по вашему часовому поясу.",
      staticElapsed:
        "С Новым годом! Новый год {year} начался {remaining} назад, {date}.",
      andWord: "и",
      units: {
        day: { one: "день", few: "дня", many: "дней", other: "дня" },
        hour: { one: "час", few: "часа", many: "часов", other: "часа" },
        minute: {
          one: "минута",
          few: "минуты",
          many: "минут",
          other: "минуты",
        },
      },
      calendarSummary: "Новый год {year}",
      calendarDescription:
        "Обратный отсчёт до Нового года от TBXM: https://www.tbxm.org/tools/new-year-countdown/new-year-countdown",
      copied: "Скопировано!",
      copyFailed: "Не удалось скопировать — выделите код вручную.",
    },
    zh: {
      locale: "zh-CN",
      timeZoneFallback: "本地时间",
      statusCountdown: "距离新年的倒计时",
      statusElapsed: "新年已经过去",
      yearCountdown: "距离 <strong>{year}</strong> 年倒计时",
      yearElapsed: "欢迎来到 <strong>{year}</strong> 年",
      targetCountdown: "新年：<strong>{date}</strong>",
      targetElapsed: "新年日期：<strong>{date}</strong>",
      progressCountdown: "年度进度",
      progressElapsed: "新年进度",
      faqCountdown:
        "距离新年还有 {remaining}，新年在您所在时区的 {day} 00:00 开始。",
      faqElapsed: "新年已经开始 {remaining}，开始于 {date} 00:00。",
      staticCountdown:
        "{year} 年新年是 {date}。您所在时区距离新年目前还有 {remaining}。",
      staticElapsed:
        "新年快乐！{year} 年新年已经开始 {remaining}，开始于 {date}。",
      andWord: "",
      units: {
        day: { other: "天" },
        hour: { other: "小时" },
        minute: { other: "分钟" },
      },
      calendarSummary: "{year} 年元旦",
      calendarDescription:
        "TBXM 新年倒计时：https://www.tbxm.org/tools/new-year-countdown/new-year-countdown",
      copied: "已复制！",
      copyFailed: "复制失败 — 请手动选择代码。",
    },
  };

  function getLanguage() {
    var lang = (document.documentElement.lang || "en").toLowerCase();
    if (lang.indexOf("zh") === 0) return "zh";
    var base = lang.split("-")[0];
    return I18N[base] ? base : "en";
  }

  var lang = getLanguage();
  var i18n = I18N[lang];
  var pluralRules = null;

  try {
    if (window.Intl && Intl.PluralRules) {
      pluralRules = new Intl.PluralRules(i18n.locale);
    }
  } catch {
    pluralRules = null;
  }

  var elDays = document.getElementById("ny-days");
  var elHours = document.getElementById("ny-hours");
  var elMinutes = document.getElementById("ny-minutes");
  var elSeconds = document.getElementById("ny-seconds");
  var elStatus = document.getElementById("ny-status");
  var elStatusText = document.getElementById("ny-status-text");
  var elYearLabel = document.getElementById("ny-year-label");
  var elTargetLine = document.getElementById("ny-target-line");
  var elFill = document.getElementById("ny-progress-fill");
  var elPct = document.getElementById("ny-progress-pct");
  var elProgressLabel = document.getElementById("ny-progress-label");
  var elFaqAnswer = document.getElementById("ny-faq-answer");
  var elStaticAnswer = document.getElementById("ny-static-answer");

  // The page can be updated independently of this script (or served from a
  // cache), so never assume an element exists: a missing node must not stop the
  // countdown from ticking.
  function setText(el, value) {
    if (el) {
      el.textContent = value;
    }
  }

  function setTextById(id, value) {
    setText(document.getElementById(id), value);
  }

  function setHTML(el, value) {
    if (el) {
      el.innerHTML = value;
    }
  }

  function setWidth(el, value) {
    if (el && el.style) {
      el.style.width = value;
    }
  }

  function pad(n) {
    return String(n).padStart(2, "0");
  }

  function formatTemplate(template, values) {
    return template.replace(/\{(\w+)\}/g, function (match, key) {
      return values[key] !== undefined ? values[key] : match;
    });
  }

  function plural(n, unit) {
    var forms = i18n.units[unit];
    var category = pluralRules ? pluralRules.select(n) : n === 1 ? "one" : "other";
    var word = forms[category] || forms.other;
    return n + " " + word;
  }

  function formatRemaining(d, h, m) {
    var join = i18n.andWord ? " " + i18n.andWord + " " : " ";
    if (d > 0) {
      return plural(d, "day") + join + plural(h, "hour");
    }
    if (h > 0) {
      return plural(h, "hour") + join + plural(m, "minute");
    }
    return plural(m, "minute");
  }

  function formatDay(d) {
    try {
      return d.toLocaleDateString(i18n.locale, {
        weekday: "long",
        month: "long",
        day: "numeric",
        year: "numeric",
      });
    } catch {
      return d.toDateString();
    }
  }

  function getTimeZoneName() {
    try {
      var tz = Intl.DateTimeFormat().resolvedOptions().timeZone;
      return tz || i18n.timeZoneFallback;
    } catch {
      return i18n.timeZoneFallback;
    }
  }

  function formatTargetDate(d, tz) {
    var options = {
      weekday: "long",
      year: "numeric",
      month: "long",
      day: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    };
    try {
      return d.toLocaleString(
        i18n.locale,
        Object.assign({ timeZone: tz }, options),
      );
    } catch {
      return d.toLocaleString(i18n.locale, options);
    }
  }

  function formatNumber(value) {
    try {
      return Number(value).toLocaleString(i18n.locale);
    } catch {
      return String(value);
    }
  }

  function computeState(now) {
    var y = now.getFullYear();
    var yearStart = new Date(y, 0, 1, 0, 0, 0, 0);
    var yearEnd = new Date(y + 1, 0, 1, 0, 0, 0, 0);
    var sinceNewYear = now.getTime() - yearStart.getTime();
    if (sinceNewYear >= 0 && sinceNewYear < ELAPSED_WINDOW_MS) {
      return {
        mode: "elapsed",
        diffMs: sinceNewYear,
        targetYear: y,
        yearStart: yearStart,
        yearEnd: yearEnd,
      };
    }
    return {
      mode: "countdown",
      diffMs: yearEnd.getTime() - now.getTime(),
      targetYear: y + 1,
      yearStart: yearStart,
      yearEnd: yearEnd,
    };
  }

  function countWeekdays(now, target) {
    var cursor = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    var count = 0;
    while (cursor.getTime() < target.getTime()) {
      var day = cursor.getDay();
      if (day !== 0 && day !== 6) {
        count += 1;
      }
      cursor.setDate(cursor.getDate() + 1);
    }
    return count;
  }

  function updateMetrics(now, state) {
    var nextDiff = Math.max(0, state.yearEnd.getTime() - now.getTime());
    var totalSeconds = Math.floor(nextDiff / 1000);
    var days = Math.floor(totalSeconds / 86400);
    var daysSince = Math.max(
      0,
      Math.floor((now.getTime() - state.yearStart.getTime()) / DAY_MS),
    );

    setTextById("ny-metric-days", formatNumber(days));
    setTextById(
      "ny-metric-weeks",
      formatNumber(Math.floor(nextDiff / WEEK_MS)),
    );
    setTextById(
      "ny-metric-hours",
      formatNumber(Math.floor(totalSeconds / 3600)),
    );
    setTextById(
      "ny-metric-minutes",
      formatNumber(Math.floor(totalSeconds / 60)),
    );
    setTextById("ny-metric-seconds", formatNumber(totalSeconds));
    setTextById(
      "ny-metric-sleeps",
      formatNumber(Math.ceil(nextDiff / DAY_MS)),
    );
    setTextById(
      "ny-metric-weekdays",
      formatNumber(countWeekdays(now, state.yearEnd)),
    );
    setTextById("ny-metric-days-since", formatNumber(daysSince));
  }

  function render() {
    var now = new Date();
    var tz = getTimeZoneName();
    var state = computeState(now);
    var diff = Math.max(0, state.diffMs);

    var totalSec = Math.floor(diff / 1000);
    var d = Math.floor(totalSec / 86400);
    var h = Math.floor((totalSec % 86400) / 3600);
    var m = Math.floor((totalSec % 3600) / 60);
    var s = totalSec % 60;

    setText(elDays, String(d));
    setText(elHours, pad(h));
    setText(elMinutes, pad(m));
    setText(elSeconds, pad(s));

    if (elStatus) {
      elStatus.classList.toggle("elapsed", state.mode === "elapsed");
    }

    if (state.mode === "elapsed") {
      var elapsedDate = formatDay(state.yearStart);
      setText(
        elFaqAnswer,
        formatTemplate(i18n.faqElapsed, {
          remaining: formatRemaining(d, h, m),
          date: elapsedDate,
        }),
      );
      setText(elStatusText, i18n.statusElapsed);
      setHTML(
        elYearLabel,
        formatTemplate(i18n.yearElapsed, { year: state.targetYear }),
      );
      setHTML(
        elTargetLine,
        formatTemplate(i18n.targetElapsed, {
          date: formatTargetDate(state.yearStart, tz),
        }),
      );
      setText(
        elStaticAnswer,
        formatTemplate(i18n.staticElapsed, {
          year: state.targetYear,
          remaining: formatRemaining(d, h, m),
          date: elapsedDate,
        }),
      );
    } else {
      var newYearDate = formatDay(state.yearEnd);
      setText(
        elFaqAnswer,
        formatTemplate(i18n.faqCountdown, {
          remaining: formatRemaining(d, h, m),
          day: newYearDate,
        }),
      );
      setText(elStatusText, i18n.statusCountdown);
      setHTML(
        elYearLabel,
        formatTemplate(i18n.yearCountdown, { year: state.targetYear }),
      );
      setHTML(
        elTargetLine,
        formatTemplate(i18n.targetCountdown, {
          date: formatTargetDate(state.yearEnd, tz),
        }),
      );
      setText(
        elStaticAnswer,
        formatTemplate(i18n.staticCountdown, {
          year: state.yearEnd.getFullYear(),
          date: newYearDate,
          remaining: plural(d, "day"),
        }),
      );
    }

    setText(
      elProgressLabel,
      state.mode === "elapsed" ? i18n.progressElapsed : i18n.progressCountdown,
    );

    var yearLen = state.yearEnd.getTime() - state.yearStart.getTime();
    var yearDone = now.getTime() - state.yearStart.getTime();
    var pct =
      yearLen > 0
        ? Math.min(100, Math.max(0, (yearDone / yearLen) * 100))
        : 0;
    setWidth(elFill, pct.toFixed(3) + "%");
    setText(elPct, pct.toFixed(2) + "%");

    updateMetrics(now, state);
  }

  // Start the timer before the first paint so a DOM mismatch can never leave
  // the countdown frozen.
  setInterval(render, 1000);
  try {
    render();
  } catch (error) {
    if (window.console && console.error) {
      console.error("[New Year Countdown] first render failed:", error);
    }
  }

  var card = document.getElementById("ny-card");
  var fullscreenBtn = document.getElementById("ny-fullscreen-btn");
  if (card && fullscreenBtn) {
    var ICON_EXPAND = fullscreenBtn.innerHTML;
    var ICON_COMPRESS =
      '<svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M8 3v3a2 2 0 0 1-2 2H3m18 0h-3a2 2 0 0 1-2-2V3m0 18v-3a2 2 0 0 1 2-2h3M3 16h3a2 2 0 0 1 2 2v3"></path></svg>';

    function isNativeFullscreen() {
      return Boolean(
        document.fullscreenElement || document.webkitFullscreenElement,
      );
    }

    function setFullscreen(on) {
      card.classList.toggle("ny-fullscreen", on);
      fullscreenBtn.innerHTML = on ? ICON_COMPRESS : ICON_EXPAND;
    }

    fullscreenBtn.addEventListener("click", function () {
      if (!card.classList.contains("ny-fullscreen")) {
        setFullscreen(true);
        if (card.requestFullscreen) {
          card.requestFullscreen().catch(function (err) {
            console.error(err);
          });
        } else if (card.webkitRequestFullscreen) {
          card.webkitRequestFullscreen();
        }
      } else {
        setFullscreen(false);
        if (isNativeFullscreen()) {
          if (document.exitFullscreen) {
            document.exitFullscreen();
          } else if (document.webkitExitFullscreen) {
            document.webkitExitFullscreen();
          }
        }
      }
    });

    var syncFullscreen = function () {
      setFullscreen(isNativeFullscreen());
    };

    document.addEventListener("fullscreenchange", syncFullscreen);
    document.addEventListener("webkitfullscreenchange", syncFullscreen);
  }

  /* ---------- Calendar ---------- */

  function icsDate(date) {
    return (
      date.getFullYear() +
      pad(date.getMonth() + 1) +
      pad(date.getDate())
    );
  }

  function icsEscape(value) {
    return String(value)
      .replace(/\\/g, "\\\\")
      .replace(/;/g, "\\;")
      .replace(/,/g, "\\,")
      .replace(/\n/g, "\\n");
  }

  function utcStamp(date) {
    return (
      date.getUTCFullYear() +
      pad(date.getUTCMonth() + 1) +
      pad(date.getUTCDate()) +
      "T" +
      pad(date.getUTCHours()) +
      pad(date.getUTCMinutes()) +
      pad(date.getUTCSeconds()) +
      "Z"
    );
  }

  var calendarBtn = document.getElementById("ny-calendar-btn");
  if (calendarBtn) {
    calendarBtn.addEventListener("click", function () {
      var now = new Date();
      var state = computeState(now);
      var start = state.yearEnd;
      var end = new Date(
        start.getFullYear(),
        start.getMonth(),
        start.getDate() + 1,
      );
      var year = start.getFullYear();
      var lines = [
        "BEGIN:VCALENDAR",
        "VERSION:2.0",
        "PRODID:-//TBXM//New Year Countdown//" + lang.toUpperCase(),
        "CALSCALE:GREGORIAN",
        "BEGIN:VEVENT",
        "UID:new-year-" + year + "@tbxm.org",
        "DTSTAMP:" + utcStamp(now),
        "DTSTART;VALUE=DATE:" + icsDate(start),
        "DTEND;VALUE=DATE:" + icsDate(end),
        "SUMMARY:" + icsEscape(formatTemplate(i18n.calendarSummary, { year: year })),
        "DESCRIPTION:" + icsEscape(i18n.calendarDescription),
        "URL:https://www.tbxm.org/tools/new-year-countdown/new-year-countdown",
        "END:VEVENT",
        "END:VCALENDAR",
      ];
      var blob = new Blob([lines.join("\r\n")], {
        type: "text/calendar;charset=utf-8",
      });
      var url = URL.createObjectURL(blob);
      var link = document.createElement("a");
      link.href = url;
      link.download = "new-year-" + year + ".ics";
      document.body.appendChild(link);
      link.click();
      link.remove();
      setTimeout(function () {
        URL.revokeObjectURL(url);
      }, 1000);
    });
  }

  /* ---------- Embed ---------- */

  var params = new URLSearchParams(window.location.search);
  if (params.get("embed") === "1") {
    document.body.classList.add("ny-embed-mode");
  }

  var copyEmbedBtn = document.getElementById("ny-copy-embed-btn");
  var embedCode = document.getElementById("ny-embed-code");
  var copyStatus = document.getElementById("ny-copy-status");

  if (copyEmbedBtn && embedCode) {
    copyEmbedBtn.addEventListener("click", function () {
      var code = embedCode.value;
      var showStatus = function (message) {
        if (copyStatus) {
          copyStatus.textContent = message;
        }
      };

      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard
          .writeText(code)
          .then(function () {
            showStatus(i18n.copied);
          })
          .catch(function () {
            embedCode.select();
            showStatus(i18n.copyFailed);
          });
      } else {
        embedCode.select();
        try {
          document.execCommand("copy");
          showStatus(i18n.copied);
        } catch {
          showStatus(i18n.copyFailed);
        }
      }
    });
  }
})();
