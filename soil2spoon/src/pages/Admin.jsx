import { useCallback, useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useAuthState } from '../context/AuthContext'
import { getCategories } from '../api/products'
import { getProducts } from '../api/products'
import * as adminApi from '../api/admin'
import AdminNav from '../components/AdminNav'

const emptyHighlights = () => ({
  brand: '',
  productType: '',
  dietaryPreference: '',
  keyFeatures: '',
  flavour: '',
  ingredients: '',
  allergenInformation: '',
  weight: '',
  unit: '',
  packagingType: '',
})
const emptyInformation = () => ({
  disclaimer: '',
  customerCareDetails: '',
  sellerName: '',
  sellerAddress: '',
  sellerLicenseNo: '',
  manufacturerName: '',
  countryOfOrigin: '',
  shelfLife: '',
})

function parseRupee0(raw) {
  const s = String(raw ?? '').trim()
  if (s === '') return 0
  const n = parseInt(s, 10)
  if (!Number.isFinite(n) || n < 0) return 0
  return n
}

function parsePct0(raw) {
  const s = String(raw ?? '').trim()
  if (s === '') return 0
  const n = parseInt(s, 10)
  if (!Number.isFinite(n)) return 0
  return Math.min(100, Math.max(0, n))
}

/** Blank → unlimited (null); non-negative integer otherwise. */
function parseOptionalStock(raw) {
  const s = String(raw ?? '').trim()
  if (s === '') return null
  const n = parseInt(s, 10)
  if (!Number.isFinite(n) || n < 0) return null
  return n
}

