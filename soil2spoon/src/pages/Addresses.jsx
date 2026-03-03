import { useCallback, useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { motion } from 'framer-motion'
import { useAuthState } from '../context/AuthContext'
import { getAddresses, createAddress, updateAddress, deleteAddress } from '../api/addresses'

function getAddressValidationErrors(addr) {
  const errors = {}
  if (!addr) return errors
  const name = (addr.name ?? '').trim()
  if (name.length > 0 && name.length < 2) errors.name = 'Name must be at least 2 characters'
  const phone = (addr.phone ?? '').replace(/\D/g, '')
  if ((addr.phone ?? '').trim().length > 0) {
    const valid = phone.length === 10 || (phone.length === 11 && phone.startsWith('0')) || (phone.length === 12 && phone.startsWith('91'))
    if (!valid) errors.phone = 'Enter a valid 10-digit Indian phone number'
  }
  const pincode = (addr.pincode ?? '').replace(/\D/g, '')
  if ((addr.pincode ?? '').trim().length > 0 && pincode.length !== 6) {
    errors.pincode = 'Pincode must be exactly 6 digits'
  }
  return errors
}

const emptyForm = () => ({
  name: '',
  phone: '',
  addressLine1: '',
  addressLine2: '',
  city: '',
  state: '',
  pincode: '',
  isDefault: false,
})

export default function Addresses() {
  const { user } = useAuthState()
  const navigate = useNavigate()
  const [list, setList] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [formOpen, setFormOpen] = useState(false)
  const [editingId, setEditingId] = useState(null)
  const [saving, setSaving] = useState(false)
  const [form, setForm] = useState(emptyForm())

  useEffect(() => {
    if (!user) {
      navigate('/login', { replace: true })
      return
    }
  }, [user, navigate])

  const load = useCallback(() => {
    setError(null)
    setLoading(true)
    getAddresses()
      .then((data) => setList(Array.isArray(data) ? data : []))
      .catch((e) => setError(e?.body?.message || e?.message || 'Failed to load addresses'))
      .finally(() => setLoading(false))
  }, [])

  useEffect(() => {
    if (user) load()
  }, [user, load])

  const openCreate = () => {
    setEditingId(null)
    setForm(emptyForm())
    setFormOpen(true)
  }

  const openEdit = (addr) => {
    setEditingId(addr.id)
    setForm({
      name: addr.name ?? '',
      phone: addr.phone ?? '',
      addressLine1: addr.addressLine1 ?? '',
      addressLine2: addr.addressLine2 ?? '',
      city: addr.city ?? '',
      state: addr.state ?? '',
      pincode: addr.pincode ?? '',
      isDefault: !!addr.isDefault,
    })
    setFormOpen(true)
  }

  const closeForm = () => {
    setFormOpen(false)
    setEditingId(null)
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    const payload = {
      name: form.name.trim(),
      phone: form.phone.trim(),
      addressLine1: form.addressLine1.trim(),
      addressLine2: form.addressLine2.trim() || undefined,
      city: form.city.trim(),
      state: form.state.trim(),
      pincode: form.pincode.trim(),
      isDefault: form.isDefault,
    }
    const errs = getAddressValidationErrors(payload)
    if (Object.keys(errs).length > 0 || !payload.addressLine1 || !payload.city || !payload.state) {
      setError('Please fill all required fields. Phone: 10 digits, Pincode: 6 digits.')
      return
    }
    setSaving(true)
    setError(null)
    try {
      if (editingId) {
        await updateAddress(editingId, payload)
      } else {
        await createAddress(payload)
      }
      closeForm()
      load()
    } catch (err) {
      setError(err?.body?.message || err?.message || 'Request failed')
    } finally {
      setSaving(false)
    }
  }

  const handleDelete = async (id) => {
    if (!window.confirm('Delete this address?')) return
    setError(null)
    try {
      await deleteAddress(id)
      load()
    } catch (err) {
      setError(err?.body?.message || err?.message || 'Delete failed')
    }
  }

  const formErrors = getAddressValidationErrors(form)
  const canSave =
    form.name?.trim() &&
    form.phone?.trim() &&
    form.addressLine1?.trim() &&
    form.city?.trim() &&
    form.state?.trim() &&
    form.pincode?.trim() &&
    Object.keys(formErrors).length === 0

  if (!user) return null

  return (
    <div className="mx-auto max-w-3xl px-4 py-8 sm:px-6 lg:px-8">
      <div className="mb-6">
        <Link to="/dashboard" className="text-[var(--color-primary)] hover:underline">
          ← Your Account
        </Link>
      </div>
      <h1 className="text-2xl font-semibold text-[var(--color-text)] mb-2">Your Addresses</h1>
      <p className="text-[var(--color-text-secondary)] mb-6">
        Add, edit, or remove delivery addresses. Backend validates pincode and can verify via Google Geocoding when configured.
      </p>
      {error && (
        <div className="mb-4 rounded-lg bg-red-100 px-4 py-2 text-red-800 text-sm" role="alert">
          {error}
        </div>
      )}
      {loading ? (
        <p className="text-[var(--color-text-tertiary)]">Loading…</p>
      ) : (
        <>
          <div className="mb-4 flex justify-between items-center">
            <p className="text-sm text-[var(--color-text-secondary)]">{list.length} address{list.length !== 1 ? 'es' : ''}</p>
            <button
              type="button"
              onClick={openCreate}
              className="rounded-lg bg-[var(--color-primary)] px-4 py-2 text-sm font-medium text-white hover:opacity-90"
            >
              Add address
            </button>
          </div>
          <ul className="space-y-4">
            {list.map((addr) => (
              <motion.li
                key={addr.id}
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                className="rounded-2xl border border-[var(--color-border-subtle)] bg-[var(--color-surface)] p-5 shadow-[var(--shadow-soft)]"
              >
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <span className="font-medium text-[var(--color-text)]">{addr.name}</span>
                    {addr.isDefault && (
                      <span className="ml-2 text-xs font-medium text-[var(--color-primary)]">Default</span>
                    )}
                    <p className="mt-1 text-sm text-[var(--color-text-secondary)]">
                      {addr.addressLine1}
                      {addr.addressLine2 ? `, ${addr.addressLine2}` : ''}, {addr.city}, {addr.state} {addr.pincode}, India
                    </p>
                    <p className="mt-0.5 text-sm text-[var(--color-text-tertiary)]">{addr.phone}</p>
                  </div>
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => openEdit(addr)}
                      className="text-sm font-medium text-[var(--color-primary)] hover:underline"
                    >
                      Edit
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDelete(addr.id)}
                      className="text-sm font-medium text-red-600 hover:underline"
                    >
                      Delete
                    </button>
                  </div>
                </div>
              </motion.li>
            ))}
          </ul>
          {list.length === 0 && !formOpen && (
            <p className="text-[var(--color-text-secondary)]">No saved addresses. Add one to use at checkout.</p>
          )}
        </>
      )}

      {formOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 overflow-y-auto" role="dialog" aria-modal="true" aria-label={editingId ? 'Edit address' : 'Add address'}>
          <div className="w-full max-w-md rounded-xl bg-[var(--color-surface)] p-6 shadow-xl my-8">
            <h2 className="text-lg font-semibold text-[var(--color-text)] mb-4">
              {editingId ? 'Edit address' : 'Add address'}
            </h2>
            <form onSubmit={handleSubmit} className="space-y-3">
              <div>
                <label className="block text-sm font-medium text-[var(--color-text)]">Full name *</label>
                <input
                  type="text"
                  value={form.name}
                  onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
                  className="mt-1 w-full rounded-lg border border-[var(--color-border)] bg-[var(--color-bg)] px-3 py-2 text-[var(--color-text)]"
                  required
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-[var(--color-text)]">Phone *</label>
                <input
                  type="tel"
                  value={form.phone}
                  onChange={(e) => setForm((f) => ({ ...f, phone: e.target.value }))}
                  className="mt-1 w-full rounded-lg border border-[var(--color-border)] bg-[var(--color-bg)] px-3 py-2 text-[var(--color-text)]"
                  placeholder="10-digit Indian number"
                  required
                />
                {formErrors.phone && <p className="mt-1 text-xs text-red-600">{formErrors.phone}</p>}
              </div>
              <div>
                <label className="block text-sm font-medium text-[var(--color-text)]">Address line 1 *</label>
                <input
                  type="text"
                  value={form.addressLine1}
                  onChange={(e) => setForm((f) => ({ ...f, addressLine1: e.target.value }))}
                  className="mt-1 w-full rounded-lg border border-[var(--color-border)] bg-[var(--color-bg)] px-3 py-2 text-[var(--color-text)]"
                  required
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-[var(--color-text)]">Address line 2 (optional)</label>
                <input
                  type="text"
                  value={form.addressLine2}
                  onChange={(e) => setForm((f) => ({ ...f, addressLine2: e.target.value }))}
                  className="mt-1 w-full rounded-lg border border-[var(--color-border)] bg-[var(--color-bg)] px-3 py-2 text-[var(--color-text)]"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-sm font-medium text-[var(--color-text)]">City *</label>
                  <input
                    type="text"
                    value={form.city}
                    onChange={(e) => setForm((f) => ({ ...f, city: e.target.value }))}
                    className="mt-1 w-full rounded-lg border border-[var(--color-border)] bg-[var(--color-bg)] px-3 py-2 text-[var(--color-text)]"
                    required
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-[var(--color-text)]">State *</label>
                  <input
                    type="text"
                    value={form.state}
                    onChange={(e) => setForm((f) => ({ ...f, state: e.target.value }))}
                    className="mt-1 w-full rounded-lg border border-[var(--color-border)] bg-[var(--color-bg)] px-3 py-2 text-[var(--color-text)]"
                    required
                  />
                </div>
              </div>
              <div>
                <label className="block text-sm font-medium text-[var(--color-text)]">Pincode *</label>
                <input
                  type="text"
                  inputMode="numeric"
                  value={form.pincode}
                  onChange={(e) => setForm((f) => ({ ...f, pincode: e.target.value }))}
                  className="mt-1 w-full rounded-lg border border-[var(--color-border)] bg-[var(--color-bg)] px-3 py-2 text-[var(--color-text)]"
                  maxLength={6}
                  required
                />
                {formErrors.pincode && <p className="mt-1 text-xs text-red-600">{formErrors.pincode}</p>}
              </div>
              <label className="flex items-center gap-2 text-sm text-[var(--color-text)]">
                <input
                  type="checkbox"
                  checked={form.isDefault}
                  onChange={(e) => setForm((f) => ({ ...f, isDefault: e.target.checked }))}
                  className="rounded"
                />
                Set as default address
              </label>
              <div className="mt-4 flex justify-end gap-2">
                <button type="button" onClick={closeForm} className="rounded-lg border border-[var(--color-border)] px-4 py-2 text-sm text-[var(--color-text)]">
                  Cancel
                </button>
                <button type="submit" disabled={saving || !canSave} className="rounded-lg bg-[var(--color-primary)] px-4 py-2 text-sm font-medium text-white disabled:opacity-60">
                  {saving ? 'Saving…' : editingId ? 'Update' : 'Add'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}
