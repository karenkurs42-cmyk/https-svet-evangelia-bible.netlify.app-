# Инструкция: Как подключить Google Таблицу для приёма вопросов и публикации ответов

Прихожане смогут отправлять свои вопросы прямо с сайта (анонимно или с именем), они моментально попадают в вашу закрытую Google Таблицу, а когда вы впишете в неё ответ — сайт автоматически покажет его читателю со статусом **«🟢 Ответ готов»**!

---

### Шаг 1. Настройка колонок в Google Таблице
В первой строке вашей таблицы сделайте 6 колонок:
* **A1:** Дата и время
* **B1:** День плана
* **C1:** Отрывок
* **D1:** Имя (или Анонимно)
* **E1:** Текст вопроса
* **F1:** Ответ *(сюда вы или служитель вписываете текст ответа)*

---

### Шаг 2. Обновите код в Google Apps Script
1. В верхнем меню таблицы нажмите: **Расширения** (Extensions) → **Apps Script**.
2. Замените код скрипта на следующий:

```javascript
// Получение ответов на сайт (считывает заполненную колонку F "Ответ")
function doGet(e) {
  try {
    var sheet = SpreadsheetApp.getActiveSpreadsheet().getActiveSheet();
    var rows = sheet.getDataRange().getValues();
    var answers = [];
    
    // Пропускаем строку заголовков (начинаем с i = 1)
    for (var i = 1; i < rows.length; i++) {
      var row = rows[i];
      var dayRaw = String(row[1] || "").replace(/\D+/g, "");
      var dayId = parseInt(dayRaw, 10);
      var question = String(row[4] || "").trim();
      var answer = String(row[5] || "").trim(); // Колонка F (индекс 5)
      
      if (dayId && answer) {
        answers.push({
          dayId: dayId,
          reading: String(row[2] || "").trim(),
          name: String(row[3] || "").trim(),
          question: question,
          answer: answer,
          date: String(row[0] || "").trim()
        });
      }
    }
    
    return ContentService
      .createTextOutput(JSON.stringify({ status: "success", answers: answers }))
      .setMimeType(ContentService.MimeType.JSON);
  } catch (err) {
    return ContentService
      .createTextOutput(JSON.stringify({ status: "error", message: err.toString() }))
      .setMimeType(ContentService.MimeType.JSON);
  }
}

// Приём новых вопросов с сайта
function doPost(e) {
  try {
    var sheet = SpreadsheetApp.getActiveSpreadsheet().getActiveSheet();
    var data = JSON.parse(e.postData.contents);
    
    sheet.appendRow([
      data.timestamp || new Date().toLocaleString("ru-RU"),
      data.dayId || "",
      data.reading || "",
      data.name || "Анонимно",
      data.question || "",
      "" // Колонка F: пустая ячейка для вашего будущего ответа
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
```

3. Нажмите значок **Сохранить** (дискета 💾).

---

### Шаг 3. Опубликуйте новую версию
1. В правом верхнем углу нажмите **Развернуть** (Deploy) → **Управление развертываниями** (Manage deployments).
2. Нажмите на значок **карандаша ✏️** (Редактировать).
3. В строке **Версия** (Version) выберите: **Новая версия** (New version).
4. Нажмите **Развернуть** (Deploy).

---

### Как это теперь работает:
1. Вопрос прихожанина появляется в таблице в строке с колонками A–E.
2. Вы вписываете свой ответ в **Колонку F**.
3. Сайт автоматически считывает его, меняет статус на **«🟢 Ответ готов»** и отображает прихожанину!
