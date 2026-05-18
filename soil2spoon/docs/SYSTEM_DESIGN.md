# Soil2Spoon — System design

This document describes the **architecture, major components, trust boundaries, and data flows** for the Soil2Spoon e-commerce stack. For API details and env vars, see [backend/README.md](backend/README.md) and [README.md](README.md).

---

## 1. Scope and goals

| Goal | Approach |
|------|----------|
| Product catalog, cart, checkout, orders | Single **SPA** + **REST API** + **PostgreSQL** |
| Authenticated shoppers and admins | **JWT** (Bearer + HttpOnly cookie), refresh rotation, role-based admin |
| SEO / discovery | **Sitemap** served from API (`/api/content/sitemap.xml`) |
| Operability | **Stateless API**, horizontally scalable behind a reverse proxy; DB as single source of truth |

Out of scope today (by design): **real payment capture** (COD only is end-to-end; other methods stored as labels). See [PAYMENT_GATEWAY.md](PAYMENT_GATEWAY.md).

---

## 2. High-level system context

```mermaid
flowchart LR
  subgraph clients
    Browser[Browser SPA]
  end
  subgraph soil2spoon[Soil2Spoon platform]
    API[Spring Boot API]
    DB[(PostgreSQL)]
  end
  subgraph external[External services]
    SMTP[SMTP]
    Geo[Google Geocoding optional]
    CDN[CDN e.g. Cloudinary]
  end
  Browser -->|HTTPS REST /api| API
  API --> DB
  API --> SMTP
  API --> Geo
  Browser -->|static assets images| CDN
```

- The **browser** loads the React app from a static host (e.g. Vercel) or Vite dev server; it calls the **API** on another origin (prod) or via **dev proxy** (`/api` → `localhost:8081`).
- **PostgreSQL** holds all transactional and most content data.
- **SMTP** is used for password reset (and related mail).
- **Google Geocoding** optionally validates Indian addresses when an API key is configured.
- Product images are typically **URLs** (often CDN); the repo also ships **fallback** assets under `public/`.

---

## 3. Technology stack

| Layer | Technology | Notes |
|-------|------------|--------|
| Frontend | React 18, Vite 7, React Router 6, Tailwind CSS 4, Framer Motion | JS/JSX; lazy route chunks |
| API | Spring Boot 3.3, Java 21, Spring Web, Spring Data JPA, Spring Security | Maven build |
| Auth | JWT (jjwt), BCrypt, HttpOnly cookies + sessionStorage access token | Refresh endpoint rotates session |
| Persistence | PostgreSQL | JPA `ddl-auto` varies by profile |
| Documents | Apache PDFBox | Order invoice PDFs |
| Mail | Spring Mail | Reset links |

---

## 4. Logical architecture (frontend)

```mermaid
flowchart TB
  subgraph spa[React SPA]
    Routes[App routes Layout Outlet]
    Pages[Pages lazy Suspense]
    Ctx[AuthContext CartContext]
    Api[src/api client + modules]
    Data[src/data fallbacks]
  end
  Routes --> Pages
  Pages --> Ctx
  Pages --> Api
  Pages --> Data
  Api -->|fetch credentials include| Net[HTTPS /api]
```

| Area | Responsibility |
|------|----------------|
| `src/api/client.js` | Base URL (`VITE_API_URL` or same-origin `/api`), JSON errors, **401 → single in-flight refresh**, Bearer header, blob/PDF helpers |
| `src/api/*.js` | Thin wrappers per domain (products, auth, cart, orders, admin, content) |
| `src/context/*` | Global auth and cart; cart syncs to API when logged in |
| `src/data/*` | Static fallbacks when API is unavailable or not configured |

**Development vs production:** Vite **proxies** `/api` to the backend in dev so the browser can use same-origin requests without `VITE_API_URL`. Production builds usually set `VITE_API_URL` at **build time** to the public API origin.

---

## 5. Logical architecture (backend)

```mermaid
flowchart TB
  subgraph api[Spring Boot monolith]
    Ctrl[Controllers REST]
    Svc[Services]
    Repo[Repositories JPA]
    Sec[Security JWT filter]
    Dom[Domain entities]
  end
  Ctrl --> Svc
  Svc --> Repo
  Repo --> Dom
  Sec --> Ctrl
```

| Package / concern | Role |
|-------------------|------|
| `controller` | HTTP mapping, status codes, auth annotations |
| `service` | Business rules: orders, inventory, coupons, content, PDFs, auth |
| `repository` | Spring Data JPA |
| `domain` | Entities and relationships |
| `dto` | Request/response shapes (API contract) |
| `security` | JWT validation, cookie helpers, user loading |
| `config` | Security filter chain, CORS, data seed (dev), scheduled/backfill jobs |

**Design choice:** One deployable **monolith** keeps latency and operational cost low for this product scope. Boundaries are **package-level** and can evolve toward extracted services later if needed.

---

## 6. Security model

### 6.1 Trust boundaries

```mermaid
flowchart LR
  subgraph public[Public no auth]
    Health[/api/health]
    Catalog[/api/categories /api/products]
    Content[/api/faqs /api/content/**]
  end
  subgraph user[Authenticated shopper]
    Cart[/api/cart]
    Orders[/api/orders]
    Coupons[/api/coupons/**]
  end
  subgraph admin[ADMIN]
    AdminAPI[/api/admin/**]
  end
```

Exact path rules live in `SecurityConfig`. Broadly:

