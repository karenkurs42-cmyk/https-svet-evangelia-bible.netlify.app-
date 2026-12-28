// ============================================================================
// Google Apps Script для сайта «Чтение Библии — Свет Евангелия»
// 1. Приём и выдача ответов на вопросы (Google Таблица)
// 2. Автоматическая ежедневная рассылка Push-уведомлений через OneSignal
// ============================================================================

var ONESIGNAL_APP_ID = "223e2f45-809e-4f94-96d3-76aeb4dc11f9";
// 👇 Вставьте сюда ваш REST API Key из OneSignal (Settings -> Keys & IDs):
var ONESIGNAL_REST_API_KEY = "ВСТАВЬТЕ_СЮДА_REST_API_KEY";

var SITE_URL = "https://svet-evangelia-bible.netlify.app/";
var PLAN_START_DATE = "2026-12-01"; // Дата старта плана (YYYY-MM-DD)
var DEFAULT_UTC_HOUR = "04"; // 08:00 по Самаре (UTC+4) для старых подписок без тега

// 549 дней чтения по плану:
var PLAN_READINGS = ["Бытие 1-2","Бытие 3-4","Бытие 5-6","Бытие 7-8","Бытие 9-10","Бытие 11-12","Бытие 13-14","Бытие 15-16","Бытие 17-18","Бытие 19-20","Бытие 21-22","Бытие 23-24","Бытие 25-26","Бытие 27-28","Бытие 29-30","Бытие 31-32","Бытие 33-34","Бытие 35-36","Бытие 37-38","Бытие 39-40","Бытие 41-42","Бытие 43-44","Бытие 45-46","Бытие 47-48","Бытие 49-50","Исход 1-2","Исход 3-4","Исход 5-6","Исход 7-8","Исход 9-10","Исход 11-12","Исход 13-14","Исход 15-16","Исход 17-18","Исход 19-20","Исход 21-22","Исход 23-24","Исход 25-26","Исход 27-28","Исход 29-30","Исход 31-32","Исход 33-34","Исход 35-36","Исход 37-38","Исход 39-40","Левит 1-3","Левит 4-5","Левит 6-7","Левит 8-9","Левит 10-11","Левит 12-13","Левит 14-15","Левит 16-17","Левит 18-19","Левит 20-21","Левит 22-23","Левит 24-25","Левит 26-27","Числа 1-2","Числа 3-4","Числа 5-6","Числа 7-8","Числа 9-10","Числа 11-12","Числа 13-14","Числа 15-16","Числа 17-18","Числа 19-20","Числа 21-22","Числа 23-24","Числа 25-26","Числа 27-28","Числа 29-30","Числа 31-32","Числа 33-34","Числа 35-36","Второзаконие 1-2","Второзаконие 3-4","Второзаконие 5-6","Второзаконие 7-8","Второзаконие 9-10","Второзаконие 11-12","Второзаконие 13-14","Второзаконие 15-16","Второзаконие 17-18","Второзаконие 19-20","Второзаконие 21-22","Второзаконие 23-24","Второзаконие 25-26","Второзаконие 27-28","Второзаконие 29-30","Второзаконие 31-32","Второзаконие 33-34","Иисус Навин 1-2","Иисус Навин 3-4","Иисус Навин 5-6","Иисус Навин 7-8","Иисус Навин 9-10","Иисус Навин 11-12","Иисус Навин 13-14","Иисус Навин 15-16","Иисус Навин 17-18","Иисус Навин 19-20","Иисус Навин 21-22","Иисус Навин 23-24","Судей 1-2","Судей 3-4","Судей 5-6","Судей 7-8","Судей 9-11","Судей 12-13","Судей 14-15","Судей 16-17","Судей 18-19","Судей 20-21","Руфь 1-2","Руфь 3-4","1 Царств 1-2","1 Царств 3-4","1 Царств 5-6","1 Царств 7-8","1 Царств 9-10","1 Царств 11-12","1 Царств 13-14","1 Царств 15-16","1 Царств 17-18","1 Царств 19-20","1 Царств 21-22","1 Царств 23-24","1 Царств 25-26","1 Царств 27-28","1 Царств 29-31","2 Царств 1-2","2 Царств 3-4","2 Царств 5-6","2 Царств 7-8","2 Царств 9-10","2 Царств 11-12","2 Царств 13-14","2 Царств 15-16","2 Царств 17-18","2 Царств 19-20","2 Царств 21-22","2 Царств 23-24","3 Царств 1-2","3 Царств 3-4","3 Царств 5-6","3 Царств 7-8","3 Царств 9-10","3 Царств 11-12","3 Царств 13-14","3 Царств 15-16","3 Царств 17-18","3 Царств 19-20","3 Царств 21-22","4 Царств 1-2","4 Царств 3-4","4 Царств 5-6","4 Царств 7-8","4 Царств 9-10","4 Царств 11-12","4 Царств 13-14","4 Царств 15-16","4 Царств 17-18","4 Царств 19-20","4 Царств 21-22","4 Царств 23-25","1 Паралипоменон 1-2","1 Паралипоменон 3-4","1 Паралипоменон 5-6","1 Паралипоменон 7-8","1 Паралипоменон 9-11","1 Паралипоменон 12-13","1 Паралипоменон 14-15","1 Паралипоменон 16-17","1 Паралипоменон 18-19","1 Паралипоменон 20-21","1 Паралипоменон 22-23","1 Паралипоменон 24-25","1 Паралипоменон 26-27","1 Паралипоменон 28-29","2 Паралипоменон 1-2","2 Паралипоменон 3-4","2 Паралипоменон 5-6","2 Паралипоменон 7-8","2 Паралипоменон 9-10","2 Паралипоменон 11-12","2 Паралипоменон 13-14","2 Паралипоменон 15-16","2 Паралипоменон 17-18","2 Паралипоменон 19-20","2 Паралипоменон 21-22","2 Паралипоменон 23-24","2 Паралипоменон 25-26","2 Паралипоменон 27-28","2 Паралипоменон 29-30","2 Паралипоменон 31-32","2 Паралипоменон 33-34","2 Паралипоменон 35-36","Ездра 1-2","Ездра 3-4","Ездра 5-6","Ездра 7-8","Ездра 9-10","Неемия 1-2","Неемия 3-4","Неемия 5-6","Неемия 7-8","Неемия 9-10","Неемия 11-13","Есфирь 1-2","Есфирь 3-4","Есфирь 5-6","Есфирь 7-8","Есфирь 9-10","Иов 1-3","Иов 4-6","Иов 7-9","Иов 10-12","Иов 14-16","Иов 17-19","Иов 20-22","Иов 23-25","Иов 26-28","Иов 29-31","Иов 32-34","Иов 35-37","Иов 38-39","Иов 40-42","Псалтирь 1-3","Псалтирь 4-6","Псалтирь 7-9","Псалтирь 10-12","Псалтирь 13-15","Псалтирь 16-18","Псалтирь 19-21","Псалтирь 22-24","Псалтирь 25-27","Псалтирь 28-30","Псалтирь 31-33","Псалтирь 34-36","Псалтирь 37-39","Псалтирь 40-42","Псалтирь 43-45","Псалтирь 46-48","Псалтирь 49-51","Псалтирь 52-54","Псалтирь 55-57","Псалтирь 58-60","Псалтирь 61-63","Псалтирь 64-66","Псалтирь 67-69","Псалтирь 70-72","Псалтирь 73-75","Псалтирь 76-78","Псалтирь 79-81","Псалтирь 82-84","Псалтирь 85-87","Псалтирь 88-90","Псалтирь 91-93","Псалтирь 94-98","Псалтирь 99-102","Псалтирь 103-105","Псалтирь 106-108","Псалтирь 109-111","Псалтирь 112-114","Псалтирь 115-117","Псалтирь 118","Псалтирь 119-124","Псалтирь 125-128","Псалтирь 129-133","Псалтирь 134-135","Псалтирь 136-138","Псалтирь 139-141","Псалтирь 142-144","Псалтирь 145-150","Притчи 1-2","Притчи 3-4","Притчи 5-6","Притчи 7-8","Притчи 9-10","Притчи 11-12","Притчи 13-14","Притчи 15-16","Притчи 17-18","Притчи 19-20","Притчи 21-22","Притчи 23-24","Притчи 25-26","Притчи 27-28","Притчи 29-31","Екклесиаст 1-2","Екклесиаст 3-4","Екклесиаст 5-6","Екклесиаст 7-8","Екклесиаст 9-10","Екклесиаст 11-12","Песнь песней 1-2","Песнь песней 3-4","Песнь песней 5-6","Песнь песней 7-8","Исаия 1-2","Исаия 3-4","Исаия 5-6","Исаия 7-8","Исаия 9-10","Исаия 11-12","Исаия 13-14","Исаия 15-16","Исаия 17-18","Исаия 19-20","Исаия 21-22","Исаия 23-24","Исаия 25-26","Исаия 27-28","Исаия 29-30","Исаия 31-32","Исаия 33-34","Исаия 35-36","Исаия 37-38","Исаия 39-40","Исаия 41-42","Исаия 43-44","Исаия 45-46","Исаия 47-48","Исаия 49-50","Исаия 51-52","Исаия 53-54","Исаия 55-56","Исаия 57-58","Исаия 59-60","Исаия 61-62","Исаия 63-64","Исаия 65-66","Иеремия 1-2","Иеремия 3-4","Иеремия 5-6","Иеремия 7-8","Иеремия 9-10","Иеремия 11-12","Иеремия 13-14","Иеремия 15-16","Иеремия 17-18","Иеремия 19-20","Иеремия 21-22","Иеремия 23-24","Иеремия 25-26","Иеремия 27-28","Иеремия 29-30","Иеремия 31-32","Иеремия 33-34","Иеремия 35-36","Иеремия 37-38","Иеремия 39-40","Иеремия 41-42","Иеремия 43-44","Иеремия 45-46","Иеремия 47-48","Иеремия 49-50","Иеремия 51-52","Плач Иеремии 1-2","Плач Иеремии 3-5","Иезекииль 1-2","Иезекииль 3-4","Иезекииль 5-6","Иезекииль 7-8","Иезекииль 9-10","Иезекииль 11-12","Иезекииль 13-14","Иезекииль 15-16","Иезекииль 17-18","Иезекииль 19-20","Иезекииль 21-22","Иезекииль 23-24","Иезекииль 25-26","Иезекииль 27-28","Иезекииль 29-30","Иезекииль 31-32","Иезекииль 33-34","Иезекииль 35-36","Иезекииль 37-38","Иезекииль 39-40","Иезекииль 41-42","Иезекииль 43-44","Иезекииль 45-46","Иезекииль 47-48","Даниил 1-2","Даниил 3-4","Даниил 5-6","Даниил 7-8","Даниил 9-10","Даниил 11-12","Осия 1-2","Осия 3-4","Осия 5-6","Осия 7-8","Осия 9-10","Осия 11-12","Осия 13-14","Иоиль 1-3","Амос 1-2","Амос 3-4","Амос 5-6","Амос 7-9","Авдий 1","Иона 1-2","Иона 3-4","Михей 1-2","Михей 3-4","Михей 5-7","Наум 1-3","Аввакум 1-3","Софония 1-3","Аггей 1-2","Захария 1-2","Захария 3-4","Захария 5-6","Захария 7-8","Захария 9-10","Захария 11-12","Захария 13-14","Малахия 1-2","Малахия 3-4","Матфей 1-2","Матфей 3-4","Матфей 5-6","Матфей 7-8","Матфей 9-10","Матфей 11-12","Матфей 13-14","Матфей 15-16","Матфей 17-18","Матфей 19-20","Матфей 21-22","Матфей 23-24","Матфей 25-26","Матфей 27-28","Марк 1-2","Марк 3-4","Марк 5-6","Марк 7-8","Марк 9-10","Марк 11-12","Марк 13-14","Марк 15-16","Лука 1-2","Лука 3-4","Лука 5-6","Лука 7-8","Лука 9-10","Лука 11-12","Лука 13-14","Лука 15-16","Лука 17-18","Лука 19-20","Лука 21-22","Лука 23-24","Иоанн 1-2","Иоанн 3-4","Иоанн 5-6","Иоанн 7-8","Иоанн 9-10","Иоанн 11-12","Иоанн 13-14","Иоанн 15-16","Иоанн 17-18","Иоанн 19-21","Деяния 1-2","Деяния 3-4","Деяния 5-6","Деяния 7-8","Деяния 9-10","Деяния 11-12","Деяния 13-14","Деяния 15-16","Деяния 17-18","Деяния 19-20","Деяния 21-22","Деяния 23-24","Деяния 25-26","Деяния 27-28","Римлянам 1-2","Римлянам 3-4","Римлянам 5-6","Римлянам 7-8","Римлянам 9-10","Римлянам 11-12","Римлянам 13-14","Римлянам 15-16","1 Коринфянам 1-2","1 Коринфянам 3-4","1 Коринфянам 5-6","1 Коринфянам 7-8","1 Коринфянам 9-10","1 Коринфянам 11-12","1 Коринфянам 13-14","1 Коринфянам 15-16","2 Коринфянам 1-2","2 Коринфянам 3-4","2 Коринфянам 5-6","2 Коринфянам 7-8","2 Коринфянам 9-10","2 Коринфянам 11-13","Галатам 1-2","Галатам 3-4","Галатам 5-6","Ефесянам 1-2","Ефесянам 3-4","Ефесянам 5-6","Филиппийцам 1-2","Филиппийцам 3-4","Колоссянам 1-2","Колоссянам 3-4","1 Фессалоникийцам 1-2","1 Фессалоникийцам 3-5","2 Фессалоникийцам 1-3","1 Тимофею 1-2","1 Тимофею 3-4","1 Тимофею 5-6","2 Тимофею 1-2","2 Тимофею 3-4","Титу 1-3","Филимону 1","Евреям 1-2","Евреям 3-4","Евреям 5-6","Евреям 7-8","Евреям 9-10","Евреям 11-13","Иакова 1-2","Иакова 3-5","1 Петра 1-2","1 Петра 3-5","2 Петра 1-3","1 Иоанна 1-2","1 Иоанна 3-5","2 Иоанна, 3 Иоанна","Иуды 1","Откровение 1-2","Откровение 3-4","Откровение 5-6","Откровение 7-8","Откровение 9-10","Откровение 11-12","Откровение 13-14","Откровение 15-16","Откровение 17-18","Откровение 19-20","Откровение 21-22"];

