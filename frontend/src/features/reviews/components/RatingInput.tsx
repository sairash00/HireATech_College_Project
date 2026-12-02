import { useState } from 'react'

/** Clickable 1–5 star picker used by the review form. */
export function RatingInput({
  value,
  onChange,
}: {
  value: number
  onChange: (rating: number) => void
}) {
  const [hovered, setHovered] = useState<number | null>(null)
  const shown = hovered ?? value

  return (
    <div className="flex items-center gap-1" role="radiogroup" aria-label="Rating">
      {[1, 2, 3, 4, 5].map((position) => (
        <button
          key={position}
          type="button"
          role="radio"
          aria-checked={value === position}
          aria-label={`${position} star${position === 1 ? '' : 's'}`}
          className="p-1 text-accent-500 transition hover:scale-110"
          onMouseEnter={() => setHovered(position)}
          onMouseLeave={() => setHovered(null)}
          onClick={() => onChange(position)}
        >
          <svg viewBox="0 0 20 20" className="h-7 w-7" aria-hidden="true">
            <path
              fill={position <= shown ? 'currentColor' : 'none'}
              stroke="currentColor"
              strokeWidth="1"
              d="M10 1.5l2.47 5.32 5.53.57-4.13 3.8 1.18 5.56L10 14.2l-5.05 2.55 1.18-5.56L2 7.39l5.53-.57z"
            />
          </svg>
        </button>
      ))}
      <span className="ml-2 text-sm text-brand-600">
        {value ? `${value} / 5` : 'Pick a rating'}
      </span>
    </div>
  )
}
