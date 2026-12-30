import { graphql } from './graphql'
import { localDate } from './play'

/** Users with the same score share a rank. */
export type LeaderboardEntry = {
  rank: number
  displayName: string
  totalScore: number
  /** How many Daily Challenges the points are from. Null for all time, where that isn't known. */
  played: number | null
}

/** Which Daily Challenges count, by their date. A week runs from Monday to Sunday. */
export type RankingPeriod = 'Week' | 'Month' | 'AllTime'

export type Ranking = {
  /** Best first. Among everyone the first 10; among friends all of them and the user. */
  entries: LeaderboardEntry[]
  /** The user's own place, also when it is below the entries. Null if they have no points in this period. */
  me: LeaderboardEntry | null
  /** How many players the ranking has in all. */
  players: number
}

const ENTRY_FIELDS = 'rank displayName totalScore played'

/** The points for Daily Challenges played on the day itself, among everyone or among the user's friends. */
export async function fetchRanking(period: RankingPeriod, friendsOnly: boolean, token: string) {
  const data = await graphql<{ ranking: Ranking }>(
    `query Ranking($period: RankingPeriod!, $friendsOnly: Boolean!, $today: DateOnly!) {
      ranking(period: $period, friendsOnly: $friendsOnly, today: $today) {
        entries { ${ENTRY_FIELDS} } me { ${ENTRY_FIELDS} } players
      }
    }`,
    { period, friendsOnly, today: localDate(new Date()) },
    token,
  )
  return data.ranking
}
