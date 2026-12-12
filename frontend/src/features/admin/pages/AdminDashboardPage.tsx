import {
  ArrowRight,
  ArrowUpRight,
  CalendarDays,
  CheckCircle2,
  Inbox,
  ShieldCheck,
  Star,
  Users,
  Wallet,
  Wrench,
} from 'lucide-react'
import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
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
import { Spinner } from '../../../components/ui/Spinner'
import { RatingStars } from '../../reviews/components/RatingStars'
import { ApiError } from '../../../lib/api'
import { toLocalDate, weeklyBuckets } from '../../../lib/analytics'
import { CORBEL_COLORS } from '../../../lib/corbel'
import { formatMoney, isoWeekdayOfDate, titleCase, toNumber } from '../../../lib/format'
import type { BookingStatus } from '../../../types/common'
import { adminApi } from '../api'
import type { AdminBooking, AdminStats, AdminTechnician } from '../types'

const USER_ROLES = ['customer', 'technician', 'admin'] as const
const APPROVAL_STATUSES = ['pending', 'approved', 'rejected', 'suspended'] as const
const BOOKING_STATUSES: BookingStatus[] = [
  'pending',
  'accepted',
  'in_progress',
  'completed',
  'rejected',
  'cancelled',
  'expired',
]
const BOOKING_STATUS_COLORS: Record<BookingStatus, string> = {
  pending: CORBEL_COLORS.accent,
  accepted: CORBEL_COLORS.sky,
  in_progress: CORBEL_COLORS.sky,
  completed: CORBEL_COLORS.sage,
  rejected: CORBEL_COLORS.peach,
  cancelled: CORBEL_COLORS.muted,
  expired: '#ded8d1',
}
const SLOT_ROWS = ['Morning', 'Noon', 'Evening', 'Night']
const DAY_COLS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']
const SLOT_INDEX: Record<string, number> = { morning: 0, noon: 1, evening: 2, night: 3 }

const MANAGE_LINKS = [
  { to: '/admin/users', title: 'Users', body: 'Search accounts and suspend or reactivate them.' },
  {
    to: '/admin/technicians',
    title: 'Technicians',
    body: 'Approve, reject or suspend a technician.',
  },
  {
    to: '/admin/categories',
    title: 'Categories',
    body: 'Create, rename and deactivate catalog categories.',
  },
  {
    to: '/admin/services',
    title: 'Services',
    body: 'Create, edit and deactivate predefined services.',
  },
]

const RANGE_ITEMS = [
  { id: '4', label: '4 wk' },
  { id: '8', label: '8 wk' },
  { id: '12', label: '12 wk' },
]

function statusDonut(stats: AdminStats): CorbelSlice[] {
  return BOOKING_STATUSES.map((status) => ({
    label: titleCase(status),
    value: stats.bookings_by_status[status] ?? 0,
    color: BOOKING_STATUS_COLORS[status],
  })).filter((slice) => slice.value > 0)
}

function bookingHeatmap(bookings: AdminBooking[]): number[][] {
  const grid = SLOT_ROWS.map(() => DAY_COLS.map(() => 0))
  for (const booking of bookings) {
    const weekday = isoWeekdayOfDate(booking.booking_date)
    const row = SLOT_INDEX[booking.slot]
    if (weekday >= 1 && weekday <= 7 && row !== undefined) {
      const line = grid[row]
      if (line) line[weekday - 1] = (line[weekday - 1] ?? 0) + 1
    }
  }
  return grid
}

