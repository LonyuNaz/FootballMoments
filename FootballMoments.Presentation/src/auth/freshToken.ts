import { request } from '../api/request'
import { belongsToSameUser, endSession, isExpired, readSession, writeSession } from './session'

/**
 * The newest token of the user that this token belongs to. Pages keep the token they were opened with, so that a new one
 * doesn't make them load everything again.
 */
export async function freshToken(token: string) {
  if (!isExpired(token)) return token
  // Each refresh token works once, so only one tab at a time may use it. Browsers only have locks on secure pages.
  return navigator.locks
    ? navigator.locks.request('footballmoments.refresh', () => refresh(token))
    : refresh(token)
}

async function refresh(token: string) {
  const session = readSession()
  // Signed out or signed in as someone else, from another tab.
  if (!session || !belongsToSameUser(session.token, token)) return token
  // Another request or tab already did it.
  if (!isExpired(session.token) || !session.refreshToken) return session.token

  const { refreshSession: renewed } = await request<{
    /** Missing if the refresh token no longer works. */
    refreshSession?: { token: string; refreshToken: string }
  }>(
    `mutation RefreshSession($refreshToken: String!) {
      refreshSession(refreshToken: $refreshToken) { token refreshToken }
    }`,
    { refreshToken: session.refreshToken },
  )

  // The user can have signed out in the meantime.
  const current = readSession()
  if (current?.refreshToken !== session.refreshToken) return current?.token ?? token
  if (!renewed) {
    endSession()
    return token
  }
  writeSession({ ...current, ...renewed })
  return renewed.token
}
