import { useCallback, useEffect, useMemo, useState } from 'react'
import { getOrderStatusLabel } from './OrderStatusActions'

/** Mirrors backend descriptions when API omits `description`. */
const DESCRIPTION_BY_STATUS = {
  PENDING: "We've received your order and will confirm it shortly.",
  CONFIRMED: 'Your order is being packed and prepared for dispatch.',
  SHIPPED: 'Your parcel has left our facility and is on the way.',
  DELIVERED: 'Your order has been delivered. Thank you for shopping with us.',
  CANCELLED: 'This order was cancelled.',
}

function dotTone(status) {
  switch (status) {
    case 'DELIVERED':
      return 'bg-emerald-500 ring-emerald-500/35'
    case 'SHIPPED':
      return 'bg-violet-600 ring-violet-500/35'
    case 'CONFIRMED':
      return 'bg-sky-600 ring-sky-500/35'
    case 'CANCELLED':
      return 'bg-red-600 ring-red-500/35'
    default:
      return 'bg-amber-500 ring-amber-500/35'
  }
}

/** One-line status + short date — e.g. "Shipped, Mon Apr 27" */
function formatSummaryDateLine(iso) {
  if (!iso) return '—'
  try {
    const d = new Date(iso)
    const yNow = new Date().getFullYear()
    const opts = {
      weekday: 'short',
      month: 'short',
      day: 'numeric',
    }
    if (d.getFullYear() !== yNow) opts.year = 'numeric'
    return d.toLocaleDateString('en-IN', opts)
  } catch {
    return iso
  }
}

/** Grey date next to title in modal rows */
function formatModalTitleDate(iso) {
  if (!iso) return ''
  try {
    const d = new Date(iso)
    return d.toLocaleDateString('en-IN', {
      weekday: 'short',
      day: 'numeric',
      month: 'short',
      year: '2-digit',
    })
  } catch {
    return ''
  }
}

/** Footer line — precise local time like "Mon, 27 Apr '26 · 8:00 pm" */
function formatModalFooter(iso) {
  if (!iso) return '—'
  try {
    const d = new Date(iso)
    const datePart = d.toLocaleDateString('en-IN', {
      weekday: 'short',
      day: 'numeric',
      month: 'short',
      year: '2-digit',
    })
    const timePart = d.toLocaleTimeString('en-IN', {
      hour: 'numeric',
      minute: '2-digit',
      hour12: true,
    })
    return `${datePart} · ${timePart}`
  } catch {
    return iso
  }
}

function normalizeEvents(timeline, fallbackStatus, fallbackAt) {
  const raw = Array.isArray(timeline) ? timeline.filter(Boolean) : []
  if (raw.length > 0)
    return raw.map((ev) => ({
      ...ev,
      label: ev.label || getOrderStatusLabel(ev.status),
      description: ev.description || DESCRIPTION_BY_STATUS[ev.status] || '',
      occurredAt: ev.occurredAt,
    }))
  if (!fallbackStatus && !fallbackAt) return []
  const st = fallbackStatus || 'PENDING'
  return [{
    status: st,
    label: getOrderStatusLabel(st),
    description: DESCRIPTION_BY_STATUS[st] || '',
    occurredAt: fallbackAt,
  }]
}

