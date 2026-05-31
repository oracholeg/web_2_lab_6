# Звіт з лабораторної роботи №5
## Аутентифікація та авторизація NestJS

**Студент:** Ніколаєнко Данило Денисович  
**Realm:** danil  
**Сервер Keycloak:** http://localhost:8080  
**NestJS API:** http://localhost:3000  
**Swagger UI:** http://localhost:3000/api  
**Інструменти тестування:** Postman, Swagger UI

---

## 1. Мета роботи

Налаштувати авторизацію NestJS-додатку за допомогою Keycloak та бібліотеки nest-keycloak-connect, обмежити доступ до ендпоінтів ролями ProductsApiViewer і ProductsApiWriter, додати до OpenAPI-документації потоки client_credentials та authorization_code і перевірити роботу через Postman та Swagger.

---

## 2. Налаштування Keycloak

Використано Keycloak з попередньої лабораторної роботи (realm danil). Додатково створено:

- клієнт products-app (confidential, service accounts enabled)
- client roles: ProductsApiViewer, ProductsApiWriter
- призначення ролей користувачам user1, user2, user3 та service account

| Користувач | Ролі products-app |
|------------|-------------------|
| user1 | ProductsApiViewer |
| user2 | ProductsApiWriter |
| user3 | ProductsApiViewer, ProductsApiWriter |
| service account products-app | ProductsApiViewer, ProductsApiWriter |

Детальні кроки — у файлі KEYCLOAK-SETUP-LAB5.md.

---

## 3. Налаштування NestJS

У проєкті node-app підключено nest-keycloak-connect. У AppModule зареєстровано KeycloakConnectModule та глобальні guards: AuthGuard, ResourceGuard, RoleGuard.

На GET-методи контролерів categories і products додано анотацію @Roles({ roles: ['ProductsApiViewer'] }), на POST, PUT і DELETE — @Roles({ roles: ['ProductsApiWriter'] }).

У main.ts до Swagger додано схему OAuth2 з потоками authorizationCode та clientCredentials. Token URL: POST http://localhost:8080/realms/danil/protocol/openid-connect/token

---

## 4. Тестування через Swagger UI

Swagger доступний за адресою http://localhost:3000/api

Проведено тестування:

1. Authorize → authorizationCode → client_id products-app, client_secret з Keycloak
2. Вхід під user3
3. GET /categories → Execute → відповідь 200 OK

