# Структура репозитория

```
.
├── .env.example
├── .gitignore
├── docker-compose.yml
├── README.md
├── DECISIONS.md
├── PROMPTS.md
├── backend/
│   ├── Dockerfile
│   ├── package.json
│   ├── migrations/
│   │   └── 001_initial.sql
│   ├── src/
│   │   ├── index.js
│   │   ├── db/
│   │   │   ├── client.js
│   │   │   ├── migrate.js
│   │   │   └── seed.js
│   │   ├── middleware/
│   │   │   ├── auth.js
│   │   │   └── errorHandler.js
│   │   ├── routes/
│   │   │   ├── auth.js
│   │   │   ├── requests.js
│   │   │   └── requests.test.js
│   │   └── services/
│   │       └── requests.js
│   └── ...
├── frontend/
│   ├── Dockerfile
│   ├── nginx.conf
│   ├── index.html
│   ├── package.json
│   ├── vite.config.js
│   └── src/
│       ├── main.jsx
│       ├── App.jsx
│       ├── index.css
│       ├── api/
│       │   └── client.js
│       ├── components/
│       │   └── Layout.jsx
│       ├── context/
│       │   ├── AuthContext.jsx
│       │   └── NotificationContext.jsx
│       └── pages/
│           ├── CreateRequestPage.jsx
│           ├── DispatcherPage.jsx
│           ├── MasterPage.jsx
│           └── LoginPage.jsx
├── scripts/
│   └── race_test.sh
└── docs/
    ├── STRUCTURE.md
    └── API.md
```

- **/backend** — сервер на Node.js + Express: маршруты, сервисы, БД, миграции, сиды, тесты.
- **/frontend** — SPA на React + Vite: страницы, компоненты, контексты, api-клиент.
- **/migrations** — SQL-миграции (в backend/migrations).
- **/seeds** — логика в backend/src/db/seed.js.
- **/tests** — автотесты в backend (например backend/src/routes/requests.test.js).
- **/scripts** — вспомогательные скрипты (race_test.sh).
