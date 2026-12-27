# SecureDocs

SecureDocs is a simple confidential document management web application built for the module **Sécurité des applications** (ENSET Mohammedia). It exposes a REST API protected by JWT, a minimal HTML/CSS/JavaScript interface, PostgreSQL storage and OpenAPI/Swagger documentation.

The repository contains two states of the project:

- **Initial vulnerable version (v1.0)** — developed intentionally without protections for the offensive audit. It is preserved in history under the tag `vulnerable-v1` (commit `77a13b0`) and documented by the audit report and the Slidev presentation.
- **Secured version** — current `main` branch (also available as the `secured` branch). It implements the fixes for the five confirmed vulnerabilities and the related baseline hardening.

All users and documents are fictitious. The application is intended to run locally only.

## Features

- User registration and login with JWT authentication
- Two roles: `USER` and `ADMIN`
- Document CRUD (`create`, read, update, delete) and search
- Users can only access and manage their own documents; administrators can access all documents
- Admin-only user listing (`GET /api/admin/users`)
- Minimal frontend served by Spring Boot (login, register, documents, admin panel)
- Swagger UI / OpenAPI documentation
- Seed data: 2 regular users and 1 administrator
- Docker Compose deployment (application + PostgreSQL)

## Tech stack

- Java 21, Spring Boot 3.4.1
- Spring Security, JWT (HS256) with signature and expiry verification
- Spring Data JPA / Hibernate
- PostgreSQL 16
- springdoc-openapi (Swagger UI)
- Spring Boot Actuator (health/info only)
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
  |- AuthController      (/api/auth)
  |- DocumentController  (/api/documents)
  |- AdminController     (/api/admin, ADMIN only)
  |- GlobalExceptionHandler
  |- DataSeeder (demo data on first start)
        |
        | JDBC
        v
PostgreSQL (port 5432)
```

## Prerequisites

- Docker Engine 24+ and Docker Compose v2
- Nothing else for the Docker path (Maven and Java are only needed inside the build image)

## Installation and startup

```bash
cd securedocs
docker compose up --build -d
```

Check that the containers are healthy:

```bash
docker compose ps
docker compose logs -f app
```

Open:

- Web interface: <http://localhost:8081>
- Swagger UI: <http://localhost:8081/swagger-ui.html>
- OpenAPI JSON: <http://localhost:8081/v3/api-docs>
- Actuator health: <http://localhost:8081/actuator/health>

The app listens on container port `8080`. It is published on host port `8081` by default. Change the ports if needed:

```bash
APP_PORT=9090 DB_PORT=5433 docker compose up --build -d
```

> **Switching from the vulnerable version:** password hashes changed from MD5 to BCrypt. If you already have a PostgreSQL volume from the vulnerable version, reset it once before starting the secured version:
>
> ```bash
> docker compose down -v
> docker compose up --build -d
> ```

### Test accounts

| Username | Password       | Role  | Email                |
|----------|----------------|-------|----------------------|
| `alice`  | `Password123!` | USER  | alice@example.test   |
| `bob`    | `Password123!` | USER  | bob@example.test     |
| `admin`  | `Admin123!`    | ADMIN | admin@example.test   |

Seed documents (fictitious): 2 for Alice (IDs 1, 2), 1 for Bob (ID 3), 1 for Admin (ID 4).

### Environment variables

| Variable | Default | Purpose |
|----------|---------|---------|
| `JWT_SECRET` | local demo secret in `application.yml` / `docker-compose.yml` | HMAC secret; must be at least 32 characters. Override for any real deployment. |
| `JWT_EXPIRATION_SECONDS` | `86400` | Token lifetime. |
| `APP_CORS_ORIGINS` | `http://localhost:8081,http://127.0.0.1:8081` | Comma-separated allowed origins. |
| `SPRING_DATASOURCE_URL`, `SPRING_DATASOURCE_USERNAME`, `SPRING_DATASOURCE_PASSWORD` | local PostgreSQL | Database connection. |
| `APP_PORT` | `8081` | Host port for the web app. |
| `DB_PORT` | `5432` | Host port for PostgreSQL. |

