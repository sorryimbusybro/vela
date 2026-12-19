import { Hash } from 'lucide-react'
import { useParams } from 'react-router'
import { EmptyState } from '../../components/ui/EmptyState'
import { PageHeader } from '../../components/ui/PageHeader'

export function TagPage() {
  const { tag } = useParams()
  return (
    <div className="mx-auto w-full max-w-[680px]">
      <PageHeader title={`#${tag ?? ''}`} />
      <EmptyState
        icon={Hash}
        title="Tag pages are not built yet"
        help="Every post, short and video with this tag will appear here."
      />
    </div>
  )
}
