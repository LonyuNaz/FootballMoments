import { createContext, useContext } from 'react'
import type { Album } from '../api/album'

export type AlbumContextValue = {
  /** Null while loading, for visitors who aren't signed in, and when the API can't be reached. */
  album: Album | null
  /** Loads it again, such as after answering today's challenge. */
  refresh: () => void
}

export const AlbumContext = createContext<AlbumContextValue | null>(null)

export function useAlbum() {
  const value = useContext(AlbumContext)
  if (!value) throw new Error('useAlbum must be used inside AlbumProvider')
  return value
}
