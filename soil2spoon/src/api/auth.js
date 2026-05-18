import { fetchApi } from './client'
import { clearSessionAccessToken, setSessionAccessToken } from './sessionToken'

/** Prime session (health check); keeps startup consistent before auth/me. */
export async function warmSession() {
  return fetchApi('/api/health')
}

export async function login(email, password) {
  const res = await fetchApi('/api/auth/login', {
    method: 'POST',
    body: JSON.stringify({ email, password }),
  })
  if (res?.token) setSessionAccessToken(res.token)
  return res
}

export async function signup(email, password, name) {
  const res = await fetchApi('/api/auth/signup', {
    method: 'POST',
    body: JSON.stringify({ email, password, name }),
  })
  if (res?.token) setSessionAccessToken(res.token)
  return res
}

export async function logout() {
  try {
    return await fetchApi('/api/auth/logout', { method: 'POST' })
  } finally {
    clearSessionAccessToken()
  }
}

export async function getMe() {
  return fetchApi('/api/auth/me')
}

export async function forgotPassword(email) {
  return fetchApi('/api/auth/forgot-password', {
    method: 'POST',
    body: JSON.stringify({ email }),
  })
}

export async function resetPassword(token, newPassword) {
  return fetchApi('/api/auth/reset-password', {
    method: 'POST',
    body: JSON.stringify({ token, newPassword }),
  })
}
