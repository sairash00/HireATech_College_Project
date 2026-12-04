import { useEffect, useState } from 'react'
import { Alert } from '../../../components/ui/Alert'
import { InlineSpinner, Spinner } from '../../../components/ui/Spinner'
import { ApiError } from '../../../lib/api'
import { SLOT_LABELS, WEEKDAYS } from '../../../lib/format'
import type { Slot } from '../../../types/common'
import { technicianApi } from '../api'
import { ApprovalNotice } from '../components/ApprovalNotice'
import type { ScheduleEntry } from '../types'

const SLOTS: Slot[] = ['morning', 'noon', 'evening', 'night']

/** Key of one cell of the weekly grid. */
function cellKey(day: number, slot: Slot) {
  return `${day}:${slot}`
}

export function TechnicianSchedulePage() {
  const [grid, setGrid] = useState<Record<string, boolean>>({})
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [notice, setNotice] = useState<string | null>(null)

  async function load() {
    setLoading(true)
    setError(null)
    try {
      const { data } = await technicianApi.schedule()
      const entries: ScheduleEntry[] = data?.schedule ?? []
      const next: Record<string, boolean> = {}
      for (const entry of entries) {
        next[cellKey(entry.day_of_week, entry.slot)] = entry.is_available
      }
      setGrid(next)
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Could not load your schedule.')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    void load()
  }, [])

  function toggle(day: number, slot: Slot) {
    const key = cellKey(day, slot)
    setGrid((current) => ({ ...current, [key]: !current[key] }))
    setNotice(null)
  }

  async function save() {
    setSaving(true)
    setError(null)
    setNotice(null)
    try {
      // The endpoint replaces the whole grid, so all 28 cells are sent.
      const schedule = WEEKDAYS.flatMap((day) =>
        SLOTS.map((slot) => ({
          day_of_week: day.value,
          slot,
          is_available: Boolean(grid[cellKey(day.value, slot)]),
        })),
      )
      await technicianApi.setSchedule(schedule)
      setNotice('Your weekly schedule has been saved.')
      await load()
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Could not save your schedule.')
    } finally {
      setSaving(false)
    }
  }

  async function setDay(day: number, available: boolean) {
    const next = { ...grid }
    for (const slot of SLOTS) next[cellKey(day, slot)] = available
    setGrid(next)
  }

  if (loading) return <Spinner label="Loading your schedule…" />

  const availableCount = Object.values(grid).filter(Boolean).length

  return (
    <div className="page max-w-4xl">
      <p className="eyebrow">Technician</p>
      <h1 className="page-heading mt-2">Weekly schedule</h1>
      <p className="mt-3 max-w-2xl text-sm leading-6 text-muted">
        Tick the slots you work. A customer can only book a slot that is ticked, and
        changing the grid does not touch the bookings you already have.
      </p>

      <ApprovalNotice />

      {error ? (
        <div className="mt-4">
          <Alert tone="error">{error}</Alert>
        </div>
      ) : null}
      {notice ? (
        <div className="mt-4">
          <Alert tone="success">{notice}</Alert>
        </div>
      ) : null}

      <div className="card mt-6 overflow-x-auto p-4">
        <table className="w-full min-w-[560px] text-sm">
          <thead>
            <tr>
              <th className="px-2 py-2 text-left text-xs font-semibold uppercase tracking-wide text-brand-500">
                Day
              </th>
              {SLOTS.map((slot) => (
                <th
                  key={slot}
                  className="px-2 py-2 text-left text-xs font-semibold uppercase tracking-wide text-brand-500"
                >
                  {slot}
                </th>
              ))}
              <th className="px-2 py-2" />
            </tr>
          </thead>
          <tbody>
            {WEEKDAYS.map((day) => (
              <tr key={day.value}>
                <td className="px-2 py-2 font-medium text-brand-800">{day.long}</td>
                {SLOTS.map((slot) => {
                  const checked = Boolean(grid[cellKey(day.value, slot)])
                  return (
                    <td key={slot} className="px-2 py-2">
                      <label
                        className="flex cursor-pointer items-center gap-2"
                        title={SLOT_LABELS[slot]}
                      >
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={() => toggle(day.value, slot)}
                        />
                        <span className="sr-only">
                          {day.long} {SLOT_LABELS[slot]}
                        </span>
                      </label>
                    </td>
                  )
                })}
                <td className="px-2 py-2 text-right">
                  <button
                    type="button"
                    className="text-xs font-medium text-brand-600 hover:underline"
                    onClick={() => setDay(day.value, true)}
                  >
                    All
                  </button>
                  <span className="px-1 text-brand-300">|</span>
                  <button
                    type="button"
                    className="text-xs font-medium text-brand-600 hover:underline"
                    onClick={() => setDay(day.value, false)}
                  >
                    None
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="mt-4 flex items-center justify-between">
        <p className="text-sm text-brand-500">
          {availableCount} slot{availableCount === 1 ? '' : 's'} available per week.
        </p>
        <button type="button" className="btn-primary" disabled={saving} onClick={save}>
          {saving ? <InlineSpinner /> : null}
          {saving ? 'Saving…' : 'Save schedule'}
        </button>
      </div>
    </div>
  )
}
