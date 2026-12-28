import { useState } from 'react'
import { Link } from 'react-router-dom'
import { useSession } from '../auth/session'
import { SignInForm } from '../components/SignInForm'
import { SignUpForm } from '../components/SignUpForm'
import { points } from '../format'
import { useTrackPageLoad } from '../useTrackPageLoad'

/** Explains the game. Visitors can also sign in or create an account here. */
export function HomePage() {
  const { session } = useSession()
  useTrackPageLoad('HomePageLoaded')

  return (
    <main className="card wide">
      <h1>Welcome to Football Moments</h1>
      {session ? (
        <Explanation />
      ) : (
        <div className="welcome">
          <div>
            <Explanation />
          </div>
          <Account />
        </div>
      )}
    </main>
  )
}

function Explanation() {
  const { session } = useSession()

  return (
    <>
      <p>Test your memory of great moments in football. Look at the image, answer the questions and collect points.</p>

      <h2>Two ways to play</h2>
      <ul>
        <li>
          <Link to="/daily-challenge">Daily Challenge</Link>: one new challenge every day, the same for everyone. Play it
          on the day itself and your points count for the {session ? <Link to="/leaderboard">Leaderboard</Link> : 'Leaderboard'}.
        </li>
        <li>
          {session ? <Link to="/random-question">Random question</Link> : 'Random question'}: practise with questions you haven't answered yet, as often as
          you like. Skip the ones you don't want. These points don't count for the Leaderboard.
        </li>
      </ul>
      {!session && <p>Without an account you can only play yesterday's Daily Challenge, and you don't get a score.</p>}

      <h2>How it works</h2>
      <ol>
        <li>Each challenge has one or more questions about the same moment. Fill in all of them.</li>
        <li>Stuck? Use a hint. Each hint shows how many points it costs, and you can only use hints before you submit.</li>
        <li>Submit your answers. You only get one try, and then you see the correct answers and your score.</li>
      </ol>

      <h2>Scoring</h2>
      <p>
        You earn a share of the reward for every correct answer, minus the cost of the hints you used. With a reward of{' '}
        {points(10)}, 1 out of 2 correct and a hint of {points(2)}, you score {points(3)}. Your score never drops below 0.
      </p>
      <p>Don't worry about capitals, accents, spaces or dashes in your answers, but do check your spelling.</p>
    </>
  )
}

function Account() {
  const [isNew, setIsNew] = useState(false)

  return (
    <section>
      <h2>{isNew ? 'Create an account' : 'Sign in'}</h2>
      {isNew ? <SignUpForm /> : <SignInForm />}
      <p>{isNew ? 'Already have an account?' : 'New to Football Moments?'}</p>
      <button type="button" className="secondary" onClick={() => setIsNew(!isNew)}>
        {isNew ? 'Sign in' : 'Create an account'}
      </button>
    </section>
  )
}
