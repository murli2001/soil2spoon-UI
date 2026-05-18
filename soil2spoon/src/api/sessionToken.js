/** Mirrors HttpOnly ACCESS_TOKEN when the browser cannot persist/send auth cookies (e.g. host mismatch). */

const SESSION_ACCESS_KEY = 'soil2spoon_access_token'

/** In-memory copy so the next fetch sees the token immediately even if sessionStorage write fails. */
let memoryToken = ''

export function getSessionAccessToken() {
  if (memoryToken) return memoryToken
  try {
    if (typeof sessionStorage === 'undefined') return ''
    return sessionStorage.getItem(SESSION_ACCESS_KEY) || ''
  } catch {
    return ''
  }
}

export function setSessionAccessToken(token) {
  if (!token) return
  memoryToken = token
  try {
    sessionStorage.setItem(SESSION_ACCESS_KEY, token)
  } catch {
    /* quota / private mode — memoryToken still works until reload */
  }
}

export function clearSessionAccessToken() {
  memoryToken = ''
  try {
    sessionStorage.removeItem(SESSION_ACCESS_KEY)
  } catch {
    /* ignore */
  }
}
