import { trackEvent, type UserEventType } from './events'
import { graphql } from './graphql'
import type { CurrentUser } from './users'

export type Session = {
  token: string
  user: CurrentUser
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

export function signIn(email: string, password: string) {
  return tracked('SignInCalled', requestSignIn(email, password))
}

export function signUp(email: string, password: string, displayName: string) {
  return tracked('SignUpCalled', requestSignUp(email, password, displayName))
}

async function requestSignIn(email: string, password: string) {
  const data = await graphql<{ signIn: Session }>(
    `mutation SignIn($email: String!, $password: String!) {
      signIn(email: $email, password: $password) {
        token
        user { id email displayName role }
      }
    }`,
    { email, password },
  )
  return data.signIn
}

async function requestSignUp(email: string, password: string, displayName: string) {
  const data = await graphql<{ signUp: Session }>(
    `mutation SignUp($email: String!, $password: String!, $displayName: String!) {
      signUp(email: $email, password: $password, displayName: $displayName) {
        token
        user { id email displayName role }
      }
    }`,
    { email, password, displayName },
  )
  return data.signUp
}
