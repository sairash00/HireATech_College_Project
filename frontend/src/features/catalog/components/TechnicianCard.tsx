import { ArrowUpRight, Star } from 'lucide-react'
import { Link } from 'react-router-dom'
import { formatMoney, toNumber } from '../../../lib/format'
import type { TechnicianSearchItem } from '../types'

const MATCH_LABELS: Record<string, string> = {
  technician: 'Name match',
  service: 'Service match',
  category: 'Category match',
  alias: 'Also known as',
}

const TECHNICIAN_IMAGES = [
  'https://images.unsplash.com/photo-1621905251189-08b45d6a269e?auto=format&fit=crop&w=900&q=80',
  'https://images.unsplash.com/photo-1581578731548-c64695cc6952?auto=format&fit=crop&w=900&q=80',
  'https://images.unsplash.com/photo-1503387762-592deb58ef4e?auto=format&fit=crop&w=900&q=80',
  'https://images.unsplash.com/photo-1607472586893-edb57bdc0e39?auto=format&fit=crop&w=900&q=80',
]

export function TechnicianCard({ technician }: { technician: TechnicianSearchItem }) {
  const image = TECHNICIAN_IMAGES[(technician.technician_id - 1) % TECHNICIAN_IMAGES.length]
  const rating = technician.average_rating ? toNumber(technician.average_rating) : null

  return (
    <article className="card card-hover group overflow-hidden">
      <Link
        to={`/technicians/${technician.technician_id}`}
        className="block focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-accent"
        aria-label={`View ${technician.full_name}'s profile`}
      >
        <div className="relative aspect-[16/10] overflow-hidden bg-brand-100">
          <img
            src={image}
            alt={`${technician.full_name}, home-service technician`}
            className="h-full w-full object-cover transition-transform duration-300 ease-out group-hover:scale-[1.03]"
            loading="lazy"
          />

          <span className="absolute left-3 top-3 inline-flex items-center gap-1 rounded-full bg-white px-2.5 py-1 text-xs font-bold text-ink">
            <Star size={12} fill="#FF5A0A" stroke="#FF5A0A" />
            {rating !== null ? rating.toFixed(1) : 'New'}
            <span className="font-medium text-brand-400">
              ({technician.review_count ?? 0})
            </span>
          </span>

          <span className="absolute right-3 top-3 rounded-full bg-ink px-2.5 py-1 text-xs font-semibold text-white">
            Visit {formatMoney(technician.visit_charge)}
          </span>
        </div>

        <div className="p-4">
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <h3 className="truncate text-lg font-bold tracking-[-0.02em] text-ink">
                {technician.full_name}
              </h3>
              <p className="mt-0.5 text-sm text-brand-500">
                {technician.area_name ?? 'Area not set'}
              </p>
            </div>
            <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full border border-line text-ink transition group-hover:border-ink group-hover:bg-ink group-hover:text-white">
              <ArrowUpRight size={17} strokeWidth={1.8} />
            </span>
          </div>

          {technician.bio ? (
            <p className="mt-3 line-clamp-2 text-sm leading-6 text-muted">{technician.bio}</p>
          ) : (
            <p className="mt-3 text-sm italic text-brand-400">No bio yet</p>
          )}

          {technician.matched_via ? (
            <p className="mt-3 rounded-full bg-brand-100 px-3 py-1.5 text-xs text-brand-600">
              <span className="font-semibold text-ink">
                {MATCH_LABELS[technician.matched_via] ?? 'Match'}
              </span>
              {technician.matched_label ? `: “${technician.matched_label}”` : null}
              {technician.matched_service ? ` → ${technician.matched_service}` : null}
            </p>
          ) : null}
        </div>
      </Link>
    </article>
  )
}
