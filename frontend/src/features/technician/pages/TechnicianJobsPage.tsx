import { ArrowRight, CheckCircle2, Clock3, Inbox, Star, Wrench } from 'lucide-react'
import { useEffect, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { Alert } from '../../../components/ui/Alert'
import { EmptyState } from '../../../components/ui/EmptyState'
import { Pagination } from '../../../components/ui/Pagination'
import { Spinner } from '../../../components/ui/Spinner'
import { StatCard } from '../../../components/ui/StatCard'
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
    <div className="page max-w-5xl">
      <h1 className="page-heading">Jobs</h1>
      <p className="mt-3 max-w-2xl text-sm leading-6 text-muted">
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
                ? 'btn min-h-9 bg-ink px-3.5 py-1.5 text-xs text-white'
                : 'btn-secondary min-h-9 px-3.5 py-1.5 text-xs'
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
          <h2 className="text-xl font-bold tracking-[-0.02em] text-ink">{booking.service_name}</h2>
          <p className="text-sm text-brand-500">
            {booking.category_name} · booking #{booking.booking_id}
          </p>
        </div>
        <StatusBadge status={booking.status} />
      </div>

      <dl className="mt-4 grid grid-cols-2 gap-x-4 gap-y-2 text-sm sm:grid-cols-4">
        <div>
          <dt className="text-xs uppercase tracking-wide text-brand-400">Customer</dt>
          <dd className="font-medium text-ink">{booking.customer_name}</dd>
        </div>
        <div>
          <dt className="text-xs uppercase tracking-wide text-brand-400">Date</dt>
          <dd className="font-medium text-ink">{formatDate(booking.booking_date)}</dd>
        </div>
        <div>
          <dt className="text-xs uppercase tracking-wide text-brand-400">Slot</dt>
          <dd className="font-medium text-ink">{titleCase(booking.slot)}</dd>
        </div>
        <div>
          <dt className="text-xs uppercase tracking-wide text-brand-400">Estimate</dt>
          <dd className="font-semibold text-brand-900">{formatMoney(booking.estimated_total)}</dd>
        </div>
      </dl>

      {booking.customer_note ? (
        <p className="mt-3 rounded-2xl bg-brand-100/70 px-3.5 py-2.5 text-sm text-brand-700">
          <span className="font-semibold">Customer note:</span> {booking.customer_note}
        </p>
      ) : null}

      {booking.customer_phone ? (
        <p className="mt-3 rounded-2xl bg-sage/60 px-3.5 py-2.5 text-sm text-[#31552b]">
          Customer contact: <span className="font-semibold">{booking.customer_phone}</span>
          {booking.customer_landmark ? ` · ${booking.customer_landmark}` : null}
        </p>
      ) : booking.status === 'pending' ? (
        <p className="mt-3 rounded-2xl bg-accent-soft px-3.5 py-2.5 text-xs leading-5 text-[#8a3608]">
          The phone number and address appear here once you accept the request.
        </p>
      ) : null}

      {booking.cancelled_by ? (
        <p className="mt-3 rounded-2xl bg-brand-100 px-3.5 py-2.5 text-xs leading-5 text-brand-600">
          Closed by {booking.cancelled_by}
          {booking.cancellation_reason ? ` — ${booking.cancellation_reason}` : null}
        </p>
      ) : null}

      <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-line pt-4">
        {booking.status === 'pending' ? (
          <>
            <button
              type="button"
              className="btn-primary min-h-9 px-3.5 py-1.5 text-xs"
              disabled={busy}
              onClick={() => onAction(booking.booking_id, 'accept')}
            >
              Accept
            </button>
            <button
              type="button"
              className="btn-secondary min-h-9 px-3.5 py-1.5 text-xs"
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
              className="btn-primary min-h-9 px-3.5 py-1.5 text-xs"
              disabled={busy}
              onClick={() => onAction(booking.booking_id, 'start')}
            >
              Start the job
            </button>
            <button
              type="button"
              className="btn-danger min-h-9 px-3.5 py-1.5 text-xs"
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
            className="btn-primary min-h-9 px-3.5 py-1.5 text-xs"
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
  const rating = stats.average_rating ? Number(stats.average_rating) : null

  return (
    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
      <StatCard
        label="Pending requests"
        value={stats.pending_requests}
        icon={<Inbox size={17} strokeWidth={1.8} />}
        tint="bg-peach"
      />
      <StatCard
        label="Active jobs"
        value={stats.active_jobs}
        icon={<Wrench size={17} strokeWidth={1.8} />}
        tint="bg-sky"
      />
      <StatCard
        label="Completed jobs"
        value={stats.completed_jobs}
        icon={<CheckCircle2 size={17} strokeWidth={1.8} />}
        tint="bg-sage"
      />
      <StatCard
        label="Rating"
        value={rating !== null ? rating.toFixed(1) : 'New'}
        icon={<Star size={17} strokeWidth={1.8} />}
        tint="bg-peach"
        hint={<RatingStars rating={stats.average_rating} reviewCount={stats.review_count} size="sm" />}
      />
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
    <div className="page max-w-5xl">
      <p className="eyebrow">Technician</p>
      <h1 className="page-heading mt-2">Your workbench</h1>
      <p className="mt-3 max-w-xl text-sm leading-6 text-muted">
        Answer new requests, move jobs forward, and keep your prices and availability current.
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

      <section className="mt-10">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <p className="eyebrow">Requests</p>
            <h2 className="mt-2 text-2xl">Incoming requests</h2>
          </div>
          <Link
            to="/technician/jobs?status=pending"
            className="btn-secondary min-h-9 px-4 py-1.5 text-xs"
          >
            See all pending
          </Link>
        </div>

        {pending.length === 0 ? (
          <div className="card mt-4 flex items-center gap-3 p-5 text-sm text-muted">
            <span className="grid h-9 w-9 place-items-center rounded-full bg-sage text-[#31552b]">
              <Clock3 size={18} strokeWidth={1.8} />
            </span>
            No pending requests right now.
          </div>
        ) : (
          <ul className="mt-4 grid gap-3">
            {pending.map((booking) => (
              <li
                key={booking.booking_id}
                className="card flex flex-wrap items-center justify-between gap-3 p-4"
              >
                <div>
                  <p className="font-semibold text-ink">{booking.service_name}</p>
                  <p className="mt-0.5 text-xs text-brand-500">
                    {booking.customer_name} · {formatDate(booking.booking_date)} ·{' '}
                    {titleCase(booking.slot)}
                  </p>
                </div>
                <div className="flex items-center gap-3">
                  <span className="font-bold text-ink">
                    {formatMoney(booking.estimated_total)}
                  </span>
                  <Link
                    to="/technician/jobs?status=pending"
                    className="btn-primary min-h-9 px-4 py-1.5 text-xs"
                  >
                    Answer
                  </Link>
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="mt-10">
        <p className="eyebrow">Manage</p>
        <h2 className="mt-2 text-2xl">Your setup</h2>
        <div className="mt-4 grid gap-3 sm:grid-cols-3">
          <Link to="/technician/jobs" className="card card-hover group flex flex-col justify-between gap-6 p-5">
            <div>
              <p className="text-lg font-bold tracking-[-0.02em]">Jobs</p>
              <p className="mt-2 text-sm leading-6 text-muted">
                Accept, reject, start and complete your jobs.
              </p>
            </div>
            <span className="grid h-9 w-9 place-items-center rounded-full border border-line text-ink transition group-hover:border-ink group-hover:bg-ink group-hover:text-white">
              <ArrowRight size={16} strokeWidth={1.8} />
            </span>
          </Link>
          <Link
            to="/technician/services"
            className="card card-hover group flex flex-col justify-between gap-6 p-5"
          >
            <div>
              <p className="text-lg font-bold tracking-[-0.02em]">Services and prices</p>
              <p className="mt-2 text-sm leading-6 text-muted">
                Pick your categories and set the price of every service you offer.
              </p>
            </div>
            <span className="grid h-9 w-9 place-items-center rounded-full border border-line text-ink transition group-hover:border-ink group-hover:bg-ink group-hover:text-white">
              <ArrowRight size={16} strokeWidth={1.8} />
            </span>
          </Link>
          <Link
            to="/technician/schedule"
            className="card card-hover group flex flex-col justify-between gap-6 p-5"
          >
            <div>
              <p className="text-lg font-bold tracking-[-0.02em]">Weekly schedule</p>
              <p className="mt-2 text-sm leading-6 text-muted">
                Tell customers when you are available.
              </p>
            </div>
            <span className="grid h-9 w-9 place-items-center rounded-full border border-line text-ink transition group-hover:border-ink group-hover:bg-ink group-hover:text-white">
              <ArrowRight size={16} strokeWidth={1.8} />
            </span>
          </Link>
        </div>
      </section>

      <section className="mt-8">
        <Link to="/technician/profile" className="btn-secondary">
          Edit your profile — bio and visit charge
        </Link>
      </section>
    </div>
  )
}
