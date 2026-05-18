# Soil2Spoon

A full-stack e-commerce app for **Soil2Spoon** — authentic Indian spices, pastes, and powders. React (Vite) frontend with a Spring Boot backend. Supports products (**variants** and **volume pack pricing** on detail), cart lines tied to optional **pricing tiers**, auth (cookies + token refresh), checkout (**coupons**), saved addresses, orders (**PDF invoices**, admin fulfilment), content (**home banners**), and address validation (including optional Google Geocoding).

**[Index of all docs →](INDEX.md)**

---

## Full summary

| Layer | Stack | Purpose |
|-------|--------|---------|
| **Frontend** | React 18, Vite 7, React Router v6, Tailwind CSS v4, Framer Motion | UI, routing, cart (Context), auth (session cookies + access-token refresh). Fetches products, categories, reviews, FAQs, content, and **home banners** from the backend when running; product detail loads **`/api/variants/{id}/pricing-options`** for pack picks. |
| **Backend** | Spring Boot 3, Java 21, JPA, PostgreSQL, JWT, Mail | REST API: products (slug detail includes **`variants`**; list payloads stay lean), **variants** (`/api/variants/{id}`, pricing-options), categories, reviews, auth (login/logout/refresh/me), cart (optional **`pricingTierId`** per line), orders (incl. **PDF invoice**), **coupons**, addresses, content (FAQs, policies, contact, site info, **home-banners**). Optional Google Geocoding for address validation. |

**Data flow**

- **Products, categories, reviews** — Fetched from backend (`/api/products`, `/api/categories`, `/api/products/{id}/reviews`, etc.). **`GET /api/products/{slug}`** includes **`variants`** (`id`, `label`, `sortOrder`) when variants exist; **`GET /api/variants/{id}/pricing-options`** returns volume tiers (`pricingTierId`, pack `quantity`, rupee totals, tags like “Best Value”). Frontend uses `src/api/products.js` (`getVariantPricingOptions`) and shows loading/error states; no static product data when backend is used. Only logged-in users can submit reviews (`POST /api/products/{productId}/reviews`). Authors can edit their own review (`PUT /api/products/{productId}/reviews/{reviewId}`). Admins can delete any review (`DELETE /api/admin/products/{productId}/reviews/{reviewId}`).
- **Content** — FAQs, shipping/returns policies, contact info, product-page site information, and **home hero banners** are fetched from `/api/faqs` and `/api/content/*` (including **`/home-banners`**). Frontend falls back to static data in `src/data/` if the API is unavailable.
- **Auth** — Login, signup, forgot/reset password via `/api/auth/*`. HttpOnly session cookies plus a short-lived access token (session storage) sent as `Authorization: Bearer <token>`. Failed requests trigger `POST /api/auth/refresh`; logout uses `POST /api/auth/logout`.
- **Cart** — Synced with backend when logged in (`GET/PUT /api/cart`). Each line may include optional **`pricingTierId`**; when set, **`quantity`** must be a multiple of that tier’s pack size (`minQty`). Responses expose **`pricingTierId`** and **`pricingTierPackQty`** when a tier is stored. Checkout creates an order (`POST /api/orders`) with shipping address and optional **`couponCode`**; cart is cleared after success.
- **Coupons** — Public lookup `GET /api/coupons/by-code/{code}` for checkout validation. Admin list/create `GET/POST /api/admin/coupons` (API-only in this repo; no admin coupon screen).
- **Address validation** — Backend validates shipping address when saving an address or placing an order: required fields, Indian phone (10 digits), pincode (6 digits). If `GOOGLE_GEOCODING_API_KEY` is set, the backend calls Google Geocoding API to verify the address (must resolve in India; pincode must match). Frontend also validates phone and pincode format before submit.

**Environment**

