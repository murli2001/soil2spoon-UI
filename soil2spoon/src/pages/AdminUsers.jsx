import { useCallback, useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useAuthState } from '../context/AuthContext'
import AdminNav from '../components/AdminNav'
import * as adminApi from '../api/admin'

export default function AdminUsers() {
  const { user: currentUser } = useAuthState()
  const navigate = useNavigate()
  const [page, setPage] = useState({ content: [], totalElements: 0, totalPages: 0, number: 0, size: 20 })
  const [roleFilter, setRoleFilter] = useState('')
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [detailId, setDetailId] = useState(null)
  const [detail, setDetail] = useState(null)
  const [actionLoading, setActionLoading] = useState(false)
  const [resetPasswordId, setResetPasswordId] = useState(null)
  const [newPassword, setNewPassword] = useState('')

  useEffect(() => {
    if (!currentUser) {
      navigate('/login', { replace: true })
      return
    }
    if (currentUser.role !== 'ADMIN') {
      navigate('/', { replace: true })
      return
    }
  }, [currentUser, navigate])

  const load = useCallback(async (pageNum = 0) => {
    setError(null)
    setLoading(true)
    try {
      const data = await adminApi.getUsers({ role: roleFilter || undefined, page: pageNum, size: 20 })
      setPage({
        content: data.content ?? [],
        totalElements: data.totalElements ?? 0,
        totalPages: data.totalPages ?? 0,
        number: data.number ?? 0,
        size: data.size ?? 20,
      })
    } catch (e) {
      setError(e?.body?.message || e?.message || 'Failed to load users')
    } finally {
      setLoading(false)
    }
  }, [roleFilter])

  useEffect(() => {
    if (currentUser?.role === 'ADMIN') load()
  }, [currentUser?.role, load])

  const loadDetail = useCallback(async (id) => {
    setDetailId(id)
    setDetail(null)
    setError(null)
    try {
      const data = await adminApi.getUser(id)
      setDetail(data)
    } catch (e) {
      setError(e?.body?.message || e?.message || 'Failed to load user')
    }
  }, [])

  const handleChangeRole = async (id, role) => {
    setActionLoading(true)
    setError(null)
    try {
      await adminApi.changeUserRole(id, role)
      if (detailId === id) loadDetail(id)
      load(page.number)
    } catch (e) {
      setError(e?.body?.message || e?.message || 'Failed to change role')
    } finally {
      setActionLoading(false)
    }
  }

  const handleResetPassword = async (e) => {
    e.preventDefault()
    if (!resetPasswordId || !newPassword.trim() || newPassword.length < 6) return
    setActionLoading(true)
    setError(null)
    try {
      await adminApi.resetUserPassword(resetPasswordId, newPassword.trim())
      setResetPasswordId(null)
      setNewPassword('')
    } catch (e) {
      setError(e?.body?.message || e?.message || 'Failed to reset password')
    } finally {
      setActionLoading(false)
    }
  }

  const handleEnable = async (id) => {
    setActionLoading(true)
    setError(null)
    try {
      await adminApi.enableUser(id)
      if (detailId === id) loadDetail(id)
      load(page.number)
    } catch (e) {
      setError(e?.body?.message || e?.message || 'Failed to enable user')
    } finally {
      setActionLoading(false)
    }
  }

  const handleDisable = async (id) => {
    setActionLoading(true)
    setError(null)
    try {
      await adminApi.disableUser(id)
      if (detailId === id) loadDetail(id)
      load(page.number)
    } catch (e) {
      setError(e?.body?.message || e?.message || 'Failed to disable user')
    } finally {
      setActionLoading(false)
    }
  }

  const handleDelete = async (id) => {
    if (!window.confirm('Soft-delete this user? They will not be able to log in.')) return
    setActionLoading(true)
    setError(null)
    try {
      await adminApi.deleteUser(id)
      setDetailId(null)
      setDetail(null)
      load(page.number)
    } catch (e) {
      setError(e?.body?.message || e?.message || 'Failed to delete user')
    } finally {
      setActionLoading(false)
    }
  }

  const users = page.content
  const totalPages = page.totalPages
  const currentPage = page.number

  if (!currentUser || currentUser.role !== 'ADMIN') return null

  return (
    <div className="mx-auto max-w-6xl px-4 py-8">
      <div className="mb-6 flex items-center gap-4">
        <Link to="/dashboard" className="text-[var(--color-primary)] hover:underline">
          ← Your Account
        </Link>
      </div>
      <AdminNav />
      <h1 className="text-2xl font-semibold text-[var(--color-text)] mb-6">Admin – Users</h1>
      {error && (
        <div className="mb-4 rounded-lg bg-red-100 px-4 py-2 text-red-800" role="alert">
          {error}
        </div>
      )}

      <div className="mb-4 flex flex-wrap items-center gap-4">
        <label className="flex items-center gap-2 text-sm text-[var(--color-text)]">
          Role:
          <select
            value={roleFilter}
            onChange={(e) => setRoleFilter(e.target.value)}
            className="rounded-lg border border-[var(--color-border)] bg-[var(--color-bg)] px-3 py-2 text-[var(--color-text)]"
          >
            <option value="">All</option>
            <option value="USER">USER</option>
            <option value="ADMIN">ADMIN</option>
          </select>
        </label>
      </div>

      {loading ? (
        <p className="text-[var(--color-text-tertiary)]">Loading…</p>
      ) : (
        <>
          <p className="mb-4 text-sm text-[var(--color-text-secondary)]">
            {page.totalElements} user{page.totalElements !== 1 ? 's' : ''}
          </p>
          <div className="overflow-x-auto rounded-lg border border-[var(--color-border)]">
            <table className="min-w-full text-left text-sm">
              <thead className="bg-[var(--color-surface)]">
                <tr>
                  <th className="px-4 py-2 font-medium text-[var(--color-text)]">Email</th>
                  <th className="px-4 py-2 font-medium text-[var(--color-text)]">Name</th>
                  <th className="px-4 py-2 font-medium text-[var(--color-text)]">Role</th>
                  <th className="px-4 py-2 font-medium text-[var(--color-text)]">Status</th>
                  <th className="px-4 py-2 font-medium text-[var(--color-text)]">Actions</th>
                </tr>
              </thead>
              <tbody>
                {users.map((u) => (
                  <tr key={u.id} className="border-t border-[var(--color-border)]">
                    <td className="px-4 py-2 text-[var(--color-text)]">{u.email}</td>
                    <td className="px-4 py-2 text-[var(--color-text-secondary)]">{u.name}</td>
                    <td className="px-4 py-2 text-[var(--color-text-secondary)]">{u.role}</td>
                    <td className="px-4 py-2 text-[var(--color-text-secondary)]">{u.enabled ? 'Enabled' : 'Disabled'}</td>
                    <td className="px-4 py-2">
                      <button
                        type="button"
                        onClick={() => loadDetail(u.id)}
                        className="mr-2 text-[var(--color-primary)] hover:underline"
                      >
                        Detail
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {totalPages > 1 && (
            <div className="mt-4 flex justify-center gap-2">
              <button
                type="button"
                onClick={() => load(currentPage - 1)}
                disabled={currentPage <= 0}
                className="rounded-lg border border-[var(--color-border)] px-3 py-1.5 text-sm disabled:opacity-50"
              >
                Previous
              </button>
              <span className="flex items-center px-3 text-sm text-[var(--color-text-secondary)]">
                Page {currentPage + 1} of {totalPages}
              </span>
              <button
                type="button"
                onClick={() => load(currentPage + 1)}
                disabled={currentPage >= totalPages - 1}
                className="rounded-lg border border-[var(--color-border)] px-3 py-1.5 text-sm disabled:opacity-50"
              >
                Next
              </button>
            </div>
          )}
        </>
      )}

      {/* User detail modal */}
      {detailId != null && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4" role="dialog" aria-modal="true" aria-label="User detail">
          <div className="w-full max-w-lg rounded-xl bg-[var(--color-surface)] p-6 shadow-xl max-h-[90vh] overflow-y-auto">
            <div className="flex justify-between items-start">
              <h2 className="text-lg font-semibold text-[var(--color-text)]">User detail</h2>
              <button type="button" onClick={() => { setDetailId(null); setDetail(null) }} className="text-[var(--color-text-secondary)] hover:text-[var(--color-text)]">✕</button>
            </div>
            {detail ? (
              <div className="mt-4 space-y-4">
                <p><span className="text-[var(--color-text-secondary)]">Email:</span> {detail.email}</p>
                <p><span className="text-[var(--color-text-secondary)]">Name:</span> {detail.name}</p>
                <p><span className="text-[var(--color-text-secondary)]">Role:</span> {detail.role}</p>
                <p><span className="text-[var(--color-text-secondary)]">Enabled:</span> {detail.enabled ? 'Yes' : 'No'}</p>
                <p><span className="text-[var(--color-text-secondary)]">Orders:</span> {detail.orderCount ?? 0}</p>
                <div className="flex flex-wrap gap-2 pt-2">
                  <select
                    value={detail.role}
                    onChange={(e) => handleChangeRole(detail.id, e.target.value)}
                    disabled={actionLoading}
                    className="rounded border border-[var(--color-border)] bg-[var(--color-bg)] px-2 py-1 text-sm"
                  >
                    <option value="USER">USER</option>
                    <option value="ADMIN">ADMIN</option>
                  </select>
                  {detail.enabled ? (
                    <button type="button" onClick={() => handleDisable(detail.id)} disabled={actionLoading} className="rounded bg-amber-100 px-2 py-1 text-sm text-amber-800 hover:bg-amber-200">Disable</button>
                  ) : (
                    <button type="button" onClick={() => handleEnable(detail.id)} disabled={actionLoading} className="rounded bg-green-100 px-2 py-1 text-sm text-green-800 hover:bg-green-200">Enable</button>
                  )}
                  <button type="button" onClick={() => setResetPasswordId(detail.id)} className="rounded bg-[var(--color-bg-muted)] px-2 py-1 text-sm">Reset password</button>
                  <button type="button" onClick={() => handleDelete(detail.id)} disabled={actionLoading} className="rounded bg-red-100 px-2 py-1 text-sm text-red-800 hover:bg-red-200">Delete</button>
                </div>
              </div>
            ) : (
              <p className="mt-4 text-[var(--color-text-tertiary)]">Loading…</p>
            )}
          </div>
        </div>
      )}

      {/* Reset password modal */}
      {resetPasswordId != null && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center bg-black/50 p-4" role="dialog" aria-modal="true" aria-label="Reset password">
          <div className="w-full max-w-sm rounded-xl bg-[var(--color-surface)] p-6 shadow-xl">
            <h2 className="text-lg font-semibold text-[var(--color-text)]">Reset password</h2>
            <form onSubmit={handleResetPassword} className="mt-4 space-y-3">
              <div>
                <label className="block text-sm font-medium text-[var(--color-text)]">New password (min 6 characters)</label>
                <input
                  type="password"
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-[var(--color-border)] bg-[var(--color-bg)] px-3 py-2 text-[var(--color-text)]"
                  minLength={6}
                  required
                />
              </div>
              <div className="flex justify-end gap-2">
                <button type="button" onClick={() => { setResetPasswordId(null); setNewPassword('') }} className="rounded-lg border border-[var(--color-border)] px-4 py-2 text-sm">Cancel</button>
                <button type="submit" disabled={actionLoading || newPassword.length < 6} className="rounded-lg bg-[var(--color-primary)] px-4 py-2 text-sm font-medium text-white disabled:opacity-60">Reset</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}
