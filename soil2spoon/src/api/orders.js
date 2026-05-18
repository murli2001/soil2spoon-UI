import { fetchApi, fetchApiBlob } from './client'

/**
 * GET /api/orders — list current user's orders (auth required), newest first.
 * @returns {Promise<Array<{ id: string, orderDate: string, totalAmount: number, status: string, items: Array }>>}
 */
export async function getOrders() {
  return fetchApi('/api/orders')
}

/**
 * GET /api/orders/:id — single order for the current user (auth required).
 * 404 if missing, 403 if the order belongs to another user.
 */
export async function getOrderById(id) {
  return fetchApi(`/api/orders/${encodeURIComponent(String(id))}`)
}

/** GET /api/orders/:id/invoice — PDF invoice (same auth rules as order detail). */
export async function getOrderInvoiceBlob(id) {
  return fetchApiBlob(`/api/orders/${encodeURIComponent(String(id))}/invoice`)
}

/**
 * POST /api/orders — create order from current cart (auth required). Backend clears cart.
 * Optional {@code couponCode}. Shipping/marketplace/tax are computed from each product's admin settings.
 * @param {Object} [body] — delivery address fields (shipping*), paymentMethod, couponCode?
 * @returns {Promise<{ id: string, orderDate: string, totalAmount: number, status: string, items: Array }>}
 */
export async function createOrder(body = {}) {
  return fetchApi('/api/orders', {
    method: 'POST',
    body: JSON.stringify(body),
  })
}
