import { CheckCheck, MoreHorizontal } from 'lucide-react'
import { useMemo, useState, type ReactNode } from 'react'
import { Link, useSearchParams } from 'react-router'
import { Avatar } from '../../components/ui/Avatar'
import { Chip, ChipRow } from '../../components/ui/Chip'
import { IconButton } from '../../components/ui/IconButton'
import { useToast } from '../../components/ui/Toast'
import { repository } from '../../data/repository'
import { useChannels } from '../../hooks/useChannels'
import {
  channelsActions,
  getChannelById,
  getChannelsData as channelsDataForActivity,
  postPreview,
  reactionPeopleCount,
} from '../../lib/channels'
import { cn } from '../../lib/cn'
import { dayKey, shiftDay } from '../../lib/time'
import { actions, useAppState } from '../../store/appStore'
import { getContentById, getSessionUser, getUser, unreadNotifications, type InboxNotification } from '../../store/selectors'
import type { AppState } from '../../types/store'
import type { ContentItem } from '../../types/models'

const CONTENT_WORD: Record<ContentItem['kind'], string> = { short: 'short', video: 'video', post: 'post', story: 'story' }

const FILTERS = [
  { id: 'all', label: 'All' },
  { id: 'likes', label: 'Likes' },
  { id: 'comments', label: 'Comments' },
  { id: 'follows', label: 'Follows' },
  { id: 'mentions', label: 'Mentions' },
] as const

type ActivityFilter = (typeof FILTERS)[number]['id']

const EMPTY_LINE: Record<ActivityFilter, string> = {
  all: 'No activity yet.',
  likes: 'No likes yet. Like a post and it shows up here.',
  comments: 'No comments yet. Comment on a post and it shows up here.',
  follows: 'No follows yet. Follow someone and it shows up here.',
  mentions: 'No mentions yet.',
}

function matchesFilter(notification: InboxNotification, filter: ActivityFilter): boolean {
  if (filter === 'all') return true
  if (notification.type === 'channel') return false
  if (filter === 'likes') return notification.type === 'like'
  if (filter === 'comments') return notification.type === 'comment' || notification.type === 'reply'
  if (filter === 'follows') return notification.type === 'follow'
  return notification.type === 'mention'
}

function dayLabel(iso: string): string {
  const date = new Date(iso)
  if (Number.isNaN(date.getTime())) return 'Earlier'
  const key = dayKey(date)
  const today = dayKey()
  if (key === today) return 'Today'
  if (key === shiftDay(today, -1)) return 'Yesterday'
  return date.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: date.getFullYear() === new Date().getFullYear() ? undefined : 'numeric',
  })
}

function clockTime(iso: string): string {
  const date = new Date(iso)
  if (Number.isNaN(date.getTime())) return ''
  return date.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' })
}

function contentLinkFor(content: ContentItem, authorHandle: string): string | null {
  if (content.kind === 'video') return `/watch/${content.id}`
  if (content.kind === 'short') return `/shorts/${content.id}`
  if (content.kind === 'story') return `/stories/${authorHandle}`
  // Posts open in a sheet on this page.
  return null
}

function seedText(notification: InboxNotification, actorHandle: string, content: ContentItem | undefined, commentText: string | undefined): ReactNode {
  const who = <span className="font-medium text-text">@{actorHandle}</span>
  const word = content ? CONTENT_WORD[content.kind] : 'post'
  switch (notification.type) {
    case 'like':
      return (
        <>
          {who} liked your {word}
        </>
      )
    case 'comment':
      return (
        <>
          {who} commented on your {word}
          {commentText ? <>: <span className="text-text-2">“{commentText}”</span></> : null}
        </>
      )
    case 'reply':
      return (
        <>
          {who} replied
          {commentText ? <>: <span className="text-text-2">“{commentText}”</span></> : null}
        </>
      )
    case 'follow':
      return <>{who} started following you</>
    case 'mention':
      return (
        <>
          {who} mentioned you in a {word}
        </>
      )
    case 'upload':
      return (
        <>
          {who} posted a new {word}
        </>
      )
    case 'save':
      return (
        <>
          {who} saved your {word}
        </>
      )
    case 'channel':
      return <>New post in {notification.detail ?? 'a channel'}</>
  }
}