// Получение ответов (для личной проверки) и списка всех непустых вопросов (для общей вкладки «💬»)
function doGet(e) {
  try {
    var sheet = SpreadsheetApp.getActiveSpreadsheet().getActiveSheet();
    var rows = sheet.getDataRange().getValues();
    var answers = [];
    var allQuestions = [];

    for (var i = 1; i < rows.length; i++) {
      var row = rows[i];
      var dayRaw = String(row[1] || "").replace(/\D+/g, "");
      var dayId = parseInt(dayRaw, 10);
      var reading = String(row[2] || "").trim();
      var name = String(row[3] || "").trim();
      var question = String(row[4] || "").trim();
      var answer = String(row[5] || "").trim();
      var date = String(row[0] || "").trim();

      // Пропускаем случайные пустые строки (без текста вопроса или без букв/цифр)
      var isValidQuestion = question.length >= 2 && /[а-яёa-z0-9]/i.test(question);
      if (!dayId || !isValidQuestion) {
        continue;
      }

      allQuestions.push({
        dayId: dayId,
        reading: reading,
        question: question,
        answer: answer,
        date: date
      });

      if (answer) {
        answers.push({
          dayId: dayId,
          reading: reading,
          name: name,
          question: question,
          answer: answer,
          date: date
        });
      }
    }

    return ContentService
      .createTextOutput(JSON.stringify({
        status: "success",
        answers: answers,
        allQuestions: allQuestions
      }))
      .setMimeType(ContentService.MimeType.JSON);
  } catch (err) {
    return ContentService
      .createTextOutput(JSON.stringify({ status: "error", message: err.toString() }))
      .setMimeType(ContentService.MimeType.JSON);
  }
}

