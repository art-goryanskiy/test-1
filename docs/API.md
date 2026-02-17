# API — эндпоинты

Базовый URL: `http://localhost:3000` (или через proxy фронта `/api`).

## Авторизация

JWT в заголовке: `Authorization: Bearer <token>`.

---

## POST /api/auth/login

Вход. Тело: `login`, `password`.

**Ответы:** 200 — успех; 400 — нет login/password; 401 — неверные данные.

**Пример запроса:**
```json
{ "login": "dispatcher", "password": "dispatcher123" }
```

**Пример ответа (200):**
```json
{
  "token": "eyJhbGciOiJIUzI1NiIs...",
  "user": { "id": 1, "login": "dispatcher", "role": "dispatcher" }
}
```

---

## POST /api/requests

Создание заявки. Без авторизации.

**Body:** `clientName` (string), `phone` (string), `address` (string), `problemText` (string) — все обязательны.

**Ответы:** 201 — создано; 400 — не все поля.

**Пример запроса:**
```json
{
  "clientName": "Иван Петров",
  "phone": "+7 999 111-22-33",
  "address": "ул. Ленина, 1",
  "problemText": "Не работает кран"
}
```

**Пример ответа (201):**
```json
{
  "id": 1,
  "clientName": "Иван Петров",
  "phone": "+7 999 111-22-33",
  "address": "ул. Ленина, 1",
  "problemText": "Не работает кран",
  "status": "new",
  "assignedTo": null,
  "version": 1,
  "createdAt": "2026-02-17T10:00:00.000Z",
  "updatedAt": "2026-02-17T10:00:00.000Z"
}
```

---

## GET /api/requests

Список заявок. Требует авторизации. Диспетчер — все заявки; мастер — только назначенные ему.

**Query:** `status` (опционально) — фильтр по статусу: new | assigned | in_progress | done | canceled.

**Ответы:** 200 — массив заявок; 401 — не авторизован.

**Пример ответа (200):**
```json
[
  {
    "id": 1,
    "clientName": "Иван Петров",
    "phone": "+7 999 111-22-33",
    "address": "ул. Ленина, 1",
    "problemText": "Не работает кран",
    "status": "new",
    "assignedTo": null,
    "version": 1,
    "createdAt": "2026-02-17T10:00:00.000Z",
    "updatedAt": "2026-02-17T10:00:00.000Z"
  }
]
```

---

## PATCH /api/requests/:id/assign

Назначить мастера. Только диспетчер.

**Body:** `masterId` (number) — id пользователя с ролью master.

**Ответы:** 200 — назначено; 400 — неверный id/masterId или заявка не в статусе new; 403 — не диспетчер; 404 — заявка не найдена.

**Пример запроса:**
```json
{ "masterId": 2 }
```

**Ответ (200):** объект заявки с `status: "assigned"`, `assignedTo: 2`.

---

## PATCH /api/requests/:id/cancel

Отменить заявку. Только диспетчер. Допустимые статусы для отмены: new, assigned.

**Ответы:** 200 — отменено; 400 — заявка не найдена или нельзя отменить; 403 — не диспетчер.

**Ответ (200):** объект заявки с `status: "canceled"`.

---

## PATCH /api/requests/:id/take

Взять заявку в работу. Только мастер; заявка должна быть в статусе assigned и назначена этому мастеру. При параллельных запросах один получает 200, остальные — 409.

**Ответы:** 200 — взято в работу; 409 — заявка уже взята или не назначена вам; 403 — не мастер; 404 — заявка не найдена.

**Ответ (200):** объект заявки с `status: "in_progress"`.

**Ответ (409):**
```json
{
  "error": "Conflict",
  "message": "Request already taken or not assigned to you"
}
```

---

## PATCH /api/requests/:id/done

Завершить заявку. Только мастер; заявка должна быть в статусе in_progress и назначена этому мастеру.

**Ответы:** 200 — завершено; 400 — заявка не найдена или не в работе у вас; 403 — не мастер.

**Ответ (200):** объект заявки с `status: "done"`.
