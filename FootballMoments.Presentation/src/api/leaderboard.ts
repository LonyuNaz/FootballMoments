import { graphql } from './graphql'

/** Users with the same score share a rank. */
export type LeaderboardEntry = { rank: number; displayName: string; totalScore: number }

/** The 10 users with the most points for Daily Challenges, best first. */
export async function fetchLeaderboard(token: string) {
  const data = await graphql<{ leaderboard: LeaderboardEntry[] }>(
    `query Leaderboard {
      leaderboard { rank displayName totalScore }
    }`,
    {},
    token,
  )
  return data.leaderboard
}
