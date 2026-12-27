import { useTrackPageLoad } from '../useTrackPageLoad'

export function HomePage() {
  useTrackPageLoad('HomePageLoaded')

  return (
    <main className="card">
      <h1>Welcome</h1>
      <p>You are signed in to Football Moments.</p>
    </main>
  )
}
