import { Users } from 'lucide-react'
import { useParams, useSearchParams } from 'react-router'
import { EmptyState } from '../../components/ui/EmptyState'
import { PageHeader } from '../../components/ui/PageHeader'

export function FollowListPage() {
  const { handle = '' } = useParams()
  const [params] = useSearchParams()
  const label = params.get('view') === 'following' ? 'Following' : 'Followers'

  return (
    <div className="mx-auto w-full max-w-[680px]">
      <PageHeader title={label} description={`@${handle}`} />
      <EmptyState
        icon={Users}
        title="Follower lists are not built yet"
        help={`People who follow @${handle} and the people they follow will be listed here.`}
      />
    </div>
  )
}
