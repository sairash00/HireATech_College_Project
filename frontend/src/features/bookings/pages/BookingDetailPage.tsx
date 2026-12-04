import { useEffect, useState, type FormEvent } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { Alert } from '../../../components/ui/Alert'
import { InlineSpinner } from '../../../components/ui/Spinner'
import { Spinner } from '../../../components/ui/Spinner'
import { StatusBadge } from '../../../components/ui/StatusBadge'
import { RatingInput } from '../../reviews/components/RatingInput'
import { ApiError } from '../../../lib/api'
import { SLOT_LABELS, formatDate, formatDateTime, formatMoney, titleCase } from '../../../lib/format'
import { bookingsApi } from '../api'
import { BookingStatusTimeline } from '../components/BookingStatusTimeline'
import type { BookingDetail } from '../types'

export function BookingDetailPage() {
  const { bookingId } = useParams()
  const id = Number(bookingId)
  const navigate = useNavigate()

  const [booking, setBooking] = useState<BookingDetail | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [notice, setNotice] = useState<string | null>(null)

  async function loadBooking() {
    if (!Number.isFinite(id)) {
      setError('Booking not found')
      setLoading(false)
      return
    }
    setLoading(true)
    setError(null)
    try {
      const { data } = await bookingsApi.detail(id)
      setBooking(data.booking)
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Could not load this booking.')
      setBooking(null)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    void loadBooking()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id])

  if (loading) return <Spinner label="Loading booking…" />

  if (error || !booking) {
    return (
      <div className="page max-w-3xl">
        <Alert tone="error">{error ?? 'Booking not found'}</Alert>
        <Link to="/dashboard" className="btn-primary mt-6">
          Back to my bookings
        </Link>
      </div>
    )
  }

  const canCancel = booking.status === 'pending' || booking.status === 'accepted'
  const canReview = booking.status === 'completed' && !booking.review_id

  return (
    <div className="page max-w-5xl">
      <Link
        to="/dashboard"
        className="text-sm font-semibold text-brand-500 transition hover:text-ink"
      >
        ← My bookings
      </Link>

      <div className="mt-4 flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="page-heading">{booking.service_name}</h1>
          <p className="mt-2 text-sm text-brand-500">
            Booking #{booking.booking_id} · {booking.category_name}
          </p>
        </div>
        <StatusBadge status={booking.status} />
      </div>

      {notice ? (
        <div className="mt-4">
          <Alert tone="success">{notice}</Alert>
        </div>
      ) : null}

      <div className="mt-6 grid gap-6 lg:grid-cols-[1fr_320px]">
        <div className="space-y-6">
          <section className="card p-5">
            <h2 className="font-bold text-brand-900">Booking details</h2>
            <dl className="mt-4 grid grid-cols-1 gap-x-6 gap-y-3 text-sm sm:grid-cols-2">
              <div>
                <dt className="text-xs uppercase tracking-wide text-brand-400">Technician</dt>
                <dd className="font-medium text-brand-800">{booking.technician_name}</dd>
              </div>
              <div>
                <dt className="text-xs uppercase tracking-wide text-brand-400">Date</dt>
                <dd className="font-medium text-brand-800">
                  {formatDate(booking.booking_date)}
                </dd>
              </div>
              <div>
                <dt className="text-xs uppercase tracking-wide text-brand-400">Time slot</dt>
                <dd className="font-medium text-brand-800">{SLOT_LABELS[booking.slot]}</dd>
              </div>
              <div>
                <dt className="text-xs uppercase tracking-wide text-brand-400">Area</dt>
                <dd className="font-medium text-brand-800">{booking.area_name ?? '—'}</dd>
              </div>
              <div>
                <dt className="text-xs uppercase tracking-wide text-brand-400">Service price</dt>
                <dd className="font-medium text-brand-800">
                  {formatMoney(booking.service_price_snapshot)}
                </dd>
              </div>
              <div>
                <dt className="text-xs uppercase tracking-wide text-brand-400">Visit charge</dt>
                <dd className="font-medium text-brand-800">
                  {formatMoney(booking.visit_charge_snapshot)}
                </dd>
              </div>
              <div className="sm:col-span-2">
                <dt className="text-xs uppercase tracking-wide text-brand-400">Total estimate</dt>
                <dd className="text-lg font-bold text-brand-900">
                  {formatMoney(booking.estimated_total)}
                </dd>
                <p className="text-xs text-brand-400">
                  Prices are snapshots taken when the booking was created.
                </p>
              </div>
            </dl>

            {booking.customer_note ? (
              <div className="mt-4 border-t border-line pt-4">
                <p className="text-xs uppercase tracking-wide text-brand-400">Your note</p>
                <p className="mt-1 text-sm text-brand-700">{booking.customer_note}</p>
              </div>
            ) : null}
          </section>

          <section className="card p-5">
            <h2 className="font-bold text-brand-900">Status history</h2>
            <div className="mt-4">
              <BookingStatusTimeline history={booking.history} />
            </div>
          </section>
        </div>

        <div className="space-y-6">
          <section className="card p-5">
            <h2 className="font-bold text-brand-900">Contact</h2>
            {booking.technician_phone ? (
              <div className="mt-3 space-y-2 text-sm">
                <p className="text-brand-800">
                  Phone: <span className="font-semibold">{booking.technician_phone}</span>
                </p>
                {booking.technician_landmark ? (
                  <p className="text-brand-800">
                    Address hint: <span className="font-semibold">{booking.technician_landmark}</span>
                  </p>
                ) : null}
              </div>
            ) : (
              <p className="mt-3 rounded-2xl bg-accent-soft px-3.5 py-2.5 text-xs leading-5 text-[#8a3608]">
                The technician's phone number and address appear here once the booking is
                accepted.
              </p>
            )}

            {booking.status === 'pending' ? (
              <p className="mt-4 rounded-2xl bg-brand-100/70 px-3.5 py-2.5 text-xs leading-5 text-brand-700">
                The technician must answer by{' '}
                <span className="font-semibold">{formatDateTime(booking.expires_at)}</span>.
                After that the request expires and the slot is released.
              </p>
            ) : null}
          </section>

          {canCancel ? (
            <CancelCard
              bookingId={booking.booking_id}
              onDone={(message) => {
                setNotice(message)
                void loadBooking()
              }}
            />
          ) : null}

          {canReview ? (
            <ReviewCard
              bookingId={booking.booking_id}
              onDone={(message) => {
                setNotice(message)
                void loadBooking()
              }}
            />
          ) : null}

          {booking.review_id ? (
            <div className="card p-5 text-sm text-brand-600">
              You have already reviewed this booking. Reviews cannot be changed.
            </div>
          ) : null}

          <section className="card p-5 text-xs text-brand-500">
            <p>
              <span className="font-semibold text-brand-700">Created</span>{' '}
              {formatDateTime(booking.created_at)}
            </p>
            {booking.responded_at ? (
              <p className="mt-1">
                <span className="font-semibold text-brand-700">Answered</span>{' '}
                {formatDateTime(booking.responded_at)}
              </p>
            ) : null}
            {booking.started_at ? (
              <p className="mt-1">
                <span className="font-semibold text-brand-700">Started</span>{' '}
                {formatDateTime(booking.started_at)}
              </p>
            ) : null}
            {booking.completed_at ? (
              <p className="mt-1">
                <span className="font-semibold text-brand-700">Completed</span>{' '}
                {formatDateTime(booking.completed_at)}
              </p>
            ) : null}
            {booking.cancelled_at ? (
              <p className="mt-1">
                <span className="font-semibold text-brand-700">Cancelled</span>{' '}
                {formatDateTime(booking.cancelled_at)} by {titleCase(booking.cancelled_by ?? '')}
                {booking.cancellation_reason ? ` — ${booking.cancellation_reason}` : null}
              </p>
            ) : null}
          </section>

          <button type="button" className="btn-ghost w-full" onClick={() => navigate('/dashboard')}>
            Back to my bookings
          </button>
        </div>
      </div>
    </div>
  )
}

