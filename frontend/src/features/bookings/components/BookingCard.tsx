import { Link } from 'react-router-dom'
import { StatusBadge } from '../../../components/ui/StatusBadge'
import { formatDate, formatDateTime, formatMoney, titleCase } from '../../../lib/format'
import type { BookingListItem } from '../types'

export function BookingCard({ booking }: { booking: BookingListItem }) {
  return (
    <article className="card p-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h3 className="text-lg font-bold tracking-[-0.02em] text-ink">
            <Link
              to={`/bookings/${booking.booking_id}`}
              className="transition hover:text-accent"
            >
              {booking.service_name}
            </Link>
          </h3>
          <p className="mt-0.5 text-sm text-brand-500">{booking.category_name}</p>
        </div>
        <StatusBadge status={booking.status} />
      </div>

      <dl className="mt-4 grid grid-cols-2 gap-x-4 gap-y-3 text-sm sm:grid-cols-4">
        <div>
          <dt className="text-[11px] font-semibold uppercase tracking-[0.1em] text-brand-400">
            Technician
          </dt>
          <dd className="mt-0.5 font-medium text-ink">{booking.technician_name}</dd>
        </div>
        <div>
          <dt className="text-[11px] font-semibold uppercase tracking-[0.1em] text-brand-400">
            Date
          </dt>
          <dd className="mt-0.5 font-medium text-ink">{formatDate(booking.booking_date)}</dd>
        </div>
        <div>
          <dt className="text-[11px] font-semibold uppercase tracking-[0.1em] text-brand-400">
            Time slot
          </dt>
          <dd className="mt-0.5 font-medium text-ink">{titleCase(booking.slot)}</dd>
        </div>
        <div>
          <dt className="text-[11px] font-semibold uppercase tracking-[0.1em] text-brand-400">
            Estimate
          </dt>
          <dd className="mt-0.5 font-bold text-ink">{formatMoney(booking.estimated_total)}</dd>
        </div>
      </dl>

      {booking.technician_phone ? (
        <p className="mt-4 rounded-2xl bg-sage/60 px-3.5 py-2.5 text-sm text-[#31552b]">
          Technician contact:{' '}
          <span className="font-semibold">{booking.technician_phone}</span>
          {booking.technician_landmark ? ` · ${booking.technician_landmark}` : null}
        </p>
      ) : booking.status === 'pending' ? (
        <p className="mt-4 rounded-2xl bg-accent-soft px-3.5 py-2.5 text-xs leading-5 text-[#8a3608]">
          The phone number and address appear here once the technician accepts the request.
        </p>
      ) : null}

      {booking.cancelled_by ? (
        <p className="mt-4 rounded-2xl bg-brand-100 px-3.5 py-2.5 text-xs leading-5 text-brand-600">
          Closed by {booking.cancelled_by}
          {booking.cancellation_reason ? ` — ${booking.cancellation_reason}` : null}
        </p>
      ) : null}

      <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-line pt-4 text-sm">
        <span className="text-xs text-brand-500">
          {booking.status === 'pending'
            ? `Answer by ${formatDateTime(booking.expires_at)}`
            : `Requested ${formatDateTime(booking.created_at)}`}
        </span>
        <Link
          to={`/bookings/${booking.booking_id}`}
          className="btn-secondary min-h-9 px-4 py-1.5 text-xs"
        >
          View details
        </Link>
      </div>
    </article>
  )
}
