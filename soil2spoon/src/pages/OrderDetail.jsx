import { useState, useEffect } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { motion } from 'framer-motion'
import { useAuthState } from '../context/AuthContext'
import { getOrderById, getOrderInvoiceBlob } from '../api/orders'
import OrderStatusActions from '../components/OrderStatusActions'
import OrderProgressTracking from '../components/OrderProgressTracking'

const PAYMENT_LABELS = {
  COD: 'Cash on Delivery (COD)',
  CARD: 'Credit / Debit Card',
  UPI: 'UPI',
  NETBANKING: 'Net Banking',
}

function formatOrderDate(isoString) {
  if (!isoString) return '—'
  try {
    const d = new Date(isoString)
    return d.toLocaleString('en-IN', {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    })
  } catch {
    return isoString
  }
}

function formatPaymentMethod(value) {
  if (value == null || value === '') return '—'
  return PAYMENT_LABELS[value] ?? value
}

/** Show amount in rupees, or em dash when zero / null / not applicable. */
function rupeeOrDash(amount) {
  const n = typeof amount === 'number' ? amount : Number(amount)
  if (n == null || Number.isNaN(n) || n === 0) return '—'
  return `₹${n.toLocaleString('en-IN')}`
}

function promotionOrDash(amount) {
  const n = typeof amount === 'number' ? amount : Number(amount)
  if (n == null || Number.isNaN(n) || n <= 0) return '—'
  return `−₹${n.toLocaleString('en-IN')}`
}

function DownloadIcon(props) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      width="18"
      height="18"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden
      {...props}
    >
      <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
      <polyline points="7 10 12 15 17 10" />
      <line x1="12" y1="15" x2="12" y2="3" />
    </svg>
  )
}

