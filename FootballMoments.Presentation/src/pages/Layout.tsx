import { NavLink, Outlet } from 'react-router-dom'
import { EVENT_VIEWERS, QUESTION_CREATORS, QUESTION_VERIFIERS, USER_MANAGERS } from '../auth/roles'
import { useSession } from '../auth/session'

export function Layout() {
  const { session, setSession } = useSession()
  const user = session?.user

  return (
    <div className="shell">
      <header>
        <nav>
          {user && <NavLink to="/">Home</NavLink>}
          <NavLink to="/daily-challenge">Daily Challenge</NavLink>
          {user && <NavLink to="/random-question">Random question</NavLink>}
          {user && <NavLink to="/leaderboard">Leaderboard</NavLink>}
          {user && EVENT_VIEWERS.includes(user.role) && <NavLink to="/events">Events</NavLink>}
          {user && QUESTION_CREATORS.includes(user.role) && <NavLink to="/questions/new">New question</NavLink>}
          {user && QUESTION_VERIFIERS.includes(user.role) && <NavLink to="/questions/verify">Verify questions</NavLink>}
          {user && USER_MANAGERS.includes(user.role) && <NavLink to="/users">Users</NavLink>}
          {!user && <NavLink to="/sign-in">Sign in</NavLink>}
        </nav>
        {user && (
          <div className="account">
            <span>{user.displayName}</span>
            <button onClick={() => setSession(null)}>Sign out</button>
          </div>
        )}
      </header>
      <Outlet />
    </div>
  )
}
