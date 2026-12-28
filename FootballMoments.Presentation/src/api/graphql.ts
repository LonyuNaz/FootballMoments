import { freshToken } from '../auth/freshToken'
import { request } from './request'

/** Calls the API. A token that is about to expire is replaced first, if the user chose to stay signed in. */
export async function graphql<T>(query: string, variables: Record<string, unknown>, token?: string) {
  return request<T>(query, variables, token && (await freshToken(token)))
}
