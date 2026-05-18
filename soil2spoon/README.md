# Soil2Spoon

Full-stack e-commerce for Soil2Spoon — Indian spices, pastes, and powders. **React 18 + Vite 7** frontend and **Spring Boot 3 + Java 21** backend: catalog (**product variants** and **volume pack pricing** on detail pages), cart (optional **`pricingTierId`** per line), auth, checkout, saved addresses, orders, reviews, FAQs, policies, contact content, **home hero banners**, **promo codes**, and **admin** tools (products with catalog extras—discount %, fees, stock—and categories, users, **order fulfilment**).

**Session model:** Login and signup set **HttpOnly cookies**; the client keeps a short-lived **access token** in session storage for `Authorization: Bearer` calls and **automatic refresh** on `401` via `POST /api/auth/refresh`. Logout calls `POST /api/auth/logout`.

**Variants API:** `GET /api/products/{slug}` returns **`variants`** (summaries); the storefront loads pack options from **`GET /api/variants/{id}/pricing-options`** (public).

**Orders:** Customers see **order status** and a **progress** view on the order detail page, and can download a **PDF invoice** (`GET /api/orders/{id}/invoice`). **Checkout** sends shipping fields and optional **`couponCode`** on **`POST /api/orders`**; coupons are validated and persisted on the order. **Admins** use **`/admin/orders`** to list every order and update status (linked from the dashboard when the user has role `ADMIN`).

**Coupons:** Shoppers validate codes at checkout against `GET /api/coupons/by-code/{code}`. Creating and listing coupons is available at **`/api/admin/coupons`** (no dedicated admin UI — use the API or a REST client).

---

## Documentation

| Doc | Contents |
|-----|----------|
| **[docs/README.md](docs/README.md)** | Overview, env vars, features, Docker, deployment |
| **[docs/INDEX.md](docs/INDEX.md)** | All documentation files |
| **[docs/backend/README.md](docs/backend/README.md)** | REST API reference and backend configuration |

---

## Prerequisites

- **Node.js 20+** (for Vite 7), **npm**
- **Java 21** and **Maven** (backend)
- **PostgreSQL** (local Docker via `docker compose`, or a hosted URL — see [.env.example](.env.example))

---

## Quick start

1. **Environment** — Copy `.env.example` to `.env` and set `VITE_API_URL=http://localhost:8081`. For a local database use `docker compose up -d postgres` (see [Docker](#docker)).

2. **Backend** — From repo root: `.\run-backend-dev.ps1` loads `.env` and starts Spring Boot **on port 8081**. Or: `cd backend && mvn spring-boot:run`.

3. **Frontend** — `npm install`, then `npm run dev`. The Vite dev server proxies `/api` to `http://localhost:8081` automatically in development.

Dev profile seed users: **test@soil2spoon.com** / `password123`, admin **admin@soil2spoon.com** / `admin123`.

---

## NPM scripts

| Command | Purpose |
|---------|---------|
| `npm run dev` | Vite dev server (default port 5173) |
| `npm run build` | Production build → `dist/` |
| `npm run preview` | Serve the production build locally |

---

## Repo layout

```
soil2spoon/
├── src/                      # React app (api/, components/, context/, data/)
├── public/                   # Static assets
├── backend/                  # Spring Boot API (Maven)
│   └── Dockerfile            # Multi-stage image for the backend
├── .env.example              # Frontend + backend env reference
├── vercel.json               # Optional Vercel /api/* proxy rewrites
└── run-backend-dev.ps1 / run-backend-prod.ps1   # PowerShell helpers
```

For deep dives (routing, Docker, Railway/Render deployment), see **[docs/README.md](docs/README.md)**.
