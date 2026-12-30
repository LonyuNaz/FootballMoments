import { createClient } from 'graphql-ws'
import { freshToken } from '../auth/freshToken'
import { graphql } from './graphql'
import { GRAPHQL_URL } from './request'

// The events this app sends. The API accepts any name of up to 50 characters.
export type UserEventType =
  | 'HomePageLoaded'
  | 'SignUpCalled'
  | 'SignInCalled'
  | 'DailyChallengePageLoaded'
  | 'RandomQuestionPageLoaded'
  | 'LeaderboardPageLoaded'
  | 'AlbumPageLoaded'
  | 'DailyChallengeSubmitted'
  | 'RandomQuestionSubmitted'
  | 'HintUsed'
  | 'ResultShared'
  | 'FriendInvited'
  | 'FriendAdded'
  | 'PitchDrawn'

export type UserEvent = {
  id: number
  eventType: string
  occurredAt: string
  user: { email: string } | null
}

const EVENT_FIELDS = 'id eventType occurredAt user { email }'

/** Records a user event in the background. A failure never interrupts the user. */
export function trackEvent(eventType: UserEventType, token?: string) {
  graphql(
    `mutation TrackEvent($eventType: String!) {
      trackEvent(eventType: $eventType)
    }`,
    { eventType },
    token,
  ).catch((e: unknown) => console.warn(`Could not record ${eventType}:`, e))
}

export async function fetchRecentEvents(token: string) {
  const data = await graphql<{ userEvents: { items: UserEvent[] } }>(
    `query RecentEvents { userEvents { items { ${EVENT_FIELDS} } } }`,
    {},
    token,
  )
  return data.userEvents.items
}

type SubscriptionHandlers = {
  onEvent: (event: UserEvent) => void
  onConnected: () => void
  onDisconnected: () => void
  /** The server refused or ended the subscription, so it won't reconnect. */
  onEnded: () => void
}

/** Streams new events, reconnecting when the connection drops. Returns a function that stops it. */
export function subscribeToEvents(token: string, handlers: SubscriptionHandlers) {
  let stopped = false
  const unlessStopped = (handler: () => void) => () => {
    if (!stopped) handler()
  }

  const client = createClient({
    // Also called for every reconnect, by when the token can have expired.
    url: async () => {
      // If the API can't be reached, connecting fails as well and is tried again.
      const current = await freshToken(token).catch(() => token)
      return `${GRAPHQL_URL.replace(/^http/, 'ws')}?access_token=${encodeURIComponent(current)}`
    },
    retryAttempts: Infinity,
    // By default a refused connection is fatal, which is what happens while the API restarts.
    shouldRetry: () => true,
    retryWait: (retries) => new Promise((resolve) => setTimeout(resolve, Math.min(1000 * 2 ** retries, 15_000))),
    on: {
      connected: unlessStopped(handlers.onConnected),
      closed: unlessStopped(handlers.onDisconnected),
    },
  })
  client.subscribe<{ userEventAdded: UserEvent }>(
    { query: `subscription { userEventAdded { ${EVENT_FIELDS} } }` },
    {
      next: ({ data }) => {
        if (data && !stopped) handlers.onEvent(data.userEventAdded)
      },
      error: unlessStopped(handlers.onEnded),
      complete: unlessStopped(handlers.onEnded),
    },
  )

  return () => {
    stopped = true
    void client.dispose()
  }
}
