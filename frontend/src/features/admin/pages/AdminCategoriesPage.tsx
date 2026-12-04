import { useEffect, useState, type FormEvent } from 'react'
import { Alert } from '../../../components/ui/Alert'
import { InlineSpinner, Spinner } from '../../../components/ui/Spinner'
import { StatusBadge } from '../../../components/ui/StatusBadge'
import { ApiError } from '../../../lib/api'
import { formatDateTime } from '../../../lib/format'
import { adminApi } from '../api'
import type { AdminCategory } from '../types'

export function AdminCategoriesPage() {
  const [categories, setCategories] = useState<AdminCategory[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [notice, setNotice] = useState<string | null>(null)

  const [name, setName] = useState('')
  const [description, setDescription] = useState('')
  const [creating, setCreating] = useState(false)

  async function load() {
    setLoading(true)
    setError(null)
    try {
      const { data } = await adminApi.categories()
      setCategories(data?.categories ?? [])
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Could not load the categories.')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    void load()
  }, [])

  async function create(event: FormEvent) {
    event.preventDefault()
    setError(null)
    setNotice(null)
    if (name.trim().length < 2) {
      setError('The category name must be at least 2 characters.')
      return
    }
    setCreating(true)
    try {
      await adminApi.createCategory({
        category_name: name.trim(),
        description: description.trim() || undefined,
      })
      setName('')
      setDescription('')
      setNotice('The category has been created.')
      await load()
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Could not create the category.')
    } finally {
      setCreating(false)
    }
  }

  async function update(
    category: AdminCategory,
    payload: { category_name?: string; description?: string; is_active?: boolean },
  ) {
    setError(null)
    setNotice(null)
    try {
      await adminApi.updateCategory(category.category_id, payload)
      setNotice(`“${category.category_name}” has been updated.`)
      await load()
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Could not update the category.')
    }
  }

  async function deactivate(category: AdminCategory) {
    setError(null)
    setNotice(null)
    try {
      await adminApi.deleteCategory(category.category_id)
      setNotice(`“${category.category_name}” and its services have been deactivated.`)
      await load()
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Could not deactivate the category.')
    }
  }

  if (loading) return <Spinner label="Loading the categories…" />

  return (
    <div className="page max-w-4xl">
      <p className="eyebrow">Admin</p>
      <h1 className="page-heading mt-2">Categories</h1>
      <p className="mt-3 max-w-2xl text-sm leading-6 text-muted">
        The top level of the catalog. Deactivating a category also deactivates its services;
        nothing is ever hard-deleted, so old bookings stay valid.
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

      <form onSubmit={create} className="card mt-6 p-5">
        <h2 className="text-lg font-bold">Create a category</h2>
        <div className="mt-4 grid gap-3 sm:grid-cols-[minmax(0,1fr)_minmax(0,1.5fr)_auto] sm:items-end">
          <div>
            <label className="label" htmlFor="category_name">
              Name
            </label>
            <input
              id="category_name"
              className="input"
              value={name}
              maxLength={100}
              onChange={(event) => setName(event.target.value)}
            />
          </div>
          <div>
            <label className="label" htmlFor="category_description">
              Description (optional)
            </label>
            <input
              id="category_description"
              className="input"
              value={description}
              maxLength={2000}
              onChange={(event) => setDescription(event.target.value)}
            />
          </div>
          <button type="submit" className="btn-primary" disabled={creating}>
            {creating ? <InlineSpinner /> : null}
            {creating ? 'Creating…' : 'Create category'}
          </button>
        </div>
      </form>

      <section className="mt-8">
        <h2 className="text-xl font-bold">All categories</h2>
        <ul className="mt-3 grid gap-3">
          {categories.map((category) => (
            <CategoryRow
              key={category.category_id}
              category={category}
              onSave={(payload) => update(category, payload)}
              onDeactivate={() => deactivate(category)}
            />
          ))}
        </ul>
      </section>
    </div>
  )
}

function CategoryRow({
  category,
  onSave,
  onDeactivate,
}: {
  category: AdminCategory
  onSave: (payload: { category_name?: string; description?: string; is_active?: boolean }) => void
  onDeactivate: () => void
}) {
  const [name, setName] = useState(category.category_name)
  const [description, setDescription] = useState(category.description ?? '')
  const [dirty, setDirty] = useState(false)

  useEffect(() => {
    setName(category.category_name)
    setDescription(category.description ?? '')
    setDirty(false)
  }, [category.category_name, category.description])

  return (
    <li className="card p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <p className="font-semibold text-brand-900">{category.category_name}</p>
          <p className="text-xs text-brand-500">
            {category.active_service_count} active / {category.service_count} services · created{' '}
            {formatDateTime(category.created_at)}
          </p>
        </div>
        <StatusBadge status={category.is_active ? 'active' : 'deactivated'} />
      </div>

      <div className="mt-3 grid gap-2 sm:grid-cols-[1fr_1fr_auto]">
        <input
          className="input"
          value={name}
          aria-label={`Name for ${category.category_name}`}
          onChange={(event) => {
            setName(event.target.value)
            setDirty(true)
          }}
        />
        <input
          className="input"
          value={description}
          placeholder="Description"
          aria-label={`Description for ${category.category_name}`}
          onChange={(event) => {
            setDescription(event.target.value)
            setDirty(true)
          }}
        />
        <div className="flex gap-2">
          <button
            type="button"
            className={
              dirty
                ? 'btn-primary min-h-9 px-3.5 py-1.5 text-xs'
                : 'btn-secondary min-h-9 px-3.5 py-1.5 text-xs'
            }
            disabled={!dirty || name.trim().length < 2}
            onClick={() => onSave({ category_name: name.trim(), description: description.trim() })}
          >
            Save
          </button>
          {category.is_active ? (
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
