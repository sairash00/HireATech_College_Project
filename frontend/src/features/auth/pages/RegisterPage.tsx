import { useState, type FormEvent } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { Alert } from '../../../components/ui/Alert'
import { FormField, TextAreaField } from '../../../components/ui/FormField'
import { InlineSpinner } from '../../../components/ui/Spinner'
import { useAreas } from '../../../hooks/useAreas'
import { ApiError } from '../../../lib/api'
import { useAuth } from '../AuthContext'
import { AuthShell } from '../components/AuthShell'
import { saveVerificationSession } from '../verificationSession'

type Role = 'customer' | 'technician'

export function RegisterPage() {
  const { register } = useAuth()
  const navigate = useNavigate()
  const { areas } = useAreas()

  const [role, setRole] = useState<Role>('customer')
  const [fullName, setFullName] = useState('')
  const [email, setEmail] = useState('')
  const [phone, setPhone] = useState('')
  const [password, setPassword] = useState('')
  const [areaId, setAreaId] = useState('')
  const [landmark, setLandmark] = useState('')
  const [bio, setBio] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({})
  const [pending, setPending] = useState(false)

  function validate(): Record<string, string> {
    const errors: Record<string, string> = {}
    if (fullName.trim().length < 2) errors.full_name = 'Full name must be 2-120 characters'
    if (!/^\S+@\S+\.\S+$/.test(email.trim())) errors.email = 'A valid email is required'
    if (password.length < 8) errors.password = 'Password must be at least 8 characters'
    if (phone && (phone.length < 7 || phone.length > 20)) {
      errors.phone = 'Phone must be 7-20 characters'
    }
    if (landmark.length > 200) errors.landmark = 'landmark must be at most 200 characters'
    return errors
  }

  async function handleSubmit(event: FormEvent) {
    event.preventDefault()
    setError(null)

    const errors = validate()
    setFieldErrors(errors)
    if (Object.keys(errors).length > 0) return

    setPending(true)
    try {
      const result = await register(role, {
        full_name: fullName.trim(),
        email: email.trim(),
        password,
        phone: phone.trim() || undefined,
        area_id: areaId ? Number(areaId) : undefined,
        landmark: landmark.trim() || undefined,
        bio: role === 'technician' && bio.trim() ? bio.trim() : undefined,
      })

      saveVerificationSession({
        challenge_id: result.verification.challenge_id,
        email: result.verification.email,
        expires_at: result.verification.expires_at,
        email_sent: result.verification.email_sent,
      })

      navigate('/verify-email', { replace: true })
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
    <AuthShell
      title="Create your account"
      subtitle="Join HireATech to book trusted local technicians."
      footer={
        <>
          Already registered?{' '}
          <Link to="/login" className="font-semibold text-brand-700 hover:underline">
            Sign in
          </Link>
        </>
      }
    >
      <div className="mb-5 grid grid-cols-2 gap-1 rounded-lg bg-brand-50 p-1">
        {(['customer', 'technician'] as Role[]).map((option) => (
          <button
            key={option}
            type="button"
            onClick={() => setRole(option)}
            className={
              role === option
                ? 'rounded-md bg-white px-3 py-2 text-sm font-semibold text-brand-800 shadow-sm'
                : 'rounded-md px-3 py-2 text-sm font-medium text-brand-600 hover:text-brand-800'
            }
          >
            {option === 'customer' ? 'I need a service' : 'I am a technician'}
          </button>
        ))}
      </div>

      <form onSubmit={handleSubmit} className="space-y-4" noValidate>
        {error ? <Alert tone="error">{error}</Alert> : null}

        <FormField
          label="Full name"
          name="full_name"
          autoComplete="name"
          value={fullName}
          error={fieldErrors.full_name}
          onChange={(event) => setFullName(event.target.value)}
          placeholder="Sita Sharma"
          required
        />

        <FormField
          label="Email"
          name="email"
          type="email"
          autoComplete="email"
          value={email}
          error={fieldErrors.email}
          onChange={(event) => setEmail(event.target.value)}
          placeholder="you@example.com"
          required
        />

        <FormField
          label="Phone"
          name="phone"
          type="tel"
          autoComplete="tel"
          value={phone}
          error={fieldErrors.phone}
          onChange={(event) => setPhone(event.target.value)}
          placeholder="9800000000"
          hint="Optional. Shared with a technician only after a booking is accepted."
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

        <FormField
          label="Password"
          name="password"
          type="password"
          autoComplete="new-password"
          value={password}
          error={fieldErrors.password}
          onChange={(event) => setPassword(event.target.value)}
          placeholder="At least 8 characters"
          required
        />

        <TextAreaField
          label="Landmark / address hint"
          name="landmark"
          value={landmark}
          onChange={setLandmark}
          maxLength={200}
          rows={2}
          placeholder="Opposite Birtamod Durbar, blue two-storey house"
          error={fieldErrors.landmark}
        />

        {role === 'technician' ? (
          <TextAreaField
            label="Short bio"
            name="bio"
            value={bio}
            onChange={setBio}
            maxLength={1000}
            rows={3}
            placeholder="8 years of experience in Birtamod"
          />
        ) : null}

        <button type="submit" className="btn-primary w-full" disabled={pending}>
          {pending ? <InlineSpinner /> : null}
          {pending ? 'Creating account…' : 'Create account'}
        </button>

        <p className="text-center text-xs text-brand-500">
          We email you a 6-digit code to verify your address before you can sign in.
        </p>
      </form>
    </AuthShell>
  )
}
