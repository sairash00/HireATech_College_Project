import { ArrowUpRight } from 'lucide-react'
import { useEffect, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { Alert } from '../../../components/ui/Alert'
import { Spinner } from '../../../components/ui/Spinner'
import { ApiError } from '../../../lib/api'
import { toNumber } from '../../../lib/format'
import { catalogApi } from '../api'
import type { CatalogCategory, CatalogService } from '../types'

export function ServicesPage() {
  const [searchParams, setSearchParams] = useSearchParams()
  const selectedId = Number(searchParams.get('category') ?? '') || null

  const [categories, setCategories] = useState<CatalogCategory[]>([])
  const [services, setServices] = useState<CatalogService[]>([])
  const [loading, setLoading] = useState(true)
  const [servicesLoading, setServicesLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  // The category list is fetched once on mount; the selected category lives
  // in the URL, so the page can be shared and reloaded.
  useEffect(() => {
    let active = true
    setLoading(true)
    catalogApi
      .categories()
      .then(({ data }) => {
        if (!active || !data) return
        setCategories(data.categories)
        // Open the first category straight away so the page is never empty.
        if (!selectedId && data.categories.length > 0) {
          setSearchParams(
            (previous) => {
              const params = new URLSearchParams(previous)
              params.set('category', String(data.categories[0].category_id))
              return params
            },
            { replace: true },
          )
        }
      })
      .catch((err) => {
        if (active) {
          setError(err instanceof ApiError ? err.message : 'Could not load the catalog.')
        }
      })
      .finally(() => {
        if (active) setLoading(false)
      })
    return () => {
      active = false
    }
    // Mount-only: the category list does not change while the page is open.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  useEffect(() => {
    if (!selectedId) {
      setServices([])
      return
    }
    let active = true
    setServicesLoading(true)
    catalogApi
      .servicesByCategory(selectedId)
      .then(({ data }) => {
        if (active && data) setServices(data.services)
      })
      .catch((err) => {
        if (active) {
          setServices([])
          setError(err instanceof ApiError ? err.message : 'Could not load the services.')
        }
      })
      .finally(() => {
        if (active) setServicesLoading(false)
      })
    return () => {
      active = false
    }
  }, [selectedId])

  function select(categoryId: number | null) {
    const params = new URLSearchParams(searchParams)
    if (categoryId) params.set('category', String(categoryId))
    else params.delete('category')
    setSearchParams(params)
  }

  return (
    <div className="page">
      <h1 className="page-heading">Services we cover</h1>
      <p className="mt-3 max-w-2xl text-sm leading-6 text-muted">
        Every service is predefined by the platform. Technicians pick the services they offer
        and set their own price.
      </p>

      {error ? (
        <div className="mt-6">
          <Alert tone="error">{error}</Alert>
        </div>
      ) : null}

      <div className="mt-6 grid gap-6 lg:grid-cols-[280px_1fr]">
        <aside className="card h-fit p-2.5 lg:sticky lg:top-24">
          {loading ? (
            <Spinner label="Loading categories…" />
          ) : (
            <ul className="space-y-1">
              {categories.map((category) => {
                const active = selectedId === category.category_id
                return (
                  <li key={category.category_id}>
                    <button
                      type="button"
                      onClick={() => select(active ? null : category.category_id)}
                      className={`flex min-h-11 w-full items-center justify-between rounded-full px-4 py-2 text-left text-sm transition ${
                        active
                          ? 'bg-ink font-semibold text-white'
                          : 'text-brand-700 hover:bg-brand-100'
                      }`}
                    >
                      <span>{category.category_name}</span>
                      <span
                        className={`text-xs ${
                          active ? 'text-white/50' : 'text-brand-400'
                        }`}
                      >
                        {toNumber(category.service_count)}
                      </span>
                    </button>
                  </li>
                )
              })}
            </ul>
          )}
        </aside>

        <section>
          {servicesLoading ? (
            <Spinner label="Loading services…" />
          ) : services.length === 0 ? (
            <div className="card p-6 text-sm text-brand-500">
              {selectedId
                ? 'This category has no active services.'
                : 'Pick a category on the left to see the services inside it.'}
            </div>
          ) : (
            <ul className="grid gap-3 sm:grid-cols-2">
              {services.map((service) => (
                <li key={service.service_id} className="card card-hover flex flex-col p-5">
                  <h2 className="text-lg font-bold tracking-[-0.02em] text-ink">
                    {service.service_name}
                  </h2>
                  {service.description ? (
                    <p className="mt-1.5 text-sm leading-6 text-muted">{service.description}</p>
                  ) : null}
                  <Link
                    to={`/browse?category_id=${service.category_id}&service_id=${service.service_id}`}
                    className="mt-4 inline-flex w-fit items-center gap-1.5 text-sm font-semibold text-ink underline decoration-line decoration-2 underline-offset-4 transition hover:decoration-accent"
                  >
                    Find technicians
                    <ArrowUpRight size={15} strokeWidth={1.8} />
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </div>
  )
}
