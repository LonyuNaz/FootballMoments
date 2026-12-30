import { useEffect, useState, type FormEvent } from 'react'
import { fetchQuestionImages } from '../api/images'
import { createQuestion } from '../api/questions'
import { useSession } from '../auth/session'
import { ImageSelect } from '../components/ImageSelect'
import { ImageUpload } from '../components/ImageUpload'
import { PitchEditor, type SavedPitch } from '../components/PitchEditor'

type AnswerDraft = { key: number; text: string }
type SubQuestionDraft = { key: number; text: string; answers: AnswerDraft[]; mainAnswerKey: number }
type HintDraft = { key: number; content: string; answer: string; penalty: string; blobUri: string }

// Identifies rows while they are added and removed. The API assigns the real ids.
let lastKey = 0
const newKey = () => ++lastKey

const newAnswer = (): AnswerDraft => ({ key: newKey(), text: '' })
const newHint = (): HintDraft => ({ key: newKey(), content: '', answer: '', penalty: '1', blobUri: '' })

function newSubQuestion(): SubQuestionDraft {
  const answer = newAnswer()
  return { key: newKey(), text: '', answers: [answer], mainAnswerKey: answer.key }
}

const newDraft = () => ({
  reward: '10',
  imageBlobUri: '',
  subQuestions: [newSubQuestion()],
  hints: [] as HintDraft[],
})

/** Changes the one item with this key. */
function update<T extends { key: number }>(items: T[], key: number, changes: Partial<T>) {
  return items.map((item) => (item.key === key ? { ...item, ...changes } : item))
}

function remove<T extends { key: number }>(items: T[], key: number) {
  return items.filter((item) => item.key !== key)
}