### Run without Docker (optional)

Requirements: Java 21, Maven 3.9+, a running PostgreSQL database named `securedocs` with user `securedocs` / password `securedocs`.

```bash
mvn spring-boot:run
```

### Reset the database

Seed data is inserted only when the `users` table is empty.

```bash
docker compose down -v
docker compose up --build -d
```

## API overview

| Method | Endpoint                      | Access              | Description                                     |
|--------|-------------------------------|---------------------|-------------------------------------------------|
| POST   | `/api/auth/register`          | Public              | Register a `USER` and receive a JWT             |
| POST   | `/api/auth/login`             | Public              | Login and receive a JWT                         |
| GET    | `/api/documents`              | Authenticated       | List own documents (all for `ADMIN`)            |
| GET    | `/api/documents/{id}`         | Owner or `ADMIN`    | Get one document (404 otherwise)                |
| POST   | `/api/documents`              | Authenticated       | Create a document owned by the current user     |
| PUT    | `/api/documents/{id}`         | Owner or `ADMIN`    | Update a document (404 otherwise)               |
| DELETE | `/api/documents/{id}`         | Owner or `ADMIN`    | Delete a document (404 otherwise)               |
| GET    | `/api/documents/search?q=...` | Authenticated       | Search own documents (all for `ADMIN`)          |
| GET    | `/api/admin/users`            | `ADMIN`             | List all users                                  |
| GET    | `/api/admin/users/{id}`       | `ADMIN`             | Get one user                                    |
| DELETE | `/api/admin/users/{id}`       | `ADMIN`             | Delete a user (409 if the user owns documents)  |

## Security fixes in the secured version

| # | Vulnerability (vulnerable v1) | Fix implemented |
|---|-------------------------------|-----------------|
| 1 | IDOR / BOLA on `/api/documents/{id}` and listing all documents | Every document operation resolves the document by owner (or allows `ADMIN`); non-owned documents return `404`; `GET /api/documents` and search are scoped to the owner for `USER`. |
| 2 | Vertical escalation: `/api/admin/**` required only authentication | `/api/admin/**` requires `ROLE_ADMIN` in the filter chain and `@PreAuthorize("hasRole('ADMIN')")` on `AdminController`; non-admin receives `403`, unauthenticated receives `401`. |
| 3 | Mass assignment of `role` at registration | `RegisterRequest` no longer has a `role` field, the server forces `Role.USER`, and unknown JSON properties are rejected with `400`. |
| 4 | SQL injection in document search | The search uses parameterized JPA native queries (`:q`, `:ownerId`); the query string is length-limited and scoped by owner. |
| 5 | Stored XSS in the document list | The frontend builds all DOM nodes with `textContent` and no `innerHTML`; inline event handlers were removed; a strict `Content-Security-Policy` is sent. |

Additional baseline hardening included in the secured version:

- JWT signature (`HS256`), algorithm and expiration are verified; invalid/tampered/expired tokens are rejected; the user's role is loaded from the database, not from the token.
- Passwords are hashed with BCrypt and never serialized in API responses.
- Login errors are identical for unknown users and wrong passwords.
- Actuator exposes only `health` and `info` without details.
- CORS uses an explicit allowlist of origins, methods and headers.
- Security headers include CSP, `X-Content-Type-Options`, `X-Frame-Options: DENY` and `Referrer-Policy`.
- Error responses no longer contain stack traces or internal details.
- JWT secret is configurable through `JWT_SECRET`.

## Verification commands (after fixes)

Run these against the secured application. On the host use `BASE=http://localhost:8081`; from the Kali VM use `BASE=http://10.0.2.2:8081`.