export default function Admin() {
  const { user } = useAuthState()
  const navigate = useNavigate()
  const [products, setProducts] = useState([])
  const [categories, setCategories] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [formOpen, setFormOpen] = useState(false)
  const [editingId, setEditingId] = useState(null)
  const [saving, setSaving] = useState(false)
  const [uploadingImageIndex, setUploadingImageIndex] = useState(null)
  const [imageUploadError, setImageUploadError] = useState(null)
  const [form, setForm] = useState({
    name: '',
    slug: '',
    price: '',
    originalPrice: '',
    catalogDiscountPercent: '',
    shippingAmountPerUnit: '',
    marketplaceFeePerUnit: '',
    taxPercent: '',
    categoryId: 'pastes',
    images: [''],
    description: '',
    netQty: '',
    featured: false,
    trending: false,
    highlights: emptyHighlights(),
    information: emptyInformation(),
    stockQuantity: '',
  })

  useEffect(() => {
    if (!user) {
      navigate('/login', { replace: true })
      return
    }
    if (user.role !== 'ADMIN') {
      navigate('/', { replace: true })
      return
    }
  }, [user, navigate])

  const load = useCallback(async () => {
    setError(null)
    setLoading(true)
    try {
      const [catRes, prodRes] = await Promise.all([
        getCategories(),
        getProducts({ page: 0, size: 200 }),
      ])
      setCategories(Array.isArray(catRes) ? catRes : catRes?.content ?? [])
      const list = prodRes?.content ?? prodRes ?? []
      setProducts(Array.isArray(list) ? list : [])
    } catch (e) {
      setError(e?.body?.message || e?.message || 'Failed to load')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    if (user?.role === 'ADMIN') load()
  }, [user?.role, load])

  const openCreate = () => {
    setEditingId(null)
    setForm({
      name: '',
      slug: '',
      price: '',
      originalPrice: '',
      catalogDiscountPercent: '',
      shippingAmountPerUnit: '',
      marketplaceFeePerUnit: '',
      taxPercent: '',
      categoryId: categories[0]?.id ?? 'pastes',
      images: [''],
      description: '',
      netQty: '',
      featured: false,
      trending: false,
      highlights: emptyHighlights(),
      information: emptyInformation(),
      stockQuantity: '',
    })
    setImageUploadError(null)
    setFormOpen(true)
  }

  const openEdit = (p) => {
    setEditingId(p.id)
    const h = p.highlights ?? {}
    const i = p.information ?? {}
    const imgs = Array.isArray(p.images) && p.images.length > 0
      ? [...p.images]
      : (p.image ? [p.image] : [''])
    setForm({
      name: p.name ?? '',
      slug: p.slug ?? '',
      price: p.price ?? '',
      originalPrice: p.originalPrice ?? '',
      catalogDiscountPercent: p.catalogDiscountPercent != null ? String(p.catalogDiscountPercent) : '',
      shippingAmountPerUnit:
        p.shippingAmountPerUnit != null ? String(p.shippingAmountPerUnit) : '',
      marketplaceFeePerUnit:
        p.marketplaceFeePerUnit != null ? String(p.marketplaceFeePerUnit) : '',
      taxPercent: p.taxPercent != null ? String(p.taxPercent) : '',
      categoryId: p.category ?? 'pastes',
      images: imgs,
      description: p.description ?? '',
      netQty: p.netQty ?? '',
      featured: !!p.featured,
      trending: !!p.trending,
      highlights: {
        brand: h.brand ?? '',
        productType: h.productType ?? '',
        dietaryPreference: h.dietaryPreference ?? '',
        keyFeatures: h.keyFeatures ?? '',
        flavour: h.flavour ?? '',
        ingredients: h.ingredients ?? '',
        allergenInformation: h.allergenInformation ?? '',
        weight: h.weight ?? '',
        unit: h.unit ?? '',
        packagingType: h.packagingType ?? '',
      },
      information: {
        disclaimer: i.disclaimer ?? '',
        customerCareDetails: i.customerCareDetails ?? '',
        sellerName: i.sellerName ?? '',
        sellerAddress: i.sellerAddress ?? '',
        sellerLicenseNo: i.sellerLicenseNo ?? '',
        manufacturerName: i.manufacturerName ?? '',
        countryOfOrigin: i.countryOfOrigin ?? '',
        shelfLife: i.shelfLife ?? '',
      },
      stockQuantity: p.stockQuantity != null ? String(p.stockQuantity) : '',
    })
    setImageUploadError(null)
    setFormOpen(true)
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    setSaving(true)
    setError(null)
    try {
      const catalogueImages = form.images.map((s) => s.trim()).filter(Boolean)
      const payload = {
        name: form.name.trim(),
        slug: form.slug.trim() || form.name.trim().toLowerCase().replace(/\s+/g, '-'),
        price: form.price === '' ? 0 : parseInt(form.price, 10),
        originalPrice: form.originalPrice === '' ? null : parseInt(form.originalPrice, 10),
        catalogDiscountPercent: parsePct0(form.catalogDiscountPercent),
        shippingAmountPerUnit: parseRupee0(form.shippingAmountPerUnit),
        marketplaceFeePerUnit: parseRupee0(form.marketplaceFeePerUnit),
        taxPercent: parsePct0(form.taxPercent),
        categoryId: form.categoryId || 'pastes',
        image: catalogueImages[0] || null,
        images: catalogueImages.length > 0 ? catalogueImages : undefined,
        description: form.description.trim() || null,
        netQty: form.netQty.trim() || null,
        featured: form.featured,
        trending: form.trending,
        highlights: form.highlights,
        information: form.information,
        stockQuantity: parseOptionalStock(form.stockQuantity),
      }
      if (editingId) {
        await adminApi.updateProduct(editingId, payload)
      } else {
        await adminApi.createProduct(payload)
      }
      setFormOpen(false)
      load()
    } catch (err) {
      setError(err?.body?.message || err?.message || 'Request failed')
    } finally {
      setSaving(false)
    }
  }

  const handleDelete = async (id) => {
    if (!window.confirm('Delete this product?')) return
    setError(null)
    try {
      await adminApi.deleteProduct(id)
      load()
    } catch (err) {
      setError(err?.body?.message || err?.message || 'Delete failed')
    }
  }

  const handleProductImageFileChange = async (index, event) => {
    const input = event.target
    const file = input.files?.[0]
    input.value = ''
    if (!file) return
    if (!file.type.startsWith('image/')) {
      setImageUploadError('Only image files are allowed.')
      return
    }
    setUploadingImageIndex(index)
    setImageUploadError(null)
    try {
      const data = await adminApi.uploadAdminImage(file)
      const url = data?.secureUrl
      if (url) {
        setForm((f) => ({
          ...f,
          images: f.images.map((u, i) => (i === index ? url : u)),
        }))
      }
    } catch (err) {
      setImageUploadError(err?.body?.message || err?.message || 'Upload failed')
    } finally {
      setUploadingImageIndex(null)
    }
  }

  if (!user) return null
  if (user.role !== 'ADMIN') return null

  return (
    <div className="mx-auto max-w-6xl px-4 py-8">
      <div className="mb-6 flex items-center gap-4">
        <Link to="/dashboard" className="text-[var(--color-primary)] hover:underline">
          ← Your Account
        </Link>
      </div>
      <AdminNav />
      <h1 className="text-2xl font-semibold text-[var(--color-text)] mb-6">Admin – Products</h1>
      {error && (
        <div className="mb-4 rounded-lg bg-red-100 px-4 py-2 text-red-800" role="alert">
          {error}
        </div>
      )}
      {loading ? (
        <p className="text-[var(--color-text-tertiary)]">Loading…</p>
      ) : (
        <>
          <div className="mb-4 flex items-center justify-between">
            <p className="text-sm text-[var(--color-text-secondary)]">{products.length} product(s)</p>
            <button
              type="button"
              onClick={openCreate}
              className="rounded-lg bg-[var(--color-primary)] px-4 py-2 text-sm font-medium text-white hover:opacity-90"
            >
              Add product
            </button>
          </div>
          <div className="overflow-x-auto rounded-lg border border-[var(--color-border)]">
            <table className="min-w-full text-left text-sm">
              <thead className="bg-[var(--color-surface)]">
                <tr>
                  <th className="px-4 py-2 font-medium text-[var(--color-text)]">Name</th>
                  <th className="px-4 py-2 font-medium text-[var(--color-text)]">Slug</th>
                  <th className="px-4 py-2 font-medium text-[var(--color-text)]">Price</th>
                  <th className="px-4 py-2 font-medium text-[var(--color-text)]">Stock</th>
                  <th className="px-4 py-2 font-medium text-[var(--color-text)]">Category</th>
                  <th className="px-4 py-2 font-medium text-[var(--color-text)]">Actions</th>
                </tr>
              </thead>
              <tbody>
                {products.map((p) => (
                  <tr key={p.id} className="border-t border-[var(--color-border)]">
                    <td className="px-4 py-2 text-[var(--color-text)]">{p.name}</td>
                    <td className="px-4 py-2 text-[var(--color-text-secondary)]">{p.slug}</td>
                    <td className="px-4 py-2 text-[var(--color-text)]">₹{p.price}</td>
                    <td className="px-4 py-2 text-[var(--color-text-secondary)] tabular-nums">
                      {p.stockQuantity != null ? p.stockQuantity : '∞'}
                    </td>
                    <td className="px-4 py-2 text-[var(--color-text-secondary)]">{p.category}</td>
                    <td className="px-4 py-2">
                      <button
                        type="button"
                        onClick={() => openEdit(p)}
                        className="mr-2 text-[var(--color-primary)] hover:underline"
                      >
                        Edit
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDelete(p.id)}
                        className="text-red-600 hover:underline"
                      >
                        Delete
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}

      {formOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 overflow-y-auto" role="dialog" aria-modal="true" aria-label={editingId ? 'Edit product' : 'Add product'}>
          <div className="w-full max-w-md max-h-[90vh] overflow-y-auto rounded-xl bg-[var(--color-surface)] p-6 shadow-xl my-auto">
            <h2 className="text-lg font-semibold text-[var(--color-text)] mb-4">
              {editingId ? 'Edit product' : 'Add product'}
            </h2>
            <form onSubmit={handleSubmit} className="space-y-3">
              <div>
                <label className="block text-sm font-medium text-[var(--color-text)]">Name</label>
                <input
                  type="text"
                  value={form.name}
                  onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
                  className="mt-1 w-full rounded-lg border border-[var(--color-border)] bg-[var(--color-bg)] px-3 py-2 text-[var(--color-text)]"
                  required
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-[var(--color-text)]">Slug</label>
                <input
                  type="text"
                  value={form.slug}
                  onChange={(e) => setForm((f) => ({ ...f, slug: e.target.value }))}
                  className="mt-1 w-full rounded-lg border border-[var(--color-border)] bg-[var(--color-bg)] px-3 py-2 text-[var(--color-text)]"
                  placeholder="auto from name if empty"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-sm font-medium text-[var(--color-text)]">Price (₹)</label>
                  <input
                    type="number"
                    min="0"
                    value={form.price}
                    onChange={(e) => setForm((f) => ({ ...f, price: e.target.value }))}
                    className="mt-1 w-full rounded-lg border border-[var(--color-border)] bg-[var(--color-bg)] px-3 py-2 text-[var(--color-text)]"
                    required
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-[var(--color-text)]">Original (₹)</label>
                  <input
                    type="number"
                    min="0"
                    value={form.originalPrice}
                    onChange={(e) => setForm((f) => ({ ...f, originalPrice: e.target.value }))}
                    className="mt-1 w-full rounded-lg border border-[var(--color-border)] bg-[var(--color-bg)] px-3 py-2 text-[var(--color-text)]"
                  />
                </div>
              </div>
              <div>
                <label className="block text-sm font-medium text-[var(--color-text)]">Category</label>
                <select
                  value={form.categoryId}
                  onChange={(e) => setForm((f) => ({ ...f, categoryId: e.target.value }))}
                  className="mt-1 w-full rounded-lg border border-[var(--color-border)] bg-[var(--color-bg)] px-3 py-2 text-[var(--color-text)]"
                >
                  {categories.map((c) => (
                    <option key={c.id} value={c.id}>{c.name ?? c.id}</option>
                  ))}
                  {categories.length === 0 && <option value="pastes">pastes</option>}
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-[var(--color-text)]">Stock (units)</label>
                <input
                  type="number"
                  min="0"
                  value={form.stockQuantity}
                  onChange={(e) => setForm((f) => ({ ...f, stockQuantity: e.target.value }))}
                  className="mt-1 w-full rounded-lg border border-[var(--color-border)] bg-[var(--color-bg)] px-3 py-2 text-[var(--color-text)]"
                  placeholder="Leave blank for unlimited"
                />
                <p className="mt-1 text-xs text-[var(--color-text-tertiary)]">
                  Tracked SKUs decrement on checkout and restore if the order is cancelled while pending.
                </p>
              </div>
              <fieldset className="space-y-3 rounded-lg border border-[var(--color-border)] bg-[var(--color-bg-muted)]/30 p-4">
                <legend className="text-xs font-semibold uppercase tracking-wide text-[var(--color-text-secondary)]">
                  Checkout fees (per qty unit)
                </legend>
                <p className="text-xs text-[var(--color-text-tertiary)]">
                  Shoppers do not enter these. Tax applies to each line&apos;s share of items after promotions.
                </p>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-sm font-medium text-[var(--color-text)]">Catalog discount %</label>
                    <input
                      type="number"
                      min="0"
                      max="100"
                      value={form.catalogDiscountPercent}
                      onChange={(e) => setForm((f) => ({ ...f, catalogDiscountPercent: e.target.value }))}
                      className="mt-1 w-full rounded-lg border border-[var(--color-border)] bg-[var(--color-bg)] px-3 py-2 text-[var(--color-text)]"
                      placeholder="0"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-[var(--color-text)]">Tax %</label>
                    <input
                      type="number"
                      min="0"
                      max="100"
                      value={form.taxPercent}
                      onChange={(e) => setForm((f) => ({ ...f, taxPercent: e.target.value }))}
                      className="mt-1 w-full rounded-lg border border-[var(--color-border)] bg-[var(--color-bg)] px-3 py-2 text-[var(--color-text)]"
                      placeholder="0"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-[var(--color-text)]">Shipping ₹ / unit</label>
                    <input
                      type="number"
                      min="0"
                      value={form.shippingAmountPerUnit}
                      onChange={(e) => setForm((f) => ({ ...f, shippingAmountPerUnit: e.target.value }))}
                      className="mt-1 w-full rounded-lg border border-[var(--color-border)] bg-[var(--color-bg)] px-3 py-2 text-[var(--color-text)]"
                      placeholder="0"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-[var(--color-text)]">Marketplace ₹ / unit</label>
                    <input
                      type="number"
                      min="0"
                      value={form.marketplaceFeePerUnit}
                      onChange={(e) => setForm((f) => ({ ...f, marketplaceFeePerUnit: e.target.value }))}
                      className="mt-1 w-full rounded-lg border border-[var(--color-border)] bg-[var(--color-bg)] px-3 py-2 text-[var(--color-text)]"
                      placeholder="0"
                    />
                  </div>
                </div>
              </fieldset>
              <div>
                <label className="block text-sm font-medium text-[var(--color-text)]">Photo catalogue</label>
                <p className="mt-1 text-xs text-[var(--color-text-tertiary)]">
                  Add or remove product images (admin only). First image is the main one (cards, listing). Paste a URL or upload a file (backend sends it to Cloudinary when CLOUDINARY_* env vars are set).
                </p>
                {imageUploadError && (
                  <p className="mt-2 text-sm text-red-600" role="alert">
                    {imageUploadError}
                  </p>
                )}
                <div className="mt-2 space-y-3">
                  {form.images.map((url, index) => (
                    <div key={index} className="flex gap-2 rounded-lg border border-[var(--color-border)] bg-[var(--color-bg-muted)]/50 p-3">
                      <div className="min-w-0 flex-1">
                        <label className="block text-xs font-medium text-[var(--color-text-secondary)]">
                          Image {index + 1}{index === 0 ? ' (main)' : ''}
                        </label>
                        <input
                          type="file"
                          accept="image/*"
                          className="hidden"
                          id={`admin-product-image-file-${index}`}
                          onChange={(e) => handleProductImageFileChange(index, e)}
                        />
                        <input
                          type="url"
                          value={url}
                          onChange={(e) => setForm((f) => ({
                            ...f,
                            images: f.images.map((u, i) => (i === index ? e.target.value : u)),
                          }))}
                          className="mt-1 w-full rounded-lg border border-[var(--color-border)] bg-[var(--color-bg)] px-3 py-2 text-sm text-[var(--color-text)]"
                          placeholder="https://res.cloudinary.com/..."
                        />
                        {url.trim() && (
                          <div className="mt-1.5 inline-block rounded-lg border border-[var(--color-border)] bg-[var(--color-bg)] p-2">
                            <img src={url.trim()} alt="" className="max-h-24 rounded object-contain" onError={(e) => { e.target.style.display = 'none' }} />
                          </div>
                        )}
                      </div>
                      <div className="flex flex-col justify-start gap-2 pt-6">
                        <button
                          type="button"
                          disabled={uploadingImageIndex !== null}
                          onClick={() => document.getElementById(`admin-product-image-file-${index}`)?.click()}
                          className="rounded-lg border border-[var(--color-border)] px-2 py-1.5 text-xs font-medium text-[var(--color-text-secondary)] hover:bg-[var(--color-bg)] hover:text-[var(--color-primary)] focus:outline-none focus:ring-2 focus:ring-[var(--color-primary)] disabled:opacity-50"
                        >
                          {uploadingImageIndex === index ? 'Uploading…' : 'Upload file'}
                        </button>
                        <button
                          type="button"
                          onClick={() => setForm((f) => ({
                            ...f,
                            images: f.images.length > 1 ? f.images.filter((_, i) => i !== index) : [''],
                          }))}
                          className="rounded-lg border border-[var(--color-border)] px-2 py-1.5 text-xs font-medium text-[var(--color-text-secondary)] hover:bg-[var(--color-bg)] hover:text-red-600 focus:outline-none focus:ring-2 focus:ring-[var(--color-primary)]"
                          title="Remove image"
                        >
                          Remove
                        </button>
                      </div>
                    </div>
                  ))}
                  <button
                    type="button"
                    onClick={() => setForm((f) => ({ ...f, images: [...f.images, ''] }))}
                    className="w-full rounded-lg border-2 border-dashed border-[var(--color-border)] py-2.5 text-sm font-medium text-[var(--color-text-secondary)] hover:border-[var(--color-primary)] hover:text-[var(--color-primary)] focus:outline-none focus:ring-2 focus:ring-[var(--color-primary)]"
                  >
                    + Add another image
                  </button>
                </div>
              </div>
              <div>
                <label className="block text-sm font-medium text-[var(--color-text)]">Net qty</label>
                <input
                  type="text"
                  value={form.netQty}
                  onChange={(e) => setForm((f) => ({ ...f, netQty: e.target.value }))}
                  className="mt-1 w-full rounded-lg border border-[var(--color-border)] bg-[var(--color-bg)] px-3 py-2 text-[var(--color-text)]"
                  placeholder="e.g. 200g"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-[var(--color-text)]">Description</label>
                <textarea
                  value={form.description}
                  onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))}
                  rows={2}
                  className="mt-1 w-full rounded-lg border border-[var(--color-border)] bg-[var(--color-bg)] px-3 py-2 text-[var(--color-text)]"
                />
              </div>

              {/* Highlights */}
              <fieldset className="space-y-3 rounded-lg border border-[var(--color-border)] p-4">
                <legend className="text-sm font-semibold text-[var(--color-text)]">Highlights</legend>
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div>
                    <label className="block text-xs font-medium text-[var(--color-text-secondary)]">Brand</label>
                    <input type="text" value={form.highlights.brand} onChange={(e) => setForm((f) => ({ ...f, highlights: { ...f.highlights, brand: e.target.value } }))} className="mt-1 w-full rounded border border-[var(--color-border)] bg-[var(--color-bg)] px-2 py-1.5 text-sm text-[var(--color-text)]" placeholder="e.g. Soil2Spoon" />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-[var(--color-text-secondary)]">Product type</label>
                    <input type="text" value={form.highlights.productType} onChange={(e) => setForm((f) => ({ ...f, highlights: { ...f.highlights, productType: e.target.value } }))} className="mt-1 w-full rounded border border-[var(--color-border)] bg-[var(--color-bg)] px-2 py-1.5 text-sm text-[var(--color-text)]" placeholder="e.g. Paste" />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-[var(--color-text-secondary)]">Dietary preference</label>
                    <input type="text" value={form.highlights.dietaryPreference} onChange={(e) => setForm((f) => ({ ...f, highlights: { ...f.highlights, dietaryPreference: e.target.value } }))} className="mt-1 w-full rounded border border-[var(--color-border)] bg-[var(--color-bg)] px-2 py-1.5 text-sm text-[var(--color-text)]" placeholder="e.g. Vegetarian" />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-[var(--color-text-secondary)]">Flavour</label>
                    <input type="text" value={form.highlights.flavour} onChange={(e) => setForm((f) => ({ ...f, highlights: { ...f.highlights, flavour: e.target.value } }))} className="mt-1 w-full rounded border border-[var(--color-border)] bg-[var(--color-bg)] px-2 py-1.5 text-sm text-[var(--color-text)]" placeholder="e.g. Garlic" />
                  </div>
                  <div className="sm:col-span-2">
                    <label className="block text-xs font-medium text-[var(--color-text-secondary)]">Key features</label>
                    <input type="text" value={form.highlights.keyFeatures} onChange={(e) => setForm((f) => ({ ...f, highlights: { ...f.highlights, keyFeatures: e.target.value } }))} className="mt-1 w-full rounded border border-[var(--color-border)] bg-[var(--color-bg)] px-2 py-1.5 text-sm text-[var(--color-text)]" placeholder="e.g. No preservatives, Fresh" />
                  </div>
                  <div className="sm:col-span-2">
                    <label className="block text-xs font-medium text-[var(--color-text-secondary)]">Ingredients</label>
                    <input type="text" value={form.highlights.ingredients} onChange={(e) => setForm((f) => ({ ...f, highlights: { ...f.highlights, ingredients: e.target.value } }))} className="mt-1 w-full rounded border border-[var(--color-border)] bg-[var(--color-bg)] px-2 py-1.5 text-sm text-[var(--color-text)]" placeholder="e.g. Garlic, water, salt" />
                  </div>
                  <div className="sm:col-span-2">
                    <label className="block text-xs font-medium text-[var(--color-text-secondary)]">Allergen information</label>
                    <input type="text" value={form.highlights.allergenInformation} onChange={(e) => setForm((f) => ({ ...f, highlights: { ...f.highlights, allergenInformation: e.target.value } }))} className="mt-1 w-full rounded border border-[var(--color-border)] bg-[var(--color-bg)] px-2 py-1.5 text-sm text-[var(--color-text)]" placeholder="e.g. Contains: None known" />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-[var(--color-text-secondary)]">Weight</label>
                    <input type="text" value={form.highlights.weight} onChange={(e) => setForm((f) => ({ ...f, highlights: { ...f.highlights, weight: e.target.value } }))} className="mt-1 w-full rounded border border-[var(--color-border)] bg-[var(--color-bg)] px-2 py-1.5 text-sm text-[var(--color-text)]" placeholder="e.g. 200" />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-[var(--color-text-secondary)]">Unit</label>
                    <input type="text" value={form.highlights.unit} onChange={(e) => setForm((f) => ({ ...f, highlights: { ...f.highlights, unit: e.target.value } }))} className="mt-1 w-full rounded border border-[var(--color-border)] bg-[var(--color-bg)] px-2 py-1.5 text-sm text-[var(--color-text)]" placeholder="e.g. g" />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-[var(--color-text-secondary)]">Packaging type</label>
                    <input type="text" value={form.highlights.packagingType} onChange={(e) => setForm((f) => ({ ...f, highlights: { ...f.highlights, packagingType: e.target.value } }))} className="mt-1 w-full rounded border border-[var(--color-border)] bg-[var(--color-bg)] px-2 py-1.5 text-sm text-[var(--color-text)]" placeholder="e.g. Jar" />
                  </div>
                </div>
              </fieldset>

              {/* Information */}
              <fieldset className="space-y-3 rounded-lg border border-[var(--color-border)] p-4">
                <legend className="text-sm font-semibold text-[var(--color-text)]">Information</legend>
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div className="sm:col-span-2">
                    <label className="block text-xs font-medium text-[var(--color-text-secondary)]">Disclaimer</label>
                    <textarea value={form.information.disclaimer} onChange={(e) => setForm((f) => ({ ...f, information: { ...f.information, disclaimer: e.target.value } }))} rows={2} className="mt-1 w-full rounded border border-[var(--color-border)] bg-[var(--color-bg)] px-2 py-1.5 text-sm text-[var(--color-text)]" placeholder="Product disclaimer text" />
                  </div>
                  <div className="sm:col-span-2">
                    <label className="block text-xs font-medium text-[var(--color-text-secondary)]">Customer care details</label>
                    <textarea value={form.information.customerCareDetails} onChange={(e) => setForm((f) => ({ ...f, information: { ...f.information, customerCareDetails: e.target.value } }))} rows={2} className="mt-1 w-full rounded border border-[var(--color-border)] bg-[var(--color-bg)] px-2 py-1.5 text-sm text-[var(--color-text)]" placeholder="Contact / support info" />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-[var(--color-text-secondary)]">Seller name</label>
                    <input type="text" value={form.information.sellerName} onChange={(e) => setForm((f) => ({ ...f, information: { ...f.information, sellerName: e.target.value } }))} className="mt-1 w-full rounded border border-[var(--color-border)] bg-[var(--color-bg)] px-2 py-1.5 text-sm text-[var(--color-text)]" />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-[var(--color-text-secondary)]">Seller license no.</label>
                    <input type="text" value={form.information.sellerLicenseNo} onChange={(e) => setForm((f) => ({ ...f, information: { ...f.information, sellerLicenseNo: e.target.value } }))} className="mt-1 w-full rounded border border-[var(--color-border)] bg-[var(--color-bg)] px-2 py-1.5 text-sm text-[var(--color-text)]" />
                  </div>
                  <div className="sm:col-span-2">
                    <label className="block text-xs font-medium text-[var(--color-text-secondary)]">Seller address</label>
                    <input type="text" value={form.information.sellerAddress} onChange={(e) => setForm((f) => ({ ...f, information: { ...f.information, sellerAddress: e.target.value } }))} className="mt-1 w-full rounded border border-[var(--color-border)] bg-[var(--color-bg)] px-2 py-1.5 text-sm text-[var(--color-text)]" />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-[var(--color-text-secondary)]">Manufacturer name</label>
                    <input type="text" value={form.information.manufacturerName} onChange={(e) => setForm((f) => ({ ...f, information: { ...f.information, manufacturerName: e.target.value } }))} className="mt-1 w-full rounded border border-[var(--color-border)] bg-[var(--color-bg)] px-2 py-1.5 text-sm text-[var(--color-text)]" />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-[var(--color-text-secondary)]">Country of origin</label>
                    <input type="text" value={form.information.countryOfOrigin} onChange={(e) => setForm((f) => ({ ...f, information: { ...f.information, countryOfOrigin: e.target.value } }))} className="mt-1 w-full rounded border border-[var(--color-border)] bg-[var(--color-bg)] px-2 py-1.5 text-sm text-[var(--color-text)]" placeholder="e.g. India" />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-[var(--color-text-secondary)]">Shelf life</label>
                    <input type="text" value={form.information.shelfLife} onChange={(e) => setForm((f) => ({ ...f, information: { ...f.information, shelfLife: e.target.value } }))} className="mt-1 w-full rounded border border-[var(--color-border)] bg-[var(--color-bg)] px-2 py-1.5 text-sm text-[var(--color-text)]" placeholder="e.g. 180 days" />
                  </div>
                </div>
              </fieldset>

              <div className="flex gap-4">
                <label className="flex items-center gap-2 text-sm text-[var(--color-text)]">
                  <input
                    type="checkbox"
                    checked={form.featured}
                    onChange={(e) => setForm((f) => ({ ...f, featured: e.target.checked }))}
                    className="rounded"
                  />
                  Featured
                </label>
                <label className="flex items-center gap-2 text-sm text-[var(--color-text)]">
                  <input
                    type="checkbox"
                    checked={form.trending}
                    onChange={(e) => setForm((f) => ({ ...f, trending: e.target.checked }))}
                    className="rounded"
                  />
                  Trending
                </label>
              </div>
              <div className="mt-4 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setFormOpen(false)
                    setImageUploadError(null)
                  }}
                  className="rounded-lg border border-[var(--color-border)] px-4 py-2 text-sm text-[var(--color-text)]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving || uploadingImageIndex !== null}
                  className="rounded-lg bg-[var(--color-primary)] px-4 py-2 text-sm font-medium text-white disabled:opacity-60"
                >
                  {saving ? 'Saving…' : editingId ? 'Update' : 'Create'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}