function localText(notification: InboxNotification, content: ContentItem | undefined, commentText: string | undefined, targetHandle: string | undefined): ReactNode {
  const word = content ? CONTENT_WORD[content.kind] : 'post'
  switch (notification.type) {
    case 'like':
      return <>You liked a {word}</>
    case 'save':
      return (
        <>
          You saved a {word}
          {notification.detail ? <> to {notification.detail}</> : null}
        </>
      )
    case 'comment':
      return (
        <>
          You commented on a {word}
          {commentText ? <>: <span className="text-text-2">“{commentText}”</span></> : null}
        </>
      )
    case 'reply':
      return (
        <>
          You replied
          {commentText ? <>: <span className="text-text-2">“{commentText}”</span></> : null}
        </>
      )
    case 'follow':
      return (
        <>
          You followed <span className="font-medium text-text">@{targetHandle ?? 'someone'}</span>
        </>
      )
    case 'community':
      return (
        <>
          New post in <span className="font-medium text-text">{notification.detail ?? 'a community'}</span>
        </>
      )
    default:
      return <>You have new activity</>
  }
}

function rowTarget(state: AppState, notification: InboxNotification, content: ContentItem | undefined, actorHandle: string): string | null {
  if (notification.type === 'channel' && notification.channelId) {
    const data = channelsDataForActivity()
    const channel = getChannelById(data, notification.channelId)
    return channel ? `/channel/${channel.handle}` : '/channels'
  }
  if (content && content.kind !== 'post') return contentLinkFor(content, actorHandle)
  if (notification.type === 'follow') {
    if (notification.source === 'local' && notification.targetUserId) {
      const target = getUser(state, notification.targetUserId)
      return target ? `/u/${target.handle}` : null
    }
    return `/u/${actorHandle}`
  }
  if (content && content.kind === 'post') return null
  return '/activity?view=posts'
}

/**
 * Activity tab: filter chips, day groups, and plain rows with actor avatar, one line of text,
 * a post thumbnail where it fits, time and unread dot. Tapping a row opens the content and marks it read.
 */
