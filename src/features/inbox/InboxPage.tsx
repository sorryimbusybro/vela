import { useSearchParams } from 'react-router'
import { Tabs } from '../../components/ui/Tabs'
import { usePageTitle } from '../../hooks/usePageTitle'
import { ActivityList } from './ActivityList'
import { MessagesList } from './MessagesList'

export function InboxPage() {
  usePageTitle('Inbox')
  const [params] = useSearchParams()
  const tab = params.get('tab') === 'messages' ? 'messages' : 'activity'
  const tabs = [
    { id: 'activity', label: 'Activity', active: tab === 'activity', to: '/inbox' },
    { id: 'messages', label: 'Messages', active: tab === 'messages', to: '/inbox?tab=messages' },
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
