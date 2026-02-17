# Ключевые решения (DECISIONS)

## 1. Стек технологий

- **Backend: Node.js + Express** — быстрая разработка, один язык с фронтом, богатая экосистема.
- **Frontend: React + Vite** — компонентный UI, Vite даёт быстрый dev-сервер и сборку.
- **БД: PostgreSQL** — надёжная работа при параллельных операциях, ACID, блокировки на уровне строк (SELECT FOR UPDATE), подходит для продакшена.
- **Авторизация: JWT** — без состояния на сервере, удобно для SPA и масштабирования.

## 2. Схема БД и индексы

- Таблица **requests**: поля client_name, phone, address, problem_text (NOT NULL), status (enum), assigned_to (FK на users), version (для оптимистичной блокировки), created_at/updated_at.
- Таблица **users**: login (UNIQUE), password_hash, role (dispatcher | master).
- Индексы: `requests(status)`, `requests(assigned_to)`, `requests(created_at DESC)` — для фильтрации и списков. `users(login)` — для входа.

## 3. Механизм авторизации

- JWT в заголовке `Authorization: Bearer <token>`. В payload: userId, role.
- Middleware: requireAuth (проверка токена), requireRole('dispatcher' | 'master'). Список заявок: диспетчер видит все, мастер — только с assigned_to = userId.

## 4. Обработка параллельных запросов (take)

- В транзакции: `SELECT ... FOR UPDATE` по id заявки, проверка status = 'assigned' и assigned_to = текущий мастер. Затем `UPDATE ... SET status = 'in_progress', version = version + 1` в той же транзакции.
- Если условие не выполняется (заявка уже взята или не назначена этому мастеру) — откат и ответ **409 Conflict**. Иначе — commit и 200 OK.
- Так гарантируется, что только один из параллельных take получит успех.

## 5. Структура проекта (слои, сервисы)

- **Backend**: маршруты (routes) только парсят запрос/ответ и вызывают сервисы; сервисы (services) содержат бизнес-логику и работу с БД; слой БД (db/client.js, migrations, seeds) изолирован.
- **Frontend**: страницы (pages), переиспользуемые компоненты (Layout), контексты (Auth, Notification), api-клиент (api/client.js) — один слой для вызовов backend.

## 6. Публичное создание заявки

- POST /api/requests не требует авторизации: клиент может подать заявку без входа. Остальные операции (список, назначение, отмена, take, done) — только для авторизованных пользователей с нужной ролью.

## 7. Дополнительная таблица request_events (audit log)

- Поля: request_id, action (created | assigned | taken | done | canceled), performed_by (users.id, NULL для created), created_at, details (JSONB для доп. данных, например masterId при assign).
- Запись в лог выполняется в route после успешного ответа сервиса; сбой записи не влияет на ответ клиенту. Так не меняется контракт сервисов и не ломается текущий функционал.
- Структура лога выбрана для простоты запросов «история по заявке» и возможности расширения (details) без новых миграций.

## 8. Сообщения об ошибках в UI

- Бэкенд возвращает в JSON поле message; фронт при ошибке запроса получает status и message.
- На фронте утилита getErrorMessage(status, serverMessage): при наличии осмысленного serverMessage показывается он, иначе — фиксированный текст по коду (400 → «Проверьте поля», 401 → «Авторизуйтесь», 403 → «Нет прав», 404 → «Заявка не найдена», 409 → «Заявка уже взята другим мастером»). Так пользователь видит единообразные и понятные формулировки без технических деталей.