// Приём новых вопросов с сайта и регистрация выбранного времени уведомлений (HH:MM UTC)
function doPost(e) {
  try {
    var data = JSON.parse(e.postData.contents);

    // Регистрация точного времени уведомлений (часы и минуты) без записи в таблицу вопросов
    if (data && data.action === "sync_reminder_slot") {
      var utcTime = String(data.utcTime || "").trim();
      if (/^\d{2}:\d{2}$/.test(utcTime)) {
        registerReminderSlot_(utcTime);
      }
      return ContentService
        .createTextOutput(JSON.stringify({ status: "success" }))
        .setMimeType(ContentService.MimeType.JSON);
    }

    // Не записываем пустые или случайные односимвольные строки в таблицу
    var questionText = String(data.question || "").trim();
    if (questionText.length < 2 || !/[а-яёa-z0-9]/i.test(questionText)) {
      return ContentService
        .createTextOutput(JSON.stringify({ status: "ignored", reason: "empty_question" }))
        .setMimeType(ContentService.MimeType.JSON);
    }

    var sheet = SpreadsheetApp.getActiveSpreadsheet().getActiveSheet();
    sheet.appendRow([
      data.timestamp || new Date().toLocaleString("ru-RU"),
      data.dayId || "",
      data.reading || "",
      data.name || "Анонимно",
      questionText,
      ""
    ]);

    return ContentService
      .createTextOutput(JSON.stringify({ status: "success" }))
      .setMimeType(ContentService.MimeType.JSON);
  } catch (err) {
    return ContentService
      .createTextOutput(JSON.stringify({ status: "error", message: err.toString() }))
      .setMimeType(ContentService.MimeType.JSON);
  }
}

