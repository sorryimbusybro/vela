import { ListVideo } from 'lucide-react'
import { EmptyState } from '../../components/ui/EmptyState'
import { PageHeader } from '../../components/ui/PageHeader'

export function PlaylistPage() {
  return (
    <div className="mx-auto w-full max-w-[680px]">
      <PageHeader title="Playlist" />
      <EmptyState
        icon={ListVideo}
        title="Playlists are not built yet"
        help="Ordered videos, play all and editing will live here."
      />
    </div>
  )
}
