import { useEffect, useRef, useState, type RefObject } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { fetchRandomQuestion, type Question } from '../api/play'
import { useSession } from '../auth/session'
import { PlayQuestion } from '../components/PlayQuestion'
import { useTrackPageLoad } from '../useTrackPageLoad'

/** Starts over with another question on every visit, also when its link is clicked while it is already open. */
export function RandomQuestionPage() {
  const { key } = useLocation()
  const previousId = useRef<string | null>(null)
  return <RandomQuestion key={key} previousId={previousId} />
}

function RandomQuestion({ previousId }: { previousId: RefObject<string | null> }) {
  const navigate = useNavigate()
  const { session } = useSession()
  const { token } = session!
  // Undefined while loading, null when there is no question.
  const [question, setQuestion] = useState<Question | null>()
  const [error, setError] = useState<string | null>(null)
  // Skipping counts as opening the page again.
  useTrackPageLoad('RandomQuestionPageLoaded')

  useEffect(() => {
    let stale = false
    fetchRandomQuestion(previousId.current, token).then(
      (result) => {
        if (stale) return
        previousId.current = result?.id ?? null
        setQuestion(result)
      },
      (e: Error) => !stale && setError(e.message),
    )
    return () => {
      stale = true
    }
  }, [token, previousId])

  const another = () => navigate('/random-question', { replace: true })

  return (
    <main className="page play-page">
      <h1 className="sr-only">Random question</h1>
      {question === undefined && !error && <p className="notice">Loading…</p>}
      {question === null && <p className="notice">There are no questions left for you to play. Come back later!</p>}
      {question && (
        <PlayQuestion
          question={question}
          label="Practice moment"
          beforeResult={
            <button type="button" className="secondary" onClick={another}>Skip this one</button>
          }
          afterResult={() => (
            <div className="after">
              <p>Practice points don't count for the Leaderboard.</p>
              <button type="button" onClick={another}>Next question</button>
            </div>
          )}
        />
      )}
      {error && <p className="error" role="alert">{error}</p>}
    </main>
  )
}
