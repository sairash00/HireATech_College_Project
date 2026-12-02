import { formatDateTime, titleCase } from '../../../lib/format'
import type { BookingHistoryEntry } from '../types'

/** The audit trail of a booking (from `booking_status_history`). */
export function BookingStatusTimeline({ history }: { history: BookingHistoryEntry[] }) {
  if (!history || history.length === 0) {
    return <p className="text-sm text-brand-500">No status changes recorded yet.</p>
  }

  return (
    <ol className="space-y-4">
      {history.map((entry, index) => (
        <li key={`${entry.changed_at}-${index}`} className="flex gap-3">
          <div className="flex flex-col items-center">
            <span className="mt-1 h-2.5 w-2.5 rounded-full bg-brand-600" />
            {index < history.length - 1 ? (
              <span className="w-px flex-1 bg-brand-100" />
            ) : null}
          </div>
          <div className="pb-1">
            <p className="text-sm font-semibold text-brand-900">
              {entry.old_status ? `${titleCase(entry.old_status)} → ` : ''}
              {titleCase(entry.new_status)}
            </p>
            {entry.reason ? <p className="text-sm text-brand-600">{entry.reason}</p> : null}
            <p className="text-xs text-brand-400">{formatDateTime(entry.changed_at)}</p>
          </div>
        </li>
      ))}
    </ol>
  )
}
