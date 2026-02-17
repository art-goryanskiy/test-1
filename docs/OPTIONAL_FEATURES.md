# Дополнительные фичи (опционально)

## 1. История действий по заявке (request_events)

Таблица уже создана в миграции `001_initial.sql`:

- **Поля:** request_id, action (assign | cancel | take | done), performed_by (user id), created_at.
- **Реализация:** В сервисе при каждом изменении статуса заявки выполнять INSERT в request_events. На фронте можно добавить страницу или модальное окно «История заявки» с запросом GET /api/requests/:id/events (эндпоинт нужно добавить), вывод списка событий по времени.

## 2. Обработка ошибок в UI

Реализовано через контекст `NotificationContext`: метод `show(message, type)`, где type = 'success' | 'error'. Компонент отображает фиксированный блок (position: fixed, top/right) с классом `notification error` или `notification success`, текст сообщения, автоскрытие через 4 секунды. При вызове API в catch вызывается `show(err.message, 'error')`.

## 3. Скрипт race_test.sh

Скрипт `scripts/race_test.sh` автоматизирует проверку параллельных take:

- Логин как master1, получение JWT.
- Создание заявки (POST /api/requests).
- Назначение мастера (PATCH assign с токеном диспетчера — в текущей версии скрипт использует одного мастера; для полной проверки можно сначала залогиниться как диспетчер, назначить заявку, затем отправить два take с токеном мастера).
- Два одновременных PATCH /api/requests/:id/take в фоне (&).
- Проверка: один ответ 200, один 409. При успехе — exit 0, иначе — exit 1.

Запуск: `./scripts/race_test.sh` (нужны curl и jq). Переменные: BASE_URL, LOGIN, PASS.
