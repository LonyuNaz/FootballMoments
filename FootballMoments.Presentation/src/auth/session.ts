import { createContext, useContext } from 'react'
import type { Session } from '../api/auth'

const STORAGE_KEY = 'footballmoments.session'
const SESSION_ENDED = 'footballmoments.session-ended'

export type SessionContextValue = {
  session: Session | null
  setSession: (session: Session | null) => void
  refreshUser: () => Promise<void>
}

export const SessionContext = createContext<SessionContextValue | null>(null)

export function useSession() {
  const value = useContext(SessionContext)
  if (!value) throw new Error('useSession must be used inside SessionProvider')
  return value
}

/** The saved session, or null if there is none or the user has to sign in again. */
export function loadSession(): Session | null {
  const session = readSession()
  return session && (session.refreshToken || !isExpired(session.token)) ? session : null
}

/** The saved session, even if it has expired. Any tab can change it at any time. */
export function readSession(): Session | null {
  try {
    const session = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? 'null') as Session | null
    // Fails if the token is unreadable.
    if (session) readToken(session.token)
    return session
  } catch {
    return null
  }
}

export function writeSession(session: Session | null) {
  if (session) localStorage.setItem(STORAGE_KEY, JSON.stringify(session))
  else localStorage.removeItem(STORAGE_KEY)
}

/** Removes the saved session because the API refused to continue it, and tells this tab. */
export function endSession() {
  writeSession(null)
  window.dispatchEvent(new Event(SESSION_ENDED))
}

/** Calls back when the saved session may have changed other than through this tab's setSession. */
export function onSessionChange(callback: () => void) {
  // The browser only sends "storage" to the other tabs.
  window.addEventListener('storage', callback)
  window.addEventListener(SESSION_ENDED, callback)
  return () => {
    window.removeEventListener('storage', callback)
    window.removeEventListener(SESSION_ENDED, callback)
  }
}

export function belongsToSameUser(token: string, otherToken: string) {
  return readToken(token).sub === readToken(otherToken).sub
}

/** Or almost expired, so that a request can still arrive in time. */
export function isExpired(token: string) {
  return readToken(token).exp * 1000 <= Date.now() + 30_000
}

function readToken(token: string) {
  const payload = token.split('.')[1].replace(/-/g, '+').replace(/_/g, '/')
  return JSON.parse(atob(payload)) as { sub: string; exp: number }
}
