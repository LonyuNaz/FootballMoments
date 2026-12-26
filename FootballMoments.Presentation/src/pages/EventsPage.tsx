import { useEffect, useState } from 'react'
import { fetchRecentEvents, subscribeToEvents, type UserEvent } from '../api/events'
import { useSession } from '../auth/session'

const MAX_EVENTS = 50

const STATUS_TEXT = {
  connecting: 'Connecting…',
  live: 'Live',
  reconnecting: 'Connection lost. Reconnecting…',
  ended: 'Live updates have stopped. Reload the page to try again.',
}

function merge(current: UserEvent[], incoming: UserEvent[]) {
  const byId = new Map([...current, ...incoming].map((event) => [event.id, event]))
  return [...byId.values()].sort((a, b) => b.id - a.id).slice(0, MAX_EVENTS)
}

export function EventsPage() {
  const { session, refreshUser } = useSession()
  const token = session!.token
  const [events, setEvents] = useState<UserEvent[]>([])
  const [status, setStatus] = useState<keyof typeof STATUS_TEXT>('connecting')
  const [error, setError] = useState<string | null>(null)

  useEffect(
    () =>
      subscribeToEvents(token, {
        onEvent: (event) => setEvents((current) => merge(current, [event])),
        onConnected: () => {
          setStatus('live')
          // Also runs after a reconnect, which fills in anything missed while offline.
          fetchRecentEvents(token).then(
            (recent) => {
              setError(null)
              setEvents((current) => merge(current, recent))
            },
            (e: Error) => setError(e.message),
          )
        },
        onDisconnected: () => setStatus((s) => (s === 'ended' ? s : 'reconnecting')),
        onEnded: () => {
          setStatus('ended')
          // Usually means the role changed, in which case this leaves the page.
          void refreshUser()
        },
      }),
    [token, refreshUser],
  )

  return (
    <main className="card wide">
      <h1>User events</h1>
      <p role="status">{STATUS_TEXT[status]}</p>
      {error && <p className="error" role="alert">{error}</p>}
      <div className="table-scroll">
        <table>
          <thead>
            <tr><th>Time</th><th>Event</th><th>User</th></tr>
          </thead>
          <tbody>
            {events.map((event) => (
              <tr key={event.id}>
                <td>{new Date(event.occurredAt).toLocaleString()}</td>
                <td>{event.eventType}</td>
                <td>{event.user?.email ?? 'Not signed in'}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p>Showing the latest {MAX_EVENTS} events.</p>
    </main>
  )
}
