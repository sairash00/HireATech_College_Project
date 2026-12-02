import { api } from '../../lib/api'
import type { Area } from '../../types/common'
import type {
  MeResult,
  RegisterPayload,
  RegistrationResult,
  SessionResult,
  UpdateMePayload,
} from './types'

/** Every auth endpoint of the backend (`/api/auth/*`). */
export const authApi = {
  registerCustomer: (payload: RegisterPayload) =>
    api.post<RegistrationResult>('/auth/register/customer', payload),

  registerTechnician: (payload: RegisterPayload) =>
    api.post<RegistrationResult>('/auth/register/technician', payload),

  /** `challenge_id` comes from the register response; the code comes from the email. */
  verifyEmail: (payload: { challenge_id: string; code: string }) =>
    api.post<SessionResult>('/auth/verify-email', payload),

  /** Always the same answer, for every address (OWASP). */
  resendVerification: (email: string) => api.post<null>('/auth/resend-verification', { email }),

  /** Always the same answer, for every address (OWASP). */
  forgotPassword: (email: string) => api.post<null>('/auth/forgot-password', { email }),

  /** Every failure comes back as the same 400 message. */
  resetPassword: (payload: { email: string; code: string; new_password: string }) =>
    api.post<null>('/auth/reset-password', payload),

  login: (payload: { email: string; password: string }) =>
    api.post<SessionResult>('/auth/login', payload),

  logout: () => api.post<null>('/auth/logout'),

  me: () => api.get<MeResult>('/auth/me'),

  updateMe: (payload: UpdateMePayload) => api.patch<MeResult>('/auth/me', payload),

  /** Public helper used by the signup and profile forms. */
  areas: () => api.get<{ areas: Area[] }>('/catalog/areas'),
}
