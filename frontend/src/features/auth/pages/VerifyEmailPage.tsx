import { useState, type FormEvent } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { Alert } from '../../../components/ui/Alert'
import { FormField } from '../../../components/ui/FormField'
import { InlineSpinner } from '../../../components/ui/Spinner'
import { ApiError } from '../../../lib/api'
import { formatDateTime } from '../../../lib/format'
import { ROLE_HOME } from '../../../types/common'
import { useAuth } from '../AuthContext'
import { AuthShell } from '../components/AuthShell'
import {
  clearVerificationSession,
  loadVerificationSession,
  type VerificationSession,
} from '../verificationSession'

export function VerifyEmailPage() {
  const session = loadVerificationSession()

  if (!session) {
    return (
      <AuthShell title="Verify your email" subtitle="We need your verification challenge.">
        <Alert tone="warning">
          This page has no verification challenge (it may have expired or the tab was
          closed). Please register again or sign in if your address is already verified.
        </Alert>
        <div className="mt-4 flex gap-2">
          <Link to="/register" className="btn-primary flex-1">
            Register again
          </Link>
          <Link to="/login" className="btn-secondary flex-1">
            Sign in
          </Link>
        </div>
      </AuthShell>
    )
  }

  return <VerifyEmailForm session={session} />
}

function VerifyEmailForm({ session }: { session: VerificationSession }) {
  const { verifyEmail, resendVerification } = useAuth()
  const navigate = useNavigate()

  const [code, setCode] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({})
  const [pending, setPending] = useState(false)
  const [resendPending, setResendPending] = useState(false)
  const [notice, setNotice] = useState<string | null>(null)

  async function handleSubmit(event: FormEvent) {
    event.preventDefault()
    setError(null)
    setFieldErrors({})
    setNotice(null)

    if (!/^\d{6}$/.test(code.trim())) {
      setFieldErrors({ code: 'Code must be exactly 6 digits' })
      return
    }

    setPending(true)
    try {
      const user = await verifyEmail(session.challenge_id, code.trim())
      clearVerificationSession()
      navigate(ROLE_HOME[user.role], { replace: true })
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
    setResendPending(true)
    setNotice(null)
    setError(null)
    try {
      const message = await resendVerification(session.email)
      setNotice(`${message} The previous code no longer works.`)
    } catch {
      setNotice('If the account exists and is not verified, a new code has been sent.')
    } finally {
      setResendPending(false)
    }
  }

  return (
    <AuthShell
      title="Verify your email"
      subtitle={`Enter the 6-digit code sent to ${session.email}.`}
    >
      <form onSubmit={handleSubmit} className="space-y-4" noValidate>
        {error ? <Alert tone="error">{error}</Alert> : null}
        {notice ? <Alert tone="success">{notice}</Alert> : null}

        {!session.email_sent ? (
          <Alert tone="warning">
            We could not send the email automatically. Use “Send a new code” below, or
            check that your address is correct.
          </Alert>
        ) : null}

        <FormField
          label="Verification code"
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

        <p className="text-xs text-brand-500">
          The code expires at {formatDateTime(session.expires_at)} and can be used once.
          After 5 wrong attempts it is no longer valid.
        </p>

        <button type="submit" className="btn-primary w-full" disabled={pending}>
          {pending ? <InlineSpinner /> : null}
          {pending ? 'Verifying…' : 'Verify and continue'}
        </button>

        <button
          type="button"
          className="btn-secondary w-full"
          onClick={handleResend}
          disabled={resendPending}
        >
          {resendPending ? 'Sending…' : 'Send a new code'}
        </button>
      </form>
    </AuthShell>
  )
}
