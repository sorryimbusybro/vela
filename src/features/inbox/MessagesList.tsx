import { CheckCheck, MoreHorizontal, Search, SquarePen, UserRound } from 'lucide-react'
import { useCallback, useMemo, useState } from 'react'
import { Link, useSearchParams } from 'react-router'
import { Avatar } from '../../components/ui/Avatar'
import { Button } from '../../components/ui/Button'
import { Chip, ChipRow } from '../../components/ui/Chip'
import { IconButton } from '../../components/ui/IconButton'
import { Input } from '../../components/ui/Input'
import { Sheet } from '../../components/ui/Sheet'
import { useToast } from '../../components/ui/Toast'
import { repository } from '../../data/repository'
import { relativeTime } from '../../lib/format'
import { actions, useAppState } from '../../store/appStore'
import { getConversations, getMessageRequests, getUser, isFollowing } from '../../store/selectors'

/**
 * Messages tab: search field, New message people picker, conversation rows and a Requests view
 * for people the demo user does not follow, with Accept and Decline.
 */
export function MessagesList() {
  const state = useAppState()
  const toast = useToast()
  const [params, setParams] = useSearchParams()
  const view = params.get('view') === 'requests' ? 'requests' : 'messages'
  const [query, setQuery] = useState('')
  const [newOpen, setNewOpen] = useState(false)
  const [peopleQuery, setPeopleQuery] = useState('')
  const [menuUserId, setMenuUserId] = useState<string | null>(null)

  const audience = state.settings.messagesAudience
  const conversations = getConversations(state)
  const requests = getMessageRequests(state)
  const notifyOn = state.settings.notifyMessages && !state.settings.pauseAllNotifications
  const requestCount = notifyOn ? requests.length : 0

  const closeNew = useCallback(() => setNewOpen(false), [])
  const menuConversation = menuUserId ? conversations.find((conversation) => conversation.user.id === menuUserId) : undefined
  const setView = (next: 'messages' | 'requests') => {
    setParams(
      (prev) => {
        const search = new URLSearchParams(prev)
        if (next === 'requests') search.set('view', 'requests')
        else search.delete('view')
        return search
      },
      { replace: true },
    )
  }

  const cleanQuery = query.trim().toLowerCase()
  const filtered = conversations.filter((conversation) => {
    if (!cleanQuery) return true
    return (
      conversation.user.name.toLowerCase().includes(cleanQuery) ||
      conversation.user.handle.toLowerCase().includes(cleanQuery) ||
      conversation.lastText.toLowerCase().includes(cleanQuery)
    )
  })

  const people = useMemo(() => {
    const follows = new Set(
      state.follows.filter((follow) => follow.userId === state.sessionUserId).map((follow) => follow.targetId),
    )
    return repository
      .getUsers()
      .filter((user) => user.id !== state.sessionUserId)
      .map((user) => getUser(state, user.id) ?? user)
      .filter((user) => (audience === 'followers' ? follows.has(user.id) : true))
  }, [state, audience])
  const cleanPeopleQuery = peopleQuery.trim().toLowerCase()
  const filteredPeople = people.filter(
    (person) =>
      !cleanPeopleQuery ||
      person.name.toLowerCase().includes(cleanPeopleQuery) ||
      person.handle.toLowerCase().includes(cleanPeopleQuery),
  )

  return (
    <div role="tabpanel" aria-label="Messages">
      <div className="pt-1 md:px-6">
        <ChipRow label="Message views">
          <Chip selected={view === 'messages'} onClick={() => setView('messages')}>
            Messages
          </Chip>
          <Chip selected={view === 'requests'} onClick={() => setView('requests')}>
            Requests{requestCount > 0 ? ` (${requestCount})` : ''}
          </Chip>
        </ChipRow>
      </div>

      {view === 'messages' ? (
        <>
          <div className="flex flex-col gap-2 px-4 pb-1 pt-1 md:px-6">
            {audience === 'nobody' ? (
              <p className="text-body-sm text-text-2">New messages are off. Change who can message you in Settings, Privacy.</p>
            ) : (
              <div className="flex items-center gap-2">
                <Input
                  icon={Search}
                  value={query}
                  onChange={(event) => setQuery(event.target.value)}
                  placeholder="Search messages"
                  aria-label="Search messages"
                  autoComplete="off"
                  wrapperClassName="min-w-0 flex-1"
                />
                <Button
                  variant="secondary"
                  onClick={() => setNewOpen(true)}
                  icon={<SquarePen size={16} strokeWidth={1.75} aria-hidden="true" />}
                  className="h-11 shrink-0 px-3.5 md:h-11"
                >
                  New message
                </Button>
              </div>
            )}
          </div>

          {filtered.length === 0 ? (
            <p className="px-4 py-12 text-center text-body-sm text-text-2 md:px-6">
              {query.trim() ? `No conversations match “${query.trim()}”.` : 'No messages yet. Start one with New message.'}
            </p>
          ) : (
            <ul className="flex flex-col px-4 pt-1 md:px-6">
              {filtered.map((conversation) => (
                <li key={conversation.user.id} className="flex items-center gap-1 border-b border-line last:border-b-0">
                  <Link
                    to={`/inbox/chat/${conversation.user.id}`}
                    className="flex min-w-0 flex-1 items-center gap-3 rounded-sm py-3 transition-colors duration-[120ms] ease-out hover:bg-surface-2"
                  >
                    <Avatar
                      name={conversation.user.name}
                      src={conversation.user.avatarUrl}
                      size={48}
                      alt={`${conversation.user.name} avatar`}
                    />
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
                  <IconButton
                    label={`Actions for conversation with ${conversation.user.name}`}
                    aria-haspopup="dialog"
                    size="sm"
                    onClick={() => setMenuUserId(conversation.user.id)}
                    className="shrink-0"
                  >
                    <MoreHorizontal size={18} strokeWidth={1.75} aria-hidden="true" />
                  </IconButton>
                </li>
              ))}
            </ul>
          )}
        </>
      ) : (
        <>
          {audience !== 'everyone' ? (
            <p className="px-4 py-12 text-center text-body-sm text-text-2 md:px-6">
              {audience === 'nobody'
                ? 'Nobody can message you. Change this in Settings, Privacy.'
                : 'Only people you follow can message you, so new requests are off. Change this in Settings, Privacy.'}
            </p>
          ) : requests.length === 0 ? (
            <p className="px-4 py-12 text-center text-body-sm text-text-2 md:px-6">No message requests.</p>
          ) : (
            <ul className="flex flex-col px-4 pt-1 md:px-6">
              {requests.map((request) => (
                <li key={request.id} className="flex flex-col gap-2.5 border-b border-line py-3 last:border-b-0">
                  <div className="flex items-start gap-3">
                    <Link to={`/u/${request.user.handle}`} className="shrink-0 rounded-full" aria-label={`${request.user.name} profile`}>
                      <Avatar name={request.user.name} src={request.user.avatarUrl} size={40} alt="" />
                    </Link>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-baseline gap-2">
                        <Link to={`/u/${request.user.handle}`} className="truncate text-body-sm font-semibold text-text hover:underline">
                          {request.user.name}
                        </Link>
                        <span className="truncate text-meta text-text-2">@{request.user.handle}</span>
                        <span className="ml-auto shrink-0 text-meta text-text-2">
                          <time dateTime={request.createdAt}>{relativeTime(request.createdAt)}</time>
                        </span>
                      </div>
                      <p className="mt-0.5 line-clamp-2 text-body-sm text-text-2">{request.text}</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2 pl-[56px]">
                    <Button
                      size="sm"
                      onClick={() => {
                        actions.acceptRequest(request.id)
                        toast.show(`Request accepted. ${request.user.name} is in your messages.`, { tone: 'success' })
                      }}
                    >
                      Accept
                    </Button>
                    <Button
                      size="sm"
                      variant="secondary"
                      onClick={() => {
                        actions.declineRequest(request.id)
                        toast.show('Request declined')
                      }}
                    >
                      Decline
                    </Button>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </>
      )}

      <Sheet
        open={!!menuConversation}
        onClose={() => setMenuUserId(null)}
        title={menuConversation ? menuConversation.user.name : 'Conversation'}
        description={menuConversation ? `@${menuConversation.user.handle}` : undefined}
      >
        {menuConversation ? (
          <div role="menu" aria-label="Conversation actions" className="flex flex-col pb-1">
            <button
              type="button"
              role="menuitem"
              disabled={menuConversation.unread === 0}
              onClick={() => {
                actions.markChatRead(menuConversation.user.id)
                setMenuUserId(null)
                toast.show('Marked as read', { tone: 'success' })
              }}
              className="flex items-center gap-3 rounded-sm px-2 py-3 text-left text-body text-text transition-colors duration-[120ms] hover:bg-surface-2 disabled:pointer-events-none disabled:opacity-[0.38]"
            >
              <CheckCheck size={18} strokeWidth={1.75} aria-hidden="true" />
              {menuConversation.unread > 0 ? `Mark as read (${menuConversation.unread})` : 'Already read'}
            </button>
            <Link
              to={`/inbox/chat/${menuConversation.user.id}`}
              role="menuitem"
              onClick={() => setMenuUserId(null)}
              className="flex items-center gap-3 rounded-sm px-2 py-3 text-left text-body text-text transition-colors duration-[120ms] hover:bg-surface-2"
            >
              <UserRound size={18} strokeWidth={1.75} aria-hidden="true" />
              Open chat
            </Link>
            <Link
              to={`/u/${menuConversation.user.handle}`}
              role="menuitem"
              onClick={() => setMenuUserId(null)}
              className="flex items-center gap-3 rounded-sm px-2 py-3 text-left text-body text-text transition-colors duration-[120ms] hover:bg-surface-2"
            >
              <UserRound size={18} strokeWidth={1.75} aria-hidden="true" />
              View profile
            </Link>
          </div>
        ) : null}
      </Sheet>

      <Sheet open={newOpen} onClose={closeNew} title="New message" description="Pick someone to message.">
        <div className="flex flex-col gap-3 pt-1">
          <Input
            icon={Search}
            value={peopleQuery}
            onChange={(event) => setPeopleQuery(event.target.value)}
            placeholder="Search people"
            aria-label="Search people"
            autoComplete="off"
          />
          {filteredPeople.length === 0 ? (
            <p className="py-6 text-center text-body-sm text-text-2">
              {audience === 'followers'
                ? 'You do not follow anyone who matches that name yet.'
                : 'No people match that name.'}
            </p>
          ) : (
            <ul className="-mx-2 flex flex-col">
              {filteredPeople.map((person) => (
                <li key={person.id}>
                  <Link
                    to={`/inbox/chat/${person.id}`}
                    onClick={() => {
                      closeNew()
                      setPeopleQuery('')
                    }}
                    className="flex items-center gap-3 rounded-sm px-2 py-2.5 transition-colors duration-[120ms] ease-out hover:bg-surface-2"
                  >
                    <Avatar name={person.name} src={person.avatarUrl} size={40} alt="" />
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-body-sm font-medium text-text">{person.name}</span>
                      <span className="block truncate text-meta text-text-2">@{person.handle}</span>
                    </span>
                    {isFollowing(state, person.id) ? <span className="shrink-0 text-meta text-text-3">Following</span> : null}
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </div>
      </Sheet>
    </div>
  )
}
