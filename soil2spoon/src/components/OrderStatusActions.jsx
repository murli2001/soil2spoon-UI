import { useState } from 'react'
import { updateOrderStatus } from '../api/admin'

/**
 * API / Spring enum: PENDING | CONFIRMED | SHIPPED | DELIVERED | CANCELLED
 * CONFIRMED is shown in the UI as "Processing" (in fulfilment).
 */
const STATUS_LABEL = {
  PENDING: 'Pending',
  CONFIRMED: 'Processing',
  SHIPPED: 'Shipped',
  DELIVERED: 'Delivered',
  CANCELLED: 'Cancelled',
}

/**
 * @param {string | undefined} status
 * @returns {string}
 */
export function getOrderStatusLabel(status) {
  if (status == null || status === '') return '—'
  return STATUS_LABEL[status] ?? String(status)
}

/**
 * Admin-only: advance order status or cancel. Buttons are only rendered when
 * the transition is valid (e.g. no Cancel when already Processing or Shipped).
 *
 * @param {{ orderId: string, status: string, onUpdated: (order: object) => void, className?: string }} props
 */
export default function OrderStatusActions({ orderId, status, onUpdated, className = '' }) {
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState(null)

  const run = async (next) => {
    setError(null)
    setLoading(true)
    try {
      const data = await updateOrderStatus(orderId, next)
      onUpdated(data)
    } catch (e) {
      setError(e?.body?.message || e?.message || 'Update failed')
    } finally {
      setLoading(false)
    }
  }

  const canCancel = status === 'PENDING'
  const canStartProcessing = status === 'PENDING'
  const canMarkShipped = status === 'CONFIRMED'
  const canMarkDelivered = status === 'SHIPPED'
  const showActions = canCancel || canStartProcessing || canMarkShipped || canMarkDelivered

  if (!showActions) {
    return null
  }

  return (
    <div className={className}>
      <h3 className="text-sm font-semibold text-[var(--color-text)]">Fulfilment</h3>
      {error && (
        <p className="mt-2 text-sm text-red-600" role="alert">
          {error}
        </p>
      )}
      <div className="mt-3 flex flex-wrap gap-2">
        {canStartProcessing && (
          <button
            type="button"
            disabled={loading}
            onClick={() => run('CONFIRMED')}
            className="rounded-xl bg-[var(--color-primary)] px-4 py-2.5 text-sm font-medium text-white transition-opacity hover:opacity-90 disabled:opacity-50"
          >
            {loading ? 'Updating…' : 'Start processing'}
          </button>
        )}
        {canMarkShipped && (
          <button
            type="button"
            disabled={loading}
            onClick={() => run('SHIPPED')}
            className="rounded-xl bg-[var(--color-primary)] px-4 py-2.5 text-sm font-medium text-white transition-opacity hover:opacity-90 disabled:opacity-50"
          >
            {loading ? 'Updating…' : 'Mark shipped'}
          </button>
        )}
        {canMarkDelivered && (
          <button
            type="button"
            disabled={loading}
            onClick={() => run('DELIVERED')}
            className="rounded-xl bg-[var(--color-primary)] px-4 py-2.5 text-sm font-medium text-white transition-opacity hover:opacity-90 disabled:opacity-50"
          >
            {loading ? 'Updating…' : 'Mark delivered'}
          </button>
        )}
        {canCancel && (
          <button
            type="button"
            disabled={loading}
            onClick={() => {
              if (window.confirm('Cancel this order? This cannot be undone from the customer view.')) {
                run('CANCELLED')
              }
            }}
            className="rounded-xl border border-red-300 bg-red-50 px-4 py-2.5 text-sm font-medium text-red-800 hover:bg-red-100 disabled:opacity-50"
          >
            Cancel order
          </button>
        )}
      </div>
    </div>
  )
}
