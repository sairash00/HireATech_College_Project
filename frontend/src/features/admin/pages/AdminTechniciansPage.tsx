import { useEffect, useState, type FormEvent } from 'react'
import { useSearchParams } from 'react-router-dom'
import { Alert } from '../../../components/ui/Alert'
import { EmptyState } from '../../../components/ui/EmptyState'
import { Pagination } from '../../../components/ui/Pagination'
import { Spinner } from '../../../components/ui/Spinner'
import { StatusBadge } from '../../../components/ui/StatusBadge'
import { ApiError } from '../../../lib/api'
import { formatDateTime, formatMoney, titleCase } from '../../../lib/format'
import type { ApprovalStatus, Paginated } from '../../../types/common'
import { adminApi } from '../api'
import type { AdminTechnician } from '../types'

const APPROVAL_STATUSES: ApprovalStatus[] = ['pending', 'approved', 'rejected', 'suspended']
const DECISIONS: Exclude<ApprovalStatus, 'pending'>[] = ['approved', 'rejected', 'suspended']

export function AdminTechniciansPage() {
  const [searchParams, setSearchParams] = useSearchParams()
  const approvalStatus = (searchParams.get('approval_status') ?? '') as ApprovalStatus | ''
  const q = searchParams.get('q') ?? ''
  const page = Math.max(1, Number(searchParams.get('page') ?? '1') || 1)

  const [term, setTerm] = useState(q)
  const [result, setResult] = useState<Paginated<AdminTechnician> | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [notice, setNotice] = useState<string | null>(null)
  const [busyId, setBusyId] = useState<number | null>(null)

  useEffect(() => setTerm(q), [q])

  async function load() {
    setLoading(true)
    setError(null)
    try {
      const { data } = await adminApi.technicians({
        page,
        ...(approvalStatus ? { approval_status: approvalStatus } : {}),
        ...(q ? { q } : {}),
      })
      setResult(data)
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Could not load the technicians.')
      setResult(null)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    void load()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [approvalStatus, q, page])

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

  async function decide(technician: AdminTechnician, status: Exclude<ApprovalStatus, 'pending'>) {
    setBusyId(technician.technician_id)
    setError(null)
    setNotice(null)
    try {
      await adminApi.setApproval(technician.technician_id, status)
      setNotice(`${technician.full_name} is now ${status}.`)
      await load()
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Could not change the approval status.')
    } finally {
      setBusyId(null)
    }
  }

  return (
    <div className="page">
      <p className="eyebrow">Admin</p>
      <h1 className="page-heading mt-2">Technicians</h1>
      <p className="mt-3 max-w-2xl text-sm leading-6 text-muted">
        Only approved technicians with an active account appear in the public search and can
        accept bookings.
      </p>

      <form onSubmit={handleSearch} className="card mt-6 flex flex-col gap-3 p-4 sm:flex-row">
        <input
          className="input flex-1"
          type="search"
          value={term}
          onChange={(event) => setTerm(event.target.value)}
          placeholder="Search by name or email"
          aria-label="Search technicians"
        />
        <select
          className="input sm:w-52"
          value={approvalStatus}
          aria-label="Filter by approval status"
          onChange={(event) => updateFilters({ approval_status: event.target.value })}
        >
          <option value="">All approval statuses</option>
          {APPROVAL_STATUSES.map((value) => (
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
          <Spinner label="Loading technicians…" />
        ) : !result || result.items.length === 0 ? (
          <EmptyState
            title="No technicians matched"
            description="Try a different search or approval filter."
          />
        ) : (
          <>
            <div className="grid gap-4">
              {result.items.map((technician) => (
                <article key={technician.technician_id} className="card p-5">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <h2 className="font-bold text-brand-950">{technician.full_name}</h2>
                      <p className="text-sm text-brand-500">
                        {technician.email} · {technician.area_name ?? 'area not set'}
                      </p>
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                      <StatusBadge status={technician.approval_status} />
                      <StatusBadge status={technician.account_status} />
                    </div>
                  </div>

                  <dl className="mt-4 grid grid-cols-2 gap-x-4 gap-y-2 text-sm sm:grid-cols-4">
                    <div>
                      <dt className="text-xs uppercase tracking-wide text-brand-400">Phone</dt>
                      <dd className="font-medium text-brand-800">{technician.phone ?? '—'}</dd>
                    </div>
                    <div>
                      <dt className="text-xs uppercase tracking-wide text-brand-400">
                        Visit charge
                      </dt>
                      <dd className="font-medium text-brand-800">
                        {formatMoney(technician.visit_charge)}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-xs uppercase tracking-wide text-brand-400">Services</dt>
                      <dd className="font-medium text-brand-800">{technician.service_count}</dd>
                    </div>
                    <div>
                      <dt className="text-xs uppercase tracking-wide text-brand-400">
                        Completed jobs
                      </dt>
                      <dd className="font-medium text-brand-800">{technician.completed_jobs}</dd>
                    </div>
                  </dl>

                  {technician.bio ? (
                    <p className="mt-3 text-sm text-brand-600">{technician.bio}</p>
                  ) : null}

                  {technician.approved_at ? (
                    <p className="mt-2 text-xs text-brand-400">
                      Decided on {formatDateTime(technician.approved_at)}
                    </p>
                  ) : null}

                  <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-line pt-3">
                    {DECISIONS.filter(
                      (decision) => decision !== technician.approval_status,
                    ).map((decision) => (
                      <button
                        key={decision}
                        type="button"
                        className={
                          decision === 'approved'
                            ? 'btn-primary min-h-9 px-3.5 py-1.5 text-xs'
                            : decision === 'rejected'
                              ? 'btn min-h-9 border border-line bg-white px-3.5 py-1.5 text-xs text-red-600 hover:bg-red-50'
                              : 'btn-secondary min-h-9 px-3.5 py-1.5 text-xs'
                        }
                        disabled={busyId === technician.technician_id}
                        onClick={() => void decide(technician, decision)}
                      >
                        {decision === 'approved'
                          ? 'Approve'
                          : decision === 'rejected'
                            ? 'Reject'
                            : 'Suspend'}
                      </button>
                    ))}
                  </div>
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
