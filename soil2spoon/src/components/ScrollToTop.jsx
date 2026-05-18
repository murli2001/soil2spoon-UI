import { memo, useEffect } from 'react'
import { useLocation } from 'react-router-dom'

/** Wait for lazy routes / Suspense so #id exists before scrolling. */
const MAX_HASH_SCROLL_ATTEMPTS = 50
const HASH_SCROLL_RETRY_MS = 32

function scrollToElementById(id) {
  const el = document.getElementById(id)
  if (!el) return false
  el.scrollIntoView({ behavior: 'smooth', block: 'start' })
  return true
}

function ScrollToTop() {
  const { pathname, hash } = useLocation()

  useEffect(() => {
    if (!hash || hash === '#') {
      window.scrollTo(0, 0)
      return
    }

    let raw = hash.slice(1)
    try {
      raw = decodeURIComponent(raw)
    } catch {
      // keep raw as-is
    }

    let attempts = 0
    let cancelled = false

    function tryOnce() {
      if (cancelled) return
      if (scrollToElementById(raw)) return
      attempts += 1
      if (attempts >= MAX_HASH_SCROLL_ATTEMPTS) {
        window.scrollTo(0, 0)
        return
      }
      setTimeout(tryOnce, HASH_SCROLL_RETRY_MS)
    }

    tryOnce()

    return () => {
      cancelled = true
    }
  }, [pathname, hash])

  return null
}

export default memo(ScrollToTop)
