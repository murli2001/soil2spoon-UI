# Going live — step-by-step

This guide gets your Soil2Spoon site **live** so you have a public URL (needed later for payment gateway webhooks and redirects). You already use **Supabase** as the production database; here we deploy the **backend** and **frontend** to a host and point them at each other.

---

## What you need

| Item | Notes |
|------|--------|
| **Supabase project** | Already set up; use same `SUPABASE_DB_PASSWORD` and connection (Session pooler URL in `application-prod.properties`). |
| **Backend host** | Railway, Render, or Fly.io (runs the Spring Boot API). |
| **Frontend host** | Vercel, Netlify, or same platform as backend (serves the React build). |
| **Env vars** | Set on the backend host (see below). |

---

## Option 1: Backend on Railway, Frontend on Vercel (recommended)

Simple split: backend + DB config on Railway, frontend on Vercel. No need for Railway Postgres — use **Supabase** as the database.

### Step 1: Deploy the backend (Railway)

1. Go to [railway.app](https://railway.app) → **New Project**.
2. **Add Service** → **GitHub Repo** → select your repo.
3. Set **Root Directory** to `backend` (so the service builds from the `backend/` folder).
4. Railway will detect `backend/Dockerfile`. If not, set **Dockerfile Path** to `Dockerfile`.
5. In the service → **Variables**, add:

   | Variable | Value |
   |----------|--------|
   | `SPRING_PROFILES_ACTIVE` | `prod` |
   | `SUPABASE_DB_PASSWORD` | Your Supabase database password |
   | `JWT_SECRET` | Long random string (e.g. run `openssl rand -base64 32`) |
   | `APP_FRONTEND_BASE_URL` | Leave **empty** for now; set after Step 2 |
   | `APP_CORS_ALLOWED_ORIGINS` | Leave **empty** for now; set after Step 2 |

   If your Supabase connection URL is different from the one in `application-prod.properties` (e.g. different region), add:

   | Variable | Value |
   |----------|--------|
   | `SPRING_DATASOURCE_URL` | Your Supabase JDBC URL (Session pooler, with `?sslmode=require&prepareThreshold=0&...`) |
   | `SPRING_DATASOURCE_USERNAME` | e.g. `postgres.xxxxx` (from Supabase) |

6. **Deploy**. Railway will build the Docker image and run the backend. Note the **public URL** (e.g. `https://soil2spoon-backend.up.railway.app`). You may need to open **Settings** → **Networking** → **Generate Domain** if no URL is shown.

### Step 2: Deploy the frontend (Vercel)

1. Go to [vercel.com](https://vercel.com) → **Add New** → **Project** → import your repo.
2. **Root Directory**: leave as repo root (frontend is at root).
3. **Build and Output**:
   - Framework Preset: **Vite**
   - Build Command: `npm run build`
   - Output Directory: `dist`
4. **Environment Variables** → add:
   - `VITE_API_URL` = your **backend URL** from Step 1 (e.g. `https://soil2spoon-backend.up.railway.app`) — no trailing slash.
5. **Deploy**. Note the frontend URL (e.g. `https://soil2spoon.vercel.app`).

### Step 3: Wire backend to frontend

1. In **Railway** → your backend service → **Variables**:
   - `APP_FRONTEND_BASE_URL` = your Vercel URL (e.g. `https://soil2spoon.vercel.app`) — no trailing slash.
   - `APP_CORS_ALLOWED_ORIGINS` = same value (e.g. `https://soil2spoon.vercel.app`).
2. **Redeploy** the backend so it picks up the new vars.

Your site is now live: users open the Vercel URL; the React app calls the Railway backend; the backend uses Supabase.

### Step 4 (optional): First admin user in production

If the production database has no admin yet, set these **once** in Railway backend variables (then remove after first deploy):

- `APP_ADMIN_EMAIL` = e.g. `admin@yourdomain.com`
- `APP_ADMIN_PASSWORD` = initial password
- `APP_ADMIN_NAME` = e.g. `Admin`

`ProdAdminSeeder` will create the user on startup. Remove these vars after the admin exists.

### Step 5 (optional): Password reset and mail

To send password-reset emails from production, add to Railway backend:

- `SPRING_MAIL_HOST`, `SPRING_MAIL_PORT`, `SPRING_MAIL_USERNAME`, `SPRING_MAIL_PASSWORD` (your SMTP or SendGrid etc.)

`APP_FRONTEND_BASE_URL` is already set, so the reset link in the email will point to your Vercel site.

---

## Option 2: Both on Railway (same platform)

1. **New Project** on Railway.
2. **Backend**: Add Service → GitHub Repo → Root Directory `backend` → use `backend/Dockerfile`. Set variables as in Option 1 (Supabase vars, `JWT_SECRET`; leave `APP_FRONTEND_BASE_URL` and `APP_CORS_ALLOWED_ORIGINS` empty).
3. Deploy backend → note backend URL.
4. **Frontend**: Add Service → same repo → Root Directory **empty** (repo root). Configure as **Static Site** (Nixpacks):
   - Build Command: `npm install && npm run build`
   - Output Directory: `dist`
   - Add variable: `VITE_API_URL` = backend URL
5. Deploy frontend → note frontend URL.
6. Backend → Variables: set `APP_FRONTEND_BASE_URL` and `APP_CORS_ALLOWED_ORIGINS` to the frontend URL → redeploy backend.

---

## Option 3: Backend on Render, Frontend on Vercel/Netlify

Same as Option 1, but use [Render](https://render.com) for the backend:

1. **New Web Service** → connect repo → Root Directory `backend`.
2. **Environment**: Docker; Dockerfile path `Dockerfile` (relative to root dir).
3. Add the same env vars as Railway (Supabase, `JWT_SECRET`, then after frontend deploy: `APP_FRONTEND_BASE_URL`, `APP_CORS_ALLOWED_ORIGINS`).
4. Deploy → note backend URL.
5. Deploy frontend on Vercel or Netlify with `VITE_API_URL` = backend URL.
6. Set CORS and frontend base URL on the backend and redeploy.

---

## Checklist before going live

- [ ] Supabase project is running and connection works (e.g. you’ve run backend with `prod` profile locally with `run-backend-prod.ps1`).
- [ ] Backend Dockerfile builds (e.g. `docker build -t s2s-backend ./backend` from repo root).
- [ ] Backend deployed with `SPRING_PROFILES_ACTIVE=prod`, `SUPABASE_DB_PASSWORD`, `JWT_SECRET`.
- [ ] Frontend deployed with `VITE_API_URL` = backend URL (build-time).
- [ ] Backend has `APP_CORS_ALLOWED_ORIGINS` and `APP_FRONTEND_BASE_URL` set to the frontend URL.
- [ ] (Optional) Admin user created via `APP_ADMIN_EMAIL` / `APP_ADMIN_PASSWORD` on first deploy.
- [ ] (Optional) SMTP configured if you need password-reset emails.

---

## After you’re live

You’ll have:

- **Frontend URL** (e.g. `https://soil2spoon.vercel.app`) — this is your “live” site.
- **Backend URL** (e.g. `https://soil2spoon-backend.up.railway.app`) — use this for Razorpay webhook URL later: `https://your-backend-url/api/webhooks/razorpay`.

You can then add payment integration (see [PAYMENT_GATEWAY.md](PAYMENT_GATEWAY.md)) using these URLs.
