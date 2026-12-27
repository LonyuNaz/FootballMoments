import { graphql } from './graphql'

export type NewQuestion = {
  reward: number
  imageBlobUri: string | null
  subQuestions: { text: string; answers: { text: string; isMainAnswer: boolean }[] }[]
  hints: { content: string; penalty: number; answer: string; answerBlobUri: string | null }[]
}

export async function createQuestion(question: NewQuestion, token: string) {
  await graphql(
    `mutation CreateQuestion($question: CreateQuestionInput!) {
      createQuestion(question: $question)
    }`,
    { question },
    token,
  )
}

/** The URL is null if the API can't reach the image storage. */
export type BlobImage = { blobUri: string; url: string | null }

export type UnverifiedQuestion = {
  id: string
  reward: number
  /** YYYY-MM-DD, if a date was chosen when the question was created. */
  challengeDate: string | null
  image: BlobImage | null
  subQuestions: { id: string; text: string; answers: { id: string; text: string; isMainAnswer: boolean }[] }[]
  hints: { id: string; content: string; penalty: number; answer: string | null; answerImage: BlobImage | null }[]
  /** The dates that already have another question. */
  takenDates: string[]
}

/** The first question to verify, or null if there is none. */
export async function fetchUnverifiedQuestion(token: string) {
  const data = await graphql<{ unverifiedQuestion: UnverifiedQuestion | null }>(
    `query UnverifiedQuestion {
      unverifiedQuestion {
        id reward challengeDate takenDates
        image { blobUri url }
        subQuestions { id text answers { id text isMainAnswer } }
        hints { id content penalty answer answerImage { blobUri url } }
      }
    }`,
    {},
    token,
  )
  return data.unverifiedQuestion
}

/** Makes the question available to players. Without a date, it isn't used as a Daily Challenge. */
export async function verifyQuestion(questionId: string, challengeDate: string | null, token: string) {
  await graphql(
    `mutation VerifyQuestion($questionId: ID!, $challengeDate: DateOnly) {
      verifyQuestion(questionId: $questionId, challengeDate: $challengeDate)
    }`,
    { questionId, challengeDate },
    token,
  )
}

/** Deletes an unverified question. Its image files are kept. */
export async function denyQuestion(questionId: string, token: string) {
  await graphql(
    `mutation DenyQuestion($questionId: ID!) {
      denyQuestion(questionId: $questionId)
    }`,
    { questionId },
    token,
  )
}