export function NewQuestionPage() {
  const { session } = useSession()
  const { token } = session!
  const [draft, setDraft] = useState(newDraft)
  const [error, setError] = useState<string | null>(null)
  const [saved, setSaved] = useState(false)
  const [pending, setPending] = useState(false)
  const [images, setImages] = useState<string[]>([])
  const [imagesError, setImagesError] = useState<string | null>(null)
  const [drawing, setDrawing] = useState(false)
  const { subQuestions, hints } = draft

  // Keeps what was uploaded while the list was still loading.
  const addImages = (blobUris: string[]) =>
    setImages((current) => [...new Set([...current, ...blobUris])].sort((a, b) => a.localeCompare(b)))

  useEffect(() => {
    let cancelled = false
    fetchQuestionImages(token)
      .then((blobUris) => {
        if (cancelled) return
        if (blobUris) addImages(blobUris)
        else setImagesError('The images could not be loaded from the storage.')
      })
      .catch((e: Error) => {
        if (!cancelled) setImagesError(e.message)
      })
    return () => {
      cancelled = true
    }
  }, [token])

  function change(changes: Partial<typeof draft>) {
    setDraft((current) => ({ ...current, ...changes }))
    setSaved(false)
  }

  const changeSubQuestion = (key: number, changes: Partial<SubQuestionDraft>) =>
    change({ subQuestions: update(subQuestions, key, changes) })
  const changeHint = (key: number, changes: Partial<HintDraft>) => change({ hints: update(hints, key, changes) })

  function removeAnswer(subQuestion: SubQuestionDraft, key: number) {
    const answers = remove(subQuestion.answers, key)
    const mainAnswerKey = subQuestion.mainAnswerKey === key ? answers[0].key : subQuestion.mainAnswerKey
    changeSubQuestion(subQuestion.key, { answers, mainAnswerKey })
  }

  /** Uses a drawn pitch as the question's image, and its shirt colours as a hint unless a hint already has an image. */
  function applyPitch({ image, shirtsImage, shirts }: SavedPitch) {
    addImages([image, shirtsImage])
    const shirtsHint = { ...newHint(), content: 'Show the shirt colours of both teams', answer: shirts, penalty: '4', blobUri: shirtsImage }
    change({ imageBlobUri: image, hints: hints.some((h) => h.blobUri !== '') ? hints : [...hints, shirtsHint] })
  }

  async function onSubmit(event: FormEvent) {
    event.preventDefault()
    setError(null)
    setSaved(false)
    setPending(true)
    try {
      await createQuestion(
        {
          reward: Number(draft.reward),
          imageBlobUri: draft.imageBlobUri || null,
          subQuestions: subQuestions.map((s) => ({
            text: s.text,
            answers: s.answers.map((a) => ({ text: a.text, isMainAnswer: a.key === s.mainAnswerKey })),
          })),
          hints: hints.map((h) => ({
            content: h.content,
            penalty: Number(h.penalty),
            answer: h.answer,
            answerBlobUri: h.blobUri || null,
          })),
        },
        token,
      )
      setDraft(newDraft())
      setSaved(true)
    } catch (e) {
      setError((e as Error).message)
    } finally {
      setPending(false)
    }
  }

  return (
    <main className="card wide">
      <h1>New question</h1>
      <ImageUpload token={token} onUploaded={(blobUri) => addImages([blobUri])} />
      <div className="actions">
        <button type="button" className="secondary" aria-expanded={drawing} onClick={() => setDrawing(!drawing)}>
          {drawing ? 'Close the pitch drawing' : 'Draw the pitch instead'}
        </button>
      </div>
      {drawing && <PitchEditor token={token} onSaved={applyPitch} />}
      {imagesError && <p className="error" role="alert">{imagesError}</p>}
      <form onSubmit={onSubmit}>
        {/* Locks everything while saving, so that no changes get lost when the form is cleared. */}
        <fieldset className="plain" disabled={pending}>
          <div className="columns">
            <label>
              Reward (points)
              <input
                type="number"
                min={0}
                max={10000}
                required
                value={draft.reward}
                onChange={(e) => change({ reward: e.target.value })}
              />
            </label>
            <ImageSelect
              label="Image (optional)"
              images={images}
              value={draft.imageBlobUri}
              onChange={(imageBlobUri) => change({ imageBlobUri })}
            />
          </div>
          <p className="note">Players only see the question after a superadmin has verified it and optionally given it a date.</p>

          <h2>Sub-questions</h2>
          {subQuestions.map((subQuestion, index) => (
            <fieldset key={subQuestion.key}>
              <legend>Sub-question {index + 1}</legend>
              <label>
                Question
                <input
                  maxLength={500}
                  required
                  value={subQuestion.text}
                  onChange={(e) => changeSubQuestion(subQuestion.key, { text: e.target.value })}
                />
              </label>
              <p className="note">Every answer counts as correct. The main one is shown after an incorrect answer.</p>
              {subQuestion.answers.map((answer, answerIndex) => (
                <div key={answer.key} className="answer-row">
                  <input
                    aria-label={`Answer ${answerIndex + 1} to sub-question ${index + 1}`}
                    placeholder="Answer"
                    maxLength={500}
                    required
                    pattern="[\p{L}0-9 \-]+"
                    title="Only letters, numbers, spaces and dashes"
                    value={answer.text}
                    onChange={(e) =>
                      changeSubQuestion(subQuestion.key, {
                        answers: update(subQuestion.answers, answer.key, { text: e.target.value }),
                      })
                    }
                  />
                  <label className="main-answer">
                    <input
                      type="radio"
                      name={`main-answer-${subQuestion.key}`}
                      checked={answer.key === subQuestion.mainAnswerKey}
                      onChange={() => changeSubQuestion(subQuestion.key, { mainAnswerKey: answer.key })}
                    />
                    Main
                  </label>
                  <button
                    type="button"
                    className="secondary"
                    aria-label={`Remove answer ${answerIndex + 1} to sub-question ${index + 1}`}
                    disabled={subQuestion.answers.length === 1}
                    onClick={() => removeAnswer(subQuestion, answer.key)}
                  >
                    Remove
                  </button>
                </div>
              ))}
              <div className="actions">
                <button
                  type="button"
                  className="secondary"
                  onClick={() => changeSubQuestion(subQuestion.key, { answers: [...subQuestion.answers, newAnswer()] })}
                >
                  Add answer
                </button>
                <button
                  type="button"
                  className="secondary"
                  disabled={subQuestions.length === 1}
                  onClick={() => change({ subQuestions: remove(subQuestions, subQuestion.key) })}
                >
                  Remove sub-question
                </button>
              </div>
            </fieldset>
          ))}
          <button
            type="button"
            className="secondary"
            onClick={() => change({ subQuestions: [...subQuestions, newSubQuestion()] })}
          >
            Add sub-question
          </button>

          <h2>Hints</h2>
          {hints.map((hint, index) => (
            <fieldset key={hint.key}>
              <legend>Hint {index + 1}</legend>
              <label>
                Hint
                <input
                  maxLength={500}
                  required
                  value={hint.content}
                  onChange={(e) => changeHint(hint.key, { content: e.target.value })}
                />
              </label>
              <label>
                Answer, shown once the hint is used
                <input
                  maxLength={500}
                  required
                  value={hint.answer}
                  onChange={(e) => changeHint(hint.key, { answer: e.target.value })}
                />
              </label>
              <div className="columns">
                <label>
                  Penalty (points)
                  <input
                    type="number"
                    min={0}
                    max={10000}
                    required
                    value={hint.penalty}
                    onChange={(e) => changeHint(hint.key, { penalty: e.target.value })}
                  />
                </label>
                <ImageSelect
                  label="Image (optional, for one hint)"
                  images={images}
                  value={hint.blobUri}
                  disabled={hints.some((h) => h.key !== hint.key && h.blobUri !== '')}
                  onChange={(blobUri) => changeHint(hint.key, { blobUri })}
                />
              </div>
              <div className="actions">
                <button
                  type="button"
                  className="secondary"
                  onClick={() => change({ hints: remove(hints, hint.key) })}
                >
                  Remove hint
                </button>
              </div>
            </fieldset>
          ))}
          <button type="button" className="secondary" onClick={() => change({ hints: [...hints, newHint()] })}>
            Add hint
          </button>

          <button className="submit">{pending ? 'Saving…' : 'Create question'}</button>
        </fieldset>
        {saved && <p role="status">The question has been created. A superadmin has to verify it now.</p>}
        {error && <p className="error" role="alert">{error}</p>}
      </form>
    </main>
  )
}
