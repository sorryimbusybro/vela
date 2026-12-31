import { BadgeCheck, Check, ChevronRight, Hash, Pause, Play, SlidersHorizontal } from 'lucide-react'
import { Link } from 'react-router'
import { Avatar } from '../../components/ui/Avatar'
import { MissingMedia } from '../../components/ui/MissingMedia'
import { formatCount, formatDate } from '../../lib/format'
import { contentPath } from '../../lib/links'
import { isMediaMissing } from '../../lib/mediaState'
import { toggleSound, usePlayingSoundId } from '../../lib/soundPlayer'
import { actions, useAppState } from '../../store/appStore'
import { useFollowAction } from '../../hooks/useFollowAction'
import { followerCountWithLocal, getAllContent, getUser, getViewCount, isFollowing } from '../../store/selectors'
import type { ContentItem, Sound, User } from '../../types/models'

const ROW = 'flex gap-3 px-4 py-2.5 transition-colors duration-[120ms] ease-out hover:bg-surface-2 md:px-3'

function Thumb({ item, className }: { item: ContentItem; className: string }) {
  const media = item.media[0]
  if (!media) return null
  return (
    <span className={`relative block shrink-0 overflow-hidden rounded-sm bg-surface-2 ${className}`}>
      {isMediaMissing(media) ? (
        <MissingMedia type={media.type} compact />
      ) : (
        <img src={media.posterUrl ?? media.url} alt={media.alt} loading="lazy" decoding="async" className="size-full object-cover" />
      )}
    </span>
  )
}

/** Small "followed" or match hint under a row title. */
function MatchHint({ fields }: { fields?: string[] }) {
  if (!fields || fields.length === 0) return null
  const labels: Record<string, string> = {
    tag: 'tag',
    handle: 'handle',
    name: 'name',
    topic: 'topic',
    sound: 'sound',
    title: 'title',
    caption: 'caption',
  }
  const seen = fields.filter((field) => labels[field]).map((field) => labels[field] as string)
  if (seen.length === 0) return null
  return <span className="block truncate text-micro text-text-3">Matched: {Array.from(new Set(seen)).join(', ')}</span>
}

export function VideoRow({ item, hint }: { item: ContentItem; hint?: string[] }) {
  const state = useAppState()
  const author = getUser(state, item.authorId)
  if (!item.media[0]) return null
  return (
    <li>
      <Link to={`/watch/${item.id}`} className={ROW}>
        <Thumb item={item} className="aspect-video w-[132px]" />
        <span className="min-w-0 flex-1">
          <span className="line-clamp-2 block text-body-sm font-semibold text-text">{item.title ?? item.caption}</span>
          <span className="mt-1 flex items-center gap-1 text-meta text-text-2">
            <span className="truncate">{author?.name ?? 'Vela'}</span>
            {author?.verified ? (
              <BadgeCheck size={14} strokeWidth={2} className="shrink-0 text-accent" aria-label="Verified" role="img" />
            ) : null}
          </span>
          <span className="block truncate text-meta text-text-2">
            {formatCount(getViewCount(state, item.id))} views · {formatDate(item.createdAt)}
          </span>
          <MatchHint fields={hint} />
        </span>
      </Link>
    </li>
  )
}

export function ShortRow({ item, hint }: { item: ContentItem; hint?: string[] }) {
  const state = useAppState()
  const author = getUser(state, item.authorId)
  if (!item.media[0]) return null
  return (
    <li>
      <Link to={`/shorts/${item.id}`} className={ROW}>
        <Thumb item={item} className="aspect-[9/16] w-[56px]" />
        <span className="min-w-0 flex-1">
          <span className="line-clamp-2 block text-body-sm font-semibold text-text">{item.caption}</span>
          <span className="mt-1 flex items-center gap-1 text-meta text-text-2">
            <span className="truncate">{author?.name ?? 'Vela'}</span>
            {author?.verified ? (
              <BadgeCheck size={14} strokeWidth={2} className="shrink-0 text-accent" aria-label="Verified" role="img" />
            ) : null}
          </span>
          <span className="block truncate text-meta text-text-2">
            @{author?.handle ?? 'vela'} · {formatCount(getViewCount(state, item.id))} views
          </span>
          <MatchHint fields={hint} />
        </span>
      </Link>
    </li>
  )
}

