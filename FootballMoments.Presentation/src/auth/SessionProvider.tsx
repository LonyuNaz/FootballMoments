import { useCallback, useEffect, useState, type ReactNode } from 'react'
import { fetchMe } from '../api/users'
import { loadSession, saveSession, SessionContext } from './session'

export function SessionProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState(loadSession)
  const [ready, setReady] = useState(session === null)
  const token = session?.token

  useEffect(() => saveSession(session), [session])

  /** Reloads the user, as their role may have changed since the session was saved. */
  const refreshUser = useCallback(
    () =>
      fetchMe(token).then(
        (user) => setSession((current) => (current && current.token === token ? user && { ...current, user } : current)),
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
