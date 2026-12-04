import {
  ArrowRight,
  CalendarDays,
  CheckCircle2,
  ShieldCheck,
  Star,
  Users,
  Wallet,
  Wrench,
} from 'lucide-react'
import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { Alert } from '../../../components/ui/Alert'
import { Spinner } from '../../../components/ui/Spinner'
import { StatCard } from '../../../components/ui/StatCard'
import { RatingStars } from '../../reviews/components/RatingStars'
import { ApiError } from '../../../lib/api'
import { formatMoney, titleCase } from '../../../lib/format'
import { adminApi } from '../api'
import type { AdminStats, AdminTechnician } from '../types'

const USER_ROLES = ['customer', 'technician', 'admin'] as const
const APPROVAL_STATUSES = ['pending', 'approved', 'rejected', 'suspended'] as const
const BOOKING_STATUSES = [
  'pending',
  'accepted',
  'in_progress',
  'completed',
  'rejected',
  'cancelled',
  'expired',
] as const

const ROLE_ICONS = {
  customer: <Users size={17} strokeWidth={1.8} />,
  technician: <Wrench size={17} strokeWidth={1.8} />,
  admin: <ShieldCheck size={17} strokeWidth={1.8} />,
}

const ROLE_TINTS = {
  customer: 'bg-sky',
  technician: 'bg-peach',
  admin: 'bg-sage',
}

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

/** A compact label / count row with a quiet proportion bar. */
function BreakdownRow({
  label,
  value,
  max,
  accent = false,
}: {
  label: string
  value: number
  max: number
  accent?: boolean
}) {
  const width = value > 0 && max > 0 ? Math.max(2, Math.round((value / max) * 100)) : 0
  return (
    <li className="space-y-1.5">
      <div className="flex items-baseline justify-between gap-3 text-sm">
        <span className="text-muted">{label}</span>
        <span className="font-semibold text-ink">{value}</span>
      </div>
      <div className="h-1.5 overflow-hidden rounded-full bg-brand-100">
        <div
          className={`h-full rounded-full ${accent ? 'bg-accent' : 'bg-ink/80'}`}
          style={{ width: `${width}%` }}
        />
      </div>
    </li>
  )
}

