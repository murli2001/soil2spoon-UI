import { createContext, useCallback, useContext, useEffect, useMemo, useReducer, useRef, useState } from 'react'
import { useAuthState } from './AuthContext'
import * as cartApi from '../api/cart'

const CartStateContext = createContext(null)
const CartActionsContext = createContext(null)
const TOAST_DURATION_MS = 2500

function clampLineQuantity(line, qty) {
  const raw = qty == null ? 0 : qty
  const base = Number.isFinite(raw) ? raw : 0
  const q = Math.max(0, Math.floor(base))
  const cap = line?.stockQuantity
  if (cap == null || !Number.isFinite(cap)) return q
  return Math.min(q, Math.max(0, Math.floor(cap)))
}

/** Align with backend: one cart row per product; tier distinguishes pricing for pack sizes. */
function tierLineKey(line) {
  if (line?.pricingTierId == null || line.pricingTierId === '') return ''
  return String(line.pricingTierId)
}

function tiersMatch(line, payload) {
  return tierLineKey(line) === tierLineKey(payload)
}

function cartReducer(state, action) {
  switch (action.type) {
    case 'ADD': {
      const cap =
        action.payload.stockQuantity != null && Number.isFinite(action.payload.stockQuantity)
          ? Math.max(0, Math.floor(action.payload.stockQuantity))
          : null
      if (cap != null && cap <= 0) {
        return state
      }
      const addQty = Math.max(1, action.payload.quantity || 1)
      const payload = {
        ...action.payload,
        stockQuantity: cap != null ? cap : action.payload.stockQuantity,
      }
      const mergeIdx = state.findIndex((i) => i.id === payload.id && tiersMatch(i, payload))
      if (mergeIdx >= 0) {
        const existing = state[mergeIdx]
        const mergedQty = clampLineQuantity(
          { ...existing, stockQuantity: payload.stockQuantity ?? existing.stockQuantity },
          existing.quantity + addQty,
        )
        return state
          .map((i, j) =>
            j === mergeIdx
              ? {
                  ...existing,
                  stockQuantity:
                    payload.stockQuantity != null ? payload.stockQuantity : existing.stockQuantity,
                  quantity: mergedQty,
                }
              : i,
          )
          .filter((i) => i.quantity > 0)
      }
      const cleared = state.filter((i) => i.id !== payload.id)
      const qty = clampLineQuantity(payload, addQty)
      if (qty < 1) return state
      return [...cleared, { ...payload, quantity: qty }]
    }
    case 'UPDATE_QUANTITY': {
      const { id, quantity, pricingTierId } = action.payload
      return state
        .map((i) => {
          if (i.id !== id) return i
          const wantTier =
            pricingTierId != null && pricingTierId !== '' ? String(pricingTierId) : ''
          const lineTier = tierLineKey(i)
          if (wantTier !== lineTier) return i
          return { ...i, quantity: clampLineQuantity(i, quantity) }
        })
        .filter((i) => i.quantity > 0)
    }
    case 'REMOVE': {
      const { id, pricingTierId } = action.payload
      if (pricingTierId != null && pricingTierId !== '') {
        const want = String(pricingTierId)
        return state.filter((i) => !(i.id === id && tierLineKey(i) === want))
      }
      return state.filter((i) => i.id !== id)
    }
    case 'CLEAR':
      return []
    case 'SET_CART':
      return Array.isArray(action.payload) ? action.payload : []
    default:
      return state
  }
}

