# Real DB, Docker, and Dev Deployment — DIY Guide

Follow this guide to switch to PostgreSQL, add Docker, and deploy to a dev environment. Do each step in order.

---

## 1. Backend configuration

### 1.1 Add `application-dev-pg.properties`

**File:** `backend/src/main/resources/application-dev-pg.properties`

Create this file with:

- `spring.datasource.url` = `${SPRING_DATASOURCE_URL:jdbc:postgresql://localhost:5432/soil2spoon}`
- `spring.datasource.username` = `${SPRING_DATASOURCE_USERNAME:soil2spoon}`
- `spring.datasource.password` = `${SPRING_DATASOURCE_PASSWORD:soil2spoon}`
- `spring.datasource.driver-class-name` = `org.postgresql.Driver`
- `spring.jpa.hibernate.ddl-auto` = `update`
- `spring.jpa.database-platform` = `org.hibernate.dialect.PostgreSQLDialect`
- `spring.jpa.show-sql` and `format_sql` as in dev if you want
- `app.cors.allowed-origins` from env with default `http://localhost:5173,http://127.0.0.1:5173`
- `app.dev.seed.force` from env, default `false`
- `app.frontend.base-url` from env, default `http://localhost:5173`

### 1.2 Update DevDataLoader

**File:** `backend/src/main/java/com/soil2spoon/config/DevDataLoader.java`

Change:

```java
@Profile("dev")
```

to:

```java
@Profile({"dev", "dev-pg"})
```

So the seed runs for both `dev` and `dev-pg` when those profiles are active.

### 1.3 Update `application-prod.properties`

**File:** `backend/src/main/resources/application-prod.properties`

- Add: `app.cors.allowed-origins=${APP_CORS_ALLOWED_ORIGINS:}`
- In comments, document that DB is from env: `SPRING_DATASOURCE_URL`, `SPRING_DATASOURCE_USERNAME`, `SPRING_DATASOURCE_PASSWORD` (and optionally `SPRING_DATASOURCE_DRIVER_CLASS_NAME=org.postgresql.Driver`). No secrets in the file.

### 1.4 Document env vars

- **Root `.env.example`:** Add commented lines for `SPRING_DATASOURCE_URL`, `SPRING_DATASOURCE_USERNAME`, `SPRING_DATASOURCE_PASSWORD`, and `APP_CORS_ALLOWED_ORIGINS` (with short descriptions).
- **`docs/backend/README.md`:** In “Configuration and environment”, add a row for `application-dev-pg.properties` (when `dev-pg` is active, PostgreSQL + dev seed). In the env table, add `SPRING_DATASOURCE_*` and `APP_CORS_ALLOWED_ORIGINS`. Update “When to use which” to include “Local or dev deploy (PostgreSQL)” with `dev-pg`.

---

## 2. Docker setup

### 2.1 Backend Dockerfile

**File:** `backend/Dockerfile`

- **Build stage:** Use Maven (e.g. `maven:3.9-eclipse-temurin-21-alpine`). Copy `pom.xml`, run `mvn dependency:go-offline -B`, copy `src`, run `mvn package -B -DskipTests`.
- **Run stage:** Use `eclipse-temurin:21-jre-alpine`. Install `wget` for healthcheck. Copy the JAR from build stage (e.g. `target/*.jar` → `app.jar`). Optionally add a non-root user. `EXPOSE 8081`. `ENTRYPOINT ["java", "-jar", "app.jar"]`.

Profile and DB URL are provided at runtime via env (e.g. `SPRING_PROFILES_ACTIVE`, `SPRING_DATASOURCE_*`).

### 2.2 Backend .dockerignore

**File:** `backend/.dockerignore`

Add: `target`, `.git`, `*.md`, `.env`, `.env.*` so the build context stays small.

### 2.3 docker-compose.yml

**File:** `docker-compose.yml` (project root)

**Services:**

- **postgres**
  - Image: `postgres:16-alpine`
  - Env: `POSTGRES_DB`, `POSTGRES_USER`, `POSTGRES_PASSWORD` (from `.env` or defaults, e.g. `soil2spoon` / `soil2spoon` / `soil2spoon`)
  - Volume for data persistence
  - Port: `5432:5432`
  - Healthcheck: `pg_isready`

- **backend**
  - Build: `context: ./backend`, `dockerfile: Dockerfile`
  - Env: `SPRING_PROFILES_ACTIVE=dev-pg` (or from `.env`), `SPRING_DATASOURCE_URL=jdbc:postgresql://postgres:5432/<POSTGRES_DB>`, `SPRING_DATASOURCE_USERNAME`, `SPRING_DATASOURCE_PASSWORD`, `JWT_SECRET`, `APP_CORS_ALLOWED_ORIGINS`, `APP_FRONTEND_BASE_URL` (all from `.env` or defaults)
  - Port: `8081:8081`
  - `depends_on: postgres` with `condition: service_healthy`
  - Healthcheck: e.g. `wget` to `http://localhost:8081/api/health`

- **frontend (optional)**  
  - Build: context project root, Dockerfile e.g. `deploy/frontend.Dockerfile`, build arg `VITE_API_URL` (backend URL for browser).
  - Serve `dist` with `nginx:alpine`.
  - Port e.g. `5174:80`, `depends_on: backend`.

### 2.4 Deploy env example

**File:** `deploy/.env.example` (or document in root `.env.example`)

List all vars used by Docker/deploy:

