import { Bookmark } from 'lucide-react'
import { ButtonLink } from '../../components/ui/Button'
import { EmptyState } from '../../components/ui/EmptyState'
import { PageHeader } from '../../components/ui/PageHeader'

export function LibraryPage() {
  return (
    <div className="mx-auto w-full max-w-[680px]">
      <PageHeader title="Library" description="One shelf for posts, shorts and videos." />
      <EmptyState
        icon={Bookmark}
        title="Nothing saved yet"
        help="Tap the bookmark on any post, short or video. It lands here."
        action={<ButtonLink to="/">Browse Home</ButtonLink>}
      />
    </div>
  )
}
