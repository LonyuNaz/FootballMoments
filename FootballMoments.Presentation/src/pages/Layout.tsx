import { Link, NavLink, Outlet } from 'react-router-dom'
import { useAlbum } from '../album/album'
import { AlbumProvider } from '../album/AlbumProvider'
import { useSession } from '../auth/session'
import { AlbumIcon, FlameIcon, HelpIcon, LeaderboardIcon, PracticeIcon, SignInIcon, TodayIcon } from '../components/icons'

/** The header and the tabs around every page. */
export function Layout() {
  const { session } = useSession()

  return (
    <AlbumProvider>
      <div className="shell">
        <TopBar />
        <Outlet />
        <nav className="tabs" aria-label="Main">
          <NavLink to="/daily-challenge"><TodayIcon />Today</NavLink>
          {session ? (
            <>
              <NavLink to="/random-question"><PracticeIcon />Practice</NavLink>
              <NavLink to="/leaderboard"><LeaderboardIcon />Leaderboard</NavLink>
              <NavLink to="/album"><AlbumIcon />Album</NavLink>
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