export function AdminDashboardPage() {
  const [stats, setStats] = useState<AdminStats | null>(null)
  const [pendingTechs, setPendingTechs] = useState<AdminTechnician[]>([])
  const [bookings, setBookings] = useState<AdminBooking[]>([])
  const [range, setRange] = useState(8)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    let active = true
    Promise.all([
      adminApi.stats(),
      adminApi.technicians({ approval_status: 'pending', limit: 5 }),
      adminApi.bookings({ limit: 100 }),
    ])
      .then(([statsResponse, techsResponse, bookingsResponse]) => {
        if (!active) return
        if (statsResponse.data) setStats(statsResponse.data.stats)
        if (techsResponse.data) setPendingTechs(techsResponse.data.items)
        if (bookingsResponse.data) setBookings(bookingsResponse.data.items)
      })
      .catch((err) => {
        if (active) setError(err instanceof ApiError ? err.message : 'Could not load the dashboard.')
      })
      .finally(() => {
        if (active) setLoading(false)
      })
    return () => {
      active = false
    }
  }, [])

  if (loading) return <Spinner label="Loading the admin dashboard…" />

  const totalUsers = USER_ROLES.reduce((sum, role) => sum + (stats?.users_by_role[role] ?? 0), 0)
  const approvedTechs = stats?.technicians_by_status.approved ?? 0
  const allTechs = APPROVAL_STATUSES.reduce(
    (sum, status) => sum + (stats?.technicians_by_status[status] ?? 0),
    0,
  )
  const pendingTechCount = stats?.technicians_by_status.pending ?? 0
  const totalBookings = BOOKING_STATUSES.reduce(
    (sum, status) => sum + (stats?.bookings_by_status[status] ?? 0),
    0,
  )
  const completedJobs = stats?.completed.completed_jobs ?? 0
  const completionRate = totalBookings > 0 ? completedJobs / totalBookings : 0
  const approvalShare = allTechs > 0 ? approvedTechs / allTechs : 0
  const averageRating = stats ? toNumber(stats.reviews.average_rating) : 0

  const weeks = weeklyBuckets(bookings, range, (booking) => toLocalDate(booking.created_at))
  const completedByWeek = weeklyBuckets(
    bookings.filter((booking) => booking.status === 'completed'),
    range,
    (booking) => toLocalDate(booking.booking_date),
  )
  const completedValueByWeek = weeklyBuckets(
    bookings.filter((booking) => booking.status === 'completed'),
    4,
    (booking) => toLocalDate(booking.booking_date),
    (booking) => toNumber(booking.estimated_total),
  )
  const heatmap = bookingHeatmap(bookings)
  const busiest = heatmap
    .flatMap((row, rowIndex) => row.map((value, colIndex) => ({ value, rowIndex, colIndex })))
    .sort((a, b) => b.value - a.value)[0]
  const donut = stats ? statusDonut(stats) : []

  return (
    <div className="page relative max-w-[1200px]">
      <CorbelBackdrop />

      <div className="flex flex-wrap items-end justify-between gap-x-6 gap-y-4">
        <div className="min-w-0">
          <p className="eyebrow">Admin</p>
          <h1 className="page-heading mt-2">Platform overview</h1>
          <p className="mt-3 max-w-xl text-sm leading-6 text-muted">
            Approve technicians, watch bookings move, and manage the catalog.
          </p>
          <div className="mt-3 flex flex-wrap items-center gap-2">
            <CorbelPill tone="up">
              <ShieldCheck size={12} className="mr-1" aria-hidden="true" />
              {Math.round(approvalShare * 100)}% approved
            </CorbelPill>
            <CorbelPill tone="neutral">
              <Star size={12} className="mr-1" aria-hidden="true" />
              {averageRating > 0 ? averageRating.toFixed(2) : '—'} · {stats?.reviews.review_count ?? 0}{' '}
              reviews
            </CorbelPill>
            {pendingTechCount > 0 ? (
              <CorbelPill tone="warn">{pendingTechCount} awaiting approval</CorbelPill>
            ) : null}
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <CorbelSegmented
            small
            label="Chart range"
            items={RANGE_ITEMS}
            value={String(range)}
            onChange={(value) => setRange(Number(value))}
          />
          <Link
            to="/admin/technicians?approval_status=pending"
            className="btn-primary min-h-9 px-4 py-1.5 text-xs"
          >
            Review queue <ArrowUpRight size={14} aria-hidden="true" />
          </Link>
        </div>
      </div>

      {error ? (
        <div className="mt-4">
          <Alert tone="error">{error}</Alert>
        </div>
      ) : null}

      {stats ? (
        <>
          <section aria-label="Key figures" className="mt-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <CorbelMetric
              label="Total users"
              value={totalUsers}
              tone="sky"
              tip="Every active and suspended account on the platform, grouped by role in the mini chart."
              hint={`${stats.users_by_role.customer ?? 0} customers · ${
                stats.users_by_role.technician ?? 0
              } technicians`}
              visual={
                <CorbelMiniBars
                  values={USER_ROLES.map((role) => stats.users_by_role[role] ?? 0)}
                />
              }
              footer={
                <Link to="/admin/users" className="inline-flex items-center gap-1 hover:text-ink">
                  Manage users <ArrowRight size={13} aria-hidden="true" />
                </Link>
              }
              delay={0}
            />

            <CorbelMetric
              label="Approved technicians"
              value={approvedTechs}
              tone="sage"
              tip="Technicians who passed the approval queue and can receive bookings."
              hint={`${pendingTechCount} pending · ${allTechs} profiles in total`}
              visual={<CorbelMiniRing share={approvalShare} color="#2f7d5c" />}
              footer={
                <Link
                  to="/admin/technicians"
                  className="inline-flex items-center gap-1 hover:text-ink"
                >
                  Open approvals <ArrowRight size={13} aria-hidden="true" />
                </Link>
              }
              delay={1}
            />

            <CorbelMetric
              label="Completed jobs"
              value={completedJobs}
              tone="peach"
              tip="Bookings that reached the completed state. The sparkline follows completed jobs by service week."
              hint={`${Math.round(completionRate * 100)}% of ${totalBookings} bookings completed`}
              visual={
                <CorbelSpark
                  values={completedByWeek.map((bucket) => bucket.value)}
                  stroke="#b9512a"
                  fill="rgba(185,81,42,0.14)"
                />
              }
              footer={
                <Link
                  to="/admin/bookings?status=completed"
                  className="inline-flex items-center gap-1 hover:text-ink"
                >
                  Review bookings <ArrowRight size={13} aria-hidden="true" />
                </Link>
              }
              delay={2}
            />

            <CorbelMetric
              label="Completed value"
              value={toNumber(stats.completed.completed_value)}
              format={(value) => formatMoney(value)}
              tone="paper"
              tip="The sum of the price snapshots on completed bookings, in the last four service weeks for the chart."
              hint="Value booked and delivered"
              visual={
                <CorbelMiniBars
                  values={completedValueByWeek.map((bucket) => bucket.value)}
                />
              }
              footer={
                <Link
                  to="/admin/bookings?status=completed"
                  className="inline-flex items-center gap-1 hover:text-ink"
                >
                  See the ledger <ArrowRight size={13} aria-hidden="true" />
                </Link>
              }
              delay={3}
            />
          </section>

          <div className="mt-4 grid gap-4 xl:grid-cols-12">
            <section
              aria-label="Platform health"
              className="relative flex flex-col overflow-hidden rounded-[22px] bg-ink p-5 text-white shadow-[0_24px_48px_-30px_rgba(11,11,11,0.55)] xl:col-span-4"
            >
              <div
                className="pointer-events-none absolute inset-0"
                style={{
                  background:
                    'radial-gradient(110% 130% at 100% 0%, rgba(142,195,234,0.28), transparent 55%), radial-gradient(80% 90% at 0% 100%, rgba(255,90,10,0.16), transparent 60%)',
                }}
                aria-hidden="true"
              />
              <header className="relative flex items-center gap-1.5">
                <h2 className="text-[15px] font-semibold">Platform health</h2>
                <span
                  className="inline-grid place-items-center rounded-full text-white/50"
                  title="Completed bookings as a share of all bookings."
                >
                  <ShieldCheck size={14} aria-hidden="true" />
                </span>
              </header>
              <div className="relative mt-2">
                <CorbelGauge
                  dark
                  score={completionRate * 100}
                  format={(fraction) => `${Math.round(fraction * 100)}%`}
                  sub="completion rate"
                />
              </div>
              <h3 className="relative mt-4 text-sm font-semibold">
                {completionRate >= 0.75
                  ? 'Bookings are closing cleanly'
                  : completionRate >= 0.5
                    ? 'Completion is steady'
                    : 'Plenty of jobs still open'}
              </h3>
              <p className="relative mt-1 text-[12.5px] leading-5 text-white/65">
                {completedJobs} of {totalBookings} bookings are complete. Cancelled and expired
                bookings keep the rate honest.
              </p>
              <div className="relative mt-4 grid grid-cols-3 gap-2 border-t border-white/10 pt-3.5 text-center">
                <div>
                  <b className="block font-display text-[15px] font-extrabold">
                    {formatMoney(stats.completed.completed_value)}
                  </b>
                  <span className="text-[10.5px] text-white/50">completed value</span>
                </div>
                <div>
                  <b className="block font-display text-[15px] font-extrabold">
                    {averageRating > 0 ? averageRating.toFixed(2) : '—'}
                  </b>
                  <span className="text-[10.5px] text-white/50">avg rating</span>
                </div>
                <div>
                  <b className="block font-display text-[15px] font-extrabold">
                    {stats.reviews.review_count}
                  </b>
                  <span className="text-[10.5px] text-white/50">reviews</span>
                </div>
              </div>
              <Link
                to="/admin/bookings"
                className="relative mt-auto inline-flex items-center gap-1.5 self-start pt-4 text-[12.5px] font-semibold text-white/80 transition hover:text-white"
              >
                Open bookings <ArrowRight size={14} aria-hidden="true" />
              </Link>
            </section>

            <CorbelPanel label="Bookings over time" className="xl:col-span-8">
              <header className="mb-5 flex flex-wrap items-start justify-between gap-2">
                <div>
                  <h2 className="text-[15px] font-semibold text-ink">Bookings over time</h2>
                  <p className="mt-0.5 text-[12.5px] text-ink/50">
                    Placed in the last {range} weeks · {weeks.reduce((sum, week) => sum + week.value, 0)}{' '}
                    bookings
                  </p>
                </div>
                <CorbelPill tone="neutral">
                  <CalendarDays size={12} className="mr-1" aria-hidden="true" />
                  Weekly
                </CorbelPill>
              </header>
              {bookings.length > 0 ? (
                <CorbelTrendBars
                  data={weeks.map((week) => ({
                    label: week.label,
                    value: week.value,
                    detail: 'placed',
                  }))}
                  unit=""
                  height={236}
                />
              ) : (
                <div className="grid h-[236px] place-items-center rounded-2xl bg-ink/[0.03] text-sm text-ink/45">
                  No bookings recorded yet.
                </div>
              )}
            </CorbelPanel>
          </div>

          <div className="mt-4 grid gap-4 xl:grid-cols-12">
            <CorbelPanel label="Bookings by status" className="xl:col-span-5">
              <header className="mb-4 flex items-center justify-between gap-2">
                <div>
                  <h2 className="text-[15px] font-semibold text-ink">Bookings by status</h2>
                  <p className="mt-0.5 text-[12.5px] text-ink/50">
                    All {totalBookings} bookings
                  </p>
                </div>
                <Inbox size={17} className="text-ink/30" aria-hidden="true" />
              </header>
              {donut.length > 0 ? (
                <CorbelDonut data={donut} centerLabel="bookings in total" />
              ) : (
                <div className="grid h-56 place-items-center text-sm text-ink/45">
                  No bookings yet.
                </div>
              )}
            </CorbelPanel>

            <CorbelPanel label="When bookings happen" className="xl:col-span-7">
              <header className="mb-4 flex flex-wrap items-start justify-between gap-2">
                <div>
                  <h2 className="text-[15px] font-semibold text-ink">When bookings happen</h2>
                  <p className="mt-0.5 text-[12.5px] text-ink/50">
                    Weekday and time slot of every booking
                  </p>
                </div>
                {busiest ? (
                  <CorbelPill tone="neutral">
                    Busiest: {DAY_COLS[busiest.colIndex]} {SLOT_ROWS[busiest.rowIndex]?.toLowerCase()}
                  </CorbelPill>
                ) : null}
              </header>
              <CorbelHeatmap
                data={heatmap}
                rows={SLOT_ROWS}
                cols={DAY_COLS}
                scale="sky"
                unit="jobs"
                max={Math.max(busiest?.value ?? 0, 1)}
              />
            </CorbelPanel>
          </div>
        </>
      ) : null}

      <CorbelPanel label="Approval queue" className="mt-8">
        <header className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="eyebrow">Approval queue</p>
            <h2 className="mt-1.5 text-2xl">Waiting for approval</h2>
          </div>
          <Link
            to="/admin/technicians?approval_status=pending"
            className="btn-secondary min-h-9 px-4 py-1.5 text-xs"
          >
            See all pending
          </Link>
        </header>

        {pendingTechs.length === 0 ? (
          <div className="mt-4 flex items-center gap-3 rounded-2xl bg-sage/45 p-4 text-sm text-ink/65">
            <span className="grid h-9 w-9 place-items-center rounded-full bg-white/70 text-[#31552b]">
              <CheckCircle2 size={18} strokeWidth={1.8} aria-hidden="true" />
            </span>
            Nothing is waiting — every technician has a decision.
          </div>
        ) : (
          <ul className="mt-4 grid gap-2.5">
            {pendingTechs.map((technician, index) => (
              <li
                key={technician.technician_id}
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
                    {technician.full_name.charAt(0).toUpperCase()}
                  </span>
                  <div className="min-w-0">
                    <p className="truncate font-semibold text-ink">{technician.full_name}</p>
                    <p className="truncate text-xs text-ink/50">
                      {technician.email} · {technician.area_name ?? 'area not set'}
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-3">
                  <span className="hidden items-center gap-1 text-[11px] font-semibold text-ink/45 sm:flex">
                    <Wrench size={13} aria-hidden="true" />
                    {technician.service_count} services
                  </span>
                  <Link
                    to="/admin/technicians?approval_status=pending"
                    className="btn-primary min-h-9 px-4 py-1.5 text-xs"
                  >
                    Review application
                  </Link>
                </div>
              </li>
            ))}
          </ul>
        )}
      </CorbelPanel>

      <section className="mt-8">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <p className="eyebrow">Management</p>
            <h2 className="mt-2 text-2xl">Everything else</h2>
          </div>
          <div className="flex items-center gap-2 text-[11px] text-ink/45">
            <Users size={13} aria-hidden="true" />
            {totalUsers} accounts
            <Wallet size={13} className="ml-2" aria-hidden="true" />
            {formatMoney(stats?.completed.completed_value ?? 0)}
          </div>
        </div>
        <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {MANAGE_LINKS.map((link) => (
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
        Bookings are shown in Nepal time (Asia/Kathmandu).
        <span className="inline-flex items-center gap-1">
          <Star size={13} aria-hidden="true" />
          Review score from{' '}
          <RatingStars
            rating={stats && stats.reviews.review_count > 0 ? stats.reviews.average_rating : null}
            size="sm"
          />
        </span>
      </section>
    </div>
  )
}
