import { useSearchParams } from 'react-router'
import { Tabs } from '../../components/ui/Tabs'
import { usePageTitle } from '../../hooks/usePageTitle'
import { useAppState } from '../../store/appStore'
import { getInboxCounts } from '../../store/selectors'
import { ActivityList } from './ActivityList'
import { MessagesList } from './MessagesList'

/** Inbox: Activity and Messages tabs, each with its unread count. */
export function InboxPage() {
  usePageTitle('Inbox')
  const [params] = useSearchParams()
  const state = useAppState()
  const tab = params.get('tab') === 'messages' ? 'messages' : 'activity'
  const counts = getInboxCounts(state)
  const tabs = [
    { id: 'activity', label: 'Activity', active: tab === 'activity', to: '/inbox', count: counts.activity },
    { id: 'messages', label: 'Messages', active: tab === 'messages', to: '/inbox?tab=messages', count: counts.messages },
  ]

  return (
    <div className="mx-auto w-full max-w-[680px] pb-8">
      <div className="px-4 md:px-6">
        <Tabs items={tabs} label="Inbox views" variant="inline" equal={false} />
      </div>
      {tab === 'activity' ? <ActivityList /> : <MessagesList />}
    </div>
  )
}
