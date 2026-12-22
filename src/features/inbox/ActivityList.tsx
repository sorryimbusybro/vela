import { CheckCheck, MoreHorizontal } from 'lucide-react'
import { useCallback, useMemo, useState, type ReactNode } from 'react'
import { Link, useSearchParams } from 'react-router'
import { Avatar } from '../../components/ui/Avatar'
import { Chip, ChipRow } from '../../components/ui/Chip'
import { IconButton } from '../../components/ui/IconButton'
import { Sheet } from '../../components/ui/Sheet'
import { useToast } from '../../components/ui/Toast'
import { repository } from '../../data/repository'
import { dayKey, shiftDay } from '../../lib/time'
import { actions, useAppState } from '../../store/appStore'
import { getContentById, getSessionUser, getUser, unreadNotifications, type InboxNotification } from '../../store/selectors'
import type { AppState } from '../../types/store'
import type { ContentItem } from '../../types/models'
import { PostCard } from '../home/PostCard'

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
    default:
      return <>You have new activity</>
  }
}

function rowTarget(state: AppState, notification: InboxNotification, content: ContentItem | undefined, actorHandle: string): string | null {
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
  const toast = useToast()
  const [params, setParams] = useSearchParams()
  const me = getSessionUser(state)
  const [menuOpen, setMenuOpen] = useState(false)
  const [openPost, setOpenPost] = useState<ContentItem | null>(null)
  const closePost = useCallback(() => setOpenPost(null), [])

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

  const groups: Array<{ day: string; label: string; items: InboxNotification[] }> = []
  for (const row of filtered) {
    const key = dayKey(new Date(row.createdAt))
    const last = groups[groups.length - 1]
    if (last && last.day === key) last.items.push(row)
    else groups.push({ day: key, label: dayLabel(row.createdAt), items: [row] })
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
            <MoreHorizontal size={20} strokeWidth={1.75} aria-hidden="true" />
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
                  onClick={() => {
                    actions.markAllNotificationsRead(rows.map((row) => row.id))
                    setMenuOpen(false)
                    toast.show('All activity marked as read', { tone: 'success' })
                  }}
                  className="flex h-10 w-full items-center gap-2 rounded-sm px-2.5 text-left text-body-sm text-text transition-colors duration-[120ms] ease-out hover:bg-surface-2 disabled:pointer-events-none disabled:opacity-[0.38]"
                >
                  <CheckCheck size={18} strokeWidth={1.75} aria-hidden="true" />
                  Mark all as read
                </button>
              </div>
            </>
          ) : null}
        </div>
      </div>

      {filtered.length === 0 ? (
        <p className="px-4 py-14 text-center text-body-sm text-text-2 md:px-6">{EMPTY_LINE[filter]}</p>
      ) : (
        groups.map((group) => (
          <section key={group.day} aria-label={group.label}>
            <h3 className="px-4 pb-1 pt-3 text-meta font-medium text-text-2 md:px-6">{group.label}</h3>
            <ul className="flex flex-col px-4 md:px-6">
              {group.items.map((notification) => {
                const actor = getUser(state, notification.actorId)
                if (!actor) return null
                const own = notification.actorId === me.id
                const content = notification.contentId ? getContentById(state, notification.contentId) : undefined
                const media = content?.media[0]
                const comment = notification.commentId ? comments.find((entry) => entry.id === notification.commentId) : undefined
                const target = notification.targetUserId ? getUser(state, notification.targetUserId) : undefined
                const to = rowTarget(state, notification, content, actor.handle)
                const showThumb = !!media && !!content && notification.type !== 'follow'
                const opensPost = !!content && content.kind === 'post'
                const text = own
                  ? localText(notification, content, comment?.text, target?.handle)
                  : seedText(notification, actor.handle, content, comment?.text)
                const inner = (
                  <>
                    <Avatar name={actor.name} src={actor.avatarUrl} size={40} alt={`${actor.name} avatar`} />
                    <span className="min-w-0 flex-1 text-body-sm text-text">
                      <span className="line-clamp-2">{text}</span>
                      <span className="mt-0.5 block text-meta text-text-2">
                        <time dateTime={notification.createdAt}>{clockTime(notification.createdAt)}</time>
                      </span>
                    </span>
                    {showThumb && media ? (
                      <img
                        src={media.posterUrl ?? media.url}
                        alt=""
                        loading="lazy"
                        decoding="async"
                        className="size-11 shrink-0 rounded-sm border border-line object-cover"
                      />
                    ) : null}
                    {!notification.read ? (
                      <span className="size-2 shrink-0 rounded-full bg-accent" role="img" aria-label="Unread" />
                    ) : null}
                  </>
                )
                const rowClass =
                  'flex w-full items-center gap-3 rounded-sm py-3 text-left transition-colors duration-[120ms] ease-out hover:bg-surface-2'
                return (
                  <li key={notification.id} className="border-b border-line last:border-b-0">
                    {opensPost && content ? (
                      <button
                        type="button"
                        onClick={() => {
                          actions.markNotificationsRead([notification.id])
                          setOpenPost(content)
                        }}
                        className={rowClass}
                      >
                        {inner}
                      </button>
                    ) : to ? (
                      <Link to={to} onClick={() => actions.markNotificationsRead([notification.id])} className={rowClass}>
                        {inner}
                      </Link>
                    ) : (
                      <button type="button" onClick={() => actions.markNotificationsRead([notification.id])} className={rowClass}>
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

      <Sheet open={!!openPost} onClose={closePost} title="Post">
        {openPost ? <PostCard item={openPost} eager /> : null}
      </Sheet>
    </div>
  )
}
