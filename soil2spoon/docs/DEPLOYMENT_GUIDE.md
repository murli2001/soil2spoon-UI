# Soil2Spoon — Deployment Guide (Frontend + Backend)

This guide explains **where** to deploy the frontend and backend, and **how** to do it in two setups: **same platform** (both on one service) or **different platforms** (frontend and backend on separate services).

---

## What you're deploying

| Part | Stack | Notes |
|------|--------|--------|
| **Frontend** | React (Vite) | Static build → served as HTML/JS/CSS. Needs `VITE_API_URL` set at **build time** so the app knows the backend URL. |
| **Backend** | Spring Boot (Java 21) | REST API on port 8081. Needs PostgreSQL, JWT secret, and CORS set to your frontend URL(s). |
| **Database** | PostgreSQL 14+ | Required for backend. Can be on the same platform (add-on) or external (e.g. Supabase, Neon). |

The frontend runs in the user's browser and calls the backend API over HTTPS. The backend must allow the frontend's origin in CORS (`APP_CORS_ALLOWED_ORIGINS`).

---

## Platform options at a glance

| Platform | Backend (Docker/Java) | Frontend (static) | PostgreSQL | Good for |
|----------|------------------------|-------------------|------------|----------|
| **Railway** | Yes (Dockerfile) | Yes (static site or Docker) | Add-on | Same platform: backend + frontend + DB in one project |
| **Render** | Yes (Dockerfile) | Yes (static site) | Add-on | Same platform; free tier with spin-down |
| **Fly.io** | Yes (Dockerfile) | Yes (Docker/static) | Yes (Postgres app) | Same platform; more config, global |
| **Vercel** | No (serverless only) | Yes (excellent) | No | Frontend only; pair backend elsewhere |
| **Netlify** | No (serverless only) | Yes | No | Frontend only; pair backend elsewhere |

**Takeaway:** For **same platform**, use **Railway** or **Render** (or Fly.io). For **different platforms**, put the **backend + DB** on Railway/Render/Fly.io and the **frontend** on **Vercel** or **Netlify**.

---

# Option A: Both frontend and backend on the SAME platform

Use one project so backend, frontend, and (optionally) PostgreSQL live on the same provider. Simplest billing and one dashboard.

## A1. Railway (recommended for same-platform)

Railway lets you add multiple services in one project: a Postgres plugin, a backend service (from Dockerfile), and a frontend service (static or Docker).

### Step 1: Create project and add PostgreSQL