export function ActivityList() {
  const state = useAppState()
  const channels = useChannels()
  const toast = useToast()
  const [params, setParams] = useSearchParams()
  const me = getSessionUser(state)
  const [menuOpen, setMenuOpen] = useState(false)

  const filterParam = params.get('filter')
  const filter: ActivityFilter = FILTERS.some((entry) => entry.id === filterParam) ? (filterParam as ActivityFilter) : 'all'

  const rows = unreadNotifications(state, me.id)
  const filtered = useMemo(() => rows.filter((row) => matchesFilter(row, filter)), [rows, filter])
  const comments = [...repository.getSeedComments(), ...state.comments]
  const hasUnread = rows.some((row) => !row.read)

  const setFilter = (next: ActivityFilter) => {
    setParams(
      (prev) => {
        const search = new URLSearchParams(prev)
        search.delete('tab')
        if (next === 'all') search.delete('filter')
        else search.set('filter', next)
        return search
      },
      { replace: true },
    )
  }

  // Likes on the same post in the same day fold into one grouped row ("@maya and @ava liked your post").
  const flattened: Array<{ key: string; day: string; items: InboxNotification[] }> = []
  for (const row of filtered) {
    const day = dayKey(new Date(row.createdAt))
    if (row.type === 'like' && row.contentId) {
      const existing = flattened.find(
        (group) => group.day === day && group.items[0].type === 'like' && group.items[0].contentId === row.contentId,
      )
      if (existing) {
        existing.items.push(row)
        continue
      }
    }
    flattened.push({ key: row.id, day, items: [row] })
  }
  const dayBuckets: Array<{ day: string; label: string; groups: typeof flattened }> = []
  for (const group of flattened) {
    const last = dayBuckets[dayBuckets.length - 1]
    if (last && last.day === group.day) last.groups.push(group)
    else dayBuckets.push({ day: group.day, label: dayLabel(group.items[0].createdAt), groups: [group] })
  }

  const markAllRead = () => {
    actions.markAllNotificationsRead(rows.filter((row) => row.type !== 'channel').map((row) => row.id))
    for (const channelId of new Set(rows.filter((row) => row.type === 'channel' && row.channelId).map((row) => row.channelId as string))) {
      channelsActions.markRead(channelId, me.id)
    }
    setMenuOpen(false)
    toast.show('All activity marked as read', { tone: 'success' })
  }

  return (
    <div role="tabpanel" aria-label="Activity">
      <div className="flex items-center gap-1 pt-1">
        <div className="min-w-0 flex-1 md:pl-6">
          <ChipRow label="Activity filters">
            {FILTERS.map((entry) => (
              <Chip key={entry.id} selected={filter === entry.id} onClick={() => setFilter(entry.id)}>
                {entry.label}
              </Chip>
            ))}
          </ChipRow>
        </div>
        <div className="relative shrink-0 pr-4 md:pr-6">
          <IconButton
            label="Activity options"
            size="sm"
            aria-haspopup="menu"
            aria-expanded={menuOpen}
            onClick={() => setMenuOpen((open) => !open)}
          >
            <MoreHorizontal size={20} strokeWidth={1.8} aria-hidden="true" />
          </IconButton>
          {menuOpen ? (
            <>
              <button
                type="button"
                tabIndex={-1}
                aria-label="Close menu"
                onClick={() => setMenuOpen(false)}
                className="fixed inset-0 z-30 cursor-default"
              />
              <div
                role="menu"
                aria-label="Activity options"
                className="absolute right-4 top-full z-40 mt-1 w-52 rounded-md border border-line bg-surface p-1 md:right-6"
              >
                <button
                  role="menuitem"
                  type="button"
                  disabled={!hasUnread}
                  onClick={markAllRead}
                  className="flex h-10 w-full items-center gap-2 rounded-sm px-2.5 text-left text-body-sm text-text transition-colors duration-[120ms] ease-out hover:bg-surface-2 disabled:pointer-events-none disabled:opacity-[0.38]"
                >
                  <CheckCheck size={18} strokeWidth={1.8} aria-hidden="true" />
                  Mark all as read
                </button>
              </div>
            </>
          ) : null}
        </div>
      </div>

      {hasUnread ? (
        <div className="flex justify-end px-4 pb-1 md:px-6">
          <button
            type="button"
            onClick={markAllRead}
            className="inline-flex h-11 items-center rounded-sm px-2 text-body-sm font-medium text-accent hover:underline"
          >
            Mark all read
          </button>
        </div>
      ) : null}

      {filtered.length === 0 ? (
        <p className="px-4 py-14 text-center text-body-sm text-text-2 md:px-6">{EMPTY_LINE[filter]}</p>
      ) : (
        dayBuckets.map((bucket) => (
          <section key={bucket.day} aria-label={bucket.label}>
            <h3 className="px-4 pb-1 pt-3 text-meta font-medium text-text-2 md:px-6">{bucket.label}</h3>
            <ul className="flex flex-col px-4 md:px-6">
              {bucket.groups.map((group) => {
                const first = group.items[0]
                const actors = group.items
                  .map((entry) => getUser(state, entry.actorId))
                  .filter((entry): entry is NonNullable<typeof entry> => Boolean(entry))
                const actor = actors[0]
                if (!actor) return null
                const own = group.items.every((entry) => entry.actorId === me.id)
                const content = first.contentId ? getContentById(state, first.contentId) : undefined
                const media = content?.media[0]
                const comment = first.commentId ? comments.find((entry) => entry.id === first.commentId) : undefined
                const target = first.targetUserId ? getUser(state, first.targetUserId) : undefined
                const to = rowTarget(state, first, content, actor.handle)
                const showThumb = !!media && !!content && first.type !== 'follow'
                const opensPost = !!content && content.kind === 'post'
                const unread = group.items.some((entry) => !entry.read)
                const word = content ? CONTENT_WORD[content.kind] : 'post'
                const channel = first.type === 'channel' && first.channelId ? getChannelById(channels, first.channelId) : undefined
                const channelPost = first.type === 'channel' && first.contentId ? channels.posts.find((post) => post.id === first.contentId) : undefined
                const channelPeople = channelPost ? reactionPeopleCount(channels, channelPost.id) : 0
                const thumbUrl = channelPost
                  ? channelPost.posterUrl ?? (channelPost.kind === 'image' ? channelPost.mediaUrl : null)
                  : showThumb && media
                    ? media.posterUrl ?? media.url
                    : null
                const grouped = group.items.length > 1 && !own && first.type === 'like'
                const text = first.type === 'channel' ? (
                  <>
                    New post in <span className="font-medium text-text">{channel?.name ?? first.detail ?? 'your channel'}</span>: {channelPost ? postPreview(channelPost) : 'New post'}
                    {channelPeople > 0 ? (
                      <span className="text-text-2"> · {channelPeople} {channelPeople === 1 ? 'person' : 'people'} reacted</span>
                    ) : null}
                  </>
                ) : grouped ? (
                  <>
                    {actors.slice(0, 2).map((entry, index) => (
                      <span key={entry.id} className="font-medium text-text">
                        {index > 0 ? ' and ' : ''}@{entry.handle}
                      </span>
                    ))}
                    {actors.length > 2 ? <span className="font-medium text-text"> and {actors.length - 2} others</span> : null}{' '}
                    liked your {word}
                  </>
                ) : own ? (
                  localText(first, content, comment?.text, target?.handle)
                ) : (
                  seedText(first, actor.handle, content, comment?.text)
                )
                const inner = (
                  <>
                    {actors.length > 1 ? (
                      <span className="flex shrink-0 items-center" aria-hidden="true">
                        {actors.slice(0, 3).map((entry, index) => (
                          <span key={entry.id} className={cn('rounded-full border-2 border-bg', index > 0 && '-ml-3')}>
                            <Avatar name={entry.name} src={entry.avatarUrl} size={32} alt="" />
                          </span>
                        ))}
                      </span>
                    ) : (
                      <Avatar name={actor.name} src={actor.avatarUrl} size={40} alt={`${actor.name} avatar`} />
                    )}
                    <span className="min-w-0 flex-1 text-body-sm text-text">
                      <span className="line-clamp-2">{text}</span>
                      <span className="mt-0.5 block text-meta text-text-2">
                        <time dateTime={first.createdAt}>{clockTime(first.createdAt)}</time>
                      </span>
                    </span>
                    {thumbUrl ? (
                      <img
                        src={thumbUrl}
                        alt=""
                        loading="lazy"
                        decoding="async"
                        className="size-9 shrink-0 rounded-sm border border-line object-cover"
                      />
                    ) : null}
                    {unread ? <span className="size-2 shrink-0 rounded-full bg-accent" role="img" aria-label="Unread" /> : null}
                  </>
                )
                const rowClass =
                  'flex w-full items-center gap-2.5 rounded-sm py-2.5 text-left transition-colors duration-[120ms] ease-out hover:bg-surface-2'
                const markGroup = () => {
                  if (first.type === 'channel' && first.channelId) channelsActions.markRead(first.channelId, me.id)
                  else actions.markNotificationsRead(group.items.map((entry) => entry.id))
                }
                const ariaLabel =
                  first.type === 'channel'
                    ? `New post in ${channel?.name ?? first.detail ?? 'your channel'}${unread ? ', unread' : ''}`
                    : grouped
                      ? `${actors.map((entry) => `@${entry.handle}`).join(', ')} liked your ${word}${unread ? ', unread' : ''}`
                      : undefined
                return (
                  <li key={group.key} className="border-b border-line last:border-b-0">
                    {opensPost && content ? (
                      <Link to={`/p/${content.id}`} aria-label={ariaLabel} onClick={markGroup} className={rowClass}>
                        {inner}
                      </Link>
                    ) : to ? (
                      <Link to={to} aria-label={ariaLabel} onClick={markGroup} className={rowClass}>
                        {inner}
                      </Link>
                    ) : (
                      <button type="button" aria-label={ariaLabel} onClick={markGroup} className={rowClass}>
                        {inner}
                      </button>
                    )}
                  </li>
                )
              })}
            </ul>
          </section>
        ))
      )}
    </div>
  )
}
