/**
 * Логика приложения «Чтение Библии за 1,5 года»
 * Церковь «Свет Евангелия»
 * График: 549 дней со стартом 1 декабря 2026 г.
 */

(function () {
  // Ключи локального хранилища
  const STORAGE_KEY_PROGRESS = "svet_evangeliya_read_days";
  const STORAGE_KEY_THEME = "svet_evangeliya_theme";
  const STORAGE_KEY_START_DATE = "svet_evangeliya_start_date";
  const STORAGE_KEY_HIGHLIGHTS = "svet_evangeliya_highlights";
  const STORAGE_KEY_GOOGLE_SCRIPT = "svet_evangeliya_google_script_url";
  const STORAGE_KEY_ONESIGNAL_APP_ID = "svet_evangeliya_onesignal_app_id";
  const STORAGE_KEY_REMINDER_TIME = "svet_evangeliya_reminder_time";
  const STORAGE_PREFIX_NOTES = "svet_evangeliya_note_day_";
  const STORAGE_PREFIX_QUESTIONS = "svet_evangeliya_quest_day_";
  const STORAGE_KEY_MY_QUESTIONS = "svet_evangeliya_my_questions";
  const STORAGE_KEY_SHEET_ANSWERS = "svet_evangeliya_sheet_answers";
  const STORAGE_KEY_SHEET_ALL_QUESTIONS = "svet_evangeliya_sheet_all_questions";
  const STORAGE_KEY_REMINDER_SLOT_SYNC = "svet_evangeliya_reminder_slot_sync";

  const APP_VERSION = "2.13";
  const SESSION_AUTO_RELOAD_KEY = "svet_evangeliya_auto_reload_ver";

  const DEFAULT_START_DATE = "2026-12-01"; // 1 декабря 2026 г.
  const DEFAULT_GOOGLE_SCRIPT_URL = "https://script.google.com/macros/s/AKfycbz6GkMc5W9aQXEIxDE-Wjyxfhw5WUkS-UM95jMiccsp5Hl8koH7qoOQYSavxdkp0G4/exec";
  const DEFAULT_ONESIGNAL_APP_ID = "223e2f45-809e-4f94-96d3-76aeb4dc11f9";

  // Вступительные аудиозаписи к книгам Библии (Вариант 3)
  const BOOK_INTRODUCTIONS = {
    "Бытие": {
      bookName: "Бытие",
      title: "Введение в книгу Бытие",
      badge: "🌟 Новая книга Библии",
      duration: "03:33",
      src: "audio/genesis.mp3?v=2",
      overview: [
        {
          icon: "📜",
          label: "Автор и контекст:",
          text: "Моисей записал эту книгу во время 40-летнего странствования по пустыне для народа, стоявшего на пороге Земли обетованной."
        },
        {
          icon: "🧭",
          label: "Формула книги (4 + 4):",
          text: "4 ключевых события (Сотворение, Грехопадение, Потоп, Вавилон) и 4 патриарха (Авраам, Исаак, Иаков, Иосиф)."
        },
        {
          icon: "✝️",
          label: "Ключевые темы:",
          text: "Суверенная власть Творца над всем творением, Божье провидение, завет и первое пророчество об искуплении (Быт. 3:15)."
        }
      ]
    },
    "Исход": {
      bookName: "Исход",
      title: "Введение в книгу Исход",
      badge: "🌟 Новая книга Библии",
      duration: "03:43",
      src: "audio/exodus.m4a",
      overview: [
        {
          icon: "📜",
          label: "Автор и контекст:",
          text: "Моисей записал книгу в пустыне — от египетского рабства до встречи народа у горы Синай."
        },
        {
          icon: "🧭",
          label: "Структура (3 части):",
          text: "Выход из Египта (гл. 1–18), Закон и завет у Синая (гл. 19–24), Скиния и святое поклонение (гл. 25–40)."
        },
        {
          icon: "✝️",
          label: "Ключевые темы:",
          text: "Верность Бога завету, суд над египетскими богами, Пасха как прообраз Христа (1 Кор. 5:7) и жизнь в святости."
        }
      ]
    }
  };

  // Парсинг даты в локальном времени без сдвига часовых поясов
  function parseLocalDate(dateStr) {
    if (!dateStr) return new Date(2026, 11, 1);
    const parts = dateStr.split("-").map(Number);
    if (parts.length === 3) {
      return new Date(parts[0], parts[1] - 1, parts[2]);
    }
    return new Date(dateStr);
  }

  // Состояние
  let readDays = new Set(JSON.parse(localStorage.getItem(STORAGE_KEY_PROGRESS) || "[]"));
  let verseHighlights = JSON.parse(localStorage.getItem(STORAGE_KEY_HIGHLIGHTS) || "{}");
  let currentTheme = localStorage.getItem(STORAGE_KEY_THEME) || "light";
  let playbackSpeeds = [1.0, 1.25, 1.5, 2.0];
  let speedIndex = 0;

  // Стартовая дата: гарантируем старт строго с 1 декабря 2026 г.
  let savedStartDate = localStorage.getItem(STORAGE_KEY_START_DATE);
  if (!savedStartDate || savedStartDate < "2026-12-01") {
    savedStartDate = DEFAULT_START_DATE;
    localStorage.setItem(STORAGE_KEY_START_DATE, savedStartDate);
  }

  // Кеш загруженных глав Библии
  const chapterCache = {};

  // Расчёт сегодняшнего дня по дате
  function calculateTodayDayId() {
    const start = parseLocalDate(savedStartDate);
    const now = new Date();
    start.setHours(0, 0, 0, 0);
    now.setHours(0, 0, 0, 0);

    const diffTime = now.getTime() - start.getTime();
    const diffDays = Math.floor(diffTime / (1000 * 60 * 60 * 24)) + 1;

    if (diffDays < 1) return 1; // До старта марафона (1 декабря) открываем 1-й день
    if (diffDays > BIBLE_PLAN.length) return BIBLE_PLAN.length;
    return diffDays;
  }

  let currentDayId = calculateTodayDayId();

  // Элементы DOM
  const dayBadge = document.getElementById("dayBadge");
  const dayPaceStatusTag = document.getElementById("dayPaceStatusTag");
  const schedulePaceWidget = document.getElementById("schedulePaceWidget");
  const dayDate = document.getElementById("dayDate");
  const readingTitle = document.getElementById("readingTitle");
  const readingLinksContainer = document.getElementById("readingLinksContainer");
  const keyVerseText = document.getElementById("keyVerseText");
  const keyVerseRef = document.getElementById("keyVerseRef");
  const audioTitle = document.getElementById("audioTitle");
  const audioSpeaker = document.getElementById("audioSpeaker");
  const contextBody = document.getElementById("contextBody");
  const questionsList = document.getElementById("questionsList");

  // Читалка
  const btnToggleReader = document.getElementById("btnToggleReader");
  const btnToggleReaderText = document.getElementById("btnToggleReaderText");
  const btnCloseReader = document.getElementById("btnCloseReader");
  const bibleReaderBox = document.getElementById("bibleReaderBox");
  const readerPassageTitle = document.getElementById("readerPassageTitle");
  const readerContent = document.getElementById("readerContent");
  const versePopover = document.getElementById("versePopover");
  let activeVerseEl = null;

  // Ответы на вопросы (сворачиваемая строка)
  const answersAccordion = document.getElementById("answersAccordion");
  const answersCountBadge = document.getElementById("answersCountBadge");
  const answersBody = document.getElementById("answersBody");

  // Заметки и вопросы
  const userNotesInput = document.getElementById("userNotesInput");
  const notesSaveIndicator = document.getElementById("notesSaveIndicator");
  const userQuestionsInput = document.getElementById("userQuestionsInput");
  const questionsSaveIndicator = document.getElementById("questionsSaveIndicator");
  const btnAskPastor = document.getElementById("btnAskPastor");
  const askPastorModal = document.getElementById("askPastorModal");
  const btnCloseAskPastor = document.getElementById("btnCloseAskPastor");
  const preparedQuestionPreview = document.getElementById("preparedQuestionPreview");
  const authorNameInput = document.getElementById("authorNameInput");
  const questionTextEdit = document.getElementById("questionTextEdit");
  const btnSendToGoogleSheet = document.getElementById("btnSendToGoogleSheet");
  const sheetStatusBox = document.getElementById("sheetStatusBox");
  const btnCopyQuestion = document.getElementById("btnCopyQuestion");
  const googleScriptUrlInput = document.getElementById("googleScriptUrlInput");

  // Мои вопросы
  const myQuestionsModal = document.getElementById("myQuestionsModal");
  const btnOpenMyQuestions = document.getElementById("btnOpenMyQuestions");
  const btnCloseMyQuestions = document.getElementById("btnCloseMyQuestions");
  const btnQuickViewMyQuestions = document.getElementById("btnQuickViewMyQuestions");
  const myQuestionsList = document.getElementById("myQuestionsList");
  const myQuestionsCountShort = document.getElementById("myQuestionsCountShort");
  const myQuestionsBadge = document.getElementById("myQuestionsBadge");

  // Все вопросы и ответы церкви
  const allQuestionsModal = document.getElementById("allQuestionsModal");
  const btnOpenAllQuestions = document.getElementById("btnOpenAllQuestions");
  const btnCloseAllQuestions = document.getElementById("btnCloseAllQuestions");
  const allQuestionsSearch = document.getElementById("allQuestionsSearch");
  const allQuestionsFilterRow = document.getElementById("allQuestionsFilterRow");
  const countAllQTotal = document.getElementById("countAllQTotal");
  const countAllQAnswered = document.getElementById("countAllQAnswered");
  const countAllQWaiting = document.getElementById("countAllQWaiting");
  const allQCurrentDayNum = document.getElementById("allQCurrentDayNum");
  const allQuestionsList = document.getElementById("allQuestionsList");
  let currentAllQFilter = "all";

  // Кнопки дня
  const btnMarkRead = document.getElementById("btnMarkRead");
  const markReadIcon = document.getElementById("markReadIcon");
  const markReadText = document.getElementById("markReadText");
  const btnPrevDay = document.getElementById("btnPrevDay");
  const btnNextDay = document.getElementById("btnNextDay");
  const btnToday = document.getElementById("btnToday");

  // Прогресс бар
  const completedCount = document.getElementById("completedCount");
  const totalDaysCount = document.getElementById("totalDaysCount");
  const completedPercent = document.getElementById("completedPercent");
  const progressFill = document.getElementById("progressFill");

  // Плеер
  const audioElement = document.getElementById("audioElement");
  const btnPlayPause = document.getElementById("btnPlayPause");
  const playIcon = document.getElementById("playIcon");
  const pauseIcon = document.getElementById("pauseIcon");
  const audioScrubber = document.getElementById("audioScrubber");
  const currentTimeSpan = document.getElementById("currentTime");
  const durationTimeSpan = document.getElementById("durationTime");
  const btnRewind = document.getElementById("btnRewind");
  const btnForward = document.getElementById("btnForward");
  const btnSpeed = document.getElementById("btnSpeed");

  // Блок аудиовведения (Вариант 3: Пролог книги и сворачиваемая строка)
  const bookAudioSection = document.getElementById("bookAudioSection");
  const bookPrologueCard = document.getElementById("bookPrologueCard");
  const prologueBadge = document.getElementById("prologueBadge");
  const prologueTitle = document.getElementById("prologueTitle");
  const prologueSub = document.getElementById("prologueSub");
  const prologueOverviewSlot = document.getElementById("prologueOverviewSlot");
  const bookIntroCollapse = document.getElementById("bookIntroCollapse");
  const collapseIntroTitle = document.getElementById("collapseIntroTitle");
  const collapseIntroSub = document.getElementById("collapseIntroSub");
  const collapseOverviewBody = document.getElementById("collapseOverviewBody");
  const collapseOverviewSlot = document.getElementById("collapseOverviewSlot");
  const audioPlayerCard = document.getElementById("audioPlayerCard");

  // Модальные окна
  const archiveModal = document.getElementById("archiveModal");
  const btnOpenArchive = document.getElementById("btnOpenArchive");
  const btnCloseArchive = document.getElementById("btnCloseArchive");
  const archiveSearch = document.getElementById("archiveSearch");
  const archiveFilterRow = document.getElementById("archiveFilterRow");
  const filterMissedBtn = document.getElementById("filterMissedBtn");
  const countFilterAll = document.getElementById("countFilterAll");
  const countFilterMissed = document.getElementById("countFilterMissed");
  const countFilterRead = document.getElementById("countFilterRead");
  let currentArchiveFilter = "all";
  const daysGridContainer = document.getElementById("daysGridContainer");

  const settingsModal = document.getElementById("settingsModal");
  const btnOpenSettings = document.getElementById("btnOpenSettings");
  const btnCloseSettings = document.getElementById("btnCloseSettings");
  const startDateInput = document.getElementById("startDateInput");
  const btnResetProgress = document.getElementById("btnResetProgress");

  const btnThemeToggle = document.getElementById("btnThemeToggle");
  const btnPushNotifications = document.getElementById("btnPushNotifications");
  const oneSignalAppIdInput = document.getElementById("oneSignalAppIdInput");
  const appUpdateBanner = document.getElementById("appUpdateBanner");
  const btnBannerUpdate = document.getElementById("btnBannerUpdate");
  const appVersionText = document.getElementById("appVersionText");
  const appUpdateStatusBadge = document.getElementById("appUpdateStatusBadge");
  const btnCheckUpdate = document.getElementById("btnCheckUpdate");
  const btnCheckUpdateText = document.getElementById("btnCheckUpdateText");
  const toastMessage = document.getElementById("toastMessage");

  // Применение темы
  function applyTheme(theme) {
    document.documentElement.setAttribute("data-theme", theme);
    btnThemeToggle.textContent = theme === "dark" ? "☀️" : "🌙";
    localStorage.setItem(STORAGE_KEY_THEME, theme);
  }

  // Всплывающее уведомление
  function showToast(text) {
    toastMessage.textContent = text;
    toastMessage.classList.add("show");
    setTimeout(() => {
      toastMessage.classList.remove("show");
    }, 2400);
  }

  // Форматирование времени
  function formatTime(seconds) {
    if (isNaN(seconds) || seconds < 0) return "0:00";
    const mins = Math.floor(seconds / 60);
    const secs = Math.floor(seconds % 60);
    return `${mins}:${secs < 10 ? "0" : ""}${secs}`;
  }

  // Расчёт календарной даты
  function getDateForDay(dayId) {
    const start = parseLocalDate(savedStartDate);
    start.setDate(start.getDate() + (dayId - 1));
    return start.toLocaleDateString("ru-RU", {
      day: "numeric",
      month: "long",
      year: "numeric"
    });
  }

  // Склонение числительных в русском языке
  function declOfNum(n, titles) {
    return titles[n % 10 === 1 && n % 100 !== 11 ? 0 : n % 10 >= 2 && n % 10 <= 4 && (n % 100 < 10 || n % 100 >= 20) ? 1 : 2];
  }

  // Расчёт темпа и синхронизации с календарём
  function getPaceInfo() {
    const start = parseLocalDate(savedStartDate);
    const now = new Date();
    start.setHours(0, 0, 0, 0);
    now.setHours(0, 0, 0, 0);

    const diffTime = now.getTime() - start.getTime();
    const calendarDayIndex = Math.floor(diffTime / (1000 * 60 * 60 * 24)) + 1;

    // До старта (например, до 1 декабря 2026 г.)
    if (calendarDayIndex < 1) {
      const daysUntil = Math.ceil((start.getTime() - now.getTime()) / (1000 * 60 * 60 * 24));
      return {
        status: "prestart",
        todayId: 1,
        calendarDayIndex,
        daysUntil: Math.max(1, daysUntil),
        missedDays: [],
        aheadDaysCount: 0,
        isTodayRead: readDays.has(1)
      };
    }

    const targetDayId = Math.min(calendarDayIndex, BIBLE_PLAN.length);
    const missedDays = [];
    for (let i = 1; i < targetDayId; i++) {
      if (!readDays.has(i)) {
        missedDays.push(i);
      }
    }

    let aheadDaysCount = 0;
    for (let i = targetDayId + 1; i <= BIBLE_PLAN.length; i++) {
      if (readDays.has(i)) aheadDaysCount++;
    }

    const isTodayRead = readDays.has(targetDayId);

    if (calendarDayIndex > BIBLE_PLAN.length) {
      return {
        status: missedDays.length === 0 ? "completed" : "behind",
        todayId: BIBLE_PLAN.length,
        calendarDayIndex,
        daysUntil: 0,
        missedDays,
        aheadDaysCount: 0,
        isTodayRead
      };
    }

    if (missedDays.length > 0) {
      return {
        status: "behind",
        todayId: targetDayId,
        calendarDayIndex,
        daysUntil: 0,
        missedDays,
        aheadDaysCount,
        isTodayRead
      };
    }

    if (aheadDaysCount > 0) {
      return {
        status: "ahead",
        todayId: targetDayId,
        calendarDayIndex,
        daysUntil: 0,
        missedDays: [],
        aheadDaysCount,
        isTodayRead
      };
    }

    return {
      status: "on_track",
      todayId: targetDayId,
      calendarDayIndex,
      daysUntil: 0,
      missedDays: [],
      aheadDaysCount: 0,
      isTodayRead
    };
  }

  // Обновление плашки темпа чтения (в срок / пропущенные дни)
  function updatePaceWidget() {
    if (!schedulePaceWidget) return;
    const pace = getPaceInfo();

    if (pace.status === "prestart") {
      const word = declOfNum(pace.daysUntil, ["день", "дня", "дней"]);
      schedulePaceWidget.className = "schedule-pace-widget pace-prestart";
      schedulePaceWidget.innerHTML = `
        <div class="pace-content">
          <span class="pace-icon">⏳</span>
          <div class="pace-text-wrap">
            <span class="pace-title">Старт через ${pace.daysUntil} ${word} (1 декабря)</span>
            <span class="pace-desc">Сайт синхронизирован с календарём. 1 декабря чтение начнётся с Дня 1.</span>
          </div>
        </div>
      `;
    } else if (pace.status === "behind") {
      const missedCount = pace.missedDays.length;
      const word = declOfNum(missedCount, ["пропущенный день", "пропущенных дня", "пропущенных дней"]);
      const firstMissed = pace.missedDays[0];
      const missedPreview = pace.missedDays.slice(0, 3).map(d => `День ${d}`).join(", ") + (missedCount > 3 ? "..." : "");
      schedulePaceWidget.className = "schedule-pace-widget pace-behind";
      schedulePaceWidget.innerHTML = `
        <div class="pace-content">
          <span class="pace-icon">⚠️</span>
          <div class="pace-text-wrap">
            <span class="pace-title">У вас ${missedCount} ${word}</span>
            <span class="pace-desc">Не прочитано: ${missedPreview}</span>
          </div>
        </div>
        <button class="btn-pace-action" id="btnCatchUpPace">Наверстать ➔</button>
      `;
      const btnCatchUp = document.getElementById("btnCatchUpPace");
      if (btnCatchUp) {
        btnCatchUp.addEventListener("click", () => {
          renderDay(firstMissed);
          showToast(`Открыт пропущенный День ${firstMissed}`);
        });
      }
    } else if (pace.status === "ahead") {
      const word = declOfNum(pace.aheadDaysCount, ["день", "дня", "дней"]);
      schedulePaceWidget.className = "schedule-pace-widget pace-ahead";
      schedulePaceWidget.innerHTML = `
        <div class="pace-content">
          <span class="pace-icon">🚀</span>
          <div class="pace-text-wrap">
            <span class="pace-title">Опережаете график на ${pace.aheadDaysCount} ${word}!</span>
            <span class="pace-desc">Все текущие дни прочитаны, и вы уже читаете наперёд.</span>
          </div>
        </div>
      `;
    } else if (pace.status === "completed") {
      schedulePaceWidget.className = "schedule-pace-widget pace-on-track";
      schedulePaceWidget.innerHTML = `
        <div class="pace-content">
          <span class="pace-icon">🎉</span>
          <div class="pace-text-wrap">
            <span class="pace-title">Вся Библия прочитана!</span>
            <span class="pace-desc">Все 549 дней плана успешно завершены. Слава Богу!</span>
          </div>
        </div>
      `;
    } else {
      // on_track
      schedulePaceWidget.className = "schedule-pace-widget pace-on-track";
      if (pace.isTodayRead) {
        schedulePaceWidget.innerHTML = `
          <div class="pace-content">
            <span class="pace-icon">🎯</span>
            <div class="pace-text-wrap">
              <span class="pace-title">Вы идёте точно в срок!</span>
              <span class="pace-desc">Сегодняшний день (${pace.todayId}) уже прочитан. Отличный результат!</span>
            </div>
          </div>
        `;
      } else {
        schedulePaceWidget.innerHTML = `
          <div class="pace-content">
            <span class="pace-icon">👍</span>
            <div class="pace-text-wrap">
              <span class="pace-title">Вы идёте в срок!</span>
              <span class="pace-desc">Предыдущие дни прочитаны. Осталось прочитать план на сегодня (День ${pace.todayId}).</span>
            </div>
          </div>
        `;
      }
    }
  }

  // Обновление общего прогресса
  function updateOverallProgress() {
    const total = BIBLE_PLAN.length;
    const count = readDays.size;
    const percent = Math.round((count / total) * 100);

    completedCount.textContent = count;
    totalDaysCount.textContent = total;
    completedPercent.textContent = percent + "%";
    progressFill.style.width = percent + "%";

    updatePaceWidget();
  }

  // Рендер конкретного дня
  function renderDay(dayId) {
    const dayData = BIBLE_PLAN.find((d) => d.id === dayId);
    if (!dayData) return;

    currentDayId = dayId;
    const pace = getPaceInfo();

    // Шапка дня
    dayBadge.textContent = `День ${dayData.id} из ${BIBLE_PLAN.length}`;
    dayDate.textContent = getDateForDay(dayData.id);

    // Статус дня в шапке (Сегодня / Пропущен / Прочитан / Будущий)
    if (dayPaceStatusTag) {
      if (pace.status === "prestart") {
        dayPaceStatusTag.className = "pace-tag tag-today";
        dayPaceStatusTag.textContent = dayId === 1 ? "⭐ День 1" : "⏳ Ожидает";
      } else if (dayId === pace.todayId) {
        dayPaceStatusTag.className = "pace-tag tag-today";
        dayPaceStatusTag.textContent = "⭐ Сегодня";
      } else if (dayId < pace.todayId) {
        if (readDays.has(dayId)) {
          dayPaceStatusTag.className = "pace-tag tag-read";
          dayPaceStatusTag.textContent = "✓ Прочитан";
        } else {
          dayPaceStatusTag.className = "pace-tag tag-missed";
          dayPaceStatusTag.textContent = "⚠️ Пропущен";
        }
      } else {
        if (readDays.has(dayId)) {
          dayPaceStatusTag.className = "pace-tag tag-read";
          dayPaceStatusTag.textContent = "✓ Наперёд";
        } else {
          dayPaceStatusTag.className = "pace-tag tag-future";
          dayPaceStatusTag.textContent = "⏳ Будущий день";
        }
      }
    }

    // Обновление кнопки "Сегодня" в нижней навигации
    if (btnToday) {
      if (dayId === pace.todayId) {
        btnToday.innerHTML = "<span>Сегодня</span>";
        btnToday.classList.remove("needs-return");
      } else {
        btnToday.innerHTML = `<span>📅 К сегодняшнему (${pace.todayId})</span>`;
        btnToday.classList.add("needs-return");
      }
    }

    // Чтение
    readingTitle.textContent = dayData.reading;
    readerPassageTitle.textContent = `Текст: ${dayData.reading}`;

    // Ссылки
    readingLinksContainer.innerHTML = "";
    if (dayData.links && dayData.links.length > 0) {
      dayData.links.forEach((link) => {
        const a = document.createElement("a");
        a.href = link.url;
        a.target = "_blank";
        a.rel = "noopener noreferrer";
        a.className = "reading-link-pill";
        a.innerHTML = `↗ ${link.title}`;
        readingLinksContainer.appendChild(a);
      });
    }

    // Закрываем читалку при смене дня
    closeReader();

    // Ключевой стих
    if (dayData.keyVerse) {
      keyVerseText.textContent = `«${dayData.keyVerse.text}»`;
      keyVerseRef.textContent = dayData.keyVerse.ref;
    } else {
      keyVerseText.textContent = `«Слово Твоё — светильник ноге моей и свет стезе моей.»`;
      keyVerseRef.textContent = `Псалом 118:105`;
    }

    // =========================================================================
    // Аудиовведение к книге (Вариант 3: Пролог книги и сворачиваемая строка)
    // =========================================================================
    audioElement.pause();
    setIsPlaying(false);

    const currentBookName = (dayData.books && dayData.books[0]) ? dayData.books[0].bookName : "";
    const prevDayData = dayId > 1 ? BIBLE_PLAN.find((d) => d.id === dayId - 1) : null;
    const isBookStart = !prevDayData || (prevDayData.books && prevDayData.books[0] && prevDayData.books[0].bookName !== currentBookName);

    const bookIntro = BOOK_INTRODUCTIONS[currentBookName] || (isBookStart && dayData.audio && dayData.audio.src ? dayData.audio : null);

    if (!bookIntro || !bookIntro.src) {
      // К этой книге ещё нет аудиозаписи — скрываем плеер, страница чистая
      if (bookAudioSection) bookAudioSection.style.display = "none";
    } else {
      if (bookAudioSection) bookAudioSection.style.display = "block";

      audioTitle.textContent = bookIntro.title || `Введение в книгу ${currentBookName}`;
      audioSpeaker.textContent = `Аудиовведение • ${bookIntro.duration || "0:00"}`;
      audioElement.src = bookIntro.src;
      currentTimeSpan.textContent = "0:00";
      durationTimeSpan.textContent = bookIntro.duration || "0:00";
      audioScrubber.value = 0;

      // Формируем блок тезисов пролога (структуру пользователь сможет уточнить)
      let overviewHtml = "";
      if (Array.isArray(bookIntro.overview) && bookIntro.overview.length > 0) {
        overviewHtml += `<div class="prologue-overview">`;
        bookIntro.overview.forEach((pt) => {
          overviewHtml += `
            <div class="prologue-point">
              <span class="prologue-point-icon">${pt.icon || "•"}</span>
              <div><strong>${escapeHtml(pt.label)}</strong> ${escapeHtml(pt.text)}</div>
            </div>
          `;
        });
        overviewHtml += `</div>`;
      }

      if (isBookStart) {
        // День 1 новой книги: большой торжественный Пролог книги
        if (bookPrologueCard) bookPrologueCard.style.display = "block";
        if (bookIntroCollapse) bookIntroCollapse.style.display = "none";

        if (prologueBadge) prologueBadge.textContent = bookIntro.badge || "🌟 Новая книга Библии";
        if (prologueTitle) prologueTitle.textContent = bookIntro.title || `Введение в книгу ${currentBookName}`;
        if (prologueSub) prologueSub.textContent = `Вступительное напутствие ко всей книге (${bookIntro.duration || "0:00"} мин)`;

        if (prologueOverviewSlot) prologueOverviewSlot.innerHTML = overviewHtml;

        // Помещаем аудиоплеер в карточку пролога книги
        if (bookPrologueCard && audioPlayerCard && audioPlayerCard.parentElement !== bookPrologueCard) {
          bookPrologueCard.appendChild(audioPlayerCard);
        }
      } else {
        // Дни 2+ этой книги: компактная сворачиваемая строка
        if (bookPrologueCard) bookPrologueCard.style.display = "none";
        if (bookIntroCollapse) {
          bookIntroCollapse.style.display = "block";
          bookIntroCollapse.open = false; // закрыто по умолчанию
        }

        if (collapseIntroTitle) collapseIntroTitle.textContent = bookIntro.title || `Введение в книгу ${currentBookName}`;
        if (collapseIntroSub) collapseIntroSub.textContent = `Аудиовведение ко всей книге • ${bookIntro.duration || "0:00"}`;

        if (collapseOverviewSlot) collapseOverviewSlot.innerHTML = overviewHtml;

        // Помещаем аудиоплеер внутрь выпадающего блока
        if (collapseOverviewBody && audioPlayerCard && audioPlayerCard.parentElement !== collapseOverviewBody) {
          collapseOverviewBody.appendChild(audioPlayerCard);
        }
      }
    }

    // Вопросы для размышления
    if (contextBody) contextBody.textContent = dayData.context || "";
    questionsList.innerHTML = "";
    if (dayData.questions && dayData.questions.length > 0) {
      dayData.questions.forEach((q, idx) => {
        const li = document.createElement("li");
        li.className = "question-item";
        li.innerHTML = `<span class="question-num">${idx + 1}</span>${q}`;
        questionsList.appendChild(li);
      });
    } else {
      const emptyNotice = document.createElement("div");
      emptyNotice.className = "empty-questions-notice";
      emptyNotice.textContent = "Вопросы к этому отрывку будут добавляться по ходу совместного чтения.";
      questionsList.appendChild(emptyNotice);
    }

    // Загрузка сохранённых заметок пользователя
    userNotesInput.value = localStorage.getItem(STORAGE_PREFIX_NOTES + dayId) || "";
    notesSaveIndicator.textContent = userNotesInput.value ? "✓ Сохранено" : "";

    // Загрузка сохранённых вопросов пользователя
    userQuestionsInput.value = localStorage.getItem(STORAGE_PREFIX_QUESTIONS + dayId) || "";
    questionsSaveIndicator.textContent = userQuestionsInput.value ? "✓ Сохранено" : "";

    // Отрисовка сворачиваемой строки ответов на вопросы
    renderAnswers(dayData);

    // Состояние кнопки прочитано
    updateReadButtonState();

    // Навигация
    btnPrevDay.disabled = dayId <= 1;
    btnNextDay.disabled = dayId >= BIBLE_PLAN.length;

    // Скрыть поповер стиха
    hideVersePopover();
  }

  // Обновление состояния кнопки «Прочитано»
  function updateReadButtonState() {
    const isRead = readDays.has(currentDayId);
    if (isRead) {
      btnMarkRead.classList.add("is-read");
      markReadIcon.textContent = "✓";
      markReadText.textContent = "Прочитано! Нажмите, чтобы отменить";
    } else {
      btnMarkRead.classList.remove("is-read");
      markReadIcon.textContent = "○";
      markReadText.textContent = "Отметить этот день как прочитанный";
    }
  }

  // Клик по «Прочитано»
  btnMarkRead.addEventListener("click", () => {
    if (readDays.has(currentDayId)) {
      readDays.delete(currentDayId);
      showToast("Отметка снята");
    } else {
      readDays.add(currentDayId);
      showToast("🎉 Отлично! День отмечен как прочитанный");
    }
    localStorage.setItem(STORAGE_KEY_PROGRESS, JSON.stringify(Array.from(readDays)));
    updateReadButtonState();
    updateOverallProgress();
    renderArchiveGrid();
  });

  // Автосохранение заметок пользователя
  let notesTimer = null;
  userNotesInput.addEventListener("input", () => {
    notesSaveIndicator.textContent = "Сохранение...";
    clearTimeout(notesTimer);
    notesTimer = setTimeout(() => {
      localStorage.setItem(STORAGE_PREFIX_NOTES + currentDayId, userNotesInput.value);
      notesSaveIndicator.textContent = "✓ Сохранено";
    }, 400);
  });

  // Автосохранение вопросов пользователя
  let questionsTimer = null;
  userQuestionsInput.addEventListener("input", () => {
    questionsSaveIndicator.textContent = "Сохранение...";
    clearTimeout(questionsTimer);
    questionsTimer = setTimeout(() => {
      localStorage.setItem(STORAGE_PREFIX_QUESTIONS + currentDayId, userQuestionsInput.value);
      questionsSaveIndicator.textContent = "✓ Сохранено";
    }, 400);
  });

  // Отрисовка сворачиваемой строки ответов на вопросы
  function renderAnswers(dayData) {
    if (!answersAccordion || !answersCountBadge || !answersBody) return;
    const answers = getAnswersForDay(dayData.id);
    const count = answers.length;
    let countWord = "ответов";
    if (count === 1) countWord = "ответ";
    else if (count >= 2 && count <= 4) countWord = "ответа";

    answersCountBadge.textContent = `${count} ${countWord}`;

    if (count > 0) {
      answersCountBadge.classList.add("has-answers");
      let html = "";
      answers.forEach((item) => {
        html += `
          <div class="qa-card">
            <div class="qa-question">❓ ${item.question}</div>
            <div class="qa-answer">💡 ${item.answer}</div>
          </div>
        `;
      });
      answersBody.innerHTML = html;
    } else {
      answersCountBadge.classList.remove("has-answers");
      answersBody.innerHTML = `
        <div class="qa-empty">
          Ответов на вопросы к этому отрывку пока нет.<br>
          Вы можете отправить свой вопрос ниже, и ответ появится здесь.
        </div>
      `;
    }
    answersAccordion.open = false; // закрыто по умолчанию
  }

  // Модалка «Отправить вопрос»
  btnAskPastor.addEventListener("click", () => {
    const dayData = BIBLE_PLAN.find((d) => d.id === currentDayId);
    const questionText = userQuestionsInput.value.trim();

    preparedQuestionPreview.innerHTML = `
      <strong>День ${currentDayId} (${dayData.reading})</strong>
    `;

    questionTextEdit.value = questionText;
    authorNameInput.value = "";
    sheetStatusBox.style.display = "none";
    sheetStatusBox.className = "send-status-box";
    btnSendToGoogleSheet.disabled = false;
    btnSendToGoogleSheet.innerHTML = "<span>📤</span><span>Отправить вопрос</span>";

    askPastorModal.classList.add("open");
    if (!questionText) {
      questionTextEdit.focus();
    } else {
      authorNameInput.focus();
    }
  });

  // Отправка вопроса в Google Таблицу
  btnSendToGoogleSheet.addEventListener("click", () => {
    const dayData = BIBLE_PLAN.find((d) => d.id === currentDayId);
    const questionText = questionTextEdit.value.trim();
    const authorName = authorNameInput.value.trim() || "Анонимно";

    if (!isValidQuestionText(questionText)) {
      showToast("Пожалуйста, напишите полный текст вашего вопроса");
      questionTextEdit.focus();
      return;
    }

    const scriptUrl = localStorage.getItem(STORAGE_KEY_GOOGLE_SCRIPT) || DEFAULT_GOOGLE_SCRIPT_URL;

    if (!scriptUrl) {
      // Скрипт ещё не настроен — копируем и подсказываем
      sheetStatusBox.className = "send-status-box error";
      sheetStatusBox.innerHTML = `
        ⚠️ <strong>Google Таблица ещё не подключена.</strong><br>
        Текст вопроса скопирован в буфер обмена! Чтобы отправлять вопросы напрямую в таблицу, укажите ссылку на Apps Script в <strong>Настройках (⚙️)</strong>.
      `;
      sheetStatusBox.style.display = "block";
      navigator.clipboard.writeText(`Вопрос к Дню ${currentDayId} (${dayData.reading}) [${authorName}]: ${questionText}`);
      return;
    }

    btnSendToGoogleSheet.disabled = true;
    btnSendToGoogleSheet.innerHTML = "<span>⏳</span><span>Отправка...</span>";

    fetch(scriptUrl, {
      method: "POST",
      mode: "no-cors",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        timestamp: new Date().toLocaleString("ru-RU"),
        dayId: currentDayId,
        reading: dayData.reading,
        name: authorName,
        question: questionText
      })
    })
      .then(() => {
        sheetStatusBox.className = "send-status-box success";
        sheetStatusBox.innerHTML = `
          🎉 <strong>Вопрос успешно отправлен!</strong><br>
          Он сохранён в разделе <strong>«Мои вопросы»</strong> (статус: <strong>⏳ Ждет ответа</strong>). Когда ответ появится, статус сменится на <strong>🟢 Ответ готов</strong>!
        `;
        sheetStatusBox.style.display = "block";
        btnSendToGoogleSheet.disabled = false;
        btnSendToGoogleSheet.innerHTML = "<span>✓</span><span>Отправлено</span>";
        userQuestionsInput.value = "";
        localStorage.removeItem(STORAGE_PREFIX_QUESTIONS + currentDayId);
        questionsSaveIndicator.textContent = "";

        // Сохраняем в личный список вопросов
        addMyQuestion({
          id: "q_" + Date.now(),
          dayId: currentDayId,
          reading: dayData.reading,
          question: questionText,
          author: authorName,
          date: new Date().toLocaleDateString("ru-RU", { day: "numeric", month: "long" }),
          timestamp: Date.now(),
          viewed: false
        });
        setTimeout(syncAnswersFromSheet, 1500);
      })
      .catch((err) => {
        console.error("Sheets send error:", err);
        sheetStatusBox.className = "send-status-box error";
        sheetStatusBox.innerHTML = `Ошибка соединения при отправке. Скопируйте вопрос кнопкой ниже.`;
        sheetStatusBox.style.display = "block";
        btnSendToGoogleSheet.disabled = false;
        btnSendToGoogleSheet.innerHTML = "<span>📤</span><span>Повторить отправку</span>";
      });
  });

  btnCloseAskPastor.addEventListener("click", () => {
    askPastorModal.classList.remove("open");
  });

  askPastorModal.addEventListener("click", (e) => {
    if (e.target === askPastorModal) askPastorModal.classList.remove("open");
  });

  btnCopyQuestion.addEventListener("click", () => {
    const dayData = BIBLE_PLAN.find((d) => d.id === currentDayId);
    const questionText = questionTextEdit.value.trim() || userQuestionsInput.value.trim();
    const authorName = authorNameInput.value.trim() || "Анонимно";
    const fullMessage = `Вопрос по чтению Библии (День ${currentDayId}, ${dayData.reading}) от [${authorName}]:\n\n"${questionText}"`;

    navigator.clipboard
      .writeText(fullMessage)
      .then(() => {
        showToast("📋 Вопрос скопирован в буфер обмена!");
        askPastorModal.classList.remove("open");
      })
      .catch(() => {
        showToast("Не удалось скопировать");
      });
  });

  // ==========================================================================
  // «Мои вопросы» (Локальное отслеживание вопросов и ответов)
  // ==========================================================================
  function escapeHtml(str) {
    if (!str) return "";
    return String(str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#039;");
  }

  function getMyQuestions() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY_MY_QUESTIONS);
      return raw ? JSON.parse(raw) : [];
    } catch (e) {
      return [];
    }
  }

  function saveMyQuestions(list) {
    try {
      localStorage.setItem(STORAGE_KEY_MY_QUESTIONS, JSON.stringify(list));
    } catch (e) {
      console.error("Failed to save my questions", e);
    }
  }

  function isValidQuestionText(str) {
    const trimmed = String(str || "").trim();
    return trimmed.length >= 2 && /[а-яёa-z0-9]/i.test(trimmed);
  }

  function getSheetAnswers() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY_SHEET_ANSWERS);
      return raw ? JSON.parse(raw) : [];
    } catch (e) {
      return [];
    }
  }

  function getAllPublicQuestions() {
    let rawList = [];
    try {
      const storedAll = localStorage.getItem(STORAGE_KEY_SHEET_ALL_QUESTIONS);
      if (storedAll) {
        rawList = JSON.parse(storedAll);
      } else {
        rawList = getSheetAnswers();
      }
    } catch (e) {
      rawList = getSheetAnswers();
    }
    if (!Array.isArray(rawList)) return [];

    const seen = new Set();
    const cleaned = [];
    rawList.forEach((item) => {
      if (!item) return;
      const dayId = parseInt(item.dayId, 10);
      const qText = String(item.question || "").trim();
      const ansText = String(item.answer || "").trim();
      if (!dayId || dayId < 1 || dayId > BIBLE_PLAN.length) return;
      if (!isValidQuestionText(qText)) return;

      const dedupeKey = `${dayId}|${normalizeQuestionMatchText(qText)}|${normalizeQuestionMatchText(ansText)}`;
      if (seen.has(dedupeKey)) return;
      seen.add(dedupeKey);

      const dayData = BIBLE_PLAN.find((d) => d.id === dayId);
      cleaned.push({
        dayId,
        reading: String(item.reading || (dayData ? dayData.reading : "")).trim(),
        question: qText,
        answer: ansText
      });
    });

    // Показываем свежие вопросы сверху
    return cleaned.reverse();
  }

  function getAnswersForDay(dayId) {
    const dayData = BIBLE_PLAN.find((d) => d.id === dayId);
    const staticAnswers = (dayData && dayData.answers) ? dayData.answers : [];
    const sheetAnswers = getSheetAnswers().filter((a) => a.dayId === dayId);
    return [...staticAnswers, ...sheetAnswers];
  }

  function syncAnswersFromSheet() {
    const scriptUrl = localStorage.getItem(STORAGE_KEY_GOOGLE_SCRIPT) || DEFAULT_GOOGLE_SCRIPT_URL;
    if (!scriptUrl) return;

    const sep = scriptUrl.includes("?") ? "&" : "?";
    fetch(`${scriptUrl}${sep}t=${Date.now()}`, { cache: "no-store" })
      .then((res) => res.json())
      .then((data) => {
        if (data && data.status === "success" && Array.isArray(data.answers)) {
          localStorage.setItem(STORAGE_KEY_SHEET_ANSWERS, JSON.stringify(data.answers));
          if (Array.isArray(data.allQuestions)) {
            localStorage.setItem(STORAGE_KEY_SHEET_ALL_QUESTIONS, JSON.stringify(data.allQuestions));
          }
          const dayData = BIBLE_PLAN.find((d) => d.id === currentDayId);
          if (dayData) renderAnswers(dayData);
          updateMyQuestionsUI();
          if (myQuestionsModal && myQuestionsModal.classList.contains("open")) {
            renderMyQuestionsModal();
          }
          if (allQuestionsModal && allQuestionsModal.classList.contains("open")) {
            renderAllQuestionsModal();
          }
        }
      })
      .catch(() => {
        // Silently skip if offline or doGet not yet deployed
      });
  }

  function normalizeQuestionMatchText(str) {
    return String(str || "")
      .replace(/\r\n/g, "\n")
      .trim()
      .replace(/\s+/g, " ")
      .toLowerCase();
  }

  function checkQuestionStatus(q) {
    const allDayAnswers = getAnswersForDay(q.dayId);
    const qTextNorm = normalizeQuestionMatchText(q.question);
    const qAuthorNorm = normalizeQuestionMatchText(q.author || "Анонимно");

    // Сопоставляем ответ строго с этим конкретным вопросом (по тексту и имени автора)
    const matchingAnswers = allDayAnswers.filter((ans) => {
      if (!ans || !String(ans.answer || "").trim()) return false;
      if (!ans.question) return false;
      if (normalizeQuestionMatchText(ans.question) !== qTextNorm) return false;

      if (ans.name) {
        const aAuthorNorm = normalizeQuestionMatchText(ans.name);
        if (aAuthorNorm && qAuthorNorm && aAuthorNorm !== qAuthorNorm) {
          return false;
        }
      }
      return true;
    });

    const isAnswered = matchingAnswers.length > 0;
    return {
      isAnswered,
      answers: matchingAnswers,
      statusText: isAnswered ? "Ответ готов" : "Ждет ответа",
      statusClass: isAnswered ? "status-ready" : "status-waiting",
      statusIcon: isAnswered ? "🟢" : "⏳"
    };
  }

  function addMyQuestion(newQ) {
    const list = getMyQuestions();
    list.unshift(newQ);
    saveMyQuestions(list);
    updateMyQuestionsUI();
  }

  function deleteMyQuestion(id) {
    const list = getMyQuestions().filter((q) => q.id !== id);
    saveMyQuestions(list);
    updateMyQuestionsUI();
    renderMyQuestionsModal();
    showToast("Вопрос удален из вашего списка");
  }

  function updateMyQuestionsUI() {
    const list = getMyQuestions();
    let hasUnviewedAnswer = false;
    let resetViewed = false;

    list.forEach((q) => {
      const status = checkQuestionStatus(q);
      // Сбрасываем ошибочно проставленный viewed, если реального ответа ещё нет
      if (!status.isAnswered && q.viewed) {
        q.viewed = false;
        resetViewed = true;
      }
      if (status.isAnswered && !q.viewed) {
        hasUnviewedAnswer = true;
      }
    });

    if (resetViewed) {
      saveMyQuestions(list);
    }

    if (myQuestionsCountShort) {
      myQuestionsCountShort.textContent = list.length;
    }

    if (myQuestionsBadge) {
      if (hasUnviewedAnswer) {
        myQuestionsBadge.style.display = "block";
        myQuestionsBadge.className = "badge-dot pulse";
        myQuestionsBadge.title = "Есть готовый ответ на ваш вопрос!";
      } else {
        myQuestionsBadge.style.display = "none";
      }
    }
  }

  function renderMyQuestionsModal() {
    if (!myQuestionsList) return;
    const list = getMyQuestions();

    if (list.length === 0) {
      myQuestionsList.innerHTML = `
        <div class="my-questions-empty">
          <span class="my-questions-empty-icon">📬</span>
          <h4>У вас пока нет сохранённых вопросов</h4>
          <p>
            Читая главы Библии, напишите вопрос в поле внизу страницы и нажмите <strong>«Отправить вопрос»</strong>.<br><br>
            Ваш вопрос сохранится здесь, и вам не придётся искать нужный день: сайт сам покажет, когда статус <strong>«Ждет ответа»</strong> сменится на <strong>«Ответ готов»</strong>!
          </p>
        </div>
      `;
      return;
    }

    let html = "";
    list.forEach((q) => {
      const status = checkQuestionStatus(q);
      const isAnswered = status.isAnswered;

      html += `
        <div class="my-q-card ${isAnswered ? 'is-answered' : ''}">
          <div class="my-q-top">
            <span class="my-q-day-badge">День ${q.dayId} • ${escapeHtml(q.reading)}</span>
            <span class="status-chip ${status.statusClass}">${status.statusIcon} ${status.statusText}</span>
          </div>

          <div class="my-q-text">«${escapeHtml(q.question)}»</div>
          <div class="my-q-meta">Отправлен: ${escapeHtml(q.date || "Ранее")} ${q.author && q.author !== 'Анонимно' ? '• От: ' + escapeHtml(q.author) : ''}</div>
      `;

      if (isAnswered) {
        html += `
          <div class="my-q-answer-box">
            <div class="my-q-answer-title">💡 Ответ:</div>
        `;
        status.answers.forEach((ans) => {
          html += `<div class="my-q-answer-content">${escapeHtml(ans.answer)}</div>`;
        });
        html += `</div>`;
      } else {
        html += `
          <div class="my-q-waiting-hint">
            ⏳ Ответ готовится. Как только он будет опубликован, здесь появится разъяснение.
          </div>
        `;
      }

      html += `
          <div class="my-q-footer">
            <button class="btn-delete-q" data-delete-id="${q.id}">Удалить из списка</button>
            <button class="btn-jump-day" data-jump-day="${q.dayId}">К Дню ${q.dayId} ➔</button>
          </div>
        </div>
      `;
    });

    myQuestionsList.innerHTML = html;

    // Кнопки внутри модалки
    myQuestionsList.querySelectorAll("[data-delete-id]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const id = btn.getAttribute("data-delete-id");
        if (confirm("Удалить этот вопрос из вашего личного списка?")) {
          deleteMyQuestion(id);
        }
      });
    });

    myQuestionsList.querySelectorAll("[data-jump-day]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const day = parseInt(btn.getAttribute("data-jump-day"), 10);
        closeMyQuestionsModal();
        renderDay(day);
        window.scrollTo({ top: 0, behavior: "smooth" });
      });
    });
  }

  function openMyQuestionsModal() {
    renderMyQuestionsModal();
    if (myQuestionsModal) myQuestionsModal.classList.add("open");
    syncAnswersFromSheet();

    // Отмечаем просмотренными готовые ответы
    const list = getMyQuestions();
    let changed = false;
    list.forEach((q) => {
      const status = checkQuestionStatus(q);
      if (status.isAnswered && !q.viewed) {
        q.viewed = true;
        changed = true;
      }
    });
    if (changed) {
      saveMyQuestions(list);
      updateMyQuestionsUI();
    }
  }

  function closeMyQuestionsModal() {
    if (myQuestionsModal) myQuestionsModal.classList.remove("open");
  }

  if (btnOpenMyQuestions) btnOpenMyQuestions.addEventListener("click", openMyQuestionsModal);
  if (btnCloseMyQuestions) btnCloseMyQuestions.addEventListener("click", closeMyQuestionsModal);
  if (btnQuickViewMyQuestions) btnQuickViewMyQuestions.addEventListener("click", openMyQuestionsModal);
  if (myQuestionsModal) {
    myQuestionsModal.addEventListener("click", (e) => {
      if (e.target === myQuestionsModal) closeMyQuestionsModal();
    });
  }

  // ==========================================================================
  // «💬 Вопросы и ответы» (Общий список всех непустых вопросов участников)
  // ==========================================================================
  function renderAllQuestionsModal() {
    if (!allQuestionsList) return;
    const allItems = getAllPublicQuestions();
    const answeredCount = allItems.filter((item) => item.answer.length > 0).length;
    const waitingCount = allItems.length - answeredCount;

    if (countAllQTotal) countAllQTotal.textContent = allItems.length;
    if (countAllQAnswered) countAllQAnswered.textContent = answeredCount;
    if (countAllQWaiting) countAllQWaiting.textContent = waitingCount;
    if (allQCurrentDayNum) allQCurrentDayNum.textContent = currentDayId;

    const term = allQuestionsSearch ? allQuestionsSearch.value.trim().toLowerCase() : "";
    const filtered = allItems.filter((item) => {
      const hasAnswer = item.answer.length > 0;
      if (currentAllQFilter === "answered" && !hasAnswer) return false;
      if (currentAllQFilter === "waiting" && hasAnswer) return false;
      if (currentAllQFilter === "current_day" && item.dayId !== currentDayId) return false;

      if (!term) return true;
      return (
        item.question.toLowerCase().includes(term) ||
        item.answer.toLowerCase().includes(term) ||
        item.reading.toLowerCase().includes(term) ||
        `день ${item.dayId}`.includes(term) ||
        String(item.dayId) === term
      );
    });

    if (allItems.length === 0) {
      allQuestionsList.innerHTML = `
        <div class="my-questions-empty">
          <span class="my-questions-empty-icon">💬</span>
          <h4>Пока нет заданных вопросов</h4>
          <p>Когда участники зададут вопросы по ходу чтения, они появятся в этом разделе.</p>
        </div>
      `;
      return;
    }

    if (filtered.length === 0) {
      allQuestionsList.innerHTML = `
        <div class="my-questions-empty">
          <span class="my-questions-empty-icon">🔍</span>
          <h4>Ничего не найдено</h4>
          <p>Попробуйте изменить фильтр или поисковый запрос.</p>
        </div>
      `;
      return;
    }

    let html = "";
    filtered.forEach((item) => {
      const hasAnswer = item.answer.length > 0;
      const statusClass = hasAnswer ? "status-ready" : "status-waiting";
      const statusIcon = hasAnswer ? "🟢" : "⏳";
      const statusText = hasAnswer ? "Ответ готов" : "Ждет ответа";

      html += `
        <div class="my-q-card ${hasAnswer ? "is-answered" : ""}">
          <div class="my-q-top">
            <span class="my-q-day-badge">День ${item.dayId}${item.reading ? " • " + escapeHtml(item.reading) : ""}</span>
            <span class="status-chip ${statusClass}">${statusIcon} ${statusText}</span>
          </div>
          <div class="my-q-text">«${escapeHtml(item.question)}»</div>
      `;

      if (hasAnswer) {
        html += `
          <div class="my-q-answer-box">
            <div class="my-q-answer-title">💡 Ответ:</div>
            <div class="my-q-answer-content">${escapeHtml(item.answer)}</div>
          </div>
        `;
      } else {
        html += `
          <div class="my-q-waiting-hint">
            ⏳ Вопрос принят. Ответ появится здесь после публикации.
          </div>
        `;
      }

      html += `
          <div class="my-q-footer" style="justify-content: flex-end;">
            <button class="btn-jump-day" data-allq-jump-day="${item.dayId}">К Дню ${item.dayId} ➔</button>
          </div>
        </div>
      `;
    });

    allQuestionsList.innerHTML = html;

    allQuestionsList.querySelectorAll("[data-allq-jump-day]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const day = parseInt(btn.getAttribute("data-allq-jump-day"), 10);
        closeAllQuestionsModal();
        renderDay(day);
        window.scrollTo({ top: 0, behavior: "smooth" });
      });
    });
  }

  function openAllQuestionsModal() {
    renderAllQuestionsModal();
    if (allQuestionsModal) allQuestionsModal.classList.add("open");
    syncAnswersFromSheet();
  }

  function closeAllQuestionsModal() {
    if (allQuestionsModal) allQuestionsModal.classList.remove("open");
  }

  if (btnOpenAllQuestions) btnOpenAllQuestions.addEventListener("click", openAllQuestionsModal);
  if (btnCloseAllQuestions) btnCloseAllQuestions.addEventListener("click", closeAllQuestionsModal);
  if (allQuestionsModal) {
    allQuestionsModal.addEventListener("click", (e) => {
      if (e.target === allQuestionsModal) closeAllQuestionsModal();
    });
  }
  if (allQuestionsSearch) {
    allQuestionsSearch.addEventListener("input", renderAllQuestionsModal);
  }
  if (allQuestionsFilterRow) {
    allQuestionsFilterRow.querySelectorAll(".filter-pill").forEach((btn) => {
      btn.addEventListener("click", () => {
        allQuestionsFilterRow.querySelectorAll(".filter-pill").forEach((b) => b.classList.remove("active"));
        btn.classList.add("active");
        currentAllQFilter = btn.getAttribute("data-filter") || "all";
        renderAllQuestionsModal();
      });
    });
  }

  // Встроенный ридер глав Библии
  function openReader() {
    bibleReaderBox.classList.add("open");
    btnToggleReaderText.textContent = "Скрыть текст глав";
    loadBibleTextForDay(currentDayId);
    bibleReaderBox.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  function closeReader() {
    bibleReaderBox.classList.remove("open");
    btnToggleReaderText.textContent = "Читать текст глав";
    hideVersePopover();
  }

  btnToggleReader.addEventListener("click", () => {
    if (bibleReaderBox.classList.contains("open")) {
      closeReader();
    } else {
      openReader();
    }
  });

  btnCloseReader.addEventListener("click", closeReader);

  // Загрузка текста глав через Bolls Life API
  async function loadBibleTextForDay(dayId) {
    const dayData = BIBLE_PLAN.find((d) => d.id === dayId);
    if (!dayData || !dayData.books || dayData.books.length === 0) {
      readerContent.innerHTML = `<div style="padding:20px; text-align:center;">Текст для этого дня доступен по внешней ссылке выше.</div>`;
      return;
    }

    readerContent.innerHTML = `<div style="padding:30px; text-align:center; color:var(--text-muted);">
      ⏳ Загрузка текста Священного Писания...
    </div>`;

    try {
      let fullHtml = "";

      for (const b of dayData.books) {
        for (const chap of b.chapters) {
          const cacheKey = `${b.bookId}_${chap}`;
          let verses = chapterCache[cacheKey];

          if (!verses) {
            const resp = await fetch(`https://bolls.life/get-text/SYNOD/${b.bookId}/${chap}/`);
            if (!resp.ok) throw new Error("Network error");
            verses = await resp.json();
            chapterCache[cacheKey] = verses;
          }

          fullHtml += `<h4 class="chapter-title">${b.bookName}, Глава ${chap}</h4>`;

          verses.forEach((v) => {
            const verseKey = `${b.bookId}_${chap}_${v.verse}`;
            const hlColor = verseHighlights[verseKey] || "";
            const hlClass = hlColor ? `highlight-${hlColor}` : "";

            fullHtml += `
              <div class="bible-verse ${hlClass}" 
                   data-key="${verseKey}" 
                   data-ref="${b.bookName} ${chap}:${v.verse}">
                <span class="v-num">${v.verse}</span>${v.text}
              </div>
            `;
          });
        }
      }

      readerContent.innerHTML = fullHtml;
      attachVerseClickHandlers();
    } catch (err) {
      console.warn("Could not fetch Bible chapter live:", err);
      readerContent.innerHTML = `
        <div style="padding:20px; text-align:center;">
          <p style="margin-bottom:12px; color:var(--text-muted);">
            Не удалось загрузить текст напрямую (требуется доступ к интернету).
          </p>
          <a href="${dayData.links[0]?.url || 'https://bibleonline.ru'}" target="_blank" class="btn-open-reader" style="display:inline-flex;">
            📖 Открыть главы на BibleOnline
          </a>
        </div>
      `;
    }
  }

  // Обработчики кликов по стихам (выделение маркером)
  function attachVerseClickHandlers() {
    const verses = readerContent.querySelectorAll(".bible-verse");
    verses.forEach((el) => {
      el.addEventListener("click", (e) => {
        e.stopPropagation();
        showVersePopover(el);
      });
    });
  }

  // Показ плавающего меню маркеров над стихом
  function showVersePopover(verseEl) {
    activeVerseEl = verseEl;
    const rect = verseEl.getBoundingClientRect();

    versePopover.style.display = "flex";
    versePopover.style.position = "fixed";
    versePopover.style.top = `${Math.max(10, rect.top - 44)}px`;
    versePopover.style.left = `${Math.min(window.innerWidth - 220, Math.max(16, rect.left + 10))}px`;
  }

  function hideVersePopover() {
    versePopover.style.display = "none";
    activeVerseEl = null;
  }

  document.addEventListener("click", (e) => {
    if (!versePopover.contains(e.target) && e.target !== activeVerseEl) {
      hideVersePopover();
    }
  });

  // Клик по цвету маркера
  versePopover.querySelectorAll(".hl-circle").forEach((circle) => {
    circle.addEventListener("click", () => {
      if (!activeVerseEl) return;
      const color = circle.getAttribute("data-color");
      const key = activeVerseEl.getAttribute("data-key");

      // Снять предыдущие классы
      activeVerseEl.classList.remove("highlight-yellow", "highlight-green", "highlight-blue");

      if (color === "none") {
        delete verseHighlights[key];
        showToast("Выделение снято");
      } else {
        verseHighlights[key] = color;
        activeVerseEl.classList.add(`highlight-${color}`);
        showToast("Стих выделен маркером");
      }

      localStorage.setItem(STORAGE_KEY_HIGHLIGHTS, JSON.stringify(verseHighlights));
      hideVersePopover();
    });
  });

  // Аудиоплеер
  function setIsPlaying(playing) {
    if (playing) {
      playIcon.style.display = "none";
      pauseIcon.style.display = "block";
    } else {
      playIcon.style.display = "block";
      pauseIcon.style.display = "none";
    }
  }

  btnPlayPause.addEventListener("click", () => {
    if (bookIntroCollapse && !bookIntroCollapse.open && bookIntroCollapse.style.display !== "none") {
      bookIntroCollapse.open = true;
    }
    if (audioElement.paused) {
      audioElement
        .play()
        .then(() => setIsPlaying(true))
        .catch((err) => {
          showToast("🎧 Аудиозапись воспроизведётся после добавления MP3");
          console.log("Audio mock fallback:", err);
        });
    } else {
      audioElement.pause();
      setIsPlaying(false);
    }
  });

  audioElement.addEventListener("timeupdate", () => {
    if (!isNaN(audioElement.duration)) {
      const progress = (audioElement.currentTime / audioElement.duration) * 100;
      audioScrubber.value = progress;
      currentTimeSpan.textContent = formatTime(audioElement.currentTime);
      durationTimeSpan.textContent = formatTime(audioElement.duration);
    }
  });

  audioElement.addEventListener("ended", () => {
    setIsPlaying(false);
    audioScrubber.value = 0;
    currentTimeSpan.textContent = "0:00";
    showToast("Запись прослушана");
  });

  audioScrubber.addEventListener("input", () => {
    if (!isNaN(audioElement.duration)) {
      const seekTime = (audioScrubber.value / 100) * audioElement.duration;
      audioElement.currentTime = seekTime;
    }
  });

  btnRewind.addEventListener("click", () => {
    audioElement.currentTime = Math.max(0, audioElement.currentTime - 10);
  });

  btnForward.addEventListener("click", () => {
    if (!isNaN(audioElement.duration)) {
      audioElement.currentTime = Math.min(audioElement.duration, audioElement.currentTime + 10);
    }
  });

  btnSpeed.addEventListener("click", () => {
    speedIndex = (speedIndex + 1) % playbackSpeeds.length;
    const newSpeed = playbackSpeeds[speedIndex];
    audioElement.playbackRate = newSpeed;
    btnSpeed.textContent = newSpeed.toFixed(1) + "x";
    showToast(`Скорость: ${newSpeed}x`);
  });

  // Переключение дней
  btnPrevDay.addEventListener("click", () => {
    if (currentDayId > 1) renderDay(currentDayId - 1);
  });

  btnNextDay.addEventListener("click", () => {
    if (currentDayId < BIBLE_PLAN.length) renderDay(currentDayId + 1);
  });

  btnToday.addEventListener("click", () => {
    const todayId = calculateTodayDayId();
    renderDay(todayId);
    showToast(`Перешли к сегодняшнему дню (${todayId})`);
  });

  // Календарь / Архив (549 дней)
  function renderArchiveGrid(filterText = "", filterType = currentArchiveFilter) {
    daysGridContainer.innerHTML = "";
    const term = filterText.toLowerCase().trim();
    const pace = getPaceInfo();

    // Обновляем счётчики фильтров
    if (countFilterAll) countFilterAll.textContent = BIBLE_PLAN.length;
    if (countFilterRead) countFilterRead.textContent = readDays.size;
    if (countFilterMissed) countFilterMissed.textContent = pace.missedDays.length;
    if (filterMissedBtn) {
      filterMissedBtn.style.display = pace.missedDays.length > 0 ? "inline-flex" : "none";
    }

    const filtered = BIBLE_PLAN.filter((d) => {
      const isRead = readDays.has(d.id);
      const isToday = d.id === pace.todayId;
      const isMissed = d.id < pace.todayId && !isRead;

      if (filterType === "missed" && !isMissed) return false;
      if (filterType === "read" && !isRead) return false;
      if (filterType === "today" && !isToday) return false;

      if (!term) return true;
      return d.id.toString().includes(term) || d.reading.toLowerCase().includes(term);
    });

    if (filtered.length === 0) {
      daysGridContainer.innerHTML = `<div style="grid-column: 1/-1; text-align: center; color: var(--text-muted); padding: 24px;">Нет дней по выбранному фильтру</div>`;
      return;
    }

    filtered.forEach((d) => {
      const isRead = readDays.has(d.id);
      const isActive = d.id === currentDayId;
      const isToday = d.id === pace.todayId;
      const isMissed = d.id < pace.todayId && !isRead;

      let statusText = "Ожидает";
      let extraClass = "";
      if (isToday) {
        statusText = "⭐ Сегодня";
        extraClass = "today";
      } else if (isMissed) {
        statusText = "⚠️ Пропущен";
        extraClass = "missed";
      } else if (isRead) {
        statusText = "✓ Прочитано";
        extraClass = "read";
      }

      const item = document.createElement("div");
      item.className = `day-grid-item ${extraClass} ${isActive ? "active" : ""}`;
      item.innerHTML = `
        <span class="item-num">День ${d.id}</span>
        <span class="item-reading">${d.reading}</span>
        <span class="item-status">${statusText}</span>
      `;

      item.addEventListener("click", () => {
        renderDay(d.id);
        closeArchiveModal();
      });

      daysGridContainer.appendChild(item);
    });
  }

  function openArchiveModal() {
    archiveModal.classList.add("open");
    archiveSearch.value = "";
    currentArchiveFilter = "all";
    if (archiveFilterRow) {
      archiveFilterRow.querySelectorAll(".filter-pill").forEach((p) => {
        p.classList.toggle("active", p.dataset.filter === "all");
      });
    }
    renderArchiveGrid();
    archiveSearch.focus();
  }

  function closeArchiveModal() {
    archiveModal.classList.remove("open");
  }

  btnOpenArchive.addEventListener("click", openArchiveModal);
  btnCloseArchive.addEventListener("click", closeArchiveModal);
  archiveSearch.addEventListener("input", (e) => {
    renderArchiveGrid(e.target.value, currentArchiveFilter);
  });

  if (archiveFilterRow) {
    archiveFilterRow.addEventListener("click", (e) => {
      const btn = e.target.closest(".filter-pill");
      if (!btn) return;
      currentArchiveFilter = btn.dataset.filter;
      archiveFilterRow.querySelectorAll(".filter-pill").forEach((p) => p.classList.remove("active"));
      btn.classList.add("active");
      renderArchiveGrid(archiveSearch.value, currentArchiveFilter);
    });
  }

  archiveModal.addEventListener("click", (e) => {
    if (e.target === archiveModal) closeArchiveModal();
  });

  // Настройки
  const adminSettingsSection = document.getElementById("adminSettingsSection");
  const settingsModalTitle = document.querySelector("#settingsModal .modal-title");
  let adminTitleClicks = 0;

  if (settingsModalTitle && adminSettingsSection) {
    settingsModalTitle.style.cursor = "pointer";
    settingsModalTitle.addEventListener("click", () => {
      adminTitleClicks++;
      if (adminTitleClicks >= 5) {
        adminTitleClicks = 0;
        const isHidden = adminSettingsSection.style.display === "none";
        adminSettingsSection.style.display = isHidden ? "block" : "none";
        showToast(isHidden ? "🔧 Открыты технические настройки" : "Технические настройки скрыты");
      }
    });
  }

  function openSettingsModal() {
    startDateInput.value = savedStartDate;
    googleScriptUrlInput.value = localStorage.getItem(STORAGE_KEY_GOOGLE_SCRIPT) || DEFAULT_GOOGLE_SCRIPT_URL || "";
    if (oneSignalAppIdInput) {
      oneSignalAppIdInput.value = localStorage.getItem(STORAGE_KEY_ONESIGNAL_APP_ID) || DEFAULT_ONESIGNAL_APP_ID || "";
    }
    updatePushNotificationUI();
    settingsModal.classList.add("open");
  }

  function closeSettingsModal() {
    settingsModal.classList.remove("open");
  }

  btnOpenSettings.addEventListener("click", openSettingsModal);
  btnCloseSettings.addEventListener("click", closeSettingsModal);
  settingsModal.addEventListener("click", (e) => {
    if (e.target === settingsModal) closeSettingsModal();
  });

  startDateInput.addEventListener("change", (e) => {
    savedStartDate = e.target.value;
    localStorage.setItem(STORAGE_KEY_START_DATE, savedStartDate);
    showToast("Дата старта сохранена");
    renderDay(currentDayId);
  });

  googleScriptUrlInput.addEventListener("change", (e) => {
    const url = e.target.value.trim();
    if (url) {
      localStorage.setItem(STORAGE_KEY_GOOGLE_SCRIPT, url);
      showToast("Ссылка на Google Таблицу сохранена");
    } else {
      localStorage.removeItem(STORAGE_KEY_GOOGLE_SCRIPT);
      showToast("Ссылка очищена");
    }
  });

  if (oneSignalAppIdInput) {
    oneSignalAppIdInput.addEventListener("change", (e) => {
      const val = e.target.value.trim();
      if (val) {
        localStorage.setItem(STORAGE_KEY_ONESIGNAL_APP_ID, val);
        showToast("OneSignal App ID сохранён");
        initOneSignal();
      } else {
        localStorage.removeItem(STORAGE_KEY_ONESIGNAL_APP_ID);
        showToast("OneSignal App ID удалён");
      }
    });
  }

  // OneSignal Web Push инициализация и привязка времени напоминания
  window.OneSignalDeferred = window.OneSignalDeferred || [];
  let oneSignalInitCalled = false;
  let oneSignalReady = false;
  let oneSignalOptedIn = false;
  let oneSignalInitError = "";

  const pushStatusText = document.getElementById("pushStatusText");
  const reminderTimeInput = document.getElementById("reminderTimeInput");
  const pushPlatformHint = document.getElementById("pushPlatformHint");
  let reminderTimer = null;

  function isIosDevice() {
    return /iPad|iPhone|iPod/.test(navigator.userAgent) ||
      (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
  }

  function isStandaloneApp() {
    return (window.matchMedia && window.matchMedia("(display-mode: standalone)").matches) ||
      window.navigator.standalone === true;
  }

  function normalizeReminderTime(val) {
    const parts = String(val || "08:00").split(":");
    const hourNum = parseInt(parts[0], 10);
    const minNum = parseInt(parts[1], 10);
    const safeHour = isNaN(hourNum) ? 8 : Math.min(23, Math.max(0, hourNum));
    const safeMin = isNaN(minNum) ? 0 : Math.min(59, Math.max(0, minNum));
    return `${String(safeHour).padStart(2, "0")}:${String(safeMin).padStart(2, "0")}`;
  }

  function getSavedReminderTime() {
    const raw = localStorage.getItem(STORAGE_KEY_REMINDER_TIME) || "08:00";
    const normalized = normalizeReminderTime(raw);
    if (raw !== normalized) {
      localStorage.setItem(STORAGE_KEY_REMINDER_TIME, normalized);
    }
    return normalized;
  }

  function computeReminderUtcInfo(timeStr) {
    const parts = normalizeReminderTime(timeStr).split(":").map(Number);
    const d = new Date();
    d.setHours(parts[0], parts[1], 0, 0);
    const utcHour = String(d.getUTCHours()).padStart(2, "0");
    const utcMin = String(d.getUTCMinutes()).padStart(2, "0");
    return {
      utcTime: `${utcHour}:${utcMin}`,
      utcHour
    };
  }

  function syncReminderSlotToScript(utcTime, force) {
    const scriptUrl = localStorage.getItem(STORAGE_KEY_GOOGLE_SCRIPT) || DEFAULT_GOOGLE_SCRIPT_URL;
    if (!scriptUrl || !utcTime) return;

    const todayKey = `${utcTime}|${new Date().toISOString().slice(0, 10)}`;
    if (!force && localStorage.getItem(STORAGE_KEY_REMINDER_SLOT_SYNC) === todayKey) {
      return;
    }

    fetch(scriptUrl, {
      method: "POST",
      mode: "no-cors",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        action: "sync_reminder_slot",
        utcTime: utcTime
      })
    })
      .then(() => {
        localStorage.setItem(STORAGE_KEY_REMINDER_SLOT_SYNC, todayKey);
      })
      .catch(() => {});
  }

  function syncOneSignalReminderTags(explicitTime, forceSlotPing) {
    const savedTime = explicitTime ? normalizeReminderTime(explicitTime) : getSavedReminderTime();
    const utcInfo = computeReminderUtcInfo(savedTime);

    window.OneSignalDeferred.push(function (OneSignal) {
      try {
        if (!oneSignalReady || !OneSignal.User) return;
        const isOpted = Boolean(OneSignal.User.PushSubscription && OneSignal.User.PushSubscription.optedIn);
        if (!isOpted && (typeof Notification === "undefined" || Notification.permission !== "granted")) {
          return;
        }
        if (OneSignal.User.addTags) {
          OneSignal.User.addTags({
            reminder_utc_time: utcInfo.utcTime,
            reminder_utc_hour: utcInfo.utcHour,
            reminder_time: savedTime
          });
        } else if (OneSignal.User.addTag) {
          OneSignal.User.addTag("reminder_utc_time", utcInfo.utcTime);
          OneSignal.User.addTag("reminder_utc_hour", utcInfo.utcHour);
          OneSignal.User.addTag("reminder_time", savedTime);
        }
        syncReminderSlotToScript(utcInfo.utcTime, Boolean(forceSlotPing));
      } catch (err) {
        console.warn("OneSignal tag sync:", err);
      }
    });
  }

  function initOneSignal() {
    if (oneSignalInitCalled) return;
    const appId = localStorage.getItem(STORAGE_KEY_ONESIGNAL_APP_ID) || DEFAULT_ONESIGNAL_APP_ID;
    if (!appId) return;
    oneSignalInitCalled = true;

    window.OneSignalDeferred.push(async function (OneSignal) {
      try {
        await OneSignal.init({
          appId: appId,
          allowLocalhostAsSecureOrigin: true
        });
        oneSignalReady = true;
        oneSignalInitError = "";
        oneSignalOptedIn = Boolean(OneSignal.User && OneSignal.User.PushSubscription && OneSignal.User.PushSubscription.optedIn);

        if (OneSignal.User && OneSignal.User.PushSubscription && OneSignal.User.PushSubscription.addEventListener) {
          OneSignal.User.PushSubscription.addEventListener("change", (event) => {
            oneSignalOptedIn = Boolean(event && event.current && event.current.optedIn);
            updatePushNotificationUI();
            if (oneSignalOptedIn) {
              syncOneSignalReminderTags();
            }
          });
        }

        if (oneSignalOptedIn || (typeof Notification !== "undefined" && Notification.permission === "granted")) {
          syncOneSignalReminderTags();
        }
        updatePushNotificationUI();
      } catch (err) {
        console.warn("OneSignal init:", err);
        oneSignalInitError = err && err.message ? err.message : String(err || "Init error");
        updatePushNotificationUI();
      }
    });
  }

  function scheduleLocalReminder() {
    clearTimeout(reminderTimer);
    const savedTime = getSavedReminderTime();
    if (reminderTimeInput) {
      reminderTimeInput.value = savedTime;
    }

    if (typeof Notification === "undefined" || Notification.permission !== "granted") {
      return;
    }

    const [hours, minutes] = savedTime.split(":").map(Number);
    const now = new Date();
    const scheduled = new Date();
    scheduled.setHours(hours, minutes, 0, 0);

    // Если на сегодня это время уже прошло, планируем на завтра
    if (now.getTime() >= scheduled.getTime()) {
      scheduled.setDate(scheduled.getDate() + 1);
    }

    const delay = scheduled.getTime() - now.getTime();
    reminderTimer = setTimeout(() => {
      triggerDailyReminder();
      scheduleLocalReminder();
    }, delay);
  }

  function triggerDailyReminder() {
    const todayId = calculateTodayDayId();
    if (readDays.has(todayId)) {
      return; // Если сегодняшний день уже прочитан, не отвлекаем
    }
    const dayData = BIBLE_PLAN.find((d) => d.id === todayId);
    const passage = dayData ? dayData.reading : `День ${todayId}`;

    const title = `📖 Чтение Библии (День ${todayId})`;
    const options = {
      body: `Время для чтения! Сегодня по плану: ${passage}.`,
      icon: "icon-192.png",
      badge: "icon-192.png",
      tag: `daily-bible-reminder-${todayId}`
    };

    if (navigator.serviceWorker && navigator.serviceWorker.ready) {
      navigator.serviceWorker.ready.then((reg) => {
        reg.showNotification(title, options);
      });
    } else if (typeof Notification !== "undefined" && Notification.permission === "granted") {
      new Notification(title, options);
    }
  }

  if (reminderTimeInput) {
    reminderTimeInput.value = getSavedReminderTime();
    reminderTimeInput.addEventListener("change", (e) => {
      const val = normalizeReminderTime(e.target.value);
      reminderTimeInput.value = val;
      localStorage.setItem(STORAGE_KEY_REMINDER_TIME, val);
      showToast(`⏰ Время напоминания сохранено: ${val}`);
      scheduleLocalReminder();
      syncOneSignalReminderTags(val, true);
      updatePushNotificationUI();
    });
  }

  function setPushHint(htmlText) {
    if (!pushPlatformHint) return;
    if (!htmlText) {
      pushPlatformHint.style.display = "none";
      pushPlatformHint.innerHTML = "";
    } else {
      pushPlatformHint.innerHTML = htmlText;
      pushPlatformHint.style.display = "block";
    }
  }

  function updatePushNotificationUI() {
    if (!pushStatusText || !btnPushNotifications) return;
    const nativePerm = typeof Notification !== "undefined" ? Notification.permission : "unsupported";
    const isSubscribed = nativePerm === "granted" && (!oneSignalReady || oneSignalOptedIn);

    if (isIosDevice() && !isStandaloneApp()) {
      pushStatusText.textContent = "Как включить на iPhone";
      btnPushNotifications.style.borderColor = "";
      btnPushNotifications.style.color = "";
      btnPushNotifications.style.background = "";
      setPushHint("📱 <strong>На iPhone уведомления работают только из приложения на экране «Домой».</strong> Нажмите внизу Safari <strong>«Поделиться»</strong> ➔ <strong>«На экран “Домой”»</strong> и откройте иконку с экрана.");
    } else if (oneSignalInitError && window.location.hostname === "karenkurs42-cmyk.github.io") {
      pushStatusText.textContent = "Доступно на основном адресе";
      btnPushNotifications.style.borderColor = "";
      btnPushNotifications.style.color = "";
      btnPushNotifications.style.background = "";
      setPushHint("🌐 Для Push-уведомлений откройте сайт по основному адресу: <strong>svet-evangelia-bible.netlify.app</strong>");
    } else if (nativePerm === "denied") {
      pushStatusText.textContent = "Уведомления запрещены в настройках";
      btnPushNotifications.style.borderColor = "#fca5a5";
      btnPushNotifications.style.color = "#dc2626";
      btnPushNotifications.style.background = "";
      setPushHint("⚠️ Разрешение было отклонено. Чтобы включить, зайдите в <strong>Настройки телефона / браузера ➔ Уведомления</strong> и разрешите их для этого сайта.");
    } else if (isSubscribed) {
      pushStatusText.textContent = `✓ Напоминания включены (${getSavedReminderTime()})`;
      btnPushNotifications.style.borderColor = "var(--success)";
      btnPushNotifications.style.color = "var(--success)";
      btnPushNotifications.style.background = "var(--success-bg)";
      setPushHint("");
    } else {
      pushStatusText.textContent = "Включить напоминания о чтении";
      btnPushNotifications.style.borderColor = "";
      btnPushNotifications.style.color = "";
      btnPushNotifications.style.background = "";
      setPushHint("");
    }
    scheduleLocalReminder();
  }

  if (btnPushNotifications) {
    btnPushNotifications.addEventListener("click", () => {
      if (isIosDevice() && !isStandaloneApp()) {
        updatePushNotificationUI();
        showToast("Сначала добавьте сайт «На экран “Домой”» в Safari");
        return;
      }

      if (typeof Notification !== "undefined" && Notification.permission === "denied") {
        updatePushNotificationUI();
        showToast("Уведомления заблокированы — разрешите их в настройках телефона");
        return;
      }

      const appId = localStorage.getItem(STORAGE_KEY_ONESIGNAL_APP_ID) || DEFAULT_ONESIGNAL_APP_ID;
      if (!appId) {
        showToast("🔔 Сервис уведомлений ещё не подключён");
        return;
      }

      initOneSignal();
      btnPushNotifications.disabled = true;
      pushStatusText.textContent = "Подключаем...";

      window.OneSignalDeferred.push(async function (OneSignal) {
        try {
          if (!oneSignalReady) {
            if (window.location.hostname === "karenkurs42-cmyk.github.io") {
              showToast("Для Push откройте svet-evangelia-bible.netlify.app");
            } else {
              showToast("Не удалось подключить уведомления. Попробуйте обновить страницу.");
            }
            updatePushNotificationUI();
            btnPushNotifications.disabled = false;
            return;
          }

          let granted = typeof Notification !== "undefined" && Notification.permission === "granted";
          if (!granted && OneSignal.Notifications && OneSignal.Notifications.requestPermission) {
            granted = await OneSignal.Notifications.requestPermission();
          }

          if (granted) {
            if (OneSignal.User && OneSignal.User.PushSubscription && !OneSignal.User.PushSubscription.optedIn) {
              await OneSignal.User.PushSubscription.optIn();
            }
            oneSignalOptedIn = Boolean(OneSignal.User && OneSignal.User.PushSubscription && OneSignal.User.PushSubscription.optedIn);
            syncOneSignalReminderTags(null, true);
            showToast(`🔔 Напоминания включены на ${getSavedReminderTime()}!`);
          } else {
            showToast("Вы не разрешили отправку уведомлений");
          }
        } catch (err) {
          console.warn("Push opt-in error:", err);
          showToast("Не удалось включить уведомления на этом устройстве");
        } finally {
          btnPushNotifications.disabled = false;
          updatePushNotificationUI();
        }
      });
    });
  }

  // Резервное копирование и перенос прогресса
  const btnExportProgress = document.getElementById("btnExportProgress");
  const btnImportProgress = document.getElementById("btnImportProgress");
  const importFileInput = document.getElementById("importFileInput");

  if (btnExportProgress && btnImportProgress && importFileInput) {
    btnExportProgress.addEventListener("click", () => {
      const exportData = {
        readDays: Array.from(readDays),
        verseHighlights: verseHighlights,
        notes: {},
        exportDate: new Date().toISOString()
      };

      for (let i = 1; i <= BIBLE_PLAN.length; i++) {
        const note = localStorage.getItem(STORAGE_PREFIX_NOTES + i);
        if (note) exportData.notes[i] = note;
      }

      const blob = new Blob([JSON.stringify(exportData, null, 2)], { type: "application/json" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `Свет_Евангелия_Прогресс_${new Date().toISOString().slice(0, 10)}.json`;
      a.click();
      URL.revokeObjectURL(url);
      showToast("📥 Файл с прогрессом сохранён");
    });

    btnImportProgress.addEventListener("click", () => {
      importFileInput.click();
    });

    importFileInput.addEventListener("change", (e) => {
      const file = e.target.files[0];
      if (!file) return;

      const reader = new FileReader();
      reader.onload = (event) => {
        try {
          const imported = JSON.parse(event.target.result);
          if (imported.readDays && Array.isArray(imported.readDays)) {
            readDays = new Set(imported.readDays);
            localStorage.setItem(STORAGE_KEY_PROGRESS, JSON.stringify(Array.from(readDays)));
          }
          if (imported.verseHighlights) {
            verseHighlights = imported.verseHighlights;
            localStorage.setItem(STORAGE_KEY_HIGHLIGHTS, JSON.stringify(verseHighlights));
          }
          if (imported.notes) {
            Object.keys(imported.notes).forEach((dayId) => {
              localStorage.setItem(STORAGE_PREFIX_NOTES + dayId, imported.notes[dayId]);
            });
          }
          updateOverallProgress();
          updateReadButtonState();
          renderDay(currentDayId);
          renderArchiveGrid();
          showToast("🎉 Прогресс успешно восстановлен из файла!");
        } catch (err) {
          showToast("Ошибка при чтении файла");
        }
        importFileInput.value = "";
      };
      reader.readAsText(file);
    });
  }

  btnResetProgress.addEventListener("click", () => {
    if (confirm("Вы уверены, что хотите сбросить все отметки и личные заметки?")) {
      readDays.clear();
      verseHighlights = {};
      localStorage.removeItem(STORAGE_KEY_PROGRESS);
      localStorage.removeItem(STORAGE_KEY_HIGHLIGHTS);
      for (let i = 1; i <= BIBLE_PLAN.length; i++) {
        localStorage.removeItem(STORAGE_PREFIX_NOTES + i);
      }
      updateOverallProgress();
      updateReadButtonState();
      renderDay(currentDayId);
      renderArchiveGrid();
      showToast("Все данные сброшены");
    }
  });

  // Переключение темы
  btnThemeToggle.addEventListener("click", () => {
    currentTheme = currentTheme === "light" ? "dark" : "light";
    applyTheme(currentTheme);
  });

  // Автопроверка и обновление веб-приложения (важно для iPhone PWA без свайпа)
  let lastUpdateCheckTs = 0;

  if (appVersionText) {
    appVersionText.textContent = `Версия ${APP_VERSION}`;
  }

  async function performHardRefresh(cacheTag) {
    const tag = cacheTag || String(Date.now());
    try {
      await Promise.all([
        fetch("index.html", { cache: "reload" }),
        fetch("./", { cache: "reload" }),
        fetch(`styles.css?v=${encodeURIComponent(tag)}`, { cache: "reload" }),
        fetch(`plan-data.js?v=${encodeURIComponent(tag)}`, { cache: "reload" }),
        fetch(`app.js?v=${encodeURIComponent(tag)}`, { cache: "reload" })
      ]);
    } catch (err) {
      // Игнорируем сбой предзагрузки и всё равно перезагружаем страницу
    }
    const basePath = window.location.pathname || "/";
    window.location.replace(`${basePath}?v=${encodeURIComponent(tag)}`);
  }

  async function checkForAppUpdate(options = {}) {
    const isManual = Boolean(options.manual);
    const now = Date.now();
    if (!isManual && now - lastUpdateCheckTs < 180000) {
      return;
    }
    lastUpdateCheckTs = now;

    if (isManual && btnCheckUpdate) {
      btnCheckUpdate.disabled = true;
      if (btnCheckUpdateText) btnCheckUpdateText.textContent = "Проверяем...";
    }

    try {
      const resp = await fetch(`version.json?t=${now}`, { cache: "no-store" });
      if (!resp.ok) throw new Error("Version fetch failed");
      const data = await resp.json();
      const remoteVersion = data && data.version ? String(data.version).trim() : "";

      if (remoteVersion && remoteVersion !== APP_VERSION) {
        if (appUpdateBanner) appUpdateBanner.style.display = "flex";
        if (appUpdateStatusBadge) {
          appUpdateStatusBadge.textContent = `Доступна v${remoteVersion}`;
          appUpdateStatusBadge.style.color = "var(--accent)";
          appUpdateStatusBadge.style.fontWeight = "700";
        }

        const isPlayingAudio = audioElement && !audioElement.paused;
        const activeTag = document.activeElement ? document.activeElement.tagName : "";
        const isTyping = activeTag === "TEXTAREA" || activeTag === "INPUT";
        let alreadyAutoReloaded = false;
        try {
          alreadyAutoReloaded = sessionStorage.getItem(SESSION_AUTO_RELOAD_KEY) === remoteVersion;
        } catch (e) {}

        if (isManual) {
          if (btnCheckUpdateText) btnCheckUpdateText.textContent = "Обновляем...";
          showToast(`✨ Найдена версия ${remoteVersion}! Обновляем...`);
          setTimeout(() => performHardRefresh(remoteVersion), 400);
          return;
        }

        if (!isPlayingAudio && !isTyping && !alreadyAutoReloaded) {
          try {
            sessionStorage.setItem(SESSION_AUTO_RELOAD_KEY, remoteVersion);
          } catch (e) {}
          showToast(`🔄 Загружаем обновление (${remoteVersion})...`);
          setTimeout(() => performHardRefresh(remoteVersion), 500);
        }
      } else {
        if (appUpdateBanner) appUpdateBanner.style.display = "none";
        if (appUpdateStatusBadge) {
          appUpdateStatusBadge.textContent = "✓ Актуальная версия";
          appUpdateStatusBadge.style.color = "var(--success)";
          appUpdateStatusBadge.style.fontWeight = "600";
        }
        if (isManual) {
          if (btnCheckUpdateText) btnCheckUpdateText.textContent = "Обновляем...";
          showToast("🔄 Обновляем данные с сервера...");
          setTimeout(() => performHardRefresh(`r${now}`), 450);
          return;
        }
      }
    } catch (err) {
      if (isManual) {
        showToast("Не удалось проверить обновления (нет сети?)");
        if (btnCheckUpdate) btnCheckUpdate.disabled = false;
        if (btnCheckUpdateText) btnCheckUpdateText.textContent = "Проверить и обновить";
      }
    }
  }

  if (btnCheckUpdate) {
    btnCheckUpdate.addEventListener("click", () => checkForAppUpdate({ manual: true }));
  }

  if (btnBannerUpdate) {
    btnBannerUpdate.addEventListener("click", () => {
      if (btnBannerUpdate) {
        btnBannerUpdate.disabled = true;
        btnBannerUpdate.textContent = "Обновление...";
      }
      performHardRefresh(`m${Date.now()}`);
    });
  }

  // Автосинхронизация с календарем при возврате на вкладку (не сбрасывает аудио/читалку, если день не сменился)
  let lastTodayDayId = calculateTodayDayId();
  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState === "visible") {
      const freshTodayId = calculateTodayDayId();
      if (freshTodayId !== lastTodayDayId) {
        lastTodayDayId = freshTodayId;
        renderDay(freshTodayId);
      } else {
        updateOverallProgress();
      }
      scheduleLocalReminder();
      syncAnswersFromSheet();
      checkForAppUpdate({ manual: false });
    }
  });

  // Инициализация
  applyTheme(currentTheme);
  updateOverallProgress();
  renderDay(currentDayId);
  updateMyQuestionsUI();
  syncAnswersFromSheet();
  initOneSignal();
  scheduleLocalReminder();
  setTimeout(() => checkForAppUpdate({ manual: false }), 1500);
})();
