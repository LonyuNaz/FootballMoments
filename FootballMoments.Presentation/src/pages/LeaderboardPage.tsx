import { useEffect, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { trackEvent } from '../api/events'
import { fetchInviteLink, removeFriend } from '../api/friends'
import { fetchRanking, type LeaderboardEntry, type Ranking, type RankingPeriod } from '../api/leaderboard'
import { useSession } from '../auth/session'
import { shareText } from '../share'
import { useTrackPageLoad } from '../useTrackPageLoad'

const PERIODS: { value: RankingPeriod; param: string; label: string }[] = [
  { value: 'Week', param: 'week', label: 'This week' },
  { value: 'Month', param: 'month', label: 'This month' },
  { value: 'AllTime', param: 'all', label: 'All time' },
]

/** The points for Daily Challenges, for a week, a month or all time, among everyone or among the user's friends. */
export function LeaderboardPage() {
  const { session } = useSession()
  const { token, user } = session!
  // In the address, so that a link can open one board and Back returns to the previous one.
  const [params, setParams] = useSearchParams()
  const period = PERIODS.find((p) => p.param === params.get('board')) ?? PERIODS[0]
  const friendsOnly = params.get('with') === 'friends'
  const [loaded, setLoaded] = useState<{ key: string; ranking: Ranking } | null>(null)
  const [error, setError] = useState<string | null>(null)
  // Goes up to load the board again, such as after removing a friend.
  const [version, setVersion] = useState(0)
  useTrackPageLoad('LeaderboardPageLoaded')

  const key = `${period.value} ${friendsOnly}`
  useEffect(() => {
    let stale = false
    fetchRanking(period.value, friendsOnly, token).then(
      (ranking) => {
        if (stale) return
        setLoaded({ key, ranking })
        setError(null)
      },
      (e: Error) => !stale && setError(e.message),
    )
    return () => {
      stale = true
    }
  }, [period.value, friendsOnly, token, key, version])

  function show(board: string, withFriends: boolean) {
    setParams(withFriends ? { board, with: 'friends' } : { board }, { replace: true })
  }

  // Never the previous board under the new heading.
  const ranking = loaded?.key === key ? loaded.ranking : null
  // Display names are unique, so this is the user's own row.
  const isMe = (entry: LeaderboardEntry) => entry.displayName === user.displayName
  const friends = friendsOnly && ranking ? ranking.entries.filter((entry) => !isMe(entry)) : []
  const what = { Week: 'this week, Monday to Sunday', Month: 'this month', AllTime: 'so far' }[period.value]

  return (
    <main className="page">
      <section className="panel">
        <div className="panel-head" aria-hidden="true">Daily Challenges</div>
        <h1>Leaderboard</h1>
        <div className="segments" role="group" aria-label="Period">
          {PERIODS.map((p) => (
            <button key={p.param} type="button" aria-pressed={p === period} onClick={() => show(p.param, friendsOnly)}>
              {p.label}
            </button>
          ))}
        </div>
        <div className="segments" role="group" aria-label="Players">
          <button type="button" aria-pressed={!friendsOnly} onClick={() => show(period.param, false)}>Everyone</button>
          <button type="button" aria-pressed={friendsOnly} onClick={() => show(period.param, true)}>Friends</button>
        </div>
        <p className="note">
          Points for the Daily Challenges {what}. Only challenges played on the day itself count.
        </p>

        {!ranking && !error && <p>Loading…</p>}
        {ranking && ranking.entries.length === 0 && (
          <p>Nobody has points {period.value === 'AllTime' ? 'yet' : what.split(',')[0]}. Play today's moment to be the first.</p>
        )}
        {ranking && ranking.entries.length > 0 && (
          <div className="table-scroll">
            <table>
              <thead>
                <tr>
                  <th>Rank</th>
                  <th>Name</th>
                  {period.value !== 'AllTime' && <th className="played">Played</th>}
                  <th className="points">Points</th>
                </tr>
              </thead>
              <tbody>
                {ranking.entries.map((entry) => (
                  <Row key={entry.displayName} entry={entry} isMe={isMe(entry)} />
                ))}
                {ranking.me && !ranking.entries.some(isMe) && (
                  <>
                    <tr className="gap" aria-hidden="true"><td colSpan={4}>…</td></tr>
                    <Row entry={ranking.me} isMe />
                  </>
                )}
              </tbody>
            </table>
          </div>
        )}
        {ranking && !friendsOnly && ranking.players > 0 && (
          <p className="note">
            {ranking.players} {ranking.players === 1 ? 'player' : 'players'} on this board.
            {!ranking.me && ' You are not on it yet: play today\'s moment on the day itself.'}
          </p>
        )}
        {error && <p className="error" role="alert">{error}</p>}
      </section>

      {friendsOnly ? (
        <Friends token={token} friends={friends} loaded={ranking !== null} onChanged={() => setVersion((v) => v + 1)} />
      ) : (
        <section className="panel">
          <h2>Play against friends</h2>
          <p className="note">Send a friend your invite link and get a board with just the two of you, or the whole group.</p>
          <button type="button" className="secondary" onClick={() => show(period.param, true)}>Open the friends board</button>
        </section>
      )}
    </main>
  )
}

function Row({ entry, isMe }: { entry: LeaderboardEntry; isMe: boolean }) {
  return (
    <tr className={isMe ? 'me' : undefined}>
      <td className="rank">{entry.rank}</td>
      <td className="name">{entry.displayName}{isMe && <span className="sr-only"> (you)</span>}</td>
      {entry.played !== null && <td className="played">{entry.played}</td>}
      <td className="points">{entry.totalScore}</td>
    </tr>
  )
}

type FriendsProps = {
  token: string
  /** Everyone on the friends board except the user. */
  friends: LeaderboardEntry[]
  loaded: boolean
  onChanged: () => void
}

/** The invite link, and the way to end a friendship. */
function Friends({ token, friends, loaded, onChanged }: FriendsProps) {
  const [link, setLink] = useState<string | null>(null)
  const [message, setMessage] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)
  // The friend whose Remove button was pressed once. A second press removes them.
  const [removing, setRemoving] = useState<string | null>(null)

  async function invite() {
    setError(null)
    setMessage(null)
    try {
      const inviteLink = link ?? (await fetchInviteLink(token))
      setLink(inviteLink)
      trackEvent('FriendInvited', token)
      setMessage(await shareText(`Play Football Moments against me: one goal a day, seen from above. ${inviteLink}`))
    } catch (e) {
      setError((e as Error).message)
    }
  }

  async function remove(displayName: string) {
    if (removing !== displayName) {
      setRemoving(displayName)
      return
    }
    setError(null)
    try {
      await removeFriend(displayName, token)
      setRemoving(null)
      onChanged()
    } catch (e) {
      setError((e as Error).message)
    }
  }

  return (
    <section className="panel">
      <h2>Your friends</h2>
      <p className="note">
        Send your invite link. Whoever opens it and signs in is on your friends board, and you are on theirs.
      </p>
      <button type="button" onClick={invite}>Invite a friend</button>
      {link && (
        <label>
          Your invite link
          <input readOnly value={link} onFocus={(e) => e.target.select()} />
        </label>
      )}
      {message && <p role="status">{message}</p>}
      {loaded && friends.length === 0 && <p>You have no friends here yet.</p>}
      {friends.length > 0 && (
        <ul className="friends">
          {friends.map((friend) => (
            <li key={friend.displayName}>
              <span>{friend.displayName}</span>
              <button type="button" className="secondary danger" onClick={() => remove(friend.displayName)}>
                {removing === friend.displayName ? 'Really remove?' : 'Remove'}
              </button>
            </li>
          ))}
        </ul>
      )}
      {error && <p className="error" role="alert">{error}</p>}
    </section>
  )
}
