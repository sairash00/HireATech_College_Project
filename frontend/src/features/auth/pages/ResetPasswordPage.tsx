import { useState, type FormEvent } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { Alert } from '../../../components/ui/Alert'
import { FormField } from '../../../components/ui/FormField'
import { InlineSpinner } from '../../../components/ui/Spinner'
import { ApiError } from '../../../lib/api'
import { useAuth } from '../AuthContext'
import { AuthShell } from '../components/AuthShell'

export function ResetPasswordPage() {
  const { resendVerification, resetPassword } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()

  const [email, setEmail] = useState(
    (location.state as { email?: string } | null)?.email ?? '',
  )
  const [code, setCode] = useState('')
  const [newPassword, setNewPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({})
  const [pending, setPending] = useState(false)
  const [done, setDone] = useState(false)

  function validate(): Record<string, string> {
    const errors: Record<string, string> = {}
    if (!/^\S+@\S+\.\S+$/.test(email.trim())) errors.email = 'A valid email is required'
    if (!/^\d{6}$/.test(code.trim())) errors.code = 'Code must be exactly 6 digits'
    if (newPassword.length < 8) errors.new_password = 'Password must be at least 8 characters'
    if (confirmPassword !== newPassword) errors.confirm_password = 'The passwords do not match'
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
      await resetPassword({
        email: email.trim(),
        code: code.trim(),
        new_password: newPassword,
      })
      setDone(true)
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

  async function handleResend() {
    try {
      await resendVerification(email.trim())
    } catch {
      // The generic message is shown by the backend either way.
    }
  }

  return (
    <AuthShell
      title="Choose a new password"
      subtitle="Enter the code from your email together with a new password."
      footer={
        <>
          Changed your mind?{' '}
          <Link to="/login" className="font-semibold text-brand-700 hover:underline">
            Back to sign in
          </Link>
        </>
      }
    >
      {done ? (
        <div className="space-y-4">
          <Alert tone="success">
            Your password has been reset. Please log in with your new password. Every
            other device has been signed out.
          </Alert>
          <button
            type="button"
            className="btn-primary w-full"
            onClick={() => navigate('/login', { replace: true })}
          >
            Go to sign in
          </button>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="space-y-4" noValidate>
          {error ? <Alert tone="error">{error}</Alert> : null}

          <FormField
            label="Email"
            name="email"
            type="email"
            autoComplete="email"
            value={email}
            error={fieldErrors.email}
            onChange={(event) => setEmail(event.target.value)}
            required
          />

          <FormField
            label="Reset code"
            name="code"
            inputMode="numeric"
            autoComplete="one-time-code"
            maxLength={6}
            value={code}
            error={fieldErrors.code}
            onChange={(event) => setCode(event.target.value.replace(/\D/g, ''))}
            placeholder="123456"
            required
          />

          <FormField
            label="New password"
            name="new_password"
            type="password"
            autoComplete="new-password"
            value={newPassword}
            error={fieldErrors.new_password}
            onChange={(event) => setNewPassword(event.target.value)}
            placeholder="At least 8 characters"
            required
          />

          <FormField
            label="Confirm new password"
            name="confirm_password"
            type="password"
            autoComplete="new-password"
            value={confirmPassword}
            error={fieldErrors.confirm_password}
            onChange={(event) => setConfirmPassword(event.target.value)}
            required
          />

          <button type="submit" className="btn-primary w-full" disabled={pending}>
            {pending ? <InlineSpinner /> : null}
            {pending ? 'Resetting…' : 'Reset password'}
          </button>

          <button type="button" className="btn-ghost w-full" onClick={handleResend}>
            Send a new code
          </button>
        </form>
      )}
    </AuthShell>
  )
}