function getActiveReminderSlots_() {
  var props = PropertiesService.getScriptProperties();
  var defaultSlot = DEFAULT_UTC_HOUR + ":00";
  var raw = props.getProperty("ACTIVE_REMINDER_SLOTS");
  var slots = [];
  if (raw) {
    try {
      slots = JSON.parse(raw);
    } catch (e) {
      slots = [];
    }
  }
  if (!Array.isArray(slots)) slots = [];
  if (slots.indexOf(defaultSlot) === -1) {
    slots.push(defaultSlot);
  }
  return slots;
}

function registerReminderSlot_(utcTime) {
  var lock = LockService.getScriptLock();
  lock.waitLock(5000);
  try {
    var slots = getActiveReminderSlots_();
    if (slots.indexOf(utcTime) === -1) {
      if (slots.length >= 250) {
        slots.shift();
      }
      slots.push(utcTime);
      PropertiesService.getScriptProperties().setProperty("ACTIVE_REMINDER_SLOTS", JSON.stringify(slots));
    }
  } finally {
    lock.releaseLock();
  }
}

// Расчёт дня плана (1..549) по дате в часовом поясе Самары (UTC+4)
function getPlanDayIdForDate_(dateObj) {
  var targetDate = dateObj || new Date();
  var samaraStr = Utilities.formatDate(targetDate, "GMT+4", "yyyy-MM-dd");
  var partsNow = samaraStr.split("-");
  var partsStart = PLAN_START_DATE.split("-");

  var msNow = Date.UTC(Number(partsNow[0]), Number(partsNow[1]) - 1, Number(partsNow[2]));
  var msStart = Date.UTC(Number(partsStart[0]), Number(partsStart[1]) - 1, Number(partsStart[2]));
  var diffDays = Math.floor((msNow - msStart) / 86400000) + 1;

  if (diffDays < 1) return 1;
  if (diffDays > PLAN_READINGS.length) return PLAN_READINGS.length;
  return diffDays;
}

