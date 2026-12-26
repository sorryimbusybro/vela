import { BadgeCheck, ChevronRight, Hash, Pause, Play } from 'lucide-react'
import { Link } from 'react-router'
import { repository } from '../../data/repository'
import { formatCount, formatDate, formatDuration } from '../../lib/format'
import { toggleSound, usePlayingSoundId } from '../../lib/soundPlayer'
import { useAppState } from '../../store/appStore'
import { getViewCount } from '../../store/selectors'
import type { ContentItem, Sound } from '../../types/models'

/** Result rows for search: videos, shorts, posts and tags. */

export function VideoRow({ item, onOpen }: { item: ContentItem; onOpen?: () => void }) {
  const state = useAppState()
  const media = item.media[0]
  const author = repository.getUser(item.authorId)
  if (!media) return null
  return (
    <li>
      <Link
        to={`/watch/${item.id}`}
        onClick={onOpen}
        className="flex gap-3 px-4 py-2.5 transition-colors duration-[120ms] ease-out hover:bg-surface-2 md:px-3"
      >
        <span className="relative block aspect-video w-[132px] shrink-0 overflow-hidden rounded-sm bg-surface-2">
          <img src={media.posterUrl ?? media.url} alt={media.alt} loading="lazy" decoding="async" className="size-full object-cover" />
          {item.durationSec ? (
            <span className="absolute bottom-1 right-1 rounded-xs bg-scrim-strong px-1.5 py-0.5 text-micro tabular-nums text-on-accent">
              {formatDuration(item.durationSec)}
            </span>
          ) : null}
        </span>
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
        </span>
      </Link>
    </li>
  )
}

export function ShortRow({ item, onOpen }: { item: ContentItem; onOpen?: () => void }) {
  const state = useAppState()
  const media = item.media[0]
  const author = repository.getUser(item.authorId)
  if (!media) return null
  return (
    <li>
      <Link
        to={`/shorts/${item.id}`}
        onClick={onOpen}
        className="flex gap-3 px-4 py-2.5 transition-colors duration-[120ms] ease-out hover:bg-surface-2 md:px-3"
      >
        <span className="relative block aspect-[9/16] w-[56px] shrink-0 overflow-hidden rounded-sm bg-surface-2">
          <img src={media.posterUrl ?? media.url} alt={media.alt} loading="lazy" decoding="async" className="size-full object-cover" />
          <span className="absolute bottom-1 left-1 inline-flex items-center gap-0.5 rounded-xs bg-scrim-strong/75 px-1 py-0.5 text-micro tabular-nums text-on-accent">
            <Play size={10} fill="currentColor" aria-hidden="true" />
            {formatCount(getViewCount(state, item.id))}
          </span>
        </span>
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
        </span>
      </Link>
    </li>
  )
}

export function PostRow({ item, onOpen }: { item: ContentItem; onOpen?: () => void }) {
  const state = useAppState()
  const media = item.media[0]
  const author = repository.getUser(item.authorId)
  if (!media) return null
  return (
    <li>
      <button
        type="button"
        onClick={onOpen}
        className="flex w-full gap-3 px-4 py-2.5 text-left transition-colors duration-[120ms] ease-out hover:bg-surface-2 md:px-3"
      >
        <span className="block aspect-square w-[64px] shrink-0 overflow-hidden rounded-sm bg-surface-2">
          <img src={media.posterUrl ?? media.url} alt={media.alt} loading="lazy" decoding="async" className="size-full object-cover" />
        </span>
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
        </span>
      </button>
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
        <span className="grid size-11 shrink-0 place-items-center rounded-sm border border-line bg-surface-2 text-text">
          <Hash size={20} strokeWidth={1.75} aria-hidden="true" />
        </span>
        <span className="min-w-0 flex-1">
          <span className="block truncate text-body-sm font-semibold text-text">#{tag}</span>
          <span className="block text-meta text-text-2">
            {count} {count === 1 ? 'post' : 'posts'}
          </span>
        </span>
        <ChevronRight size={18} strokeWidth={1.75} className="shrink-0 text-text-3" aria-hidden="true" />
      </Link>
    </li>
  )
}

export function SoundRow({ sound, onOpen }: { sound: Sound; onOpen?: () => void }) {
  const playingId = usePlayingSoundId()
  const playing = playingId === sound.id
  return (
    <li className="flex items-center gap-1 px-4 md:px-3">
      <Link
        to={`/sound/${sound.id}`}
        onClick={onOpen}
        className="-mx-1 flex min-w-0 flex-1 items-center gap-3 rounded-sm px-1 py-2.5 transition-colors duration-[120ms] ease-out hover:bg-surface-2"
      >
        <img src={sound.coverUrl} alt="" loading="lazy" decoding="async" className="size-11 shrink-0 rounded-sm border border-line object-cover" />
        <span className="min-w-0 flex-1">
          <span className="block truncate text-body-sm font-semibold text-text">{sound.title}</span>
          <span className="block truncate text-meta text-text-2">
            {sound.artist} · {formatCount(sound.usageCount)} posts
          </span>
        </span>
      </Link>
      <button
        type="button"
        onClick={() => toggleSound(sound)}
        aria-label={playing ? `Pause sound ${sound.title}` : `Play sound ${sound.title}`}
        aria-pressed={playing}
        className="grid size-9 shrink-0 place-items-center rounded-full border border-line bg-surface-2 text-text transition-colors duration-[120ms] ease-out hover:bg-surface-3 active:scale-95"
      >
        {playing ? <Pause size={14} fill="currentColor" aria-hidden="true" /> : <Play size={14} fill="currentColor" aria-hidden="true" className="translate-x-px" />}
      </button>
    </li>
  )
}
