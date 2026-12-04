import { formatDateTime } from '../../../lib/format'
import type { Review } from '../types'

export function ReviewCard({ review }: { review: Review }) {
  return (
    <li className="rounded-2xl border border-line bg-white p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="font-semibold text-ink">{review.customer_name}</p>
        <div className="flex items-center gap-1 text-accent" aria-label={`${review.rating} out of 5`}>
          {Array.from({ length: review.rating }, (_, index) => (
            <svg key={index} viewBox="0 0 20 20" className="h-4 w-4 fill-current" aria-hidden="true">
              <path d="M10 1.5l2.47 5.32 5.53.57-4.13 3.8 1.18 5.56L10 14.2l-5.05 2.55 1.18-5.56L2 7.39l5.53-.57z" />
            </svg>
          ))}
        </div>
      </div>
      <p className="mt-1 text-xs text-brand-500">
        {review.service_name} · {formatDateTime(review.created_at)}
      </p>
      {review.comment ? (
        <p className="mt-2 text-sm leading-6 text-brand-700">{review.comment}</p>
      ) : (
        <p className="mt-2 text-sm italic text-brand-400">No comment</p>
      )}
    </li>
  )
}
