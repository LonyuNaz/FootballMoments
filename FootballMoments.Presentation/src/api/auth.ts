import { trackEvent, type UserEventType } from './events'
import { graphql } from './graphql'
import type { CurrentUser } from './users'

export type Session = {
  token: string
  user: CurrentUser
  /** Gets a new token when this one expires. Null if the user didn't choose to stay signed in. */
  refreshToken: string | null
}

/** Records the call once it finishes: with the user on success, anonymously on failure. */
async function tracked(eventType: UserEventType, call: Promise<Session>) {
  try {
    const session = await call
    trackEvent(eventType, session.token)
    return session
  } catch (e) {
    trackEvent(eventType)
    throw e
  }
}

export function signIn(email: string, password: string, staySignedIn: boolean) {
  return tracked('SignInCalled', requestSignIn(email, password, staySignedIn))
}

export function signUp(email: string, password: string, displayName: string, staySignedIn: boolean) {
  return tracked('SignUpCalled', requestSignUp(email, password, displayName, staySignedIn))
}

async function requestSignIn(email: string, password: string, staySignedIn: boolean) {
  const data = await graphql<{ signIn: Session }>(
    `mutation SignIn($email: String!, $password: String!, $staySignedIn: Boolean!) {
      signIn(email: $email, password: $password, staySignedIn: $staySignedIn) {
        token refreshToken
        user { id email displayName role }
      }
    }`,
    { email, password, staySignedIn },
  )
  return data.signIn
}

async function requestSignUp(email: string, password: string, displayName: string, staySignedIn: boolean) {
  const data = await graphql<{ signUp: Session }>(
    `mutation SignUp($email: String!, $password: String!, $displayName: String!, $staySignedIn: Boolean!) {
      signUp(email: $email, password: $password, displayName: $displayName, staySignedIn: $staySignedIn) {
        token refreshToken
        user { id email displayName role }
      }
    }`,
    { email, password, displayName, staySignedIn },
  )
  return data.signUp
}

/** Makes the refresh token useless, in the background. If that fails, it still expires by itself. */
export function revokeRefreshToken(refreshToken: string) {
  graphql(
    `mutation SignOut($refreshToken: String!) {
      signOut(refreshToken: $refreshToken)
    }`,
    { refreshToken },
  ).catch((e: unknown) => console.warn('Could not end the session on the server:', e))
}
