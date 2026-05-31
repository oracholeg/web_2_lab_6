# Налаштування Keycloak

Realm: danil (з лабораторної №4)

## 1. Запуск

```bash
docker compose -f docker-compose.keycloak.yml up -d
```

Admin Console: http://localhost:8080 (admin / admin)

## 2. Клієнт products-app

Clients → Create client

- Client ID: products-app
- Client authentication: ON
- Standard flow: ON
- Direct access grants: ON
- Service accounts roles: ON
- Valid redirect URIs: http://localhost:3000/*, http://localhost:8081/*
- Web origins: http://localhost:3000, http://localhost:8081

Credentials → скопіювати Client secret у node-app/.env (KC_SECRET).

## 3. Client roles

Clients → products-app → Roles → Create role

- ProductsApiViewer — перегляд (GET)
- ProductsApiWriter — редагування (POST, PUT, DELETE)

## 4. Призначення ролей

Service account (Clients → products-app → Service account roles):

- ProductsApiViewer
- ProductsApiWriter

Користувачі (Users → Role mapping → Filter by clients → products-app):

| User  | Roles                                      |
|-------|--------------------------------------------|
| user1 | ProductsApiViewer                          |
| user2 | ProductsApiWriter                          |
| user3 | ProductsApiViewer, ProductsApiWriter       |

## 5. Конфігурація NestJS (.env)

    KC_AUTH_SERVER_URL=http://localhost:8080
    KC_REALM=danil
    KC_CLIENT_ID=products-app
    KC_SECRET=<secret з Keycloak>

    DB_HOST=localhost
    DB_PORT=5433
    DB_USER=pguser
    DB_PASSWORD=password
    DB_NAME=nestjs

## 6. Отримання токенів

Client Credentials (POST /realms/danil/protocol/openid-connect/token):

    grant_type=client_credentials
    client_id=products-app
    client_secret=***

Authorization Code — через Swagger UI (http://localhost:3000/api) або браузер:

    http://localhost:8080/realms/danil/protocol/openid-connect/auth?client_id=products-app&response_type=code&scope=openid profile email&redirect_uri=http://localhost:3000/*

Password flow (Postman, клієнт oauth-password-client з lab4):

    grant_type=password
    client_id=oauth-password-client
    client_secret=***
    username=user1
    password=password123
