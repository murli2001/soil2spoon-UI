import { useState, useEffect, useCallback, useMemo } from 'react'
import { useParams, Link, useNavigate } from 'react-router-dom'
import { motion } from 'framer-motion'
import { getProductBySlug, getProductReviews, createProductReview, updateProductReview, deleteOwnReview, getVariantPricingOptions, uploadReviewImage } from '../api/products'
import { getSiteInformation } from '../api/content'
import { getProductInformation, defaultInformation } from '../data/siteInformation'
import { useCart } from '../context/CartContext'
import { useAuthState } from '../context/AuthContext'
import { deleteReview as deleteReviewApi } from '../api/admin'
import ProductImage from '../components/ProductImage'

const HIGHLIGHTS_LABELS = {
  brand: 'Brand',
  productType: 'Product type',
  dietaryPreference: 'Dietary preference',
  keyFeatures: 'Key features',
  flavour: 'Flavour',
  ingredients: 'Ingredients',
  allergenInformation: 'Allergen information',
  weight: 'Weight',
  unit: 'Unit',
  packagingType: 'Packaging type',
}

export default function ProductDetail() {
  const { slug } = useParams()
  const navigate = useNavigate()
  const [product, setProduct] = useState(null)
  const [reviews, setReviews] = useState([])
  const [siteInfo, setSiteInfo] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const { cart, addToCart, updateQuantity } = useCart()
  const { user } = useAuthState()
  const [activeImage, setActiveImage] = useState(0)
  const [reviewRating, setReviewRating] = useState(5)
  const [reviewText, setReviewText] = useState('')
  const [reviewImages, setReviewImages] = useState([])
  const [reviewImageUploading, setReviewImageUploading] = useState(false)
  const [reviewImageError, setReviewImageError] = useState(null)
  const [reviewSubmitting, setReviewSubmitting] = useState(false)
  const [reviewError, setReviewError] = useState(null)
  const [editingReviewId, setEditingReviewId] = useState(null)
  const [editRating, setEditRating] = useState(5)
  const [editText, setEditText] = useState('')
  const [editImages, setEditImages] = useState([])
  const [editImageUploading, setEditImageUploading] = useState(false)
  const [editImageError, setEditImageError] = useState(null)
  const [editSubmitting, setEditSubmitting] = useState(false)
  const [editError, setEditError] = useState(null)
  const [deletingReviewId, setDeletingReviewId] = useState(null)
  const [deleteError, setDeleteError] = useState(null)
  const [selectedVariantId, setSelectedVariantId] = useState(null)
  const [pricingOptions, setPricingOptions] = useState([])
  const [selectedPackIndex, setSelectedPackIndex] = useState(0)
  const [pricingLoading, setPricingLoading] = useState(false)

  useEffect(() => {
    if (!slug) return
    let cancelled = false
    setLoading(true)
    setError(null)
    setSiteInfo(null)
    getProductBySlug(slug)
      .then((p) => {
        if (!cancelled) setProduct(p)
        return p
      })
      .then((p) => {
        if (p?.id && !cancelled) return getProductReviews(p.id)
        return []
      })
      .then((r) => { if (!cancelled) setReviews(Array.isArray(r) ? r : []) })
      .catch((err) => { if (!cancelled) setError(err.message || 'Failed to load') })
      .finally(() => { if (!cancelled) setLoading(false) })
    return () => { cancelled = true }
  }, [slug])

  useEffect(() => {
    if (!product?.id) return
    let cancelled = false
    getSiteInformation(product.id)
      .then((data) => {
        if (!cancelled && data && typeof data === 'object') setSiteInfo(data)
      })
      .catch(() => {})
    return () => { cancelled = true }
  }, [product?.id])

  useEffect(() => {
    if (!product?.variants?.length) {
      setPricingOptions([])
      setSelectedVariantId(null)
      setSelectedPackIndex(0)
      return
    }
    setSelectedVariantId((prev) => {
      const ids = product.variants.map((v) => String(v.id))
      if (prev && ids.includes(String(prev))) return prev
      return product.variants[0].id
    })
  }, [product?.id, product?.variants])

  useEffect(() => {
    if (!selectedVariantId) {
      setPricingOptions([])
      return
    }
    let cancelled = false
    setPricingLoading(true)
    getVariantPricingOptions(selectedVariantId)
      .then((opts) => {
        if (!cancelled && Array.isArray(opts)) {
          setPricingOptions(opts)
          setSelectedPackIndex(0)
        }
      })
      .catch(() => {
        if (!cancelled) setPricingOptions([])
      })
      .finally(() => {
        if (!cancelled) setPricingLoading(false)
      })
    return () => {
      cancelled = true
    }
  }, [selectedVariantId])

  const scrollToReviews = useCallback(() => {
    document.getElementById('product-reviews')?.scrollIntoView({ behavior: 'smooth', block: 'start' })
  }, [])

  const handleReviewImagePick = useCallback(async (e) => {
    const input = e.target
    const file = input.files?.[0]
    input.value = ''
    if (!file) return
    if (reviewImages.length >= 6) {
      setReviewImageError('You can attach up to 6 images.')
      return
    }
    setReviewImageUploading(true)
    setReviewImageError(null)
    try {
      const data = await uploadReviewImage(file)
      if (data?.secureUrl) setReviewImages((prev) => [...prev, data.secureUrl])
    } catch (err) {
      setReviewImageError(err?.body?.message || err?.message || 'Image upload failed.')
    } finally {
      setReviewImageUploading(false)
    }
  }, [reviewImages.length])

  const handleSubmitReview = useCallback(async (e) => {
    e.preventDefault()
    if (!product?.id || !user) return
    setReviewSubmitting(true)
    setReviewError(null)
    try {
      await createProductReview(product.id, { rating: reviewRating, text: reviewText.trim(), images: reviewImages })
      setReviewRating(5)
      setReviewText('')
      setReviewImages([])
      setReviewImageError(null)
      const [updatedProduct, list] = await Promise.all([
        getProductBySlug(slug),
        getProductReviews(product.id),
      ])
      setProduct(updatedProduct)
      setReviews(Array.isArray(list) ? list : [])
    } catch (err) {
      setReviewError(err?.body?.message || err?.message || 'Failed to submit review')
    } finally {
      setReviewSubmitting(false)
    }
  }, [product?.id, slug, user, reviewRating, reviewText, reviewImages])

  const handleEditImagePick = useCallback(async (e) => {
    const input = e.target
    const file = input.files?.[0]
    input.value = ''
    if (!file) return
    setEditImageUploading(true)
    setEditImageError(null)
    try {
      const data = await uploadReviewImage(file)
      if (data?.secureUrl) setEditImages((prev) => [...prev, data.secureUrl])
    } catch (err) {
      setEditImageError(err?.body?.message || err?.message || 'Image upload failed.')
    } finally {
      setEditImageUploading(false)
    }
  }, [])

  const startEditReview = useCallback((review) => {
    setEditingReviewId(review.id)
    setEditRating(review.rating ?? 5)
    setEditText(review.text ?? '')
    setEditImages(Array.isArray(review.images) ? [...review.images] : [])
    setEditImageError(null)
    setEditError(null)
  }, [])

  const cancelEditReview = useCallback(() => {
    setEditingReviewId(null)
    setEditImages([])
    setEditImageError(null)
    setEditError(null)
  }, [])

  const handleSaveEditReview = useCallback(async (e) => {
    e.preventDefault()
    if (!product?.id || !editingReviewId) return
    setEditSubmitting(true)
    setEditError(null)
    try {
      await updateProductReview(product.id, editingReviewId, { rating: editRating, text: editText.trim(), images: editImages })
      setEditingReviewId(null)
      setEditImages([])
      setEditImageError(null)
      const [updatedProduct, list] = await Promise.all([
        getProductBySlug(slug),
        getProductReviews(product.id),
      ])
      setProduct(updatedProduct)
      setReviews(Array.isArray(list) ? list : [])
    } catch (err) {
      setEditError(err?.body?.message || err?.message || 'Failed to update review')
    } finally {
      setEditSubmitting(false)
    }
  }, [product?.id, slug, editingReviewId, editRating, editText, editImages])

  const handleDeleteReview = useCallback(async (review) => {
    if (!product?.id || !window.confirm('Delete this review? This cannot be undone.')) return
    setDeletingReviewId(review.id)
    setDeleteError(null)
    try {
      if (review.ownedByCurrentUser) {
        await deleteOwnReview(product.id, review.id)
      } else {
        await deleteReviewApi(product.id, review.id)
      }
      const [updatedProduct, list] = await Promise.all([
        getProductBySlug(slug),
        getProductReviews(product.id),
      ])
      setProduct(updatedProduct)
      setReviews(Array.isArray(list) ? list : [])
      if (editingReviewId === review.id) setEditingReviewId(null)
    } catch (err) {
      setDeleteError(err?.body?.message || err?.message || 'Failed to delete review')
    } finally {
      setDeletingReviewId(null)
    }
  }, [product?.id, slug, editingReviewId])

  // All hooks must run unconditionally (before any early return)
  const images = useMemo(
    () => (product?.images?.length ? product.images : product?.image ? [product.image] : []),
    [product]
  )
  const selectedPack = useMemo(() => {
    if (!pricingOptions.length) return null
    const idx = Math.min(Math.max(0, selectedPackIndex), pricingOptions.length - 1)
    return pricingOptions[idx]
  }, [pricingOptions, selectedPackIndex])

  const activeCartLine = useMemo(() => {
    if (!product) return null
    const tid = selectedPack?.pricingTierId
    if (pricingOptions.length > 0 && tid != null && tid !== '') {
      return cart.find((i) => i.id === product.id && String(i.pricingTierId ?? '') === String(tid)) ?? null
    }
    return cart.find((i) => i.id === product.id && (i.pricingTierId == null || i.pricingTierId === '')) ?? null
  }, [cart, product, pricingOptions.length, selectedPack?.pricingTierId])

  const quantityInCart = useMemo(() => {
    if (!product) return 0
    if (pricingOptions.length > 0 && selectedPack) {
      return activeCartLine?.quantity ?? 0
    }
    return cart.filter((i) => i.id === product.id).reduce((sum, i) => sum + (i.quantity ?? 0), 0)
  }, [cart, product, pricingOptions.length, selectedPack, activeCartLine])

  const discount = useMemo(() => {
    if (selectedPack) {
      return Math.round(selectedPack.discountPercent ?? 0)
    }
    return product?.originalPrice != null
      ? Math.round(((product.originalPrice - product.price) / product.originalPrice) * 100)
      : 0
  }, [selectedPack, product])
  const hasProductInformation = useMemo(
    () => product?.information && typeof product.information === 'object' && Object.values(product.information).some((v) => v != null && String(v).trim() !== ''),
    [product]
  )
  const information = useMemo(
    () => (product ? (hasProductInformation ? getProductInformation(product) : (siteInfo ?? getProductInformation(product))) : defaultInformation),
    [product, siteInfo, hasProductInformation]
  )
  // Count from API matches the reviews table (instant); rating prefers loaded reviews then API
  const displayReviewCount = product?.reviewCount != null ? product.reviewCount : reviews.length
  const actualRating = useMemo(() => {
    if (reviews.length === 0) return product?.rating ?? 0
    const sum = reviews.reduce((acc, r) => acc + (r.rating ?? 0), 0)
    return Math.round((sum / reviews.length) * 10) / 10
  }, [reviews, product?.rating])

  const trackedStockCap = useMemo(() => {
    const s = product?.stockQuantity
    if (s == null || !Number.isFinite(s)) return null
    return Math.max(0, Math.floor(s))
  }, [product])

  const outOfStock = trackedStockCap != null && trackedStockCap <= 0
  const atCapacityInCart = trackedStockCap != null && quantityInCart >= trackedStockCap

  const handleBuyNow = useCallback(() => {
    if (!product) return
    const cap =
      product.stockQuantity != null && Number.isFinite(product.stockQuantity)
        ? Math.max(0, Math.floor(product.stockQuantity))
        : null
    if (cap != null && cap <= 0) return
    const stepQty = selectedPack ? selectedPack.quantity : 1
    const tierOpts =
      selectedPack?.pricingTierId != null
        ? { pricingTierId: selectedPack.pricingTierId, pricingTierPackQty: selectedPack.quantity }
        : {}
    if (quantityInCart === 0) {
      addToCart(product, stepQty, tierOpts)
    }
    navigate('/cart')
  }, [product, quantityInCart, addToCart, navigate, selectedPack])

  const handleAddPackToCart = useCallback(() => {
    if (!product || outOfStock) return
    const stepQty = selectedPack ? selectedPack.quantity : 1
    const tierOpts =
      selectedPack?.pricingTierId != null
        ? { pricingTierId: selectedPack.pricingTierId, pricingTierPackQty: selectedPack.quantity }
        : {}
    addToCart(product, stepQty, tierOpts)
  }, [product, outOfStock, selectedPack, addToCart])

  if (loading) {
    return (
      <div className="s2s-product-detail-loading mx-auto max-w-7xl px-4 py-20 text-center" data-page="product-detail">
        <p className="text-[var(--color-text-tertiary)]">Loading…</p>
      </div>
    )
  }
  if (error || !product) {
    return (
      <div className="s2s-product-detail-not-found mx-auto max-w-7xl px-4 py-20 text-center" data-page="product-detail" data-section="not-found">
        {error && <p className="text-red-600">{error}</p>}
        <p className="text-[var(--color-text-secondary)]">Product not found.</p>
        <Link to="/products" className="mt-4 inline-block text-[var(--color-primary)] transition-colors duration-300 hover:underline">
          Back to products
        </Link>
      </div>
    )
  }

  return (
    <div className="s2s-page-product-detail mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8 lg:py-12" data-page="product-detail" data-product-slug={product.slug}>
      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        className="s2s-product-detail-back mb-6"
        data-section="back-link"
      >
        <Link
          to="/products"
          className="text-sm font-medium text-[var(--color-text-secondary)] hover:text-[var(--color-text)]"
        >
          ← Back to products
        </Link>
      </motion.div>

      <div className="s2s-product-detail-grid grid items-start gap-10 lg:grid-cols-2 lg:gap-16" data-section="product-detail-grid">
        <motion.div
          initial={{ opacity: 0, x: -20 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.4 }}
          className="s2s-product-detail-gallery space-y-4 lg:sticky lg:top-24 lg:self-start"
          data-section="product-gallery"
        >
          <div className="group s2s-product-detail-gallery-main relative w-full">
            <div className="s2s-product-detail-main-image aspect-square w-full overflow-hidden rounded-2xl bg-[var(--color-bg-muted)]">
              <ProductImage
                src={images[activeImage]}
                fallbackSrc={product.fallbackImage}
                alt={product.name}
                className="h-full w-full object-cover object-center"
              />
            </div>
            {images.length > 0 && (
              <>
                <button
                  type="button"
                  onClick={() => setActiveImage((prev) => (prev === 0 ? images.length - 1 : prev - 1))}
                  className="absolute left-2 top-1/2 z-10 flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full border border-white/30 bg-black/70 text-white shadow-lg opacity-0 transition-opacity duration-200 group-hover:opacity-100 hover:!opacity-100 focus:opacity-100 focus:outline-none focus:ring-2 focus:ring-[var(--color-primary)] focus:ring-offset-2"
                  aria-label="Previous image"
                >
                  <svg className="h-6 w-6" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" /></svg>
                </button>
                <button
                  type="button"
                  onClick={() => setActiveImage((prev) => (prev === images.length - 1 ? 0 : prev + 1))}
                  className="absolute right-2 top-1/2 z-10 flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full border border-white/30 bg-black/70 text-white shadow-lg opacity-0 transition-opacity duration-200 group-hover:opacity-100 hover:!opacity-100 focus:opacity-100 focus:outline-none focus:ring-2 focus:ring-[var(--color-primary)] focus:ring-offset-2"
                  aria-label="Next image"
                >
                  <svg className="h-6 w-6" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" /></svg>
                </button>
              </>
            )}
          </div>
          {images.length > 0 && (
            <div className="s2s-product-detail-thumbnails" data-section="product-thumbnails">
              <div className="flex flex-wrap gap-3">
                {images.map((img, i) => (
                  <button
                    key={i}
                    type="button"
                    onClick={() => setActiveImage(i)}
                    className={`inline-flex shrink-0 rounded-xl border-2 transition-colors focus:outline-none focus:ring-2 focus:ring-[var(--color-primary)] focus:ring-offset-2 ${
                      activeImage === i
                        ? 'border-[var(--color-primary)] ring-2 ring-[var(--color-primary)]/20'
                        : 'border-transparent hover:border-[var(--color-border)]'
                    }`}
                  >
                    <div className="h-20 w-20 overflow-hidden rounded-lg bg-[var(--color-bg-muted)]">
                      <ProductImage
                        src={img}
                        fallbackSrc={product.fallbackImage}
                        alt=""
                        className="h-full w-full object-cover object-center"
                      />
                    </div>
                  </button>
                ))}
              </div>
            </div>
          )}
        </motion.div>
        <motion.div
          initial={{ opacity: 0, x: 20 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.4, delay: 0.1 }}
          className="s2s-product-detail-info flex flex-col gap-6"
          data-section="product-info"
        >
          <div className="flex flex-col gap-3">
            <div className="s2s-product-detail-badges flex items-center gap-2">
              {discount > 0 && (
                <span className="rounded-lg bg-[var(--color-accent)]/15 px-2.5 py-1 text-sm font-medium text-[var(--color-accent)]">
                  −{discount}% off
                </span>
              )}
              <span className="text-sm font-medium uppercase tracking-wider text-[var(--color-text-tertiary)]">
                {product.category}
              </span>
            </div>
            <h1 className="text-3xl font-bold leading-tight tracking-tight text-[var(--color-primary)] sm:text-4xl">
              {product.name}
            </h1>
            {product.netQty && (
              <p className="text-[var(--color-text-secondary)]">
                <span className="font-medium text-[var(--color-text)]">Net Qty:</span> {product.netQty}
              </p>
            )}
            <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
              <span className="text-[var(--color-text-secondary)]">
                <span className="font-medium text-[var(--color-text)]">Ratings</span> {actualRating}
              </span>
              <button
                type="button"
                onClick={scrollToReviews}
                className="cursor-pointer text-left text-[var(--color-text-secondary)] underline-offset-2 transition-colors hover:text-[var(--color-primary)] hover:underline"
              >
                <span className="font-medium text-[var(--color-text)]">Reviews</span> ({displayReviewCount})
              </button>
            </div>
            <p className="text-lg text-[var(--color-text-secondary)] leading-snug">
              {product.description}
            </p>
            {product.variants?.length > 1 && (
              <div className="flex flex-col gap-2" data-section="variant-picker">
                <span id="variant-picker-label" className="text-sm font-medium text-[var(--color-text)]">
                  Choose option
                </span>
                <div
                  className="flex flex-wrap gap-2"
                  role="radiogroup"
                  aria-labelledby="variant-picker-label"
                >
                  {product.variants.map((v) => {
                    const active = String(selectedVariantId) === String(v.id)
                    return (
                      <button
                        key={v.id}
                        type="button"
                        role="radio"
                        aria-checked={active}
                        onClick={() => setSelectedVariantId(v.id)}
                        className={`rounded-xl border px-4 py-2 text-sm font-medium transition-colors focus:outline-none focus:ring-2 focus:ring-[var(--color-primary)] focus:ring-offset-2 ${
                          active
                            ? 'border-[var(--color-primary)] bg-[var(--color-primary)]/10 text-[var(--color-primary)]'
                            : 'border-[var(--color-border-subtle)] bg-[var(--color-surface)] text-[var(--color-text-secondary)] hover:border-[var(--color-border)]'
                        }`}
                      >
                        {(v.label && String(v.label).trim()) || 'Option'}
                      </button>
                    )
                  })}
                </div>
              </div>
            )}
            {pricingLoading && (
              <p className="text-sm text-[var(--color-text-tertiary)]" data-section="pack-pricing-loading">
                Loading pack prices…
              </p>
            )}
            {!pricingLoading && pricingOptions.length > 0 && (
              <div className="flex flex-col gap-2" data-section="pack-picker">
                <span id="pack-picker-label" className="text-sm font-medium text-[var(--color-text)]">
                  Choose pack size
                </span>
                <div
                  className="grid gap-2 sm:grid-cols-3"
                  role="radiogroup"
                  aria-labelledby="pack-picker-label"
                >
                  {pricingOptions.map((opt, idx) => {
                    const active = selectedPackIndex === idx
                    return (
                      <button
                        key={opt.pricingTierId ?? idx}
                        type="button"
                        role="radio"
                        aria-checked={active}
                        onClick={() => setSelectedPackIndex(idx)}
                        className={`rounded-lg border px-4 py-3 text-left shadow-sm transition-all focus:outline-none focus:ring-2 focus:ring-[var(--color-primary)] focus:ring-offset-1 ${
                          active
                            ? 'border-[var(--color-primary)] bg-[var(--color-primary)]/5 ring-1 ring-[var(--color-primary)]/25'
                            : 'border-[var(--color-border-subtle)] bg-[var(--color-surface)] hover:border-[var(--color-border)]'
                        }`}
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div className="min-w-0 flex-1">
                            <p className="truncate text-[10px] font-bold uppercase leading-none tracking-wide text-[var(--color-accent)]">
                              {opt.tag}
                            </p>
                            <p className="mt-0.5 flex flex-wrap items-baseline gap-x-2 gap-y-0">
                              <span className="text-xs font-semibold leading-tight text-[var(--color-text)]">
                                Pack of {opt.quantity}
                              </span>
                              {(opt.savings ?? 0) > 0 && (
                                <span className="text-[10px] font-medium leading-none text-[var(--color-accent)]">
                                  Save ₹{Number(opt.savings).toLocaleString('en-IN')}
                                </span>
                              )}
                            </p>
                          </div>
                          <div className="shrink-0 text-right">
                            <p className="text-base font-bold tabular-nums leading-none text-[var(--color-text)]">
                              ₹{Number(opt.finalPrice ?? 0).toLocaleString('en-IN')}
                            </p>
                            {(opt.mrpTotal ?? 0) > (opt.finalPrice ?? 0) && (
                              <p className="mt-0.5 text-[10px] leading-none text-[var(--color-text-tertiary)] line-through tabular-nums">
                                ₹{Number(opt.mrpTotal ?? 0).toLocaleString('en-IN')}
                              </p>
                            )}
                          </div>
                        </div>
                      </button>
                    )
                  })}
                </div>
              </div>
            )}
            <div className="flex items-baseline gap-3">
              {selectedPack ? (
                <>
                  <span className="text-3xl font-semibold tabular-nums text-[var(--color-text)]">
                    ₹{Number(selectedPack.finalPrice ?? 0).toLocaleString('en-IN')}
                  </span>
                  {(selectedPack.mrpTotal ?? 0) > (selectedPack.finalPrice ?? 0) && (
                    <span className="text-lg text-[var(--color-text-tertiary)] line-through tabular-nums">
                      ₹{Number(selectedPack.mrpTotal ?? 0).toLocaleString('en-IN')}
                    </span>
                  )}
                </>
              ) : (
                <>
                  <span className="text-3xl font-semibold tabular-nums text-[var(--color-text)]">
                    ₹{product.price.toLocaleString('en-IN')}
                  </span>
                  {product.originalPrice != null && (
                    <span className="text-lg text-[var(--color-text-tertiary)] line-through tabular-nums">
                      ₹{product.originalPrice.toLocaleString('en-IN')}
                    </span>
                  )}
                </>
              )}
            </div>
            {trackedStockCap != null && (
              <p className={`text-sm ${outOfStock ? 'font-medium text-red-600' : 'text-[var(--color-text-secondary)]'}`}>
                {outOfStock ? 'Out of stock' : `${trackedStockCap} in stock`}
              </p>
            )}
            <div className="s2s-product-detail-actions flex flex-wrap items-center gap-4" data-section="quantity-and-cart">
            {quantityInCart > 0 && (
            <div className="s2s-product-detail-quantity flex items-center rounded-2xl border border-[var(--color-border)] bg-[var(--color-surface)]">
              <button
                type="button"
                aria-label="Decrease quantity"
                disabled={quantityInCart <= 0}
                onClick={() =>
                  updateQuantity(
                    product.id,
                    quantityInCart - (selectedPack?.quantity ?? 1),
                    selectedPack?.pricingTierId,
                  )
                }
                className="flex h-12 w-12 items-center justify-center text-[var(--color-text-secondary)] hover:text-[var(--color-text)] disabled:cursor-not-allowed disabled:opacity-50 disabled:hover:text-[var(--color-text-secondary)]"
              >
                −
              </button>
              <span className="min-w-[3rem] px-1 text-center font-medium tabular-nums" aria-live="polite">
                {quantityInCart}
              </span>
              <button
                type="button"
                aria-label="Increase quantity"
                disabled={outOfStock || atCapacityInCart}
                onClick={handleAddPackToCart}
                className="flex h-12 w-12 items-center justify-center text-[var(--color-text-secondary)] hover:text-[var(--color-text)] disabled:cursor-not-allowed disabled:opacity-50"
              >
                +
              </button>
            </div>
            )}
            <motion.button
              type="button"
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.98 }}
              transition={{ duration: 0.3 }}
              disabled={outOfStock}
              onClick={handleAddPackToCart}
              className="s2s-btn-secondary rounded-full px-8 py-3.5 text-base disabled:cursor-not-allowed disabled:opacity-50"
            >
              Add to cart
            </motion.button>
            <motion.button
              type="button"
              whileHover={{ scale: outOfStock ? 1 : 1.02 }}
              whileTap={{ scale: outOfStock ? 1 : 0.98 }}
              transition={{ duration: 0.3 }}
              disabled={outOfStock}
              onClick={handleBuyNow}
              className="s2s-btn-shadow rounded-full bg-[var(--color-primary)] px-8 py-3.5 text-base font-semibold text-[var(--color-on-primary)] transition-colors hover:bg-[var(--color-primary-hover)] disabled:cursor-not-allowed disabled:opacity-50"
            >
              Buy now
            </motion.button>
            </div>
          </div>

          {/* Highlights card — right column */}
          {product.highlights && Object.keys(product.highlights).length > 0 && (
            <section
              className="s2s-product-highlights"
              data-section="highlights"
              aria-labelledby="highlights-heading"
            >
              <h2 id="highlights-heading" className="mb-4 text-xl font-bold tracking-tight text-[var(--color-primary)] sm:text-2xl">
                Highlights
              </h2>
              <div className="rounded-2xl border border-[var(--color-border-subtle)] bg-[var(--color-surface)] p-5 shadow-[var(--shadow-soft)] sm:p-6">
                <dl className="grid gap-4 sm:grid-cols-2">
                  {Object.entries(product.highlights).map(([key, value]) => {
                    if (value == null || String(value).trim() === '') return null
                    const label = HIGHLIGHTS_LABELS[key] ?? key.replace(/([A-Z])/g, ' $1').replace(/^./, (s) => s.toUpperCase())
                    return (
                      <div key={key} className="border-b border-[var(--color-border-subtle)] pb-4 last:border-0 last:pb-0 sm:even:border-l sm:even:pl-6 [&:nth-child(2n)]:sm:border-b-[var(--color-border-subtle)]">
                        <dt className="text-sm font-medium uppercase tracking-wider text-[var(--color-text-tertiary)]">
                          {label}
                        </dt>
                        <dd className="mt-1 text-[var(--color-text)]">
                          {value}
                        </dd>
                      </div>
                    )
                  })}
                </dl>
              </div>
            </section>
          )}

          {/* Information card — right column */}
          <section
            className="s2s-product-information"
            data-section="information"
            aria-labelledby="information-heading"
          >
            <h2 id="information-heading" className="mb-4 text-xl font-bold tracking-tight text-[var(--color-primary)] sm:text-2xl">
              Information
            </h2>
            <div className="rounded-2xl border border-[var(--color-border-subtle)] bg-[var(--color-surface)] p-5 shadow-[var(--shadow-soft)] sm:p-6">
              <dl className="space-y-5">
                <div>
                  <dt className="text-sm font-medium uppercase tracking-wider text-[var(--color-text-tertiary)]">Disclaimer</dt>
                  <dd className="mt-1 text-sm text-[var(--color-text-secondary)]">{information.disclaimer}</dd>
                </div>
                <div>
                  <dt className="text-sm font-medium uppercase tracking-wider text-[var(--color-text-tertiary)]">Customer care details</dt>
                  <dd className="mt-1 whitespace-pre-line text-sm text-[var(--color-text)]">{information.customerCareDetails}</dd>
                </div>
                <div>
                  <dt className="text-sm font-medium uppercase tracking-wider text-[var(--color-text-tertiary)]">Seller name</dt>
                  <dd className="mt-1 text-sm text-[var(--color-text)]">{information.sellerName}</dd>
                </div>
                <div>
                  <dt className="text-sm font-medium uppercase tracking-wider text-[var(--color-text-tertiary)]">Seller address</dt>
                  <dd className="mt-1 text-sm text-[var(--color-text)]">{information.sellerAddress}</dd>
                </div>
                <div>
                  <dt className="text-sm font-medium uppercase tracking-wider text-[var(--color-text-tertiary)]">Seller license no.</dt>
                  <dd className="mt-1 text-sm text-[var(--color-text)]">{information.sellerLicenseNo}</dd>
                </div>
                <div>
                  <dt className="text-sm font-medium uppercase tracking-wider text-[var(--color-text-tertiary)]">Manufacturer name</dt>
                  <dd className="mt-1 text-sm text-[var(--color-text)]">{information.manufacturerName}</dd>
                </div>
                <div>
                  <dt className="text-sm font-medium uppercase tracking-wider text-[var(--color-text-tertiary)]">Country of origin</dt>
                  <dd className="mt-1 text-sm text-[var(--color-text)]">{information.countryOfOrigin}</dd>
                </div>
                <div>
                  <dt className="text-sm font-medium uppercase tracking-wider text-[var(--color-text-tertiary)]">Shelf life</dt>
                  <dd className="mt-1 text-sm text-[var(--color-text)]">{information.shelfLife}</dd>
                </div>
              </dl>
            </div>
          </section>
        </motion.div>
      </div>

      {/* Reviews section — scroll target when clicking review count */}
      <section
        id="product-reviews"
        className="s2s-product-reviews mt-16 border-t border-[var(--color-border-subtle)] pt-12"
        data-section="reviews"
        aria-labelledby="reviews-heading"
      >
        <motion.h2
          id="reviews-heading"
          initial={{ opacity: 0, y: 8 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          className="text-2xl font-bold tracking-tight text-[var(--color-primary)] sm:text-3xl"
        >
          Customer reviews
        </motion.h2>
        <p className="mt-1 text-[var(--color-text-secondary)]">
          {displayReviewCount} {displayReviewCount === 1 ? 'review' : 'reviews'} · Rating {actualRating}
        </p>

        {/* Add review: only for logged-in users */}
        {user ? (
          <form onSubmit={handleSubmitReview} className="mt-6 rounded-2xl border border-[var(--color-border-subtle)] bg-[var(--color-surface)] p-5 shadow-[var(--shadow-soft)] sm:p-6">
            <h3 className="text-lg font-semibold text-[var(--color-text)]">Write a review</h3>
            <div className="mt-4 flex flex-wrap items-center gap-4">
              <label className="text-sm font-medium text-[var(--color-text-secondary)]">Rating</label>
              <select
                value={reviewRating}
                onChange={(e) => setReviewRating(Number(e.target.value))}
                className="rounded-lg border border-[var(--color-border)] bg-[var(--color-bg)] px-3 py-2 text-[var(--color-text)]"
                required
              >
                {[1, 2, 3, 4, 5].map((n) => (
                  <option key={n} value={n}>{n} ★</option>
                ))}
              </select>
            </div>
            <div className="mt-4">
              <label htmlFor="review-text" className="block text-sm font-medium text-[var(--color-text-secondary)]">Your review</label>
              <textarea
                id="review-text"
                value={reviewText}
                onChange={(e) => setReviewText(e.target.value)}
                rows={3}
                required
                className="mt-1 w-full rounded-lg border border-[var(--color-border)] bg-[var(--color-bg)] px-3 py-2 text-[var(--color-text)]"
                placeholder="Share your experience with this product..."
              />
            </div>
            <div className="mt-4">
              <label className="block text-sm font-medium text-[var(--color-text-secondary)]">
                Photos <span className="font-normal text-[var(--color-text-tertiary)]">(optional, up to 6)</span>
              </label>
              <input
                type="file"
                accept="image/*"
                id="review-image-input"
                className="hidden"
                onChange={handleReviewImagePick}
              />
              <div className="mt-2 flex flex-wrap gap-2">
                {reviewImages.map((url, i) => (
                  <div key={i} className="relative inline-block">
                    <img src={url} alt="" className="h-20 w-20 rounded-lg border border-[var(--color-border)] object-cover" />
                    <button
                      type="button"
                      onClick={() => setReviewImages((prev) => prev.filter((_, idx) => idx !== i))}
                      className="absolute -right-1.5 -top-1.5 flex h-5 w-5 items-center justify-center rounded-full bg-red-600 text-xs font-bold text-white hover:bg-red-700"
                      aria-label="Remove image"
                    >×</button>
                  </div>
                ))}
                {reviewImages.length < 6 && (
                  <button
                    type="button"
                    disabled={reviewImageUploading}
                    onClick={() => document.getElementById('review-image-input')?.click()}
                    className="flex h-20 w-20 items-center justify-center rounded-lg border-2 border-dashed border-[var(--color-border)] text-2xl text-[var(--color-text-tertiary)] hover:border-[var(--color-primary)] hover:text-[var(--color-primary)] disabled:opacity-50"
                  >
                    {reviewImageUploading ? '…' : '+'}
                  </button>
                )}
              </div>
              {reviewImageError && <p className="mt-1 text-sm text-red-600">{reviewImageError}</p>}
            </div>
            {reviewError && (
              <p className="mt-2 text-sm text-red-600" role="alert">{reviewError}</p>
            )}
            <button
              type="submit"
              disabled={reviewSubmitting || reviewImageUploading}
              className="mt-4 rounded-lg bg-[var(--color-primary)] px-4 py-2 text-sm font-medium text-white disabled:opacity-60"
            >
              {reviewSubmitting ? 'Submitting…' : 'Submit review'}
            </button>
          </form>
        ) : (
          <p className="mt-6 text-[var(--color-text-secondary)]">
            <Link to="/login" className="font-medium text-[var(--color-primary)] underline-offset-2 hover:underline">Log in</Link>
            {' '}to add a review.
          </p>
        )}

        {deleteError && (
          <p className="mt-4 text-sm text-red-600" role="alert">{deleteError}</p>
        )}
        <ul className="mt-8 space-y-6">
          {reviews.length > 0 ? (
            reviews.map((review) => (
              <motion.li
                key={review.id}
                initial={{ opacity: 0, y: 8 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                className="rounded-2xl border border-[var(--color-border-subtle)] bg-[var(--color-surface)] p-5 shadow-[var(--shadow-soft)] sm:p-6"
              >
                {editingReviewId === review.id ? (
                  <form onSubmit={handleSaveEditReview} className="space-y-4">
                    <div className="flex flex-wrap items-center gap-4">
                      <label className="text-sm font-medium text-[var(--color-text-secondary)]">Rating</label>
                      <select
                        value={editRating}
                        onChange={(e) => setEditRating(Number(e.target.value))}
                        className="rounded-lg border border-[var(--color-border)] bg-[var(--color-bg)] px-3 py-2 text-[var(--color-text)]"
                        required
                      >
                        {[1, 2, 3, 4, 5].map((n) => (
                          <option key={n} value={n}>{n} ★</option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label htmlFor={`edit-review-text-${review.id}`} className="block text-sm font-medium text-[var(--color-text-secondary)]">Your review</label>
                      <textarea
                        id={`edit-review-text-${review.id}`}
                        value={editText}
                        onChange={(e) => setEditText(e.target.value)}
                        rows={3}
                        required
                        className="mt-1 w-full rounded-lg border border-[var(--color-border)] bg-[var(--color-bg)] px-3 py-2 text-[var(--color-text)]"
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-[var(--color-text-secondary)]">
                        Photos <span className="font-normal text-[var(--color-text-tertiary)]">(optional, up to 6)</span>
                      </label>
                      <input
                        type="file"
                        accept="image/*"
                        id={`edit-review-image-input-${review.id}`}
                        className="hidden"
                        onChange={handleEditImagePick}
                      />
                      <div className="mt-2 flex flex-wrap gap-2">
                        {editImages.map((url, i) => (
                          <div key={i} className="relative inline-block">
                            <img src={url} alt="" className="h-20 w-20 rounded-lg border border-[var(--color-border)] object-cover" />
                            <button
                              type="button"
                              onClick={() => setEditImages((prev) => prev.filter((_, idx) => idx !== i))}
                              className="absolute -right-1.5 -top-1.5 flex h-5 w-5 items-center justify-center rounded-full bg-red-600 text-xs font-bold text-white hover:bg-red-700"
                              aria-label="Remove image"
                            >×</button>
                          </div>
                        ))}
                        {editImages.length < 6 && (
                          <button
                            type="button"
                            disabled={editImageUploading}
                            onClick={() => document.getElementById(`edit-review-image-input-${review.id}`)?.click()}
                            className="flex h-20 w-20 items-center justify-center rounded-lg border-2 border-dashed border-[var(--color-border)] text-2xl text-[var(--color-text-tertiary)] hover:border-[var(--color-primary)] hover:text-[var(--color-primary)] disabled:opacity-50"
                          >
                            {editImageUploading ? '…' : '+'}
                          </button>
                        )}
                      </div>
                      {editImageError && <p className="mt-1 text-sm text-red-600">{editImageError}</p>}
                    </div>
                    {editError && <p className="text-sm text-red-600" role="alert">{editError}</p>}
                    <div className="flex gap-2">
                      <button
                        type="submit"
                        disabled={editSubmitting || editImageUploading}
                        className="rounded-lg bg-[var(--color-primary)] px-4 py-2 text-sm font-medium text-white disabled:opacity-60"
                      >
                        {editSubmitting ? 'Saving…' : 'Save'}
                      </button>
                      <button
                        type="button"
                        onClick={cancelEditReview}
                        className="rounded-lg border border-[var(--color-border)] px-4 py-2 text-sm text-[var(--color-text)]"
                      >
                        Cancel
                      </button>
                    </div>
                  </form>
                ) : (
                  <>
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="font-medium text-[var(--color-text)]">{review.author}</span>
                      <div className="flex items-center gap-2">
                        <span className="text-sm text-amber-600" aria-label={`${review.rating} out of 5 stars`}>
                          ★ {review.rating}
                        </span>
                        <time className="text-sm text-[var(--color-text-tertiary)]" dateTime={review.date}>
                          {review.date}
                        </time>
                        {review.ownedByCurrentUser && (
                          <>
                            <button
                              type="button"
                              onClick={() => startEditReview(review)}
                              className="text-sm font-medium text-[var(--color-primary)] underline-offset-2 hover:underline"
                            >
                              Edit
                            </button>
                            <button
                              type="button"
                              onClick={() => handleDeleteReview(review)}
                              disabled={deletingReviewId === review.id}
                              className="text-sm font-medium text-red-600 underline-offset-2 hover:underline disabled:opacity-60"
                            >
                              {deletingReviewId === review.id ? 'Deleting…' : 'Delete'}
                            </button>
                          </>
                        )}
                        {user?.role === 'ADMIN' && !review.ownedByCurrentUser && (
                          <button
                            type="button"
                            onClick={() => handleDeleteReview(review)}
                            disabled={deletingReviewId === review.id}
                            className="text-sm font-medium text-red-600 underline-offset-2 hover:underline disabled:opacity-60"
                          >
                            {deletingReviewId === review.id ? 'Deleting…' : 'Delete'}
                          </button>
                        )}
                      </div>
                    </div>
                    <p className="mt-3 text-[var(--color-text-secondary)]">{review.text}</p>
                    {Array.isArray(review.images) && review.images.length > 0 && (
                      <div className="mt-3 flex flex-wrap gap-2">
                        {review.images.map((url, i) => (
                          <a key={i} href={url} target="_blank" rel="noopener noreferrer">
                            <img
                              src={url}
                              alt={`Review photo ${i + 1}`}
                              className="h-20 w-20 rounded-lg border border-[var(--color-border)] object-cover hover:opacity-90"
                            />
                          </a>
                        ))}
                      </div>
                    )}
                  </>
                )}
              </motion.li>
            ))
          ) : (
            <li className="rounded-2xl border border-[var(--color-border-subtle)] bg-[var(--color-surface)] p-8 text-center text-[var(--color-text-secondary)]">
              No reviews yet. Be the first to review this product!
            </li>
          )}
        </ul>
      </section>
    </div>
  )
}
