import { Search } from 'lucide-react'
import { EmptyState } from '../../components/ui/EmptyState'
import { PageHeader } from '../../components/ui/PageHeader'

export function SearchPage() {
  return (
    <div className="mx-auto w-full max-w-[680px]">
      <PageHeader title="Search" />
      <EmptyState
        icon={Search}
        title="Search is not built yet"
        help="Search will cover people, channels, posts, shorts, videos, playlists and tags."
      />
    </div>
  )
}
