# Структура проекта (слои, сервисы)

Рекомендуемая структура backend и принцип взаимодействия слоёв.

## Директории backend

```
backend/
  src/
    index.js           # точка входа, подключение маршрутов и middleware
    routes/            # маршрутизация: привязка HTTP к обработчикам
    services/          # бизнес-логика (работа с заявками, транзакции)
    middleware/        # авторизация, валидация, обработка ошибок
    utils/             # вспомогательные функции (например, audit log)
    db/                # клиент БД, миграции, сиды
  migrations/
  ...
```

В текущем проекте слой **repositories** (чистая работа с БД) не выделен: запросы к БД выполняются внутри **services**. При росте проекта можно вынести в `repositories/requests.js` методы вида `insertRequest`, `updateRequestStatus` и вызывать их из сервисов.

**Модели (схемы БД)** заданы SQL-миграциями; отдельная папка `models/` с ORM не используется.

## Ответственность слоёв

| Слой | Ответственность | Примеры |
|------|-----------------|---------|
| **routes** | Парсинг запроса (body, params, query), проверка прав (через middleware), вызов сервиса, формирование ответа и кода HTTP. Запись в audit log после успешного действия. | `routes/requests.js`, `routes/auth.js` |
| **services** | Бизнес-логика: правила переходов статусов, транзакции, блокировки. Обращение к БД (query/pool). Не знают о HTTP. | `services/requests.js` — createRequest, assignRequest, takeRequest, doneRequest, cancelRequest |
| **middleware** | Проверка JWT, роли, загрузка пользователя в req. Обработчик ошибок (errorHandler). | `middleware/auth.js`, `middleware/errorHandler.js` |
| **utils** | Общие функции без доступа к запросу: например, запись события в request_events. | `utils/events.js` — logRequestEvent |
| **db** | Подключение к БД, миграции, сиды. | `db/client.js`, `db/migrate.js`, `db/seed.js` |

## Взаимодействие

- **Контроллер (route)** получает запрос → при необходимости вызывает **middleware** (auth, role) → вызывает **сервис** с параметрами (id, masterId, userId и т.д.) → сервис выполняет логику и обращается к **БД** → возвращает результат в route → route при успехе может вызвать **utils/events** и отправить ответ клиенту.
- Сервис не обращается к другим сервисам и не знает про HTTP; route не содержит бизнес-логики.

## Пример сервиса (фрагмент)

```javascript
// services/requests.js — фрагмент takeRequest
export async function takeRequest(id, masterId) {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    // 1. Заблокировать строку заявки
    const { rows: current } = await client.query(
      'SELECT id, version, status, assigned_to FROM requests WHERE id = $1 FOR UPDATE',
      [id]
    );
    if (!current.length) {
      await client.query('ROLLBACK');
      return { result: null, code: 404 };
    }
    const row = current[0];
    // 2. Проверить допустимость перехода: только assigned и назначена этому мастеру
    if (row.status !== 'assigned' || row.assigned_to !== masterId) {
      await client.query('ROLLBACK');
      return { result: null, code: 409 };
    }
    // 3. Обновить статус и версию
    const { rows: updated } = await client.query(`
      UPDATE requests
      SET status = 'in_progress', version = version + 1, updated_at = NOW()
      WHERE id = $1 AND version = $2
      RETURNING ...
    `, [id, row.version]);
    await client.query('COMMIT');
    return { result: updated[0] || null, code: updated.length ? 200 : 409 };
  } catch (e) {
    await client.query('ROLLBACK');
    throw e;
  } finally {
    client.release();
  }
}
```

Route затем по $\mathrm{code}$ возвращает 200 или 409 и при успехе вызывает `logRequestEvent(id, 'taken', req.userId, {})`.
