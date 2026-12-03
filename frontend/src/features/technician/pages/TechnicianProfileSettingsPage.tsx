import { useEffect, useState, type FormEvent } from 'react'
import { Alert } from '../../../components/ui/Alert'
import { InlineSpinner, Spinner } from '../../../components/ui/Spinner'
import { StatusBadge } from '../../../components/ui/StatusBadge'
import { RatingStars } from '../../reviews/components/RatingStars'
import { catalogApi } from '../../catalog/api'
import { useAuth } from '../../auth/AuthContext'
import { ApiError } from '../../../lib/api'
import { formatDateTime, formatMoney } from '../../../lib/format'
import { technicianApi } from '../api'
import type { TechnicianCategory, TechnicianProfile } from '../types'

const MAX_CATEGORIES = 3

export function TechnicianProfileSettingsPage() {
  const { user } = useAuth()

  const [profile, setProfile] = useState<TechnicianProfile | null>(null)
  const [allCategories, setAllCategories] = useState<TechnicianCategory[]>([])
  const [selectedCategories, setSelectedCategories] = useState<number[]>([])
  const [bio, setBio] = useState('')
  const [visitCharge, setVisitCharge] = useState('')
  const [loading, setLoading] = useState(true)
  const [savingProfile, setSavingProfile] = useState(false)
  const [savingCategories, setSavingCategories] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [notice, setNotice] = useState<string | null>(null)

  async function load() {
    setLoading(true)
    setError(null)
    try {
      const [profileResponse, categoriesResponse] = await Promise.all([
        technicianApi.profile(),
        catalogApi.categories(),
      ])
      const data = profileResponse.data?.profile
      if (data) {
        setProfile(data)
        setBio(data.bio ?? '')
        setVisitCharge(data.visit_charge ?? '')
        setSelectedCategories(data.categories.map((category) => category.category_id))
      }
      if (categoriesResponse.data) setAllCategories(categoriesResponse.data.categories)
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Could not load your profile.')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    void load()
  }, [])

  async function saveProfile(event: FormEvent) {
    event.preventDefault()
    setSavingProfile(true)
    setError(null)
    setNotice(null)
    try {
      await technicianApi.updateProfile({
        bio: bio.trim() || undefined,
        visit_charge: visitCharge === '' ? undefined : Number(visitCharge),
      })
      setNotice('Your profile has been updated.')
      await load()
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Could not save your profile.')
    } finally {
      setSavingProfile(false)
    }
  }

  async function saveCategories() {
    setSavingCategories(true)
    setError(null)
    setNotice(null)
    try {
      await technicianApi.setCategories(selectedCategories)
      setNotice('Your categories have been updated.')
      await load()
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Could not save your categories.')
    } finally {
      setSavingCategories(false)
    }
  }

  function toggleCategory(categoryId: number) {
    setSelectedCategories((current) => {
      if (current.includes(categoryId)) {
        return current.filter((id) => id !== categoryId)
      }
      if (current.length >= MAX_CATEGORIES) return current
      return [...current, categoryId]
    })
  }

  if (loading) return <Spinner label="Loading your profile…" />

  return (
    <div className="mx-auto w-full max-w-3xl px-4 py-8">
      <h1 className="text-3xl font-extrabold">My profile</h1>
      <p className="mt-1 text-sm text-brand-600">
        This is what the customers see on your public page.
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

      {profile ? (
        <section className="card mt-6 p-5">
          <h2 className="font-bold text-brand-900">Account</h2>
          <dl className="mt-3 grid grid-cols-1 gap-x-6 gap-y-2 text-sm sm:grid-cols-2">
            <div>
              <dt className="text-xs uppercase tracking-wide text-brand-400">Name</dt>
              <dd className="font-medium text-brand-800">{profile.full_name}</dd>
            </div>
            <div>
              <dt className="text-xs uppercase tracking-wide text-brand-400">Email</dt>
              <dd className="font-medium text-brand-800">{profile.email}</dd>
            </div>
            <div>
              <dt className="text-xs uppercase tracking-wide text-brand-400">Phone</dt>
              <dd className="font-medium text-brand-800">{profile.phone ?? '—'}</dd>
            </div>
            <div>
              <dt className="text-xs uppercase tracking-wide text-brand-400">Area</dt>
              <dd className="font-medium text-brand-800">{profile.area_name ?? '—'}</dd>
            </div>
            <div>
              <dt className="text-xs uppercase tracking-wide text-brand-400">Approval</dt>
              <dd>
                <StatusBadge status={profile.approval_status} />
              </dd>
            </div>
            <div>
              <dt className="text-xs uppercase tracking-wide text-brand-400">Rating</dt>
              <dd>
                <RatingStars rating={profile.average_rating} reviewCount={profile.review_count} />
              </dd>
            </div>
          </dl>
          <p className="mt-3 text-xs text-brand-500">
            The name, email, phone and area are changed from the{' '}
            <a href="/account" className="underline">
              account settings
            </a>
            . The approval status is set by an administrator.
          </p>
        </section>
      ) : null}

      <form onSubmit={saveProfile} className="card mt-6 space-y-4 p-5">
        <h2 className="font-bold text-brand-900">Public details</h2>

        <div>
          <label className="label" htmlFor="bio">
            Bio
          </label>
          <textarea
            id="bio"
            className="input resize-y"
            rows={5}
            maxLength={2000}
            value={bio}
            placeholder="Tell the customers what you do and how you work."
            onChange={(event) => setBio(event.target.value)}
          />
          <p className="mt-1 text-xs text-brand-400">{bio.length} / 2000</p>
        </div>

        <div>
          <label className="label" htmlFor="visit_charge">
            Visit charge (Rs.)
          </label>
          <input
            id="visit_charge"
            className="input"
            type="number"
            min={0}
            step="0.01"
            value={visitCharge}
            onChange={(event) => setVisitCharge(event.target.value)}
          />
          <p className="mt-1 text-xs text-brand-400">
            Added to every service price to build the estimate. Current:{' '}
            {formatMoney(profile?.visit_charge ?? null)}
          </p>
        </div>

        <button type="submit" className="btn-primary" disabled={savingProfile}>
          {savingProfile ? <InlineSpinner /> : null}
          {savingProfile ? 'Saving…' : 'Save profile'}
        </button>
      </form>

      <section className="card mt-6 p-5">
        <h2 className="font-bold text-brand-900">Categories</h2>
        <p className="mt-1 text-sm text-brand-500">
          Pick up to {MAX_CATEGORIES} categories. You can only offer the services inside
          them, and changing this deactivates the offerings outside the new selection.
        </p>

        <div className="mt-4 grid gap-2 sm:grid-cols-2">
          {allCategories.map((category) => {
            const checked = selectedCategories.includes(category.category_id)
            const full = selectedCategories.length >= MAX_CATEGORIES && !checked
            return (
              <label
                key={category.category_id}
                className={
                  checked
                    ? 'flex items-center gap-2 rounded-lg border border-brand-400 bg-brand-50 px-3 py-2 text-sm'
                    : full
                      ? 'flex items-center gap-2 rounded-lg border border-brand-100 px-3 py-2 text-sm opacity-50'
                      : 'flex items-center gap-2 rounded-lg border border-brand-200 px-3 py-2 text-sm'
                }
              >
                <input
                  type="checkbox"
                  checked={checked}
                  disabled={full}
                  onChange={() => toggleCategory(category.category_id)}
                />
                {category.category_name}
              </label>
            )
          })}
        </div>

        <p className="mt-2 text-xs text-brand-400">
          {selectedCategories.length} of {MAX_CATEGORIES} selected.
        </p>

        <button
          type="button"
          className="btn-primary mt-4"
          disabled={savingCategories}
          onClick={saveCategories}
        >
          {savingCategories ? <InlineSpinner /> : null}
          {savingCategories ? 'Saving…' : 'Save categories'}
        </button>
      </section>

      {profile?.approved_at ? (
        <p className="mt-4 text-xs text-brand-400">
          Approved on {formatDateTime(profile.approved_at)}.
        </p>
      ) : null}
      {user?.role === 'technician' && profile?.approval_status !== 'approved' ? (
        <div className="mt-4">
          <Alert tone="warning">
            Your account is not approved yet, so you cannot accept new bookings. An
            administrator has to approve it first.
          </Alert>
        </div>
      ) : null}
    </div>
  )
}
