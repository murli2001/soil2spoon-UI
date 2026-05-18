import { getSessionAccessToken, setSessionAccessToken } from './sessionToken'

/**
 * API base URL (e.g. http://localhost:8081). Set VITE_API_URL in .env, or rely on Vite dev proxy for /api.
 */
const getBaseUrl = () => {
  const raw = import.meta.env.VITE_API_URL
  if (!raw) return ''
  let base = String(raw).trim().replace(/\/$/, '')
  if (base && !/^https?:\/\//i.test(base)) {
    base = `https://${base}`
  }
  return base
}

/** Single in-flight POST /auth/refresh (parallel 401s share one rotate). */
let refreshInFlight = null

const AUTH_REFRESH_PATH = '/api/auth/refresh'

function shouldSkipReloadOn401(path) {
  return (
    path === AUTH_REFRESH_PATH ||
    path === '/api/auth/login' ||
    path === '/api/auth/signup'
  )
}

/**
 * Raw fetch — no automatic 401 → refresh retry (used by refresh and internally after retry wraps).
 * @param {string} [accessTokenOverride] — use after refresh so retry does not rely on sessionStorage timing
 */
async function fetchApiOnce(path, options = {}, accessTokenOverride) {
  const base = getBaseUrl()
  const url = path.startsWith('http') ? path : `${base}${path}`
  const method = (options.method || 'GET').toUpperCase()

  const headers = {
    'Content-Type': 'application/json',
    ...options.headers,
  }

  const bearer =
    typeof accessTokenOverride === 'string' && accessTokenOverride.length > 0
      ? accessTokenOverride
      : getSessionAccessToken()
  if (bearer) {
    headers.Authorization = `Bearer ${bearer}`
  }

  const fetchOpts = {
    ...options,
    headers,
    credentials: 'include',
  }

  const promise = fetch(url, fetchOpts)
    .then(async (res) => {
      if (!res.ok) {
        const text = await res.text()
        let body
        try {
          body = text ? JSON.parse(text) : {}
        } catch {
          body = { message: text || res.statusText }
        }
        const err = new Error(body.message || `HTTP ${res.status}`)
        err.status = res.status
        err.body = body
        throw err
      }
      if (res.status === 204) return null
      const contentType = res.headers.get('content-type')
      if (contentType && contentType.includes('application/json')) {
        return res.json()
      }
      return res.text()
    })

  return promise
}

function tryRotateSessionOnce() {
  if (!refreshInFlight) {
    refreshInFlight = fetchApiOnce(AUTH_REFRESH_PATH, { method: 'POST', body: '{}' })
      .then((data) => {
        if (data?.token) {
          setSessionAccessToken(data.token)
        }
        if (typeof window !== 'undefined' && data?.user) {
          window.dispatchEvent(
            new CustomEvent('soil2spoon:session-refreshed', {
              detail: { user: data.user, token: data.token },
            }),
          )
        }
        return data
      })
      .catch((err) => {
        if (typeof window !== 'undefined') {
          window.dispatchEvent(new CustomEvent('soil2spoon:auth-expired'))
        }
        throw err
      })
      .finally(() => {
        refreshInFlight = null
      })
  }
  return refreshInFlight
}

async function fetchApiFormDataOnce(path, options = {}, accessTokenOverride) {
  const base = getBaseUrl()
  const url = path.startsWith('http') ? path : `${base}${path}`

  const { headers: optionHeaders = {}, method = 'POST', ...rest } = options
  const headers = { ...optionHeaders }

  const bearer =
    typeof accessTokenOverride === 'string' && accessTokenOverride.length > 0
      ? accessTokenOverride
      : getSessionAccessToken()
  if (bearer) {
    headers.Authorization = `Bearer ${bearer}`
  }

  const fetchOpts = {
    ...rest,
    method,
    headers,
    credentials: 'include',
  }

  return fetch(url, fetchOpts).then(async (res) => {
    if (!res.ok) {
      const text = await res.text()
      let body
      try {
        body = text ? JSON.parse(text) : {}
      } catch {
        body = { message: text || res.statusText }
      }
      const err = new Error(body.message || `HTTP ${res.status}`)
      err.status = res.status
      err.body = body
      throw err
    }
    if (res.status === 204) return null
    const contentType = res.headers.get('content-type')
    if (contentType && contentType.includes('application/json')) {
      return res.json()
    }
    return res.text()
  })
}

/**
 * GET (or binary) without forcing JSON Content-Type. Use for PDF/binary downloads.
 */
async function fetchBlobOnce(path, options = {}, accessTokenOverride) {
  const base = getBaseUrl()
  const url = path.startsWith('http') ? path : `${base}${path}`

  const headers = {
    Accept: 'application/pdf;q=1,*/*;q=0.8',
    ...options.headers,
  }

  if (
    options.body != null &&
    typeof options.body === 'string' &&
    !headers['Content-Type'] &&
    !headers['content-type']
  ) {
    headers['Content-Type'] = 'application/json'
  }

  const bearer =
    typeof accessTokenOverride === 'string' && accessTokenOverride.length > 0
      ? accessTokenOverride
      : getSessionAccessToken()
  if (bearer) {
    headers.Authorization = `Bearer ${bearer}`
  }

  const fetchOpts = {
    ...options,
    headers,
    credentials: 'include',
  }

  const res = await fetch(url, fetchOpts)
  if (!res.ok) {
    const text = await res.text()
    let body
    try {
      body = text ? JSON.parse(text) : {}
    } catch {
      body = { message: text || res.statusText }
    }
    const err = new Error(body.message || `HTTP ${res.status}`)
    err.status = res.status
    err.body = body
    throw err
  }

  return res.blob()
}

export async function fetchApiBlob(path, options = {}) {
  try {
    return await fetchBlobOnce(path, options)
  } catch (e) {
    if (e.status !== 401 || shouldSkipReloadOn401(path)) {
      throw e
    }
    const rotated = await tryRotateSessionOnce()
    const freshAccess =
      rotated?.token && typeof rotated.token === 'string' ? rotated.token : getSessionAccessToken()
    return await fetchBlobOnce(path, options, freshAccess)
  }
}

/**
 * Performs request; on 401, rotates refresh cookie once then retries once (Amazon-style sliding session).
 */
export async function fetchApi(path, options = {}) {
  try {
    return await fetchApiOnce(path, options)
  } catch (e) {
    if (e.status !== 401 || shouldSkipReloadOn401(path)) {
      throw e
    }
    const rotated = await tryRotateSessionOnce()
    const freshAccess =
      rotated?.token && typeof rotated.token === 'string' ? rotated.token : getSessionAccessToken()
    return await fetchApiOnce(path, options, freshAccess)
  }
}

/**
 * Multipart/form-data (e.g. file upload). Do not set Content-Type; browser sets boundary.
 * On 401, rotates session once and retries once (same as fetchApi).
 */
export async function fetchApiFormData(path, options = {}) {
  try {
    return await fetchApiFormDataOnce(path, options)
  } catch (e) {
    if (e.status !== 401 || shouldSkipReloadOn401(path)) {
      throw e
    }
    const rotated = await tryRotateSessionOnce()
    const freshAccess =
      rotated?.token && typeof rotated.token === 'string' ? rotated.token : getSessionAccessToken()
    return await fetchApiFormDataOnce(path, options, freshAccess)
  }
}
