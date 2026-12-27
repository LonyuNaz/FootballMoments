import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { fetchDailyChallenge, type DailyChallenge } from '../api/play'
import { useSession } from '../auth/session'
import { PlayQuestion } from '../components/PlayQuestion'
import { useTrackPageLoad } from '../useTrackPageLoad'

export function DailyChallengePage() {
  const { session } = useSession()
  const token = session?.token
  // Undefined while loading, null when there is no challenge.
  const [challenge, setChallenge] = useState<DailyChallenge | null>()
  const [error, setError] = useState<string | null>(null)
  useTrackPageLoad('DailyChallengePageLoaded')

  useEffect(() => {
    let stale = false
    fetchDailyChallenge(token).then(
      (result) => !stale && setChallenge(result),
      (e: Error) => !stale && setError(e.message),
    )
    return () => {
      stale = true
    }
  }, [token])

  return (
    <main className="card challenge">
      <h1>Daily Challenge</h1>
      {challenge === undefined && !error && <p>Loading…</p>}
      {challenge === null && <p>There is no challenge today. Come back tomorrow!</p>}
      {challenge && (
        <>
          {!session && (
            <p>
              This is the challenge from {formatDate(challenge.challengeDate)}. <Link to="/sign-in">Sign in</Link> to
              play today's.
            </p>
          )}
          <PlayQuestion question={challenge.question} isDailyChallenge />
        </>
      )}
      {error && <p className="error" role="alert">{error}</p>}
    </main>
  )
}

/** Without a time, a date is read as UTC and can show as the day before. */
function formatDate(date: string) {
  return new Date(`${date}T00:00`).toLocaleDateString(undefined, { day: 'numeric', month: 'long' })
}
