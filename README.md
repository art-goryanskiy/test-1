# Заявки в ремонтную службу

Веб-приложение для приёма и обработки заявок: две роли (диспетчер, мастер), CRUD заявок, защита от гонок при «взятии в работу».

## Как запустить проект

### Через Docker

```bash
cp .env.example .env
# При необходимости отредактируйте .env (JWT_SECRET и т.д.)
docker compose up --build
```

- Backend: http://localhost:3000  
- Frontend: http://localhost:5173  
- PostgreSQL: localhost:5432 (repair_user / repair_pass / repair_db)

После первого запуска выполните сиды (пользователи и тестовые заявки):

```bash
docker compose exec backend node src/db/seed.js
```

### Вручную (без Docker)

1. Установите PostgreSQL, создайте БД и пользователя (или используйте строку из `.env.example`).
2. Backend:
   ```bash
   cd backend
   cp ../.env.example ../.env
   npm install
   node src/db/migrate.js
   node src/db/seed.js
   npm run dev
   ```
3. Frontend (в другом терминале):
   ```bash
   cd frontend
   npm install
   npm run dev
   ```
4. Откройте http://localhost:5173.

## Тестовые пользователи и роли

| Логин      | Пароль       | Роль       |
|-----------|--------------|------------|
| dispatcher | dispatcher123 | диспетчер |
| master1    | master123     | мастер    |
| master2    | master123     | мастер    |

Диспетчер: просмотр всех заявок, фильтр по статусу, назначение мастера, отмена заявки.  
Мастер: просмотр назначенных себе заявок, «Взять в работу», «Завершить».

## Как проверить «гонку» (параллельный take)

Один из двух одновременных запросов «взять в работу» должен вернуть **409 Conflict**, второй — **200 OK**.

### Скрипт (нужен `curl` и `jq`)

```bash
chmod +x scripts/race_test.sh
./scripts/race_test.sh
```

С опциями (URL, id заявки, токен мастера, число параллельных запросов):

```bash
./scripts/race_test.sh --url http://localhost:3000 --request-id 1 --token "<JWT>" --concurrent 5
```

При успехе в выводе: `OK: One 200, … x 409 (race handled correctly)`.

### Вручную (два терминала)

1. Войти как master1, получить токен:  
   `POST /api/auth/login` с `{"login":"master1","password":"master123"}`.
2. Создать заявку: `POST /api/requests` с полями clientName, phone, address, problemText.
3. Назначить мастера (под токеном диспетчера):  
   `PATCH /api/requests/:id/assign` с `{"masterId": 2}`.
4. Одновременно отправить два запроса с токеном master1:  
   `PATCH /api/requests/:id/take`.  
   Ожидание: один ответ 200, один 409.

## Список эндпоинтов

| Метод | Путь | Описание | Авторизация |
|-------|------|----------|-------------|
| POST | /api/auth/login | Вход (login, password) | — |
| POST | /api/requests | Создать заявку | — |
| GET | /api/requests | Список заявок (диспетчер: все; мастер: свои) | Bearer |
| PATCH | /api/requests/:id/assign | Назначить мастера (body: masterId) | Диспетчер |
| PATCH | /api/requests/:id/cancel | Отменить заявку | Диспетчер |
| PATCH | /api/requests/:id/take | Взять в работу (при конфликте 409) | Мастер |
| PATCH | /api/requests/:id/done | Завершить заявку | Мастер |

Подробные примеры запросов/ответов — в документации API в репозитории (или в DECISIONS.md).

## Тесты

```bash
cd backend
npm install
# Убедитесь, что DATABASE_URL указывает на тестовую БД
node src/db/migrate.js
node src/db/seed.js
npm test
```

Включают: создание заявки и проверка записи в БД; два параллельных take с ожиданием одного 200 и одного 409.

## Дополнительные фичи

- **История действий по заявке (audit log):** таблица `request_events` (action: created, assigned, taken, done, canceled; поле details в JSON). Запись после каждого успешного изменения заявки. См. `docs/FEATURES.md`.
- **Сообщения об ошибках в UI:** по коду ответа (400, 401, 403, 404, 409) показываются понятные пользователю тексты; при наличии серверного `message` он используется.
- **Структура проекта:** описание слоёв (routes, services, middleware, utils, db) — `docs/ARCHITECTURE.md`.
- **Скрипт race_test.sh:** параметры `--url`, `--request-id`, `--token`, `--concurrent N`; вывод статистики 200/409.
- **Деплой:** VPS с Docker; Heroku (вариант B: одно приложение — фронт отдаётся бэкендом, деплой из корня: `git push heroku main`); чек-лист — `docs/DEPLOYMENT.md`.
