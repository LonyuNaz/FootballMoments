type GraphQLResponse<T> = {
  data?: T | null
  errors?: { message: string }[]
}

export async function graphql<T>(
  query: string,
  variables: Record<string, unknown>,
  token?: string,
): Promise<T> {
  const request = JSON.stringify({ query, variables })
  let body: GraphQLResponse<T>
  try {
    const response = await fetch('/graphql', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...(token && { Authorization: `Bearer ${token}` }),
      },
      body: request,
      // Let the request finish even if the user leaves the page. Browsers refuse this above 64 KB,
      // and a character can take 3 bytes.
      keepalive: request.length < 20_000,
    })
    body = await response.json()
  } catch {
    throw new Error('Could not reach the server. Please try again.')
  }

  if (body.errors?.length) throw new Error(body.errors[0].message)
  if (!body.data) throw new Error('Something went wrong. Please try again.')
  return body.data
}
