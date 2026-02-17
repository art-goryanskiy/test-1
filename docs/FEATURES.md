# Дополнительные фичи — реализация и инструкции

Детали по пяти улучшениям: audit log, сообщения об ошибках в UI, структура проекта, скрипт race_test, деплой.

---

## 1. История действий по заявке (audit log / request_events)

### Структура таблицы

| Поле        | Тип         | Описание |
|------------|-------------|----------|
| id         | SERIAL      | Первичный ключ |
| request_id | INTEGER     | Ссылка на requests(id), ON DELETE CASCADE |
| action     | VARCHAR(64) | created \| assigned \| taken \| done \| canceled |
| performed_by | INTEGER   | users.id (NULL для created — клиент) |
| created_at | TIMESTAMPTZ | Момент события (timestamp) |
| details    | JSONB       | Доп. данные, например $\{\texttt{masterId}: 2\}$ при assign |

### Миграция

Таблица `request_events` создаётся в `001_initial.sql`; колонка `details` добавляется в `002_request_events_details.sql`:

```sql
-- backend/migrations/002_request_events_details.sql
ALTER TABLE request_events
  ADD COLUMN IF NOT EXISTS details JSONB DEFAULT '{}';
```

### Где писать в лог

| Эндпоинт | Действие | performedBy | details |
|----------|----------|-------------|---------|
| POST /api/requests | created | null | {} |
| PATCH …/assign | assigned | req.userId (диспетчер) | { masterId } |
| PATCH …/cancel | canceled | req.userId | {} |
| PATCH …/take (успех) | taken | req.userId (мастер) | {} |
| PATCH …/done | done | req.userId | {} |

Запись выполняется **после** успешного ответа сервиса, в маршруте (route). Ошибку записи лога не пробрасываем клиенту (`.catch(() => {})`).

### Пример кода (бэкенд)

**Утилита записи события** — `backend/src/utils/events.js`:

```javascript
import { query } from '../db/client.js';

export async function logRequestEvent(requestId, action, performedBy = null, details = {}) {
  await query(
    `INSERT INTO request_events (request_id, action, performed_by, details)
     VALUES ($1, $2, $3, $4)`,
    [requestId, action, performedBy, JSON.stringify(details)]
  );
}
```

В route после успешного ответа сервиса:

```javascript
const request = await requestsService.assignRequest(id, masterId);
if (!request) { return res.status(400).json({...}); }
await logRequestEvent(id, 'assigned', req.userId, { masterId }).catch(() => {});
res.status(200).json(request);
```

---

## 2. Сообщения об ошибках в UI

### Соответствие кодов и текстов

| HTTP | Пользовательское сообщение |
|------|----------------------------|
| 400 | Проверьте заполненные поля и повторите попытку. |
| 401 | Авторизуйтесь, чтобы продолжить. |
| 403 | У вас нет прав для этого действия. |
| 404 | Заявка не найдена. |
| 409 | Заявка уже взята другим мастером. |
| 500 | Ошибка сервера. Попробуйте позже. |

Передача от бэкенда: в JSON-ответе поле $\mathrm{message}$ (и при необходимости $\mathrm{error}$). Фронт читает $\mathrm{res.body.message}$ и при наличии использует его, иначе — текст по коду статуса.

### Механизм на фронте

- API-клиент при $\mathrm{!res.ok}$ создаёт `Error` с `err.message = data.message` и `err.status = res.status`.
- Утилита `getErrorMessage(status, serverMessage)`: если есть осмысленный $\mathrm{serverMessage}$, возвращает его; иначе — текст из таблицы по $\mathrm{status}$.
- В обработчике запроса: `show(getErrorMessage(err.status, err.message), 'error')`.

Файл: `frontend/src/utils/errorMessages.js` — объект $\mathrm{STATUS\_MESSAGES}$ и функция $\mathrm{getErrorMessage}$.

### Где показывать

- **Всплывающие тосты:** глобальные ошибки после вызова API (уже есть `NotificationContext` и компонент с классом $\mathrm{notification\ error}$).
- **Инлайновые сообщения:** при валидации формы (например, «Заполните все поля») — под полями или над формой; при необходимости можно расширить компонент формы.

---

## 3. Аккуратная структура проекта (слои)

Рекомендуемая схема и ответственность:

```
backend/src/
  routes/       # контроллеры: парсинг запроса, вызов сервиса, ответ, вызов logRequestEvent
  services/     # бизнес-логика (переходы статусов, транзакции), обращение к БД
  middleware/   # auth, requireRole, errorHandler
  utils/        # logRequestEvent и прочие хелперы
  db/           # client, migrate, seed
```

Принцип: **route → service → db**; сервис не знает про HTTP. Подробно — в `docs/ARCHITECTURE.md`.

---

## 4. Скрипт race_test.sh

Назначение: отправить $N$ параллельных запросов $\mathrm{PATCH}\,\texttt{/api/requests/:id/take}$, собрать коды ответов и время, вывести статистику (сколько 200, сколько 409).

### Параметры

- `--url` — базовый URL API (по умолчанию $\texttt{http://localhost:3000}$).
- `--request-id` — id заявки в статусе assigned, назначенной мастеру.
- `--token` — JWT мастера.
- `--concurrent` — число параллельных запросов (по умолчанию 2).

Если не переданы $\texttt{--request-id}$ и $\texttt{--token}$, скрипт сам логинится (диспетчер + мастер), создаёт заявку, назначает мастера и затем гоняет take.

### Пример вызова

```bash
./race_test.sh --url http://localhost:3000 --request-id 1 --token "eyJhbGc..." --concurrent 5
```

Или только увеличить число потоков (заявка и токен будут получены автоматически):

```bash
./race_test.sh --concurrent 5
```

### Критерий успеха

Ровно один ответ **200 OK**, остальные **409 Conflict**. Иначе скрипт завершается с кодом 1.

---

## 5. Деплой

Два варианта и чек-лист после деплоя описаны в `docs/DEPLOYMENT.md`:

- **VPS с Docker:** установка Docker/Docker Compose, пример prod-compose, запуск, firewall, HTTPS (Nginx/Caddy).
- **Облако (Render/Heroku):** создание приложения, переменные (DB_URL, JWT_SECRET), деплой через git push и обновление при изменениях.

---

## Интеграция в существующий код

- **Audit log:** не меняя контракт сервисов, в каждом route после успешного вызова сервиса вызывать $\mathrm{logRequestEvent}(\ldots)$. Ошибку записи в лог не пробрасывать пользователю.
- **Ошибки:** централизованный обработчик на бэкенде уже возвращает JSON с $\mathrm{message}$; на фронте единая точка — $\mathrm{getErrorMessage}$ и $\mathrm{show}(\ldots, \texttt{'error'})$ в catch.
- **Тестирование:** после добавления лога — проверить, что при создании заявки, назначении, отмене, take и done в $\mathrm{request\_events}$ появляется соответствующая запись с $\mathrm{action}$ и при необходимости $\mathrm{details}$.
