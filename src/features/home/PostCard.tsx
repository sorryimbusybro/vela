import { BadgeCheck, Bookmark, ChevronLeft, ChevronRight, Heart, MessageCircle } from 'lucide-react'
import { useRef, useState, type TouchEvent } from 'react'
import { Link } from 'react-router'
import { Avatar } from '../../components/ui/Avatar'
import { SoundCredit } from '../../components/ui/SoundCredit'
import { cn } from '../../lib/cn'
import { formatCount, relativeTime } from '../../lib/format'
import { seedLikeCount } from '../../lib/rank'
import { actions, useAppState } from '../../store/appStore'
import { getCommentsFor, getUser, isLiked, isSaved } from '../../store/selectors'
import type { ContentItem } from '../../types/models'
import { SaveToShelfSheet } from '../library/SaveToShelfSheet'
import { CommentsSheet } from './CommentsSheet'

function Caption({ text }: { text: string }) {
  const parts = text.split(/(#[A-Za-z0-9_]+)/g)
  return (
    <>
      {parts.map((part, index) =>
        /^#[A-Za-z0-9_]+$/.test(part) ? (
          <Link key={index} to={`/tag/${part.slice(1).toLowerCase()}`} className="text-accent hover:underline">
            {part}
          </Link>
        ) : (
          <span key={index}>{part}</span>
        ),
      )}
    </>
  )
}

function actionClass(active: boolean): string {
  return cn(
    'inline-flex h-11 items-center gap-1.5 rounded-full px-2.5 text-text-2 transition-[color,background-color,transform] duration-[120ms] ease-out hover:bg-surface-2 hover:text-text active:scale-[0.96]',
    active && 'text-accent hover:text-accent',
  )
}

function PostMedia({ item, authorName, eager }: { item: ContentItem; authorName: string; eager: boolean }) {
  const media = item.media
  const trackRef = useRef<HTMLDivElement>(null)
  const [index, setIndex] = useState(0)
  const lastTap = useRef<{ time: number; x: number; y: number } | null>(null)
  const liked = useAppState().likes.some((like) => like.contentId === item.id)

  const likeOnDouble = () => {
    if (!liked) actions.toggleLike(item.id)
  }

  const goTo = (next: number) => {
    const track = trackRef.current
    if (!track) return
    const target = Math.max(0, Math.min(media.length - 1, next))
    track.scrollTo({ left: target * track.clientWidth, behavior: 'smooth' })
    setIndex(target)
  }

  const onScroll = () => {
    const track = trackRef.current
    if (!track || track.clientWidth === 0) return
    const next = Math.round(track.scrollLeft / track.clientWidth)
    if (next !== index) setIndex(next)
  }

  const onTouchStart = (event: TouchEvent<HTMLDivElement>) => {
    if (event.touches.length !== 1) {
      lastTap.current = null
      return
    }
    const touch = event.touches[0]
    const previous = lastTap.current
    const now = Date.now()
    if (previous && now - previous.time < 300 && Math.abs(touch.clientX - previous.x) < 14 && Math.abs(touch.clientY - previous.y) < 14) {
      lastTap.current = null
      likeOnDouble()
    } else {
      lastTap.current = { time: now, x: touch.clientX, y: touch.clientY }
    }
  }

  if (!media.length) return null
  const ratio = `${media[0].width} / ${media[0].height}`

  return (
    <div
      className="relative select-none overflow-hidden bg-surface-2"
      style={{ aspectRatio: ratio }}
      onDoubleClick={likeOnDouble}
      onTouchStart={onTouchStart}
    >
      <div
        ref={trackRef}
        onScroll={onScroll}
        className={cn('flex size-full snap-x snap-mandatory', media.length > 1 && 'no-scrollbar overflow-x-auto')}
      >
        {media.map((entry, mediaIndex) => (
          <div key={entry.id} className="relative size-full shrink-0 snap-center">
            <img
              src={entry.url}
              alt={entry.alt}
              width={entry.width}
              height={entry.height}
              loading={eager && mediaIndex === 0 ? 'eager' : 'lazy'}
              decoding="async"
              draggable={false}
              className="absolute inset-0 size-full object-cover"
            />
          </div>
        ))}
      </div>

      {media.length > 1 ? (
        <>
          <button
            type="button"
            aria-label={`Previous photo, ${authorName}`}
            onClick={() => goTo(index - 1)}
            disabled={index === 0}
            className="absolute left-2 top-1/2 hidden size-9 -translate-y-1/2 place-items-center rounded-full border border-line bg-bg text-text transition-opacity duration-150 hover:bg-surface-2 disabled:pointer-events-none disabled:opacity-0 md:grid"
          >
            <ChevronLeft size={20} aria-hidden="true" />
          </button>
          <button
            type="button"
            aria-label={`Next photo, ${authorName}`}
            onClick={() => goTo(index + 1)}
            disabled={index === media.length - 1}
            className="absolute right-2 top-1/2 hidden size-9 -translate-y-1/2 place-items-center rounded-full border border-line bg-bg text-text transition-opacity duration-150 hover:bg-surface-2 disabled:pointer-events-none disabled:opacity-0 md:grid"
          >
            <ChevronRight size={20} aria-hidden="true" />
          </button>
          <span className="pointer-events-none absolute right-3 top-3 rounded-full bg-scrim-strong px-2 py-0.5 text-micro tabular-nums text-on-accent">
            {index + 1}/{media.length}
          </span>
          <div className="absolute inset-x-0 bottom-3 flex justify-center gap-0.5">
            {media.map((entry, mediaIndex) => (
              <button
                key={entry.id}
                type="button"
                aria-label={`Photo ${mediaIndex + 1} of ${media.length}`}
                aria-current={mediaIndex === index ? 'true' : undefined}
                onClick={() => goTo(mediaIndex)}
                className="grid size-5 place-items-center rounded-full"
              >
                <span
                  aria-hidden="true"
                  className={cn(
                    'size-1.5 rounded-full transition-colors duration-150',
                    mediaIndex === index ? 'bg-on-accent' : 'bg-on-accent/50',
                  )}
                />
              </button>
            ))}
          </div>
        </>
      ) : null}
    </div>
  )
}

export function PostCard({ item, eager = false }: { item: ContentItem; eager?: boolean }) {
  const state = useAppState()
  const author = getUser(state, item.authorId)
  const liked = isLiked(state, item.id)
  const saved = isSaved(state, item.id)
  const comments = getCommentsFor(state, item.threadId)
  const likeCount = seedLikeCount(item.id) + (liked ? 1 : 0)
  const [commentsOpen, setCommentsOpen] = useState(false)
  const [shelfOpen, setShelfOpen] = useState(false)

  if (!author) return null

  const authorLabel = author.name

  return (
    <article className="border-b border-line pb-2" aria-labelledby={`${item.id}-author`}>
      <header className="flex items-center gap-2.5 px-4 py-2.5 md:px-0">
        <Link to={`/u/${author.handle}`} className="rounded-full" aria-label={`${author.name} profile`}>
          <Avatar name={author.name} src={author.avatarUrl} size={36} alt="" />
        </Link>
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-1">
            <Link
              id={`${item.id}-author`}
              to={`/u/${author.handle}`}
              className="truncate text-body-sm font-semibold text-text hover:underline"
            >
              {author.name}
            </Link>
            {author.verified ? (
              <BadgeCheck size={16} strokeWidth={2} className="shrink-0 text-accent" aria-label="Verified" role="img" />
            ) : null}
          </div>
          <p className="truncate text-meta text-text-2">
            @{author.handle} · <time dateTime={item.createdAt}>{relativeTime(item.createdAt)}</time>
          </p>
        </div>
      </header>

      <PostMedia item={item} authorName={authorLabel} eager={eager} />

      <div className="flex items-center gap-0.5 px-4 pt-2 md:px-0">
        <button
          type="button"
          aria-pressed={liked}
          aria-label={liked ? `Unlike post by ${authorLabel}, ${formatCount(likeCount)} likes` : `Like post by ${authorLabel}, ${formatCount(likeCount)} likes`}
          onClick={() => actions.toggleLike(item.id)}
          className={actionClass(liked)}
        >
          <Heart size={22} strokeWidth={1.75} fill={liked ? 'currentColor' : 'none'} aria-hidden="true" />
          <span className="text-meta font-medium tabular-nums" aria-live="polite">
            {formatCount(likeCount)}
          </span>
        </button>
        <button
          type="button"
          aria-label={`Comment on post by ${authorLabel}, ${comments.length} comments`}
          onClick={() => setCommentsOpen(true)}
          className={actionClass(false)}
        >
          <MessageCircle size={22} strokeWidth={1.75} aria-hidden="true" />
          <span className="text-meta font-medium tabular-nums">{comments.length}</span>
        </button>
        <button
          type="button"
          aria-haspopup="dialog"
          aria-label={saved ? `Save post by ${authorLabel} to a shelf, saved now` : `Save post by ${authorLabel} to a shelf`}
          onClick={() => setShelfOpen(true)}
          className={cn(actionClass(saved), 'ml-auto')}
        >
          <Bookmark size={22} strokeWidth={1.75} fill={saved ? 'currentColor' : 'none'} aria-hidden="true" />
          <span className="text-meta font-medium">{saved ? 'Saved' : 'Save'}</span>
        </button>
      </div>

      <p className="px-4 pt-1 text-body-sm text-text md:px-0">
        <Link to={`/u/${author.handle}`} className="font-semibold hover:underline">
          {author.handle}
        </Link>{' '}
        <Caption text={item.caption} />
      </p>
      <SoundCredit soundId={item.soundId} authorId={item.authorId} className="px-4 pt-1.5 md:px-0" />
      <p className="px-4 pt-1 text-meta text-text-2 md:px-0">
        <span className="tabular-nums">{formatCount(likeCount)}</span> {likeCount === 1 ? 'like' : 'likes'} ·{' '}
        <time dateTime={item.createdAt}>{relativeTime(item.createdAt)}</time>
      </p>

      <CommentsSheet open={commentsOpen} onClose={() => setCommentsOpen(false)} item={item} authorName={authorLabel} />
      <SaveToShelfSheet item={item} open={shelfOpen} onClose={() => setShelfOpen(false)} />
    </article>
  )
}
