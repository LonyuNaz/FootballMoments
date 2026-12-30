import { graphql } from './graphql'
import { localDate } from './play'

export type AlbumDay = {
  /** YYYY-MM-DD */
  date: string
  /** False when no question was scheduled for this date. */
  hasChallenge: boolean
  played: boolean
  /** Null when it wasn't played. */
  score: number | null
  /** Null when there is no challenge. */
  reward: number | null
}

export type Album = {
  /** How many Daily Challenges in a row the user answered, up to today's. */
  streak: number
  /** The last 4 weeks, oldest first, ending today. */
  days: AlbumDay[]
}

/** The signed-in user's collected Daily Challenges. */
export async function fetchAlbum(token: string) {
  const data = await graphql<{ myAlbum: Album }>(
    `query MyAlbum($today: DateOnly!) {
      myAlbum(today: $today) { streak days { date hasChallenge played score reward } }
    }`,
    { today: localDate(new Date()) },
    token,
  )
  return data.myAlbum
}
