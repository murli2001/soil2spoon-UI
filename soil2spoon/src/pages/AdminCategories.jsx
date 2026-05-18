import { useCallback, useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useAuthState } from '../context/AuthContext'
import AdminNav from '../components/AdminNav'
import * as adminApi from '../api/admin'

export default function AdminCategories() {
  const { user } = useAuthState()
  const navigate = useNavigate()
  const [categories, setCategories] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [formOpen, setFormOpen] = useState(false)
  const [editingId, setEditingId] = useState(null)
  const [saving, setSaving] = useState(false)
  const [form, setForm] = useState({ id: '', name: '', icon: '' })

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
      const data = await adminApi.getAdminCategories()
      setCategories(Array.isArray(data) ? data : data?.content ?? [])
    } catch (e) {
      setError(e?.body?.message || e?.message || 'Failed to load categories')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    if (user?.role === 'ADMIN') load()
  }, [user?.role, load])

  const openCreate = () => {
    setEditingId(null)
    setForm({ id: '', name: '', icon: '' })
    setFormOpen(true)
  }

  const openEdit = (c) => {
    setEditingId(c.id)
    setForm({ id: c.id, name: c.name ?? '', icon: c.icon ?? '' })
    setFormOpen(true)
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    setSaving(true)
    setError(null)
    try {
      const payload = { id: form.id.trim(), name: form.name.trim(), icon: form.icon.trim() || null }
      if (editingId) {
        await adminApi.updateCategory(editingId, payload)
      } else {
        await adminApi.createCategory(payload)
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
    if (!window.confirm('Delete this category? Products using it must be reassigned first.')) return
    setError(null)
    try {
      await adminApi.deleteCategory(id)
      load()
    } catch (err) {
      setError(err?.body?.message || err?.message || 'Delete failed')
    }
  }

  if (!user || user.role !== 'ADMIN') return null

  return (
    <div className="mx-auto max-w-6xl px-4 py-8">
      <div className="mb-6 flex items-center gap-4">
        <Link
          to="/dashboard"
          className="text-[var(--color-primary)] hover:underline"
        >
          ← Your Account
        </Link>
      </div>
      <AdminNav />
      <h1 className="text-2xl font-semibold text-[var(--color-text)] mb-6">Admin – Categories</h1>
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
            <p className="text-sm text-[var(--color-text-secondary)]">{categories.length} categor{categories.length === 1 ? 'y' : 'ies'}</p>
            <button
              type="button"
              onClick={openCreate}
              className="rounded-lg bg-[var(--color-primary)] px-4 py-2 text-sm font-medium text-white hover:opacity-90"
            >
              Add category
            </button>
          </div>
          <div className="overflow-x-auto rounded-lg border border-[var(--color-border)]">
            <table className="min-w-full text-left text-sm">
              <thead className="bg-[var(--color-surface)]">
                <tr>
                  <th className="px-4 py-2 font-medium text-[var(--color-text)]">ID</th>
                  <th className="px-4 py-2 font-medium text-[var(--color-text)]">Name</th>
                  <th className="px-4 py-2 font-medium text-[var(--color-text)]">Icon</th>
                  <th className="px-4 py-2 font-medium text-[var(--color-text)]">Actions</th>
                </tr>
              </thead>
              <tbody>
                {categories.map((c) => (
                  <tr key={c.id} className="border-t border-[var(--color-border)]">
                    <td className="px-4 py-2 text-[var(--color-text-secondary)] font-mono">{c.id}</td>
                    <td className="px-4 py-2 text-[var(--color-text)]">{c.name}</td>
                    <td className="px-4 py-2 text-[var(--color-text-secondary)]">{c.icon ?? '—'}</td>
                    <td className="px-4 py-2">
                      <button
                        type="button"
                        onClick={() => openEdit(c)}
                        className="mr-2 text-[var(--color-primary)] hover:underline"
                      >
                        Edit
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDelete(c.id)}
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
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4" role="dialog" aria-modal="true" aria-label={editingId ? 'Edit category' : 'Add category'}>
          <div className="w-full max-w-md rounded-xl bg-[var(--color-surface)] p-6 shadow-xl">
            <h2 className="text-lg font-semibold text-[var(--color-text)] mb-4">
              {editingId ? 'Edit category' : 'Add category'}
            </h2>
            <form onSubmit={handleSubmit} className="space-y-3">
              <div>
                <label className="block text-sm font-medium text-[var(--color-text)]">ID</label>
                <input
                  type="text"
                  value={form.id}
                  onChange={(e) => setForm((f) => ({ ...f, id: e.target.value }))}
                  className="mt-1 w-full rounded-lg border border-[var(--color-border)] bg-[var(--color-bg)] px-3 py-2 text-[var(--color-text)]"
                  required
                  maxLength={50}
                  disabled={!!editingId}
                  placeholder="e.g. spices"
                />
                {editingId && <p className="mt-1 text-xs text-[var(--color-text-tertiary)]">ID cannot be changed.</p>}
              </div>
              <div>
                <label className="block text-sm font-medium text-[var(--color-text)]">Name</label>
                <input
                  type="text"
                  value={form.name}
                  onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
                  className="mt-1 w-full rounded-lg border border-[var(--color-border)] bg-[var(--color-bg)] px-3 py-2 text-[var(--color-text)]"
                  required
                  maxLength={100}
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-[var(--color-text)]">Icon (optional)</label>
                <input
                  type="text"
                  value={form.icon}
                  onChange={(e) => setForm((f) => ({ ...f, icon: e.target.value }))}
                  className="mt-1 w-full rounded-lg border border-[var(--color-border)] bg-[var(--color-bg)] px-3 py-2 text-[var(--color-text)]"
                  maxLength={20}
                  placeholder="e.g. 🌶️"
                />
              </div>
              <div className="mt-4 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setFormOpen(false)}
                  className="rounded-lg border border-[var(--color-border)] px-4 py-2 text-sm text-[var(--color-text)]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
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
