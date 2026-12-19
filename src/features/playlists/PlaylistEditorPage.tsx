import { ListPlus } from 'lucide-react'
import { EmptyState } from '../../components/ui/EmptyState'
import { PageHeader } from '../../components/ui/PageHeader'

export function PlaylistEditorPage() {
  return (
    <div className="mx-auto w-full max-w-[680px]">
      <PageHeader title="New playlist" />
      <EmptyState
        icon={ListPlus}
        title="Playlists are not built yet"
        help="Create, reorder and edit playlists from any video or the Library."
      />
    </div>
  )
}
