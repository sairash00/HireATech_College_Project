import { useState, type FormEvent } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { Alert } from '../../../components/ui/Alert'
import { FormField } from '../../../components/ui/FormField'
import { InlineSpinner } from '../../../components/ui/Spinner'
import { ApiError } from '../../../lib/api'
import { useAuth } from '../AuthContext'
import { AuthShell } from '../components/AuthShell'

export function ForgotPasswordPage() {
  const { resendVerification } = useAuth()
  const navigate = useNavigate()

  const [email, setEmail] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({})
  const [pending, setPending] = useState(false)
  const [sent, setSent] = useState(false)

  async function handleSubmit(event: FormEvent) {
    event.preventDefault()
    setError(null)
    setFieldErrors({})

    if (!/^\S+@\S+\.\S+$/.test(email.trim())) {
      setFieldErrors({ email: 'A valid email is required' })
      return
    }

    setPending(true)
    try {
      await resendVerification(email.trim())
      setSent(true)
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
      title="Reset your password"
      subtitle="We will email you a 6-digit reset code."
      footer={
        <>
          Remembered it?{' '}
          <Link to="/login" className="font-semibold text-brand-700 hover:underline">
            Back to sign in
          </Link>
        </>
      }
    >
      {sent ? (
        <div className="space-y-4">
          <Alert tone="success">
            If an account with that email exists, a password reset code has been sent. The
            code expires in 10 minutes.
          </Alert>
          <button
            type="button"
            className="btn-primary w-full"
            onClick={() => navigate('/reset-password', { state: { email: email.trim() } })}
          >
            Enter the reset code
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
            placeholder="you@example.com"
            required
          />

          <button type="submit" className="btn-primary w-full" disabled={pending}>
            {pending ? <InlineSpinner /> : null}
            {pending ? 'Sending…' : 'Send reset code'}
          </button>

          <p className="text-center text-xs text-brand-500">
            For your security we always show the same message, whether or not the address
            is registered.
          </p>
        </form>
      )}
    </AuthShell>
  )
}
