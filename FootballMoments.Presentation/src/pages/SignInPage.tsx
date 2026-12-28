import { Link } from 'react-router-dom'
import { signIn } from '../api/auth'
import { useAuthForm } from '../auth/useAuthForm'

export function SignInPage() {
  const { error, pending, onSubmit } = useAuthForm((form) =>
    signIn(String(form.get('email')), String(form.get('password')), form.has('staySignedIn')),
  )

  return (
    <main className="card">
      <h1>Sign in</h1>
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
      <p>New to Football Moments? <Link to="/sign-up">Create an account</Link></p>
      <p>No account needed for the <Link to="/daily-challenge">Daily Challenge</Link></p>
    </main>
  )
}
