# Лабораторна робота №6. Аутентифікація та авторизація Laravel

**Виконав:** Danil  
**Предмет:** Web-технології  
**Realm Keycloak:** danil  
**GitHub:** `<vendor>/backend-labs-6`

## Зміст репозиторію

| Файл / каталог | Призначення |
|----------------|-------------|
| [auth-test.md](./auth-test.md) | Звіт із описом виконаної роботи та результатами тестів |
| [laravel-app/](./laravel-app/) | Laravel REST API (subscribers, subscriptions) |
| [openapi/laravel-api-spec.yaml](./openapi/laravel-api-spec.yaml) | OpenAPI 3.0, потоки `authorization_code` та `client_credentials` |
| [postman/Lab6-Subscribers-Auth.postman_collection.json](./postman/Lab6-Subscribers-Auth.postman_collection.json) | Колекція Postman |
| [docker-compose.yml](./docker-compose.yml) | Запуск Laravel API та Swagger UI (опційно) |

## Відповідність пунктам завдання

| № | Вимога | Де перевірити |
|---|--------|---------------|
| 1 | Keycloak з попередньої лабораторної | Lab 4, порт 8080, realm `danil` |
| 2 | Клієнт `subscriber-app`, ролі `SubscriberApiViewer`, `SubscriberApiWriter` | auth-test.md, розділ 2; Keycloak Admin |
| 3 | Пакет `robsontenorio/laravel-keycloak-guard` | `laravel-app/composer.json` |
| 4 | Налаштування Laravel + Keycloak | `laravel-app/config/auth.php`, `config/keycloak.php`, `.env.example` |
| 5 | Перевірка ролей на ендпоінтах | `laravel-app/routes/api.php`, middleware `EnsureKeycloakRole` |
| 6 | OpenAPI: client_credentials, authorization_code | `openapi/laravel-api-spec.yaml` → `components/securitySchemes` |
| 7 | Тести Postman та OpenAPI | auth-test.md, розділ 6; колекція Postman |
| 8 | Репозиторій backend-labs-6 | цей репозиторій |

> У методичці (п.5) зазначені ролі `ProductsApiViewer`/`ProductsApiWriter` — це з Lab 5.  
> Для Lab 6 використовуються `SubscriberApiViewer` та `SubscriberApiWriter` (клієнт `subscriber-app`).

## Як перевірити роботу

### Передумови

1. Запущений Keycloak (Lab 4): контейнер `lab4-keycloak`, порт **8080**
2. У realm `danil` налаштовано клієнт `subscriber-app` (див. auth-test.md, розділ 2)
3. PHP 8.4+ або Docker

### Запуск API

```bash
cd laravel-app
copy .env.example .env
```

Встановлення залежностей (Windows, якщо немає php zip):

```bash
docker run --rm -v "%cd%:/app" -w /app composer:2 composer install --prefer-dist --ignore-platform-reqs
docker run --rm -v "%cd%:/app" -w /app php:8.4-cli sh -c "touch database/database.sqlite && php artisan key:generate && php artisan migrate --force && php artisan db:seed --force"
```

Запуск сервера:

```bash
docker run --rm -p 8000:8000 -v "%cd%:/app" -w /app php:8.4-cli php artisan serve --host=0.0.0.0 --port=8000
```

Або з кореня репозиторію: `docker compose up laravel`

Перевірка: http://localhost:8000/api/health → `{"status":"ok"}`

### Швидка перевірка авторизації

1. Отримати токен (Client Credentials):

```bash
curl -X POST "http://localhost:8080/realms/danil/protocol/openid-connect/token" ^
  -H "Content-Type: application/x-www-form-urlencoded" ^
  -d "grant_type=client_credentials" ^
  -d "client_id=subscriber-app" ^
  -d "client_secret=ЗНАЧЕННЯ_З_.env.example"
```

2. Запит до API:

```bash
curl http://localhost:8000/api/subscribers -H "Authorization: Bearer <token>"
```

Очікується HTTP 200 і JSON зі списком subscribers.

3. Без токена — HTTP 401.

4. Користувач user1 (роль Viewer) — GET працює, POST повертає 403.

5. Користувач user2 (роль Writer) — POST працює (201).

### Postman

Імпортувати `postman/Lab6-Subscribers-Auth.postman_collection.json`.

Порядок: папка **Auth** (отримати токен) → **Subscribers** / **Subscriptions**.

### Swagger UI

```bash
docker compose up swagger-ui
```

Відкрити http://localhost:8082 → Authorize → OAuth2 (Authorization Code або Client Credentials).

Специфікація: `openapi/laravel-api-spec.yaml`.

## Ключові файли коду

| Файл | Що робить |
|------|-----------|
| `laravel-app/routes/api.php` | Маршрути та middleware ролей |
| `laravel-app/app/Http/Middleware/EnsureKeycloakRole.php` | Перевірка ролі в JWT |
| `laravel-app/config/auth.php` | Guard `api` → driver `keycloak` |
| `laravel-app/config/keycloak.php` | Параметри Keycloak Guard |

## Методичні матеріали

- [LaravelAuth.md](https://github.com/lisnayk/backend-examples/blob/master/07-framework-auth/LaravelAuth.md)
- [Lab 4 — OAuth Server](https://github.com/lisnayk/backend-examples/blob/master/06-oauth-server/Readme.md)

Повний звіт з прикладами запитів і відповідей: **[auth-test.md](./auth-test.md)**
