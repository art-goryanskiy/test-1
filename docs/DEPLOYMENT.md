# Размещение на сервере (деплой)

## Вариант 1: VPS с Docker

### Установка Docker и Docker Compose на VPS (Ubuntu/Debian)

```bash
sudo apt-get update && sudo apt-get install -y ca-certificates curl
sudo install -m 0755 -d /etc/apt/keyrings
sudo curl -fsSL https://download.docker.com/linux/ubuntu/gpg -o /etc/apt/keyrings/docker.asc
sudo chmod a+r /etc/apt/keyrings/docker.asc
echo "deb [arch=$(dpkg --print-architecture) signed-by=/etc/apt/keyrings/docker.asc] https://download.docker.com/linux/ubuntu $(. /etc/os-release && echo "$VERSION_CODENAME") stable" | sudo tee /etc/apt/sources.list.d/docker.list > /dev/null
sudo apt-get update && sudo apt-get install -y docker-ce docker-ce-cli containerd.io docker-compose-plugin
sudo usermod -aG docker $USER
# Выйти и зайти снова или: newgrp docker
```

### docker-compose для продакшена (пример)

Отдельный файл `docker-compose.prod.yml` или переменные в `.env`:

- Порты: backend 3000 (или за reverse proxy), frontend 80, БД только внутри сети.
- Volumes: данные PostgreSQL, при необходимости логи.
- Переменные: `DATABASE_URL`, `JWT_SECRET` из окружения, не из файла в репозитории.

```yaml
# фрагмент: только отличия от dev
services:
  db:
    volumes:
      - pgdata:/var/lib/postgresql/data
    # порт 5432 не пробрасывать наружу или только на 127.0.0.1

  backend:
    environment:
      NODE_ENV: production
      DATABASE_URL: ${DATABASE_URL}
      JWT_SECRET: ${JWT_SECRET}
      FRONTEND_URL: https://your-domain.com
    # без порта наружу, если перед ним Nginx

  frontend:
    # порт 80 для отдачи статики или тоже за Nginx
```

### Запуск

```bash
export DATABASE_URL="postgresql://user:pass@db:5432/repair_db"
export JWT_SECRET="strong-random-secret"
docker compose -f docker-compose.prod.yml up -d
docker compose exec backend node src/db/seed.js   # при необходимости
```

### Безопасность

- **Firewall:** открыть только 80/443 (и при необходимости 22 для SSH). Не открывать 3000 и 5432 наружу.
- **HTTPS:** перед приложением поставить Nginx или Caddy: терминация SSL, проксирование на backend (localhost:3000) и на frontend (localhost:80) или отдача статики.
- **Секреты:** не коммитить `.env`; на сервере задавать `JWT_SECRET` и `DATABASE_URL` через переменные окружения или секрет-менеджер.

---

## Вариант 2: Облачный сервис (Render / Heroku-подобные)

### Render (пример)

1. Создать аккаунт на render.com.
2. New → Web Service: подключить репозиторий (GitHub/GitLab).
3. Root Directory: оставить корень или указать `backend` для одного сервиса.
4. Build: `npm install`, Start: `node src/db/migrate.js && node src/index.js` (или одна команда).
5. Добавить PostgreSQL: New → PostgreSQL, скопировать Internal Database URL.
6. Environment: `DATABASE_URL` = URL БД, `JWT_SECRET` = случайная строка, `FRONTEND_URL` = URL фронта (если SPA на другом сервисе).
7. Деплой: при каждом `git push` платформа собирает и перезапускает сервис.

Frontend можно развернуть отдельно (Static Site на Render или Netlify), указав API URL в переменных сборки.

### Heroku (вариант B: одно приложение — backend + фронт)

Фронт собирается при деплое и отдаётся тем же Node-приложением (одна ссылка, один dyno).

1. **Установить Heroku CLI**, войти: `heroku login`.
2. **В корне репозитория** (не в `backend`):
   ```bash
   heroku create
   heroku addons:create heroku-postgresql:essential-0
   ```
3. **Config Vars** (Settings → Config Vars или `heroku config:set`):
   - `JWT_SECRET` — длинная случайная строка (Heroku подставит `DATABASE_URL` сам).
   - `FRONTEND_URL` — URL приложения, например `https://ваше-приложение.herokuapp.com` (тот же домен для CORS).
4. **Деплой из корня** (пушим весь репозиторий, не subtree):
   ```bash
   git push heroku main
   ```
   На Heroku выполнится: установка зависимостей корня → `heroku-postbuild` (сборка фронта в `frontend/`, копирование в `backend/public/`) → `release` (миграции БД) → запуск `web: npm start` (бэкенд, который раздаёт статику из `backend/public/` и API с `/api`).
5. **Сиды** (один раз после первого деплоя):
   ```bash
   heroku run "cd backend && node src/db/seed.js"
   ```
6. Открыть в браузере: `https://ваше-приложение.herokuapp.com` — форма заявки и весь SPA с тем же origin, запросы к `/api` без CORS-проблем.

### Обновление приложения

- **Docker:** после изменений кода — пересборка образов и перезапуск:  
  `docker compose up -d --build`.
- **Heroku (вариант B):** из корня репозитория: `git push heroku main` — пересборка фронта и перезапуск одного приложения.
- **Render / Heroku (только API):** новый коммит и push в подключённую ветку; платформа сама пересобирает и перезапускает.

---

## Чек-лист после деплоя

- [ ] Открывается главная страница (форма заявки).
- [ ] POST /api/requests создаёт заявку (проверить через UI или curl).
- [ ] Вход по логину/паролю диспетчера и мастера возвращает токен (POST /api/auth/login).
- [ ] Список заявок (GET /api/requests с Bearer) возвращает данные.
- [ ] Назначение мастера, отмена, «взять в работу», «завершить» выполняются без ошибок.
- [ ] Скрипт `race_test.sh --url <BASE_URL>` завершается с «OK: One 200, … 409».
- [ ] HTTPS включён, секреты не в коде.
