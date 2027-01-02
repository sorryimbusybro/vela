import { Camera, CheckCheck, ChevronRight, MoreHorizontal, Radio, Search, SquarePen, UserRound } from 'lucide-react'
import { useCallback, useEffect, useMemo, useRef, useState, type PointerEvent as ReactPointerEvent } from 'react'
import { Link, useSearchParams } from 'react-router'
import { Avatar } from '../../components/ui/Avatar'
import { Button } from '../../components/ui/Button'
import { IconButton } from '../../components/ui/IconButton'
import { Input } from '../../components/ui/Input'
import { Sheet } from '../../components/ui/Sheet'
import { useToast } from '../../components/ui/Toast'
import { repository } from '../../data/repository'
import { useChannels } from '../../hooks/useChannels'
import { joinedChannels, lastPostFor, postPreview, totalChannelUnread } from '../../lib/channels'
import { cn } from '../../lib/cn'
import { relativeTime } from '../../lib/format'
import { actions, useAppState } from '../../store/appStore'
import {
  getAllContent,
  getConversations,
  getMessageRequests,
  getSessionUser,
  getUser,
  isFollowing,
  isStoryExpired,
  type ConversationView,
} from '../../store/selectors'
import type { ContentItem, User } from '../../types/models'
import { PresenceDot } from './PresenceDot'

const ROW_MENU =
  'flex items-center gap-3 rounded-sm px-2 py-3 text-left text-body text-text transition-colors duration-[120ms] ease-out hover:bg-surface-2'

/** One conversation row, built like an Instagram DM row: avatar with presence dot, name, preview, time, camera shortcut. */
function ConversationRow({
  conversation,
  showPresence,
  onMenu,
}: {
  conversation: ConversationView
  showPresence: boolean
  onMenu: () => void
}) {
  const user = conversation.user
  const online = showPresence && conversation.online
  const press = useRef<{ timer: number | null; x: number; y: number }>({ timer: null, x: 0, y: 0 })
  const longRef = useRef(false)

  const clearPress = useCallback(() => {
    if (press.current.timer !== null) {
      window.clearTimeout(press.current.timer)
      press.current.timer = null
    }
  }, [])

  useEffect(() => clearPress, [clearPress])

  const onPointerDown = (event: ReactPointerEvent<HTMLLIElement>) => {
    if (event.pointerType === 'mouse') return
    longRef.current = false
    press.current.x = event.clientX
    press.current.y = event.clientY
    clearPress()
    press.current.timer = window.setTimeout(() => {
      press.current.timer = null
      longRef.current = true
      onMenu()
    }, 520)
  }

  const onPointerMove = (event: ReactPointerEvent<HTMLLIElement>) => {
    if (press.current.timer === null) return
    if (Math.abs(event.clientX - press.current.x) > 8 || Math.abs(event.clientY - press.current.y) > 8) clearPress()
  }

  return (
    <li
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={clearPress}
      onPointerCancel={clearPress}
      onContextMenu={(event) => {
        event.preventDefault()
        onMenu()
      }}
      onClickCapture={(event) => {
        if (!longRef.current) return
        longRef.current = false
        event.preventDefault()
        event.stopPropagation()
      }}
      className="group relative flex items-center"
    >
      <Link
        to={`/inbox/chat/${user.id}`}
        className="flex min-w-0 flex-1 items-center gap-3 rounded-md py-2 transition-colors duration-[120ms] ease-out hover:bg-surface-2"
      >
        <span className="relative shrink-0">
          <Avatar name={user.name} src={user.avatarUrl} size={56} alt={`${user.name} avatar`} />
          <PresenceDot online={online} />
        </span>
        <span className="min-w-0 flex-1">
          <span className="flex items-center gap-2">
            <span className={cn('truncate text-body-sm text-text', conversation.unread > 0 ? 'font-semibold' : 'font-medium')}>
              {user.name}
            </span>
            {conversation.unread > 0 ? (
              <span className="inline-flex h-[18px] min-w-[18px] shrink-0 items-center justify-center rounded-sm bg-accent-fill px-1 text-micro font-semibold leading-none tabular-nums text-on-accent">
                {conversation.unread}
                <span className="sr-only"> unread</span>
              </span>
            ) : null}
          </span>
          <span className="mt-0.5 flex min-w-0 items-center gap-1 text-body-sm text-text-2">
            {online ? (
              <span className="truncate">Active now</span>
            ) : (
              <>
                <span className="min-w-0 truncate">
                  {conversation.lastFromMe ? 'You: ' : ''}
                  {conversation.lastText}
                </span>
                <span className="shrink-0 text-text-3">· {relativeTime(conversation.lastAt)}</span>
              </>
            )}
          </span>
        </span>
      </Link>
      <div className="flex shrink-0 items-center">
        <span className="hidden md:inline-flex md:opacity-0 md:group-hover:opacity-100 md:focus-within:opacity-100">
          <IconButton
            label={`Actions for conversation with ${user.name}`}
            aria-haspopup="dialog"
            size="sm"
            onClick={onMenu}
            className="text-text-2"
          >
            <MoreHorizontal size={18} strokeWidth={1.8} aria-hidden="true" />
          </IconButton>
        </span>
        <Link
          to={`/inbox/chat/${user.id}?compose=1`}
          aria-label={`Send a message to ${user.name}`}
          className="grid size-10 shrink-0 place-items-center rounded-full text-text-2 transition-colors duration-[120ms] ease-out hover:bg-surface-2 hover:text-text active:bg-surface-3"
        >
          <Camera size={22} strokeWidth={1.8} aria-hidden="true" />
        </Link>
      </div>
    </li>
  )
}

