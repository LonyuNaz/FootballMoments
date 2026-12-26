import { useEffect, useRef } from 'react'
import { trackEvent } from '../api/events'
import { useSession } from '../auth/session'

export function HomePage() {
  const { session } = useSession()
  const token = session?.token
  const tracked = useRef(false)

  useEffect(() => {
    // StrictMode runs effects twice in development; record each load once.
    if (tracked.current) return
    tracked.current = true
    trackEvent('HomePageLoaded', token)
  }, [token])

  return (
    <main className="card">
      <h1>Welcome</h1>
      <p>You are signed in to Football Moments.</p>
    </main>
  )
}
