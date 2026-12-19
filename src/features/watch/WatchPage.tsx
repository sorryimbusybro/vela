import { CirclePlay } from 'lucide-react'
import { EmptyState } from '../../components/ui/EmptyState'
import { PageHeader } from '../../components/ui/PageHeader'

export function WatchPage() {
  return (
    <div className="mx-auto w-full max-w-[680px]">
      <PageHeader title="Watch" />
      <EmptyState
        icon={CirclePlay}
        title="The watch page is not built yet"
        help="Long videos will play here with controls, comments and playlists."
      />
    </div>
  )
}