interface NoteEntry {
  story: ContentItem
  user: User
  own: boolean
  seen: boolean
}

/**
 * Messages: heading with Requests and a compose button, a search field, a quiet row of story notes,
 * and the conversation list with presence, previews and a camera shortcut into each chat.
 * The Requests view keeps Accept and Decline for people you do not follow yet.
 */
export function MessagesList() {
  const state = useAppState()
  const channels = useChannels()
  const toast = useToast()
  const [params, setParams] = useSearchParams()
  const view = params.get('view') === 'requests' ? 'requests' : 'messages'
  const [query, setQuery] = useState('')
  const [newOpen, setNewOpen] = useState(false)
  const [peopleQuery, setPeopleQuery] = useState('')
  const [menuUserId, setMenuUserId] = useState<string | null>(null)

  const audience = state.settings.messagesAudience
  const showPresence = state.settings.showActivityStatus
  const meId = state.sessionUserId
  const channelUnread = totalChannelUnread(channels, meId)
  const myChannels = joinedChannels(channels, meId)
  const latestChannel = myChannels[0]
  const latestChannelPost = latestChannel ? lastPostFor(channels, latestChannel.id) : undefined
  const channelsPreview = latestChannel
    ? `${latestChannel.name}: ${postPreview(latestChannelPost)}`
    : 'One way updates from creators you follow.'
  const conversations = getConversations(state)
  const requests = getMessageRequests(state)
  const notifyOn = state.settings.notifyMessages && !state.settings.pauseAllNotifications
  const requestCount = notifyOn ? requests.length : 0

  const notes = useMemo<NoteEntry[]>(() => {
    const meId = getSessionUser(state).id
    const active = getAllContent(state)
      .filter((item) => item.kind === 'story' && !isStoryExpired(state, item))
      .sort((a, b) => Number(b.authorId === meId) - Number(a.authorId === meId) || b.createdAt.localeCompare(a.createdAt))
    const authors = new Set<string>()
    const out: NoteEntry[] = []
    for (const story of active) {
      if (authors.has(story.authorId)) continue
      authors.add(story.authorId)
      const user = getUser(state, story.authorId)
      if (!user) continue
      out.push({ story, user, own: user.id === meId, seen: state.seen.includes(story.id) })
    }
    return out
  }, [state])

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
      <div className="flex items-center justify-between gap-2 px-4 pb-0.5 pt-2 md:px-6">
        <h2 className="text-title-2 text-text">{view === 'requests' ? 'Requests' : 'Messages'}</h2>
        <div className="flex items-center gap-0.5">
          {view === 'messages' ? (
            <button
              type="button"
              onClick={() => setView('requests')}
              className="inline-flex h-9 items-center gap-1.5 rounded-sm px-2 text-body-sm font-semibold text-accent transition-colors duration-[120ms] hover:underline"
            >
              Requests
              {requestCount > 0 ? (
                <span className="inline-flex h-[18px] min-w-[18px] items-center justify-center rounded-sm bg-accent-soft px-1 text-micro font-semibold leading-none tabular-nums text-accent">
                  {requestCount}
                </span>
              ) : null}
            </button>
          ) : (
            <button
              type="button"
              onClick={() => setView('messages')}
              className="inline-flex h-9 items-center rounded-sm px-2 text-body-sm font-semibold text-accent transition-colors duration-[120ms] hover:underline"
            >
              Back to messages
            </button>
          )}
          {view === 'messages' && audience !== 'nobody' ? (
            <IconButton label="New message" aria-haspopup="dialog" onClick={() => setNewOpen(true)} className="text-text">
              <SquarePen size={22} strokeWidth={1.8} aria-hidden="true" />
            </IconButton>
          ) : null}
        </div>
      </div>

      {view === 'messages' ? (
        <>
          {/* Channels live in their own row, never mixed into the DM list. */}
          <div className="px-4 pt-2 md:px-6">
            <Link
              to="/channels"
              aria-label={`Channels${channelUnread > 0 ? `, ${channelUnread} unread` : ''}`}
              className="flex h-14 items-center gap-3 border-b border-line pr-1 transition-colors duration-[120ms] ease-out hover:bg-surface-2 active:bg-surface-3"
            >
              <span aria-hidden="true" className="grid size-10 shrink-0 place-items-center rounded-full bg-accent-soft text-accent">
                <Radio size={20} strokeWidth={1.8} />
              </span>
              <span className="min-w-0 flex-1">
                <span className="flex items-center gap-2">
                  <span className="truncate text-body font-semibold leading-5 text-text">Channels</span>
                  {channelUnread > 0 ? (
                    <span className="inline-flex h-[18px] min-w-[18px] shrink-0 items-center justify-center rounded-sm bg-accent-fill px-1 text-micro font-semibold leading-none tabular-nums text-on-accent">
                      {channelUnread}
                      <span className="sr-only"> unread</span>
                    </span>
                  ) : null}
                </span>
                <span className="mt-0.5 block truncate text-meta leading-4 text-text-2">{channelsPreview}</span>
              </span>
              <ChevronRight size={18} strokeWidth={1.8} aria-hidden="true" className="shrink-0 text-text-3" />
            </Link>
          </div>
          {audience === 'nobody' ? (
            <p className="px-4 py-3 text-body-sm text-text-2 md:px-6">New messages are off. Change who can message you in Settings, Privacy.</p>
          ) : (
            <div className="px-4 pb-1 pt-1 md:px-6">
              <Input
                icon={Search}
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder="Search messages"
                aria-label="Search messages"
                autoComplete="off"
                className="rounded-full border-transparent pl-10"
              />
            </div>
          )}

          {notes.length > 0 && !cleanQuery ? (
            <section aria-label="Notes from stories" className="no-scrollbar flex gap-2 overflow-x-auto px-4 pb-1 pt-2 md:px-6">
              {notes.map(({ story, user, own, seen }) => (
                <Link
                  key={user.id}
                  to={`/stories/${user.handle}`}
                  aria-label={`${own ? 'Your story' : `${user.name}'s story`}: ${story.caption}`}
                  className="group flex w-[84px] shrink-0 flex-col items-center gap-1.5 rounded-[10px] px-0.5 pt-0.5 transition-transform duration-[120ms] active:scale-[0.97]"
                >
                  <span className="line-clamp-2 min-h-[34px] w-full rounded-[18px] bg-surface-2 px-2 py-1.5 text-center text-micro leading-[14px] text-text-2 transition-colors duration-[120ms] group-hover:bg-surface-3">
                    {story.caption}
                  </span>
                  <span className={cn('inline-flex rounded-full p-[2px]', seen ? 'bg-line-strong' : 'bg-accent')}>
                    <span className="inline-flex rounded-full bg-bg p-[2px]">
                      <Avatar name={user.name} src={user.avatarUrl} size={56} alt="" />
                    </span>
                  </span>
                  <span className="w-full truncate text-center text-meta leading-4 text-text-2">
                    {own ? 'Your note' : user.name.split(' ')[0]}
                  </span>
                </Link>
              ))}
            </section>
          ) : null}

          {filtered.length === 0 ? (
            <p className="px-4 py-12 text-center text-body-sm text-text-2 md:px-6">
              {query.trim() ? `No conversations match “${query.trim()}”.` : 'No messages yet. Start one with New message.'}
            </p>
          ) : (
            <ul className="flex flex-col px-4 pb-2 pt-2 md:px-6">
              {filtered.map((conversation) => (
                <ConversationRow
                  key={conversation.user.id}
                  conversation={conversation}
                  showPresence={showPresence}
                  onMenu={() => setMenuUserId(conversation.user.id)}
                />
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
            <ul className="flex flex-col px-4 pt-2 md:px-6">
              {requests.map((request) => (
                <li key={request.id} className="flex flex-col gap-2.5 border-b border-line py-3 last:border-b-0">
                  <div className="flex items-start gap-3">
                    <Link to={`/u/${request.user.handle}`} className="shrink-0 rounded-full" aria-label={`${request.user.name} profile`}>
                      <Avatar name={request.user.name} src={request.user.avatarUrl} size={56} alt="" />
                    </Link>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-baseline gap-2">
                        <Link to={`/u/${request.user.handle}`} className="truncate text-body-sm font-semibold text-text hover:underline">
                          {request.user.name}
                        </Link>
                        <span className="ml-auto shrink-0 text-meta leading-4 text-text-3">
                          <time dateTime={request.createdAt}>{relativeTime(request.createdAt)}</time>
                        </span>
                      </div>
                      <p className="truncate text-meta text-text-2">@{request.user.handle}</p>
                      <p className="mt-1 line-clamp-2 text-body-sm text-text">{request.text}</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2 pl-[68px]">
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
                    <Link
                      to={`/u/${request.user.handle}`}
                      className="ml-auto rounded-full px-2 py-1 text-meta font-medium text-accent transition-colors duration-100 hover:bg-surface-2"
                    >
                      View profile
                    </Link>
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
              className={cn(ROW_MENU, 'disabled:pointer-events-none disabled:opacity-[0.38]')}
            >
              <CheckCheck size={18} strokeWidth={1.8} aria-hidden="true" />
              {menuConversation.unread > 0 ? `Mark as read (${menuConversation.unread})` : 'Already read'}
            </button>
            <Link to={`/inbox/chat/${menuConversation.user.id}`} role="menuitem" onClick={() => setMenuUserId(null)} className={ROW_MENU}>
              <UserRound size={18} strokeWidth={1.8} aria-hidden="true" />
              Open chat
            </Link>
            <Link to={`/u/${menuConversation.user.handle}`} role="menuitem" onClick={() => setMenuUserId(null)} className={ROW_MENU}>
              <UserRound size={18} strokeWidth={1.8} aria-hidden="true" />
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
