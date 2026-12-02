import type { AccountStatus, ApprovalStatus, UserRole } from '../../types/common'

/**
 * The user object the backend returns. It is not identical everywhere:
 *
 * - `login` omits `landmark` and `created_at`
 * - `GET /auth/me` and `verify-email` add `area_name`, `bio`, `visit_charge`
 *   and `approval_status`
 * - `PATCH /auth/me` returns only the basic columns
 *
 * so the extra fields are optional and the UI always falls back gracefully.
 */
export interface AuthUser {
  user_id: number
  full_name: string
  email: string
  phone: string | null
  landmark?: string | null
  role: UserRole
  area_id: number | null
  account_status: AccountStatus
  email_verified_at: string | null
  created_at?: string
  area_name?: string | null
  bio?: string | null
  visit_charge?: string | null
  approval_status?: ApprovalStatus | null
  technician_profile?: { approval_status: ApprovalStatus } | null
}

/** The verification challenge handed out at registration. */
export interface VerificationChallenge {
  required: boolean
  challenge_id: string
  expires_at: string
  email: string
  email_sent: boolean
}

export interface RegistrationResult {
  user: AuthUser
  verification: VerificationChallenge
}

export interface SessionResult {
  user: AuthUser
  session_expires_at: string
}

export interface MeResult {
  user: AuthUser
}

export interface RegisterPayload {
  full_name: string
  email: string
  password: string
  phone?: string
  area_id?: number
  landmark?: string
  bio?: string
}

export interface UpdateMePayload {
  full_name?: string
  phone?: string
  area_id?: number
  landmark?: string
}
