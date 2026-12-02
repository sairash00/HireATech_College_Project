import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react'
import { ApiError } from '../../lib/api'
import { authApi } from './api'
import type { AuthUser, RegisterPayload, RegistrationResult, UpdateMePayload } from './types'

type AuthStatus = 'loading' | 'authenticated' | 'anonymous'

interface AuthContextValue {
  user: AuthUser | null
  status: AuthStatus
  isAuthenticated: boolean
  login: (email: string, password: string) => Promise<AuthUser>
  logout: () => Promise<void>
  register: (
    role: 'customer' | 'technician',
    payload: RegisterPayload,
  ) => Promise<RegistrationResult>
  verifyEmail: (challengeId: string, code: string) => Promise<AuthUser>
  resendVerification: (email: string) => Promise<string>
  resetPassword: (payload: {
    email: string
    code: string
    new_password: string
  }) => Promise<void>
  updateProfile: (payload: UpdateMePayload) => Promise<AuthUser>
  refresh: () => Promise<AuthUser | null>
}

const AuthContext = createContext<AuthContextValue | null>(null)

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(null)
  const [status, setStatus] = useState<AuthStatus>('loading')

  // The session cookie is httpOnly, so the only way to know who is signed in is
  // to ask the backend. This runs once on app start.
  const refresh = useCallback(async (): Promise<AuthUser | null> => {
    try {
      const { data } = await authApi.me()
      setUser(data.user)
      setStatus('authenticated')
      return data.user
    } catch (error) {
      if (!(error instanceof ApiError) || error.status !== 401) {
        // Network problem or an unexpected status: treat the visitor as a guest
        // but keep the app usable.
        console.warn('Could not restore the session:', error)
      }
      setUser(null)
      setStatus('anonymous')
      return null
    }
  }, [])

  useEffect(() => {
    void refresh()
  }, [refresh])

  const login = useCallback(async (email: string, password: string) => {
    const { data } = await authApi.login({ email, password })
    setUser(data.user)
    setStatus('authenticated')
    return data.user
  }, [])

  const logout = useCallback(async () => {
    try {
      await authApi.logout()
    } finally {
      setUser(null)
      setStatus('anonymous')
    }
  }, [])

  const register = useCallback(
    async (role: 'customer' | 'technician', payload: RegisterPayload) => {
      const { data } =
        role === 'customer'
          ? await authApi.registerCustomer(payload)
          : await authApi.registerTechnician(payload)
      return data
    },
    [],
  )

  const verifyEmail = useCallback(async (challengeId: string, code: string) => {
    const { data } = await authApi.verifyEmail({ challenge_id: challengeId, code })
    setUser(data.user)
    setStatus('authenticated')
    return data.user
  }, [])

  const resendVerification = useCallback(async (email: string) => {
    const { message } = await authApi.resendVerification(email)
    return message ?? 'If the account exists and is not verified, a new code has been sent.'
  }, [])

  const resetPassword = useCallback(
    async (payload: { email: string; code: string; new_password: string }) => {
      // Every failure comes back with the same message, so nothing is special-cased here.
      await authApi.resetPassword(payload)
    },
    [],
  )

  const updateProfile = useCallback(async (payload: UpdateMePayload) => {
    const { data } = await authApi.updateMe(payload)
    // PATCH /auth/me returns the smaller user shape, so merge it over the
    // cached one instead of replacing it (area_name, bio, … would be lost).
    setUser((previous) => (previous ? { ...previous, ...data.user } : data.user))
    return data.user
  }, [])

  const value = useMemo<AuthContextValue>(
    () => ({
      user,
      status,
      isAuthenticated: status === 'authenticated' && user !== null,
      login,
      logout,
      register,
      verifyEmail,
      resendVerification,
      resetPassword,
      updateProfile,
      refresh,
    }),
    [
      user,
      status,
      login,
      logout,
      register,
      verifyEmail,
      resendVerification,
      resetPassword,
      updateProfile,
      refresh,
    ],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth(): AuthContextValue {
  const context = useContext(AuthContext)
  if (!context) throw new Error('useAuth must be used inside <AuthProvider>')
  return context
}