export function PostRow({ item, hint }: { item: ContentItem; hint?: string[] }) {
  const state = useAppState()
  const author = getUser(state, item.authorId)
  if (!item.media[0]) return null
  return (
    <li>
      <Link to={contentPath(item)} className={ROW}>
        <Thumb item={item} className="aspect-square w-[64px]" />
        <span className="min-w-0 flex-1">
          <span className="line-clamp-2 block text-body-sm font-semibold text-text">{item.caption}</span>
          <span className="mt-1 flex items-center gap-1 text-meta text-text-2">
            <span className="truncate">{author?.name ?? 'Vela'}</span>
            {author?.verified ? (
              <BadgeCheck size={14} strokeWidth={2} className="shrink-0 text-accent" aria-label="Verified" role="img" />
            ) : null}
          </span>
          <span className="block truncate text-meta text-text-2">
            @{author?.handle ?? 'vela'} · {formatCount(getViewCount(state, item.id))} views
          </span>
          <MatchHint fields={hint} />
        </span>
      </Link>
    </li>
  )
}

export function TagRow({ tag, count, onOpen }: { tag: string; count: number; onOpen?: () => void }) {
  return (
    <li>
      <Link
        to={`/tag/${encodeURIComponent(tag)}`}
        onClick={onOpen}
        className="flex items-center gap-3 px-4 py-2.5 transition-colors duration-[120ms] ease-out hover:bg-surface-2 md:px-3"
      >
        <span className="grid size-9 shrink-0 place-items-center rounded-sm border border-line bg-surface-2 text-text">
          <Hash size={20} strokeWidth={1.8} aria-hidden="true" />
        </span>
        <span className="min-w-0 flex-1">
          <span className="block truncate text-body-sm font-semibold text-text">#{tag}</span>
          <span className="block text-meta text-text-2">
            {count} {count === 1 ? 'post' : 'posts'}
          </span>
        </span>
        <ChevronRight size={18} strokeWidth={1.8} className="shrink-0 text-text-3" aria-hidden="true" />
      </Link>
    </li>
  )
}

/** Sound result: cover, title, artist, local post count, inline preview and "Use sound". */
export function SoundRow({ sound, localCount }: { sound: Sound; localCount?: number }) {
  const state = useAppState()
  const playingId = usePlayingSoundId()
  const playing = playingId === sound.id
  const uses = localCount ?? getAllContent(state).filter((item) => item.soundId === sound.id && item.kind !== 'story').length
  return (
    <li className="px-4 py-2.5 md:px-3">
      <div className="flex items-center gap-3">
        <Link to={`/sound/${sound.id}`} className="-mx-1 flex min-w-0 flex-1 items-center gap-3 rounded-sm px-1 py-1 transition-colors duration-[120ms] ease-out hover:bg-surface-2">
          <img src={sound.coverUrl} alt="" loading="lazy" decoding="async" className="size-9 shrink-0 rounded-sm border border-line object-cover" />
          <span className="min-w-0 flex-1">
            <span className="block truncate text-body-sm font-semibold text-text">{sound.title}</span>
            <span className="block truncate text-meta text-text-2">
              {sound.artist} · <span className="tabular-nums">{formatCount(sound.usageCount + state.uploads.filter((item) => item.soundId === sound.id).length)}</span> posts ·{' '}
              <span className="tabular-nums">{uses}</span> here
            </span>
          </span>
        </Link>
        <button
          type="button"
          onClick={() => toggleSound(sound)}
          aria-label={playing ? `Pause sound ${sound.title}` : `Play sound ${sound.title}`}
          aria-pressed={playing}
          className="grid size-9 shrink-0 place-items-center rounded-sm border border-line bg-surface-2 text-text transition-colors duration-[120ms] ease-out hover:bg-surface-3 active:scale-95 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
        >
          {playing ? <Pause size={15} fill="currentColor" aria-hidden="true" /> : <Play size={15} fill="currentColor" aria-hidden="true" className="translate-x-px" />}
        </button>
      </div>
      <div className="mt-1.5 flex flex-wrap items-center gap-1.5 pl-1">
        <Link
          to={`/upload?sound=${sound.id}`}
          className="inline-flex h-8 items-center gap-1.5 rounded-sm border border-line bg-surface px-2.5 text-meta font-semibold text-text transition-colors duration-[120ms] ease-out hover:bg-surface-2 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
        >
          <SlidersHorizontal size={14} strokeWidth={1.8} aria-hidden="true" />
          Use sound
        </Link>
        <Link
          to={`/sound/${sound.id}`}
          className="inline-flex h-8 items-center rounded-sm px-2 text-meta font-medium text-text-2 transition-colors duration-[120ms] ease-out hover:bg-surface-2 hover:text-text focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
        >
          Open sound
        </Link>
      </div>
    </li>
  )
}

