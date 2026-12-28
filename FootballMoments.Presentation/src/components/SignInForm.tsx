import { signIn } from '../api/auth'
import { useAuthForm } from '../auth/useAuthForm'

export function SignInForm() {
  const { error, pending, onSubmit } = useAuthForm((form) =>
    signIn(String(form.get('email')), String(form.get('password')), form.has('staySignedIn')),
  )

  return (
    <form onSubmit={onSubmit}>
      <label>
        Email
        <input name="email" type="email" autoComplete="email" required />
      </label>
      <label>
        Password
        <input name="password" type="password" autoComplete="current-password" required />
      </label>
      <label className="checkbox">
        <input name="staySignedIn" type="checkbox" />
        Stay signed in
      </label>
      {error && <p className="error" role="alert">{error}</p>}
      <button disabled={pending}>{pending ? 'Signing in…' : 'Sign in'}</button>
    </form>
  )
}
