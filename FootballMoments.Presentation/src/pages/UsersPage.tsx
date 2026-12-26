import { useEffect, useState } from 'react'
import { fetchUsers, setUserRole, USER_ROLES, USERS_PER_PAGE, type UserRole, type UserRow } from '../api/users'
import { useSession } from '../auth/session'

export function UsersPage() {
  const { session } = useSession()
  const { token, user: me } = session!
  const [search, setSearch] = useState('')
  const [page, setPage] = useState(1)
  const [users, setUsers] = useState<UserRow[]>([])
  const [total, setTotal] = useState<number | null>(null)
  const [savingId, setSavingId] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    let stale = false
    // Wait for a pause in typing before searching.
    const timer = setTimeout(async () => {
      try {
        const result = await fetchUsers(token, search, page)
        if (stale) return
        setUsers(result.items)
        setTotal(result.totalItems)
        setError(null)
      } catch (e) {
        if (!stale) setError((e as Error).message)
      }
    }, 200)
    return () => {
      stale = true
      clearTimeout(timer)
    }
  }, [token, search, page])

  async function changeRole(user: UserRow, role: UserRole) {
    setSavingId(user.id)
    setError(null)
    try {
      await setUserRole(token, user.id, role)
      setUsers((current) => current.map((u) => (u.id === user.id ? { ...u, role } : u)))
    } catch (e) {
      setError(`Could not change the role of ${user.email}. ${(e as Error).message}`)
    } finally {
      setSavingId(null)
    }
  }

  const pageCount = Math.max(1, Math.ceil((total ?? 0) / USERS_PER_PAGE))

  return (
    <main className="card wide">
      <h1>Users</h1>
      <label>
        Search by username (email)
        <input
          type="search"
          value={search}
          onChange={(e) => {
            setSearch(e.target.value)
            setPage(1)
          }}
        />
      </label>
      {error && <p className="error" role="alert">{error}</p>}
      <div className="table-scroll">
        <table>
          <thead>
            <tr><th>Username</th><th>Joined</th><th>Role</th></tr>
          </thead>
          <tbody>
            {users.map((user) => (
              <tr key={user.id}>
                <td>{user.email}</td>
                <td>{new Date(user.createdAt).toLocaleDateString()}</td>
                <td>
                  <select
                    aria-label={`Role of ${user.email}`}
                    value={user.role}
                    disabled={user.id === me.id || savingId !== null}
                    title={user.id === me.id ? "You can't change your own role" : undefined}
                    onChange={(e) => changeRole(user, e.target.value as UserRole)}
                  >
                    {USER_ROLES.map((role) => <option key={role}>{role}</option>)}
                  </select>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {total === 0 && <p>No users match your search.</p>}
      <div className="pager">
        <button disabled={page <= 1} onClick={() => setPage(page - 1)}>Previous</button>
        <span>Page {page} of {pageCount}</span>
        <button disabled={page >= pageCount} onClick={() => setPage(page + 1)}>Next</button>
      </div>
    </main>
  )
}
