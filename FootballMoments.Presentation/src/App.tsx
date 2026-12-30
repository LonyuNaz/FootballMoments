import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'
import { RequireRole } from './auth/RequireRole'
import { EVENT_VIEWERS, QUESTION_CREATORS, QUESTION_VERIFIERS, USER_MANAGERS } from './auth/roles'
import { useSession } from './auth/session'
import { AlbumPage } from './pages/AlbumPage'
import { DailyChallengePage } from './pages/DailyChallengePage'
import { EventsPage } from './pages/EventsPage'
import { FriendInvitePage } from './pages/FriendInvitePage'
import { HomePage } from './pages/HomePage'
import { Layout } from './pages/Layout'
import { LeaderboardPage } from './pages/LeaderboardPage'
import { NewQuestionPage } from './pages/NewQuestionPage'
import { RandomQuestionPage } from './pages/RandomQuestionPage'
import { SignInPage } from './pages/SignInPage'
import { SignUpPage } from './pages/SignUpPage'
import { UsersPage } from './pages/UsersPage'
import { VerifyQuestionsPage } from './pages/VerifyQuestionsPage'

export default function App() {
  const { session } = useSession()

  return (
    <BrowserRouter>
      {/* The keys make pages in both lists start over when the user signs in or out. */}
      {session ? (
        <Routes key="signed-in">
          <Route element={<Layout />}>
            <Route path="/" element={<HomePage />} />
            <Route path="/daily-challenge" element={<DailyChallengePage />} />
            <Route path="/random-question" element={<RandomQuestionPage />} />
            <Route path="/leaderboard" element={<LeaderboardPage />} />
            <Route path="/album" element={<AlbumPage />} />
            <Route path="/friends/:code" element={<FriendInvitePage />} />
            <Route element={<RequireRole roles={EVENT_VIEWERS} />}>
              <Route path="/events" element={<EventsPage />} />
            </Route>
            <Route element={<RequireRole roles={QUESTION_CREATORS} />}>
              <Route path="/questions/new" element={<NewQuestionPage />} />
            </Route>
            <Route element={<RequireRole roles={QUESTION_VERIFIERS} />}>
              <Route path="/questions/verify" element={<VerifyQuestionsPage />} />
            </Route>
            <Route element={<RequireRole roles={USER_MANAGERS} />}>
              <Route path="/users" element={<UsersPage />} />
            </Route>
          </Route>
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      ) : (
        <Routes key="anonymous">
          <Route element={<Layout />}>
            <Route path="/" element={<HomePage />} />
            <Route path="/daily-challenge" element={<DailyChallengePage />} />
            <Route path="/sign-in" element={<SignInPage />} />
            <Route path="/sign-up" element={<SignUpPage />} />
            <Route path="/friends/:code" element={<FriendInvitePage />} />
          </Route>
          <Route path="*" element={<Navigate to="/sign-in" replace />} />
        </Routes>
      )}
    </BrowserRouter>
  )
}
