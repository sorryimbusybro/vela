import { Bell } from 'lucide-react'
import type { ReactNode } from 'react'
import { Link } from 'react-router'
import { Avatar } from '../../components/ui/Avatar'
import { EmptyState } from '../../components/ui/EmptyState'
import { repository } from '../../data/repository'
import { relativeTime } from '../../lib/format'
import { actions, useAppState } from '../../store/appStore'
import { getContentById, getSessionUser, getUser, unreadNotifications } from '../../store/selectors'
import type { ContentItem, Notification } from '../../types/models'

const CONTENT_WORD: Record<ContentItem['kind'], string> = { short: 'short', video: 'video', post: 'post', story: 'story' }

function linkFor(notification: Notification, content: ContentItem | undefined, actorHandle: string): string {
  if (content) {
    if (content.kind === 'video') return `/watch/${content.id}`
    if (content.kind === 'short') return `/shorts/${content.id}`
    if (content.kind === 'story') return `/stories/${actorHandle}`
  }
  if (notification.type === 'follow') return `/u/${actorHandle}`
  // Posts have no page of their own. Liked or commented posts in the seed are your own.
  return '/activity?view=posts'
}

function activityText(notification: Notification, actorHandle: string, content: ContentItem | undefined, commentText: string | undefined): ReactNode {
  const who = <span className="font-semibold text-text">@{actorHandle}</span>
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
  }
}

/** Activity tab: plain rows with actor avatar, one line of text, post thumbnail where it fits, time and unread dot. */
export function ActivityList() {
  const state = useAppState()
  const me = getSessionUser(state)
  const rows = unreadNotifications(state, me.id)
  const comments = [...repository.getSeedComments(), ...state.comments]

  if (rows.length === 0) {
    return <EmptyState icon={Bell} title="No activity yet" help="Likes, comments, follows and mentions show up here." />
  }

  return (
    <ul className="flex flex-col px-4 pt-1 md:px-6">
      {rows.map((notification) => {
        const actor = getUser(state, notification.actorId)
        if (!actor) return null
        const content = notification.contentId ? getContentById(state, notification.contentId) : undefined
        const media = content?.media[0]
        const comment = notification.commentId ? comments.find((entry) => entry.id === notification.commentId) : undefined
        const to = linkFor(notification, content, actor.handle)
        const showThumb = !!media && !!content && notification.type !== 'follow'
        return (
          <li key={notification.id} className="border-b border-line last:border-b-0">
            <Link
              to={to}
              onClick={() => actions.markNotificationsRead([notification.id])}
              className="flex items-center gap-3 rounded-sm py-3 transition-colors duration-[120ms] ease-out hover:bg-surface-2"
            >
              <Avatar name={actor.name} src={actor.avatarUrl} size={40} alt={`${actor.name} avatar`} />
              <span className="min-w-0 flex-1 text-body-sm text-text">
                <span className="line-clamp-2">{activityText(notification, actor.handle, content, comment?.text)}</span>
                <span className="mt-0.5 block text-meta text-text-2">
                  <time dateTime={notification.createdAt}>{relativeTime(notification.createdAt)}</time>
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
              {!notification.read ? <span className="size-2 shrink-0 rounded-full bg-accent" role="img" aria-label="Unread" /> : null}
            </Link>
          </li>
        )
      })}
    </ul>
  )
}