- **Frontend:** Copy `.env.example` to `.env` and set `VITE_API_URL=http://localhost:8081` to point at the backend.
- **Backend:** Reads env at runtime. Key vars: `JWT_SECRET` (production), `GOOGLE_GEOCODING_API_KEY` (optional, for address verification), `APP_FRONTEND_BASE_URL` and SMTP vars for password-reset emails. See [Environment variables](#environment-variables) and [backend/README.md](backend/README.md). Root `.env.example` documents `JWT_SECRET` and `GOOGLE_GEOCODING_API_KEY`; set them in your shell or deployment when running the backend.

**Quick start**

1. **Backend:** `cd backend && mvn spring-boot:run` (default `dev` profile, PostgreSQL from `.env`, port 8081). Or from repo root: `.\run-backend-dev.ps1` to load `.env`.
2. **Frontend:** Copy `.env.example` to `.env`, set `VITE_API_URL=http://localhost:8081`, then `npm install && npm run dev` (e.g. http://localhost:5173).
3. **Dev users (when backend runs with dev profile):**
   - **Test user:** `test@soil2spoon.com` / `password123`
   - **Admin user:** `admin@soil2spoon.com` / `admin123` — full admin API access (products, categories, users, **orders**). In the app: **Your Account** (`/dashboard`) shows **Orders (admin)** (`/admin/orders`), **Manage Products** (`/admin`), **Manage Categories** (`/admin/categories`), and **Manage Users** (`/admin/users`). Product detail pages also allow deleting any review. The admin user is created automatically on every dev startup if missing.

---

## Table of contents

- [Full summary](#full-summary)
- [Technologies used](#technologies-used)
- [Project structure](#project-structure)
- [Features](#features)
- [How the app flows](#how-the-app-flows)
- [Product data](#product-data)
- [Cart](#cart)
- [Auth and password reset](#auth-and-password-reset)
- [Getting started](#getting-started)
- [Running with PostgreSQL](#running-with-postgresql)
- [Docker (local and dev deploy)](#docker-local-and-dev-deploy)
- [Going live (deployment)](#going-live)
- [Git: what to push vs ignore](GIT_IGNORE_AND_OPTIONAL_FILES.md)
- [Deploying to Railway or Render (dev)](#deploying-to-railway-or-render-dev)
- [Using the backend API](#using-the-backend-api)
- [Environment variables](#environment-variables)
- [Routes](#routes)
- [Frontend wiring (summary)](FRONTEND_WIRING.md)

---

## Technologies used

| Technology | Purpose |
|------------|--------|
| **React 18** | UI components and state |
| **Vite 7** | Build tool and dev server |
| **React Router v6** | Client-side routing |
| **Tailwind CSS v4** | Utility-first styling, CSS variables |
| **Framer Motion** | Animations (page enter, hover, stagger) |
| **Context API** | Global cart state (`CartContext`) |

- **Language:** JavaScript (JSX).
- **Data:** When the backend is running, the app uses `src/api/` to load products, categories, reviews, auth, cart, and content (FAQs, shipping/returns/contact policies, site information) from the API. Frontend falls back to static data in `src/data/` when content endpoints are missing or fail. See [Environment variables](#environment-variables).
- **Backend:** Spring Boot 3 (Java 21), JPA, JWT auth, PostgreSQL, mail for password reset, content API (FAQs, policies, contact), optional Google Geocoding for address validation. See [backend/README.md](backend/README.md) for API, configuration, and env vars.

---

## Project structure

```
soil2spoon/
├── index.html
├── package.json
├── vite.config.js
├── .env.example               # Copy to .env; set VITE_API_URL for backend
├── public/
│   ├── soil2spoon.svg
│   ├── soil2spoon_white.svg
│   └── images/                # Product images, textures
└── src/
    ├── main.jsx               # React root, BrowserRouter, AuthProvider, CartProvider, CSS
    ├── App.jsx                # Routes and Layout (lazy-loaded pages)
    ├── index.css              # Tailwind @theme, theme variables
    ├── theme-overrides.css    # Navbar/footer texture, buttons, section overrides
    ├── api/
    │   ├── client.js          # fetchApi, auth token, GET deduplication
    │   ├── auth.js            # login, signup, getMe, forgotPassword, resetPassword
    │   ├── products.js        # categories, products, featured, trending, reviews, getVariantPricingOptions, createProductReview, updateProductReview (auth)
    │   ├── content.js         # getFaqs, getHomeBanners, getShippingPolicy, getReturnsPolicy, getContactInfo, getSiteInformation
    │   ├── coupons.js         # getActiveCouponByCode (checkout)
    │   ├── admin.js           # admin products, categories, users, orders (CRUD + status); admin only
    │   ├── addresses.js       # getAddresses, createAddress, updateAddress (checkout)
    │   ├── orders.js          # getOrders, getOrderById, getOrderInvoiceBlob, createOrder (optional couponCode)
    │   └── cart.js            # getCart, setCart
    ├── context/
    │   ├── AuthContext.jsx    # user, login, signup, logout; session + access token refresh
    │   └── CartContext.jsx    # cart, addToCart, updateQuantity; syncs with backend when logged in
    ├── data/
    │   ├── products.js        # fallback categories/products (when API unused)
    │   ├── reviews.js         # fallback getProductReviews
    │   ├── faqs.js            # fallback FAQs
    │   ├── siteInformation.js # defaultInformation, getProductInformation (fallback)
    │   ├── homeBanners.js     # default hero slides when /api/content/home-banners unavailable
    │   └── searchKeywords.js  # client-side search expansion (ProductListing)
    ├── components/
    │   ├── Layout.jsx         # ScrollToTop, AnnouncementBar, Navbar, Outlet, Footer
    │   ├── ScrollToTop.jsx    # Scroll to top on route change
    │   ├── AnnouncementBar.jsx
    │   ├── Navbar.jsx         # Logo, search, nav links; mobile: hamburger + slide-out menu
    │   ├── Footer.jsx         # Logo, links, copyright
    │   ├── ProductCard.jsx    # Cart quantity controls (synced with cart)
    │   ├── ProductImage.jsx   # img with fallback
    │   ├── AddToCartToast.jsx # Toast when adding to cart
    │   ├── FAQ.jsx            # FAQ section (e.g. Home)
    │   └── HomeBannerCarousel.jsx  # Home hero carousel (API slides or fallback)
    └── pages/
        ├── Home.jsx           # Promo strip, banner carousel, featured, categories, trending
        ├── ProductListing.jsx # Products grid, category/search
        ├── ProductDetail.jsx  # Gallery, variant picker, volume pack tiers from API, quantity (+/− cart), Highlights, Information, Reviews (add/edit own, admin delete any)
        ├── Cart.jsx           # Cart list, quantity, summary
        ├── Checkout.jsx       # Checkout flow (when backend)
        ├── Login.jsx          # Sign in; “Forgot password?” modal
        ├── Signup.jsx         # Register
        ├── ResetPassword.jsx  # Set new password (?token=... from email)
        ├── Dashboard.jsx     # Account, orders, links to addresses and admin tools (if ADMIN)
        ├── OrderDetail.jsx   # Order snapshot: items, address, payment, status/progress, PDF invoice download
        ├── Addresses.jsx     # Saved delivery addresses CRUD
        ├── Admin.jsx         # Admin products CRUD + delete any review (ADMIN only)
        ├── AdminCategories.jsx  # Admin category CRUD (ADMIN only)
        ├── AdminUsers.jsx    # Admin user list, detail, role, reset password, enable/disable, soft delete (ADMIN only)
        ├── AdminOrders.jsx   # Admin order list, detail link, status updates (ADMIN only)
        └── NotFound.jsx      # 404
```

---

## Features

- **Home:** Promo strip; **hero carousel** (`GET /api/content/home-banners` with static fallback); featured products; shop-by-category tiles; trending products. Clicking Home or the logo scrolls to the top.
- **Products:** Listing with category filter and search (when backend); product cards show “Add to cart” or, when in cart, quantity control (trash, quantity, plus) synced with global cart.
- **Product detail:** Sticky left column (gallery); right column with product info. When the API returns **`variants`**, users pick a variant (e.g. pack size label) and a **volume tier** (1 / 3 / 5 packs with computed rupee totals and tags). **Quantity** follows cart lines for the chosen tier (multiples of pack size when a tier is selected). “Add to cart” and “Buy now”. **Highlights** (brand, type, dietary, features, flavour, ingredients, allergen, weight, unit, packaging). **Information** (disclaimer, customer care, seller, manufacturer, origin, shelf life); when set in admin, per-product information overrides the default. **Customer reviews** (list + “Write a review” form when logged in; “Log in to add a review” when not). Only authenticated users can submit reviews. Authors see **Edit** on their own review; admins see **Delete** on every review (with confirmation). Review count and rating are derived from the loaded reviews list (no fake seed counts).
- **Cart:** Global cart in context; navbar badge; cart page with list and summary. When logged in and backend is used, cart is persisted on the server with optional **`pricingTierId`** / pack metadata per line; otherwise in-memory.
- **Checkout:** Delivery address (saved addresses or new); validation for name, Indian phone (10 digits), pincode (6 digits). Optional: backend validates address via Google Geocoding when `GOOGLE_GEOCODING_API_KEY` is set. **Coupon** field: validate with **Check** (`GET /api/coupons/by-code/{code}`); optional `couponCode` on `POST /api/orders`. Payment method selection (COD, Card, UPI, Net Banking); place order creates order and clears cart. **Payment is not processed** — only the selected method is stored on the order. For online payments (card/UPI/net banking), see **[PAYMENT_GATEWAY.md](PAYMENT_GATEWAY.md)** for integration steps (e.g. Razorpay).
- **Auth:** Login, Sign up; **HttpOnly cookies** hold the session; a short-lived **access token** is stored for API calls and **rotated** on `401` via `POST /api/auth/refresh`. **Logout** calls `POST /api/auth/logout`. Sign in / Logout and user name in navbar (and in mobile menu).
- **Orders (customer):** Order detail shows **status**, **fulfilment progress**, line items (incl. coupon discount when applied), and **Download invoice** (PDF from `GET /api/orders/{id}/invoice`).
- **Admin:** Users with role `ADMIN` use **Your Account** (`/dashboard`) to open **Orders (admin)** (`/admin/orders`), **Manage Products** (`/admin`), **Manage Categories** (`/admin/categories`), and **Manage Users** (`/admin/users`). **`/admin/orders`** lists all orders and allows **status** updates. **`/admin`** lists, adds, edits, and deletes products; the add/edit form includes highlights, information, images, and **catalog fields** (discount %, shipping/marketplace fees per unit, tax %, optional **stock** cap). New products get a **Default** variant and **1 / 3 / 5 pack pricing tiers** seeded by the backend. **`/admin/categories`** manages category `id`, name, and icon. **`/admin/users`** lists users (pagination, role filter), opens **Detail** for role changes, enable/disable, password reset, and soft delete. **Coupon maintenance** is via backend **`/api/admin/coupons`** (no admin UI in this repo). On product detail pages, admins can **delete any review** (with confirmation). Dev admin: `admin@soil2spoon.com` / `admin123` (created automatically when running with dev profile if missing).
- **Forgot password:** On Login, “Forgot password?” opens a modal; user enters email → backend sends reset link by email. User opens link → **Reset password** page (`/reset-password?token=...`) to set new password. Requires backend mail config in production (see [backend/README.md](backend/README.md)).
- **Navbar:** Desktop: logo, search, Home, Products, Cart, account icon (`/dashboard`), cart. **Mobile:** logo, hamburger (Home, Products, Cart), search, account, cart. Admin tools are reached from **Dashboard** when the user is an admin, not from a separate navbar **Admin** link. Logo and actions sized so the full bar stays visible on small screens.

---

## How the app flows

1. **Entry:** `index.html` → `main.jsx` → `BrowserRouter` → `AuthProvider` → `CartProvider` → `App`.
2. **Layout:** `App.jsx` uses a single layout route `path="/"` with `element={<Layout />}`. Child routes render in `<Outlet />`. Layout = ScrollToTop, AnnouncementBar, Navbar, main (Outlet), Footer.
3. **Navigation:** React Router `<Link>`; `ScrollToTop` scrolls to top on pathname change. Home and logo links also scroll to top when clicked.
4. **Data:** When `VITE_API_URL` is set, products, categories, and reviews come from the backend (`src/api/products.js`). Product detail loads **`variants`** and **`getVariantPricingOptions`**. FAQs, shipping/returns/contact content, **home banners**, and product-page site info come from `/api/faqs` and `/api/content/*` with fallbacks in `src/data/`. Cart and auth use the backend when the user is logged in.

---

## Product data

When the backend is used (`VITE_API_URL` set), products, categories, and reviews are loaded from the API (`/api/products`, `/api/categories`, `/api/products/featured`, etc.). Content (FAQs, shipping/returns/contact, site information, **home-banners**) is loaded from `/api/faqs` and `/api/content/*` with fallbacks below.

**Fallback / static data (`src/data/`)**

- **products.js** — `categories`, `products`, `getProductBySlug`, `getFeaturedProducts`, `getTrendingProducts`, `getProductsByCategory` (used when API is not configured or as fallback).
- **reviews.js** — `getProductReviews(productId)` for the product detail reviews section.
- **faqs.js** — `faqs` array for Home and FAQs page when content API fails or is unset.
- **homeBanners.js** — default hero slides for Home when `/api/content/home-banners` is missing or empty.
- **siteInformation.js** — `defaultInformation`, `getProductInformation(product)` for the product Information card.
- **searchKeywords.js** — search expansion and matching for client-side filter on ProductListing.

---

## Cart

- **CartContext** holds an array of items: `id`, `name`, `slug`, `price`, `image`, `fallbackImage`, `quantity`, and when using tiered pricing **`pricingTierId`**, **`pricingTierPackQty`** (and related fields the API returns).
- **Actions:** `addToCart(product, quantity?, options?)` (pass **`pricingTierId`** / **`pricingTierPackQty`** in `options` when using volume tiers), `updateQuantity(id, quantity, pricingTierId?)`, `removeFromCart(id, pricingTierId?)`, `clearCart()` (tier-aware where the UI selects a pack).
- **Derived:** `cartTotal`, `cartCount` (navbar badge and Cart page).
- **ProductCard:** When the product is in cart, shows quantity control (remove, quantity, add one) synced with cart.
- **ProductDetail:** Quantity display is cart quantity for that product (0 if not in cart); + and − call `addToCart` / `updateQuantity`.
- **Persistence:** When `VITE_API_URL` is set and user is logged in, cart is loaded from and saved to the backend (`GET/PUT /api/cart`). **`PUT`** bodies use `{ productId, quantity, pricingTierId? }` per line. Otherwise in-memory only.

---

## Auth and password reset

- **AuthContext** provides `user`, `login`, `signup`, `logout`. Requests use `Authorization: Bearer <accessToken>` (session storage) plus **`credentials: 'include'`** for cookies. The client calls `POST /api/auth/refresh` when the API returns `401` (see `src/api/client.js`).
- **Login:** Email + password; “Forgot password?” opens a modal. Submitting the modal calls `POST /api/auth/forgot-password` with email; backend sends an email with a reset link (in production; in dev without SMTP the link is only logged).
- **Reset link** points to the frontend: `{APP_FRONTEND_BASE_URL}/reset-password?token=...`. User sets a new password on **ResetPassword** page; frontend calls `POST /api/auth/reset-password` with `token` and `newPassword`. Token expires in 1 hour.
- Backend mail and frontend URL are configured via env vars (see [backend/README.md](backend/README.md) → Configuration and environment).

---

## Getting started

### Prerequisites

- **Frontend:** Node.js 20+ and npm (or yarn/pnpm)
- **Backend:** Java 21 and Maven 3.6+ (see [backend/README.md](backend/README.md))

### Install and run

```bash
npm install
npm run dev      # Dev server (e.g. http://localhost:5173)
npm run build    # Production build
npm run preview  # Preview production build
```

### Running with PostgreSQL

To use a **local Docker PostgreSQL** (or another Postgres instance) instead of Supabase for dev:

1. **Start PostgreSQL** (e.g. via Docker): from project root run `docker compose up -d postgres` (see [Docker](#docker-local-and-dev-deploy)). Or use any PostgreSQL 14+ instance.
2. **Run the backend with the `dev` profile** and override the datasource via environment variables:
   - From `backend/`: `SPRING_PROFILES_ACTIVE=dev SPRING_DATASOURCE_URL=jdbc:postgresql://localhost:5432/soil2spoon SPRING_DATASOURCE_USERNAME=soil2spoon SUPABASE_DB_PASSWORD=soil2spoon mvn spring-boot:run`
3. **Frontend:** Keep `VITE_API_URL=http://localhost:8081` in `.env` and run `npm run dev` as usual.

Schema is created/updated by JPA (`ddl-auto=update` with the `dev` profile). Dev users: `test@soil2spoon.com` / `password123`, `admin@soil2spoon.com` / `admin123`.

### Going live

To get a **live URL** (for the site and later for payment gateway webhooks): deploy the **backend** (e.g. Railway or Render) and the **frontend** (e.g. Vercel or Netlify), using **Supabase** as the production database. Step-by-step: **[GOING_LIVE.md](GOING_LIVE.md)**. The repo includes a `backend/Dockerfile` for building the API; set `SPRING_PROFILES_ACTIVE=prod`, `SUPABASE_DB_PASSWORD`, `JWT_SECRET`, and after deploying the frontend set `APP_CORS_ALLOWED_ORIGINS` and `APP_FRONTEND_BASE_URL` to the frontend URL.

### Docker (local and dev deploy)

The `backend/Dockerfile` builds a production JRE image for the Spring Boot API. Use it with any PostgreSQL instance (local Docker, Railway, Render, etc.).

**Run PostgreSQL locally with Docker:**

```bash
docker run -d --name soil2spoon-db \
  -e POSTGRES_DB=soil2spoon \
  -e POSTGRES_USER=soil2spoon \
  -e POSTGRES_PASSWORD=soil2spoon \
  -p 5432:5432 \
  postgres:16-alpine
```

Then run the backend with the `dev` profile pointing at it:

```bash
# From backend/
SPRING_PROFILES_ACTIVE=dev \
SPRING_DATASOURCE_URL=jdbc:postgresql://localhost:5432/soil2spoon \
SPRING_DATASOURCE_USERNAME=soil2spoon \
SUPABASE_DB_PASSWORD=soil2spoon \
mvn spring-boot:run
```

**Build and run the backend image:**

```bash
cd backend
docker build -t soil2spoon-backend .
docker run -p 8081:8081 \
  -e SPRING_PROFILES_ACTIVE=prod \
  -e SPRING_DATASOURCE_URL=jdbc:postgresql://... \
  -e SUPABASE_DB_PASSWORD=... \
  -e JWT_SECRET=... \
  soil2spoon-backend
```

### Deploying to Railway or Render (dev)

For a **dev/test deployment** (backend + DB in the cloud):

1. **Create a project** on [Railway](https://railway.app) or [Render](https://render.com).
2. **Add PostgreSQL** (managed Postgres add-on); note the connection URL.
3. **Deploy the backend** from the repo using the `backend/Dockerfile`. Set environment variables:
   - `SPRING_PROFILES_ACTIVE=prod` (or `dev-pg` if you want auto-seed on first deploy).
   - `SPRING_DATASOURCE_URL`, `SPRING_DATASOURCE_USERNAME`, `SPRING_DATASOURCE_PASSWORD` from the platform’s Postgres.
   - `JWT_SECRET` (e.g. `openssl rand -base64 32`).
   - `APP_CORS_ALLOWED_ORIGINS` = your frontend URL (e.g. `https://your-app.railway.app`), comma-separated if multiple.
   - `APP_FRONTEND_BASE_URL` = same frontend URL (for password-reset links).
4. **Frontend:** Deploy the React app (e.g. Vercel, Netlify, or same platform) with `VITE_API_URL` set to the deployed backend URL at **build time**.
5. **One-time seed (if using `prod` profile):** The prod profile does not run the dev seed. To populate categories/products/test users once, run the backend locally (or a one-off job) with `SPRING_PROFILES_ACTIVE=dev-pg` and the **same** `SPRING_DATASOURCE_*` as the deployed DB, then switch back to `prod` for normal runs.

### Customise content

- **Products:** When using the backend, use the Admin page to add/edit products (including highlights and information). For static data, edit `src/data/products.js` (add/change products, categories, highlights).
- **Reviews:** Edit `src/data/reviews.js` (`reviewsByProductId`). When using the API, only logged-in users can submit reviews from the product detail page.
- **Information card:** Edit `src/data/siteInformation.js` (defaultInformation). When using the API, per-product information can be set in Admin (add/edit product); the product detail page uses it when present.
- **Product images:** Place files in `public/images/products/` or use image URLs (e.g. Cloudinary); set `image` / `images` / `fallbackImage` in Admin or in `products.js` for static data.

---

## Using the backend API

To use the React app with the Spring Boot backend:

1. **Start the backend** from the `backend/` directory (e.g. `mvn spring-boot:run`). It runs at `http://localhost:8081` by default.
2. **Set the API base URL** for the frontend: copy `.env.example` to `.env` in the project root and set `VITE_API_URL=http://localhost:8081`.
3. **Start the frontend:** `npm run dev` (e.g. http://localhost:5173).

**Backend API summary**

- **Public:** Health, categories, products (list, by slug, featured, trending), product reviews list (`GET /api/products/{productId}/reviews`), **variants** (`GET /api/variants/{id}`, **`GET /api/variants/{id}/pricing-options`**), auth (signup, login, forgot/reset password, **logout**), **coupon preview** (`GET /api/coupons/by-code/{code}`), FAQs (`/api/faqs`), content (`/api/content/shipping`, `/returns`, `/contact`, `/site-information`, **`/home-banners`**).
- **Protected (session + bearer):** Cart, orders (`GET /api/orders`, `GET /api/orders/{id}`, **`GET /api/orders/{id}/invoice`** PDF), addresses, `GET /api/auth/me`, **`POST /api/auth/refresh`**, create review (`POST /api/products/{productId}/reviews` — body: `rating`, `text`), edit own review (`PUT /api/products/{productId}/reviews/{reviewId}` — body: `rating`, `text`). **`POST /api/orders`** accepts shipping fields, `paymentMethod`, optional **`couponCode`**; backend validates address (phone, pincode; optional Google Geocoding if `GOOGLE_GEOCODING_API_KEY` is set).
- **Admin only (`/api/admin/**`):** Products (create/update/delete, delete review); categories (create/update/delete); users (list, get, change role, reset password, enable, disable, soft delete); **orders** (list, **`PUT .../status`**); **coupons** (list, create via `GET/POST /api/admin/coupons`). Create/update product accepts full payload including `highlights` and `information`. Requires user with role `ADMIN`. See **[backend/README.md](backend/README.md)** for the full table. Dev admin: `admin@soil2spoon.com` / `admin123`.

The app loads products, categories, and reviews from the API. Auth (login, signup, forgot/reset password, logout) uses the backend; **HttpOnly cookies** plus a short-lived **access token** (session storage) are used for protected requests, with automatic **refresh** on `401`. Cart is synced with the backend when the user is logged in; orders are listed and fetched by id via `GET /api/orders` and `GET /api/orders/{id}`, created via `POST /api/orders`. See **[FRONTEND_WIRING.md](FRONTEND_WIRING.md)** for a concise implementation summary.

---

## Environment variables

| Variable | Where | Purpose |
|----------|--------|---------|
| `VITE_API_URL` | Frontend (`.env` in project root) | Backend base URL (e.g. `http://localhost:8081`). If unset, app uses mock data and no auth/cart API. |
| `JWT_SECRET` | Backend (env or `.env` loaded by your process) | JWT signing secret (min 32 bytes). Required in production. See root `.env.example`. |
| `SPRING_DATASOURCE_URL`, `SPRING_DATASOURCE_USERNAME`, `SPRING_DATASOURCE_PASSWORD` | Backend (env) | PostgreSQL connection (prod or dev-pg). Spring Boot binds these automatically. |
| `APP_CORS_ALLOWED_ORIGINS` | Backend (env) | Comma-separated frontend origins (e.g. `https://your-app.railway.app`). Required when deploying backend. |
| `GOOGLE_GEOCODING_API_KEY` | Backend (env) | Optional. If set, shipping addresses are validated via Google Geocoding (pincode, city, state). See root `.env.example`. |
| Other backend vars | Backend (see [backend/README.md](backend/README.md)) | `APP_FRONTEND_BASE_URL`, `SPRING_MAIL_*` for production; `SPRING_PROFILES_ACTIVE` for profile. |

Copy `.env.example` to `.env` for the frontend; set backend vars in your shell or deployment when running the backend.

---

## Routes

| Path | Page | Description |
|------|------|-------------|
| `/` | Home | Promo strip, banner carousel, featured, categories, trending |
| `/products` | ProductListing | All products, filter `?category=...`, optional `?search=...` |
| `/products/:slug` | ProductDetail | Gallery, quantity (+/− cart), Highlights, Information, Reviews (add/edit own, admin delete any) |
| `/cart` | Cart | Cart list, quantity controls, order summary |
| `/checkout` | Checkout | Address, optional coupon, payment; `POST /api/orders` |
| `/login` | Login | Sign in; “Forgot password?” modal |
| `/signup` | Signup | Register |
| `/reset-password` | ResetPassword | Set new password (query: `?token=...` from email) |
| `/dashboard` | Dashboard | Account, order history (each order links to detail), cards to addresses and admin sections (if ADMIN) |
| `/orders/:orderId` | OrderDetail | Items, totals, address, payment, status/progress, PDF invoice (auth) |
| `/addresses` | Addresses | Saved delivery addresses (auth) |
| `/admin` | Admin | Products: list, add/edit/delete (ADMIN only) |
| `/admin/categories` | AdminCategories | Categories: list, create/edit/delete (ADMIN only) |
| `/admin/users` | AdminUsers | Users: list, detail, role, reset password, enable/disable, soft delete (ADMIN only) |
| `/admin/orders` | AdminOrders | All orders, status updates (ADMIN only) |
| `/faqs` | FAQs | FAQ accordion (from API or fallback) |
| `/shipping` | Shipping | Shipping policy (from API or fallback) |
| `/returns` | Returns | Returns & refunds (from API or fallback) |
| `/contact` | Contact | Contact info and message form (from API or fallback) |
| `*` | NotFound | 404 and link home |
