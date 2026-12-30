import { trackEvent } from './events'
import { graphql } from './graphql'

export type SubQuestionResult = {
  submissionText: { subQuestionId: string; text: string }
  /** The matched answer, or the main one after an incorrect answer. Null if the sub-question has no answers. */
  answer: { text: string } | null
  isCorrect: boolean
}

export type SubmissionResult = {
  results: SubQuestionResult[]
  /** Null when nobody was signed in. */
  score: number | null
}

export type Hint = { id: string; content: string; penalty: number }
export type UsedHint = {
  hintId: string
  content: string
  /** An image to show instead of the question's, if the hint has one. */
  imageUrl: string | null
}

export type Question = {
  id: string
  reward: number
  /** The URL is null if the API can't reach the image storage. */
  image: { url: string | null } | null
  subQuestions: { id: string; text: string }[]
  hints: Hint[]
  /** What the signed-in user already answered, if anything. */
  mySubmission: SubmissionResult | null
  /** The answers to the hints the signed-in user already used. */
  myUsedHints: UsedHint[]
}

export type DailyChallenge = {
  /** YYYY-MM-DD */
  challengeDate: string
  question: Question
}

const RESULT_FIELDS = 'results { submissionText { subQuestionId text } answer { text } isCorrect } score'
const USED_HINT_FIELDS = 'hintId content imageUrl'
const QUESTION_FIELDS = `
  id reward image { url } subQuestions { id text } hints { id content penalty }
  mySubmission { ${RESULT_FIELDS} }
  myUsedHints { ${USED_HINT_FIELDS} }`

/** Today's challenge where the user is, or null if there is none. Without a token it's yesterday's. */
export async function fetchDailyChallenge(token?: string) {
  const data = await graphql<{ dailyChallenge: DailyChallenge | null }>(
    `query DailyChallenge($today: DateOnly!) {
      dailyChallenge(today: $today) { challengeDate question { ${QUESTION_FIELDS} } }
    }`,
    { today: localDate(new Date()) },
    token,
  )
  return data.dailyChallenge
}

/** A random question that the user hasn't answered and that isn't the challenge of today or later, or null if there is none. */
export async function fetchRandomQuestion(
  /** The question the user just saw, if any. It only comes back if there is no other one. */
  previousId: string | null,
  token: string,
) {
  const data = await graphql<{ randomQuestion: Question | null }>(
    `query RandomQuestion($today: DateOnly!, $previousId: ID) {
      randomQuestion(today: $today, previousId: $previousId) { ${QUESTION_FIELDS} }
    }`,
    { today: localDate(new Date()), previousId },
    token,
  )
  return data.randomQuestion
}

export async function addSubmission(
  questionId: string,
  answers: { subQuestionId: string; text: string }[],
  /** Only then does the score count for the leaderboard. */
  isDailyChallenge: boolean,
  token?: string,
) {
  const data = await graphql<{ addSubmission: SubmissionResult }>(
    `mutation AddSubmission($questionId: ID!, $answers: [SubQuestionInput!]!, $isDailyChallenge: Boolean!) {
      addSubmission(questionId: $questionId, answers: $answers, isDailyChallenge: $isDailyChallenge) { ${RESULT_FIELDS} }
    }`,
    { questionId, answers, isDailyChallenge },
    token,
  )
  trackEvent(isDailyChallenge ? 'DailyChallengeSubmitted' : 'RandomQuestionSubmitted', token)
  return data.addSubmission
}

/** Reveals the answer to a hint. With a token, the API also records that the user used it. */
export async function revealHint(hintId: string, token?: string) {
  const data = await graphql<{ useHint: UsedHint }>(
    `mutation UseHint($hintId: ID!) {
      useHint(hintId: $hintId) { ${USED_HINT_FIELDS} }
    }`,
    { hintId },
    token,
  )
  trackEvent('HintUsed', token)
  return data.useHint
}

/** Names to offer while someone types an answer, best match first. Empty below 2 letters or numbers. */
export async function fetchSuggestions(search: string, token?: string) {
  const data = await graphql<{ answerSuggestions: string[] }>(
    `query AnswerSuggestions($search: String!) {
      answerSuggestions(search: $search)
    }`,
    { search },
    token,
  )
  return data.answerSuggestions
}

/** YYYY-MM-DD in the user's time zone; toISOString would use UTC. */
export function localDate(date: Date) {
  const pad = (n: number) => String(n).padStart(2, '0')
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`
}
