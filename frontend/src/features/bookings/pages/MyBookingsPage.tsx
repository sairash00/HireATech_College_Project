import { useEffect, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { Alert } from '../../../components/ui/Alert'
import { EmptyState } from '../../../components/ui/EmptyState'
import { Pagination } from '../../../components/ui/Pagination'
import { Spinner } from '../../../components/ui/Spinner'
import { ApiError } from '../../../lib/api'
import type { BookingStatus, Paginated } from '../../../types/common'
import { bookingsApi } from '../api'
import { BookingCard } from '../components/BookingCard'
import type { BookingListItem } from '../types'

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

export function MyBookingsPage() {
  const [searchParams, setSearchParams] = useSearchParams()
  const status = (searchParams.get('status') ?? '') as BookingStatus | ''
  const page = Math.max(1, Number(searchParams.get('page') ?? '1') || 1)

  const [result, setResult] = useState<Paginated<BookingListItem> | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    let active = true
    setLoading(true)
    setError(null)

    bookingsApi
      .list({ page, ...(status ? { status } : {}) })
      .then(({ data }) => {
        if (active && data) setResult(data)
      })
      .catch((err) => {
        if (active) {
          setError(err instanceof ApiError ? err.message : 'Could not load your bookings.')
          setResult(null)
        }
      })
      .finally(() => {
        if (active) setLoading(false)
      })

    return () => {
      active = false
    }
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

  return (
    <div className="page">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="eyebrow">Customer</p>
          <h1 className="page-heading mt-2">My bookings</h1>
          <p className="mt-3 max-w-xl text-sm leading-6 text-muted">
            Track your requests, cancel the ones you no longer need and review completed
            work.
          </p>
        </div>
        <Link to="/browse" className="btn-primary">
          Book another service
        </Link>
      </div>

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

      <div className="mt-6">
        {error ? (
          <Alert tone="error">{error}</Alert>
        ) : loading ? (
          <Spinner label="Loading your bookings…" />
        ) : !result || result.items.length === 0 ? (
          <EmptyState
            title={status ? `No ${status.replace('_', ' ')} bookings` : 'No bookings yet'}
            description={
              status
                ? 'Try another status filter.'
                : 'Find a technician, pick a slot and send your first request.'
            }
            action={
              status ? (
                <button type="button" className="btn-secondary" onClick={() => setStatusFilter('')}>
                  Show all bookings
                </button>
              ) : (
                <Link to="/browse" className="btn-secondary">
                  Find a technician
                </Link>
              )
            }
          />
        ) : (
          <>
            <div className="grid gap-4">
              {result.items.map((booking) => (
                <BookingCard key={booking.booking_id} booking={booking} />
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
