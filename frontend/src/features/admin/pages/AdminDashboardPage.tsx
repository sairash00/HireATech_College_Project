import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { Alert } from '../../../components/ui/Alert'
import { Spinner } from '../../../components/ui/Spinner'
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

  return (
    <div className="mx-auto w-full max-w-6xl px-4 py-8">
      <h1 className="text-3xl font-extrabold">Admin dashboard</h1>
      <p className="mt-1 text-sm text-brand-600">
        Platform overview, technician approvals and the management screens.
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
              <div key={role} className="card p-4">
                <p className="text-xs uppercase tracking-wide text-brand-400">
                  {titleCase(role)}s
                </p>
                <p className="mt-1 text-2xl font-bold text-brand-900">
                  {stats.users_by_role[role] ?? 0}
                </p>
              </div>
            ))}
          </section>

          <div className="mt-6 grid gap-6 lg:grid-cols-2">
            <section className="card p-5">
              <h2 className="font-bold text-brand-900">Technicians by approval</h2>
              <ul className="mt-3 space-y-2 text-sm">
                {APPROVAL_STATUSES.map((status) => (
                  <li key={status} className="flex justify-between text-brand-700">
                    <span>{titleCase(status)}</span>
                    <span className="font-semibold text-brand-900">
                      {stats.technicians_by_status[status] ?? 0}
                    </span>
                  </li>
                ))}
              </ul>
              <Link
                to="/admin/technicians"
                className="mt-3 inline-block text-sm font-medium text-brand-700 hover:underline"
              >
                Manage technicians →
              </Link>
            </section>

            <section className="card p-5">
              <h2 className="font-bold text-brand-900">Bookings by status</h2>
              <ul className="mt-3 space-y-2 text-sm">
                {BOOKING_STATUSES.map((status) => (
                  <li key={status} className="flex justify-between text-brand-700">
                    <span>{titleCase(status)}</span>
                    <span className="font-semibold text-brand-900">
                      {stats.bookings_by_status[status] ?? 0}
                    </span>
                  </li>
                ))}
              </ul>
              <Link
                to="/admin/bookings"
                className="mt-3 inline-block text-sm font-medium text-brand-700 hover:underline"
              >
                Review bookings →
              </Link>
            </section>
          </div>

          <section className="mt-6 grid gap-4 sm:grid-cols-3">
            <div className="card p-4">
              <p className="text-xs uppercase tracking-wide text-brand-400">Reviews</p>
              <p className="mt-1 text-2xl font-bold text-brand-900">{stats.reviews.review_count}</p>
              <div className="mt-1">
                <RatingStars
                  rating={stats.reviews.review_count > 0 ? stats.reviews.average_rating : null}
                />
              </div>
            </div>
            <div className="card p-4">
              <p className="text-xs uppercase tracking-wide text-brand-400">Completed jobs</p>
              <p className="mt-1 text-2xl font-bold text-brand-900">
                {stats.completed.completed_jobs}
              </p>
            </div>
            <div className="card p-4">
              <p className="text-xs uppercase tracking-wide text-brand-400">Completed value</p>
              <p className="mt-1 text-2xl font-bold text-brand-900">
                {formatMoney(stats.completed.completed_value)}
              </p>
            </div>
          </section>
        </>
      ) : null}

      <section className="mt-8">
        <div className="flex items-center justify-between">
          <h2 className="text-xl font-bold">Technicians waiting for approval</h2>
          <Link
            to="/admin/technicians?approval_status=pending"
            className="text-sm font-medium text-brand-700 hover:underline"
          >
            See all
          </Link>
        </div>

        {pendingTechs.length === 0 ? (
          <div className="card mt-3 p-5 text-sm text-brand-500">
            No technician is waiting for approval.
          </div>
        ) : (
          <ul className="mt-3 grid gap-3">
            {pendingTechs.map((technician) => (
              <li key={technician.technician_id} className="card flex flex-wrap items-center justify-between gap-3 p-4">
                <div>
                  <p className="font-semibold text-brand-900">{technician.full_name}</p>
                  <p className="text-xs text-brand-500">
                    {technician.email} · {technician.area_name ?? 'area not set'}
                  </p>
                </div>
                <Link
                  to="/admin/technicians?approval_status=pending"
                  className="btn-secondary px-3 py-1.5 text-xs"
                >
                  Review
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="mt-8">
        <h2 className="text-xl font-bold">Manage</h2>
        <div className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <Link to="/admin/users" className="card p-4 hover:border-brand-300">
            <p className="font-semibold text-brand-900">Users</p>
            <p className="mt-1 text-sm text-brand-500">
              Search the accounts and suspend or reactivate them.
            </p>
          </Link>
          <Link to="/admin/technicians" className="card p-4 hover:border-brand-300">
            <p className="font-semibold text-brand-900">Technicians</p>
            <p className="mt-1 text-sm text-brand-500">
              Approve, reject or suspend a technician.
            </p>
          </Link>
          <Link to="/admin/categories" className="card p-4 hover:border-brand-300">
            <p className="font-semibold text-brand-900">Categories</p>
            <p className="mt-1 text-sm text-brand-500">
              Create, rename and deactivate the catalog categories.
            </p>
          </Link>
          <Link to="/admin/services" className="card p-4 hover:border-brand-300">
            <p className="font-semibold text-brand-900">Services</p>
            <p className="mt-1 text-sm text-brand-500">
              Create, edit and deactivate the predefined services.
            </p>
          </Link>
        </div>
      </section>
    </div>
  )
}