```bash
BASE=http://localhost:8081

ALICE_TOKEN=$(curl -s -X POST $BASE/api/auth/login \
  -H 'Content-Type: application/json' \
  -d '{"username":"alice","password":"Password123!"}' \
  | python3 -c 'import sys,json;print(json.load(sys.stdin)["token"])')

ADMIN_TOKEN=$(curl -s -X POST $BASE/api/auth/login \
  -H 'Content-Type: application/json' \
  -d '{"username":"admin","password":"Admin123!"}' \
  | python3 -c 'import sys,json;print(json.load(sys.stdin)["token"])')
```

### 1. IDOR / BOLA — expected: `404` for Bob/Admin docs, own docs `200`

```bash
curl -s $BASE/api/documents -H "Authorization: Bearer $ALICE_TOKEN"
# Expected: only Alice's documents (IDs 1 and 2)

curl -i $BASE/api/documents/3 -H "Authorization: Bearer $ALICE_TOKEN"
# Expected: HTTP 404

curl -i $BASE/api/documents/4 -H "Authorization: Bearer $ALICE_TOKEN"
# Expected: HTTP 404

curl -i -X PUT $BASE/api/documents/3 \
  -H "Authorization: Bearer $ALICE_TOKEN" \
  -H 'Content-Type: application/json' \
  -d '{"title":"hacked","content":"x"}'
# Expected: HTTP 404

curl -i -X DELETE $BASE/api/documents/3 -H "Authorization: Bearer $ALICE_TOKEN"
# Expected: HTTP 404

curl -i $BASE/api/documents/1 -H "Authorization: Bearer $ALICE_TOKEN"
# Expected: HTTP 200 (own document)

curl -i $BASE/api/documents/3 -H "Authorization: Bearer $ADMIN_TOKEN"
# Expected: HTTP 200 (admin access)
```

### 2. Privilege escalation — expected: Alice `403`, Admin `200`, no token `401`

```bash
curl -i $BASE/api/admin/users -H "Authorization: Bearer $ALICE_TOKEN"
# Expected: HTTP 403 Forbidden

curl -i $BASE/api/admin/users -H "Authorization: Bearer $ADMIN_TOKEN"
# Expected: HTTP 200

curl -i $BASE/api/admin/users
# Expected: HTTP 401 Unauthorized
```

### 3. Mass assignment — expected: `400`, no ADMIN account created

```bash
curl -i -X POST $BASE/api/auth/register \
  -H 'Content-Type: application/json' \
  -d '{"username":"eve","password":"x","email":"e@e.test","role":"ADMIN"}'
# Expected: HTTP 400 Bad Request

# Normal registration still works and always creates a USER
curl -i -X POST $BASE/api/auth/register \
  -H 'Content-Type: application/json' \
  -d '{"username":"charlie","password":"Password123!","email":"charlie@example.test"}'
# Expected: HTTP 201, "role":"USER", no "password" field in response
```

### 4. SQL injection — expected: no injection, results scoped to owner

```bash
curl -s -G $BASE/api/documents/search \
  --data-urlencode "q=' OR '1'='1" \
  -H "Authorization: Bearer $ALICE_TOKEN"
# Expected: [] (payload treated as literal text)

curl -s "$BASE/api/documents/search?q=financier" -H "Authorization: Bearer $ALICE_TOKEN"
# Expected: [] (Bob's document is not visible to Alice)

curl -s "$BASE/api/documents/search?q=financier" -H "Authorization: Bearer $ADMIN_TOKEN"
# Expected: Bob's "Rapport financier Q4" document
```

With sqlmap (Kali):

```bash
sqlmap -u "$BASE/api/documents/search?q=test" \
  -H "Authorization: Bearer $ALICE_TOKEN" \
  -p q --batch --dbms=PostgreSQL --level=1 --risk=1
# Expected: "all tested parameters do not appear to be injectable"
```

### 5. Stored XSS — expected: payload shown as text, no alert, CSP present