/** Top 3 recent works for a person result: small thumbnails that open the work. */
function WorkThumbs({ works }: { works: ContentItem[] }) {
  const state = useAppState()
  if (works.length === 0) return null
  return (
    <ul className="mt-2 flex gap-1.5" aria-label="Recent works">
      {works.map((item) => {
        const media = item.media[0]
        if (!media) return null
        const label = item.kind === 'video' ? `Video: ${item.title ?? item.caption}` : item.kind === 'short' ? `Short: ${item.caption}` : `Post: ${item.caption}`
        return (
          <li key={item.id} className="min-w-0 flex-1">
            <Link
              to={contentPath(item)}
              aria-label={`${label}, ${formatCount(getViewCount(state, item.id))} views`}
              className="relative block aspect-square overflow-hidden rounded-sm bg-surface-2 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-accent"
            >
              {isMediaMissing(media) ? (
                <MissingMedia type={media.type} compact />
              ) : (
                <img src={media.posterUrl ?? media.url} alt="" loading="lazy" decoding="async" className="size-full object-cover" />
              )}
            </Link>
          </li>
        )
      })}
    </ul>
  )
}

/** Person result: avatar, name, handle, follower count, Follow/Followed, top 3 recent works. */
export function PersonResult({ user, works }: { user: User; works: ContentItem[] }) {
  const state = useAppState()
  const following = isFollowing(state, user.id)
  const followAction = useFollowAction()
  const self = user.id === state.sessionUserId
  return (
    <li className="px-4 py-3 md:px-3">
      <div className="flex items-center gap-3">
        <Link to={`/@${user.handle}`} className="shrink-0 rounded-full focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent" aria-label={`${user.name} profile`}>
          <Avatar name={user.name} src={user.avatarUrl} size={48} alt="" />
        </Link>
        <div className="min-w-0 flex-1">
          <Link to={`/@${user.handle}`} className="inline-flex max-w-full items-center gap-1 text-body-sm font-semibold text-text hover:underline">
            <span className="truncate">{user.name}</span>
            {user.verified ? <BadgeCheck size={15} strokeWidth={2} className="shrink-0 text-accent" aria-label="Verified" role="img" /> : null}
          </Link>
          <p className="truncate text-meta text-text-2">
            @{user.handle} · <span className="tabular-nums">{formatCount(followerCountWithLocal(state, user))}</span> followers
          </p>
        </div>
        {!self ? (
          <button
            type="button"
            aria-pressed={following}
            aria-label={following ? `Unfollow ${user.name}` : `Follow ${user.name}`}
            onClick={() => followAction(user)}
            className={
              following
                ? 'h-8 shrink-0 rounded-sm border border-line bg-surface px-3 text-meta font-semibold text-text-2 transition-colors duration-[120ms] ease-out hover:bg-surface-2 hover:text-text focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent'
                : 'h-8 shrink-0 rounded-sm border border-line-strong bg-surface px-3 text-meta font-semibold text-text transition-colors duration-[120ms] ease-out hover:bg-surface-2 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent'
            }
          >
            {following ? (
              <>
                <Check size={13} strokeWidth={2} aria-hidden="true" />
                Followed
              </>
            ) : (
              'Follow'
            )}
          </button>
        ) : null}
      </div>
      <div className="pl-[60px]">
        <WorkThumbs works={works} />
      </div>
    </li>
  )
}

