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
      <div className="mx-auto w-full max-w-3xl px-4 py-12">
        <Alert tone="error">{error ?? 'Technician not found'}</Alert>
        <Link to="/browse" className="btn-primary mt-6">
          Back to the technician list
        </Link>
      </div>
    )
  }

  return (
    <div className="mx-auto w-full max-w-5xl px-4 py-8">
      <Link to="/browse" className="text-sm font-medium text-brand-600 hover:underline">
        ← All technicians
      </Link>

      <div className="card mt-4 p-6">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <h1 className="text-3xl font-extrabold">{technician.full_name}</h1>
            <p className="mt-1 text-sm text-brand-500">{technician.area_name ?? 'Area not set'}</p>
            <div className="mt-3 flex flex-wrap items-center gap-2">
              <StatusBadge status={technician.approval_status} />
              {technician.categories.map((category) => (
                <span
                  key={category.category_id}
                  className="badge bg-brand-50 text-brand-700 ring-1 ring-brand-200"
                >
                  {category.category_name}
                </span>
              ))}
            </div>
          </div>

          <div className="text-right">
            <RatingStars rating={technician.average_rating} reviewCount={technician.review_count} />
            <p className="mt-2 text-sm text-brand-600">
              Visit charge{' '}
              <span className="font-semibold text-brand-900">
                {formatMoney(technician.visit_charge)}
              </span>
            </p>
          </div>
        </div>

        {technician.bio ? (
          <p className="mt-4 border-t border-brand-100 pt-4 text-sm leading-relaxed text-brand-700">
            {technician.bio}
          </p>
        ) : null}
      </div>

      <section className="mt-6">
        <h2 className="text-xl font-bold">Services and prices</h2>
        <p className="mt-1 text-sm text-brand-600">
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
                <tr className="border-b border-brand-100 text-left">
                  <th className="px-4 py-3 font-semibold text-brand-700">Service</th>
                  <th className="px-4 py-3 font-semibold text-brand-700">Category</th>
                  <th className="px-4 py-3 text-right font-semibold text-brand-700">Price</th>
                  <th className="px-4 py-3 text-right font-semibold text-brand-700">Estimate</th>
                  <th className="px-4 py-3" />
                </tr>
              </thead>
              <tbody>
                {technician.services.map((service) => (
                  <tr key={service.technician_service_id} className="border-b border-brand-50 last:border-0">
                    <td className="px-4 py-3 font-medium text-brand-900">{service.service_name}</td>
                    <td className="px-4 py-3 text-brand-600">{service.category_name}</td>
                    <td className="px-4 py-3 text-right text-brand-800">
                      {formatMoney(service.price)}
                    </td>
                    <td className="px-4 py-3 text-right text-brand-800">
                      {formatMoney(
                        Number(service.price) + Number(technician.visit_charge ?? 0),
                      )}
                    </td>
                    <td className="px-4 py-3 text-right">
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

      <section className="mt-6">
        <h2 className="text-xl font-bold">Weekly availability</h2>
        <p className="mt-1 text-sm text-brand-600">
          A booking can only be made for an available day and time slot.
        </p>
        <div className="card mt-3 p-4">
          <ScheduleGrid schedule={technician.schedule} />
        </div>
      </section>

      <section className="mt-6">
        <h2 className="text-xl font-bold">Reviews</h2>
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
        className="btn-secondary px-3 py-1.5 text-xs"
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
      className="btn-primary px-3 py-1.5 text-xs"
    >
      Book
    </Link>
  )
}
