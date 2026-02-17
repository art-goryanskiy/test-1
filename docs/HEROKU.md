# Heroku: деплой по шагам

Одно приложение: backend + фронт на одном URL. Деплой из **корня** репозитория.

---

## Шаг 1. Установить Heroku CLI

**macOS (Homebrew):**
```bash
brew tap heroku/brew && brew install heroku
```

**Или:** скачать с https://devcenter.heroku.com/articles/heroku-cli

Проверка:
```bash
heroku --version
```

---

## Шаг 2. Войти в Heroku

```bash
heroku login
```

Откроется браузер для входа (или ввод логина/пароля в терминале).

---

## Шаг 3. Инициализировать Git (если ещё не репозиторий)

В корне проекта (`/Users/artemgoranskij/Desktop/test` или ваш путь):

```bash
cd /путь/к/проекту
git init
git add .
git commit -m "Initial commit"
```

Если репозиторий уже есть — этот шаг пропустить.

---

## Шаг 4. Создать приложение на Heroku

В корне проекта:

```bash
heroku create
```

В выводе будет что-то вроде:  
`https://ваше-приложение-12345.herokuapp.com/`  
Имя приложения запомните или посмотрите: `heroku apps`.

---

## Шаг 5. Добавить базу PostgreSQL

```bash
heroku addons:create heroku-postgresql:essential-0
```

Переменная `DATABASE_URL` появится в настройках приложения автоматически.

---

## Шаг 6. Задать переменные окружения (Config Vars)

Подставьте **реальное имя приложения** из шага 4:

```bash
heroku config:set JWT_SECRET="придумайте-длинную-случайную-строку"
heroku config:set FRONTEND_URL="https://ваше-приложение-12345.herokuapp.com"
heroku config:set JWT_EXPIRES_IN=24h
heroku config:set NODE_ENV=production
```

Или в браузере: **Heroku Dashboard** → ваше приложение → **Settings** → **Config Vars** → **Reveal Config Vars** и добавить вручную:

| Key           | Value |
|---------------|--------|
| JWT_SECRET    | длинная случайная строка |
| FRONTEND_URL  | https://**ваше-приложение**.herokuapp.com |
| JWT_EXPIRES_IN | 24h |
| NODE_ENV      | production |

Проверка:
```bash
heroku config
```

---

## Шаг 7. Запушить код и задеплоить

Из корня проекта:

```bash
git push heroku main
```

Если основная ветка у вас `master`:
```bash
git push heroku master
```

Или переименовать ветку в `main` и пушить:
```bash
git branch -M main
git push heroku main
```

Во время деплоя Heroku:
- установит зависимости в `backend` и `frontend`;
- соберёт фронт и положит его в `backend/public/`;
- выполнит миграции БД (из Procfile `release`);
- запустит приложение.

Дождитесь сообщения вроде: `Verifying deploy... done`.

---

## Шаг 8. Выполнить сиды (тестовые пользователи и заявки)

Один раз после первого деплоя:

```bash
heroku run "cd backend && node src/db/seed.js"
```

В выводе должно быть: `Seeds applied.`

---

## Шаг 9. Открыть приложение

В браузере:

```
https://ваше-приложение-12345.herokuapp.com
```

Должна открыться форма «Новая заявка». Проверьте:
- создание заявки;
- вход (dispatcher / dispatcher123, master1 / master123);
- панели диспетчера и мастера.

---

## Дальнейшие обновления

После изменений в коде:

```bash
git add .
git commit -m "Описание изменений"
git push heroku main
```

Миграции выполняются при каждом деплое автоматически. Сиды повторно запускать не обязательно (если не добавляли новые данные в seed).

---

## Полезные команды

| Команда | Описание |
|--------|----------|
| `heroku logs --tail` | Логи в реальном времени |
| `heroku open` | Открыть приложение в браузере |
| `heroku run bash` | Интерактивная оболочка на dyno |
| `heroku config` | Список переменных окружения |

---

## Если что-то пошло не так

- **Build failed:** смотрите вывод `git push heroku main`; часто — ошибка при `npm run build` во фронте или отсутствие `package-lock.json` в `frontend/`.
- **Application error:** откройте `heroku logs --tail` и смотрите ошибку при старте (часто нет `DATABASE_URL` или неверный `JWT_SECRET`).
- **Белый экран / 404:** убедитесь, что деплой идёт из **корня** репозитория и в корне есть `package.json`, `Procfile` и папки `backend`, `frontend`.
