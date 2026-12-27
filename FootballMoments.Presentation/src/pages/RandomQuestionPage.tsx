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

  return (
    <main className="card challenge">
      <h1>Random question</h1>
      {question === undefined && !error && <p>Loading…</p>}
      {question === null && <p>There are no questions left for you to play. Come back later!</p>}
      {question && (
        <>
          <PlayQuestion question={question} />
          <button type="button" className="secondary submit" onClick={() => navigate('/random-question', { replace: true })}>
            Skip
          </button>
        </>
      )}
      {error && <p className="error" role="alert">{error}</p>}
    </main>
  )
}
