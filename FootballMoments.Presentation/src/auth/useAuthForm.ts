import { useState, type FormEvent } from 'react'
import type { Session } from '../api/auth'
import { useSession } from './session'

/** Submit handling shared by the sign in and sign up forms. */
export function useAuthForm(authenticate: (form: FormData) => Promise<Session>) {
  const { setSession } = useSession()
  const [error, setError] = useState<string | null>(null)
  const [pending, setPending] = useState(false)

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const form = new FormData(event.currentTarget)
    setError(null)
    setPending(true)
    try {
      setSession(await authenticate(form))
    } catch (e) {
      setError((e as Error).message)
      setPending(false)
    }
  }

  return { error, pending, onSubmit }
}