export default function OrderDetail() {
  const { orderId } = useParams()
  const navigate = useNavigate()
  const { user } = useAuthState()
  const isAdmin = user?.role === 'ADMIN'
  const [order, setOrder] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [invoiceBusy, setInvoiceBusy] = useState(false)
  const [invoiceError, setInvoiceError] = useState(null)

  useEffect(() => {
    if (!user) {
      navigate('/login', { replace: true, state: { from: `/orders/${orderId}` } })
      return
    }
    let cancelled = false
    setLoading(true)
    setError(null)
    getOrderById(orderId)
      .then((data) => {
        if (!cancelled) setOrder(data)
      })
      .catch((err) => {
        if (!cancelled) {
          const status = err.status
          if (status === 404) {
            setError({ type: 'notfound', message: 'We couldn’t find that order.' })
          } else if (status === 403) {
            setError({ type: 'forbidden', message: 'You don’t have access to this order.' })
          } else {
            setError({ type: 'other', message: err.message || 'Failed to load order' })
          }
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false)
      })
    return () => {
      cancelled = true
    }
  }, [user, orderId, navigate])

  if (!user) {
    return null
  }

  const lineSubtotal =
    order?.items?.reduce((sum, item) => sum + (item.price ?? 0) * (item.quantity ?? 0), 0) ?? 0

  const itemsAfterCatalog =
    order?.itemsSubtotalAfterCatalog != null ? order.itemsSubtotalAfterCatalog : lineSubtotal
  const couponDiscount = order?.couponDiscountAmount ?? 0
  const shippingAmt = order?.shippingAmount ?? 0
  const marketplaceAmt = order?.marketplaceFeeAmount ?? 0
  const taxAmt = order?.taxAmount ?? 0
  const taxPctDisplay = order?.taxPercent ?? 0
  const totalAmount =
    order?.totalAmount ??
    Math.max(0, itemsAfterCatalog - couponDiscount + shippingAmt + marketplaceAmt + taxAmt)

  const hasPricingSnapshot =
    order &&
    (order.itemsSubtotalAfterCatalog != null ||
      couponDiscount > 0 ||
      shippingAmt > 0 ||
      marketplaceAmt > 0 ||
      taxAmt > 0)
  const showLegacyAdjustment =
    order && !hasPricingSnapshot && Math.abs(totalAmount - lineSubtotal) > 1

  async function handleDownloadInvoice() {
    if (!order?.id) return
    setInvoiceError(null)
    setInvoiceBusy(true)
    try {
      const blob = await getOrderInvoiceBlob(order.id)
      const url = URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      a.download = `invoice-order-${order.id}.pdf`
      a.rel = 'noopener'
      document.body.appendChild(a)
      a.click()
      a.remove()
      URL.revokeObjectURL(url)
    } catch (err) {
      setInvoiceError(err.message || 'Could not download invoice.')
    } finally {
      setInvoiceBusy(false)
    }
  }

  const surfaceCard =
    'rounded-2xl border border-[var(--color-border-subtle)] bg-[var(--color-surface)] p-6 shadow-[var(--shadow-soft)]'

  return (
    <div
      className="mx-auto max-w-6xl px-4 py-10 sm:px-6 lg:px-8 lg:py-14"
      data-page="order-detail"
    >
      <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }}>
        <div className="mb-6 flex flex-wrap items-center gap-x-3 gap-y-2 text-sm text-[var(--color-text-secondary)]">
          <Link
            to="/dashboard#orders"
            className="font-medium text-[var(--color-primary)] hover:underline"
          >
            Order history
          </Link>
          <span aria-hidden className="text-[var(--color-text-tertiary)]">
            /
          </span>
          {order?.id ? (
            <span className="text-[var(--color-text)]">Order #{order.id}</span>
          ) : (
            <span className="text-[var(--color-text-tertiary)]">Order detail</span>
          )}
        </div>

        <h1 className="text-2xl font-semibold tracking-tight text-[var(--color-text)] sm:text-3xl">
          Order details
        </h1>

        {loading && (
          <p className="mt-8 text-[var(--color-text-tertiary)]" aria-live="polite">
            Loading order…
          </p>
        )}

        {!loading && error && (
          <div
            className="mt-8 rounded-2xl border border-[var(--color-border-subtle)] bg-[var(--color-surface)] p-8 text-center shadow-[var(--shadow-soft)]"
            role="alert"
          >
            <p className="text-[var(--color-text)]">{error.message}</p>
            <Link
              to="/dashboard"
              className="s2s-btn-primary mt-6 inline-block rounded-full px-6 py-3"
            >
              Go to your account
            </Link>
          </div>
        )}

        {!loading && !error && order && (
          <div className="mt-8 lg:grid lg:grid-cols-[minmax(0,1fr)_minmax(280px,340px)] lg:items-start lg:gap-10">
            <div className="space-y-8">
              <section className={surfaceCard} aria-label="Order summary">
                <div>
                  <p className="text-sm text-[var(--color-text-secondary)]">Order number</p>
                  <p className="text-lg font-semibold text-[var(--color-text)]">#{order.id}</p>
                  <p className="mt-3 text-sm text-[var(--color-text-secondary)]">
                    Placed {formatOrderDate(order.orderDate)}
                  </p>
                </div>
                {isAdmin && (
                  <div className="mt-6 border-t border-[var(--color-border-subtle)] pt-6">
                    <OrderStatusActions
                      orderId={order.id}
                      status={order.status}
                      onUpdated={setOrder}
                    />
                  </div>
                )}
              </section>

              <section aria-label="Items">
                <h2 className="text-lg font-semibold text-[var(--color-primary)]">Items</h2>
                <ul className="mt-4 divide-y divide-[var(--color-border-subtle)] rounded-2xl border border-[var(--color-border-subtle)] bg-[var(--color-surface)] shadow-[var(--shadow-soft)]">
                  {(order.items ?? []).map((item, idx) => (
                    <li
                      key={`${item.productId ?? idx}-${idx}`}
                      className="flex flex-wrap items-start justify-between gap-4 px-5 py-4"
                    >
                      <div className="min-w-0">
                        {item.slug ? (
                          <Link
                            to={`/products/${item.slug}`}
                            className="font-medium text-[var(--color-text)] hover:text-[var(--color-primary)] hover:underline"
                          >
                            {item.name}
                          </Link>
                        ) : (
                          <span className="font-medium text-[var(--color-text)]">{item.name}</span>
                        )}
                        <p className="mt-1 text-sm text-[var(--color-text-secondary)]">
                          ₹{(item.price ?? 0).toLocaleString('en-IN')} × {item.quantity ?? 0}
                          <span className="block text-xs text-[var(--color-text-tertiary)]">
                            {item.mrp != null && item.mrp > 0 ? (
                              <>
                                MRP ₹{(item.mrp ?? 0).toLocaleString('en-IN')}
                                {item.catalogDiscountPercent != null && item.catalogDiscountPercent > 0
                                  ? ` · ${item.catalogDiscountPercent}% catalog off`
                                  : ''}
                              </>
                            ) : (
                              <>MRP —</>
                            )}
                          </span>
                        </p>
                      </div>
                      <p className="shrink-0 font-semibold text-[var(--color-text)]">
                        ₹{((item.price ?? 0) * (item.quantity ?? 0)).toLocaleString('en-IN')}
                      </p>
                    </li>
                  ))}
                </ul>
              </section>

              <OrderProgressTracking
                timeline={order.statusTimeline}
                orderStatus={order.status}
                orderDate={order.orderDate}
              />
            </div>

            <aside className="mt-10 space-y-6 lg:mt-0 lg:sticky lg:top-28" aria-label="Delivery and totals">
              <section className={surfaceCard}>
                <h2 className="text-lg font-semibold text-[var(--color-primary)]">Delivery details</h2>
                <div className="mt-4 text-sm text-[var(--color-text)]">
                  {order.shippingName || order.shippingAddressLine1 ? (
                    <>
                      <p className="font-medium text-[var(--color-text)]">{order.shippingName}</p>
                      {order.shippingPhone && (
                        <p className="mt-1 text-[var(--color-text-secondary)]">{order.shippingPhone}</p>
                      )}
                      <p className="mt-3 whitespace-pre-line text-[var(--color-text-secondary)] leading-relaxed">
                        {[order.shippingAddressLine1, order.shippingAddressLine2].filter(Boolean).join('\n')}
                      </p>
                      <p className="mt-2 text-[var(--color-text-secondary)]">
                        {[order.shippingCity, order.shippingState, order.shippingPincode]
                          .filter(Boolean)
                          .join(', ')}
                      </p>
                    </>
                  ) : (
                    <p className="text-[var(--color-text-secondary)]">No address on file for this order.</p>
                  )}
                </div>
              </section>

              <section className={`${surfaceCard} bg-[var(--color-surface-elevated)]`}>
                <h2 className="text-lg font-semibold text-[var(--color-primary)]">Price details</h2>
                <div className="mt-5 space-y-4 text-sm">
                  <div className="flex justify-between gap-4 text-[var(--color-text-secondary)]">
                    <span>Items (after catalog)</span>
                    <span className="font-medium text-[var(--color-text)]">
                      ₹{itemsAfterCatalog.toLocaleString('en-IN')}
                    </span>
                  </div>

                  <div className="rounded-xl border border-[var(--color-border-subtle)] bg-[var(--color-surface)] px-4 py-3 shadow-[var(--shadow-soft)]">
                    <p className="text-sm font-medium text-[var(--color-text)]">Fees breakdown</p>
                    <p className="mt-1 text-xs leading-relaxed text-[var(--color-text-tertiary)]">
                      Shipping, marketplace, and tax follow product settings. Values match your invoice; use — when a line
                      does not apply.
                    </p>
                    <div className="mt-3 space-y-2.5 border-t border-[var(--color-border-subtle)] pt-3">
                      <div className="flex justify-between gap-4 text-[var(--color-text-secondary)]">
                        <span>
                          Promotion
                          {order.appliedCouponCode ? ` (${order.appliedCouponCode})` : ''}
                        </span>
                        <span className="shrink-0 font-medium text-emerald-700 tabular-nums">
                          {promotionOrDash(couponDiscount)}
                        </span>
                      </div>
                      <div className="flex justify-between gap-4 text-[var(--color-text-secondary)]">
                        <span>Shipping</span>
                        <span className="shrink-0 font-medium text-[var(--color-text)] tabular-nums">
                          {rupeeOrDash(shippingAmt)}
                        </span>
                      </div>
                      <div className="flex justify-between gap-4 text-[var(--color-text-secondary)]">
                        <span>Marketplace fee</span>
                        <span className="shrink-0 font-medium text-[var(--color-text)] tabular-nums">
                          {rupeeOrDash(marketplaceAmt)}
                        </span>
                      </div>
                      <div className="flex justify-between gap-4 text-[var(--color-text-secondary)]">
                        <span>
                          Tax{taxPctDisplay > 0 ? ` (blended ~${taxPctDisplay}%)` : ''}
                        </span>
                        <span className="shrink-0 font-medium text-[var(--color-text)] tabular-nums">
                          {rupeeOrDash(taxAmt)}
                        </span>
                      </div>
                      {showLegacyAdjustment && (
                        <div className="flex justify-between gap-4 text-[var(--color-text-secondary)]">
                          <span>Adjustments</span>
                          <span className="shrink-0 font-medium text-[var(--color-text)] tabular-nums">
                            ₹{(totalAmount - lineSubtotal).toLocaleString('en-IN')}
                          </span>
                        </div>
                      )}
                    </div>
                  </div>

                  <div className="flex justify-between gap-4 border-t border-[var(--color-border-subtle)] pt-4 text-lg font-semibold text-[var(--color-text)]">
                    <span>Grand total</span>
                    <span className="tabular-nums">₹{totalAmount.toLocaleString('en-IN')}</span>
                  </div>
                </div>

                <div className="mt-6 border-t border-[var(--color-border-subtle)] pt-6 text-sm">
                  <span className="text-[var(--color-text-secondary)]">Paid by </span>
                  <span className="font-medium text-[var(--color-text)]">
                    {formatPaymentMethod(order.paymentMethod)}
                  </span>
                </div>

                {invoiceError && (
                  <p className="mt-4 text-sm text-red-600" role="alert">
                    {invoiceError}
                  </p>
                )}

                <button
                  type="button"
                  className="s2s-btn-primary mt-6 flex w-full items-center justify-center gap-2 rounded-full px-4 py-3 text-center disabled:opacity-60"
                  onClick={handleDownloadInvoice}
                  disabled={invoiceBusy}
                >
                  <DownloadIcon className="shrink-0" />
                  {invoiceBusy ? 'Preparing invoice…' : 'Download invoice'}
                </button>
              </section>
            </aside>
          </div>
        )}
      </motion.div>
    </div>
  )
}