function getCurrentPlanDayId_() {
  return getPlanDayIdForDate_(new Date());
}

// Получение ключа авторизации OneSignal
function getOneSignalAuthHeader_() {
  var key = (ONESIGNAL_REST_API_KEY || "").trim();
  if (!key || key === "ВСТАВЬТЕ_СЮДА_REST_API_KEY") {
    key = PropertiesService.getScriptProperties().getProperty("ONESIGNAL_REST_API_KEY") || "";
  }
  if (!key) {
    throw new Error("Не указан ONESIGNAL_REST_API_KEY! Вставьте ключ из OneSignal -> Settings -> Keys & IDs.");
  }
  return key.indexOf("os_v2_") === 0 ? "Key " + key : "Basic " + key;
}

// Отправка запроса в OneSignal REST API
function callOneSignalApi_(payload) {
  var authHeader = getOneSignalAuthHeader_();
  var response = UrlFetchApp.fetch("https://api.onesignal.com/notifications?c=push", {
    method: "post",
    contentType: "application/json; charset=utf-8",
    headers: {
      "Authorization": authHeader
    },
    payload: JSON.stringify(payload),
    muteHttpExceptions: true
  });

  var code = response.getResponseCode();
  var body = response.getContentText();
  Logger.log("OneSignal response (" + code + "): " + body);
  if (code < 200 || code >= 300) {
    throw new Error("OneSignal API error " + code + ": " + body);
  }
  return JSON.parse(body);
}

