import { memo, useCallback, useMemo } from 'react'
import { Link } from 'react-router-dom'
import { motion } from 'framer-motion'
import { useCart } from '../context/CartContext'
import ProductImage from './ProductImage'

function ProductCard({ product, index = 0 }) {
  const { cart, addToCart, updateQuantity, removeFromCart } = useCart()
  const cartLine = useMemo(() => cart.find((i) => i.id === product.id), [cart, product.id])
  const quantityInCart = cartLine?.quantity ?? 0
  const trackedCap = useMemo(() => {
    const s = product.stockQuantity
    if (s == null || !Number.isFinite(s)) return null
    return Math.max(0, Math.floor(s))
  }, [product.stockQuantity])
  const outOfStock = trackedCap != null && trackedCap <= 0
  const atCapacity = trackedCap != null && quantityInCart >= trackedCap
  const discount = useMemo(
    () =>
      product.originalPrice != null
        ? Math.round(((product.originalPrice - product.price) / product.originalPrice) * 100)
        : 0,
    [product.originalPrice, product.price]
  )
  const handleAddToCart = useCallback(
    (e) => {
      e.preventDefault()
      if (outOfStock) return
      addToCart(product)
    },
    [addToCart, product, outOfStock]
  )
  const handleRemove = useCallback(
    (e) => {
      e.preventDefault()
      removeFromCart(product.id, cartLine?.pricingTierId)
    },
    [removeFromCart, product.id, cartLine?.pricingTierId]
  )
  const handleIncrease = useCallback(
    (e) => {
      e.preventDefault()
      if (outOfStock || atCapacity) return
      updateQuantity(product.id, quantityInCart + 1, cartLine?.pricingTierId)
    },
    [updateQuantity, product.id, quantityInCart, outOfStock, atCapacity, cartLine?.pricingTierId]
  )

  return (
    <motion.article
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      whileHover={{ y: -6 }}
      transition={{ duration: 0.3, delay: index * 0.05 }}
      className="s2s-product-card group flex flex-col overflow-hidden rounded-2xl bg-[var(--color-surface)] shadow-[var(--shadow-soft)] transition-all duration-300 ease-out hover:shadow-[var(--shadow-card-hover)]"
      data-section="product-card"
      data-product-id={product.id}
      data-product-slug={product.slug}
    >
      <Link to={`/products/${product.slug}`} className="s2s-product-card-link block overflow-hidden rounded-t-2xl">
        <motion.div
          className="s2s-product-card-image-wrap aspect-[4/3] w-full overflow-hidden bg-[var(--color-bg-muted)]"
          whileHover={{ scale: 1.03 }}
          transition={{ duration: 0.3 }}
        >
          <ProductImage
            src={product.image}
            fallbackSrc={product.fallbackImage}
            alt={product.name}
            className="h-full w-full object-cover object-center"
          />
        </motion.div>
      </Link>
      <div className="s2s-product-card-body flex flex-1 flex-col p-4 sm:p-5">
        <div className="s2s-product-card-badges mb-1.5 flex items-center gap-2">
          {discount > 0 && (
            <span className="rounded-lg bg-[var(--color-accent)]/15 px-2 py-0.5 text-xs font-medium text-[var(--color-accent)]">
              −{discount}%
            </span>
          )}
          <span className="text-xs font-medium uppercase tracking-wider text-[var(--color-text-tertiary)]">
            {product.category}
          </span>
        </div>
        <Link to={`/products/${product.slug}`} className="group/link">
          <h3 className="font-semibold text-[var(--color-text)] transition-colors duration-300 group-hover/link:text-[var(--color-primary)] text-base sm:text-lg leading-snug">
            {product.name}
          </h3>
        </Link>
        <div className="mt-1 flex items-center gap-2">
          <span className="text-sm text-[var(--color-text-secondary)]">
            ★ {product.rating ?? 0} ({product.reviewCount ?? 0})
          </span>
        </div>
        <div className="s2s-product-card-actions mt-auto flex items-end justify-between gap-3 pt-3">
          <div className="s2s-product-card-price flex flex-col gap-0.5">
            <span className="text-lg font-semibold tabular-nums text-[var(--color-text)]">
              ₹{product.price.toLocaleString('en-IN')}
            </span>
            {product.originalPrice != null && (
              <span className="text-sm text-[var(--color-text-tertiary)] line-through">
                ₹{product.originalPrice.toLocaleString('en-IN')}
              </span>
            )}
            {trackedCap != null && (
              <span className={`text-xs ${outOfStock ? 'font-medium text-red-600' : 'text-[var(--color-text-tertiary)]'}`}>
                {outOfStock ? 'Out of stock' : `${trackedCap} left`}
              </span>
            )}
          </div>
          {quantityInCart > 0 ? (
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              className="s2s-product-card-quantity flex items-center justify-center gap-2 rounded-full border-2 border-[var(--color-accent)] bg-[var(--color-surface)] px-2 py-2 sm:gap-3 sm:px-3"
            >
              <button
                type="button"
                onClick={handleRemove}
                className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-[var(--color-text-secondary)] transition-colors hover:bg-[var(--color-bg-muted)] hover:text-[var(--color-text)]"
                aria-label="Remove from cart"
              >
                <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden>
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                </svg>
              </button>
              <span className="min-w-[1.25rem] text-center text-sm font-semibold text-[var(--color-text)]" aria-live="polite">
                {quantityInCart}
              </span>
              <button
                type="button"
                onClick={handleIncrease}
                disabled={outOfStock || atCapacity}
                className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-[var(--color-text-secondary)] transition-colors hover:bg-[var(--color-bg-muted)] hover:text-[var(--color-text)] disabled:cursor-not-allowed disabled:opacity-50"
                aria-label="Add one more"
              >
                <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden>
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
                </svg>
              </button>
            </motion.div>
          ) : (
            <motion.button
              type="button"
              whileHover={{ scale: outOfStock ? 1 : 1.02 }}
              whileTap={{ scale: outOfStock ? 1 : 0.98 }}
              transition={{ duration: 0.3 }}
              disabled={outOfStock}
              onClick={handleAddToCart}
              className="s2s-btn-secondary rounded-full px-4 py-2.5 text-sm font-semibold disabled:cursor-not-allowed disabled:opacity-50"
            >
              Add to cart
            </motion.button>
          )}
        </div>
      </div>
    </motion.article>
  )
}

export default memo(ProductCard)