- **Catalog and marketing content** are public.
- Most **account** endpoints require a valid JWT (header or HttpOnly cookie).
- **Admin** APIs require `ROLE_ADMIN`.

### 6.2 Authentication flow (simplified)

```mermaid
sequenceDiagram
  participant B as Browser
  participant API as Spring API
  B->>API: POST /api/auth/login credentials include
  API-->>B: Set-Cookie HttpOnly refresh/session cookies JSON access token optional
  B->>API: GET /api/cart Authorization Bearer + cookies
  API-->>B: 200
  B->>API: GET protected resource expired access
  API-->>B: 401
  B->>API: POST /api/auth/refresh credentials include
  API-->>B: new token + rotated cookies
  B->>API: retry original request
```

The JWT filter **prefers a valid HttpOnly access cookie** over a stale Bearer in `sessionStorage` so refresh does not race with old tokens.

### 6.3 CORS

`WebConfig` registers CORS for `/api/**` with credentials. Allowed origins come from:

- `app.cors.allowed-origins` (comma-separated), or  
- `app.cors.allowed-origin-patterns` (e.g. `http://localhost:*` in dev).

Production must list the real SPA origin(s).

---

## 7. Core domain and data flow

### 7.1 Order placement (conceptual)

```mermaid
sequenceDiagram
  participant U as User
  participant SPA as React SPA
  participant API as OrderController
  participant OS as OrderService
  participant Inv as InventoryService
  participant DB as PostgreSQL
  U->>SPA: Checkout submit
  SPA->>API: POST /api/orders coupon address paymentMethod
  API->>OS: createOrder
  OS->>Inv: reserve decrement stock rules
  OS->>DB: persist Order OrderItems status history
  API-->>SPA: 201 OrderResponse
  SPA->>SPA: clear cart
```

- **Stock** is enforced in the service layer; conflicts surface as appropriate HTTP status (e.g. conflict for insufficient stock).
- **Coupons** are validated server-side; discount is persisted on the order.
- **Payment method** is stored; **charging** is not implemented for card/UPI/net banking.

### 7.2 Major persistent entities (non-exhaustive)

Relationships are implemented in JPA; see `domain/` for truth. Conceptually:

- **User**, **RefreshToken** — accounts and session rotation  
- **Category**, **Product** (+ highlights/information), **Review**  
- **CartItem** — server cart per user  
- **Address** — saved shipping  
- **Order**, **OrderItem**, **OrderStatusHistory**, **Coupon**  
- **Content** models for FAQs, policies, contact, home banners (as implemented in `domain/`)

---

## 8. External integration points

| Integration | Direction | Purpose |
|-------------|-----------|---------|
| SMTP | API → provider | Password reset emails (`APP_FRONTEND_BASE_URL` in links) |
| Google Geocoding | API → Google | Optional strict address checks (`GOOGLE_GEOCODING_API_KEY`) |
| Static / CDN URLs | Browser → third party | Product and brand imagery |

---

## 9. Deployment topology (typical)

```mermaid
flowchart TB
  subgraph edge[Edge]
    CDN2[Static host Vercel Netlify]
    APIHost[API host Railway Render Fly]
  end
  subgraph data[Data]
    PG[(PostgreSQL Supabase or managed)]
  end
  Users[Users] --> CDN2
  Users --> APIHost
  CDN2 -->|serves index.html JS CSS| Users
  APIHost --> PG
```

- **Frontend:** Build outputs `dist/`; configure API URL at build time.  
- **Backend:** JVM container or JAR; env for JDBC, `JWT_SECRET`, CORS, mail, optional geocoding.  
- **Database:** Managed Postgres; `prod` profile does not auto-seed — plan migrations or one-time seed. See [GOING_LIVE.md](GOING_LIVE.md).

---

## 10. Observability and health

- **Liveness:** `GET /api/health` for load balancers.  
- **Logging:** SLF4J / Logback (Spring defaults) in services and filters.  
- **Tests:** JUnit/Mockito under `backend/src/test` for selected services (e.g. sitemap).

---

## 11. Known limitations and evolution

| Topic | Current state | Typical next step |
|-------|----------------|-------------------|
| Payments | Method stored; no gateway | Webhook + idempotent order state; see [PAYMENT_GATEWAY.md](PAYMENT_GATEWAY.md) |
| Admin coupons | REST only | Admin UI or ops tooling |
| Newsletter / contact form UI | Mock / local-only UX | Backend endpoints + provider (email/CRM) |
| Error contract | Mixed per-controller handling | `@ControllerAdvice` for consistent JSON errors |
| Scaling | Single API instance + DB | Read replicas, split read-heavy paths, or cache for catalog |

---

## 12. Related documentation

| Document | Use for |
|----------|---------|
| [README.md](README.md) | Feature overview, quick start |
| [FRONTEND_WIRING.md](FRONTEND_WIRING.md) | How the SPA calls the API |
| [backend/README.md](backend/README.md) | Endpoint list, configuration |
| [backend/IMPLEMENTATION_SUMMARY.md](backend/IMPLEMENTATION_SUMMARY.md) | Per-feature file map |
| [GOING_LIVE.md](GOING_LIVE.md) | Production checklist |
| [PAYMENT_GATEWAY.md](PAYMENT_GATEWAY.md) | Payment integration design |

---

*Last updated to match repository layout: Spring Boot 3.3, React/Vite frontend, PostgreSQL.*
