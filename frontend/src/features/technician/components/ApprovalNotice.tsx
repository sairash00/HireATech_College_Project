import { Alert } from '../../../components/ui/Alert'
import { useAuth } from '../../auth/AuthContext'

/**
 * Shown on every technician screen until an admin approves the account.
 *
 * Email verification and technician approval are separate gates: verifying the
 * email with the OTP only lets the technician sign in. The account stays out of
 * customer search — and the API refuses to let it accept bookings — until an
 * administrator sets `approval_status` to `approved`.
 */
export function ApprovalNotice() {
  const { user } = useAuth()

  if (user?.role !== 'technician') return null

  const status = user.approval_status ?? user.technician_profile?.approval_status ?? null
  if (!status || status === 'approved') return null

  if (status === 'pending') {
    return (
      <div className="mt-4">
        <Alert tone="warning" title="Waiting for admin approval">
          Your email is verified, so you can sign in and set everything up. An
          administrator must still approve your technician account before you appear in
          the customer search and can accept bookings.
        </Alert>
      </div>
    )
  }

  return (
    <div className="mt-4">
      <Alert
        tone="error"
        title={status === 'rejected' ? 'Technician application rejected' : 'Technician account suspended'}
      >
        Your account is <span className="font-semibold">{status}</span>, so you are hidden
        from the customer search and cannot accept bookings. Contact an administrator if
        you think this is a mistake.
      </Alert>
    </div>
  )
}
