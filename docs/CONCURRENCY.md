# Безопасность параллельных операций (take)

## Цель

При одновременном вызове «Взять в работу» двумя мастерами (или двумя запросами от одного мастера) только один запрос должен успешно перевести заявку в `in_progress`; второй должен получить **409 Conflict**.

## Механизм

1. **Транзакция** — операция выполняется в одной транзакции (BEGIN … COMMIT/ROLLBACK).
2. **Блокировка строки** — `SELECT id, version, status, assigned_to FROM requests WHERE id = $1 FOR UPDATE` блокирует строку заявки до завершения транзакции.
3. **Проверка условий** — в заблокированной строке проверяется: $\mathrm{status} = \texttt{'assigned'}$ и $\mathrm{assigned\_to} = \mathrm{masterId}$. Если нет — ROLLBACK и ответ 409.
4. **Обновление** — `UPDATE requests SET status = 'in_progress', version = version + 1, updated_at = NOW() WHERE id = $1 AND version = $2`. Поле `version` даёт дополнительную защиту (оптимистичная блокировка).
5. **Commit** — при успешном UPDATE транзакция завершается COMMIT, возвращается 200 и обновлённая заявка.

## Пример SQL (логика внутри транзакции)

```sql
BEGIN;
  SELECT id, version, status, assigned_to
  FROM requests WHERE id = $1 FOR UPDATE;
  -- если status != 'assigned' OR assigned_to != $masterId → ROLLBACK; return 409;

  UPDATE requests
  SET status = 'in_progress', version = version + 1, updated_at = NOW()
  WHERE id = $1 AND version = $2;
  -- если row count = 0 → ROLLBACK; return 409;
COMMIT;
-- return 200, updated row
```

## Ответ 409

Когда возвращается 409:

- Заявка уже в статусе `in_progress` (взята другим запросом).
- Заявка не в статусе `assigned` или назначена другому мастеру.
- Версия заявки изменилась (другой процесс уже обновил строку).

В этих случаях клиенту возвращается HTTP 409 и сообщение вида: «Request already taken or not assigned to you».
