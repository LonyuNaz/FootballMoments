import { useEffect, useState } from 'react'
import { fetchRandomQuestion, type Question } from '../api/play'
import { useSession } from '../auth/session'
import { PlayQuestion } from '../components/PlayQuestion'

export function RandomQuestionPage() {
  const { session } = useSession()
  const { token } = session!
  // Undefined while loading, null when there is no question.
  const [question, setQuestion] = useState<Question | null>()
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    let stale = false
    fetchRandomQuestion(token).then(
      (result) => !stale && setQuestion(result),
      (e: Error) => !stale && setError(e.message),
    )
    return () => {
      stale = true
    }
  }, [token])

  return (
    <main className="card challenge">
      <h1>Random question</h1>
      {question === undefined && !error && <p>Loading…</p>}
      {question === null && <p>There are no questions to play yet.</p>}
      {question && <PlayQuestion question={question} />}
      {error && <p className="error" role="alert">{error}</p>}
    </main>
  )
}