```bash
curl -i -X POST $BASE/api/documents \
  -H "Authorization: Bearer $ALICE_TOKEN" \
  -H 'Content-Type: application/json' \
  -d '{"title":"<img src=x onerror=alert(document.domain)>","content":"xss test"}'
# Expected: HTTP 201; document stored literally

curl -sI $BASE/ | grep -i content-security-policy
# Expected: Content-Security-Policy: ... script-src 'self' ...
```

Open <http://localhost:8081>, log in as Alice and reload the list: the title must be displayed as literal text and no alert must appear. Remove the test document afterwards via the UI (Delete) or API.

### Extra checks

```bash
# Password hashes are never returned
curl -s -X POST $BASE/api/auth/login -H 'Content-Type: application/json' \
  -d '{"username":"alice","password":"Password123!"}'
# Expected: user has no "password" field

# Tampered JWT is rejected
curl -i $BASE/api/documents -H "Authorization: Bearer eyJhbGciOiJub25lIn0.eyJzdWIiOiJhbGljZSJ9.x"
# Expected: HTTP 401

# Actuator env is not exposed
curl -i $BASE/actuator/env
# Expected: HTTP 401 (endpoint not exposed)

# CORS does not reflect arbitrary origins
curl -s -D - -o /dev/null $BASE/api/documents \
  -H 'Origin: http://evil.test' -H "Authorization: Bearer $ALICE_TOKEN" | grep -i access-control
# Expected: no Access-Control-Allow-Origin header

# Errors do not leak stack traces
curl -s $BASE/api/documents/999 -H "Authorization: Bearer $ALICE_TOKEN"
# Expected: {"status":404,"error":"Not Found","message":"Document not found"}
```

## Audit report and presentation

The repository also contains the deliverables of the audit phase (they document the initial vulnerable version):

- **Audit report (PDF)**: [`rapport/rapport.pdf`](rapport/rapport.pdf) — LaTeX source in [`rapport/rapport.tex`](rapport/rapport.tex), build with `bash rapport/compile.sh`.
- **Slidev presentation**: [`presentation/slides.md`](presentation/slides.md) — PDF export in [`presentation/exports/SecureDocs-Presentation.pdf`](presentation/exports/SecureDocs-Presentation.pdf).
- **Audit screenshots**: [`screenshots/`](screenshots/), also copied into `rapport/assets/` and `presentation/public/evidence/`.

Run the presentation locally:

```bash
cd presentation
npm install
npm run dev
```

Regenerate the PDF export with `npm run export` (requires Chromium/Playwright).

## Project structure

```
securedocs/
├── pom.xml
├── Dockerfile
├── docker-compose.yml
├── README.md
├── screenshots/                  # audit evidence from the vulnerable version
├── rapport/                      # LaTeX audit report and compiled PDF
├── presentation/                 # Slidev presentation and PDF export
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
    │   │   ├── AdminController.java
    │   │   └── GlobalExceptionHandler.java
    │   ├── dto/
    │   ├── model/
    │   ├── repository/
    │   └── security/
    │       ├── JwtService.java
    │       └── JwtAuthFilter.java
    └── resources/
        ├── application.yml
        └── static/
            ├── index.html
            ├── app.js
            └── styles.css
```

## Useful commands

```bash
# Follow application logs
docker compose logs -f app

# Stop containers (keeps database volume)
docker compose down

# Stop and delete database volume (seed runs again on next start)
docker compose down -v

# Rebuild image after code changes
docker compose up --build -d
```

## Troubleshooting

- **Port already allocated**: set `APP_PORT` and/or `DB_PORT`.
- **App exits at startup**: wait for PostgreSQL to become healthy (`docker compose ps`), then check `docker compose logs app`.
- **Login fails after switching from the vulnerable version**: reset the volume (`docker compose down -v && docker compose up --build -d`) because password hashes are now BCrypt.
- **XSS test payload remains in the list**: delete the test document or reset the database.