export function AdminDashboardPage() {
  const [stats, setStats] = useState<AdminStats | null>(null)
  const [pendingTechs, setPendingTechs] = useState<AdminTechnician[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    let active = true
    setLoading(true)
    Promise.all([
      adminApi.stats(),
      adminApi.technicians({ approval_status: 'pending', limit: 5 }),
    ])
      .then(([statsResponse, techsResponse]) => {
        if (!active) return
        if (statsResponse.data) setStats(statsResponse.data.stats)
        if (techsResponse.data) setPendingTechs(techsResponse.data.items)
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

  const approvalMax = stats
    ? Math.max(...APPROVAL_STATUSES.map((status) => stats.technicians_by_status[status] ?? 0), 1)
    : 1
  const bookingMax = stats
    ? Math.max(...BOOKING_STATUSES.map((status) => stats.bookings_by_status[status] ?? 0), 1)
    : 1

  return (
    <div className="page">
      <p className="eyebrow">Admin</p>
      <h1 className="page-heading mt-2">Platform overview</h1>
      <p className="mt-3 max-w-2xl text-sm leading-6 text-muted">
        Approve technicians, watch bookings move, and manage the catalog.
      </p>

      {error ? (
        <div className="mt-4">
          <Alert tone="error">{error}</Alert>
        </div>
      ) : null}

      {stats ? (
        <>
          <section className="mt-6 grid gap-4 sm:grid-cols-3">
            {USER_ROLES.map((role) => (
              <StatCard
                key={role}
                label={`${titleCase(role)}s`}
                value={stats.users_by_role[role] ?? 0}
                icon={ROLE_ICONS[role]}
                tint={ROLE_TINTS[role]}
              />
            ))}
          </section>

          <section className="mt-4 grid gap-4 sm:grid-cols-3">
            <StatCard
              label="Reviews"
              value={stats.reviews.review_count}
              icon={<Star size={17} strokeWidth={1.8} />}
              tint="bg-peach"
              hint={
                <RatingStars
                  rating={stats.reviews.review_count > 0 ? stats.reviews.average_rating : null}
                  size="sm"
                />
              }
            />
            <StatCard
              label="Completed jobs"
              value={stats.completed.completed_jobs}
              icon={<CheckCircle2 size={17} strokeWidth={1.8} />}
              tint="bg-sage"
            />
            <StatCard
              label="Completed value"
              value={formatMoney(stats.completed.completed_value)}
              icon={<Wallet size={17} strokeWidth={1.8} />}
              tint="bg-sky"
            />
          </section>

          <div className="mt-4 grid gap-4 lg:grid-cols-2">
            <section className="card p-5">
              <div className="flex items-center justify-between gap-3">
                <h2 className="text-lg font-bold">Technicians by approval</h2>
                <Link
                  to="/admin/technicians"
                  className="inline-flex items-center gap-1 text-xs font-semibold text-brand-500 transition hover:text-ink"
                >
                  Manage <ArrowRight size={14} strokeWidth={1.8} />
                </Link>
              </div>
              <ul className="mt-5 space-y-3.5">
                {APPROVAL_STATUSES.map((status) => (
                  <BreakdownRow
                    key={status}
                    label={titleCase(status)}
                    value={stats.technicians_by_status[status] ?? 0}
                    max={approvalMax}
                    accent={status === 'pending'}
                  />
                ))}
              </ul>
            </section>

            <section className="card p-5">
              <div className="flex items-center justify-between gap-3">
                <h2 className="text-lg font-bold">Bookings by status</h2>
                <Link
                  to="/admin/bookings"
                  className="inline-flex items-center gap-1 text-xs font-semibold text-brand-500 transition hover:text-ink"
                >
                  Review <ArrowRight size={14} strokeWidth={1.8} />
                </Link>
              </div>
              <ul className="mt-5 space-y-3.5">
                {BOOKING_STATUSES.map((status) => (
                  <BreakdownRow
                    key={status}
                    label={titleCase(status)}
                    value={stats.bookings_by_status[status] ?? 0}
                    max={bookingMax}
                    accent={status === 'pending'}
                  />
                ))}
              </ul>
            </section>
          </div>
        </>
      ) : null}

      <section className="mt-10">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <p className="eyebrow">Approval queue</p>
            <h2 className="mt-2 text-2xl">Waiting for approval</h2>
          </div>
          <Link
            to="/admin/technicians?approval_status=pending"
            className="btn-secondary min-h-9 px-4 py-1.5 text-xs"
          >
            See all pending
          </Link>
        </div>

        {pendingTechs.length === 0 ? (
          <div className="card mt-4 flex items-center gap-3 p-5 text-sm text-muted">
            <span className="grid h-9 w-9 place-items-center rounded-full bg-sage text-[#31552b]">
              <CheckCircle2 size={18} strokeWidth={1.8} />
            </span>
            Nothing is waiting — every technician has a decision.
          </div>
        ) : (
          <ul className="mt-4 grid gap-3">
            {pendingTechs.map((technician) => (
              <li
                key={technician.technician_id}
                className="card flex flex-wrap items-center justify-between gap-3 p-4"
              >
                <div className="flex items-center gap-3">
                  <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-peach text-sm font-bold text-[#7a4416]">
                    {technician.full_name.charAt(0).toUpperCase()}
                  </span>
                  <div>
                    <p className="font-semibold text-ink">{technician.full_name}</p>
                    <p className="text-xs text-brand-500">
                      {technician.email} · {technician.area_name ?? 'area not set'}
                    </p>
                  </div>
                </div>
                <Link
                  to="/admin/technicians?approval_status=pending"
                  className="btn-primary min-h-9 px-4 py-1.5 text-xs"
                >
                  Review application
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="mt-10">
        <p className="eyebrow">Management</p>
        <h2 className="mt-2 text-2xl">Everything else</h2>
        <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {MANAGE_LINKS.map((link) => (
            <Link
              key={link.to}
              to={link.to}
              className="card card-hover group flex flex-col justify-between gap-6 p-5"
            >
              <div>
                <p className="text-lg font-bold tracking-[-0.02em]">{link.title}</p>
                <p className="mt-2 text-sm leading-6 text-muted">{link.body}</p>
              </div>
              <span className="grid h-9 w-9 place-items-center rounded-full border border-line text-ink transition group-hover:border-ink group-hover:bg-ink group-hover:text-white">
                <ArrowRight size={16} strokeWidth={1.8} />
              </span>
            </Link>
          ))}
        </div>
      </section>

      <section className="mt-8 flex flex-wrap items-center gap-2 text-xs text-brand-500">
        <CalendarDays size={14} strokeWidth={1.8} />
        Bookings are shown in Nepal time (Asia/Kathmandu).
      </section>
    </div>
  )
}
