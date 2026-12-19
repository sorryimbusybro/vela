import { Bell } from 'lucide-react'
import { useSearchParams } from 'react-router'
import { EmptyState } from '../../components/ui/EmptyState'
import { PageHeader } from '../../components/ui/PageHeader'
import { TabNav } from '../../components/ui/TabNav'
import { usePageTitle } from '../../hooks/usePageTitle'
import { CatchUpEmpty } from './CatchUpEmpty'

export function InboxPage() {
  usePageTitle('Inbox')
  const [params] = useSearchParams()
  const tab = params.get('tab') === 'catchup' ? 'catchup' : 'activity'
  const tabs = [
    { label: 'Activity', active: tab === 'activity', to: '/inbox' },
    { label: 'Catch-up', active: tab === 'catchup', to: '/inbox?tab=catchup' },
  ]

  return (
    <div className="mx-auto w-full max-w-[680px]">
      <PageHeader title="Inbox" />
      <div className="px-4 md:px-6 xl:px-8">
        <TabNav items={tabs} label="Inbox views" />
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
