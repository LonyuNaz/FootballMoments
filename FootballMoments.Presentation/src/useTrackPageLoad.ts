import { useEffect, useRef } from 'react'
import { trackEvent, type UserEventType } from './api/events'
import { useSession } from './auth/session'

/** Records one user event each time the calling component is opened. */
export function useTrackPageLoad(eventType: UserEventType) {
  const { session } = useSession()
  const token = session?.token
  const tracked = useRef(false)

  useEffect(() => {
    // StrictMode runs effects twice in development; record each load once.
    if (tracked.current) return
    tracked.current = true
    trackEvent(eventType, token)
  }, [eventType, token])
}
