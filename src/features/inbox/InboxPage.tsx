import { Bell } from 'lucide-react'
import { useSearchParams } from 'react-router'
import { EmptyState } from '../../components/ui/EmptyState'
import { PageHeader } from '../../components/ui/PageHeader'
import { Tabs } from '../../components/ui/Tabs'
import { usePageTitle } from '../../hooks/usePageTitle'
import { CatchUpEmpty } from './CatchUpEmpty'

export function InboxPage() {
  usePageTitle('Inbox')
  const [params] = useSearchParams()
  const tab = params.get('tab') === 'catchup' ? 'catchup' : 'activity'
  const tabs = [
    { id: 'activity', label: 'Activity', active: tab === 'activity', to: '/inbox' },
    { id: 'catchup', label: 'Catch-up', active: tab === 'catchup', to: '/inbox?tab=catchup' },
  ]

  return (
    <div className="mx-auto w-full max-w-[680px]">
      <PageHeader title="Inbox" />
      <div className="px-4 md:px-6 xl:px-8">
        <Tabs items={tabs} label="Inbox views" variant="inline" equal={false} />
      </div>
      {tab === 'activity' ? (
        <EmptyState
          icon={Bell}
          title="No activity yet"
          help="Likes, comments, replies, follows and mentions will show up here."
        />
      ) : (
        <CatchUpEmpty />
      )}
    </div>
  )
}