1. Go to [railway.app](https://railway.app), sign in, **New Project**.
2. Click **Add Service** → **Database** → **PostgreSQL**. Railway creates a DB and gives you a connection URL.
3. In the PostgreSQL service, open **Variables** or **Connect** and copy:
   - `DATABASE_URL` (or the raw URL: `postgresql://user:password@host:port/railway`)

You'll map this to Spring's env vars:  
`SPRING_DATASOURCE_URL`, `SPRING_DATASOURCE_USERNAME`, `SPRING_DATASOURCE_PASSWORD`. Railway often exposes `PGHOST`, `PGUSER`, `PGPASSWORD`, `PGDATABASE`, `PGPORT` — you can set:

- `SPRING_DATASOURCE_URL=jdbc:postgresql://${{PGHOST}}:${{PGPORT}}/${{PGDATABASE}}`
- `SPRING_DATASOURCE_USERNAME=${{PGUSER}}`
- `SPRING_DATASOURCE_PASSWORD=${{PGPASSWORD}}`

(or use the single `DATABASE_URL` if your stack supports it; Spring Boot expects separate URL/username/password unless you parse the URL).

### Step 2: Deploy the backend

1. **Add Service** → **GitHub Repo** (or **Empty** and connect repo later).
2. Select your repo; set **Root Directory** to `backend` (so Railway uses `backend/` as context).
3. Railway should detect the Dockerfile in `backend/`. If not, set **Dockerfile Path** to `Dockerfile` (relative to root directory).
4. In the backend service → **Variables**, add:

   | Variable | Value |
   |----------|--------|
   | `SPRING_PROFILES_ACTIVE` | `prod` |
   | `SPRING_DATASOURCE_URL` | From Postgres (e.g. `jdbc:postgresql://host:port/railway`) |
   | `SPRING_DATASOURCE_USERNAME` | Postgres user |
   | `SPRING_DATASOURCE_PASSWORD` | Postgres password |
   | `JWT_SECRET` | Long random string (e.g. `openssl rand -base64 32`) |
   | `APP_FRONTEND_BASE_URL` | **Leave empty for now**; set after frontend is deployed (e.g. `https://your-app.up.railway.app`) |
   | `APP_CORS_ALLOWED_ORIGINS` | **Leave empty for now**; set after frontend is deployed to the same value as frontend URL |

5. Deploy. Railway assigns a URL like `https://your-backend.up.railway.app`. Note it — you'll use it for the frontend and for CORS.

### Step 3: Deploy the frontend (same project)

1. **Add Service** → **GitHub Repo** again (same repo).
2. Set **Root Directory** to **empty** (repo root) so the frontend (Vite) is built.
3. Configure as **Static Site** or **Docker**:
   - **Static (Nixpacks/Node):** Set **Build Command** to `npm install && npm run build`. **Output Directory** to `dist`. **Publish Directory** to `dist`. Add variable `VITE_API_URL` = your backend URL (e.g. `https://your-backend.up.railway.app`). Railway will inject it at build time.
   - **Docker:** Use a Dockerfile in the repo that runs `npm run build` with `VITE_API_URL` and serves `dist` with nginx (see your existing `deploy/frontend.Dockerfile` if you have one). Set build arg `VITE_API_URL` to the backend URL.
4. Deploy. Railway gives the frontend a URL like `https://your-frontend.up.railway.app`.

### Step 4: Wire backend to frontend

1. Backend service → **Variables**:
   - `APP_FRONTEND_BASE_URL` = `https://your-frontend.up.railway.app` (no trailing slash)
   - `APP_CORS_ALLOWED_ORIGINS` = `https://your-frontend.up.railway.app`
2. Redeploy the backend so the new env vars are picked up.

Frontend is already built with `VITE_API_URL` pointing to the backend, so the app will call the correct API. No frontend redeploy needed unless you change the backend URL.

---

## A2. Render (same platform)

Render has **Web Services** (for Docker/backend) and **Static Sites** (for frontend), plus **PostgreSQL** as a separate service.

### Step 1: Create PostgreSQL

1. [render.com](https://render.com) → **Dashboard** → **New** → **PostgreSQL**.
2. Create the DB; note **Internal Database URL** (use this from other Render services) or **External Database URL** (for local/dev). Copy host, user, password, database name for Spring:
   - `SPRING_DATASOURCE_URL=jdbc:postgresql://<host>:<port>/<database>`
   - `SPRING_DATASOURCE_USERNAME`, `SPRING_DATASOURCE_PASSWORD`

### Step 2: Deploy backend

1. **New** → **Web Service**.
2. Connect repo; set **Root Directory** to `backend`.
3. **Environment** = Docker; use existing `backend/Dockerfile`.
4. Add **Environment Variables** (same as Railway): `SPRING_PROFILES_ACTIVE=prod`, `SPRING_DATASOURCE_*`, `JWT_SECRET`, and later `APP_FRONTEND_BASE_URL` and `APP_CORS_ALLOWED_ORIGINS` (frontend URL).
5. Deploy. Note the backend URL (e.g. `https://soil2spoon-backend.onrender.com`).

### Step 3: Deploy frontend

1. **New** → **Static Site**.
2. Connect the same repo; **Root Directory** = leave default (repo root).
3. **Build Command:** `npm install && npm run build`
4. **Publish Directory:** `dist`
5. **Environment** → add `VITE_API_URL` = backend URL (e.g. `https://soil2spoon-backend.onrender.com`).
6. Deploy. Note the frontend URL (e.g. `https://soil2spoon.onrender.com`).

### Step 4: Update backend CORS and frontend URL

In the **backend** Web Service → Environment:

- `APP_CORS_ALLOWED_ORIGINS` = frontend URL (e.g. `https://soil2spoon.onrender.com`)
- `APP_FRONTEND_BASE_URL` = same frontend URL

Redeploy the backend.

---

## A3. Fly.io (same platform)

Fly.io runs Docker containers and has a Postgres offering. You can run backend and frontend as two apps in the same org.

### Backend

1. Install [flyctl](https://fly.io/docs/hands-on/install-flyctl/); log in.
2. From repo root: `cd backend` then `fly launch` (or create `fly.toml`). Use a Dockerfile; Fly will build from `backend/Dockerfile`.
3. Add Postgres: `fly postgres create` (or attach an existing Postgres app). Link it to the backend app so `DATABASE_URL` (or separate vars) is set.
4. Set secrets: `fly secrets set SPRING_PROFILES_ACTIVE=prod JWT_SECRET=...` and datasource + CORS vars. Use the Fly Postgres internal host for `SPRING_DATASOURCE_URL`.
5. Deploy: `fly deploy`. Note the backend URL (e.g. `https://soil2spoon-api.fly.dev`).

### Frontend

1. Either use a Dockerfile that builds the Vite app with `VITE_API_URL` and serves `dist` with nginx, or use Fly’s static asset serving.
2. Set `VITE_API_URL` at build time to the backend URL. Deploy. Note the frontend URL.
3. On the backend app, set `APP_CORS_ALLOWED_ORIGINS` and `APP_FRONTEND_BASE_URL` to the frontend URL and redeploy.

---

# Option B: Frontend and backend on DIFFERENT platforms

Backend (and DB) on one provider; frontend on another. Typical split: **Backend + PostgreSQL on Railway or Render**, **Frontend on Vercel or Netlify**.

## B1. Backend on Railway, Frontend on Vercel

### Backend (Railway)

1. Create a Railway project; add **PostgreSQL** and a **service** from your repo.
2. Root directory = `backend`; use the Dockerfile.
3. Set env: `SPRING_PROFILES_ACTIVE=prod`, `SPRING_DATASOURCE_*` (from Postgres), `JWT_SECRET`, and:
   - `APP_FRONTEND_BASE_URL` = **your Vercel frontend URL** (e.g. `https://soil2spoon.vercel.app`)
   - `APP_CORS_ALLOWED_ORIGINS` = same URL (or comma-separated if you have multiple domains)
4. Deploy and copy the backend URL (e.g. `https://soil2spoon-api.up.railway.app`).

### Frontend (Vercel)

1. Go to [vercel.com](https://vercel.com); import your repo.
2. **Framework Preset:** Vite. **Root Directory:** leave default.
3. **Environment Variables** (for Production, Preview, Development):
   - `VITE_API_URL` = backend URL (e.g. `https://soil2spoon-api.up.railway.app`) — **no trailing slash**
4. Deploy. Vercel builds with `VITE_API_URL` baked in; the site will call your Railway backend.

CORS is already correct because you set `APP_CORS_ALLOWED_ORIGINS` to the Vercel URL. Password-reset emails will use `APP_FRONTEND_BASE_URL` for the link.

---

## B2. Backend on Render, Frontend on Netlify

### Backend (Render)

1. Create a **PostgreSQL** instance and a **Web Service** from your repo (root directory `backend`, Docker).
2. Set env: `SPRING_PROFILES_ACTIVE=prod`, `SPRING_DATASOURCE_*`, `JWT_SECRET`, and:
   - `APP_FRONTEND_BASE_URL` = **your Netlify URL** (e.g. `https://soil2spoon.netlify.app`)
   - `APP_CORS_ALLOWED_ORIGINS` = same
3. Deploy; note backend URL (e.g. `https://soil2spoon-api.onrender.com`).

### Frontend (Netlify)

1. [netlify.com](https://netlify.com) → **Add new site** → **Import from Git** → select repo.
2. **Build command:** `npm run build`
3. **Publish directory:** `dist`
4. **Environment variables** → **Add variable** → `VITE_API_URL` = backend URL (e.g. `https://soil2spoon-api.onrender.com`)
5. Deploy. The built app will call the Render backend; CORS is allowed because you set `APP_CORS_ALLOWED_ORIGINS` to the Netlify URL.

---

## B3. Backend on Railway/Render, Frontend on same or other (summary)

- **Backend:** Always set:
  - `SPRING_PROFILES_ACTIVE=prod`
  - `SPRING_DATASOURCE_URL`, `SPRING_DATASOURCE_USERNAME`, `SPRING_DATASOURCE_PASSWORD`
  - `JWT_SECRET`
  - `APP_CORS_ALLOWED_ORIGINS` = **exact frontend origin(s)** (e.g. `https://your-app.vercel.app`)
  - `APP_FRONTEND_BASE_URL` = same (for password-reset links)
- **Frontend:** Set **at build time**:
  - `VITE_API_URL` = backend API URL (e.g. `https://your-api.up.railway.app`) — no trailing slash

If you change the backend URL, rebuild and redeploy the frontend so `VITE_API_URL` is updated. If you add a new frontend domain (e.g. custom domain), add it to `APP_CORS_ALLOWED_ORIGINS` (comma-separated) and redeploy the backend.

---

# Checklist (any option)

**Backend**

- [ ] PostgreSQL created and connection details available
- [ ] Backend deployed (Dockerfile in `backend/`)
- [ ] Env set: `SPRING_PROFILES_ACTIVE=prod`, `SPRING_DATASOURCE_*`, `JWT_SECRET`
- [ ] After frontend URL is known: `APP_CORS_ALLOWED_ORIGINS` and `APP_FRONTEND_BASE_URL` set to frontend URL
- [ ] Backend URL noted for frontend build

**Frontend**

- [ ] Build uses `VITE_API_URL` = backend URL (set in platform’s build env)
- [ ] Publish directory = `dist` (Vite default)
- [ ] Frontend URL noted and set on backend for CORS and `APP_FRONTEND_BASE_URL`

**Optional (production)**

- [ ] Custom domains configured on both frontend and backend; add domain(s) to `APP_CORS_ALLOWED_ORIGINS`
- [ ] SMTP set on backend for password reset: `SPRING_MAIL_*`, `APP_FRONTEND_BASE_URL` (must match the URL users see)

---

# Quick reference: env vars

| Variable | Where | When |
|----------|--------|------|
| `VITE_API_URL` | Frontend (build env) | Set to backend API URL (no trailing slash). Required so the browser can call the API. |
| `SPRING_PROFILES_ACTIVE` | Backend | `prod` |
| `SPRING_DATASOURCE_URL` | Backend | JDBC URL from your Postgres (e.g. Railway/Render/Fly Postgres) |
| `SPRING_DATASOURCE_USERNAME` | Backend | Postgres user |
| `SPRING_DATASOURCE_PASSWORD` | Backend | Postgres password |
| `JWT_SECRET` | Backend | Long random string (e.g. 32+ bytes) |
| `APP_CORS_ALLOWED_ORIGINS` | Backend | Frontend origin(s), comma-separated (e.g. `https://your-app.vercel.app`) |
| `APP_FRONTEND_BASE_URL` | Backend | Same as frontend URL (for reset-password link in emails) |

This guide covers **where** to deploy (same vs different platforms) and **how** to configure both frontend and backend in each case.