/**
 * Hashtag result: the tag, how many posts use it, a Follow tag button that adds it to the
 * feed's following topics, and the tag's top posts as a small grid.
 */
export function HashtagCard({ tag, items, totalCount }: { tag: string; items: ContentItem[]; totalCount: number }) {
  const state = useAppState()
  const following = state.followedTags.includes(tag)
  return (
    <li className="px-4 py-3 md:px-3">
      <div className="flex items-center gap-3">
        <Link to={`/tag/${encodeURIComponent(tag)}`} className="flex min-w-0 flex-1 items-center gap-3 rounded-sm py-1 hover:bg-surface-2">
          <span className="grid size-10 shrink-0 place-items-center rounded-sm border border-line bg-surface-2 text-text">
            <Hash size={19} strokeWidth={1.8} aria-hidden="true" />
          </span>
          <span className="min-w-0 flex-1">
            <span className="block truncate text-body-sm font-semibold text-text">#{tag}</span>
            <span className="block text-meta text-text-2">
              <span className="tabular-nums">{totalCount}</span> {totalCount === 1 ? 'post' : 'posts'}
            </span>
          </span>
        </Link>
        <button
          type="button"
          aria-pressed={following}
          onClick={() => actions.toggleTagFollow(tag)}
          className={
            following
              ? 'h-8 shrink-0 rounded-sm border border-line bg-surface px-3 text-meta font-semibold text-text-2 transition-colors duration-[120ms] ease-out hover:bg-surface-2 hover:text-text focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent'
              : 'h-8 shrink-0 rounded-sm border border-line-strong bg-surface px-3 text-meta font-semibold text-text transition-colors duration-[120ms] ease-out hover:bg-surface-2 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent'
          }
        >
          {following ? 'Following tag' : 'Follow tag'}
        </button>
      </div>
      {items.length > 0 ? (
        <ul className="mt-2.5 grid grid-cols-3 gap-[2px]" aria-label={`Top posts for #${tag}`}>
          {items.map((item) => {
            const media = item.media[0]
            if (!media) return null
            return (
              <li key={item.id} className="relative aspect-square overflow-hidden rounded-[2px] bg-surface-2">
                <Link to={contentPath(item)} aria-label={`Open ${item.kind}: ${item.title ?? item.caption}`} className="block size-full focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-accent">
                  {isMediaMissing(media) ? (
                    <MissingMedia type={media.type} compact />
                  ) : (
                    <img src={media.posterUrl ?? media.url} alt={media.alt} loading="lazy" decoding="async" className="size-full object-cover" />
                  )}
                  <span className="absolute bottom-1 left-1 inline-flex items-center gap-1 rounded-xs bg-scrim-strong/75 px-1 py-0.5 text-micro tabular-nums text-on-accent">
                    <Play size={10} fill="currentColor" aria-hidden="true" />
                    {formatCount(getViewCount(state, item.id))}
                  </span>
                </Link>
              </li>
            )
          })}
        </ul>
      ) : null}
    </li>
  )
}

