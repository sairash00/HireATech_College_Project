import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { Alert } from '../../../components/ui/Alert'
import { Pagination } from '../../../components/ui/Pagination'
import { Spinner } from '../../../components/ui/Spinner'
import { StatusBadge } from '../../../components/ui/StatusBadge'
import { useAuth } from '../../auth/AuthContext'
import { reviewsApi } from '../../reviews/api'
import { ReviewCard } from '../../reviews/components/ReviewCard'
import { RatingStars } from '../../reviews/components/RatingStars'
import type { ReviewsPage } from '../../reviews/types'
import { ApiError } from '../../../lib/api'
import { formatMoney } from '../../../lib/format'
import { catalogApi } from '../api'
import { ScheduleGrid } from '../components/ScheduleGrid'
import type { TechnicianProfile } from '../types'

export function TechnicianProfilePage() {
  const { technicianId } = useParams()
  const id = Number(technicianId)

  const [technician, setTechnician] = useState<TechnicianProfile | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const [reviews, setReviews] = useState<ReviewsPage | null>(null)
  const [reviewPage, setReviewPage] = useState(1)
  const [reviewsLoading, setReviewsLoading] = useState(true)

  useEffect(() => {
    if (!Number.isFinite(id)) {
      setError('Technician not found')
      setLoading(false)
      return
    }
    let active = true
    setLoading(true)
    setError(null)

    catalogApi
      .technician(id)
      .then(({ data }) => {
        if (active && data) setTechnician(data.technician)
      })
      .catch((err) => {
        if (active) {
          setError(err instanceof ApiError ? err.message : 'Could not load this technician.')
          setTechnician(null)
        }
      })
      .finally(() => {
        if (active) setLoading(false)
      })

    return () => {
      active = false
    }
  }, [id])

  useEffect(() => {
    if (!Number.isFinite(id)) return
    let active = true
    setReviewsLoading(true)

    reviewsApi
      .forTechnician(id, reviewPage)
      .then(({ data }) => {
        if (active && data) setReviews(data)
      })
      .catch(() => {
        if (active) setReviews(null)
      })
      .finally(() => {
        if (active) setReviewsLoading(false)
      })

    return () => {
      active = false
    }
  }, [id, reviewPage])

  if (loading) return <Spinner label="Loading profile…" />

  if (error || !technician) {
    return (
      <div className="page max-w-3xl">
        <Alert tone="error">{error ?? 'Technician not found'}</Alert>
        <Link to="/browse" className="btn-primary mt-6">
          Back to the technician list
        </Link>
      </div>
    )
  }

  return (
    <div className="page">
      <Link
        to="/browse"
        className="inline-flex items-center gap-1.5 text-sm font-semibold text-brand-500 transition hover:text-ink"
      >
        ← All technicians
      </Link>

      <section className="mt-4 grid gap-5 lg:grid-cols-[340px_1fr]">
        <div className="relative aspect-[4/5] overflow-hidden rounded-[24px] bg-brand-100">
          <img
            src={[
              'https://images.unsplash.com/photo-1621905251189-08b45d6a269e?auto=format&fit=crop&w=900&q=80',
              'https://images.unsplash.com/photo-1581578731548-c64695cc6952?auto=format&fit=crop&w=900&q=80',
              'https://images.unsplash.com/photo-1503387762-592deb58ef4e?auto=format&fit=crop&w=900&q=80',
              'https://images.unsplash.com/photo-1607472586893-edb57bdc0e39?auto=format&fit=crop&w=900&q=80',
            ][(technician.technician_id - 1) % 4]}
            alt={`${technician.full_name}, home-service technician`}
            className="h-full w-full object-cover"
          />
          <span className="absolute left-3 top-3">
            <StatusBadge status={technician.approval_status} />
          </span>
        </div>

        <div className="card flex flex-col p-6 sm:p-8">
          <p className="eyebrow">Approved technician</p>
          <h1 className="mt-2 text-4xl leading-none sm:text-5xl">{technician.full_name}</h1>
          <p className="mt-3 text-sm text-brand-500">{technician.area_name ?? 'Area not set'}</p>

          <div className="mt-5 flex flex-wrap items-center gap-x-6 gap-y-2">
            <RatingStars rating={technician.average_rating} reviewCount={technician.review_count} />
            <p className="text-sm text-muted">
              Visit charge{' '}
              <span className="font-bold text-ink">
                {formatMoney(technician.visit_charge)}
              </span>
            </p>
          </div>

          <div className="mt-5 flex flex-wrap gap-2">
            {technician.categories.map((category) => (
              <span key={category.category_id} className="badge bg-brand-100 text-brand-700">
                {category.category_name}
              </span>
            ))}
          </div>

          {technician.bio ? (
            <p className="mt-5 border-t border-line pt-5 text-sm leading-7 text-muted">
              {technician.bio}
            </p>
          ) : null}

          <div className="mt-auto flex flex-wrap items-center gap-3 border-t border-line pt-5">
            <Link
              to={`/book/new?technician_id=${technician.technician_id}`}
              className="btn-primary"
            >
              Book this technician
            </Link>
            <p className="max-w-[26ch] text-xs leading-5 text-brand-500">
              Pick a service and a free time slot on the next screen.
            </p>
          </div>
        </div>
      </section>

      <section className="mt-10">
        <h2 className="text-2xl font-bold">Services and prices</h2>
        <p className="mt-1.5 text-sm text-muted">
          The estimate for a booking is the service price plus the visit charge.
        </p>

        {technician.services.length === 0 ? (
          <div className="card mt-3 p-5 text-sm text-brand-500">
            This technician has not published any services yet.
          </div>
        ) : (
          <div className="card mt-3 overflow-x-auto">
            <table className="w-full min-w-[480px] text-sm">
              <thead>
                <tr className="border-b border-line text-left">
                  <th className="px-5 py-3 text-[11px] font-semibold uppercase tracking-[0.1em] text-brand-500">Service</th>
                  <th className="px-5 py-3 text-[11px] font-semibold uppercase tracking-[0.1em] text-brand-500">Category</th>
                  <th className="px-5 py-3 text-right text-[11px] font-semibold uppercase tracking-[0.1em] text-brand-500">Price</th>
                  <th className="px-5 py-3 text-right text-[11px] font-semibold uppercase tracking-[0.1em] text-brand-500">Estimate</th>
                  <th className="px-5 py-3" />
                </tr>
              </thead>
              <tbody>
                {technician.services.map((service) => (
                  <tr key={service.technician_service_id} className="border-b border-line/70 last:border-0">
                    <td className="px-5 py-3.5 font-semibold text-ink">{service.service_name}</td>
                    <td className="px-5 py-3.5 text-brand-500">{service.category_name}</td>
                    <td className="px-5 py-3.5 text-right text-brand-700">
                      {formatMoney(service.price)}
                    </td>
                    <td className="px-5 py-3.5 text-right font-semibold text-ink">
                      {formatMoney(
                        Number(service.price) + Number(technician.visit_charge ?? 0),
                      )}
                    </td>
                    <td className="px-5 py-3.5 text-right">
                      <BookButton
                        technicianServiceId={service.technician_service_id}
                        technicianId={technician.technician_id}
                      />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <section className="mt-10">
        <h2 className="text-2xl font-bold">Weekly availability</h2>
        <p className="mt-1.5 text-sm text-muted">
          A booking can only be made for an available day and time slot.
        </p>
        <div className="card mt-3 p-4 sm:p-5">
          <ScheduleGrid schedule={technician.schedule} />
        </div>
      </section>

      <section className="mt-10">
        <h2 className="text-2xl font-bold">Reviews</h2>
        {reviewsLoading ? (
          <Spinner label="Loading reviews…" />
        ) : !reviews || reviews.items.length === 0 ? (
          <div className="card mt-3 p-5 text-sm text-brand-500">
            No reviews yet. Reviews can only be written after a completed booking.
          </div>
        ) : (
          <>
            <ul className="mt-3 grid gap-3">
              {reviews.items.map((review) => (
                <ReviewCard key={review.review_id} review={review} />
              ))}
            </ul>
            <div className="mt-6">
              <Pagination
                page={reviews.page}
                limit={reviews.limit}
                total={reviews.total}
                onPageChange={setReviewPage}
              />
            </div>
          </>
        )}
      </section>
    </div>
  )
}

function BookButton({
  technicianServiceId,
  technicianId,
}: {
  technicianServiceId: number
  technicianId: number
}) {
  const { user } = useAuth()

  if (!user) {
    return (
      <Link
        to="/login"
        className="btn-secondary min-h-9 px-4 py-1.5 text-xs"
        title="Sign in to book this service"
      >
        Sign in to book
      </Link>
    )
  }

  if (user.role !== 'customer') {
    return (
      <span className="text-xs text-brand-400" title="Only customer accounts can book">
        Customer accounts only
      </span>
    )
  }

  return (
    <Link
      to={`/book/new?technician_id=${technicianId}&technician_service_id=${technicianServiceId}`}
      className="btn-primary min-h-9 px-4 py-1.5 text-xs"
    >
      Book
    </Link>
  )
}