// Основная функция авто-рассылки с точностью до минуты (запускается триггером каждые 15 минут)
function sendHourlyBibleReminders() {
  var now = new Date();
  var nowMs = now.getTime();
  var props = PropertiesService.getScriptProperties();

  var sentMap = {};
  var rawSent = props.getProperty("SENT_SLOTS_BY_DATE");
  if (rawSent) {
    try {
      sentMap = JSON.parse(rawSent) || {};
    } catch (e) {
      sentMap = {};
    }
  }

  // Оставляем историю отправок только за вчера, сегодня и завтра (UTC)
  var todayUtcStr = Utilities.formatDate(now, "UTC", "yyyy-MM-dd");
  var tomorrowUtcStr = Utilities.formatDate(new Date(nowMs + 86400000), "UTC", "yyyy-MM-dd");
  var yesterdayUtcStr = Utilities.formatDate(new Date(nowMs - 86400000), "UTC", "yyyy-MM-dd");
  var cleanSentMap = {};
  if (sentMap[yesterdayUtcStr]) cleanSentMap[yesterdayUtcStr] = sentMap[yesterdayUtcStr];
  if (sentMap[todayUtcStr]) cleanSentMap[todayUtcStr] = sentMap[todayUtcStr];
  if (sentMap[tomorrowUtcStr]) cleanSentMap[tomorrowUtcStr] = sentMap[tomorrowUtcStr];

  var slots = getActiveReminderSlots_();
  var datesToCheck = [todayUtcStr, tomorrowUtcStr];
  var defaultSlot = DEFAULT_UTC_HOUR + ":00";
  var updated = false;

  for (var d = 0; d < datesToCheck.length; d++) {
    var dateStr = datesToCheck[d];
    var dateParts = dateStr.split("-");
    var yr = Number(dateParts[0]);
    var mo = Number(dateParts[1]) - 1;
    var dy = Number(dateParts[2]);
    if (!cleanSentMap[dateStr]) cleanSentMap[dateStr] = [];

    for (var s = 0; s < slots.length; s++) {
      var slot = slots[s];
      if (!/^\d{2}:\d{2}$/.test(slot)) continue;
      if (cleanSentMap[dateStr].indexOf(slot) !== -1) continue;

      var hm = slot.split(":");
      var slotMs = Date.UTC(yr, mo, dy, Number(hm[0]), Number(hm[1]), 0);
      var diffMinutes = (slotMs - nowMs) / 60000;

      // Планируем слоты на ближайшие 30 минут вперёд (или догоняем в пределах 10 минут)
      if (diffMinutes >= -10 && diffMinutes <= 30) {
        var slotDateObj = new Date(slotMs);
        var dayId = getPlanDayIdForDate_(slotDateObj);
        var passage = PLAN_READINGS[dayId - 1] || ("День " + dayId);

        var filters = [
          { field: "tag", key: "reminder_utc_time", relation: "=", value: slot }
        ];

        // Для 08:00 по Самаре (04:00 UTC) поддерживаем старые подписки без тега минут
        if (slot === defaultSlot) {
          filters.push({ operator: "OR" });
          filters.push({ field: "tag", key: "reminder_utc_time", relation: "not_exists" });
          filters.push({ field: "tag", key: "reminder_utc_hour", relation: "=", value: DEFAULT_UTC_HOUR });
          filters.push({ operator: "OR" });
          filters.push({ field: "tag", key: "reminder_utc_time", relation: "not_exists" });
          filters.push({ field: "tag", key: "reminder_utc_hour", relation: "not_exists" });
        }

        var title = "📖 День " + dayId + ": " + passage;
        var message = "Время для чтения Библии! Откройте сегодняшний отрывок.";
        var payload = {
          app_id: ONESIGNAL_APP_ID,
          target_channel: "push",
          headings: { en: title, ru: title },
          contents: { en: message, ru: message },
          url: SITE_URL,
          filters: filters
        };

        if (slotMs > nowMs + 5000) {
          payload.send_after = slotDateObj.toISOString();
        }

        callOneSignalApi_(payload);
        cleanSentMap[dateStr].push(slot);
        updated = true;
      }
    }
  }

  if (updated || rawSent !== JSON.stringify(cleanSentMap)) {
    props.setProperty("SENT_SLOTS_BY_DATE", JSON.stringify(cleanSentMap));
  }
}

