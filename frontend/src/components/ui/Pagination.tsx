export function Pagination({
  page,
  limit,
  total,
  onPageChange,
}: {
  page: number
  limit: number
  total: number
  onPageChange: (page: number) => void
}) {
  const totalPages = Math.max(1, Math.ceil(total / Math.max(limit, 1)))
  if (total === 0) return null

  const from = (page - 1) * limit + 1
  const to = Math.min(page * limit, total)

  return (
    <div className="flex flex-col items-center justify-between gap-3 sm:flex-row">
      <p className="text-xs text-brand-600">
        Showing <span className="font-semibold">{from}</span>–<span className="font-semibold">{to}</span> of{' '}
        <span className="font-semibold">{total}</span>
      </p>
      <div className="flex items-center gap-1">
        <button
          type="button"
          className="btn-secondary min-h-9 px-3 py-1 text-xs"
          disabled={page <= 1}
          onClick={() => onPageChange(page - 1)}
        >
          Previous
        </button>
        {Array.from({ length: totalPages }, (_, index) => index + 1)
          .filter(
            (candidate) =>
              candidate === 1 ||
              candidate === totalPages ||
              Math.abs(candidate - page) <= 1,
          )
          .map((candidate, index, visible) => {
            const previous = visible[index - 1]
            const gap = previous !== undefined && candidate - previous > 1
            return (
              <span key={candidate} className="flex items-center gap-1">
                {gap ? <span className="px-1 text-brand-400">…</span> : null}
                <button
                  type="button"
                  onClick={() => onPageChange(candidate)}
                  className={
                    candidate === page
                      ? 'btn min-h-9 bg-ink px-3 py-1 text-xs text-white'
                      : 'btn-secondary min-h-9 px-3 py-1 text-xs'
                  }
                >
                  {candidate}
                </button>
              </span>
            )
          })}
        <button
          type="button"
          className="btn-secondary min-h-9 px-3 py-1 text-xs"
          disabled={page >= totalPages}
          onClick={() => onPageChange(page + 1)}
        >
          Next
        </button>
      </div>
    </div>
  )
}