- `POSTGRES_DB`, `POSTGRES_USER`, `POSTGRES_PASSWORD`
- `SPRING_PROFILES_ACTIVE`
- `SPRING_DATASOURCE_URL`, `SPRING_DATASOURCE_USERNAME`, `SPRING_DATASOURCE_PASSWORD` (for when you override in compose)
- `JWT_SECRET`
- `APP_CORS_ALLOWED_ORIGINS`, `APP_FRONTEND_BASE_URL`
- `VITE_API_URL` (for frontend build)

### 2.5 Optional: frontend Dockerfile and nginx

- **`deploy/frontend.Dockerfile`:** Multi-stage: Node to run `npm ci` and `npm run build` with `VITE_API_URL` build arg; then copy `dist` into `nginx:alpine` and serve it.
- **`deploy/nginx.conf`:** SPA config: `try_files $uri $uri/ /index.html;` for client-side routing.
- **Root `.dockerignore`:** When building frontend with context `.`, ignore `node_modules`, `backend`, `.git`, `dist`, etc.

---

## 3. Documentation updates

### 3.1 docs/README.md (project overview)

- **Table of contents:** Add links to “Running with PostgreSQL”, “Docker (local and dev deploy)”, “Deploying to Railway or Render (dev)”.
- **New section: Running with PostgreSQL**
  - Start Postgres (e.g. `docker compose up -d postgres` or any PG 14+).
  - Run backend with `SPRING_PROFILES_ACTIVE=dev-pg` and `SPRING_DATASOURCE_*` set (or use defaults in `application-dev-pg.properties`).
  - Frontend: `VITE_API_URL=http://localhost:8081`, run as usual. Mention that schema is created/updated by JPA and dev users (test@ / admin@) are seeded.
- **New section: Docker (local and dev deploy)**
  - Copy `deploy/.env.example` to `.env`, then `docker compose up -d`. Backend on 8081, profile `dev-pg`, seed on first start.
  - Alternative: only `docker compose up -d postgres`, run backend locally with `dev-pg` and same DB URL.
  - Optional: uncomment frontend service and set `VITE_API_URL` to backend URL (e.g. public dev URL).
- **New section: Deploying to Railway or Render (dev)**
  - Create project, add PostgreSQL, get connection URL.
  - Deploy backend from repo (use `backend/Dockerfile`). Set env: `SPRING_PROFILES_ACTIVE=prod` (or `dev-pg` for first-time seed), `SPRING_DATASOURCE_*`, `JWT_SECRET`, `APP_CORS_ALLOWED_ORIGINS` (frontend URL), `APP_FRONTEND_BASE_URL`.
  - Deploy frontend (e.g. Vercel/Netlify/same platform) with `VITE_API_URL` = deployed backend URL at **build time**.
  - If using `prod` profile: one-time seed by running backend once with `dev-pg` and the same DB URL (e.g. locally or one-off job), then run with `prod` afterward.
- **Environment variables table:** Add rows for `SPRING_DATASOURCE_URL` / `USERNAME` / `PASSWORD` and `APP_CORS_ALLOWED_ORIGINS`.

### 3.2 docs/backend/README.md

- **Config table:** Add row for `application-dev-pg.properties` (when `dev-pg` is active).
- **When to use which:** Add “Local or dev deploy (PostgreSQL)” → `dev-pg`; keep “Production” → `prod`.
- **Env table:** Add `SPRING_DATASOURCE_*`, `APP_CORS_ALLOWED_ORIGINS`; mention `APP_DEV_SEED_FORCE` for dev/dev-pg.
- **Populating the database:** Mention that seed runs for both `dev` and `dev-pg`; re-seed with `app.dev.seed.force` or `APP_DEV_SEED_FORCE`.
- **New short section: Docker and deployment**  
  - Backend has a Dockerfile; use with root `docker-compose.yml` or deploy image to Railway/Render. Set `SPRING_PROFILES_ACTIVE`, `SPRING_DATASOURCE_*`, `JWT_SECRET`, `APP_CORS_ALLOWED_ORIGINS` in the platform. Link to [docs/README.md](README.md) for PostgreSQL, Docker, and Railway/Render steps.

---

## 4. Platform choice (for your reference)

- **Railway or Render** are the recommended starting point for dev: add PostgreSQL, deploy from Dockerfile, set env in the dashboard.
- **Fly.io** is an alternative (Docker + Postgres, more config).
- **AWS / GCP / Azure** when you need production-grade control and compliance.

---

## 5. Checklist

- [ ] `application-dev-pg.properties` created
- [ ] `DevDataLoader` updated to `@Profile({"dev", "dev-pg"})`
- [ ] `application-prod.properties` has `app.cors.allowed-origins` from env and DB/CORS documented
- [ ] Root `.env.example` and `docs/backend/README.md` document `SPRING_DATASOURCE_*` and `APP_CORS_ALLOWED_ORIGINS`
- [ ] `backend/Dockerfile` and `backend/.dockerignore` added
- [ ] `docker-compose.yml` with postgres + backend (and optional frontend)
- [ ] `deploy/.env.example` (or equivalent) lists deploy vars
- [ ] Optional: `deploy/frontend.Dockerfile`, `deploy/nginx.conf`, root `.dockerignore`
- [ ] docs/README.md: “Running with PostgreSQL”, “Docker”, “Deploying to Railway/Render”, env table
- [ ] docs/backend/README.md: config table, “When to use which”, env table, “Docker and deployment”, seed note

Done. Use this guide as your single source of steps; adjust paths and names to match your repo.