export default function OrderProgressTracking({ timeline, orderStatus, orderDate }) {
  const [modalOpen, setModalOpen] = useState(false)
  const events = useMemo(
    () => normalizeEvents(timeline, orderStatus, orderDate),
    [timeline, orderStatus, orderDate]
  )

  useEffect(() => {
    if (!modalOpen) return
    const onKey = (e) => {
      if (e.key === 'Escape') setModalOpen(false)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [modalOpen])

  const closeModal = useCallback(() => setModalOpen(false), [])

  const latest = events.length ? events[events.length - 1] : null
  const accentSt = latest?.status ?? orderStatus

  if (!latest) {
    return (
      <section className="rounded-2xl border border-[var(--color-border-subtle)] bg-[var(--color-surface)] p-5 shadow-[var(--shadow-soft)]">
        <h2 className="text-lg font-semibold text-[var(--color-text)]">Updates</h2>
        <p className="mt-2 text-sm text-[var(--color-text-secondary)]">No status history yet.</p>
      </section>
    )
  }

  const summarySubtitle = `${formatSummaryDateLine(latest.occurredAt)}`

  return (
    <>
      <section
        aria-label="Order status"
        className="rounded-2xl border border-[var(--color-border-subtle)] bg-[var(--color-surface)] p-5 shadow-[var(--shadow-soft)]"
      >
        <div className="flex flex-nowrap items-start gap-4 sm:gap-5">
          <span
            className={`inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-full ring-4 ${dotTone(accentSt)}`}
            aria-hidden
          >
            <span className="h-4 w-4 shrink-0 rounded-full bg-white/95" />
          </span>
          <div className="min-w-0 flex-1 pt-0.5">
            <p className="text-[15px] font-medium leading-snug text-[var(--color-text)]">
              <span className="text-[var(--color-text)]">{latest.label ?? latest.status}</span>
              <span className="text-[var(--color-text-secondary)]">, {summarySubtitle}</span>
            </p>
            <button
              type="button"
              onClick={() => setModalOpen(true)}
              className="mt-2 text-sm font-semibold text-[var(--color-primary)] hover:underline focus:outline-none focus:underline"
            >
              See all updates
              <span className="ml-0.5" aria-hidden>
                ›
              </span>
            </button>
          </div>
        </div>
      </section>

      {modalOpen && (
        <div
          className="fixed inset-0 z-[100] flex items-end justify-center sm:items-center sm:p-4"
          aria-modal="true"
          role="dialog"
          aria-labelledby="order-updates-heading"
        >
          <button
            type="button"
            className="absolute inset-0 bg-black/50 backdrop-blur-[1px]"
            aria-label="Close updates"
            onClick={closeModal}
          />
          <div className="relative z-[101] max-h-[85vh] w-full max-w-lg overflow-hidden rounded-t-2xl bg-[var(--color-surface)] shadow-2xl sm:rounded-2xl">
            <div className="flex items-center justify-between border-b border-[var(--color-border-subtle)] px-5 py-4">
              <h2 id="order-updates-heading" className="text-lg font-semibold text-[var(--color-text)]">
                Updates
              </h2>
              <button
                type="button"
                className="rounded-full p-2 text-[var(--color-text-secondary)] hover:bg-[var(--color-bg-muted)] focus:outline-none focus:ring-2 focus:ring-[var(--color-primary)]/30"
                onClick={closeModal}
                aria-label="Close"
              >
                <svg className="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden>
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>
            <div className="overflow-y-auto px-5 py-4">
              {/*
               * Two-column flex: marker column owns the dot + spine; copy never shares the same horizontal
               * box as absolutely positioned dots (fixes dots anchoring to <li> and overlapping headings).
               */}
              <ol className="m-0 list-none p-0">
                {events.map((ev, idx) => {
                  const isLast = idx === events.length - 1
                  return (
                    <li key={`${ev.status}-${ev.occurredAt}-${idx}`} className="flex gap-4 sm:gap-5">
                      <div className="flex w-11 shrink-0 flex-col items-center sm:w-[3rem]" aria-hidden>
                        <span
                          className={`relative z-[1] mt-[3px] h-3 w-3 shrink-0 rounded-full shadow-sm ring-[3px] ring-[var(--color-surface)] ${dotTone(ev.status)}`}
                        />
                        {!isLast && (
                          <div
                            className="mx-auto mt-3 w-px flex-1 min-h-[2rem] bg-[var(--color-border-subtle)]"
                            aria-hidden
                          />
                        )}
                      </div>
                      <div className={`min-w-0 flex-1 pt-[1px] ${isLast ? 'pb-1' : 'pb-10'}`}>
                        <div className="flex flex-wrap items-baseline gap-x-2 gap-y-1">
                          <span className="text-[15px] font-semibold text-[var(--color-text)]">{ev.label}</span>
                          <span className="text-xs text-[var(--color-text-tertiary)] sm:text-sm">
                            {formatModalTitleDate(ev.occurredAt)}
                          </span>
                        </div>
                        {(ev.description || DESCRIPTION_BY_STATUS[ev.status]) && (
                          <p className="mt-2 text-sm leading-relaxed text-[var(--color-text-secondary)]">
                            {ev.description || DESCRIPTION_BY_STATUS[ev.status]}
                          </p>
                        )}
                        <p className="mt-3 text-xs tabular-nums text-[var(--color-text-tertiary)]">
                          {formatModalFooter(ev.occurredAt)}
                        </p>
                      </div>
                    </li>
                  )
                })}
              </ol>
            </div>
          </div>
        </div>
      )}
    </>
  )
}
