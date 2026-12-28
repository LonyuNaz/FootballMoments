import { useCallback, useEffect, useState, type ReactNode } from 'react'
import { fetchAlbum, type Album } from '../api/album'
import { useSession } from '../auth/session'
import { AlbumContext } from './album'

/** Keeps the signed-in user's album, which the header, the result and the album page all show. */
export function AlbumProvider({ children }: { children: ReactNode }) {
  const { session } = useSession()
  const token = session?.token
  const [loaded, setLoaded] = useState<{ token: string; album: Album } | null>(null)
  // Goes up to load the album again.
  const [version, setVersion] = useState(0)

  useEffect(() => {
    if (!token) return
    let stale = false
    fetchAlbum(token).then(
      (album) => !stale && setLoaded({ token, album }),
      () => {
        // The album is an extra: the pages work without it.
      },
    )
    return () => {
      stale = true
    }
  }, [token, version])

  const refresh = useCallback(() => setVersion((v) => v + 1), [])

  // Never show one user's album to the next one who signs in.
  const album = loaded && loaded.token === token ? loaded.album : null
  return <AlbumContext value={{ album, refresh }}>{children}</AlbumContext>
}
