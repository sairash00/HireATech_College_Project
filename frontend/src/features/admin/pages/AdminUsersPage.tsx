import { useEffect, useState, type FormEvent } from 'react'
import { useSearchParams } from 'react-router-dom'
import { Alert } from '../../../components/ui/Alert'
import { EmptyState } from '../../../components/ui/EmptyState'
import { Pagination } from '../../../components/ui/Pagination'
import { Spinner } from '../../../components/ui/Spinner'
import { StatusBadge } from '../../../components/ui/StatusBadge'
import { ApiError } from '../../../lib/api'
import { formatDateTime, titleCase } from '../../../lib/format'
import type { AccountStatus, Paginated, UserRole } from '../../../types/common'
import { adminApi } from '../api'
import type { AdminUser } from '../types'

const ROLES: UserRole[] = ['customer', 'technician', 'admin']
const STATUSES: AccountStatus[] = ['active', 'suspended', 'deactivated']

export function AdminUsersPage() {
  const [searchParams, setSearchParams] = useSearchParams()
  const role = (searchParams.get('role') ?? '') as UserRole | ''
  const status = (searchParams.get('status') ?? '') as AccountStatus | ''
  const q = searchParams.get('q') ?? ''
  const page = Math.max(1, Number(searchParams.get('page') ?? '1') || 1)

  const [term, setTerm] = useState(q)
  const [result, setResult] = useState<Paginated<AdminUser> | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [notice, setNotice] = useState<string | null>(null)
  const [busyId, setBusyId] = useState<number | null>(null)

  useEffect(() => setTerm(q), [q])

  useEffect(() => {
    let active = true
    setLoading(true)
    setError(null)
    adminApi
      .users({
        page,
        ...(role ? { role } : {}),
        ...(status ? { status } : {}),
        ...(q ? { q } : {}),
      })
      .then(({ data }) => {
        if (active) setResult(data)
      })
      .catch((err) => {
        if (active) {
          setError(err instanceof ApiError ? err.message : 'Could not load the users.')
          setResult(null)
        }
      })
      .finally(() => {
        if (active) setLoading(false)
      })
    return () => {
      active = false
    }
  }, [role, status, q, page])

  function updateFilters(next: Record<string, string>) {
    const params = new URLSearchParams(searchParams)
    for (const [key, value] of Object.entries(next)) {
      if (value) params.set(key, value)
      else params.delete(key)
    }
    params.delete('page')
    setSearchParams(params)
  }

  function handleSearch(event: FormEvent) {
    event.preventDefault()
    updateFilters({ q: term.trim() })
  }

  function changePage(nextPage: number) {
    const params = new URLSearchParams(searchParams)
    params.set('page', String(nextPage))
    setSearchParams(params)
  }

  async function changeStatus(user: AdminUser, nextStatus: AccountStatus) {
    setBusyId(user.user_id)
    setError(null)
    setNotice(null)
    try {
      await adminApi.updateUserStatus(user.user_id, nextStatus)
      setNotice(`${user.full_name} is now ${nextStatus}.`)
      const params = new URLSearchParams(searchParams)
      // Re-run the same query after the change.
      setSearchParams(params)
      const { data } = await adminApi.users({
        page,
        ...(role ? { role } : {}),
        ...(status ? { status } : {}),
        ...(q ? { q } : {}),
      })
      setResult(data)
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Could not change the account status.')
    } finally {
      setBusyId(null)
    }
  }

  return (
    <div className="page">
      <p className="eyebrow">Admin</p>
      <h1 className="page-heading mt-2">Users</h1>
      <p className="mt-3 max-w-2xl text-sm leading-6 text-muted">
        Every account on the platform. Suspending an account blocks its sign-in.
      </p>

      <form onSubmit={handleSearch} className="card mt-6 flex flex-col gap-3 p-4 sm:flex-row">
        <input
          className="input flex-1"
          type="search"
          value={term}
          onChange={(event) => setTerm(event.target.value)}
          placeholder="Search by name, email or phone"
          aria-label="Search users"
        />
        <select
          className="input sm:w-44"
          value={role}
          aria-label="Filter by role"
          onChange={(event) => updateFilters({ role: event.target.value })}
        >
          <option value="">All roles</option>
          {ROLES.map((value) => (
            <option key={value} value={value}>
              {titleCase(value)}
            </option>
          ))}
        </select>
        <select
          className="input sm:w-44"
          value={status}
          aria-label="Filter by account status"
          onChange={(event) => updateFilters({ status: event.target.value })}
        >
          <option value="">All statuses</option>
          {STATUSES.map((value) => (
            <option key={value} value={value}>
              {titleCase(value)}
            </option>
          ))}
        </select>
        <button type="submit" className="btn-primary">
          Search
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
          <Spinner label="Loading users…" />
        ) : !result || result.items.length === 0 ? (
          <EmptyState title="No users matched" description="Try a different search or filter." />
        ) : (
          <>
            <div className="card overflow-x-auto">
              <table className="w-full min-w-[820px] text-sm">
                <thead>
                  <tr className="border-b border-line text-left">
                    <th className="px-5 py-3 text-[11px] font-semibold uppercase tracking-[0.1em] text-brand-500">Name</th>
                    <th className="px-5 py-3 text-[11px] font-semibold uppercase tracking-[0.1em] text-brand-500">Email</th>
                    <th className="px-5 py-3 text-[11px] font-semibold uppercase tracking-[0.1em] text-brand-500">Role</th>
                    <th className="px-5 py-3 text-[11px] font-semibold uppercase tracking-[0.1em] text-brand-500">Area</th>
                    <th className="px-5 py-3 text-[11px] font-semibold uppercase tracking-[0.1em] text-brand-500">Status</th>
                    <th className="px-5 py-3 text-[11px] font-semibold uppercase tracking-[0.1em] text-brand-500">Joined</th>
                    <th className="px-4 py-3" />
                  </tr>
                </thead>
                <tbody>
                  {result.items.map((user) => (
                    <tr key={user.user_id} className="border-b border-line/70 last:border-0">
                      <td className="px-5 py-3.5 font-semibold text-ink">{user.full_name}</td>
                      <td className="px-5 py-3.5 text-brand-600">{user.email}</td>
                      <td className="px-5 py-3.5 text-brand-600">{titleCase(user.role)}</td>
                      <td className="px-5 py-3.5 text-brand-600">{user.area_name ?? '—'}</td>
                      <td className="px-5 py-3.5">
                        <StatusBadge status={user.account_status} />
                      </td>
                      <td className="px-5 py-3.5 text-xs text-brand-500">
                        {formatDateTime(user.created_at)}
                      </td>
                      <td className="px-5 py-3.5 text-right">
                        <select
                          className="input w-36 py-1 text-xs"
                          value={user.account_status}
                          disabled={busyId === user.user_id}
                          aria-label={`Change status for ${user.full_name}`}
                          onChange={(event) =>
                            void changeStatus(user, event.target.value as AccountStatus)
                          }
                        >
                          {STATUSES.map((value) => (
                            <option key={value} value={value}>
                              {titleCase(value)}
                            </option>
                          ))}
                        </select>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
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
