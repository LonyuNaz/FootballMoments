import { useEffect, useState } from 'react'
import { fetchLeaderboard, type LeaderboardEntry } from '../api/leaderboard'
import { useSession } from '../auth/session'
import { useTrackPageLoad } from '../useTrackPageLoad'

export function LeaderboardPage() {
  const { session } = useSession()
  const { token, user } = session!
  // Undefined while loading.
  const [entries, setEntries] = useState<LeaderboardEntry[]>()
  const [error, setError] = useState<string | null>(null)
  useTrackPageLoad('LeaderboardPageLoaded')

  useEffect(() => {
    let stale = false
    fetchLeaderboard(token).then(
      (result) => !stale && setEntries(result),
      (e: Error) => !stale && setError(e.message),
    )
    return () => {
      stale = true
    }
  }, [token])

  // Display names are unique, so this is the user's own row.
  const onTheBoard = entries?.some((entry) => entry.displayName === user.displayName)

  return (
    <main className="page">
      <section className="panel">
        <div className="panel-head" aria-hidden="true">Daily Challenges</div>
        <h1>Leaderboard</h1>
        <p className="note">The 10 players with the most points for Daily Challenges.</p>
        {!entries && !error && <p>Loading…</p>}
        {entries?.length === 0 && <p>Nobody has played a Daily Challenge yet.</p>}
        {entries && entries.length > 0 && (
          <div className="table-scroll">
            <table>
              <thead>
                <tr><th>Rank</th><th>Name</th><th style={{ textAlign: 'right' }}>Points</th></tr>
              </thead>
              <tbody>
                {entries.map((entry) => (
                  <tr key={entry.displayName} className={entry.displayName === user.displayName ? 'me' : undefined}>
                    <td className="rank">{entry.rank}</td>
                    <td className="name">{entry.displayName}</td>
                    <td className="points">{entry.totalScore}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        {entries && entries.length > 0 && !onTheBoard && (
          <p className="note">You're not in the top 10 yet. Every Daily Challenge you play on the day itself adds to your total.</p>
        )}
        {error && <p className="error" role="alert">{error}</p>}
      </section>
    </main>
  )
}
