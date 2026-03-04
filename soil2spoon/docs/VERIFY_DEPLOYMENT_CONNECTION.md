# Verifying frontend–backend connection (deployment)

Use these checks on the deployment server (or from any machine that can reach your URLs) to confirm the API is reaching the backend and the frontend is correctly wired to it.

## 1. Backend is up and reachable

Call the backend **health endpoint** directly (no browser/CORS involved).

**Bash / Git Bash / WSL / Linux/macOS:**

```bash
curl -s "https://YOUR-BACKEND-URL/api/health"
```

**PowerShell (Windows):**

```powershell
Invoke-RestMethod -Uri "https://YOUR-BACKEND-URL/api/health"
```

**CMD (Windows):** Use the same URL in a browser, or if `curl.exe` is available:

```cmd
curl -s "https://YOUR-BACKEND-URL/api/health"
```

Example with Railway (bash/shell):

```bash
curl -s "https://soil2spoon-backend.up.railway.app/api/health"
```

- **Success:** You get `{"status":"UP","service":"soil2spoon-backend"}` (HTTP 200). The API is running and reachable.
- **Failure:** Timeout, connection refused, or 5xx → backend is down, wrong URL, or network/firewall blocking. Check the backend host’s logs and public URL.

Replace `YOUR-BACKEND-URL` with your real backend base URL (e.g. from Railway/Render), **no trailing slash**.

## 2. Frontend is using the correct backend URL

The frontend uses `VITE_API_URL` **at build time**. After deploy:

1. Open your **frontend URL** in the browser (e.g. `https://soil2spoon.vercel.app`).
2. Open **DevTools** (F12) → **Network** tab.
3. Reload the page or trigger an API call (e.g. open a product, login, or categories).
4. Look for requests to your **backend host** (e.g. `soil2spoon-backend.up.railway.app`).

- **Correct:** Requests go to `https://YOUR-BACKEND-URL/api/...` (e.g. `/api/health`, `/api/categories`, `/api/products`). Status 200/201 for successful calls.
- **Wrong:** Requests go to same origin (e.g. `vercel.app/api/...`) or another domain → `VITE_API_URL` was not set (or was wrong) when the frontend was built. **Redeploy the frontend** with `VITE_API_URL` set to the backend URL.

## 3. CORS (browser only)

If the backend is reachable via `curl` but the **browser** shows CORS errors in the console:

- Backend must have `APP_CORS_ALLOWED_ORIGINS` (and optionally `APP_FRONTEND_BASE_URL`) set to your **frontend origin** (e.g. `https://soil2spoon.vercel.app`), no trailing slash.
- **Redeploy the backend** after changing these variables.

## 4. Quick in-browser health check

From the **browser console** on your frontend site, run:

```javascript
fetch((import.meta.env?.VITE_API_URL || window.location.origin) + '/api/health').then(r => r.json()).then(console.log).catch(console.error)
```

If `VITE_API_URL` was set at build time, this calls your backend’s `/api/health`. You should see `{ status: "UP", service: "soil2spoon-backend" }`. If you see same-origin or a wrong host, the built frontend is not pointing at your backend.

## Summary

| Check | What it tells you |
|-------|--------------------|
| `curl .../api/health` | Backend is up and reachable from the network. |
| DevTools → Network | Frontend is calling the right backend URL and getting responses. |
| CORS errors in console | Backend CORS config doesn’t allow your frontend origin; fix `APP_CORS_ALLOWED_ORIGINS` and redeploy. |
| Browser console health fetch | Confirms the built app’s API base URL and that the backend responds. |
