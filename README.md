# Лабораторна робота №5. Аутентифікація та авторизація NestJS

**Студент:** Ніколаєнко Данило Денисович  
**Realm Keycloak:** danil  
**Методичка:** [NestJsAuth.md](https://github.com/lisnayk/backend-examples/blob/master/07-framework-auth/NestJsAuth.md)

---

## Зміст репозиторію

| Файл / папка | Опис |
|--------------|------|
| `node-app/` | NestJS-додаток (categories, products) з авторизацією Keycloak |
| `auth-test.md` | Звіт: результати тестів та відповіді на контрольні питання |
| `KEYCLOAK-SETUP-LAB5.md` | Інструкція з налаштування клієнта products-app у Keycloak |
| `postman/` | Postman-колекція для перевірки API |
| `docker-compose.yml` | PostgreSQL для NestJS |
| `docker-compose.keycloak.yml` | Keycloak (якщо не використовується з lab4) |

---

## Що зроблено в рамках лабораторної

1. Використано Keycloak з lab4 (realm `danil`).
2. Створено клієнт `products-app` з client roles:
   - `ProductsApiViewer` — перегляд даних (GET)
   - `ProductsApiWriter` — редагування (POST, PUT, DELETE)
3. Налаштовано NestJS з бібліотекою `nest-keycloak-connect` (AuthGuard, ResourceGuard, RoleGuard).
4. На GET-ендпоінти додано `@Roles({ roles: ['ProductsApiViewer'] })`, на POST/PUT/DELETE — `@Roles({ roles: ['ProductsApiWriter'] })`.
5. У Swagger (OpenAPI) додано потоки `authorizationCode` та `clientCredentials`.
6. Проведено тестування через Swagger UI та Postman.

---

## Як запустити

### Передумови

- Docker Desktop
- Node.js 18+
- Keycloak з lab4 (realm danil) або запуск через docker-compose нижче

### 1. PostgreSQL

```bash
docker compose up -d
```

### 2. Keycloak

Якщо Keycloak уже працює з lab4 — цей крок пропустити.

```bash
docker compose -f docker-compose.keycloak.yml up -d
```

Admin Console: http://localhost:8080 (admin / admin)

### 3. Keycloak — клієнт products-app

Якщо клієнт ще не створений, див. `KEYCLOAK-SETUP-LAB5.md`.

Потрібно:
- клієнт `products-app`
- ролі `ProductsApiViewer`, `ProductsApiWriter`
- призначення ролей користувачам user1, user2, user3

### 4. NestJS

```bash
cd node-app
copy .env.example .env
```

У файлі `.env` вказати `KC_SECRET` — Client secret з Keycloak (Clients → products-app → Credentials).

```bash
npm install
npm run start
```

| Сервіс | URL |
|--------|-----|
| NestJS API | http://localhost:3000 |
| Swagger UI | http://localhost:3000/api |
| Keycloak | http://localhost:8080 |

---

## Як перевірити

### Швидка перевірка

1. Відкрити http://localhost:3000/categories без токена → очікується **401 Unauthorized**.
2. Відкрити http://localhost:3000/api → **Authorize** → authorizationCode → client_id `products-app`, client_secret з Keycloak.
3. Увійти як user3 → **GET /categories** → **200 OK**.

### Перевірка ролей

| Користувач | GET /categories | POST /categories |
|------------|-----------------|------------------|
| user1 (Viewer) | 200 | 403 |
| user2 (Writer) | 403 | 201 |
| user3 (обидві ролі) | 200 | 201 |
| client_credentials (products-app) | 200 | 201 |

Детальні результати запитів — у `auth-test.md`.

### Postman

Імпортувати `postman/Lab5-Products-Auth.postman_collection.json`, підставити client_secret і виконати запити з папок 1–4.

---

## Ендпоінти API

| Метод | URL | Роль |
|-------|-----|------|
| GET | /categories | ProductsApiViewer |
| GET | /categories/:id | ProductsApiViewer |
| GET | /categories/:id/products | ProductsApiViewer |
| POST | /categories | ProductsApiWriter |
| PUT | /categories/:id | ProductsApiWriter |
| DELETE | /categories/:id | ProductsApiWriter |
| GET | /products | ProductsApiViewer |
| GET | /products/:id | ProductsApiViewer |
| POST | /products | ProductsApiWriter |
| PUT | /products/:id | ProductsApiWriter |
| DELETE | /products/:id | ProductsApiWriter |

---

## Звіт

Повний звіт з тестами та відповідями на контрольні питання: [auth-test.md](auth-test.md)
