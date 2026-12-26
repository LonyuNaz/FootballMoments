import { Navigate, Outlet } from 'react-router-dom'
import type { UserRole } from '../api/users'
import { useSession } from './session'

/** Hides pages from other roles. The API enforces the same rules on the data itself. */
export function RequireRole({ roles }: { roles: readonly UserRole[] }) {
  const { session } = useSession()
  return session && roles.includes(session.user.role) ? <Outlet /> : <Navigate to="/" replace />
}
