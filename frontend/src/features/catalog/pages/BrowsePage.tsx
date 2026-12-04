import { Search, SlidersHorizontal } from 'lucide-react'
import { useEffect, useState, type FormEvent } from 'react'
import { useSearchParams } from 'react-router-dom'
import { Alert } from '../../../components/ui/Alert'
import { EmptyState } from '../../../components/ui/EmptyState'
import { Pagination } from '../../../components/ui/Pagination'
import { Spinner } from '../../../components/ui/Spinner'
import { useAreas } from '../../../hooks/useAreas'
import { ApiError } from '../../../lib/api'
import { toNumber } from '../../../lib/format'
import type { Paginated } from '../../../types/common'
import { catalogApi } from '../api'
import { TechnicianCard } from '../components/TechnicianCard'
import type { CatalogCategory, CatalogService, TechnicianSearchItem } from '../types'

export function BrowsePage() {
  const [searchParams, setSearchParams] = useSearchParams()
  const { areas } = useAreas()

  const q = searchParams.get('q') ?? ''
  const categoryId = searchParams.get('category_id') ?? ''
  const areaId = searchParams.get('area_id') ?? ''
  const serviceId = searchParams.get('service_id') ?? ''
  const minPrice = searchParams.get('min_price') ?? ''
  const maxPrice = searchParams.get('max_price') ?? ''
  const page = Math.max(1, Number(searchParams.get('page') ?? '1') || 1)

  const [term, setTerm] = useState(q)
  const [categories, setCategories] = useState<CatalogCategory[]>([])
  const [services, setServices] = useState<CatalogService[]>([])
  const [result, setResult] = useState<Paginated<TechnicianSearchItem> | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => setTerm(q), [q])

  useEffect(() => {
    let active = true
    catalogApi
      .categories()
      .then(({ data }) => {
        if (active && data) setCategories(data.categories)
      })
      .catch(() => undefined)
    return () => {
      active = false
    }
  }, [])

  // The service filter only makes sense inside a category.
  useEffect(() => {
    if (!categoryId) {
      setServices([])
      return
    }
    let active = true
    catalogApi
      .servicesByCategory(Number(categoryId))
      .then(({ data }) => {
        if (active && data) setServices(data.services)
      })
      .catch(() => {
        if (active) setServices([])
      })
    return () => {
      active = false
    }
  }, [categoryId])

  useEffect(() => {
    let active = true
    setLoading(true)
    setError(null)

    catalogApi
      .technicians({
        page,
        ...(q ? { q } : {}),
        ...(categoryId ? { category_id: Number(categoryId) } : {}),
        ...(serviceId ? { service_id: Number(serviceId) } : {}),
        ...(areaId ? { area_id: Number(areaId) } : {}),
        ...(minPrice ? { min_price: Number(minPrice) } : {}),
        ...(maxPrice ? { max_price: Number(maxPrice) } : {}),
      })
      .then(({ data }) => {
        if (active && data) setResult(data)
      })
      .catch((err) => {
        if (active) {
          setError(err instanceof ApiError ? err.message : 'Could not load technicians.')
          setResult(null)
        }
      })
      .finally(() => {
        if (active) setLoading(false)
      })

    return () => {
      active = false
    }
  }, [q, categoryId, serviceId, areaId, minPrice, maxPrice, page])

  function updateFilters(next: Record<string, string>) {
    const params = new URLSearchParams(searchParams)
    for (const [key, value] of Object.entries(next)) {
      if (value) params.set(key, value)
      else params.delete(key)
    }
    params.delete('page')
    setSearchParams(params)
  }

  function changePage(nextPage: number) {
    const params = new URLSearchParams(searchParams)
    params.set('page', String(nextPage))
    setSearchParams(params)
  }

  function handleSearch(event: FormEvent) {
    event.preventDefault()
    updateFilters({ q: term.trim() })
  }

  function clearFilters() {
    setSearchParams(new URLSearchParams())
    setTerm('')
  }

  const hasFilters = Boolean(q || categoryId || areaId || serviceId || minPrice || maxPrice)
  const total = result?.total ?? 0

  return (
    <div className="page">
      <h1 className="page-heading">Find a technician</h1>
      <p className="mt-3 max-w-2xl text-sm leading-6 text-muted">
        Search by service, filter by category, area and price. Typos are fine — the search
        understands aliases and similar-sounding words.
      </p>

      <form onSubmit={handleSearch} className="card mt-6 flex flex-col gap-2 p-2.5 sm:flex-row">
        <div className="relative flex-1">
          <Search
            size={18}
            strokeWidth={1.8}
            className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-brand-400"
          />
          <input
            className="input border-0 bg-brand-50 pl-11 focus:bg-white"
            type="search"
            name="q"
            value={term}
            onChange={(event) => setTerm(event.target.value)}
            placeholder="Leaking tap, faucet fitting, toilet repair…"
            aria-label="Search for a service"
          />
        </div>
        <button type="submit" className="btn-primary">
          Search
        </button>
      </form>

      <div className="mt-6 grid gap-6 lg:grid-cols-[260px_1fr]">
        <aside className="card h-fit space-y-5 p-5 lg:sticky lg:top-24">
          <div className="flex items-center justify-between">
            <h2 className="inline-flex items-center gap-2 text-sm font-bold text-ink">
              <SlidersHorizontal size={16} strokeWidth={1.8} />
              Filters
            </h2>
            {hasFilters ? (
              <button
                type="button"
                className="text-xs font-semibold text-brand-500 underline decoration-line decoration-2 underline-offset-4 hover:text-ink hover:decoration-accent"
                onClick={clearFilters}
              >
                Clear all
              </button>
            ) : null}
          </div>

          <div>
            <label className="label" htmlFor="category_id">
              Category
            </label>
            <select
              id="category_id"
              className="input"
              value={categoryId}
              onChange={(event) => updateFilters({ category_id: event.target.value, service_id: '' })}
            >
              <option value="">All categories</option>
              {categories.map((category) => (
                <option key={category.category_id} value={category.category_id}>
                  {category.category_name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="label" htmlFor="service_id">
              Service
            </label>
            <select
              id="service_id"
              className="input"
              value={serviceId}
              disabled={!categoryId}
              onChange={(event) => updateFilters({ service_id: event.target.value })}
            >
              <option value="">{categoryId ? 'All services' : 'Pick a category first'}</option>
              {services.map((service) => (
                <option key={service.service_id} value={service.service_id}>
                  {service.service_name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="label" htmlFor="area_id">
              Area
            </label>
            <select
              id="area_id"
              className="input"
              value={areaId}
              onChange={(event) => updateFilters({ area_id: event.target.value })}
            >
              <option value="">All areas</option>
              {areas.map((area) => (
                <option key={area.area_id} value={area.area_id}>
                  {area.area_name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <span className="label">Service price (Rs.)</span>
            <div className="flex items-center gap-2">
              <input
                className="input"
                type="number"
                min={0}
                inputMode="numeric"
                placeholder="Min"
                aria-label="Minimum price"
                value={minPrice}
                onChange={(event) => updateFilters({ min_price: event.target.value })}
              />
              <span className="text-brand-400">–</span>
              <input
                className="input"
                type="number"
                min={0}
                inputMode="numeric"
                placeholder="Max"
                aria-label="Maximum price"
                value={maxPrice}
                onChange={(event) => updateFilters({ max_price: event.target.value })}
              />
            </div>
          </div>

          {minPrice || maxPrice ? (
            <p className="text-xs text-brand-500">
              Matches technicians offering at least one service in this range (from{' '}
              {minPrice ? `Rs. ${toNumber(minPrice).toLocaleString()}` : 'any price'} to{' '}
              {maxPrice ? `Rs. ${toNumber(maxPrice).toLocaleString()}` : 'any price'}).
            </p>
          ) : null}
        </aside>

        <section>
          {error ? (
            <Alert tone="error">{error}</Alert>
          ) : loading ? (
            <Spinner label="Looking for technicians…" />
          ) : !result || result.items.length === 0 ? (
            <EmptyState
              title="No technicians matched"
              description={
                q
                  ? `Nothing found for “${q}”. Try a simpler word, or clear the filters.`
                  : 'No approved technician matches these filters yet.'
              }
              action={
                hasFilters ? (
                  <button type="button" className="btn-secondary" onClick={clearFilters}>
                    Clear filters
                  </button>
                ) : undefined
              }
            />
          ) : (
            <>
              <p className="mb-4 text-sm text-brand-500">
                <span className="font-semibold text-ink">{total}</span> technician
                {total === 1 ? '' : 's'} found
                {q ? (
                  <>
                    {' '}
                    for “<span className="font-medium text-ink">{q}</span>”
                  </>
                ) : null}
              </p>

              <div className="grid gap-4 sm:grid-cols-2">
                {result.items.map((technician) => (
                  <TechnicianCard key={technician.technician_id} technician={technician} />
                ))}
              </div>

              <div className="mt-8">
                <Pagination
                  page={result.page}
                  limit={result.limit}
                  total={result.total}
                  onPageChange={changePage}
                />
              </div>
            </>
          )}
        </section>
      </div>
    </div>
  )
}
