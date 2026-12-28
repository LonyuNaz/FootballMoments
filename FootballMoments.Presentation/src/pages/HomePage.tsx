import { Link } from 'react-router-dom'
import { points } from '../format'
import { useTrackPageLoad } from '../useTrackPageLoad'

export function HomePage() {
  useTrackPageLoad('HomePageLoaded')

  return (
    <main className="card wide">
      <h1>Welcome to Football Moments</h1>
      <p>Test your memory of great moments in football. Look at the image, answer the questions and collect points.</p>

      <h2>Two ways to play</h2>
      <ul>
        <li>
          <Link to="/daily-challenge">Daily Challenge</Link>: one new challenge every day, the same for everyone. Play it
          on the day itself and your points count for the <Link to="/leaderboard">Leaderboard</Link>.
        </li>
        <li>
          <Link to="/random-question">Random question</Link>: practise with questions you haven't answered yet, as often as
          you like. Skip the ones you don't want. These points don't count for the Leaderboard.
        </li>
      </ul>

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
    </main>
  )
}
