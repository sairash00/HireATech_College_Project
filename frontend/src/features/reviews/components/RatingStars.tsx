import { toNumber } from '../../../lib/format'

function Star({ filled, half = false }: { filled: boolean; half?: boolean }) {
  const gradientId = `half-${filled}-${half}`
  return (
    <svg viewBox="0 0 20 20" className="h-4 w-4" aria-hidden="true">
      {half ? (
        <>
          <defs>
            <linearGradient id={gradientId}>
              <stop offset="50%" stopColor="currentColor" />
              <stop offset="50%" stopColor="transparent" />
            </linearGradient>
          </defs>
          <path
            fill={`url(#${gradientId})`}
            d="M10 1.5l2.47 5.32 5.53.57-4.13 3.8 1.18 5.56L10 14.2l-5.05 2.55 1.18-5.56L2 7.39l5.53-.57z"
            stroke="currentColor"
            strokeWidth="1"
          />
        </>
      ) : (
        <path
          fill={filled ? 'currentColor' : 'none'}
          stroke="currentColor"
          strokeWidth="1"
          d="M10 1.5l2.47 5.32 5.53.57-4.13 3.8 1.18 5.56L10 14.2l-5.05 2.55 1.18-5.56L2 7.39l5.53-.57z"
        />
      )}
    </svg>
  )
}

/** Shows the average rating (1–5) as stars. `null` means "no reviews yet". */
export function RatingStars({
  rating,
  reviewCount,
  size = 'md',
}: {
  rating: string | number | null | undefined
  reviewCount?: string | number
  size?: 'sm' | 'md'
}) {
  const value = rating === null || rating === undefined ? null : toNumber(rating)
  const count = reviewCount === undefined ? null : toNumber(reviewCount)

  if (value === null) {
    return <span className="text-xs text-brand-400">No reviews yet</span>
  }

  const stars = [1, 2, 3, 4, 5].map((position) => {
    const filled = value >= position
    const half = !filled && value >= position - 0.5
    return <Star key={position} filled={filled} half={half} />
  })

  return (
    <span
      className={`inline-flex items-center gap-1 text-accent-500 ${
        size === 'sm' ? 'text-xs' : 'text-sm'
      }`}
    >
      <span className="flex">{stars}</span>
      <span className="font-semibold text-brand-800">{value.toFixed(1)}</span>
      {count !== null ? (
        <span className="text-brand-500">({count} review{count === 1 ? '' : 's'})</span>
      ) : null}
    </span>
  )
}
