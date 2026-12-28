import { Link } from 'react-router-dom'
import { SignInForm } from '../components/SignInForm'

export function SignInPage() {
  return (
    <main className="card">
      <h1>Sign in</h1>
      <SignInForm />
      <p>New to Football Moments? <Link to="/sign-up">Create an account</Link></p>
      <p>No account needed for the <Link to="/daily-challenge">Daily Challenge</Link></p>
    </main>
  )
}
