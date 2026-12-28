import { Link } from 'react-router-dom'
import { signUp } from '../api/auth'
import { useAuthForm } from '../auth/useAuthForm'

export function SignUpPage() {
  const { error, pending, onSubmit } = useAuthForm(async (form) => {
    const password = String(form.get('password'))
    if (password !== form.get('confirmPassword')) throw new Error('Passwords do not match.')
    return signUp(String(form.get('email')), password, String(form.get('displayName')), form.has('staySignedIn'))
  })

  return (
    <main className="card">
      <h1>Create an account</h1>
      <form onSubmit={onSubmit}>
        <label>
          Display name (shown to other users)
          <input name="displayName" autoComplete="nickname" maxLength={50} required />
        </label>
        <label>
          Email
          <input name="email" type="email" autoComplete="email" maxLength={256} required />
        </label>
        <label>
          Password (at least 8 characters, with a lowercase letter, an uppercase letter and a number)
          <input name="password" type="password" autoComplete="new-password" minLength={8} maxLength={128} required />
        </label>
        <label>
          Confirm password
          <input name="confirmPassword" type="password" autoComplete="new-password" required />
        </label>
        <label className="checkbox">
          <input name="staySignedIn" type="checkbox" />
          Stay signed in
        </label>
        {error && <p className="error" role="alert">{error}</p>}
        <button disabled={pending}>{pending ? 'Creating account…' : 'Sign up'}</button>
      </form>
      <p>Already have an account? <Link to="/sign-in">Sign in</Link></p>
    </main>
  )
}
