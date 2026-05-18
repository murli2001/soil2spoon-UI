/**
 * Content API: FAQs, site information, policies (shipping, returns, contact).
 * Backend may not expose all of these yet; callers should fall back to static data on 404/failure.
 */
import { fetchApi } from './client'
import { dedupeInflight } from './inflightDedupe'

export async function getFaqs() {
  return dedupeInflight('GET /api/faqs', () => fetchApi('/api/faqs'))
}

/** Ordered home hero banners from the API (`GET /api/content/home-banners`). */
export async function getHomeBanners() {
  return dedupeInflight('GET /api/content/home-banners', () =>
    fetchApi('/api/content/home-banners'),
  )
}

function homeBannersArrayFromRaw(raw) {
  if (Array.isArray(raw)) return raw
  if (raw && typeof raw === 'object') {
    const o = raw
    if (Array.isArray(o.banners)) return o.banners
    if (Array.isArray(o.data)) return o.data
    if (Array.isArray(o.content)) return o.content
  }
  return []
}

/**
 * @param {unknown} raw
 * @returns {{ imageUrl: string, href: string, alt: string }[]}
 */
export function normalizeHomeBanners(raw) {
  const rawList = homeBannersArrayFromRaw(raw)
  return rawList
    .map((b, i) => {
      if (!b || typeof b !== 'object') return null
      const url =
        (typeof b.imageUrl === 'string' && b.imageUrl.trim()) ||
        (typeof b.image_url === 'string' && b.image_url.trim()) ||
        ''
      if (!url) return null
      const hrefRaw = b.href ?? b.link
      const href =
        typeof hrefRaw === 'string' && hrefRaw.trim().startsWith('/')
          ? hrefRaw.trim()
          : '/products'
      const altRaw = b.alt ?? b.altText ?? b.alt_text
      const alt =
        typeof altRaw === 'string' && altRaw.trim() ? altRaw.trim() : `Promotion ${i + 1}`
      return { imageUrl: url, href, alt }
    })
    .filter(Boolean)
}

export async function getSiteInformation(productId) {
  const path = productId
    ? `/api/content/site-information?productId=${encodeURIComponent(productId)}`
    : '/api/content/site-information'
  const key = productId
    ? `GET /api/content/site-information?productId=${encodeURIComponent(productId)}`
    : 'GET /api/content/site-information'
  return dedupeInflight(key, () => fetchApi(path))
}

export async function getShippingPolicy() {
  return dedupeInflight('GET /api/content/shipping', () => fetchApi('/api/content/shipping'))
}

export async function getReturnsPolicy() {
  return dedupeInflight('GET /api/content/returns', () => fetchApi('/api/content/returns'))
}

export async function getContactInfo() {
  return dedupeInflight('GET /api/content/contact', () => fetchApi('/api/content/contact'))
}
