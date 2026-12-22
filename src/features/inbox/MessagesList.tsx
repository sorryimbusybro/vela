import { Link } from 'react-router'
import { Avatar } from '../../components/ui/Avatar'
import { relativeTime } from '../../lib/format'
import { useAppState } from '../../store/appStore'
import { getConversations } from '../../store/selectors'

/** Messages tab: one row per person with avatar, name, last message line and time. */
export function MessagesList() {
  const state = useAppState()
  const conversations = getConversations(state)

  return (
    <ul className="flex flex-col px-4 pt-1 md:px-6">
      {conversations.map((conversation) => (
        <li key={conversation.user.id} className="border-b border-line last:border-b-0">
          <Link
            to={`/inbox/chat/${conversation.user.id}`}
            className="flex items-center gap-3 rounded-sm py-3 transition-colors duration-[120ms] ease-out hover:bg-surface-2"
          >
            <Avatar name={conversation.user.name} src={conversation.user.avatarUrl} size={48} alt={`${conversation.user.name} avatar`} />
            <span className="min-w-0 flex-1">
              <span className="flex items-baseline gap-2">
                <span className="min-w-0 flex-1 truncate text-body-sm font-semibold text-text">{conversation.user.name}</span>
                <span className="shrink-0 text-meta text-text-2">
                  <time dateTime={conversation.lastAt}>{relativeTime(conversation.lastAt)}</time>
                </span>
              </span>
              <span className="mt-0.5 flex items-center gap-2">
                <span className="line-clamp-1 min-w-0 flex-1 text-body-sm text-text-2">
                  {conversation.lastFromMe ? 'You: ' : ''}
                  {conversation.lastText}
                </span>
                {conversation.unread > 0 ? (
                  <span className="grid size-5 shrink-0 place-items-center rounded-full bg-accent-fill text-[11px] font-semibold leading-none tabular-nums text-on-accent">
                    {conversation.unread}
                    <span className="sr-only"> unread</span>
                  </span>
                ) : null}
              </span>
            </span>
          </Link>
        </li>
      ))}
    </ul>
  )
}
