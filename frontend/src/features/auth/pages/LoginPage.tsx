import { useState, type FormEvent } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { Alert } from '../../../components/ui/Alert'
import { FormField } from '../../../components/ui/FormField'
import { InlineSpinner } from '../../../components/ui/Spinner'
import { ApiError } from '../../../lib/api'
import { ROLE_HOME } from '../../../types/common'
import { useAuth } from '../AuthContext'
import { AuthShell } from '../components/AuthShell'

const DEMO_ACCOUNTS = [
  { label: 'Customer', email: 'customer@hireatech.local', password: 'Customer@123' },
  { label: 'Technician', email: 'tech@hireatech.local', password: 'Tech@123' },
  { label: 'Admin', email: 'admin@hireatech.local', password: 'Admin@123' },
]

export function LoginPage() {
  const { login } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()

  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({})
  const [pending, setPending] = useState(false)
  const [showResend, setShowResend] = useState(false)
  const [resendMessage, setResendMessage] = useState<string | null>(null)

  const redirectTo =
    (location.state as { from?: string } | null)?.from ?? undefined

  async function handleSubmit(event: FormEvent) {
    event.preventDefault()
    setError(null)
    setFieldErrors({})
    setPending(true)
    try {
      const user = await login(email.trim(), password)
      navigate(redirectTo ?? ROLE_HOME[user.role], { replace: true })
    } catch (err) {
      if (err instanceof ApiError) {
        setError(err.message)
        setFieldErrors(err.fieldErrors)
        if (err.status === 403 && err.message.toLowerCase().includes('not verified')) {
          setShowResend(true)
        }
      } else {
        setError('Something went wrong. Please try again.')
      }
    } finally {
      setPending(false)
    }
  }

  return (
    <AuthShell
      title="Welcome back"
      subtitle="Sign in to your HireATech account."
      footer={
        <>
          New to HireATech?{' '}
          <Link to="/register" className="font-semibold text-brand-700 hover:underline">
            Create an account
          </Link>
        </>
      }
    >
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

        <FormField
          label="Password"
          name="password"
          type="password"
          autoComplete="current-password"
          value={password}
          error={fieldErrors.password}
          onChange={(event) => setPassword(event.target.value)}
          placeholder="••••••••"
          required
        />

        <div className="flex justify-end">
          <Link to="/forgot-password" className="text-sm font-medium text-brand-700 hover:underline">
            Forgot password?
          </Link>
        </div>

        <button type="submit" className="btn-primary w-full" disabled={pending}>
          {pending ? <InlineSpinner /> : null}
          {pending ? 'Signing in…' : 'Sign in'}
        </button>
      </form>

      {showResend ? (
        <div className="mt-6 rounded-2xl border border-[#efcba7] bg-peach p-4 text-sm text-[#6b3a10]">
          <p className="font-semibold text-[#6b3a10]">Your email is not verified yet</p>
          <p className="mt-1 text-[#6b3a10]">
            We can send a fresh 6-digit code to <span className="font-medium">{email || 'your address'}</span>.
          </p>
          <ResendButton
            email={email.trim()}
            onDone={(message) => {
              setResendMessage(message)
              setShowResend(false)
            }}
          />
        </div>
      ) : null}

      {resendMessage ? (
        <div className="mt-4">
          <Alert tone="success">{resendMessage}</Alert>
        </div>
      ) : null}

      <div className="mt-6 rounded-2xl border border-line bg-brand-100/60 p-4">
        <p className="text-xs font-semibold uppercase tracking-wide text-brand-700">Demo accounts</p>
        <div className="mt-2 grid gap-2">
          {DEMO_ACCOUNTS.map((account) => (
            <button
              key={account.email}
              type="button"
              className="flex items-center justify-between rounded-xl bg-white px-3 py-2 text-left text-xs text-brand-800 ring-1 ring-line transition hover:bg-brand-100"
              onClick={() => {
                setEmail(account.email)
                setPassword(account.password)
                setError(null)
              }}
            >
              <span className="font-semibold">{account.label}</span>
              <span>{account.email}</span>
            </button>
          ))}
        </div>
        <p className="mt-3 text-[11px] leading-5 text-brand-500">
          More technicians: <span className="font-semibold">tech1…tech10@hireatech.local</span>{' '}
          (Tech@123). More customers:{' '}
          <span className="font-semibold">customer1…customer10@hireatech.local</span>{' '}
          (Customer@123).
        </p>
      </div>
    </AuthShell>
  )
}

function ResendButton({
  email,
  onDone,
}: {
  email: string
  onDone: (message: string) => void
}) {
  const { resendVerification } = useAuth()
  const [pending, setPending] = useState(false)

  async function handleResend() {
    if (!email) return
    setPending(true)
    try {
      onDone(await resendVerification(email))
    } catch {
      onDone('If the account exists and is not verified, a new code has been sent.')
    } finally {
      setPending(false)
    }
  }

  return (
    <button
      type="button"
      className="btn-secondary mt-3"
      onClick={handleResend}
      disabled={pending || !email}
    >
      {pending ? 'Sending…' : 'Send a new code'}
    </button>
  )
}
