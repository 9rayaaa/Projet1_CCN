# SecureDocs

SecureDocs is a simple confidential document management web application built for the module **Sécurité des applications** (ENSET Mohammedia). It exposes a REST API protected by JWT, a minimal HTML/CSS/JavaScript interface, PostgreSQL storage and OpenAPI/Swagger documentation.

> **Educational warning**
> This first version is **intentionally vulnerable**. It is meant to be audited (Burp Suite, OWASP ZAP, Semgrep, Schemathesis, OWASP ASVS) and then fixed in a later phase. Do not expose it outside your local machine. All users and documents are fictitious. See [Intentional vulnerabilities](#intentional-vulnerabilities).

## Features

- User registration and login with JWT authentication
- Two roles: `USER` and `ADMIN`
- Document CRUD (`create`, read, update, delete) and search
- Documents are attached to their owner
- Admin user listing (`GET /api/admin/users`)
- Minimal frontend served by Spring Boot (login, register, documents, admin panel)
- Swagger UI / OpenAPI documentation
- Seed data: 2 regular users and 1 administrator
- Docker Compose deployment (application + PostgreSQL)

## Tech stack

- Java 21, Spring Boot 3.4.1
- Spring Security, custom JWT implementation
- Spring Data JPA / Hibernate
- PostgreSQL 16
- springdoc-openapi (Swagger UI)
- Spring Boot Actuator
- Vanilla HTML/CSS/JS
- Docker Compose

## Architecture

```
Browser (static HTML/CSS/JS)
        |
        | HTTP + JSON + Bearer JWT
        v
Spring Boot app (port 8080 in container)
  |- Spring Security filter chain + JwtAuthFilter
  |- AuthController  (/api/auth)
  |- DocumentController (/api/documents)
  |- AdminController (/api/admin)
  |- DataSeeder (demo data on first start)
        |
        | JDBC
        v
PostgreSQL (port 5432)
```

### Project structure

```
securedocs/
├── pom.xml
├── Dockerfile
├── docker-compose.yml
├── README.md
└── src/main/
    ├── java/com/securedocs/
    │   ├── SecureDocsApplication.java
    │   ├── config/
    │   │   ├── SecurityConfig.java
    │   │   ├── OpenApiConfig.java
    │   │   └── DataSeeder.java
    │   ├── controller/
    │   │   ├── AuthController.java
    │   │   ├── DocumentController.java
    │   │   └── AdminController.java
    │   ├── dto/
    │   ├── model/
    │   │   ├── User.java
    │   │   ├── Document.java
    │   │   └── Role.java
    │   ├── repository/
    │   └── security/
    │       ├── JwtService.java
    │       ├── JwtAuthFilter.java
    │       └── Md5PasswordEncoder.java
    └── resources/
        ├── application.yml
        └── static/
            ├── index.html
            ├── app.js
            └── styles.css
```

## Prerequisites

- Docker Engine 24+ and Docker Compose v2
- Nothing else for the Docker path (Maven and Java are only needed inside the build image)

## Installation and startup

```bash
cd securedocs
docker compose up --build -d
```

The first build downloads Maven dependencies and can take a few minutes. Check that the containers are healthy:

```bash
docker compose ps
docker compose logs -f app
```

Then open:

- Web interface: <http://localhost:8081>
- Swagger UI: <http://localhost:8081/swagger-ui.html>
- OpenAPI JSON: <http://localhost:8081/v3/api-docs>
- Actuator health: <http://localhost:8081/actuator/health>
- Actuator index: <http://localhost:8081/actuator>

The application listens on container port `8080`. It is published on host port `8081` by default because `8080` is often already used. You can change the host ports:

```bash
APP_PORT=9090 DB_PORT=5433 docker compose up --build -d
```

### Test accounts

| Username | Password       | Role  | Email                |
|----------|----------------|-------|----------------------|
| `alice`  | `Password123!` | USER  | alice@example.test   |
| `bob`    | `Password123!` | USER  | bob@example.test     |
| `admin`  | `Admin123!`    | ADMIN | admin@example.test   |

Seed documents (all fictitious): 2 for Alice, 1 for Bob, 1 for Admin.

### Reset the database

Seed data is inserted only when the `users` table is empty.

```bash
docker compose down -v
docker compose up --build -d
```

### Run without Docker (optional)

Requirements: Java 21, Maven 3.9+, a running PostgreSQL database named `securedocs` with user `securedocs` / password `securedocs`.

```bash
mvn spring-boot:run
```

Override the database connection if needed:

```bash
SPRING_DATASOURCE_URL=jdbc:postgresql://localhost:5432/securedocs \
SPRING_DATASOURCE_USERNAME=securedocs \
SPRING_DATASOURCE_PASSWORD=securedocs \
mvn spring-boot:run
```

## API overview

| Method | Endpoint                      | Access            | Description                              |
|--------|-------------------------------|-------------------|------------------------------------------|
| POST   | `/api/auth/register`          | Public            | Register a user and receive a JWT        |
| POST   | `/api/auth/login`             | Public            | Login and receive a JWT                  |
| GET    | `/api/documents`              | Authenticated     | List documents                           |
| GET    | `/api/documents/{id}`         | Authenticated     | Get one document                         |
| POST   | `/api/documents`              | Authenticated     | Create a document owned by current user  |
| PUT    | `/api/documents/{id}`         | Authenticated     | Update a document                        |
| DELETE | `/api/documents/{id}`         | Authenticated     | Delete a document                        |
| GET    | `/api/documents/search?q=...` | Authenticated     | Search documents by title/content        |
| GET    | `/api/admin/users`            | Admin (intended)  | List all users                           |
| GET    | `/api/admin/users/{id}`       | Admin (intended)  | Get one user                             |
| DELETE | `/api/admin/users/{id}`       | Admin (intended)  | Delete a user                            |

### Example flow with curl

```bash
BASE=http://localhost:8081

# Login as alice
TOKEN=$(curl -s -X POST $BASE/api/auth/login \
  -H 'Content-Type: application/json' \
  -d '{"username":"alice","password":"Password123!"}' | jq -r .token)

# List documents
curl -s $BASE/api/documents -H "Authorization: Bearer $TOKEN"

# Create a document
curl -s -X POST $BASE/api/documents \
  -H "Authorization: Bearer $TOKEN" \
  -H 'Content-Type: application/json' \
  -d '{"title":"Mon document","content":"Contenu confidentiel fictif"}'

# Update it
curl -s -X PUT $BASE/api/documents/1 \
  -H "Authorization: Bearer $TOKEN" \
  -H 'Content-Type: application/json' \
  -d '{"title":"Titre modifié","content":"Contenu modifié"}'

# Search
curl -s "$BASE/api/documents/search?q=contrat" -H "Authorization: Bearer $TOKEN"

# Delete
curl -s -X DELETE $BASE/api/documents/1 -H "Authorization: Bearer $TOKEN"
```

## Intentional vulnerabilities

These weaknesses are **deliberate** and constitute the baseline for the security audit. They must not be considered finished features. Each one should be confirmed with the tools of the module, then fixed and verified.

| # | Vulnerability | OWASP category | Where / how to observe it |
|---|---------------|----------------|---------------------------|
| 1 | IDOR / BOLA on documents | API1 Broken Object Level Authorization / A01 Broken Access Control | `GET/PUT/DELETE /api/documents/{id}` never checks the owner. Alice can read, modify or delete Bob's document #3. |
| 2 | Listing returns every document | A01 Broken Access Control | `GET /api/documents` calls `findAll()` and leaks other users' documents. |
| 3 | Missing admin role check | A01 Broken Access Control / API5 BFLA | `/api/admin/**` only requires authentication. Alice gets HTTP 200 on `GET /api/admin/users`. |
| 4 | Mass assignment / privilege escalation | API6 Mass Assignment / A01 | `POST /api/auth/register` accepts `"role":"ADMIN"`. |
| 5 | JWT not verified | A07 Identification and Authentication Failures / API2 | `JwtService.parse` only Base64-decodes the payload: signature, `alg` and `exp` are ignored. The role is taken from the token claims. A token with `alg:none` and any signature is accepted. |
| 6 | Weak password hashing | A07 / A02 Cryptographic Failures | `Md5PasswordEncoder` stores unsalted MD5 hashes. |
| 7 | SQL injection | A03 Injection / API8 | `GET /api/documents/search?q=...` concatenates `q` into a native SQL query. Try `q=' OR '1'='1`. |
| 8 | Stored XSS | A03 Injection | The frontend renders document titles/content and user fields with `innerHTML` in `app.js` / `index.html`. Create a document with an HTML/JS payload in its title. |
| 9 | Sensitive data exposure in responses | A01 / A02 | User objects (including `password` hash) are returned by login, register, document responses (nested `owner`) and admin endpoints. |
| 10 | Verbose error messages and stack traces | A05 Security Misconfiguration / A09 | `server.error.include-message=always` and `include-stacktrace=always`. Request a missing document or an invalid role to see a full Java stack trace. |
| 11 | Over-exposed Actuator | A05 Security Misconfiguration / API8 | `/actuator/**` is public and exposes `env`, `beans`, `configprops`, `mappings`, etc. with `show-values: always`. |
| 12 | Permissive CORS | A05 Security Misconfiguration | `SecurityConfig` allows any origin pattern, any method and any header with credentials enabled. |
| 13 | Missing security headers | A05 Security Misconfiguration | `X-Frame-Options` and `X-Content-Type-Options` are disabled; no CSP/HSTS/referrer policy. |
| 14 | Weak authentication controls | A07 / API2 | No rate limiting or lockout, weak password policy, distinct login errors (`User not found` vs `Invalid password`) enabling user enumeration, JWT stored in `localStorage`. |
| 15 | No input validation | API8 / A03 | Document and registration payloads are accepted without Bean Validation constraints; missing titles/content allowed. |
| 16 | Public Swagger / Actuator | A05 | Swagger UI and OpenAPI docs are reachable without authentication. |

The "intended" business rules that are currently broken are: a user must only access their own documents, only an administrator may list users, and self-registration must always create a `USER`.

## Useful commands

```bash
# Follow application logs
docker compose logs -f app

# Stop containers (keeps database volume)
docker compose down

# Stop and delete database volume (seed will run again on next start)
docker compose down -v

# Rebuild image after code changes
docker compose up --build -d
```

## Troubleshooting

- **Port already allocated**: set `APP_PORT` and/or `DB_PORT` as shown above.
- **App exits at startup**: wait for PostgreSQL to become healthy (`docker compose ps`), then check `docker compose logs app`.
- **Swagger returns 403**: make sure you use the host port actually published by Docker (`APP_PORT`, default `8081`).
- **Changed seed data does not appear**: the seeder only runs when the `users` table is empty; use `docker compose down -v`.

## Rapport d'audit et présentation

Le dépôt contient également les livrables de la phase d'audit :

- **Rapport d'audit (PDF)** : [`rapport/rapport.pdf`](rapport/rapport.pdf) — source LaTeX dans [`rapport/rapport.tex`](rapport/rapport.tex), compilation avec `bash rapport/compile.sh`.
- **Présentation de soutenance (Slidev)** : [`presentation/slides.md`](presentation/slides.md) — export PDF dans [`presentation/exports/SecureDocs-Presentation.pdf`](presentation/exports/SecureDocs-Presentation.pdf).
- **Captures d'écran de l'audit** : [`screenshots/`](screenshots/), également copiées dans `rapport/assets/` et `presentation/public/evidence/`.

Pour lancer la présentation localement :

```bash
cd presentation
npm install
npm run dev
```

Pour régénérer l'export PDF : `npm run export` (nécessite Chromium/Playwright). Le rapport se recompile avec `bash rapport/compile.sh` (TeX Live avec `pdflatex`).

Les cinq vulnérabilités confirmées sont : IDOR/BOLA sur les documents, escalade verticale vers l'administration, mass assignment du rôle `ADMIN`, injection SQL dans la recherche et XSS stockée. Les corrections proposées sont décrites dans le rapport ; elles ne sont pas encore appliquées dans cette version.
