import { useEffect, useState, type FormEvent } from 'react'
import { useSearchParams } from 'react-router-dom'
import { Alert } from '../../../components/ui/Alert'
import { EmptyState } from '../../../components/ui/EmptyState'
import { Pagination } from '../../../components/ui/Pagination'
import { Spinner } from '../../../components/ui/Spinner'
import { StatusBadge } from '../../../components/ui/StatusBadge'
import { ApiError } from '../../../lib/api'
import { formatDate, formatDateTime, formatMoney, titleCase } from '../../../lib/format'
import type { BookingStatus, Paginated } from '../../../types/common'
import { adminApi } from '../api'
import type { AdminBooking } from '../types'

const FILTERS: { value: BookingStatus | ''; label: string }[] = [
  { value: '', label: 'All' },
  { value: 'pending', label: 'Pending' },
  { value: 'accepted', label: 'Accepted' },
  { value: 'in_progress', label: 'In progress' },
  { value: 'completed', label: 'Completed' },
  { value: 'rejected', label: 'Rejected' },
  { value: 'cancelled', label: 'Cancelled' },
  { value: 'expired', label: 'Expired' },
]

export function AdminBookingsPage() {
  const [searchParams, setSearchParams] = useSearchParams()
  const status = (searchParams.get('status') ?? '') as BookingStatus | ''
  const page = Math.max(1, Number(searchParams.get('page') ?? '1') || 1)
  const technicianId = searchParams.get('technician_id') ?? ''
  const customerId = searchParams.get('customer_id') ?? ''
  const from = searchParams.get('from') ?? ''
  const to = searchParams.get('to') ?? ''

  const [result, setResult] = useState<Paginated<AdminBooking> | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [notice, setNotice] = useState<string | null>(null)
  const [cancelling, setCancelling] = useState<number | null>(null)

  async function load() {
    setLoading(true)
    setError(null)
    try {
      const { data } = await adminApi.bookings({
        page,
        ...(status ? { status } : {}),
        ...(technicianId ? { technician_id: Number(technicianId) } : {}),
        ...(customerId ? { customer_id: Number(customerId) } : {}),
        ...(from ? { from } : {}),
        ...(to ? { to } : {}),
      })
      setResult(data)
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Could not load the bookings.')
      setResult(null)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    void load()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [status, technicianId, customerId, from, to, page])

  function updateFilters(next: Record<string, string>) {
    const params = new URLSearchParams(searchParams)
    for (const [key, value] of Object.entries(next)) {
      if (value) params.set(key, value)
      else params.delete(key)
    }
    params.delete('page')
    setSearchParams(params)
  }

  function handleFilterSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const form = new FormData(event.currentTarget)
    updateFilters({
      technician_id: String(form.get('technician_id') ?? '').trim(),
      customer_id: String(form.get('customer_id') ?? '').trim(),
      from: String(form.get('from') ?? ''),
      to: String(form.get('to') ?? ''),
    })
  }

  function changePage(nextPage: number) {
    const params = new URLSearchParams(searchParams)
    params.set('page', String(nextPage))
    setSearchParams(params)
  }

  async function cancel(booking: AdminBooking, reason: string) {
    setCancelling(booking.booking_id)
    setError(null)
    setNotice(null)
    try {
      await adminApi.cancelBooking(booking.booking_id, reason)
      setNotice(`Booking #${booking.booking_id} has been cancelled.`)
      await load()
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Could not cancel the booking.')
    } finally {
      setCancelling(null)
    }
  }

  return (
    <div className="page">
      <p className="eyebrow">Admin</p>
      <h1 className="page-heading mt-2">Bookings</h1>
      <p className="mt-3 max-w-2xl text-sm leading-6 text-muted">
        Every booking on the platform. An admin can cancel a pending, accepted or in-progress
        booking with a reason, and the cancellation is recorded in the status history.
      </p>

      <div className="mt-6 flex flex-wrap gap-2">
        {FILTERS.map((filter) => (
          <button
            key={filter.value || 'all'}
            type="button"
            onClick={() => updateFilters({ status: filter.value })}
            className={
              status === filter.value
                ? 'btn min-h-9 bg-ink px-3.5 py-1.5 text-xs text-white'
                : 'btn-secondary min-h-9 px-3.5 py-1.5 text-xs'
            }
          >
            {filter.label}
          </button>
        ))}
      </div>

      <form onSubmit={handleFilterSubmit} className="card mt-4 grid gap-3 p-4 sm:grid-cols-5">
        <input
          className="input"
          name="technician_id"
          type="number"
          min={1}
          defaultValue={technicianId}
          placeholder="Technician id"
          aria-label="Technician id"
        />
        <input
          className="input"
          name="customer_id"
          type="number"
          min={1}
          defaultValue={customerId}
          placeholder="Customer id"
          aria-label="Customer id"
        />
        <input
          className="input"
          name="from"
          type="date"
          defaultValue={from}
          aria-label="From date"
        />
        <input className="input" name="to" type="date" defaultValue={to} aria-label="To date" />
        <button type="submit" className="btn-primary">
          Apply dates / ids
        </button>
      </form>

      {error ? (
        <div className="mt-4">
          <Alert tone="error">{error}</Alert>
        </div>
      ) : null}
      {notice ? (
        <div className="mt-4">
          <Alert tone="success">{notice}</Alert>
        </div>
      ) : null}

      <div className="mt-6">
        {loading ? (
          <Spinner label="Loading bookings…" />
        ) : !result || result.items.length === 0 ? (
          <EmptyState
            title="No bookings matched"
            description="Try another status or clear the date / id filters."
          />
        ) : (
          <>
            <div className="grid gap-3">
              {result.items.map((booking) => (
                <article key={booking.booking_id} className="card p-4">
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div>
                      <p className="font-semibold text-brand-900">
                        #{booking.booking_id} · {booking.service_name}
                      </p>
                      <p className="text-xs text-brand-500">
                        {booking.category_name} · {booking.customer_name} →{' '}
                        {booking.technician_name}
                      </p>
                    </div>
                    <StatusBadge status={booking.status} />
                  </div>

                  <dl className="mt-3 grid grid-cols-2 gap-x-4 gap-y-1 text-sm sm:grid-cols-4">
                    <div>
                      <dt className="text-xs uppercase tracking-wide text-brand-400">Date</dt>
                      <dd className="text-brand-800">{formatDate(booking.booking_date)}</dd>
                    </div>
                    <div>
                      <dt className="text-xs uppercase tracking-wide text-brand-400">Slot</dt>
                      <dd className="text-brand-800">{titleCase(booking.slot)}</dd>
                    </div>
                    <div>
                      <dt className="text-xs uppercase tracking-wide text-brand-400">Estimate</dt>
                      <dd className="font-semibold text-brand-900">
                        {formatMoney(booking.estimated_total)}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-xs uppercase tracking-wide text-brand-400">Created</dt>
                      <dd className="text-xs text-brand-500">
                        {formatDateTime(booking.created_at)}
                      </dd>
                    </div>
                  </dl>

                  {booking.cancelled_by ? (
                    <p className="mt-2 rounded-2xl bg-brand-100 px-3.5 py-2.5 text-xs leading-5 text-brand-600">
                      Closed by {booking.cancelled_by}
                      {booking.cancellation_reason ? ` — ${booking.cancellation_reason}` : null}
                    </p>
                  ) : null}

                  {['pending', 'accepted', 'in_progress'].includes(booking.status) ? (
                    <CancelForm
                      busy={cancelling === booking.booking_id}
                      onCancel={(reason) => void cancel(booking, reason)}
                    />
                  ) : null}
                </article>
              ))}
            </div>

            <div className="mt-6">
              <Pagination
                page={result.page}
                limit={result.limit}
                total={result.total}
                onPageChange={changePage}
              />
            </div>
          </>
        )}
      </div>
    </div>
  )
}

function CancelForm({
  busy,
  onCancel,
}: {
  busy: boolean
  onCancel: (reason: string) => void
}) {
  const [reason, setReason] = useState('')
  const [localError, setLocalError] = useState<string | null>(null)

  function submit(event: FormEvent) {
    event.preventDefault()
    if (reason.trim().length < 3) {
      setLocalError('A reason of 3–500 characters is required.')
      return
    }
    setLocalError(null)
    onCancel(reason.trim())
  }

  return (
    <form onSubmit={submit} className="mt-3 flex flex-wrap items-center gap-2">
      <input
        className="input flex-1"
        value={reason}
        maxLength={500}
        placeholder="Administrative cancellation reason (required)"
        aria-label="Cancellation reason"
        onChange={(event) => setReason(event.target.value)}
      />
      <button type="submit" className="btn-danger px-3 py-1.5 text-xs" disabled={busy}>
        {busy ? 'Cancelling…' : 'Cancel booking'}
      </button>
      {localError ? <p className="w-full text-xs font-medium text-red-600">{localError}</p> : null}
    </form>
  )
}
