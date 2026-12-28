import { useCallback, useEffect, useState, type ReactNode } from 'react'
import { revokeRefreshToken, type Session } from '../api/auth'
import { fetchMe } from '../api/users'
import { belongsToSameUser, loadSession, onSessionChange, readSession, SessionContext, writeSession } from './session'

export function SessionProvider({ children }: { children: ReactNode }) {
  // Its tokens stay the ones from when this tab opened or signed in. The saved session has the newest.
  const [session, setSessionState] = useState(loadSession)
  const [ready, setReady] = useState(session === null)
  const token = session?.token

  /** Signs in or out. */
  const setSession = useCallback((next: Session | null) => {
    const previous = readSession()
    if (previous?.refreshToken) revokeRefreshToken(previous.refreshToken)
    writeSession(next)
    setSessionState(next)
  }, [])

  useEffect(
    () =>
      onSessionChange(() => {
        const saved = loadSession()
        // Signed out, or signed in as someone else, from another tab.
        if (token && !(saved && belongsToSameUser(saved.token, token))) setSessionState(null)
      }),
    [token],
  )

  /** Reloads the user, as their role may have changed since the session was saved. */
  const refreshUser = useCallback(
    () =>
      fetchMe(token).then(
        (user) => {
          const saved = readSession()
          if (token && saved && belongsToSameUser(saved.token, token)) writeSession(user && { ...saved, user })
          setSessionState((current) => (current && current.token === token ? user && { ...current, user } : current))
        },
        () => {
          // Keep the saved session if the API can't be reached; it checks access itself.
        },
      ),
    [token],
  )

  useEffect(() => {
    if (!ready) void refreshUser().then(() => setReady(true))
  }, [ready, refreshUser])

  return <SessionContext value={{ session, setSession, refreshUser }}>{ready && children}</SessionContext>
}
