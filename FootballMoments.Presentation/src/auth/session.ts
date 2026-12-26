import { createContext, useContext } from 'react'
import type { Session } from '../api/auth'

const STORAGE_KEY = 'footballmoments.session'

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

export function loadSession(): Session | null {
  try {
    const session = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? 'null') as Session | null
    return session && !isExpired(session.token) ? session : null
  } catch {
    return null
  }
}

export function saveSession(session: Session | null) {
  if (session) localStorage.setItem(STORAGE_KEY, JSON.stringify(session))
  else localStorage.removeItem(STORAGE_KEY)
}

function isExpired(token: string) {
  const payload = token.split('.')[1].replace(/-/g, '+').replace(/_/g, '/')
  const { exp } = JSON.parse(atob(payload)) as { exp: number }
  return exp * 1000 <= Date.now()
}