// Запустите эту функцию ОДИН РАЗ (кнопка «Выполнить»), чтобы включить авто-рассылку
function setupReminderTrigger() {
  var triggers = ScriptApp.getProjectTriggers();
  for (var i = 0; i < triggers.length; i++) {
    if (triggers[i].getHandlerFunction() === "sendHourlyBibleReminders") {
      ScriptApp.deleteTrigger(triggers[i]);
    }
  }
  ScriptApp.newTrigger("sendHourlyBibleReminders")
    .timeBased()
    .everyMinutes(15)
    .create();
  Logger.log("Триггер sendHourlyBibleReminders успешно установлен (каждые 15 минут)!");
}

// Тест: запустите эту функцию вручную, чтобы сразу получить Push на все подписанные устройства
function sendTestReminderNow() {
  var dayId = getCurrentPlanDayId_();
  var passage = PLAN_READINGS[dayId - 1] || ("День " + dayId);
  var title = "📖 День " + dayId + ": " + passage;
  var message = "Тестовое уведомление: время для чтения Библии!";

  callOneSignalApi_({
    app_id: ONESIGNAL_APP_ID,
    target_channel: "push",
    headings: { en: title, ru: title },
    contents: { en: message, ru: message },
    url: SITE_URL,
    included_segments: ["Subscribed Users"]
  });
}
