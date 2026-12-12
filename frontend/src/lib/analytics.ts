/**
 * Small aggregation helpers shared by the technician and admin dashboards.
 * Everything is bucketed in the browser's local calendar so a Monday–Sunday
 * week matches what the person reading the chart expects.
 */

export interface WeekBucket {
  start: Date
  end: Date
  label: string
  value: number
}

/** Parses a plain `YYYY-MM-DD` as a calendar date, not a UTC instant. */
export function toLocalDate(value: string): Date {
  if (/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    const [year, month, day] = value.split('-').map(Number)
    return new Date(year, month - 1, day)
  }
  return new Date(value)
}

export function startOfWeek(date: Date): Date {
  const copy = new Date(date)
  copy.setHours(0, 0, 0, 0)
  copy.setDate(copy.getDate() - ((copy.getDay() + 6) % 7))
  return copy
}

/** Buckets records into the last `weeks` Monday–Sunday windows. */
export function weeklyBuckets<T>(
  items: T[],
  weeks: number,
  dateOf: (item: T) => Date,
  valueOf: (item: T) => number = () => 1,
): WeekBucket[] {
  const current = startOfWeek(new Date())
  const buckets = Array.from({ length: weeks }, (_, index) => {
    const start = new Date(current)
    start.setDate(current.getDate() - (weeks - 1 - index) * 7)
    const end = new Date(start)
    end.setDate(start.getDate() + 7)
    return { start, end, label: `${start.getDate()}/${start.getMonth() + 1}`, value: 0 }
  })

  for (const item of items) {
    const date = dateOf(item)
    if (Number.isNaN(date.getTime())) continue
    const bucket = buckets.find((candidate) => date >= candidate.start && date < candidate.end)
    if (bucket) bucket.value += valueOf(item)
  }
  return buckets
}
