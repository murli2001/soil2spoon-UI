import { useCallback, useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useAuthState } from '../context/AuthContext'
import AdminNav from '../components/AdminNav'
import { getOrderStatusLabel } from '../components/OrderStatusActions'
import * as adminApi from '../api/admin'

function formatOrderDate(isoString) {
  if (!isoString) return '—'
  try {
    const d = new Date(isoString)
    return d.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })
  } catch {
    return isoString
  }
}

export default function AdminOrders() {
  const { user } = useAuthState()
  const navigate = useNavigate()
  const [pageState, setPageState] = useState({
    content: [],
    totalElements: 0,
    totalPages: 0,
    number: 0,
    size: 20,
  })
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)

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

  const load = useCallback(async (pageNum = 0) => {
    setError(null)
    setLoading(true)
    try {
      const data = await adminApi.getAdminOrders({ page: pageNum, size: 20 })
      setPageState({
        content: data.content ?? [],
        totalElements: data.totalElements ?? 0,
        totalPages: data.totalPages ?? 0,
        number: data.number ?? 0,
        size: data.size ?? 20,
      })
    } catch (e) {
      setError(e?.body?.message || e?.message || 'Failed to load orders')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    if (user?.role === 'ADMIN') load()
  }, [user?.role, load])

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
      <h1 className="mb-2 text-2xl font-semibold text-[var(--color-text)]">Admin – Orders</h1>
      <p className="mb-6 text-sm text-[var(--color-text-secondary)]">
        All customer orders. Open a row to change status (fulfilment) on the order detail page.
      </p>
      {error && (
        <div className="mb-4 rounded-lg bg-red-100 px-4 py-2 text-red-800" role="alert">
          {error}
        </div>
      )}
      {loading ? (
        <p className="text-[var(--color-text-tertiary)]">Loading…</p>
      ) : pageState.content.length === 0 ? (
        <p className="text-[var(--color-text-secondary)]">No orders yet.</p>
      ) : (
        <>
          <div className="overflow-x-auto rounded-lg border border-[var(--color-border)]">
            <table className="min-w-full text-left text-sm">
              <thead className="bg-[var(--color-surface)]">
                <tr>
                  <th className="px-4 py-2 font-medium text-[var(--color-text)]">Order</th>
                  <th className="px-4 py-2 font-medium text-[var(--color-text)]">Date</th>
                  <th className="px-4 py-2 font-medium text-[var(--color-text)]">Customer</th>
                  <th className="px-4 py-2 font-medium text-[var(--color-text)]">Total</th>
                  <th className="px-4 py-2 font-medium text-[var(--color-text)]">Status</th>
                  <th className="px-4 py-2 font-medium text-[var(--color-text)]">Action</th>
                </tr>
              </thead>
              <tbody>
                {pageState.content.map((order) => (
                  <tr key={order.id} className="border-t border-[var(--color-border)]">
                    <td className="whitespace-nowrap px-4 py-2 font-medium text-[var(--color-text)]">
                      #{order.id}
                    </td>
                    <td className="whitespace-nowrap px-4 py-2 text-[var(--color-text-secondary)]">
                      {formatOrderDate(order.orderDate)}
                    </td>
                    <td className="max-w-[220px] truncate px-4 py-2 text-[var(--color-text)]" title={order.customerEmail}>
                      {order.customerEmail ?? '—'}
                    </td>
                    <td className="whitespace-nowrap px-4 py-2 text-[var(--color-text)]">
                      ₹{(order.totalAmount ?? 0).toLocaleString('en-IN')}
                    </td>
                    <td className="whitespace-nowrap px-4 py-2">
                      <span className="rounded-full bg-[var(--color-bg-muted)] px-3 py-1 text-xs font-medium text-[var(--color-text)]">
                        {getOrderStatusLabel(order.status)}
                      </span>
                    </td>
                    <td className="whitespace-nowrap px-4 py-2">
                      <Link
                        to={`/orders/${order.id}`}
                        className="font-medium text-[var(--color-primary)] hover:underline"
                      >
                        Manage
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {pageState.totalPages > 1 && (
            <div className="mt-4 flex items-center justify-between text-sm text-[var(--color-text-secondary)]">
              <span>
                Page {pageState.number + 1} of {pageState.totalPages} ({pageState.totalElements} orders)
              </span>
              <div className="flex gap-2">
                <button
                  type="button"
                  disabled={pageState.number <= 0}
                  onClick={() => load(pageState.number - 1)}
                  className="rounded-lg border border-[var(--color-border)] px-3 py-1.5 font-medium text-[var(--color-text)] hover:bg-[var(--color-surface)] disabled:cursor-not-allowed disabled:opacity-50"
                >
                  Previous
                </button>
                <button
                  type="button"
                  disabled={pageState.number >= pageState.totalPages - 1}
                  onClick={() => load(pageState.number + 1)}
                  className="rounded-lg border border-[var(--color-border)] px-3 py-1.5 font-medium text-[var(--color-text)] hover:bg-[var(--color-surface)] disabled:cursor-not-allowed disabled:opacity-50"
                >
                  Next
                </button>
              </div>
            </div>
          )}
        </>
      )}
    </div>
  )
}
