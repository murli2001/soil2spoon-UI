import { fetchApi, fetchApiFormData } from './client'
import { dedupeInflight } from './inflightDedupe'

export async function getCategories() {
  return dedupeInflight('GET /api/categories', () => fetchApi('/api/categories'))
}

export async function getProducts(params = {}) {
  const { category, page = 0, size = 20 } = params
  const search = new URLSearchParams()
  if (category) search.set('category', category)
  search.set('page', page)
  search.set('size', size)
  return dedupeInflight(`GET /api/products?${search}`, () => fetchApi(`/api/products?${search}`))
}

export async function getProductBySlug(slug) {
  const enc = encodeURIComponent(slug)
  return dedupeInflight(`GET /api/products/${enc}`, () => fetchApi(`/api/products/${enc}`))
}

/** Volume-pack tiers for a variant (auth not required). */
export async function getVariantPricingOptions(variantId) {
  const id = encodeURIComponent(String(variantId))
  return dedupeInflight(`GET /api/variants/${id}/pricing-options`, () =>
    fetchApi(`/api/variants/${id}/pricing-options`),
  )
}

export async function getFeaturedProducts() {
  return dedupeInflight('GET /api/products/featured', () => fetchApi('/api/products/featured'))
}

export async function getTrendingProducts() {
  return dedupeInflight('GET /api/products/trending', () => fetchApi('/api/products/trending'))
}

export async function getProductReviews(productId) {
  const id = encodeURIComponent(String(productId))
  return dedupeInflight(`GET /api/products/${id}/reviews`, () =>
    fetchApi(`/api/products/${productId}/reviews`),
  )
}

/**
 * Create a review for a product. Requires an authenticated session (cookies).
 */
export async function createProductReview(productId, body) {
  return fetchApi(`/api/products/${productId}/reviews`, {
    method: 'POST',
    body: JSON.stringify(body),
  })
}

/**
 * Update a review. Only the user who wrote the review can update. Requires auth.
 */
export async function updateProductReview(productId, reviewId, body) {
  return fetchApi(`/api/products/${productId}/reviews/${reviewId}`, {
    method: 'PUT',
    body: JSON.stringify(body),
  })
}

/**
 * Delete the current user's own review. Returns 403 if not the owner.
 */
export async function deleteOwnReview(productId, reviewId) {
  return fetchApi(`/api/products/${productId}/reviews/${reviewId}`, { method: 'DELETE' })
}

/**
 * Upload an image for a review attachment. Requires auth (not admin).
 * @param {File} file
 * @returns {Promise<{ secureUrl: string, publicId?: string }>}
 */
export async function uploadReviewImage(file) {
  const formData = new FormData()
  formData.append('file', file)
  return fetchApiFormData('/api/uploads/image', { method: 'POST', body: formData })
}
