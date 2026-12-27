import { useCallback, useEffect, useState, type FormEvent } from 'react'
import {
  denyQuestion,
  fetchUnverifiedQuestion,
  verifyQuestion,
  type BlobImage,
  type UnverifiedQuestion,
} from '../api/questions'
import { useSession } from '../auth/session'
import { points } from '../format'

export function VerifyQuestionsPage() {
  const { session } = useSession()
  const { token } = session!
  // Undefined while loading, null when every question is verified.
  const [question, setQuestion] = useState<UnverifiedQuestion | null>()
  const [date, setDate] = useState('')
  const [done, setDone] = useState<'verified' | 'denied' | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [pending, setPending] = useState<'verify' | 'deny' | null>(null)

  const show = useCallback((next: UnverifiedQuestion | null) => {
    setQuestion(next)
    setDate(next?.challengeDate ?? '')
  }, [])

  useEffect(() => {
    let stale = false
    fetchUnverifiedQuestion(token).then(
      (result) => !stale && show(result),
      (e: Error) => !stale && setError(e.message),
    )
    return () => {
      stale = true
    }
  }, [token, show])

  function onSubmit(event: FormEvent) {
    event.preventDefault()
    void decide('verify')
  }

  function onDeny() {
    if (window.confirm('Deny this question? It will be permanently deleted. Its images are kept.')) void decide('deny')
  }

  async function decide(decision: 'verify' | 'deny') {
    if (!question) return
    setError(null)
    setDone(null)
    setPending(decision)
    try {
      if (decision === 'verify') await verifyQuestion(question.id, date || null, token)
      else await denyQuestion(question.id, token)
      setDone(decision === 'verify' ? 'verified' : 'denied')
      setQuestion(undefined)
      show(await fetchUnverifiedQuestion(token))
    } catch (e) {
      setError((e as Error).message)
    } finally {
      setPending(null)
    }
  }

  const dateTaken = !!question?.takenDates.includes(date)

  return (
    <main className="card wide">
      <h1>Verify questions</h1>
      {done && <p role="status">The question has been {done}.</p>}
      {question === undefined && !error && <p>Loading…</p>}
      {question === null && <p>There are no questions to verify.</p>}
      {question && (
        <>
          <p>
            Reward: <strong>{points(question.reward)}</strong>
          </p>
          {question.image && <InspectedImage key={question.id} image={question.image} />}

          <h2>Sub-questions</h2>
          <ol>
            {question.subQuestions.map(({ id, text, answers }) => (
              <li key={id}>
                {text}
                <ul>
                  {answers.map((answer) => (
                    <li key={answer.id}>
                      {answer.text}
                      {answer.isMainAnswer && <strong> (main answer)</strong>}
                    </li>
                  ))}
                </ul>
              </li>
            ))}
          </ol>

          <h2>Hints</h2>
          {question.hints.length === 0 && <p>This question has no hints.</p>}
          <ol>
            {question.hints.map(({ id, content, penalty, answer, answerImage }) => (
              <li key={id}>
                {content} (−{points(penalty)})
                <ul>
                  <li>Answer: {answer ?? 'none'}</li>
                </ul>
                {answerImage && <InspectedImage image={answerImage} />}
              </li>
            ))}
          </ol>

          <form onSubmit={onSubmit}>
            <label>
              Daily Challenge date (optional)
              <input
                type="date"
                value={date}
                disabled={!!pending}
                aria-describedby="date-note"
                aria-invalid={dateTaken}
                onChange={(e) => setDate(e.target.value)}
              />
            </label>
            <p id="date-note" className={dateTaken ? 'error' : 'note'}>
              {dateTaken
                ? 'There is already a question for this date. Choose another one.'
                : 'Without a date, the question only appears on the Random question page.'}
            </p>
            <div className="actions">
              <button disabled={!!pending || dateTaken}>{pending === 'verify' ? 'Verifying…' : 'Verify question'}</button>
              <button type="button" className="secondary danger" disabled={!!pending} onClick={onDeny}>
                {pending === 'deny' ? 'Denying…' : 'Deny question'}
              </button>
            </div>
          </form>
        </>
      )}
      {error && <p className="error" role="alert">{error}</p>}
    </main>
  )
}

/** Unlike players, whoever verifies a question should notice an image that can't be loaded. */
function InspectedImage({ image: { blobUri, url } }: { image: BlobImage }) {
  const [failed, setFailed] = useState(false)

  return (
    <figure>
      {url && !failed ? (
        <img className="question-image" src={url} alt="" onError={() => setFailed(true)} />
      ) : (
        <p className="error">This image could not be loaded.</p>
      )}
      <figcaption className="note">{blobUri}</figcaption>
    </figure>
  )
}
