import {
  ArrowRight,
  CalendarDays,
  CheckCircle2,
  Inbox,
  Star,
} from 'lucide-react'
import { useEffect, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { Alert } from '../../../components/ui/Alert'
import {
  CorbelBackdrop,
  CorbelDonut,
  CorbelGauge,
  CorbelHeatmap,
  CorbelMetric,
  CorbelMiniBars,
  CorbelMiniRing,
  CorbelPanel,
  CorbelPill,
  CorbelSegmented,
  CorbelSpark,
  CorbelTrendBars,
  type CorbelSlice,
} from '../../../components/ui/corbel-dashboard'
import { EmptyState } from '../../../components/ui/EmptyState'
import { Pagination } from '../../../components/ui/Pagination'
import { Spinner } from '../../../components/ui/Spinner'
import { StatusBadge } from '../../../components/ui/StatusBadge'
import { RatingStars } from '../../reviews/components/RatingStars'
import { ApiError } from '../../../lib/api'
import { toLocalDate, weeklyBuckets } from '../../../lib/analytics'
import { CORBEL_COLORS } from '../../../lib/corbel'
import { formatDate, formatDateTime, formatMoney, titleCase } from '../../../lib/format'
import type { BookingStatus, Paginated } from '../../../types/common'
import { technicianApi } from '../api'
import { ApprovalNotice } from '../components/ApprovalNotice'
import type { ScheduleEntry, TechnicianBookingItem, TechnicianStats } from '../types'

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

const DASHBOARD_RANGES = [
  { id: '4', label: '4 wk' },
  { id: '8', label: '8 wk' },
  { id: '12', label: '12 wk' },
]

const JOB_STATUSES: BookingStatus[] = [
  'pending',
  'accepted',
  'in_progress',
  'completed',
  'rejected',
  'cancelled',
  'expired',
]
const JOB_STATUS_COLORS: Record<BookingStatus, string> = {
  pending: CORBEL_COLORS.accent,
  accepted: CORBEL_COLORS.sky,
  in_progress: CORBEL_COLORS.slate,
  completed: '#5c9678',
  rejected: CORBEL_COLORS.peach,
  cancelled: CORBEL_COLORS.muted,
  expired: '#ded8d1',
}
const SLOT_ROWS = ['Morning', 'Noon', 'Evening', 'Night']
const DAY_COLS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']
const SLOT_INDEX: Record<string, number> = { morning: 0, noon: 1, evening: 2, night: 3 }

/** 4 slots × 7 days: 1 where the technician is available. */
function scheduleHeatmap(schedule: ScheduleEntry[]): number[][] {
  const grid = SLOT_ROWS.map(() => DAY_COLS.map(() => 0))
  for (const entry of schedule) {
    if (!entry.is_available) continue
    const row = SLOT_INDEX[entry.slot]
    const column = entry.day_of_week - 1
    if (row !== undefined && column >= 0 && column < 7) {
      const line = grid[row]
      if (line) line[column] = 1
    }
  }
  return grid
}

function jobStatusDonut(bookings: TechnicianBookingItem[]): CorbelSlice[] {
  return JOB_STATUSES.map((status) => ({
    label: titleCase(status),
    value: bookings.filter((booking) => booking.status === status).length,
    color: JOB_STATUS_COLORS[status],
  })).filter((slice) => slice.value > 0)
}

const SETUP_LINKS = [
  {
    to: '/technician/jobs',
    title: 'Jobs',
    body: 'Accept, reject, start and complete your jobs.',
  },
  {
    to: '/technician/services',
    title: 'Services and prices',
    body: 'Pick your categories and set the price of every service you offer.',
  },
  {
    to: '/technician/schedule',
    title: 'Weekly schedule',
    body: 'Tell customers when you are available.',
  },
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

export function TechnicianDashboardPage() {
  const [stats, setStats] = useState<TechnicianStats | null>(null)
  const [bookings, setBookings] = useState<TechnicianBookingItem[]>([])
  const [schedule, setSchedule] = useState<ScheduleEntry[]>([])
  const [range, setRange] = useState(8)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    let active = true
    Promise.all([
      technicianApi.stats(),
      technicianApi.bookings({ limit: 100 }),
      technicianApi.schedule().catch(() => null),
    ])
      .then(([statsResponse, bookingsResponse, scheduleResponse]) => {
        if (!active) return
        if (statsResponse.data) setStats(statsResponse.data.stats)
        if (bookingsResponse.data) setBookings(bookingsResponse.data.items)
        if (scheduleResponse?.data) setSchedule(scheduleResponse.data.schedule)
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

  const rating = stats?.average_rating ? Number(stats.average_rating) : 0
  const pendingRequests = stats?.pending_requests ?? 0
  const activeJobs = stats?.active_jobs ?? 0
  const completedJobs = stats?.completed_jobs ?? 0
  const totalJobs = pendingRequests + activeJobs + completedJobs
  const pendingList = bookings.filter((booking) => booking.status === 'pending').slice(0, 5)

  const workload = weeklyBuckets(bookings, range, (booking) => toLocalDate(booking.created_at))
  const completedWeeks = weeklyBuckets(
    bookings.filter((booking) => booking.status === 'completed'),
    range,
    (booking) => toLocalDate(booking.booking_date),
  )
  const activeWeeks = weeklyBuckets(
    bookings.filter(
      (booking) => booking.status === 'accepted' || booking.status === 'in_progress',
    ),
    4,
    (booking) => toLocalDate(booking.created_at),
  )
  const availability = scheduleHeatmap(schedule)
  const availableSlots = schedule.filter((entry) => entry.is_available).length
  const donut = jobStatusDonut(bookings)
  const pendingShare = totalJobs > 0 ? pendingRequests / totalJobs : 0

  return (
    <div className="page relative max-w-[1100px]">
      <CorbelBackdrop />

      <div className="flex flex-wrap items-end justify-between gap-x-6 gap-y-4">
        <div className="min-w-0">
          <p className="eyebrow">Technician</p>
          <h1 className="page-heading mt-2">Your workbench</h1>
          <p className="mt-3 max-w-xl text-sm leading-6 text-muted">
            Answer new requests, move jobs forward, and keep your prices and availability current.
          </p>
          <div className="mt-3 flex flex-wrap items-center gap-2">
            <CorbelPill tone={pendingRequests > 0 ? 'warn' : 'up'}>
              <Inbox size={12} className="mr-1" aria-hidden="true" />
              {pendingRequests} pending
            </CorbelPill>
            <CorbelPill tone="neutral">{activeJobs} active</CorbelPill>
            <CorbelPill tone="neutral">
              <Star size={12} className="mr-1" aria-hidden="true" />
              {rating > 0 ? rating.toFixed(1) : '—'} / 5
            </CorbelPill>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <CorbelSegmented
            small
            label="Chart range"
            items={DASHBOARD_RANGES}
            value={String(range)}
            onChange={(value) => setRange(Number(value))}
          />
          <Link to="/technician/jobs" className="btn-primary min-h-9 px-4 py-1.5 text-xs">
            Open job board <ArrowRight size={14} aria-hidden="true" />
          </Link>
        </div>
      </div>

      <ApprovalNotice />

      {error ? (
        <div className="mt-4">
          <Alert tone="error">{error}</Alert>
        </div>
      ) : null}

      {stats ? (
        <>
          <section aria-label="Key figures" className="mt-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <CorbelMetric
              label="Pending requests"
              value={pendingRequests}
              tone="peach"
              tip="Bookings waiting for you to accept or reject. They expire if you take too long."
              hint={`${Math.round(pendingShare * 100)}% of your open work`}
              visual={
                <CorbelMiniRing
                  share={pendingShare}
                  color={CORBEL_COLORS.accent}
                />
              }
              footer={
                <Link
                  to="/technician/jobs?status=pending"
                  className="inline-flex items-center gap-1 hover:text-ink"
                >
                  Answer requests <ArrowRight size={13} aria-hidden="true" />
                </Link>
              }
              delay={0}
            />

            <CorbelMetric
              label="Active jobs"
              value={activeJobs}
              tone="sky"
              tip="Jobs you accepted that are not finished yet."
              hint="Accepted or in progress right now"
              visual={
                <CorbelMiniBars values={activeWeeks.map((bucket) => bucket.value)} />
              }
              footer={
                <Link
                  to="/technician/jobs?status=accepted"
                  className="inline-flex items-center gap-1 hover:text-ink"
                >
                  Open job board <ArrowRight size={13} aria-hidden="true" />
                </Link>
              }
              delay={1}
            />

            <CorbelMetric
              label="Completed jobs"
              value={completedJobs}
              tone="sage"
              tip="Jobs marked as complete, all time. The sparkline follows your finished jobs by service week."
              hint="Lifetime work delivered"
              visual={
                <CorbelSpark
                  values={completedWeeks.map((bucket) => bucket.value)}
                  stroke="#2f7d5c"
                  fill="rgba(47,125,92,0.14)"
                />
              }
              footer={
                <Link
                  to="/technician/jobs?status=completed"
                  className="inline-flex items-center gap-1 hover:text-ink"
                >
                  See completed <ArrowRight size={13} aria-hidden="true" />
                </Link>
              }
              delay={2}
            />

            <CorbelMetric
              label="Customer rating"
              value={rating}
              format={(value) => (rating > 0 ? value.toFixed(1) : '—')}
              tone="paper"
              tip="The average of every review a customer left for a completed job."
              hint={`${stats.review_count} review${stats.review_count === 1 ? '' : 's'} on your work`}
              visual={
                <CorbelMiniRing
                  share={rating / 5}
                  color={rating >= 4 ? '#2f7d5c' : CORBEL_COLORS.accent}
                />
              }
              footer={
                <span className="inline-flex items-center gap-1.5">
                  <RatingStars
                    rating={stats.average_rating}
                    reviewCount={stats.review_count}
                    size="sm"
                  />
                </span>
              }
              delay={3}
            />
          </section>

          <div className="mt-4 grid gap-4 xl:grid-cols-12">
            <section
              aria-label="Customer score"
              className="relative flex flex-col overflow-hidden rounded-[22px] bg-ink p-5 text-white shadow-[0_24px_48px_-30px_rgba(11,11,11,0.55)] xl:col-span-4"
            >
              <div
                className="pointer-events-none absolute inset-0"
                style={{
                  background:
                    'radial-gradient(110% 130% at 100% 0%, rgba(201,228,234,0.26), transparent 55%), radial-gradient(80% 90% at 0% 100%, rgba(255,90,10,0.18), transparent 60%)',
                }}
                aria-hidden="true"
              />
              <header className="relative flex items-center gap-1.5">
                <h2 className="text-[15px] font-semibold">Customer score</h2>
                <span
                  className="inline-grid place-items-center rounded-full text-white/50"
                  title="Your average review rating out of five."
                >
                  <Star size={14} aria-hidden="true" />
                </span>
              </header>
              <div className="relative mt-2">
                <CorbelGauge
                  dark
                  score={(rating / 5) * 100}
                  format={(fraction) => (rating > 0 ? (fraction * 5).toFixed(1) : '—')}
                  sub={rating > 0 ? 'out of 5' : 'no reviews yet'}
                />
              </div>
              <h3 className="relative mt-4 text-sm font-semibold">
                {rating >= 4.5
                  ? 'Customers love the work'
                  : rating >= 4
                    ? 'A strong, steady score'
                    : rating > 0
                      ? 'Room to win a few more stars'
                      : 'Your first review is waiting'}
              </h3>
              <p className="relative mt-1 text-[12.5px] leading-5 text-white/65">
                {stats.review_count > 0
                  ? `${stats.review_count} customer review${
                      stats.review_count === 1 ? '' : 's'
                    } across ${completedJobs} completed job${completedJobs === 1 ? '' : 's'}.`
                  : 'Complete a job and the customer can rate it; your score appears here.'}
              </p>
              <div className="relative mt-4 grid grid-cols-3 gap-2 border-t border-white/10 pt-3.5 text-center">
                <div>
                  <b className="block font-display text-[15px] font-extrabold">{completedJobs}</b>
                  <span className="text-[10.5px] text-white/50">completed</span>
                </div>
                <div>
                  <b className="block font-display text-[15px] font-extrabold">
                    {stats.review_count}
                  </b>
                  <span className="text-[10.5px] text-white/50">reviews</span>
                </div>
                <div>
                  <b className="block font-display text-[15px] font-extrabold">
                    {availableSlots}
                  </b>
                  <span className="text-[10.5px] text-white/50">open slots</span>
                </div>
              </div>
              <Link
                to="/technician/jobs?status=completed"
                className="relative mt-auto inline-flex items-center gap-1.5 self-start pt-4 text-[12.5px] font-semibold text-white/80 transition hover:text-white"
              >
                View completed jobs <ArrowRight size={14} aria-hidden="true" />
              </Link>
            </section>

            <CorbelPanel label="Your workload over time" className="xl:col-span-8">
              <header className="mb-5 flex flex-wrap items-start justify-between gap-2">
                <div>
                  <h2 className="text-[15px] font-semibold text-ink">Your workload over time</h2>
                  <p className="mt-0.5 text-[12.5px] text-ink/50">
                    Requests placed in the last {range} weeks ·{' '}
                    {workload.reduce((sum, week) => sum + week.value, 0)} jobs
                  </p>
                </div>
                <CorbelPill tone="neutral">
                  <CalendarDays size={12} className="mr-1" aria-hidden="true" />
                  Weekly
                </CorbelPill>
              </header>
              {bookings.length > 0 ? (
                <CorbelTrendBars
                  data={workload.map((week) => ({
                    label: week.label,
                    value: week.value,
                    detail: 'placed',
                  }))}
                  height={236}
                />
              ) : (
                <div className="grid h-[236px] place-items-center rounded-2xl bg-ink/[0.03] text-sm text-ink/45">
                  No jobs recorded yet — new requests will show up here.
                </div>
              )}
            </CorbelPanel>
          </div>

          <div className="mt-4 grid gap-4 xl:grid-cols-12">
            <CorbelPanel label="Jobs by status" className="xl:col-span-5">
              <header className="mb-4 flex items-center justify-between gap-2">
                <div>
                  <h2 className="text-[15px] font-semibold text-ink">Jobs by status</h2>
                  <p className="mt-0.5 text-[12.5px] text-ink/50">
                    Your last {bookings.length} jobs
                  </p>
                </div>
                <Inbox size={17} className="text-ink/30" aria-hidden="true" />
              </header>
              {donut.length > 0 ? (
                <CorbelDonut data={donut} centerLabel="jobs in total" />
              ) : (
                <div className="grid h-56 place-items-center text-sm text-ink/45">
                  No jobs yet.
                </div>
              )}
            </CorbelPanel>

            <CorbelPanel label="Weekly availability" className="xl:col-span-7">
              <header className="mb-4 flex flex-wrap items-start justify-between gap-2">
                <div>
                  <h2 className="text-[15px] font-semibold text-ink">Weekly availability</h2>
                  <p className="mt-0.5 text-[12.5px] text-ink/50">
                    Green means customers can book you in that slot
                  </p>
                </div>
                <CorbelPill tone="neutral">{availableSlots} open slots</CorbelPill>
              </header>
              {schedule.length > 0 ? (
                <CorbelHeatmap
                  data={availability}
                  rows={SLOT_ROWS}
                  cols={DAY_COLS}
                  scale="sage"
                  max={1}
                />
              ) : (
                <div className="grid h-48 place-items-center rounded-2xl bg-ink/[0.03] text-center text-sm text-ink/45">
                  <span>
                    No weekly schedule yet.{' '}
                    <Link to="/technician/schedule" className="font-semibold text-accent">
                      Set your availability
                    </Link>
                    .
                  </span>
                </div>
              )}
            </CorbelPanel>
          </div>
        </>
      ) : null}

      <CorbelPanel label="Incoming requests" className="mt-8">
        <header className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="eyebrow">Requests</p>
            <h2 className="mt-1.5 text-2xl">Incoming requests</h2>
          </div>
          <Link
            to="/technician/jobs?status=pending"
            className="btn-secondary min-h-9 px-4 py-1.5 text-xs"
          >
            See all pending
          </Link>
        </header>

        {pendingList.length === 0 ? (
          <div className="mt-4 flex items-center gap-3 rounded-2xl bg-sage/45 p-4 text-sm text-ink/65">
            <span className="grid h-9 w-9 place-items-center rounded-full bg-white/70 text-[#31552b]">
              <CheckCircle2 size={18} strokeWidth={1.8} aria-hidden="true" />
            </span>
            No pending requests right now.
          </div>
        ) : (
          <ul className="mt-4 grid gap-2.5">
            {pendingList.map((booking, index) => (
              <li
                key={booking.booking_id}
                className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-line/70 bg-white/60 p-3.5 transition hover:bg-white"
              >
                <div className="flex min-w-0 items-center gap-3">
                  <span
                    className="grid h-10 w-10 shrink-0 place-items-center rounded-full text-sm font-bold text-ink/80"
                    style={{
                      background: ['#fbddbf', '#c9e4ea', '#d5e6cf', '#f6b4a3'][index % 4],
                    }}
                    aria-hidden="true"
                  >
                    {booking.customer_name.charAt(0).toUpperCase()}
                  </span>
                  <div className="min-w-0">
                    <p className="truncate font-semibold text-ink">{booking.service_name}</p>
                    <p className="truncate text-xs text-ink/50">
                      {booking.customer_name} · {formatDate(booking.booking_date)} ·{' '}
                      {titleCase(booking.slot)}
                    </p>
                  </div>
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
      </CorbelPanel>

      <section className="mt-8">
        <p className="eyebrow">Manage</p>
        <h2 className="mt-2 text-2xl">Your setup</h2>
        <div className="mt-4 grid gap-3 sm:grid-cols-3">
          {SETUP_LINKS.map((link) => (
            <Link
              key={link.to}
              to={link.to}
              className="group relative flex flex-col justify-between gap-6 overflow-hidden rounded-[22px] border border-white/70 bg-white/70 p-5 shadow-[inset_0_1px_0_rgba(255,255,255,0.8),0_24px_48px_-34px_rgba(28,60,82,0.28)] transition duration-300 hover:-translate-y-0.5 hover:bg-white"
            >
              <div>
                <p className="text-lg font-bold tracking-[-0.02em]">{link.title}</p>
                <p className="mt-2 text-sm leading-6 text-muted">{link.body}</p>
              </div>
              <span className="grid h-9 w-9 place-items-center rounded-full border border-line text-ink transition group-hover:border-ink group-hover:bg-ink group-hover:text-white">
                <ArrowRight size={16} strokeWidth={1.8} aria-hidden="true" />
              </span>
            </Link>
          ))}
        </div>
      </section>

      <section className="mt-8 flex flex-wrap items-center gap-x-3 gap-y-2 text-xs text-ink/45">
        <CalendarDays size={14} strokeWidth={1.8} aria-hidden="true" />
        All times are Nepal time (Asia/Kathmandu).
        <Link
          to="/technician/profile"
          className="font-semibold text-ink/60 underline decoration-line underline-offset-4 hover:text-ink"
        >
          Edit your profile — bio and visit charge
        </Link>
      </section>
    </div>
  )
}
