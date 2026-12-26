import { graphql } from './graphql'

export const USER_ROLES = ['User', 'Admin', 'SuperAdmin'] as const
export type UserRole = (typeof USER_ROLES)[number]

export type CurrentUser = { id: string; email: string; displayName: string; role: UserRole }
export type UserRow = { id: string; email: string; role: UserRole; createdAt: string }

// The API never returns more than this per page.
export const USERS_PER_PAGE = 10

export async function fetchMe(token?: string) {
  const data = await graphql<{ me: CurrentUser | null }>('query Me { me { id email displayName role } }', {}, token)
  return data.me
}

export async function fetchUsers(token: string, search: string, page: number) {
  const data = await graphql<{ users: { items: UserRow[]; totalItems: number } }>(
    `query Users($search: String, $skip: Int, $take: Int) {
      users(search: $search, skip: $skip, take: $take) {
        items { id email role createdAt }
        totalItems
      }
    }`,
    { search, skip: (page - 1) * USERS_PER_PAGE, take: USERS_PER_PAGE },
    token,
  )
  return data.users
}

export async function setUserRole(token: string, userId: string, role: UserRole) {
  await graphql(
    `mutation SetUserRole($userId: ID!, $role: UserRole!) {
      setUserRole(userId: $userId, role: $role) { id }
    }`,
    { userId, role },
    token,
  )
}
