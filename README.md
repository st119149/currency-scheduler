# Three-Tier Secure Application

Полнофункциональное трёхзвенное приложение реализующее:
- Трёхзвенную архитектуру (React + NestJS + PostgreSQL)
- Электронно-цифровую подпись (RSA-2048 + SHA-256)
- Систему синхронизации курсов ЧНБ

## Стек технологий

| Уровень | Технология | Обоснование |
|---------|-----------|-------------|
| Клиент | React 18 + TypeScript + Vite | SPA, Web Crypto API для ЭЦП |
| Сервер приложений | NestJS 10 + Swagger | REST HTTP API, модульность, DI |
| База данных | PostgreSQL 16 | Реляционные данные, ACID, TypeORM |
| Протокол | HTTP/REST + JWT | Стандарт де-факто, хорошая поддержка |
| Контейнеризация | Docker Compose | Изолированный запуск всех уровней |

## Запуск

```bash
# Клонировать и запустить одной командой
docker-compose up --build

# Приложения доступны:
# Frontend:  http://localhost:5173
# Backend:   http://localhost:3000
# Swagger:   http://localhost:3000/api/docs

# Дефолтный администратор:
# username: admin
# password: admin123
```

## Конфигурация (docker-compose.yml)

| Переменная | По умолчанию | Описание |
|-----------|-------------|----------|
| `SYNC_CRON` | `1 0 * * *` | Расписание синхронизации (cron) |
| `SYNC_CURRENCIES` | `USD,EUR,GBP,...` | Список валют для синхронизации |
| `JWT_SECRET` | `supersecret...` | Секрет для JWT токенов |

## Роли

| Роль | Возможности |
|------|------------|
| **admin** | Полный CRUD пользователей, синхронизация курсов, все отчёты, ЭЦП |
| **moderator** | Просмотр пользователей, синхронизация курсов, все отчёты, ЭЦП |
| **viewer** | Просмотр своего профиля, просмотр отчётов, ЭЦП |

## API Endpoints

### Auth
- `POST /api/auth/login` — Аутентификация
- `POST /api/auth/register` — Регистрация

### Users
- `GET /api/users` — Список пользователей (admin, moderator)
- `GET /api/users/me` — Текущий пользователь
- `POST /api/users` — Создание (admin)
- `PUT /api/users/:id` — Обновление (admin)
- `DELETE /api/users/:id` — Удаление (admin)

### Digital Signature
- `GET /api/signature/server-public-key` — Публичный ключ сервера
- `GET /api/signature/server-signed-message` — Сообщение подписанное сервером
- `POST /api/signature/save-public-key` — Сохранить публичный ключ клиента
- `POST /api/signature/verify-client` — Верифицировать подпись клиента

### Exchange Rates
- `GET /api/exchange-rates/latest` — Последние курсы
- `GET /api/exchange-rates/currencies` — Список валют
- `POST /api/exchange-rates/sync/daily` — Синхронизация за сегодня
- `POST /api/exchange-rates/sync/period` — Синхронизация за период
- `GET /api/exchange-rates/report` — Отчёт (min/max/avg) за период

## ЭЦП — Сценарии

### Сценарий 1: Клиент → Сервер
1. Браузер генерирует RSA-2048 ключевую пару (Web Crypto API)
2. Клиент подписывает сообщение приватным ключом
3. Отправляет сообщение + подпись + публичный ключ на сервер
4. Сервер верифицирует через `crypto.createVerify('SHA256')`
5. Возвращает результат

### Сценарий 2: Сервер → Клиент
1. Сервер генерирует RSA-2048 ключевую пару при старте
2. Клиент запрашивает публичный ключ сервера
3. Клиент запрашивает подписанное сообщение
4. Сервер подписывает `crypto.createSign('SHA256')` приватным ключом
5. Клиент верифицирует через Web Crypto API в браузере

## Архитектура

```
┌─────────────────────────────────────────────┐
│  Tier 1: Client (React SPA)                 │
│  Port 5173                                  │
│  - Auth pages (Login/Register)              │
│  - Dashboard with latest rates              │
│  - Digital Signature demo (Scenario 1 & 2) │
│  - Exchange Rate reports & charts           │
│  - User management (admin/moderator)        │
└──────────────────┬──────────────────────────┘
                   │ HTTP REST / JWT
┌──────────────────▼──────────────────────────┐
│  Tier 2: App Server (NestJS)                │
│  Port 3000                                  │
│  - JWT Authentication                       │
│  - RBAC (admin/moderator/viewer)            │
│  - RSA Digital Signature service            │
│  - CNB Exchange Rate sync + scheduler       │
│  - Swagger docs at /api/docs                │
└──────────────────┬──────────────────────────┘
                   │ TypeORM / pg
┌──────────────────▼──────────────────────────┐
│  Tier 3: Database (PostgreSQL 16)           │
│  Port 5432                                  │
│  - users table                              │
│  - exchange_rates table                     │
└─────────────────────────────────────────────┘
```
