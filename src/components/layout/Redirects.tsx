import { Navigate, useParams, useSearchParams } from 'react-router'

/** Old /moods/:mood links land on the /mood/:name pages. */
export function MoodRedirect() {
  const { mood = '' } = useParams()
  return <Navigate to={`/mood/${mood}`} replace />
}

/** /library keeps working: playlists go to /playlists, everything else to the shelf. */
export function LibraryRedirect() {
  const [params] = useSearchParams()
  return <Navigate to={params.get('type') === 'playlists' ? '/playlists' : '/shelf'} replace />
}
