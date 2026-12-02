/** Formatting helpers for the HireATech UI. */

/**
 * The whole platform runs on Birtamod time. Booking dates come back from
 * PostgreSQL as a timestamp at local midnight, so they must be rendered in
 * this zone — otherwise a browser outside Nepal would show the day before.
 */
export const PLATFORM_TIME_ZONE = 'Asia/Kathmandu'

/**
 * The backend returns PostgreSQL NUMERIC columns as strings (e.g. `"700.00"`),
 * so every money/number field must be parsed before arithmetic.
 */
export function toNumber(value: string | number | null | undefined): number {
  if (value === null || value === undefined || value === '') return 0
  const parsed = typeof value === 'number' ? value : Number.parseFloat(value)
  return Number.isFinite(parsed) ? parsed : 0
}

/** Prices are shown in Nepali Rupees (the project is based in Birtamod, Jhapa). */
export function formatMoney(value: string | number | null | undefined): string {
  const amount = toNumber(value)
  return `Rs. ${amount.toLocaleString('en-US', {
    minimumFractionDigits: 0,
    maximumFractionDigits: 2,
  })}`
}

export function formatDate(value: string | null | undefined): string {
  if (!value) return '—'

  // A plain YYYY-MM-DD value is already a calendar date — never shift it.
  if (/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    const [year, month, day] = value.split('-').map(Number)
    return new Date(year, month - 1, day).toLocaleDateString('en-GB', {
      weekday: 'short',
      day: 'numeric',
      month: 'short',
      year: 'numeric',
    })
  }

  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return '—'
  return date.toLocaleDateString('en-GB', {
    timeZone: PLATFORM_TIME_ZONE,
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  })
}

export function formatDateTime(value: string | null | undefined): string {
  if (!value) return '—'
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return '—'
  return date.toLocaleString('en-GB', {
    timeZone: PLATFORM_TIME_ZONE,
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  })
}

/** `YYYY-MM-DD` for the `<input type="date">` booking form (platform time). */
export function todayIso(): string {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: PLATFORM_TIME_ZONE,
  }).format(new Date())
}

/** ISO weekday (1 = Monday … 7 = Sunday) used by the technician schedule. */
export function isoWeekday(date: Date): number {
  const day = date.getDay()
  return day === 0 ? 7 : day
}

/**
 * The weekday of a plain `YYYY-MM-DD` calendar date (1 = Monday … 7 = Sunday).
 *
 * The maths runs in UTC so the answer never depends on the browser timezone —
 * a date is a date, not an instant.
 */
export function isoWeekdayOfDate(iso: string): number {
  const [year, month, day] = iso.split('-').map(Number)
  if (!Number.isFinite(year) || !Number.isFinite(month) || !Number.isFinite(day)) return 0
  const weekday = new Date(Date.UTC(year, month - 1, day)).getUTCDay()
  return weekday === 0 ? 7 : weekday
}

/** Adds calendar days to a `YYYY-MM-DD` string (also timezone independent). */
export function addDays(iso: string, days: number): string {
  const [year, month, day] = iso.split('-').map(Number)
  if (!Number.isFinite(year) || !Number.isFinite(month) || !Number.isFinite(day)) return iso
  const stamp = Date.UTC(year, month - 1, day) + days * 86_400_000
  return new Date(stamp).toISOString().slice(0, 10)
}

export const SLOT_LABELS: Record<string, string> = {
  morning: 'Morning (8am – 11am)',
  noon: 'Noon (11am – 2pm)',
  evening: 'Evening (2pm – 5pm)',
  night: 'Night (5pm – 8pm)',
}

export const WEEKDAYS: { value: number; short: string; long: string }[] = [
  { value: 1, short: 'Mon', long: 'Monday' },
  { value: 2, short: 'Tue', long: 'Tuesday' },
  { value: 3, short: 'Wed', long: 'Wednesday' },
  { value: 4, short: 'Thu', long: 'Thursday' },
  { value: 5, short: 'Fri', long: 'Friday' },
  { value: 6, short: 'Sat', long: 'Saturday' },
  { value: 7, short: 'Sun', long: 'Sunday' },
]

export function titleCase(value: string): string {
  return value
    .split(/[\s_]+/)
    .filter(Boolean)
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1).toLowerCase())
    .join(' ')
}
