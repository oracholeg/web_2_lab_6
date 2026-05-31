# Звіт. Лабораторна робота №6

**Тема:** Аутентифікація та авторизація Laravel з Keycloak  
**Виконав:** Danil  
**Realm:** danil  
**Client:** subscriber-app

## Мета

Налаштувати захист Laravel REST API за допомогою Keycloak: перевірка JWT-токена та розмежування доступу за ролями `SubscriberApiViewer` і `SubscriberApiWriter`.

Використано пакет [robsontenorio/laravel-keycloak-guard](https://github.com/robsontenorio/laravel-keycloak-guard).

---

## 1. Keycloak

Keycloak взятий з лабораторної роботи №4 (Docker, порт 8080).

- Адмін-консоль: http://localhost:8080/admin
- Realm: `danil`
- Логін адміністратора: admin / admin

Перевірка:

```
docker ps
```

Контейнер `lab4-keycloak` має бути у статусі Up, порт 8080.

---

## 2. Клієнт subscriber-app та ролі

### Клієнт

Client ID: `subscriber-app`  
Тип: Confidential (Client authentication: On)

Увімкнено:
- Standard flow (Authorization Code)
- Direct access grants (для тестів Password flow у Postman)
- Service accounts roles (Client Credentials)

Redirect URIs: `http://localhost:8081/*`, `http://localhost:8000/*`

Client secret зберігається у `laravel-app/.env.example` (змінна `KEYCLOAK_CLIENT_SECRET`).

### Ролі (Client roles клієнта subscriber-app)

| Роль | Призначення |
|------|-------------|
| SubscriberApiViewer | GET-запити (читання) |
| SubscriberApiWriter | POST, PUT, DELETE (запис) |

### Призначення ролей

| Об'єкт | Ролі |
|--------|------|
| service-account-subscriber-app | SubscriberApiViewer, SubscriberApiWriter |
| user1 | SubscriberApiViewer |
| user2 | SubscriberApiWriter |

Пароль тестових користувачів: `password`.

---

## 3. Laravel-проєкт

Каталог: `laravel-app/`

### Встановлення пакета

```
composer require robsontenorio/laravel-keycloak-guard
php artisan vendor:publish --provider="KeycloakGuard\KeycloakGuardServiceProvider"
```

### Основні налаштування

Файл `.env`:

```
AUTH_GUARD=api
KEYCLOAK_REALM_PUBLIC_KEY=<публічний ключ realm danil>
KEYCLOAK_LOAD_USER_FROM_DATABASE=false
KEYCLOAK_APPEND_DECODED_TOKEN=true
KEYCLOAK_ALLOWED_RESOURCES=subscriber-app
KEYCLOAK_LEEWAY=60
```

Файл `config/auth.php` — guard `api` з driver `keycloak`.

### Middleware EnsureKeycloakRole

Перевіряє наявність ролі у полі `resource_access.subscriber-app.roles` JWT-токена.

Маршрути (`routes/api.php`):
- GET-методи — middleware `keycloak.role:SubscriberApiViewer`
- POST, PUT, DELETE — middleware `keycloak.role:SubscriberApiWriter`
- `/api/health` — без авторизації

### Ендпоінти

| Метод | URL | Роль |
|-------|-----|------|
| GET | /api/health | публічний |
| GET | /api/subscribers | SubscriberApiViewer |
| GET | /api/subscribers/{id} | SubscriberApiViewer |
| POST | /api/subscribers | SubscriberApiWriter |
| PUT | /api/subscribers/{id} | SubscriberApiWriter |
| DELETE | /api/subscribers/{id} | SubscriberApiWriter |
| GET | /api/subscriptions | SubscriberApiViewer |
| GET | /api/subscriptions/{id} | SubscriberApiViewer |
| POST | /api/subscriptions | SubscriberApiWriter |
| PUT | /api/subscriptions/{id} | SubscriberApiWriter |
| DELETE | /api/subscriptions/{id} | SubscriberApiWriter |

---

## 4. OpenAPI

Файл: `openapi/laravel-api-spec.yaml`

У `components/securitySchemes` описано:
- `oAuth2AuthCode` — Authorization Code Flow
- `oAuth2ClientCredentials` — Client Credentials Flow
- `bearerAuth` — передача JWT у заголовку Authorization

Token URL: `http://localhost:8080/realms/danil/protocol/openid-connect/token`  
Authorization URL: `http://localhost:8080/realms/danil/protocol/openid-connect/auth`

---

## 5. Результати тестування

### 5.1. Публічний ендпоінт

```
GET http://localhost:8000/api/health
```

Відповідь: 200 OK

```json
{"status":"ok"}
```

### 5.2. Client Credentials Flow

Запит токена:

```
POST http://localhost:8080/realms/danil/protocol/openid-connect/token
Content-Type: application/x-www-form-urlencoded

grant_type=client_credentials&client_id=subscriber-app&client_secret=<secret>
```

Відповідь: 200 OK, у тілі `access_token`.

Запит до API:

```
GET http://localhost:8000/api/subscribers
Authorization: Bearer <access_token>
```

Відповідь: 200 OK. Повертається список subscribers (поля data, current_page, total тощо).

Створення subscriber:

```
POST http://localhost:8000/api/subscribers
Authorization: Bearer <access_token>
Content-Type: application/json

{"email":"test123@example.com","name":"Test User"}
```

Відповідь: 201 Created.

Service account має обидві ролі, тому GET і POST проходять успішно.

### 5.3. Password Flow, user1 (Viewer)

Запит токена:

```
POST .../token
grant_type=password&client_id=subscriber-app&client_secret=<secret>&username=user1&password=password
```

| Запит | Результат |
|-------|-----------|
| GET /api/subscribers | 200 OK |
| POST /api/subscribers | 403 Forbidden |

### 5.4. Password Flow, user2 (Writer)

| Запит | Результат |
|-------|-----------|
| GET /api/subscribers | 403 Forbidden |
| POST /api/subscribers | 201 Created |

user2 має лише роль Writer, тому читання заборонене.

### 5.5. Запит без токена

```
GET http://localhost:8000/api/subscribers
```

Відповідь: 401 Unauthorized.

### 5.6. Authorization Code Flow

Перевірка через Swagger UI (порт 8081 або 8082):

1. Відкрити Swagger UI зі специфікацією `openapi/laravel-api-spec.yaml`
2. Authorize → OAuth2 → Authorization Code
3. Client ID: subscriber-app, Client Secret з .env
4. Увійти як user1 або user2
5. Виконати GET /subscribers

Токен отримується через форму Keycloak, далі запити йдуть з Bearer-токеном.

### 5.7. Postman

Колекція: `postman/Lab6-Subscribers-Auth.postman_collection.json`

Перевірено:
- отримання токена (Client Credentials, Password)
- GET /api/subscribers — 200
- POST /api/subscribers — 200/201 залежно від ролі
- запити з токеном проходять, без токена — 401

---

## Висновок

Налаштовано Laravel API для роботи з підписниками та підписками. Доступ захищено через Keycloak: спочатку перевіряється валідність JWT (laravel-keycloak-guard), потім роль користувача (middleware EnsureKeycloakRole).

Протестовано потоки Client Credentials, Password, Authorization Code. Postman-колекція та OpenAPI-специфікація додані до репозиторію.
