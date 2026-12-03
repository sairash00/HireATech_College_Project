import { useEffect, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { Alert } from '../../../components/ui/Alert'
import { EmptyState } from '../../../components/ui/EmptyState'
import { Pagination } from '../../../components/ui/Pagination'
import { Spinner } from '../../../components/ui/Spinner'
import { StatusBadge } from '../../../components/ui/StatusBadge'
import { RatingStars } from '../../reviews/components/RatingStars'
import { ApiError } from '../../../lib/api'
import { formatDate, formatDateTime, formatMoney, titleCase } from '../../../lib/format'
import type { BookingStatus, Paginated } from '../../../types/common'
import { technicianApi } from '../api'
import { ApprovalNotice } from '../components/ApprovalNotice'
import type { TechnicianBookingItem, TechnicianStats } from '../types'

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

export function TechnicianJobsPage() {
  const [searchParams, setSearchParams] = useSearchParams()
  const status = (searchParams.get('status') ?? '') as BookingStatus | ''
  const page = Math.max(1, Number(searchParams.get('page') ?? '1') || 1)

  const [result, setResult] = useState<Paginated<TechnicianBookingItem> | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [busyId, setBusyId] = useState<number | null>(null)

  async function loadBookings() {
    setLoading(true)
    setError(null)
    try {
      const { data } = await technicianApi.bookings({
        page,
        ...(status ? { status } : {}),
      })
      setResult(data)
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Could not load your jobs.')
      setResult(null)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    void loadBookings()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [status, page])

  function setStatusFilter(next: BookingStatus | '') {
    const params = new URLSearchParams(searchParams)
    if (next) params.set('status', next)
    else params.delete('status')
    params.delete('page')
    setSearchParams(params)
  }

  function changePage(nextPage: number) {
    const params = new URLSearchParams(searchParams)
    params.set('page', String(nextPage))
    setSearchParams(params)
  }

  /** Runs one of the booking actions and reloads the list. */
  async function runAction(
    bookingId: number,
    action: 'accept' | 'reject' | 'start' | 'complete' | 'cancel',
  ) {
    setBusyId(bookingId)
    setError(null)
    try {
      if (action === 'cancel') {
        await technicianApi.cancel(bookingId, 'Cancelled by the technician')
      } else if (action === 'accept' || action === 'reject') {
        await technicianApi.respond(bookingId, action)
      } else {
        await technicianApi.updateStatus(bookingId, action)
      }
      await loadBookings()
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'That action could not be completed.')
    } finally {
      setBusyId(null)
    }
  }

  return (
    <div className="mx-auto w-full max-w-5xl px-4 py-8">
      <h1 className="text-3xl font-extrabold">Jobs</h1>
      <p className="mt-1 text-sm text-brand-600">
        Answer the incoming requests and move the accepted jobs through their steps.
      </p>

      <ApprovalNotice />

      <div className="mt-6 flex flex-wrap gap-2">
        {FILTERS.map((filter) => (
          <button
            key={filter.value || 'all'}
            type="button"
            onClick={() => setStatusFilter(filter.value)}
            className={
              status === filter.value
                ? 'btn-primary px-3 py-1.5 text-xs'
                : 'btn-secondary px-3 py-1.5 text-xs'
            }
          >
            {filter.label}
          </button>
        ))}
      </div>

      {error ? (
        <div className="mt-4">
          <Alert tone="error">{error}</Alert>
        </div>
      ) : null}

      <div className="mt-6">
        {loading ? (
          <Spinner label="Loading your jobs…" />
        ) : !result || result.items.length === 0 ? (
          <EmptyState
            title={status ? `No ${status.replace('_', ' ')} jobs` : 'No jobs yet'}
            description={
              status
                ? 'Try another status filter.'
                : 'When a customer books one of your services, the request shows up here.'
            }
          />
        ) : (
          <>
            <div className="grid gap-4">
              {result.items.map((booking) => (
                <JobCard
                  key={booking.booking_id}
                  booking={booking}
                  busy={busyId === booking.booking_id}
                  onAction={runAction}
                />
              ))}
            </div>
            <div className="mt-8">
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

function JobCard({
  booking,
  busy,
  onAction,
}: {
  booking: TechnicianBookingItem
  busy: boolean
  onAction: (
    bookingId: number,
    action: 'accept' | 'reject' | 'start' | 'complete' | 'cancel',
  ) => void
}) {
  return (
    <article className="card p-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="font-bold text-brand-950">{booking.service_name}</h2>
          <p className="text-sm text-brand-500">
            {booking.category_name} · booking #{booking.booking_id}
          </p>
        </div>
        <StatusBadge status={booking.status} />
      </div>

      <dl className="mt-4 grid grid-cols-2 gap-x-4 gap-y-2 text-sm sm:grid-cols-4">
        <div>
          <dt className="text-xs uppercase tracking-wide text-brand-400">Customer</dt>
          <dd className="font-medium text-brand-800">{booking.customer_name}</dd>
        </div>
        <div>
          <dt className="text-xs uppercase tracking-wide text-brand-400">Date</dt>
          <dd className="font-medium text-brand-800">{formatDate(booking.booking_date)}</dd>
        </div>
        <div>
          <dt className="text-xs uppercase tracking-wide text-brand-400">Slot</dt>
          <dd className="font-medium text-brand-800">{titleCase(booking.slot)}</dd>
        </div>
        <div>
          <dt className="text-xs uppercase tracking-wide text-brand-400">Estimate</dt>
          <dd className="font-semibold text-brand-900">{formatMoney(booking.estimated_total)}</dd>
        </div>
      </dl>

      {booking.customer_note ? (
        <p className="mt-3 rounded-md bg-brand-50 px-3 py-2 text-sm text-brand-700">
          <span className="font-semibold">Customer note:</span> {booking.customer_note}
        </p>
      ) : null}

      {booking.customer_phone ? (
        <p className="mt-3 rounded-md bg-emerald-50 px-3 py-2 text-sm text-emerald-800">
          Customer contact: <span className="font-semibold">{booking.customer_phone}</span>
          {booking.customer_landmark ? ` · ${booking.customer_landmark}` : null}
        </p>
      ) : booking.status === 'pending' ? (
        <p className="mt-3 rounded-md bg-amber-50 px-3 py-2 text-xs text-amber-800">
          The phone number and address appear here once you accept the request.
        </p>
      ) : null}

      {booking.cancelled_by ? (
        <p className="mt-3 rounded-md bg-slate-50 px-3 py-2 text-xs text-slate-600">
          Closed by {booking.cancelled_by}
          {booking.cancellation_reason ? ` — ${booking.cancellation_reason}` : null}
        </p>
      ) : null}

      <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-brand-100 pt-3">
        {booking.status === 'pending' ? (
          <>
            <button
              type="button"
              className="btn-primary px-3 py-1.5 text-xs"
              disabled={busy}
              onClick={() => onAction(booking.booking_id, 'accept')}
            >
              Accept
            </button>
            <button
              type="button"
              className="btn-secondary px-3 py-1.5 text-xs"
              disabled={busy}
              onClick={() => onAction(booking.booking_id, 'reject')}
            >
              Reject
            </button>
            <span className="text-xs text-brand-500">
              Answer by {formatDateTime(booking.expires_at)}
            </span>
          </>
        ) : null}

        {booking.status === 'accepted' ? (
          <>
            <button
              type="button"
              className="btn-primary px-3 py-1.5 text-xs"
              disabled={busy}
              onClick={() => onAction(booking.booking_id, 'start')}
            >
              Start the job
            </button>
            <button
              type="button"
              className="btn-danger px-3 py-1.5 text-xs"
              disabled={busy}
              onClick={() => onAction(booking.booking_id, 'cancel')}
            >
              Cancel
            </button>
          </>
        ) : null}

        {booking.status === 'in_progress' ? (
          <button
            type="button"
            className="btn-primary px-3 py-1.5 text-xs"
            disabled={busy}
            onClick={() => onAction(booking.booking_id, 'complete')}
          >
            Mark as completed
          </button>
        ) : null}

        {booking.status === 'completed' ? (
          booking.review_id ? (
            <span className="text-xs text-brand-500">The customer already reviewed this job.</span>
          ) : (
            <span className="text-xs text-brand-500">
              Waiting for the customer's review.
            </span>
          )
        ) : null}
      </div>
    </article>
  )
}

/** The small stats strip on the technician dashboard. */
export function TechnicianStatsBar({ stats }: { stats: TechnicianStats }) {
  return (
    <div className="grid gap-4 sm:grid-cols-4">
      <div className="card p-4">
        <p className="text-xs uppercase tracking-wide text-brand-400">Pending requests</p>
        <p className="mt-1 text-2xl font-bold text-brand-900">{stats.pending_requests}</p>
      </div>
      <div className="card p-4">
        <p className="text-xs uppercase tracking-wide text-brand-400">Active jobs</p>
        <p className="mt-1 text-2xl font-bold text-brand-900">{stats.active_jobs}</p>
      </div>
      <div className="card p-4">
        <p className="text-xs uppercase tracking-wide text-brand-400">Completed jobs</p>
        <p className="mt-1 text-2xl font-bold text-brand-900">{stats.completed_jobs}</p>
      </div>
      <div className="card p-4">
        <p className="text-xs uppercase tracking-wide text-brand-400">Rating</p>
        <div className="mt-1">
          <RatingStars rating={stats.average_rating} reviewCount={stats.review_count} size="sm" />
        </div>
      </div>
    </div>
  )
}

export function TechnicianDashboardPage() {
  const [stats, setStats] = useState<TechnicianStats | null>(null)
  const [pending, setPending] = useState<TechnicianBookingItem[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    let active = true
    setLoading(true)
    Promise.all([technicianApi.stats(), technicianApi.bookings({ status: 'pending', limit: 5 })])
      .then(([statsResponse, bookingsResponse]) => {
        if (!active) return
        if (statsResponse.data) setStats(statsResponse.data.stats)
        if (bookingsResponse.data) setPending(bookingsResponse.data.items)
      })
      .catch((err) => {
        if (active) {
          setError(err instanceof ApiError ? err.message : 'Could not load your dashboard.')
        }
      })
      .finally(() => {
        if (active) setLoading(false)
      })
    return () => {
      active = false
    }
  }, [])

  if (loading) return <Spinner label="Loading your dashboard…" />

  return (
    <div className="mx-auto w-full max-w-5xl px-4 py-8">
      <h1 className="text-3xl font-extrabold">Technician dashboard</h1>
      <p className="mt-1 text-sm text-brand-600">
        Your requests, jobs, prices and weekly availability.
      </p>

      <ApprovalNotice />

      {error ? (
        <div className="mt-4">
          <Alert tone="error">{error}</Alert>
        </div>
      ) : null}

      {stats ? (
        <div className="mt-6">
          <TechnicianStatsBar stats={stats} />
        </div>
      ) : null}

      <section className="mt-8">
        <div className="flex items-center justify-between">
          <h2 className="text-xl font-bold">Incoming requests</h2>
          <Link to="/technician/jobs?status=pending" className="text-sm font-medium text-brand-700 hover:underline">
            See all
          </Link>
        </div>

        {pending.length === 0 ? (
          <div className="card mt-3 p-5 text-sm text-brand-500">
            No pending requests right now.
          </div>
        ) : (
          <ul className="mt-3 grid gap-3">
            {pending.map((booking) => (
              <li key={booking.booking_id} className="card p-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <p className="font-semibold text-brand-900">{booking.service_name}</p>
                    <p className="text-xs text-brand-500">
                      {booking.customer_name} · {formatDate(booking.booking_date)} ·{' '}
                      {titleCase(booking.slot)}
                    </p>
                  </div>
                  <Link
                    to="/technician/jobs?status=pending"
                    className="btn-secondary px-3 py-1.5 text-xs"
                  >
                    Answer
                  </Link>
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="mt-8">
        <h2 className="text-xl font-bold">Manage</h2>
        <div className="mt-3 grid gap-3 sm:grid-cols-3">
          <Link to="/technician/jobs" className="card p-4 hover:border-brand-300">
            <p className="font-semibold text-brand-900">Jobs</p>
            <p className="mt-1 text-sm text-brand-500">
              Accept, reject, start and complete your jobs.
            </p>
          </Link>
          <Link to="/technician/services" className="card p-4 hover:border-brand-300">
            <p className="font-semibold text-brand-900">Services and prices</p>
            <p className="mt-1 text-sm text-brand-500">
              Choose your categories and set the price of every service you offer.
            </p>
          </Link>
          <Link to="/technician/schedule" className="card p-4 hover:border-brand-300">
            <p className="font-semibold text-brand-900">Weekly schedule</p>
            <p className="mt-1 text-sm text-brand-500">
              Tell the customers when you are available.
            </p>
          </Link>
        </div>
      </section>

      <section className="mt-8">
        <Link to="/technician/profile" className="text-sm font-medium text-brand-700 hover:underline">
          Edit your profile (bio and visit charge) →
        </Link>
      </section>
    </div>
  )
}
