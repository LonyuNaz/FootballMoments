import { graphql } from './graphql'

const PENDING_KEY = 'footballmoments.invite'

/** The link to send to a friend. Whoever opens it and signs in becomes the user's friend, and the other way around. */
export async function fetchInviteLink(token: string) {
  const data = await graphql<{ friendInvite: string }>('mutation FriendInvite { friendInvite }', {}, token)
  return new URL(`/friends/${data.friendInvite}`, window.location.origin).href
}

/** Accepts an invite. Returns the display name of the new friend. Accepting twice changes nothing. */
export async function addFriend(code: string, token: string) {
  const data = await graphql<{ addFriend: string }>(
    'mutation AddFriend($code: String!) { addFriend(code: $code) }',
    { code },
    token,
  )
  return data.addFriend
}

/** Ends the friendship for both players. */
export async function removeFriend(displayName: string, token: string) {
  await graphql<{ removeFriend: boolean }>(
    'mutation RemoveFriend($displayName: String!) { removeFriend(displayName: $displayName) }',
    { displayName },
    token,
  )
}

/**
 * An invite that was opened without being signed in, kept for this tab until the visitor has signed in or created an
 * account.
 */
export const pendingInvite = {
  read: () => sessionStorage.getItem(PENDING_KEY),
  write: (code: string) => sessionStorage.setItem(PENDING_KEY, code),
  clear: () => sessionStorage.removeItem(PENDING_KEY),
}
