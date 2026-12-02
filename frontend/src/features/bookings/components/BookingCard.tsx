import { Link } from 'react-router-dom'
import { StatusBadge } from '../../../components/ui/StatusBadge'
import { formatDate, formatDateTime, formatMoney, titleCase } from '../../../lib/format'
import type { BookingListItem } from '../types'

export function BookingCard({ booking }: { booking: BookingListItem }) {
  return (
    <article className="card p-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h3 className="font-bold text-brand-950">
            <Link to={`/bookings/${booking.booking_id}`} className="hover:underline">
              {booking.service_name}
            </Link>
          </h3>
          <p className="text-sm text-brand-500">{booking.category_name}</p>
        </div>
        <StatusBadge status={booking.status} />
      </div>

      <dl className="mt-4 grid grid-cols-2 gap-x-4 gap-y-2 text-sm sm:grid-cols-4">
        <div>
          <dt className="text-xs uppercase tracking-wide text-brand-400">Technician</dt>
          <dd className="font-medium text-brand-800">{booking.technician_name}</dd>
        </div>
        <div>
          <dt className="text-xs uppercase tracking-wide text-brand-400">Date</dt>
          <dd className="font-medium text-brand-800">{formatDate(booking.booking_date)}</dd>
        </div>
        <div>
          <dt className="text-xs uppercase tracking-wide text-brand-400">Time slot</dt>
          <dd className="font-medium text-brand-800">{titleCase(booking.slot)}</dd>
        </div>
        <div>
          <dt className="text-xs uppercase tracking-wide text-brand-400">Estimate</dt>
          <dd className="font-semibold text-brand-900">{formatMoney(booking.estimated_total)}</dd>
        </div>
      </dl>

      {booking.technician_phone ? (
        <p className="mt-3 rounded-md bg-emerald-50 px-3 py-2 text-sm text-emerald-800">
          Technician contact: <span className="font-semibold">{booking.technician_phone}</span>
          {booking.technician_landmark ? ` · ${booking.technician_landmark}` : null}
        </p>
      ) : booking.status === 'pending' ? (
        <p className="mt-3 rounded-md bg-amber-50 px-3 py-2 text-xs text-amber-800">
          The phone number and address appear here once the technician accepts the request.
        </p>
      ) : null}

      {booking.cancelled_by ? (
        <p className="mt-3 rounded-md bg-slate-50 px-3 py-2 text-xs text-slate-600">
          Closed by {booking.cancelled_by}
          {booking.cancellation_reason ? ` — ${booking.cancellation_reason}` : null}
        </p>
      ) : null}

      <div className="mt-4 flex items-center justify-between border-t border-brand-100 pt-3 text-sm">
        <span className="text-brand-500">
          {booking.status === 'pending'
            ? `Answer by ${formatDateTime(booking.expires_at)}`
            : `Requested ${formatDateTime(booking.created_at)}`}
        </span>
        <Link to={`/bookings/${booking.booking_id}`} className="btn-secondary px-3 py-1.5">
          View details
        </Link>
      </div>
    </article>
  )
}
