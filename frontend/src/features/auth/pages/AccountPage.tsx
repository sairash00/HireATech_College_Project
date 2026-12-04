import { useState, type FormEvent } from 'react'
import { Link } from 'react-router-dom'
import { Alert } from '../../../components/ui/Alert'
import { FormField, TextAreaField } from '../../../components/ui/FormField'
import { InlineSpinner } from '../../../components/ui/Spinner'
import { StatusBadge } from '../../../components/ui/StatusBadge'
import { useAreas } from '../../../hooks/useAreas'
import { ApiError } from '../../../lib/api'
import { formatDateTime } from '../../../lib/format'
import { titleCase } from '../../../lib/format'
import { useAuth } from '../AuthContext'

export function AccountPage() {
  const { user, updateProfile, logout } = useAuth()
  const { areas } = useAreas()

  const [fullName, setFullName] = useState(user?.full_name ?? '')
  const [phone, setPhone] = useState(user?.phone ?? '')
  const [areaId, setAreaId] = useState(user?.area_id ? String(user.area_id) : '')
  const [landmark, setLandmark] = useState(user?.landmark ?? '')
  const [error, setError] = useState<string | null>(null)
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({})
  const [pending, setPending] = useState(false)
  const [saved, setSaved] = useState(false)

  if (!user) return null

  async function handleSubmit(event: FormEvent) {
    event.preventDefault()
    setError(null)
    setFieldErrors({})
    setSaved(false)

    const errors: Record<string, string> = {}
    if (fullName.trim().length < 2) errors.full_name = 'Full name must be 2-120 characters'
    if (phone && (phone.length < 7 || phone.length > 20)) {
      errors.phone = 'Phone must be 7-20 characters'
    }
    if (landmark.length > 200) errors.landmark = 'landmark must be at most 200 characters'
    setFieldErrors(errors)
    if (Object.keys(errors).length > 0) return

    setPending(true)
    try {
      await updateProfile({
        full_name: fullName.trim(),
        phone: phone.trim() || undefined,
        area_id: areaId ? Number(areaId) : undefined,
        landmark: landmark.trim() || undefined,
      })
      setSaved(true)
    } catch (err) {
      if (err instanceof ApiError) {
        setError(err.message)
        setFieldErrors(err.fieldErrors)
      } else {
        setError('Something went wrong. Please try again.')
      }
    } finally {
      setPending(false)
    }
  }

  return (
    <div className="page max-w-3xl">
      <p className="eyebrow">Account</p>
      <h1 className="page-heading mt-2">Account settings</h1>
      <p className="mt-3 max-w-2xl text-sm leading-6 text-muted">
        Your contact details are only shared with the other party once a booking is
        accepted.
      </p>

      <div className="mt-6 grid gap-4 md:grid-cols-3">
        <div className="card p-5 text-sm">
          <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-brand-500">
            Email
          </p>
          <p className="mt-2 break-all font-semibold text-ink">{user.email}</p>
          <p className="mt-4 text-[11px] font-semibold uppercase tracking-[0.12em] text-brand-500">
            Role
          </p>
          <p className="mt-2 font-semibold text-ink">{titleCase(user.role)}</p>
        </div>
        <div className="card p-5 text-sm">
          <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-brand-500">
            Email verification
          </p>
          <div className="mt-2">
            {user.email_verified_at ? (
              <span className="badge bg-sage text-[#31552b]">
                Verified
              </span>
            ) : (
              <span className="badge bg-accent-soft text-[#a83c00]">
                Not verified
              </span>
            )}
          </div>
          <p className="mt-4 text-xs leading-5 text-brand-500">
            {user.email_verified_at
              ? `Since ${formatDateTime(user.email_verified_at)}`
              : 'Check your inbox for the verification code.'}
          </p>
        </div>
        <div className="card p-5 text-sm">
          <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-brand-500">
            Account status
          </p>
          <div className="mt-2">
            <StatusBadge status={user.account_status} />
          </div>
          {user.role === 'technician' && user.approval_status ? (
            <>
              <p className="mt-4 text-[11px] font-semibold uppercase tracking-[0.12em] text-brand-500">
                Approval
              </p>
              <div className="mt-2">
                <StatusBadge status={user.approval_status} />
              </div>
            </>
          ) : null}
        </div>
      </div>

      <form onSubmit={handleSubmit} className="card mt-6 space-y-4 p-6" noValidate>
        {error ? <Alert tone="error">{error}</Alert> : null}
        {saved ? <Alert tone="success">Your details have been saved.</Alert> : null}

        <FormField
          label="Full name"
          name="full_name"
          value={fullName}
          error={fieldErrors.full_name}
          onChange={(event) => setFullName(event.target.value)}
          required
        />

        <FormField
          label="Phone"
          name="phone"
          type="tel"
          value={phone}
          error={fieldErrors.phone}
          onChange={(event) => setPhone(event.target.value)}
          placeholder="9800000000"
        />

        <div>
          <label className="label" htmlFor="area_id">
            Area
          </label>
          <select
            id="area_id"
            className="input"
            value={areaId}
            onChange={(event) => setAreaId(event.target.value)}
          >
            <option value="">Select your locality</option>
            {areas.map((area) => (
              <option key={area.area_id} value={area.area_id}>
                {area.area_name}
              </option>
            ))}
          </select>
        </div>

        <TextAreaField
          label="Landmark / address hint"
          name="landmark"
          value={landmark}
          onChange={setLandmark}
          rows={2}
          maxLength={200}
          error={fieldErrors.landmark}
        />

        <div className="flex flex-wrap items-center gap-3">
          <button type="submit" className="btn-primary" disabled={pending}>
            {pending ? <InlineSpinner /> : null}
            {pending ? 'Saving…' : 'Save changes'}
          </button>
          <Link to="/forgot-password" className="btn-secondary">
            Change password
          </Link>
          <button type="button" className="btn-danger" onClick={() => void logout()}>
            Log out
          </button>
        </div>
      </form>
    </div>
  )
}