Запит без авторизації (GET http://localhost:3000/categories) повертає 401 Unauthorized — це очікувана поведінка, оскільки всі ендпоінти захищені.

Додатково перевірено запити в Postman (колекція postman/Lab5-Products-Auth.postman_collection.json).

---

## 5. Результати тестових запитів

### 5.1 Client Credentials Flow

Запит (POST):

    grant_type=client_credentials
    client_id=products-app
    client_secret=***

Відповідь 200 OK, access_token отримано.

GET /categories з заголовком Authorization: Bearer access_token — 200 OK.

POST /categories з тим самим токеном — 201 Created (service account має обидві ролі).

### 5.2 Authorization Code Flow

Крок 1. У Swagger UI натиснуто Authorize, обрано authorizationCode, введено client_id та client_secret для products-app.

Крок 2. Після входу в Keycloak (user3) токен автоматично підставляється в Swagger.

Крок 3. GET /categories — 200 OK.

### 5.3 Перевірка ролей (Password flow, oauth-password-client)

Отримання токена (POST):

    grant_type=password
    client_id=oauth-password-client
    client_secret=***
    username=user1
    password=password123

user1 (тільки ProductsApiViewer):

| Запит | Статус |
|-------|--------|
| GET /categories | 200 OK |
| POST /categories | 403 Forbidden |

user2 (тільки ProductsApiWriter):

| Запит | Статус |
|-------|--------|
| GET /categories | 403 Forbidden |
| POST /categories | 201 Created |

user3 (обидві ролі):

| Запит | Статус |
|-------|--------|
| GET /categories | 200 OK |
| POST /products | 201 Created |

### 5.4 Підсумкова таблиця

| Сценарій | Статус | Примітка |
|----------|--------|----------|
| Запит без токена | 401 | API захищено |
| Client Credentials | OK | GET і POST працюють |
| Authorization Code (Swagger) | OK | GET /categories — 200 |
| user1 — читання | OK | запис заборонено |
| user2 — запис | OK | читання заборонено |
| user3 — читання і запис | OK | обидві операції доступні |

---

## 6. Контрольні питання

**1. Що таке Keycloak і які основні функції він надає?**

Keycloak — це сервер управління ідентифікацією та доступом з відкритим кодом. Він забезпечує єдиний вхід (SSO), керування користувачами і ролями, підтримку OAuth 2.0, OpenID Connect і SAML 2.0, а також адміністрування через веб-консоль.

**2. Які стандарти відкритого протоколу використовуються Keycloak?**

OpenID Connect на базі OAuth 2.0 та SAML 2.0.

**3. Як працює автентифікація з використанням Keycloak?**

Користувач перенаправляється на сторінку входу Keycloak і вводить там логін та пароль. Після перевірки Keycloak видає токен (напряму або через обмін authorization code). Клієнт надсилає access token у заголовку Authorization до API. Сервер перевіряє підпис і термін дії JWT, а потім перевіряє наявність потрібних ролей.

**4. Які переваги має використання токенів ідентифікації та стверджень?**

API не потребує зберігання сесій — достатньо перевірити JWT. У токені містяться дані про користувача і його ролі (claims), що дозволяє приймати рішення про доступ без додаткових запитів до бази. Токени підписані криптографічно і мають обмежений термін дії. Один Keycloak може обслуговувати кілька додатків.

**5. Які основні кроки потрібно виконати для налаштування сервера Keycloak?**

Запустити Keycloak, увійти в Admin Console, створити realm, зареєструвати clients, визначити roles, створити users і призначити їм ролі.

**6. Що таке Realm в Keycloak і яка його роль?**

Realm — це окрема область, в якій зберігаються користувачі, клієнти, ролі та налаштування безпеки. У цій роботі використовується realm danil з лабораторної №4.

**7. Які типи ролей можна визначити в Keycloak?**

Realm roles — загальні для всієї області. Client roles — прив'язані до конкретного клієнта (у lab5 це ProductsApiViewer і ProductsApiWriter для products-app). Composite roles — ролі, які включають інші ролі.

**8. Як створити клієнта в Keycloak і яку роль він відіграє?**

У розділі Clients натискаємо Create client, задаємо Client ID, тип доступу, redirect URIs та потрібні flows. Клієнт — це додаток або сервіс, який отримує токени від Keycloak. У цій роботі products-app захищає NestJS API.

**9. Що таке Composite Roles і як вони працюють?**

Composite role об'єднує кілька ролей. Якщо призначити користувачу composite role, він автоматично отримує всі пов'язані з нею ролі. У lab4 роль app-admin включала client role admin для nest-app.

**10. Як створити користувача і призначити йому ролі?**

Users → Create user, заповнити поля, на вкладці Credentials встановити пароль, на вкладці Role mapping призначити потрібні realm або client roles.

**11. Які дії потрібно для конфігурації NestJS з Keycloak?**

Встановити nest-keycloak-connect, додати KeycloakConnectModule.register у AppModule з параметрами authServerUrl, realm, clientId, secret, підключити глобальні guards, розставити @Roles на методах контролерів, за потреби додати OAuth2-схему в Swagger.

---

## 7. Висновок

NestJS-додаток захищено за допомогою Keycloak. Ролі ProductsApiViewer і ProductsApiWriter коректно розмежовують доступ на читання та запис. Потоки client_credentials і authorization_code описано в OpenAPI і перевірено через Swagger та Postman.

---

## 8. Репозиторій

https://github.com/oracholeg/backend-labs-5
