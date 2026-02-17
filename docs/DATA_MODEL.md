# Модель данных

## Таблица `requests`

| Поле         | Тип           | Ограничения        | Описание |
|-------------|----------------|--------------------|----------|
| id          | SERIAL         | PRIMARY KEY        | Идентификатор |
| client_name | VARCHAR(255)   | NOT NULL            | ФИО клиента |
| phone       | VARCHAR(64)    | NOT NULL            | Телефон |
| address     | VARCHAR(512)   | NOT NULL            | Адрес |
| problem_text| TEXT           | NOT NULL            | Описание проблемы |
| status      | request_status | NOT NULL, DEFAULT 'new' | new \| assigned \| in_progress \| done \| canceled |
| assigned_to | INTEGER        | FK → users(id), NULL | Назначенный мастер |
| version     | INTEGER        | NOT NULL, DEFAULT 1 | Для оптимистичной блокировки |
| created_at  | TIMESTAMPTZ    | DEFAULT NOW()      | Дата создания |
| updated_at  | TIMESTAMPTZ    | DEFAULT NOW()      | Дата обновления |

Тип `request_status` — ENUM: `'new'`, `'assigned'`, `'in_progress'`, `'done'`, `'canceled'`.

Индексы: `status`, `assigned_to`, `created_at DESC`.

## Таблица `users`

| Поле          | Тип           | Ограничения   |
|---------------|----------------|---------------|
| id            | SERIAL         | PRIMARY KEY   |
| login         | VARCHAR(64)    | NOT NULL, UNIQUE |
| password_hash | VARCHAR(255)   | NOT NULL      |
| role          | VARCHAR(32)    | NOT NULL, CHECK (role IN ('dispatcher', 'master')) |
| created_at    | TIMESTAMPTZ    | DEFAULT NOW() |
| updated_at    | TIMESTAMPTZ    | DEFAULT NOW() |

## Таблица `request_events` (опционально)

История действий по заявке.

| Поле       | Тип        | Описание |
|------------|------------|----------|
| id         | SERIAL     | PRIMARY KEY |
| request_id | INTEGER    | FK → requests(id) ON DELETE CASCADE |
| action     | VARCHAR(64)| Тип действия (assign, cancel, take, done) |
| performed_by | INTEGER  | FK → users(id), NULL |
| created_at | TIMESTAMPTZ| Время действия |
