import { useEffect } from 'react'
import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom'
import { useAlbum } from '../album/album'
import { AlbumProvider } from '../album/AlbumProvider'
import { pendingInvite } from '../api/friends'
import { useSession } from '../auth/session'
import { AlbumIcon, FlameIcon, HelpIcon, LeaderboardIcon, PracticeIcon, SignInIcon, TodayIcon } from '../components/icons'

/** The header and the tabs around every page. */
export function Layout() {
  const { session } = useSession()
  const navigate = useNavigate()

  // An invite link that was opened before signing in is accepted as soon as the visitor has an account.
  useEffect(() => {
    const code = session && pendingInvite.read()
    if (!code) return
    pendingInvite.clear()
    navigate(`/friends/${code}`, { replace: true })
  }, [session, navigate])

  return (
    <AlbumProvider>
      <div className="shell">
        <TopBar />
        <Outlet />
        <nav className="tabs" aria-label="Main">
          <NavLink to="/daily-challenge"><TodayIcon />Daily</NavLink>
          {session ? (
            <>
              <NavLink to="/random-question"><PracticeIcon />Random</NavLink>
              <NavLink to="/leaderboard"><LeaderboardIcon />Leaderboard</NavLink>
              <NavLink to="/album"><AlbumIcon />Profile</NavLink>
            </>
          ) : (
            <>
              <NavLink to="/" end><HelpIcon />How to play</NavLink>
              <NavLink to="/sign-in"><SignInIcon />Sign in</NavLink>
            </>
          )}
        </nav>
      </div>
    </AlbumProvider>
  )
}

function TopBar() {
  const { session } = useSession()
  const { album } = useAlbum()

  return (
    <header className="topbar">
      <Link className="wordmark" to="/">Football Moments<span>&prime;</span></Link>
      {session && album && (
        <Link className="chip" to="/album" aria-label={`${album.streak} in a row. Open your album`}>
          <FlameIcon />{album.streak}
        </Link>
      )}
    </header>
  )
}