function CancelCard({
  bookingId,
  onDone,
}: {
  bookingId: number
  onDone: (message: string) => void
}) {
  const [reason, setReason] = useState('')
  const [pending, setPending] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function handleCancel() {
    setPending(true)
    setError(null)
    try {
      await bookingsApi.cancel(bookingId, reason)
      onDone('The booking has been cancelled.')
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Could not cancel the booking.')
    } finally {
      setPending(false)
    }
  }

  return (
    <section className="card border-red-200 p-5">
      <h2 className="font-bold text-brand-900">Cancel this booking</h2>
      <p className="mt-1 text-xs text-brand-500">
        A pending or accepted booking can be cancelled. The slot is released for someone
        else.
      </p>

      {error ? (
        <div className="mt-3">
          <Alert tone="error">{error}</Alert>
        </div>
      ) : null}

      <textarea
        className="input mt-3 resize-y"
        rows={2}
        maxLength={500}
        value={reason}
        placeholder="Reason (optional)"
        aria-label="Cancellation reason"
        onChange={(event) => setReason(event.target.value)}
      />
      <button type="button" className="btn-danger mt-3 w-full" onClick={handleCancel} disabled={pending}>
        {pending ? <InlineSpinner /> : null}
        {pending ? 'Cancelling…' : 'Cancel booking'}
      </button>
    </section>
  )
}

function ReviewCard({
  bookingId,
  onDone,
}: {
  bookingId: number
  onDone: (message: string) => void
}) {
  const [rating, setRating] = useState(0)
  const [comment, setComment] = useState('')
  const [pending, setPending] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function handleSubmit(event: FormEvent) {
    event.preventDefault()
    if (!rating) {
      setError('Please pick a rating between 1 and 5.')
      return
    }
    setPending(true)
    setError(null)
    try {
      await bookingsApi.review(bookingId, { rating, comment })
      onDone('Thanks — your review has been published.')
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Could not save the review.')
    } finally {
      setPending(false)
    }
  }

  return (
    <section className="card border-[#efcba7] bg-peach/30 p-5">
      <h2 className="text-lg font-bold">Rate this job</h2>
      <p className="mt-1.5 text-xs leading-5 text-brand-500">
        The work is completed — leave a rating so other customers know what to expect.
      </p>

      {error ? (
        <div className="mt-3">
          <Alert tone="error">{error}</Alert>
        </div>
      ) : null}

      <form onSubmit={handleSubmit} className="mt-3 space-y-3" noValidate>
        <RatingInput value={rating} onChange={setRating} />
        <textarea
          className="input resize-y"
          rows={3}
          maxLength={2000}
          value={comment}
          placeholder="How did it go? (optional)"
          aria-label="Review comment"
          onChange={(event) => setComment(event.target.value)}
        />
        <button type="submit" className="btn-primary w-full" disabled={pending}>
          {pending ? <InlineSpinner /> : null}
          {pending ? 'Publishing…' : 'Publish review'}
        </button>
      </form>
    </section>
  )
}
