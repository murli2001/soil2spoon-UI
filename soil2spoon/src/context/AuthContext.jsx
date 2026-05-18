import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react'
import * as authApi from '../api/auth'
import { clearSessionAccessToken, setSessionAccessToken } from '../api/sessionToken'

const AuthStateContext = createContext(null)
const AuthActionsContext = createContext(null)

/** Legacy key — cleared on load; auth uses HttpOnly cookies only. */
const LEGACY_TOKEN_KEY = 'soil2spoon_token'

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null)
  const [loading, setLoading] = useState(true)
  /** Bumped on login/signup/logout/auth-expired so a stale initial-session refresh cannot clear a newer session. */
  const authEpochRef = useRef(0)

  const bumpAuthEpoch = useCallback(() => {
    authEpochRef.current += 1
  }, [])

  useEffect(() => {
    try {
      localStorage.removeItem(LEGACY_TOKEN_KEY)
    } catch {
      /* ignore */
    }
  }, [])

  useEffect(() => {
    const onExpired = () => {
      bumpAuthEpoch()
      clearSessionAccessToken()
      setUser(null)
    }
    const onSessionRefreshed = (e) => {
      if (e.detail?.token) setSessionAccessToken(e.detail.token)
      const next = e.detail?.user
      if (!next) return
      setUser((prev) => {
        if (
          prev &&
          prev.id === next.id &&
          prev.role === next.role &&
          prev.email === next.email
        ) {
          return prev
        }
        return next
      })
    }
    window.addEventListener('soil2spoon:auth-expired', onExpired)
    window.addEventListener('soil2spoon:session-refreshed', onSessionRefreshed)
    return () => {
      window.removeEventListener('soil2spoon:auth-expired', onExpired)
      window.removeEventListener('soil2spoon:session-refreshed', onSessionRefreshed)
    }
  }, [bumpAuthEpoch])

  const refreshUser = useCallback(async () => {
    const epoch = authEpochRef.current
    try {
      const me = await authApi.getMe()
      if (epoch !== authEpochRef.current) return null
      setUser(me)
      return me
    } catch (e) {
      if (epoch !== authEpochRef.current) return null
      if (e?.status === 401) clearSessionAccessToken()
      setUser(null)
      return null
    }
  }, [])

  const login = useCallback(
    async (email, password) => {
      bumpAuthEpoch()
      const res = await authApi.login(email, password)
      setUser(res.user)
      return res
    },
    [bumpAuthEpoch],
  )

  const signup = useCallback(
    async (email, password, name) => {
      bumpAuthEpoch()
      const res = await authApi.signup(email, password, name)
      setUser(res.user)
      return res
    },
    [bumpAuthEpoch],
  )

  const logout = useCallback(async () => {
    bumpAuthEpoch()
    try {
      await authApi.logout()
    } finally {
      setUser(null)
    }
  }, [bumpAuthEpoch])

  useEffect(() => {
    let cancelled = false
    ;(async () => {
      await refreshUser()
      if (!cancelled) setLoading(false)
    })()
    return () => {
      cancelled = true
    }
  }, [refreshUser])

  const stateValue = useMemo(() => ({ user, loading }), [user, loading])
  const actionsValue = useMemo(() => ({ login, signup, logout, refreshUser }), [login, signup, logout, refreshUser])

  return (
    <AuthStateContext.Provider value={stateValue}>
      <AuthActionsContext.Provider value={actionsValue}>
        {children}
      </AuthActionsContext.Provider>
    </AuthStateContext.Provider>
  )
}

export function useAuthState() {
  const ctx = useContext(AuthStateContext)
  if (!ctx) throw new Error('useAuthState must be used within AuthProvider')
  return ctx
}

export function useAuthActions() {
  const ctx = useContext(AuthActionsContext)
  if (!ctx) throw new Error('useAuthActions must be used within AuthProvider')
  return ctx
}

export function useAuth() {
  return { ...useAuthState(), ...useAuthActions() }
}
