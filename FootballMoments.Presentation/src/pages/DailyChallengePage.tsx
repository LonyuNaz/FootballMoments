import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { useAlbum } from '../album/album'
import type { Album } from '../api/album'
import { fetchDailyChallenge, type DailyChallenge, type SubmissionResult } from '../api/play'
import { useSession } from '../auth/session'
import { Countdown } from '../components/Countdown'
import { PlayQuestion } from '../components/PlayQuestion'
import { useTrackPageLoad } from '../useTrackPageLoad'

export function DailyChallengePage() {
  const { session } = useSession()
  const { album, refresh } = useAlbum()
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
    <main className="page">
      <h1 className="sr-only">Daily Challenge</h1>
      {challenge === undefined && !error && <p className="notice">Loading…</p>}
      {challenge === null && <p className="notice">There is no challenge today. Come back tomorrow!</p>}
      {challenge && (
        <>
          {!session && (
            <p className="notice">
              This is the challenge from {formatDate(challenge.challengeDate)}. <Link to="/sign-in">Sign in</Link> to
              play today's.
            </p>
          )}
          <PlayQuestion
            question={challenge.question}
            isDailyChallenge
            label={`Daily moment · ${formatDate(challenge.challengeDate)}`}
            onSubmitted={refresh}
            afterResult={(result) =>
              session ? (
                <Collected challenge={challenge} result={result} album={album} />
              ) : (
                <div className="after">
                  <p className="notice">
                    Without an account you don't get a score. Sign in to play today's moment, collect stickers and get
                    on the Leaderboard.
                  </p>
                  <div className="pair">
                    <Link className="button" to="/sign-in">Sign in</Link>
                    <Link className="button secondary" to="/sign-up">Create an account</Link>
                  </div>
                </div>
              )
            }
          />
        </>
      )}
      {error && <p className="error" role="alert">{error}</p>}
    </main>
  )
}

/** What a signed-in user gets under the result: their row of stickers, the wait for the next one and a way to share. */
function Collected({ challenge, result, album }: { challenge: DailyChallenge; result: SubmissionResult; album: Album | null }) {
  const [shared, setShared] = useState<string | null>(null)
  const week = album?.days.slice(-7) ?? []

  async function share() {
    const squares = result.results.map((r) => (r.isCorrect ? '🟩' : '🟥')).join('')
    const text = `Football Moments · ${formatDate(challenge.challengeDate)}\n${squares} ${result.score ?? 0}/${challenge.question.reward}`
    try {
      if (navigator.share) {
        await navigator.share({ text, url: window.location.origin })
      } else {
        await navigator.clipboard.writeText(`${text}\n${window.location.origin}`)
        setShared('Copied. Paste it wherever you like.')
      }
    } catch (e) {
      // Closing the share sheet is not an error.
      if ((e as Error).name !== 'AbortError') setShared('Sharing is not available in this browser.')
    }
  }

  return (
    <div className="after">
      {album && (
        <div className="streak-row">
          <div>
            <h2>{album.streak} {album.streak === 1 ? 'sticker' : 'stickers'} in a row</h2>
            <p>Next sticker in <Countdown /></p>
          </div>
          <ol className="week" aria-label={`Collected ${week.filter((d) => d.played).length} of the last 7 days`}>
            {week.map((day, index) => (
              <li
                key={day.date}
                className={[day.played ? 'got' : day.hasChallenge ? '' : 'none', index === week.length - 1 ? 'today' : '']
                  .join(' ')
                  .trim()}
              />
            ))}
          </ol>
        </div>
      )}
      <div className="pair">
        <button type="button" onClick={share}>Share result</button>
        <Link className="button secondary" to="/leaderboard">Leaderboard</Link>
      </div>
      {shared && <p className="notice" role="status">{shared}</p>}
    </div>
  )
}

/** Without a time, a date is read as UTC and can show as the day before. */
function formatDate(date: string) {
  return new Date(`${date}T00:00`).toLocaleDateString(undefined, { day: 'numeric', month: 'long' })
}
