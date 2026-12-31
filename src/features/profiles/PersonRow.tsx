import { BadgeCheck } from 'lucide-react'
import { Link } from 'react-router'
import { Avatar } from '../../components/ui/Avatar'
import { cn } from '../../lib/cn'
import { useAppState } from '../../store/appStore'
import { useFollowAction } from '../../hooks/useFollowAction'
import { getSessionUser, isFollowing } from '../../store/selectors'
import type { User } from '../../types/models'

/** Person row for search results and follower lists: avatar, name, @handle, bordered Follow button. */
export function PersonRow({ user, onNavigate }: { user: User; onNavigate?: () => void }) {
  const state = useAppState()
  const me = getSessionUser(state)
  const following = isFollowing(state, user.id)
  const followAction = useFollowAction()
  const self = user.id === me.id

  return (
    <li className="flex items-center gap-3 px-4 py-2.5 md:px-3">
      <Link to={`/@${user.handle}`} onClick={onNavigate} className="shrink-0 rounded-full" aria-label={`${user.name} profile`}>
        <Avatar name={user.name} src={user.avatarUrl} size={48} alt="" />
      </Link>
      <div className="min-w-0 flex-1">
        <Link
          to={`/@${user.handle}`}
          onClick={onNavigate}
          className="inline-flex max-w-full items-center gap-1 text-body-sm font-semibold text-text hover:underline"
        >
          <span className="truncate">{user.name}</span>
          {user.verified ? (
            <BadgeCheck size={15} strokeWidth={2} className="shrink-0 text-accent" aria-label="Verified" role="img" />
          ) : null}
        </Link>
        <p className="truncate text-meta text-text-2">@{user.handle}</p>
      </div>
      {!self ? (
        <button
          type="button"
          aria-pressed={following}
          aria-label={following ? `Unfollow ${user.name}` : `Follow ${user.name}`}
          onClick={() => followAction(user)}
          className={cn(
            'h-8 shrink-0 rounded-sm border px-3.5 text-meta font-semibold transition-colors duration-[120ms] ease-out',
            following
              ? 'border-line bg-surface text-text-2 hover:bg-surface-2 hover:text-text'
              : 'border-line-strong bg-surface text-text hover:bg-surface-2',
          )}
        >
          {following ? 'Followed' : 'Follow'}
        </button>
      ) : null}
    </li>
  )
}
