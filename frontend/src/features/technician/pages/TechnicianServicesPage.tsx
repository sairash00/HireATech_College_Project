import { useEffect, useState, type FormEvent } from 'react'
import { Alert } from '../../../components/ui/Alert'
import { InlineSpinner, Spinner } from '../../../components/ui/Spinner'
import { catalogApi } from '../../catalog/api'
import { ApiError } from '../../../lib/api'
import { formatMoney } from '../../../lib/format'
import { technicianApi } from '../api'
import { ApprovalNotice } from '../components/ApprovalNotice'
import type { CatalogService } from '../../catalog/types'
import type { OfferedService, TechnicianCategory } from '../types'

export function TechnicianServicesPage() {
  const [offerings, setOfferings] = useState<OfferedService[]>([])
  const [categories, setCategories] = useState<TechnicianCategory[]>([])
  const [eligibleServices, setEligibleServices] = useState<CatalogService[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [notice, setNotice] = useState<string | null>(null)

  // Add-service form
  const [serviceId, setServiceId] = useState('')
  const [price, setPrice] = useState('')
  const [adding, setAdding] = useState(false)
  const [formError, setFormError] = useState<string | null>(null)

  async function load() {
    setLoading(true)
    setError(null)
    try {
      const [servicesResponse, profileResponse] = await Promise.all([
        technicianApi.services(),
        technicianApi.profile(),
      ])
      const services = servicesResponse.data?.services ?? []
      setOfferings(services)
      const profileCategories = profileResponse.data?.profile.categories ?? []
      setCategories(profileCategories)

      // Only the services inside the chosen categories can be offered.
      const eligible = await Promise.all(
        profileCategories.map((category) =>
          catalogApi.servicesByCategory(category.category_id).then(
            (response) => response.data?.services ?? [],
            () => [],
          ),
        ),
      )
      setEligibleServices(eligible.flat())
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Could not load your services.')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    void load()
  }, [])

  async function addService(event: FormEvent) {
    event.preventDefault()
    setFormError(null)
    setNotice(null)

    if (!serviceId) {
      setFormError('Choose a service.')
      return
    }
    if (price === '' || Number.isNaN(Number(price)) || Number(price) < 0) {
      setFormError('Enter a price of 0 or more.')
      return
    }

    setAdding(true)
    try {
      await technicianApi.addService(Number(serviceId), Number(price))
      setServiceId('')
      setPrice('')
      setNotice('The service has been added to your offerings.')
      // The add endpoint does not return the service name, so the list is re-read.
      await load()
    } catch (err) {
      setFormError(err instanceof ApiError ? err.message : 'Could not add the service.')
    } finally {
      setAdding(false)
    }
  }

  async function updatePrice(offering: OfferedService, nextPrice: string) {
    setError(null)
    setNotice(null)
    try {
      await technicianApi.updateService(offering.technician_service_id, {
        price: Number(nextPrice),
      })
      setNotice(`The price of “${offering.service_name}” has been updated.`)
      await load()
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Could not update the price.')
    }
  }

  async function setActive(offering: OfferedService, isActive: boolean) {
    setError(null)
    setNotice(null)
    try {
      await technicianApi.updateService(offering.technician_service_id, { is_active: isActive })
      setNotice(
        isActive
          ? `“${offering.service_name}” is offered again.`
          : `“${offering.service_name}” is no longer offered.`,
      )
      await load()
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Could not update the offering.')
    }
  }

  async function remove(offering: OfferedService) {
    setError(null)
    setNotice(null)
    try {
      await technicianApi.removeService(offering.technician_service_id)
      setNotice(`“${offering.service_name}” is no longer offered.`)
      await load()
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Could not remove the offering.')
    }
  }
  if (loading) return <Spinner label="Loading your services…" />

  const activeOfferings = offerings.filter((offering) => offering.is_active)
  const inactiveOfferings = offerings.filter((offering) => !offering.is_active)
  const offeredServiceIds = new Set(activeOfferings.map((offering) => offering.service_id))
  const addableServices = eligibleServices.filter((service) => !offeredServiceIds.has(service.service_id))

  return (
    <div className="page max-w-4xl">
      <p className="eyebrow">Technician</p>
      <h1 className="page-heading mt-2">Services and prices</h1>
      <p className="mt-3 max-w-2xl text-sm leading-6 text-muted">
        The services you offer and what you charge for each of them. The estimate a customer
        sees is this price plus your visit charge.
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

      <form onSubmit={addService} className="card mt-6 p-5">
        <h2 className="text-lg font-bold">Add a service</h2>

        {categories.length === 0 ? (
          <p className="mt-3 text-sm text-brand-500">
            Choose at least one category first — the services you can offer come from your
            categories.
          </p>
        ) : (
          <>
            <div className="mt-4 grid gap-3 sm:grid-cols-[minmax(0,1fr)_140px_auto] sm:items-end">
              <div>
                <label className="label" htmlFor="service_id">
                  Service
                </label>
                <select
                  id="service_id"
                  className="input"
                  value={serviceId}
                  onChange={(event) => setServiceId(event.target.value)}
                >
                  <option value="">Choose a service</option>
                  {addableServices.map((service) => (
                    <option key={service.service_id} value={service.service_id}>
                      {service.service_name}
                    </option>
                  ))}
                </select>
                {addableServices.length === 0 ? (
                  <p className="mt-1 text-xs text-brand-400">
                    You already offer every service of your categories.
                  </p>
                ) : null}
              </div>

              <div>
                <label className="label" htmlFor="price">
                  Price (Rs.)
                </label>
                <input
                  id="price"
                  className="input"
                  type="number"
                  min={0}
                  step="0.01"
                  value={price}
                  onChange={(event) => setPrice(event.target.value)}
                />
              </div>

              <button type="submit" className="btn-primary" disabled={adding}>
                {adding ? <InlineSpinner /> : null}
                {adding ? 'Adding…' : 'Add service'}
              </button>
            </div>

            {formError ? (
              <div className="mt-3">
                <Alert tone="error">{formError}</Alert>
              </div>
            ) : null}
          </>
        )}
      </form>

      <section className="mt-8">
        <h2 className="text-xl font-bold">Your offerings</h2>

        {activeOfferings.length === 0 ? (
          <div className="card mt-3 p-5 text-sm text-brand-500">
            You do not offer any service yet.
          </div>
        ) : (
          <ul className="mt-3 grid gap-3">
            {activeOfferings.map((offering) => (
              <OfferingRow
                key={offering.technician_service_id}
                offering={offering}
                onSavePrice={(next) => updatePrice(offering, next)}
                onDeactivate={() => remove(offering)}
              />
            ))}
          </ul>
        )}
      </section>

      {inactiveOfferings.length > 0 ? (
        <section className="mt-8">
          <h2 className="text-xl font-bold">Not offered any more</h2>
          <p className="mt-1 text-sm text-brand-500">
            These stay in the list for the bookings that already reference them.
          </p>
          <ul className="mt-3 grid gap-3">
            {inactiveOfferings.map((offering) => (
              <li
                key={offering.technician_service_id}
                className="card flex flex-wrap items-center justify-between gap-3 p-4"
              >
                <div>
                  <p className="font-medium text-brand-700">{offering.service_name}</p>
                  <p className="text-xs text-brand-400">
                    {offering.category_name} · {formatMoney(offering.price)}
                  </p>
                </div>
                <button
                  type="button"
                  className="btn-secondary min-h-9 px-3.5 py-1.5 text-xs"
                  onClick={() => setActive(offering, true)}
                >
                  Offer again
                </button>
              </li>
            ))}
          </ul>
        </section>
      ) : null}
    </div>
  )
}

function OfferingRow({
  offering,
  onSavePrice,
  onDeactivate,
}: {
  offering: OfferedService
  onSavePrice: (price: string) => void
  onDeactivate: () => void
}) {
  const [price, setPrice] = useState(offering.price)
  const [dirty, setDirty] = useState(false)

  useEffect(() => {
    setPrice(offering.price)
    setDirty(false)
  }, [offering.price])

  return (
    <li className="card flex flex-wrap items-center justify-between gap-3 p-4">
      <div className="min-w-[160px]">
        <p className="font-medium text-brand-900">{offering.service_name}</p>
        <p className="text-xs text-brand-400">{offering.category_name}</p>
      </div>

      <div className="flex items-center gap-2">
        <label className="sr-only" htmlFor={`price-${offering.technician_service_id}`}>
          Price for {offering.service_name}
        </label>
        <input
          id={`price-${offering.technician_service_id}`}
          className="input w-32"
          type="number"
          min={0}
          step="0.01"
          value={price}
          onChange={(event) => {
            setPrice(event.target.value)
            setDirty(true)
          }}
        />
        <button
          type="button"
          className={
            dirty
              ? 'btn-primary min-h-9 px-3.5 py-1.5 text-xs'
              : 'btn-secondary min-h-9 px-3.5 py-1.5 text-xs'
          }
          disabled={!dirty || price === '' || Number(price) < 0}
          onClick={() => onSavePrice(price)}
        >
          Save
        </button>
        <button
          type="button"
          className="btn-secondary min-h-9 px-3.5 py-1.5 text-xs"
          onClick={onDeactivate}
        >
          Stop offering
        </button>
      </div>
    </li>
  )
}
