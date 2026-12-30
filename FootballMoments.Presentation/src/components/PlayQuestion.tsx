import { useState, type FormEvent, type ReactNode } from 'react'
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
import { AnswerInput } from './AnswerInput'
import { BulbIcon, CheckIcon, CrossIcon } from './icons'

type Props = {
  question: Question
  /** Whether this is played as the Daily Challenge, so that the score counts for the leaderboard. */
  isDailyChallenge?: boolean
  /** What the sticker's name band says, such as "Daily moment · 28 December". */
  label: string
  /** Shown under the questions while they can still be answered. */
  beforeResult?: ReactNode
  /** Shown under the result. */
  afterResult?: (result: SubmissionResult, hintsUsed: number) => ReactNode
  /** Called once the user's answers are stored. */
  onSubmitted?: () => void
}

/**
 * Shows a question as a sticker with its hints, asks its sub-questions one at a time and lets the user answer them
 * once. After that it shows what was correct and the score.
 */
export function PlayQuestion({ question, isDailyChallenge = false, label, beforeResult, afterResult, onSubmitted }: Props) {
  const { session } = useSession()
  const token = session?.token
  const { subQuestions, hints, reward } = question
  const [step, setStep] = useState(0)
  // Only after moving between questions, so that opening the page doesn't raise the keyboard on a phone.
  const [moved, setMoved] = useState(false)
  const [typed, setTyped] = useState<Record<string, string>>({})
  const [newResult, setNewResult] = useState<SubmissionResult | null>(null)
  const [newHints, setNewHints] = useState<UsedHint[]>([])
  const [failedImages, setFailedImages] = useState<string[]>([])
  const [error, setError] = useState<string | null>(null)
  const [pending, setPending] = useState(false)

  const usedHints = [...question.myUsedHints, ...newHints]
  // The image of a used hint if there is one, otherwise the question's. Images that can't be loaded are skipped.
  const imageUrl = [question.image?.url, ...usedHints.map((h) => h.imageUrl)]
    .filter((url) => !!url && !failedImages.includes(url))
    .at(-1)
  const result = newResult ?? question.mySubmission
  const penalties = usedHints.reduce((sum, used) => sum + (hints.find((h) => h.id === used.hintId)?.penalty ?? 0), 0)
  const current = subQuestions[Math.min(step, subQuestions.length - 1)]
  const isLast = step >= subQuestions.length - 1

  function goTo(next: number) {
    setStep(next)
    setMoved(true)
    setError(null)
  }

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!isLast) return goTo(step + 1)

    const answers = subQuestions.map((s) => ({ subQuestionId: s.id, text: typed[s.id] ?? '' }))
    const skipped = answers.findIndex((a) => a.text.trim() === '')
    if (skipped >= 0) return goTo(skipped)

    setError(null)
    setPending(true)
    try {
      setNewResult(await addSubmission(question.id, answers, isDailyChallenge, token))
      onSubmitted?.()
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
      setNewHints((used) => [...used, answer])
    } catch (e) {
      setError((e as Error).message)
    } finally {
      setPending(false)
    }
  }

  const sticker = (
    <figure className={result ? 'sticker collected' : 'sticker'}>
      {imageUrl ? (
        <img
          src={imageUrl}
          alt="The pitch from above, with every player's position at this moment"
          onError={() => setFailedImages((failed) => [...failed, imageUrl])}
        />
      ) : (
        <div className="sticker-empty">No image for this moment</div>
      )}
      <figcaption className="sticker-band">
        <span className={result ? 'roundel done' : 'roundel'} aria-hidden="true">
          {result ? <CheckIcon /> : '?'}
        </span>
        <span className="band-text">{label}</span>
        <span className="emblem" aria-hidden="true">M&prime;</span>
      </figcaption>
    </figure>
  )

  const hintStrips = usedHints.map((used) => (
    <div key={used.hintId} className="info-strip">
      <span className="info-icon" aria-hidden="true"><BulbIcon /></span>
      <div>
        <span className="label">Hint used</span>
        <span>{used.content}</span>
      </div>
    </div>
  ))

  if (result) {
    const correct = result.results.filter((r) => r.isCorrect).length
    // The same sum as the API's: a share of the reward, rounded.
    const earned = Math.round((reward * correct) / Math.max(1, result.results.length))

    return (
      <>
        {sticker}
        {hintStrips}
        <p className="sr-only" role="status">
          {newResult ? 'Your answers have been submitted.' : 'You have already answered this question.'}
          {result.score !== null && ` You scored ${points(result.score)}.`}
        </p>
        {result.score !== null && (
          <section className="score" aria-label="Your score">
            <div className="panel-head" aria-hidden="true">Your score</div>
            <div className="score-cells">
              <div>
                <strong>+{earned}</strong>
                <span className="label">{correct} of {result.results.length} correct</span>
              </div>
              <div>
                <strong>&minus;{penalties}</strong>
                <span className="label">{usedHints.length} {usedHints.length === 1 ? 'hint' : 'hints'} used</span>
              </div>
              <div className="total">
                <strong>{result.score}</strong>
                <span className="label">of {points(reward)}</span>
              </div>
            </div>
          </section>
        )}
        <ul className="answers">
          {subQuestions.map(({ id, text }) => {
            const answered = result.results.find((r) => r.submissionText.subQuestionId === id)
            return answered && <Verdict key={id} question={text} result={answered} />
          })}
        </ul>
        {afterResult?.(result, usedHints.length)}
      </>
    )
  }

  return (
    <>
      {sticker}
      {hintStrips}
      <form className="play" onSubmit={onSubmit}>
        <div className="play-top">
          <ol className="slots" aria-label={`Question ${step + 1} of ${subQuestions.length}`}>
            {subQuestions.map((s, index) => (
              <li
                key={s.id}
                className={index === step ? 'current' : typed[s.id]?.trim() ? 'filled' : undefined}
                aria-current={index === step ? 'step' : undefined}
              >
                {index + 1}
              </li>
            ))}
          </ol>
          {session && (
            <p className="to-win">
              <span className="coin">{Math.max(0, reward - penalties)}</span> of {points(reward)} to win
            </p>
          )}
        </div>

        <div className="question">
          <label htmlFor={`answer-${current.id}`}>{current.text}</label>
          <AnswerInput
            // A new input for every question, so that the browser moves the cursor along.
            key={current.id}
            id={`answer-${current.id}`}
            value={typed[current.id] ?? ''}
            onChange={(text) => setTyped((all) => ({ ...all, [current.id]: text }))}
            disabled={pending}
            autoFocus={moved}
            token={token}
          />
        </div>

        {hints.length > 0 && (
          <section className="hint-slots" aria-label="Hints">
            {hints.map(({ id, content, penalty }) =>
              usedHints.some((h) => h.hintId === id) ? (
                <p key={id} className="hint-slot used">
                  {content}
                  <span className="cost">Used{session && <> · &minus;{penalty}</>}</span>
                </p>
              ) : (
                <button key={id} type="button" className="hint-slot" disabled={pending} onClick={() => onHint(id)}>
                  {content}
                  <span className="cost">Hint{session && <> · &minus;{penalty}</>}</span>
                </button>
              ),
            )}
          </section>
        )}

        {error && <p className="error" role="alert">{error}</p>}

        <div className="step-actions">
          {step > 0 && (
            <button type="button" className="secondary back" disabled={pending} onClick={() => goTo(step - 1)}>
              Back
            </button>
          )}
          <button disabled={pending}>{pending ? 'Submitting…' : isLast ? 'Submit answers' : 'Next question'}</button>
        </div>
      </form>
      {beforeResult}
    </>
  )
}

function Verdict({ question, result }: { question: string; result: SubQuestionResult }) {
  const { answer, isCorrect, submissionText } = result
  // Also after a forgiven typo, so that it is clear what was accepted.
  const typedOtherwise = answer && submissionText.text.trim().toLowerCase() !== answer.text.toLowerCase()

  return (
    <li>
      <span className={isCorrect ? 'mark correct' : 'mark incorrect'} role="img" aria-label={isCorrect ? 'Correct' : 'Incorrect'}>
        {isCorrect ? <CheckIcon /> : <CrossIcon />}
      </span>
      <div>
        <span className="label">{question}</span>
        <strong>{answer ? answer.text : "The correct answer isn't available yet."}</strong>
      </div>
      {!isCorrect && <span className="said">You said <s>{submissionText.text}</s></span>}
      {isCorrect && typedOtherwise && <span className="said">You typed {submissionText.text}</span>}
    </li>
  )
}
