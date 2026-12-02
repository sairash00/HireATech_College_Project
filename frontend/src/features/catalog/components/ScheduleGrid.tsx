import { SLOT_LABELS, WEEKDAYS } from '../../../lib/format'
import type { ScheduleEntry } from '../../catalog/types'

/** The weekly availability grid of a technician. */
export function ScheduleGrid({ schedule }: { schedule: ScheduleEntry[] }) {
  const slots = ['morning', 'noon', 'evening', 'night'] as const
  const isAvailable = (day: number, slot: string) =>
    schedule.some((entry) => entry.day_of_week === day && entry.slot === slot && entry.is_available)

  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-[520px] border-separate border-spacing-0 text-sm">
        <thead>
          <tr>
            <th className="w-24 px-2 py-2 text-left text-xs font-semibold uppercase tracking-wide text-brand-500">
              Day
            </th>
            {slots.map((slot) => (
              <th
                key={slot}
                className="px-2 py-2 text-left text-xs font-semibold uppercase tracking-wide text-brand-500"
              >
                {slot}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {WEEKDAYS.map((day) => (
            <tr key={day.value}>
              <td className="border-t border-brand-100 px-2 py-2 font-medium text-brand-800">
                {day.long}
              </td>
              {slots.map((slot) => {
                const available = isAvailable(day.value, slot)
                return (
                  <td key={slot} className="border-t border-brand-100 px-2 py-2">
                    <span
                      className={
                        available
                          ? 'badge bg-emerald-50 text-emerald-800 ring-1 ring-emerald-200'
                          : 'badge bg-slate-50 text-slate-400 ring-1 ring-slate-200'
                      }
                      title={SLOT_LABELS[slot]}
                    >
                      {available ? 'Available' : 'Not available'}
                    </span>
                  </td>
                )
              })}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}
