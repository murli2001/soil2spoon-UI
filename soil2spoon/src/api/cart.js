import { fetchApi } from './client'

/**
 * GET /api/cart — returns current user's cart (auth required).
 * @param {RequestInit} [fetchOptions] - optional fetch opts (e.g. `{ signal }` to abort).
 */
export async function getCart(fetchOptions = {}) {
  return fetchApi('/api/cart', fetchOptions)
}

/**
 * PUT /api/cart — replace entire cart (auth required).
 * @param {Array<{ productId: number, quantity: number }>} items
 * @returns {Promise<Array>} new cart
 */
export async function setCart(items) {
  return fetchApi('/api/cart', {
    method: 'PUT',
    body: JSON.stringify(items),
  })
}
