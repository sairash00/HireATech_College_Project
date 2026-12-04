import { useEffect, useState, type FormEvent } from 'react'
import { useSearchParams } from 'react-router-dom'
import { Alert } from '../../../components/ui/Alert'
import { EmptyState } from '../../../components/ui/EmptyState'
import { InlineSpinner, Spinner } from '../../../components/ui/Spinner'
import { StatusBadge } from '../../../components/ui/StatusBadge'
import { ApiError } from '../../../lib/api'
import { adminApi } from '../api'
import type { AdminCategory, AdminService } from '../types'

export function AdminServicesPage() {
  const [searchParams, setSearchParams] = useSearchParams()
  const categoryFilter = searchParams.get('category_id') ?? ''

  const [categories, setCategories] = useState<AdminCategory[]>([])
  const [services, setServices] = useState<AdminService[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [notice, setNotice] = useState<string | null>(null)

  // Create form
  const [categoryId, setCategoryId] = useState('')
  const [name, setName] = useState('')
  const [description, setDescription] = useState('')
  const [creating, setCreating] = useState(false)

  useEffect(() => {
    let active = true
    adminApi
      .categories()
      .then(({ data }) => {
        if (active && data) setCategories(data.categories)
      })
      .catch(() => undefined)
    return () => {
      active = false
    }
  }, [])

  async function loadServices() {
    setLoading(true)
    setError(null)
    try {
      const { data } = await adminApi.services(
        categoryFilter ? { category_id: Number(categoryFilter) } : {},
      )
      setServices(data?.services ?? [])
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Could not load the services.')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    void loadServices()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [categoryFilter])

  function handleFilter(event: { target: { value: string } }) {
    const params = new URLSearchParams(searchParams)
    if (event.target.value) params.set('category_id', event.target.value)
    else params.delete('category_id')
    setSearchParams(params)
  }

  async function create(event: FormEvent) {
    event.preventDefault()
    setError(null)
    setNotice(null)
    if (!categoryId) {
      setError('Choose a category first.')
      return
    }
    if (name.trim().length < 2) {
      setError('The service name must be at least 2 characters.')
      return
    }
    setCreating(true)
    try {
      await adminApi.createService({
        category_id: Number(categoryId),
        service_name: name.trim(),
        description: description.trim() || undefined,
      })
      setName('')
      setDescription('')
      setNotice('The service has been created.')
      await loadServices()
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Could not create the service.')
    } finally {
      setCreating(false)
    }
  }

  async function update(
    service: AdminService,
    payload: { category_id?: number; service_name?: string; description?: string; is_active?: boolean },
  ) {
    setError(null)
    setNotice(null)
    try {
      await adminApi.updateService(service.service_id, payload)
      setNotice(`“${service.service_name}” has been updated.`)
      await loadServices()
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Could not update the service.')
    }
  }

  async function deactivate(service: AdminService) {
    setError(null)
    setNotice(null)
    try {
      await adminApi.deleteService(service.service_id)
      setNotice(`“${service.service_name}” has been deactivated.`)
      await loadServices()
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Could not deactivate the service.')
    }
  }

  return (
    <div className="page max-w-5xl">
      <p className="eyebrow">Admin</p>
      <h1 className="page-heading mt-2">Services</h1>
      <p className="mt-3 max-w-2xl text-sm leading-6 text-muted">
        The predefined services. Technicians pick from this list and set their own price; a
        service is deactivated rather than deleted so old bookings keep their reference.
      </p>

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

      <form onSubmit={create} className="card mt-6 space-y-3 p-5">
        <h2 className="text-lg font-bold">Create a service</h2>
        <div className="grid gap-3 sm:grid-cols-2">
          <div>
            <label className="label" htmlFor="service_category">
              Category
            </label>
            <select
              id="service_category"
              className="input"
              value={categoryId}
              onChange={(event) => setCategoryId(event.target.value)}
            >
              <option value="">Choose a category</option>
              {categories
                .filter((category) => category.is_active)
                .map((category) => (
                  <option key={category.category_id} value={category.category_id}>
                    {category.category_name}
                  </option>
                ))}
            </select>
          </div>
          <div>
            <label className="label" htmlFor="service_name">
              Name
            </label>
            <input
              id="service_name"
              className="input"
              value={name}
              maxLength={120}
              onChange={(event) => setName(event.target.value)}
            />
          </div>
        </div>
        <div>
          <label className="label" htmlFor="service_description">
            Description (optional)
          </label>
          <input
            id="service_description"
            className="input"
            value={description}
            maxLength={2000}
            onChange={(event) => setDescription(event.target.value)}
          />
        </div>
        <button type="submit" className="btn-primary" disabled={creating}>
          {creating ? <InlineSpinner /> : null}
          {creating ? 'Creating…' : 'Create service'}
        </button>
      </form>

      <div className="mt-6 flex flex-wrap items-center gap-3">
        <label className="text-sm font-medium text-brand-700" htmlFor="filter_category">
          Category
        </label>
        <select
          id="filter_category"
          className="input w-56"
          value={categoryFilter}
          onChange={handleFilter}
        >
          <option value="">All categories</option>
          {categories.map((category) => (
            <option key={category.category_id} value={category.category_id}>
              {category.category_name}
            </option>
          ))}
        </select>
      </div>

      <div className="mt-4">
        {loading ? (
          <Spinner label="Loading services…" />
        ) : services.length === 0 ? (
          <EmptyState title="No services" description="Create one above or pick another category." />
        ) : (
          <ul className="grid gap-3">
            {services.map((service) => (
              <ServiceRow
                key={service.service_id}
                service={service}
                categories={categories}
                onSave={(payload) => update(service, payload)}
                onDeactivate={() => deactivate(service)}
              />
            ))}
          </ul>
        )}
      </div>
    </div>
  )
}

function ServiceRow({
  service,
  categories,
  onSave,
  onDeactivate,
}: {
  service: AdminService
  categories: AdminCategory[]
  onSave: (payload: {
    category_id?: number
    service_name?: string
    description?: string
    is_active?: boolean
  }) => void
  onDeactivate: () => void
}) {
  const [name, setName] = useState(service.service_name)
  const [description, setDescription] = useState(service.description ?? '')
  const [categoryId, setCategoryId] = useState(String(service.category_id))
  const [dirty, setDirty] = useState(false)

  useEffect(() => {
    setName(service.service_name)
    setDescription(service.description ?? '')
    setCategoryId(String(service.category_id))
    setDirty(false)
  }, [service.service_name, service.description, service.category_id])

  return (
    <li className="card p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <p className="font-semibold text-brand-900">{service.service_name}</p>
          <p className="text-xs text-brand-500">{service.category_name}</p>
        </div>
        <StatusBadge status={service.is_active ? 'active' : 'deactivated'} />
      </div>

      <div className="mt-3 grid gap-2 sm:grid-cols-[1fr_1fr_150px_auto]">
        <input
          className="input"
          value={name}
          aria-label={`Name for ${service.service_name}`}
          onChange={(event) => {
            setName(event.target.value)
            setDirty(true)
          }}
        />
        <input
          className="input"
          value={description}
          placeholder="Description"
          aria-label={`Description for ${service.service_name}`}
          onChange={(event) => {
            setDescription(event.target.value)
            setDirty(true)
          }}
        />
        <select
          className="input"
          value={categoryId}
          aria-label={`Category for ${service.service_name}`}
          onChange={(event) => {
            setCategoryId(event.target.value)
            setDirty(true)
          }}
        >
          {categories.map((category) => (
            <option key={category.category_id} value={category.category_id}>
              {category.category_name}
            </option>
          ))}
        </select>
        <div className="flex gap-2">
          <button
            type="button"
            className={
              dirty
                ? 'btn-primary min-h-9 px-3.5 py-1.5 text-xs'
                : 'btn-secondary min-h-9 px-3.5 py-1.5 text-xs'
            }
            disabled={!dirty || name.trim().length < 2}
            onClick={() =>
              onSave({
                category_id: Number(categoryId),
                service_name: name.trim(),
                description: description.trim(),
              })
            }
          >
            Save
          </button>
          {service.is_active ? (
            <button
              type="button"
              className="btn-secondary min-h-9 px-3.5 py-1.5 text-xs"
              onClick={onDeactivate}
            >
              Deactivate
            </button>
          ) : (
            <button
              type="button"
              className="btn-secondary min-h-9 px-3.5 py-1.5 text-xs"
              onClick={() => onSave({ is_active: true })}
            >
              Reactivate
            </button>
          )}
        </div>
      </div>
    </li>
  )
}
