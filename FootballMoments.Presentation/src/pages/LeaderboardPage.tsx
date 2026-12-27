import { useEffect, useState } from 'react'
import { fetchLeaderboard, type LeaderboardEntry } from '../api/leaderboard'
import { useSession } from '../auth/session'
import { useTrackPageLoad } from '../useTrackPageLoad'

export function LeaderboardPage() {
  const { session } = useSession()
  const { token } = session!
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

  return (
    <main className="card wide">
      <h1>Leaderboard</h1>
      <p>The 10 users with the most points for Daily Challenges.</p>
      {!entries && !error && <p>Loading…</p>}
      {entries?.length === 0 && <p>Nobody has played a Daily Challenge yet.</p>}
      {entries && entries.length > 0 && (
        <div className="table-scroll">
          <table>
            <thead>
              <tr><th>Rank</th><th>Name</th><th>Points</th></tr>
            </thead>
            <tbody>
              {entries.map((entry, index) => (
                // Names aren't unique.
                <tr key={index}>
                  <td>{entry.rank}</td>
                  <td className="name">{entry.displayName}</td>
                  <td>{entry.totalScore}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {error && <p className="error" role="alert">{error}</p>}
    </main>
  )
}
