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
  /** Shown next to the submit button while the questions can still be answered. */
  beforeResult?: ReactNode
  /** Shown under the result. */
  afterResult?: (result: SubmissionResult, hintsUsed: number) => ReactNode
  /** Called once the user's answers are stored. */
  onSubmitted?: () => void
}

/**
 * Shows a question as a sticker with its hints, asks all its sub-questions together and lets the user answer them
 * once. After that it shows what was correct and the score.
 */
export function PlayQuestion({ question, isDailyChallenge = false, label, beforeResult, afterResult, onSubmitted }: Props) {
  const { session } = useSession()
  const token = session?.token
  const { subQuestions, hints, reward } = question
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

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const answers = subQuestions.map((s) => ({ subQuestionId: s.id, text: typed[s.id] ?? '' }))
    setError(null)
    const skipped = answers.find((a) => a.text.trim() === '')
    if (skipped) {
      // Enter in an answer just moves on to the next empty one. The button also says why nothing was submitted.
      if (!(document.activeElement instanceof HTMLInputElement)) setError('Answer every question first.')
      document.getElementById(`answer-${skipped.subQuestionId}`)?.focus()
      return
    }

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
      <div className="sticker-image">
        {imageUrl ? (
          <img
            src={imageUrl}
            alt="The pitch from above, with every player's position at this moment"
            onError={() => setFailedImages((failed) => [...failed, imageUrl])}
          />
        ) : (
          'No image for this moment'
        )}
      </div>
      <figcaption className="sticker-band">
        <span className={result ? 'roundel done' : 'roundel'} aria-hidden="true">
          {result ? <CheckIcon /> : '?'}
        </span>
        <span className="band-text">{label}</span>
        {session && !result ? (
          <span className="to-win">
            <span className="coin">{Math.max(0, reward - penalties)}</span> of {points(reward)}
          </span>
        ) : (
          <span className="emblem" aria-hidden="true">M&prime;</span>
        )}
      </figcaption>
    </figure>
  )

  const hintStrip = usedHints.length > 0 && (
    <div className="info-strip">
      <span className="info-icon" aria-hidden="true"><BulbIcon /></span>
      <div>
        <span className="label">{usedHints.length === 1 ? 'Hint used' : 'Hints used'}</span>
        <span>{usedHints.map((used) => used.content).join(' · ')}</span>
      </div>
    </div>
  )

  if (result) {
    const correct = result.results.filter((r) => r.isCorrect).length
    // The same sum as the API's: a share of the reward, rounded.
    const earned = Math.round((reward * correct) / Math.max(1, result.results.length))

    return (
      <div className="moment">
        {sticker}
        <div className="moment-side">
          {hintStrip}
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
        </div>
      </div>
    )
  }

  return (
    <div className="moment">
      {sticker}
      <div className="moment-side">
        <form className="play" onSubmit={onSubmit} noValidate>
          {subQuestions.map(({ id, text }) => (
            <div key={id} className="question">
              <label htmlFor={`answer-${id}`}>{text}</label>
              <AnswerInput
                id={`answer-${id}`}
                value={typed[id] ?? ''}
                onChange={(answer) => setTyped((all) => ({ ...all, [id]: answer }))}
                disabled={pending}
                token={token}
              />
            </div>
          ))}

          {hints.length > 0 && (
            <section className="hint-slots" aria-label="Hints">
              {hints.map(({ id, content, penalty }) => {
                const used = usedHints.find((h) => h.hintId === id)
                return used ? (
                  <p key={id} className="hint-slot used" role="status">
                    <span>{content} <strong>{used.content}</strong></span>
                    <span className="cost">Used{session && <> · &minus;{penalty}</>}</span>
                  </p>
                ) : (
                  <button key={id} type="button" className="hint-slot" disabled={pending} onClick={() => onHint(id)}>
                    {content}
                    <span className="cost">Hint{session && <> · &minus;{penalty}</>}</span>
                  </button>
                )
              })}
            </section>
          )}

          {error && <p className="error" role="alert">{error}</p>}

          <div className="play-actions">
            {beforeResult}
            <button disabled={pending}>{pending ? 'Submitting…' : 'Submit answers'}</button>
          </div>
        </form>
      </div>
    </div>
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
