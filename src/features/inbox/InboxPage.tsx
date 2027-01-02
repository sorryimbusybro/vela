import { useSearchParams } from 'react-router'
import { Tabs } from '../../components/ui/Tabs'
import { useChannels } from '../../hooks/useChannels'
import { usePageTitle } from '../../hooks/usePageTitle'
import { useAppState } from '../../store/appStore'
import { getInboxCounts } from '../../store/selectors'
import { ActivityList } from './ActivityList'
import { CatchUpList } from './CatchUpList'
import { MessagesList } from './MessagesList'

type InboxTab = 'activity' | 'catchup' | 'messages'

/** Inbox: Activity, Catch-up and Messages tabs, each with its count. The badge is their sum. */
export function InboxPage() {
  usePageTitle('Inbox')
  const [params] = useSearchParams()
  const state = useAppState()
  useChannels()
  const tabParam = params.get('tab')
  const tab: InboxTab = tabParam === 'messages' ? 'messages' : tabParam === 'catchup' ? 'catchup' : 'activity'
  const counts = getInboxCounts(state)
  const tabs = [
    { id: 'activity', label: 'Activity', active: tab === 'activity', to: '/inbox', count: counts.activity },
    { id: 'catchup', label: 'Catch-up', active: tab === 'catchup', to: '/inbox?tab=catchup', count: counts.catchUp },
    { id: 'messages', label: 'Messages', active: tab === 'messages', to: '/inbox?tab=messages', count: counts.messages },
  ]

  return (
    <div className="mx-auto w-full max-w-[680px] pb-8">
      <div className="px-4 md:px-6">
        <Tabs items={tabs} label="Inbox views" variant="inline" equal={false} />
      </div>
      {tab === 'activity' ? <ActivityList /> : tab === 'catchup' ? <CatchUpList /> : <MessagesList />}
    </div>
  )
}
