import { fetchApi, fetchApiFormData } from './client'

/**
 * Admin product CRUD. Requires admin JWT (cookie and/or Bearer).
 */
export async function createProduct(body) {
  return fetchApi('/api/admin/products', { method: 'POST', body: JSON.stringify(body) })
}

export async function updateProduct(id, body) {
  return fetchApi(`/api/admin/products/${id}`, { method: 'PUT', body: JSON.stringify(body) })
}

export async function deleteProduct(id) {
  return fetchApi(`/api/admin/products/${id}`, { method: 'DELETE' })
}

/**
 * Delete any review (admin only). Updates product review count/rating on backend.
 */
export async function deleteReview(productId, reviewId) {
  return fetchApi(`/api/admin/products/${productId}/reviews/${reviewId}`, { method: 'DELETE' })
}

/**
 * Upload a product image via backend → Cloudinary. Requires ADMIN and Cloudinary env on server.
 * @param {File} file
 * @returns {Promise<{ secureUrl: string, publicId?: string }>}
 */
export async function uploadAdminImage(file) {
  const formData = new FormData()
  formData.append('file', file)
  return fetchApiFormData('/api/admin/uploads/image', {
    method: 'POST',
    body: formData,
  })
}

/**
 * Admin categories CRUD.
 */
export async function getAdminCategories() {
  return fetchApi('/api/categories')
}

export async function createCategory(body) {
  return fetchApi('/api/admin/categories', { method: 'POST', body: JSON.stringify(body) })
}

export async function updateCategory(id, body) {
  return fetchApi(`/api/admin/categories/${id}`, { method: 'PUT', body: JSON.stringify(body) })
}

export async function deleteCategory(id) {
  return fetchApi(`/api/admin/categories/${id}`, { method: 'DELETE' })
}

/**
 * Admin user management.
 */
export async function getUsers(params = {}) {
  const { role, page = 0, size = 20 } = params
  const q = new URLSearchParams()
  if (role) q.set('role', role)
  q.set('page', page)
  q.set('size', size)
  return fetchApi(`/api/admin/users?${q}`)
}

export async function getUser(id) {
  return fetchApi(`/api/admin/users/${id}`)
}

export async function changeUserRole(id, role) {
  return fetchApi(`/api/admin/users/${id}/role`, { method: 'PUT', body: JSON.stringify({ role }) })
}

export async function resetUserPassword(id, newPassword) {
  return fetchApi(`/api/admin/users/${id}/reset-password`, { method: 'PUT', body: JSON.stringify({ newPassword }) })
}

export async function enableUser(id) {
  return fetchApi(`/api/admin/users/${id}/enable`, { method: 'PUT' })
}

export async function disableUser(id) {
  return fetchApi(`/api/admin/users/${id}/disable`, { method: 'PUT' })
}

export async function deleteUser(id) {
  return fetchApi(`/api/admin/users/${id}`, { method: 'DELETE' })
}

/**
 * Admin: list all orders (paged, newest first). Requires ADMIN role.
 * @param {{ page?: number, size?: number }} [params]
 */
export async function getAdminOrders(params = {}) {
  const { page = 0, size = 20 } = params
  const q = new URLSearchParams()
  q.set('page', page)
  q.set('size', size)
  q.set('sort', 'orderDate,desc')
  return fetchApi(`/api/admin/orders?${q}`)
}

/**
 * Admin: update order status (PENDING → CONFIRMED | CANCELLED, etc.). Requires ADMIN role.
 * @param {string} id Order id
 * @param {string} status PENDING | CONFIRMED | SHIPPED | DELIVERED | CANCELLED
 */
export async function updateOrderStatus(id, status) {
  return fetchApi(`/api/admin/orders/${id}/status`, {
    method: 'PUT',
    body: JSON.stringify({ status }),
  })
}
