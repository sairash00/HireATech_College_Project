import { Link } from 'react-router-dom'
import { formatMoney } from '../../../lib/format'
import { RatingStars } from '../../reviews/components/RatingStars'
import type { TechnicianSearchItem } from '../types'

const MATCH_LABELS: Record<string, string> = {
  technician: 'Name match',
  service: 'Service match',
  category: 'Category match',
  alias: 'Also known as',
}

export function TechnicianCard({ technician }: { technician: TechnicianSearchItem }) {
  return (
    <article className="card flex flex-col gap-3 p-5 transition hover:border-brand-300 hover:shadow-md">
      <div className="flex items-start justify-between gap-3">
        <div>
          <h3 className="text-lg font-bold text-brand-950">
            <Link to={`/technicians/${technician.technician_id}`} className="hover:underline">
              {technician.full_name}
            </Link>
          </h3>
          <p className="text-sm text-brand-500">{technician.area_name ?? 'Area not set'}</p>
        </div>
        <RatingStars
          rating={technician.average_rating}
          reviewCount={technician.review_count}
          size="sm"
        />
      </div>

      {technician.bio ? (
        <p className="line-clamp-2 text-sm text-brand-700">{technician.bio}</p>
      ) : (
        <p className="text-sm italic text-brand-400">No bio yet</p>
      )}

      {technician.matched_via ? (
        <p className="rounded-md bg-brand-50 px-3 py-2 text-xs text-brand-700">
          <span className="font-semibold">
            {MATCH_LABELS[technician.matched_via] ?? 'Match'}
          </span>
          {technician.matched_label ? `: “${technician.matched_label}”` : null}
          {technician.matched_service ? ` → ${technician.matched_service}` : null}
        </p>
      ) : null}

      <div className="mt-auto flex items-center justify-between border-t border-brand-100 pt-3">
        <p className="text-sm text-brand-700">
          Visit charge{' '}
          <span className="font-semibold text-brand-900">
            {formatMoney(technician.visit_charge)}
          </span>
        </p>
        <Link to={`/technicians/${technician.technician_id}`} className="btn-secondary px-3 py-1.5">
          View profile
        </Link>
      </div>
    </article>
  )
}
