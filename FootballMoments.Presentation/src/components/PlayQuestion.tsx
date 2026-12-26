import { useState, type FormEvent } from 'react'
import {
  addSubmission,
  revealHint,
  type Question,
  type SubmissionResult,
  type SubQuestionResult,
  type UsedHint,
} from '../api/play'
import { useSession } from '../auth/session'
import { points } from '../format'

type Props = {
  question: Question
  /** Whether this is played as the Daily Challenge, so that the score counts for the leaderboard. */
  isDailyChallenge?: boolean
}

/** Shows a question with its image and hints, and lets the user answer it once. */
export function PlayQuestion({ question, isDailyChallenge = false }: Props) {
  const { session } = useSession()
  const token = session?.token
  const [newResult, setNewResult] = useState<SubmissionResult | null>(null)
  const [newHints, setNewHints] = useState<UsedHint[]>([])
  const [failedImages, setFailedImages] = useState<string[]>([])
  const [error, setError] = useState<string | null>(null)
  const [pending, setPending] = useState(false)

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const { id, subQuestions } = question
    const form = new FormData(event.currentTarget)
    // Each input is named after its sub-question.
    const answers = subQuestions.map((s) => ({ subQuestionId: s.id, text: String(form.get(s.id)) }))
    setError(null)
    setPending(true)
    try {
      setNewResult(await addSubmission(id, answers, isDailyChallenge, token))
    } catch (e) {
      setError((e as Error).message)
    } finally {
      setPending(false)
    }
  }

  async function onHint(hintId: string) {
    setError(null)
    setPending(true)
    try {
      const answer = await revealHint(hintId, token)
      setNewHints((hints) => [...hints, answer])
    } catch (e) {
      setError((e as Error).message)
    } finally {
      setPending(false)
    }
  }

  const usedHints = [...question.myUsedHints, ...newHints]
  // The image of a used hint if there is one, otherwise the question's. Images that can't be loaded are skipped.
  const imageUrl = [question.image?.url, ...usedHints.map((h) => h.imageUrl)]
    .filter((url) => !!url && !failedImages.includes(url))
    .at(-1)
  const result = newResult ?? question.mySubmission

  return (
    <>
      <p>
        Reward: <strong>{points(question.reward)}</strong>
      </p>
      {imageUrl && (
        <img
          className="question-image"
          src={imageUrl}
          alt="Belongs to this question"
          onError={() => setFailedImages((failed) => [...failed, imageUrl])}
        />
      )}
      <form onSubmit={onSubmit}>
        {question.hints.length > 0 && (
          <section className="hints" aria-label="Hints">
            {question.hints.map(({ id, content, penalty }) => {
              const used = usedHints.find((h) => h.hintId === id)
              return used ? (
                <p key={id} className="hint">
                  Hint: <strong>{used.content}</strong>
                  {session && ` (−${points(penalty)})`}
                </p>
              ) : (
                <button key={id} type="button" className="hint" disabled={pending || !!result} onClick={() => onHint(id)}>
                  {content} (−{points(penalty)})
                </button>
              )
            })}
          </section>
        )}
        {question.subQuestions.map(({ id, text }) => {
          const answered = result?.results.find((r) => r.submissionText.subQuestionId === id)
          return (
            <div key={id}>
              <label>
                {text}
                <input
                  name={id}
                  autoComplete="off"
                  maxLength={500}
                  required
                  defaultValue={answered?.submissionText.text}
                  disabled={!!result}
                />
              </label>
              {answered && <Verdict result={answered} />}
            </div>
          )
        })}
        {!result && <button disabled={pending}>{pending ? 'Submitting…' : 'Submit answers'}</button>}
      </form>
      {result && (
        <p role="status">
          {newResult
            ? 'Thanks, your answers have been submitted.'
            : 'You have already submitted your answers to this question.'}
          {result.score !== null && ` You scored ${points(result.score)}.`}
        </p>
      )}
      {error && <p className="error" role="alert">{error}</p>}
    </>
  )
}

function Verdict({ result: { answer, isCorrect } }: { result: SubQuestionResult }) {
  if (!answer) return <p>The correct answer isn't available yet.</p>
  return (
    <div className="verdict">
      <p className={isCorrect ? 'correct' : 'incorrect'}>
        <span aria-hidden="true">{isCorrect ? '✓' : '✗'}</span> {isCorrect ? 'Correct' : 'Incorrect'}
      </p>
      <p>
        Correct answer: <strong>{answer.text}</strong>
      </p>
    </div>
  )
}
