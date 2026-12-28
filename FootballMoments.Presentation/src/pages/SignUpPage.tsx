import { Link } from 'react-router-dom'
import { SignUpForm } from '../components/SignUpForm'

export function SignUpPage() {
  return (
    <main className="card">
      <h1>Create an account</h1>
      <SignUpForm />
      <p>Already have an account? <Link to="/sign-in">Sign in</Link></p>
    </main>
  )
}
