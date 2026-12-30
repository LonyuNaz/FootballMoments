import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { trackEvent } from '../api/events'
import { addFriend, pendingInvite } from '../api/friends'
import { useSession } from '../auth/session'

/** Where an invite link leads. Signed-in visitors become friends with its owner; others are asked to sign in first. */
export function FriendInvitePage() {
  const { session } = useSession()
  const { code = '' } = useParams()
  const token = session?.token
  // The display name of the new friend.
  const [friend, setFriend] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    if (!token) {
      // Layout picks it up again once the visitor has signed in.
      pendingInvite.write(code)
      return
    }
    let stale = false
    // Accepting twice changes nothing, so it doesn't matter that development runs this effect twice.
    addFriend(code, token).then(
      (displayName) => {
        if (stale) return
        setFriend(displayName)
        trackEvent('FriendAdded', token)
      },
      (e: Error) => !stale && setError(e.message),
    )
    return () => {
      stale = true
    }
  }, [code, token])

  return (
    <main className="page">
      <section className="panel">
        <div className="panel-head" aria-hidden="true">Invitation</div>
        {!session && (
          <>
            <h1>A friend invited you</h1>
            <p>
              Football Moments shows one goal a day from straight above. Sign in or create an account, and you two get
              a leaderboard of your own.
            </p>
            <div className="pair">
              <Link className="button" to="/sign-up">Create an account</Link>
              <Link className="button secondary" to="/sign-in">Sign in</Link>
            </div>
          </>
        )}
        {session && !friend && !error && <p>Loading…</p>}
        {friend && (
          <>
            <h1>You and {friend} are friends</h1>
            <p>You are on each other's friends board from now on.</p>
            <div className="pair">
              <Link className="button" to="/leaderboard?board=week&with=friends">Friends board</Link>
              <Link className="button secondary" to="/daily-challenge">Play today</Link>
            </div>
          </>
        )}
        {error && (
          <>
            <h1>That didn't work</h1>
            <p className="error" role="alert">{error}</p>
            <Link className="button secondary" to="/leaderboard?board=week&with=friends">Friends board</Link>
          </>
        )}
      </section>
    </main>
  )
}
