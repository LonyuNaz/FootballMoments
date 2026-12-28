import { Link } from 'react-router-dom'
import { useAlbum } from '../album/album'
import type { AlbumDay } from '../api/album'
import { EVENT_VIEWERS, QUESTION_CREATORS, QUESTION_VERIFIERS, USER_MANAGERS } from '../auth/roles'
import { useSession } from '../auth/session'
import { useTrackPageLoad } from '../useTrackPageLoad'

/** The user's collected Daily Challenges, their account and, for admins, the way to the admin pages. */
export function AlbumPage() {
  const { session, setSession } = useSession()
  const { album } = useAlbum()
  const { user } = session!
  useTrackPageLoad('AlbumPageLoaded')

  const scheduled = album?.days.filter((d) => d.hasChallenge) ?? []
  const collected = scheduled.filter((d) => d.played).length
  const adminPages = [
    { to: '/questions/new', label: 'New question', roles: QUESTION_CREATORS },
    { to: '/questions/verify', label: 'Verify questions', roles: QUESTION_VERIFIERS },
    { to: '/events', label: 'Events', roles: EVENT_VIEWERS },
    { to: '/users', label: 'Users', roles: USER_MANAGERS },
  ].filter((page) => page.roles.includes(user.role))

  return (
    <main className="page">
      <section className="panel">
        <div className="panel-head" aria-hidden="true">The last 4 weeks</div>
        <h1>Your album</h1>
        {!album && <p>Loading…</p>}
        {album && (
          <>
            <p className="big-number">
              <strong>{album.streak}</strong> {album.streak === 1 ? 'sticker' : 'stickers'} in a row
            </p>
            <p className="note">
              {collected} of {scheduled.length} daily moments collected. Every Daily Challenge you answer becomes a
              sticker.
            </p>
            <ol className="album-grid">
              {album.days.map((day, index) => (
                <Slot key={day.date} day={day} isToday={index === album.days.length - 1} />
              ))}
            </ol>
          </>
        )}
      </section>

      <section className="panel">
        <h2>{user.displayName}</h2>
        <p className="note">{user.email}</p>
        <button type="button" className="secondary" onClick={() => setSession(null)}>Sign out</button>
      </section>

      {adminPages.length > 0 && (
        <section className="panel">
          <h2>Admin</h2>
          <ul className="link-list">
            {adminPages.map((page) => (
              <li key={page.to}><Link className="button secondary" to={page.to}>{page.label}</Link></li>
            ))}
          </ul>
        </section>
      )}
    </main>
  )
}

function Slot({ day, isToday }: { day: AlbumDay; isToday: boolean }) {
  const date = new Date(`${day.date}T00:00`)
  const name = date.toLocaleDateString(undefined, { day: 'numeric', month: 'long' })
  const number = date.getDate()

  if (day.played) {
    return (
      <li className="got" aria-label={`${name}: collected, ${day.score} of ${day.reward} points`}>
        <span aria-hidden="true">{number}</span>
        <small aria-hidden="true">{day.score}/{day.reward}</small>
      </li>
    )
  }
  if (!day.hasChallenge) {
    return (
      <li className="none" aria-label={`${name}: no challenge`}>
        <span aria-hidden="true">{number}</span>
      </li>
    )
  }
  if (isToday) {
    return (
      <li className="open">
        <Link to="/daily-challenge" aria-label={`${name}: play today's challenge`}>
          <span aria-hidden="true">{number}<br />Play</span>
        </Link>
      </li>
    )
  }
  return (
    <li aria-label={`${name}: not collected`}>
      <span aria-hidden="true">{number}</span>
    </li>
  )
}
