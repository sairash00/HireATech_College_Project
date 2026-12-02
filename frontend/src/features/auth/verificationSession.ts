const STORAGE_KEY = 'hireatech.verification'

export interface VerificationSession {
  challenge_id: string
  email: string
  expires_at: string
  email_sent: boolean
}

/**
 * The verification challenge is kept in sessionStorage so a page refresh
 * (or a back/forward navigation) does not lose it. The challenge id is not a
 * secret — the emailed 6-digit code is.
 */
export function saveVerificationSession(session: VerificationSession): void {
  try {
    sessionStorage.setItem(STORAGE_KEY, JSON.stringify(session))
  } catch {
    // Private mode / storage disabled — the page still works without persistence.
  }
}

export function loadVerificationSession(): VerificationSession | null {
  try {
    const raw = sessionStorage.getItem(STORAGE_KEY)
    return raw ? (JSON.parse(raw) as VerificationSession) : null
  } catch {
    return null
  }
}

export function clearVerificationSession(): void {
  try {
    sessionStorage.removeItem(STORAGE_KEY)
  } catch {
    // ignore
  }
}
