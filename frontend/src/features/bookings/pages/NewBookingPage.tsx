import { useEffect, useMemo, useState, type FormEvent } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { Alert } from '../../../components/ui/Alert'
import { InlineSpinner } from '../../../components/ui/Spinner'
import { Spinner } from '../../../components/ui/Spinner'
import { catalogApi } from '../../catalog/api'
import type { TechnicianProfile } from '../../catalog/types'
import { ApiError } from '../../../lib/api'
import {
  SLOT_LABELS,
  addDays,
  formatDate,
  formatMoney,
  isoWeekdayOfDate,
  titleCase,
  todayIso,
} from '../../../lib/format'
import type { Slot } from '../../../types/common'
import { bookingsApi } from '../api'

const ALL_SLOTS: Slot[] = ['morning', 'noon', 'evening', 'night']

export function NewBookingPage() {
  const [searchParams] = useSearchParams()
  const navigate = useNavigate()

  const technicianId = Number(searchParams.get('technician_id') ?? '')
  const preselectedService = Number(searchParams.get('technician_service_id') ?? '') || null

  const [technician, setTechnician] = useState<TechnicianProfile | null>(null)
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState<string | null>(null)

  const [offeringId, setOfferingId] = useState<string>(preselectedService ? String(preselectedService) : '')
  const [date, setDate] = useState('')
  const [slot, setSlot] = useState<Slot | ''>('')
  const [note, setNote] = useState('')
  const [pending, setPending] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({})

  useEffect(() => {
    if (!Number.isFinite(technicianId) || technicianId <= 0) {
      setLoadError('No technician was selected.')
      setLoading(false)
      return
    }
    let active = true
    setLoading(true)
    catalogApi
      .technician(technicianId)
      .then(({ data }) => {
        if (active && data) setTechnician(data.technician)
      })
      .catch((err) => {
        if (active) {
          setLoadError(err instanceof ApiError ? err.message : 'Could not load this technician.')
        }
      })
      .finally(() => {
        if (active) setLoading(false)
      })
    return () => {
      active = false
    }
  }, [technicianId])

  const availableSlots = useMemo(() => {
    if (!technician || !date) return []
    const weekday = isoWeekdayOfDate(date)
    return ALL_SLOTS.filter((candidate) =>
      technician.schedule.some(
        (entry) =>
          entry.day_of_week === weekday &&
          entry.slot === candidate &&
          entry.is_available,
      ),
    )
  }, [technician, date])

  const nextAvailableDates = useMemo(() => {
    if (!technician) return []
    const workingDays = new Set(
      technician.schedule.filter((entry) => entry.is_available).map((entry) => entry.day_of_week),
    )
    const dates: string[] = []
    const start = todayIso()
    for (let index = 0; index < 30 && dates.length < 8; index += 1) {
      const iso = addDays(start, index)
      if (workingDays.has(isoWeekdayOfDate(iso))) dates.push(iso)
    }
    return dates
  }, [technician])

  const selectedOffering = technician?.services.find(
    (service) => service.technician_service_id === Number(offeringId),
  )
  const estimate =
    selectedOffering && technician
      ? Number(selectedOffering.price) + Number(technician.visit_charge ?? 0)
      : null

  async function handleSubmit(event: FormEvent) {
    event.preventDefault()
    setError(null)
    setFieldErrors({})

    const errors: Record<string, string> = {}
    if (!offeringId) errors.offering = 'Choose the service you want'
    if (!date) errors.date = 'Choose a date'
    else if (date < todayIso()) errors.date = 'The booking date cannot be in the past'
    if (!slot) errors.slot = 'Choose a time slot'
    setFieldErrors(errors)
    if (Object.keys(errors).length > 0) return

    setPending(true)
    try {
      const { data } = await bookingsApi.create({
        technician_service_id: Number(offeringId),
        booking_date: date,
        slot: slot as Slot,
        customer_note: note.trim() || undefined,
      })
      navigate(`/bookings/${data.booking.booking_id}`, {
        replace: true,
        state: { justCreated: true },
      })
    } catch (err) {
      if (err instanceof ApiError) {
        setError(err.message)
        setFieldErrors(err.fieldErrors)
      } else {
        setError('Could not create the booking. Please try again.')
      }
    } finally {
      setPending(false)
    }
  }

  if (loading) return <Spinner label="Loading the booking form…" />

  if (loadError || !technician) {
    return (
      <div className="page max-w-3xl">
        <Alert tone="error">{loadError ?? 'Technician not found'}</Alert>
        <Link to="/browse" className="btn-primary mt-6">
          Back to the technician list
        </Link>
      </div>
    )
  }

  return (
    <div className="page max-w-4xl">
      <Link
        to={`/technicians/${technician.technician_id}`}
        className="text-sm font-semibold text-brand-500 transition hover:text-ink"
      >
        ← {technician.full_name}
      </Link>

      <h1 className="page-heading mt-3">Book a service</h1>
      <p className="mt-3 max-w-xl text-sm leading-6 text-muted">
        Your request stays pending until {technician.full_name} accepts it. The slot is held
        until then.
      </p>

      <div className="mt-6 grid gap-6 lg:grid-cols-[1fr_300px]">
        <form onSubmit={handleSubmit} className="card space-y-5 p-6" noValidate>
          {error ? <Alert tone="error">{error}</Alert> : null}

          <div>
            <label className="label" htmlFor="technician_service_id">
              Service
            </label>
            <select
              id="technician_service_id"
              className="input"
              value={offeringId}
              disabled={Boolean(preselectedService)}
              onChange={(event) => {
                setOfferingId(event.target.value)
                setFieldErrors((current) => ({ ...current, offering: '' }))
              }}
            >
              <option value="">Choose a service</option>
              {technician.services.map((service) => (
                <option key={service.technician_service_id} value={service.technician_service_id}>
                  {service.service_name} — {formatMoney(service.price)}
                </option>
              ))}
            </select>
            {fieldErrors.offering ? (
              <p className="mt-1 text-xs font-medium text-red-600">{fieldErrors.offering}</p>
            ) : null}
          </div>

          <div>
            <label className="label" htmlFor="booking_date">
              Date
            </label>
            <input
              id="booking_date"
              type="date"
              className="input"
              min={todayIso()}
              value={date}
              onChange={(event) => {
                setDate(event.target.value)
                setSlot('')
                setFieldErrors((current) => ({ ...current, date: '', slot: '' }))
              }}
            />
            {fieldErrors.date ? (
              <p className="mt-1 text-xs font-medium text-red-600">{fieldErrors.date}</p>
            ) : null}

            {nextAvailableDates.length > 0 ? (
              <div className="mt-3">
                <p className="text-xs text-brand-500">Next available days</p>
                <div className="mt-2 flex flex-wrap gap-2">
                  {nextAvailableDates.map((available) => (
                    <button
                      key={available}
                      type="button"
                      onClick={() => {
                        setDate(available)
                        setSlot('')
                      }}
                      className={
                        date === available
                          ? 'btn-primary px-2 py-1 text-xs'
                          : 'btn-secondary px-2 py-1 text-xs'
                      }
                    >
                      {formatDate(available)}
                    </button>
                  ))}
                </div>
              </div>
            ) : null}
          </div>

          <div>
            <span className="label">Time slot</span>
            {!date ? (
              <p className="text-xs text-brand-500">Pick a date to see the available slots.</p>
            ) : availableSlots.length === 0 ? (
              <p className="rounded-2xl bg-accent-soft px-3.5 py-2.5 text-xs leading-5 text-[#8a3608]">
                {technician.full_name} does not work on that day. Please choose another date.
              </p>
            ) : (
              <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                {ALL_SLOTS.map((candidate) => {
                  const enabled = availableSlots.includes(candidate)
                  return (
                    <button
                      key={candidate}
                      type="button"
                      disabled={!enabled}
                      onClick={() => {
                        setSlot(candidate)
                        setFieldErrors((current) => ({ ...current, slot: '' }))
                      }}
                      className={
                        slot === candidate
                          ? 'btn-primary px-2 py-2 text-xs'
                          : enabled
                            ? 'btn-secondary px-2 py-2 text-xs'
                            : 'btn-secondary px-2 py-2 text-xs opacity-40'
                      }
                    >
                      {titleCase(candidate)}
                    </button>
                  )
                })}
              </div>
            )}
            {fieldErrors.slot ? (
              <p className="mt-1 text-xs font-medium text-red-600">{fieldErrors.slot}</p>
            ) : null}
          </div>

          <div>
            <label className="label" htmlFor="customer_note">
              Note for the technician (optional)
            </label>
            <textarea
              id="customer_note"
              className="input resize-y"
              rows={3}
              maxLength={1000}
              value={note}
              placeholder="e.g. Please bring a ladder, the tap is in the kitchen"
              onChange={(event) => setNote(event.target.value)}
            />
          </div>

          <button type="submit" className="btn-primary w-full" disabled={pending}>
            {pending ? <InlineSpinner /> : null}
            {pending ? 'Sending request…' : 'Send booking request'}
          </button>
        </form>

        <aside className="card h-fit space-y-3 p-5">
          <h2 className="font-bold text-brand-900">Estimate</h2>
          <div className="space-y-2 text-sm">
            <div className="flex justify-between text-brand-700">
              <span>Service price</span>
              <span>{selectedOffering ? formatMoney(selectedOffering.price) : '—'}</span>
            </div>
            <div className="flex justify-between text-brand-700">
              <span>Visit charge</span>
              <span>{formatMoney(technician.visit_charge)}</span>
            </div>
            <div className="flex justify-between border-t border-line pt-2 text-base font-bold text-brand-900">
              <span>Total</span>
              <span>{estimate !== null ? formatMoney(estimate) : '—'}</span>
            </div>
          </div>

          {date && slot ? (
            <p className="rounded-2xl bg-brand-100/70 px-3.5 py-2.5 text-xs leading-5 text-brand-700">
              {formatDate(date)} · {SLOT_LABELS[slot]}
            </p>
          ) : null}

          <p className="border-t border-line pt-3 text-xs text-brand-500">
            Payment is made directly to the technician after the job — HireATech does not
            take a commission in this prototype.
          </p>
        </aside>
      </div>
    </div>
  )
}