export function CartProvider({ children }) {
  const { user } = useAuthState()
  const [cart, dispatch] = useReducer(cartReducer, [])
  const [toastMessage, setToastMessage] = useState(null)
  const toastTimeoutRef = useRef(null)
  const skipSyncRef = useRef(false)
  const hasLoadedCartRef = useRef(false)
  /** After GET /api/cart completes — state (not ref) so sync effect runs even when SET_CART bails out (same ref). */
  const [cartHydrated, setCartHydrated] = useState(false)

  const userId = user?.id ?? null

  useEffect(() => {
    if (!userId) {
      hasLoadedCartRef.current = false
      setCartHydrated(false)
      return
    }
    const ac = new AbortController()
    let cancelled = false
    setCartHydrated(false)
    hasLoadedCartRef.current = true
    cartApi
      .getCart({ signal: ac.signal })
      .then((data) => {
        if (!cancelled) {
          skipSyncRef.current = true
          dispatch({ type: 'SET_CART', payload: data || [] })
        }
      })
      .catch((err) => {
        if (cancelled || err?.name === 'AbortError') return
        hasLoadedCartRef.current = false
      })
      .finally(() => {
        if (!cancelled) {
          setCartHydrated(true)
        }
      })
    return () => {
      cancelled = true
      ac.abort()
    }
  }, [userId])

  useEffect(() => {
    if (!userId || !cartHydrated) return
    if (skipSyncRef.current) {
      skipSyncRef.current = false
      return
    }
    const items = cart.map((item) => {
      const row = {
        productId: Number(item.id),
        quantity: item.quantity,
      }
      if (item.pricingTierId != null && item.pricingTierId !== '') {
        row.pricingTierId = Number(item.pricingTierId)
      }
      return row
    })
    cartApi.setCart(items).catch(() => {})
  }, [userId, cart, cartHydrated])

  const addToCart = useCallback((product, quantity = 1, options = {}) => {
    const cap =
      product?.stockQuantity != null && Number.isFinite(product.stockQuantity)
        ? Math.max(0, Math.floor(product.stockQuantity))
        : null
    if (cap != null && cap <= 0) {
      return
    }
    const { pricingTierId, pricingTierPackQty } = options
    dispatch({
      type: 'ADD',
      payload: {
        id: product.id,
        name: product.name,
        slug: product.slug,
        price: product.price,
        image: product.image,
        fallbackImage: product.fallbackImage,
        stockQuantity: product.stockQuantity ?? null,
        quantity,
        ...(pricingTierId != null ? { pricingTierId } : {}),
        ...(pricingTierPackQty != null ? { pricingTierPackQty } : {}),
      },
    })
    if (toastTimeoutRef.current) clearTimeout(toastTimeoutRef.current)
    setToastMessage('Added to cart')
    toastTimeoutRef.current = setTimeout(() => {
      setToastMessage(null)
      toastTimeoutRef.current = null
    }, TOAST_DURATION_MS)
  }, [])

  const updateQuantity = useCallback((id, quantity, pricingTierId) => {
    dispatch({ type: 'UPDATE_QUANTITY', payload: { id, quantity, pricingTierId } })
  }, [])

  const removeFromCart = useCallback((id, pricingTierId) => {
    dispatch({ type: 'REMOVE', payload: { id, pricingTierId } })
  }, [])

  const clearCart = useCallback(() => dispatch({ type: 'CLEAR' }), [])

  useEffect(() => {
    return () => {
      if (toastTimeoutRef.current) clearTimeout(toastTimeoutRef.current)
    }
  }, [])

  const stateValue = useMemo(() => {
    const cartTotal = cart.reduce((sum, i) => sum + i.price * i.quantity, 0)
    const cartCount = cart.reduce((sum, i) => sum + i.quantity, 0)
    return { cart, cartTotal, cartCount, toastMessage }
  }, [cart, toastMessage])

  const setCartFromApi = useCallback((items) => {
    skipSyncRef.current = true
    dispatch({ type: 'SET_CART', payload: items || [] })
  }, [])

  const actionsValue = useMemo(
    () => ({ addToCart, updateQuantity, removeFromCart, clearCart, setCartFromApi }),
    [addToCart, updateQuantity, removeFromCart, clearCart, setCartFromApi]
  )

  return (
    <CartStateContext.Provider value={stateValue}>
      <CartActionsContext.Provider value={actionsValue}>
        {children}
      </CartActionsContext.Provider>
    </CartStateContext.Provider>
  )
}

export function useCartState() {
  const ctx = useContext(CartStateContext)
  if (!ctx) throw new Error('useCartState must be used within CartProvider')
  return ctx
}

export function useCartActions() {
  const ctx = useContext(CartActionsContext)
  if (!ctx) throw new Error('useCartActions must be used within CartProvider')
  return ctx
}

export function useCart() {
  return { ...useCartState(), ...useCartActions() }
}
