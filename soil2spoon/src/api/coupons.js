import { fetchApi } from './client'

/** Active coupon (valid dates + active flag). 404 if missing or inactive window. */
export function getActiveCouponByCode(code) {
  const c = String(code ?? '').trim()
  if (!c) return Promise.reject(new Error('Coupon code required'))
  return fetchApi(`/api/coupons/by-code/${encodeURIComponent(c)}`)
}
