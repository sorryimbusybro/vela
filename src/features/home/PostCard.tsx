import { BadgeCheck, Bookmark, ChevronLeft, ChevronRight, EyeOff, Flag, Heart, HelpCircle, Link2, MessageCircle, MoreHorizontal, Pin, Repeat2, Share2, Trash2 } from 'lucide-react'
import { useEffect, useRef, useState, type MouseEvent, type TouchEvent } from 'react'
import { Link, useNavigate } from 'react-router'
import { Avatar } from '../../components/ui/Avatar'
import { MissingMedia } from '../../components/ui/MissingMedia'
import { isMediaMissing } from '../../lib/mediaState'
import { IconButton } from '../../components/ui/IconButton'
import { MoodTags } from '../../components/ui/MoodTags'
import { Sheet } from '../../components/ui/Sheet'
import { SoundCredit } from '../../components/ui/SoundCredit'
import { useToast } from '../../components/ui/Toast'
import { useRecordView } from '../../hooks/useRecordView'
import { cn } from '../../lib/cn'
import { formatCount, relativeTime } from '../../lib/format'
import { absoluteUrl, contentPath, copyText } from '../../lib/links'
import { ACTION_LABEL, actionClass } from './cardAction'
import { seedLikeCount, seedRepostCount } from '../../lib/rank'
import { actions, useAppState } from '../../store/appStore'
import {
  getCommentsFor,
  getContentById,
  getViewCount,
  getUser,
  isLiked,
  isReposted,
  isSaved,
} from '../../store/selectors'
import type { ContentItem } from '../../types/models'
import { CommunityTag, ReportCommunitySheet } from '../communities/communityUi'
import { SaveToShelfSheet } from '../library/SaveToShelfSheet'
import { NotInterestedSheet, WhyThisSheet } from './FeedFeedbackSheets'
import { PostExtras } from './PostExtras'
import { ShareSheet } from './ShareSheet'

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

// The comment sheet is its own chunk and lives on the full screen post page.

const MENU_ROW =
  'flex h-10 w-full items-center gap-3 rounded-sm px-2 text-left text-body text-text transition-colors duration-[120ms] ease-out hover:bg-surface-2'

function PostMedia({
  item,
  authorName,
  eager,
  liked,
  allowDoubleTap,
}: {
  item: ContentItem
  authorName: string
  eager: boolean
  liked: boolean
  /** Double tap to like stays on the full screen post page, so one tap on a feed card opens the post. */
  allowDoubleTap: boolean
}) {
  const media = item.media
  const trackRef = useRef<HTMLDivElement>(null)
  const frameRef = useRef<HTMLDivElement>(null)
  const [index, setIndex] = useState(0)
  const lastTap = useRef<{ time: number; x: number; y: number } | null>(null)
  const [burst, setBurst] = useState<{ key: number; x: number; y: number } | null>(null)
  const burstTimer = useRef<number | null>(null)

  useEffect(
    () => () => {
      if (burstTimer.current) window.clearTimeout(burstTimer.current)
    },
    [],
  )

  const likeOnDouble = (clientX?: number, clientY?: number) => {
    if (!liked) actions.toggleLike(item.id)
    const frame = frameRef.current
    let x = 50
    let y = 50
    if (frame && clientX !== undefined && clientY !== undefined) {
      const rect = frame.getBoundingClientRect()
      x = Math.min(92, Math.max(8, ((clientX - rect.left) / rect.width) * 100))
      y = Math.min(92, Math.max(8, ((clientY - rect.top) / rect.height) * 100))
    }
    if (burstTimer.current) window.clearTimeout(burstTimer.current)
    setBurst({ key: Date.now(), x, y })
    burstTimer.current = window.setTimeout(() => setBurst(null), 780)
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
      likeOnDouble(touch.clientX, touch.clientY)
    } else {
      lastTap.current = { time: now, x: touch.clientX, y: touch.clientY }
    }
  }

  if (!media.length) return null
  // A post whose file is gone keeps a readable 4:5 shape instead of a collapsed box.
  const ratio = isMediaMissing(media[0]) ? '4 / 5' : `${media[0].width} / ${media[0].height}`

  return (
    <div
      ref={frameRef}
      className="relative select-none overflow-hidden bg-surface-2"
      style={{ aspectRatio: ratio }}
      onDoubleClick={allowDoubleTap ? (event) => likeOnDouble(event.clientX, event.clientY) : undefined}
      onTouchStart={allowDoubleTap ? onTouchStart : undefined}
    >
      <div
        ref={trackRef}
        onScroll={onScroll}
        className={cn('flex size-full snap-x snap-mandatory', media.length > 1 && 'no-scrollbar overflow-x-auto')}
      >
        {media.map((entry, mediaIndex) => (
          <div key={entry.id} className="relative size-full shrink-0 snap-center">
            {isMediaMissing(entry) ? (
              <div className="absolute inset-0">
                <MissingMedia type={entry.type} />
              </div>
            ) : (
              <img
                src={entry.type === 'video' ? (entry.posterUrl ?? entry.url) : entry.url}
                alt={entry.alt}
                width={entry.width}
                height={entry.height}
                loading={eager && mediaIndex === 0 ? 'eager' : 'lazy'}
                fetchPriority={eager && mediaIndex === 0 ? 'high' : undefined}
                decoding="async"
                draggable={false}
                className="absolute inset-0 size-full object-cover"
              />
            )}
          </div>
        ))}
      </div>

      {burst ? (
        <span
          key={burst.key}
          aria-hidden="true"
          data-like-burst="true"
          className="like-burst pointer-events-none absolute z-10 text-accent"
          style={{ left: `${burst.x}%`, top: `${burst.y}%` }}
        >
          <Heart size={92} fill="currentColor" strokeWidth={0} />
        </span>
      ) : null}

      {media.length > 1 ? (
        <>
          <button
            type="button"
            aria-label={`Previous photo, ${authorName}`}
            onClick={() => goTo(index - 1)}
            disabled={index === 0}
            className="absolute left-2 top-1/2 hidden size-9 -translate-y-1/2 place-items-center rounded-sm border border-line bg-bg text-text transition-opacity duration-150 hover:bg-surface-2 disabled:pointer-events-none disabled:opacity-0 md:grid"
          >
            <ChevronLeft size={20} aria-hidden="true" />
          </button>
          <button
            type="button"
            aria-label={`Next photo, ${authorName}`}
            onClick={() => goTo(index + 1)}
            disabled={index === media.length - 1}
            className="absolute right-2 top-1/2 hidden size-9 -translate-y-1/2 place-items-center rounded-sm border border-line bg-bg text-text transition-opacity duration-150 hover:bg-surface-2 disabled:pointer-events-none disabled:opacity-0 md:grid"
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

function QuotedCard({ quotedId }: { quotedId: string }) {
  const state = useAppState()
  const quoted = getContentById(state, quotedId)
  const author = quoted ? getUser(state, quoted.authorId) : undefined
  if (!quoted || !author) return null
  const media = quoted.media[0]
  return (
    <Link
      to={contentPath(quoted)}
      className="mt-2 flex items-center gap-3 rounded-md border border-line p-3 transition-colors duration-[120ms] hover:bg-surface-2"
      aria-label={`Quoted ${quoted.kind} by ${author.name}`}
    >
      <span className="min-w-0 flex-1">
        <span className="flex items-center gap-1.5">
          <Avatar name={author.name} src={author.avatarUrl} size={24} alt="" />
          <span className="truncate text-meta font-semibold text-text">{author.name}</span>
          <span className="truncate text-meta text-text-2">@{author.handle}</span>
        </span>
        <span className="mt-1 line-clamp-2 block text-body-sm text-text">
          {(quoted.title ?? quoted.caption).trim() || 'Photo post'}
        </span>
      </span>
      {media ? (
        <img
          src={media.posterUrl ?? media.url}
          alt=""
          width={48}
          height={48}
          loading="lazy"
          decoding="async"
          className="size-9 shrink-0 rounded-sm object-cover"
        />
      ) : null}
    </Link>
  )
}

export function PostCard({
  item,
  eager = false,
  detail = false,
  onComments,
  isNew = false,
  moderation,
}: {
  item: ContentItem
  eager?: boolean
  detail?: boolean
  /** Arrived after the feed first opened: show a small New dot next to the time. */
  isNew?: boolean
  /** On the full screen post page the comments sit below the post; the button scrolls to them. */
  onComments?: () => void
  /** Community moderator tools: pin and remove rows in the post options sheet. */
  moderation?: { pinned: boolean; onPin: () => void; onRemove: () => void }
}) {
  const state = useAppState()
  const toast = useToast()
  const navigate = useNavigate()
  const rootRef = useRecordView<HTMLElement>(item.id)
  const author = getUser(state, item.authorId)
  const liked = isLiked(state, item.id)
  const saved = isSaved(state, item.id)
  const reposted = isReposted(state, item.id)
  const comments = getCommentsFor(state, item.threadId)
  const views = getViewCount(state, item.id)
  const likeCount = seedLikeCount(item.id) + (liked ? 1 : 0)
  const repostCount = seedRepostCount(item.id) + (reposted ? 1 : 0)
  const [shelfOpen, setShelfOpen] = useState(false)
  const [shareOpen, setShareOpen] = useState(false)
  const [menuOpen, setMenuOpen] = useState(false)
  const [whyOpen, setWhyOpen] = useState(false)
  const [reasonOpen, setReasonOpen] = useState(false)
  const [reportOpen, setReportOpen] = useState(false)
  const [likePop, setLikePop] = useState(false)
  const hidden = state.notInterested.includes(item.id)
  const likeTimer = useRef<number | null>(null)

  useEffect(
    () => () => {
      if (likeTimer.current) window.clearTimeout(likeTimer.current)
    },
    [],
  )

  if (!author) return null
  const authorLabel = author.name

  const openPost = () => navigate(`/p/${item.id}`)

  // One tap anywhere on a feed card opens the full screen post. Buttons and links keep their own job.
  const onCardClick = (event: MouseEvent<HTMLElement>) => {
    if (detail) return
    const target = event.target as HTMLElement
    if (target.closest('a, button, input, textarea, select, [role="dialog"], [data-card-action]')) return
    openPost()
  }

  const toggleLike = () => {
    actions.toggleLike(item.id)
    setLikePop(true)
    if (likeTimer.current) window.clearTimeout(likeTimer.current)
    likeTimer.current = window.setTimeout(() => setLikePop(false), 340)
  }

  const toggleRepost = () => {
    const next = actions.toggleRepost(item.id)
    toast.show(next ? 'Reposted to your followers' : 'Repost removed', { tone: next ? 'success' : 'default' })
  }

  const copyLink = async () => {
    const ok = await copyText(absoluteUrl(contentPath(item)))
    toast.show(ok ? 'Post link copied' : 'Could not copy the link', ok ? { tone: 'success' } : { tone: 'error' })
  }

  const hidePost = () => {
    if (hidden) {
      actions.toggleNotInterested(item.id)
      toast.show('Not interested removed')
    } else {
      setReasonOpen(true)
    }
  }

  return (
    <article
      ref={rootRef}
      className={cn('border-b border-line pb-3', !detail && 'cursor-pointer')}
      aria-labelledby={`${item.id}-author`}
      onClick={onCardClick}
    >
      {moderation?.pinned ? (
        <p className="flex items-center gap-1 px-4 pt-3 text-meta font-semibold text-text-2 md:px-0">
          <Pin size={12} strokeWidth={2} aria-hidden="true" className="text-accent" />
          Pinned by a moderator
        </p>
      ) : null}
      <header className={cn('flex items-center gap-2.5 px-4 pb-2 md:px-0', moderation?.pinned ? 'pt-1.5' : 'pt-3')}>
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
            {isNew ? (
              <span className="ml-1.5 inline-flex items-center gap-1 align-middle text-meta font-semibold text-accent">
                <span className="size-1.5 rounded-full bg-accent" aria-hidden="true" />
                New
              </span>
            ) : null}
          </p>
        </div>
        <IconButton
          label={`More options for post by ${authorLabel}`}
          aria-haspopup="dialog"
          size="sm"
          onClick={() => setMenuOpen(true)}
          className="-mr-1.5 text-text-2"
        >
          <MoreHorizontal size={20} strokeWidth={1.8} aria-hidden="true" />
        </IconButton>
      </header>

      {item.communityId ? (
        <div className="px-4 pb-1 md:px-0">
          <CommunityTag communityId={item.communityId} className="-my-2.5 min-h-11" />
        </div>
      ) : null}

      <p className="px-4 text-body-sm text-text md:px-0">
        <Link to={`/u/${author.handle}`} className="font-semibold hover:underline">
          {author.handle}
        </Link>{' '}
        <Caption text={item.caption} />
      </p>
      <MoodTags mood={item.mood} />
      <PostExtras item={item} />
      {item.sourceItemId ? (
        <div className="px-4 md:px-0">
          <QuotedCard quotedId={item.sourceItemId} />
        </div>
      ) : null}

      <div className="mt-2.5">
        <PostMedia item={item} authorName={authorLabel} eager={eager} liked={liked} allowDoubleTap={detail} />
      </div>

      <div className="flex items-center gap-0.5 px-2 pt-1.5 md:-mx-1.5 md:px-0">
        <button
          type="button"
          aria-pressed={liked}
          aria-label={liked ? `Unlike post by ${authorLabel}, ${formatCount(likeCount)} likes` : `Like post by ${authorLabel}, ${formatCount(likeCount)} likes`}
          onClick={toggleLike}
          className={actionClass(liked)}
        >
          <Heart
            size={20}
            strokeWidth={1.8}
            fill={liked ? 'currentColor' : 'none'}
            aria-hidden="true"
            className={cn(likePop && 'like-pop')}
          />
          <span key={likeCount} className="count-roll text-meta font-medium tabular-nums" aria-live="polite">
            {formatCount(likeCount)}
          </span>
        </button>
        <button
          type="button"
          aria-label={
            detail ? `Comments on post by ${authorLabel}, ${comments.length} comments` : `Open post by ${authorLabel} and its ${comments.length} comments`
          }
          onClick={() => {
            if (detail) onComments?.()
            else openPost()
          }}
          className={actionClass(false)}
        >
          <MessageCircle size={20} strokeWidth={1.8} aria-hidden="true" />
          <span key={comments.length} className="count-roll text-meta font-medium tabular-nums">{formatCount(comments.length)}</span>
        </button>
        <button
          type="button"
          aria-pressed={reposted}
          aria-label={reposted ? `Remove repost of ${authorLabel}'s post, ${formatCount(repostCount)} reposts` : `Repost ${authorLabel}'s post, ${formatCount(repostCount)} reposts`}
          onClick={toggleRepost}
          className={actionClass(reposted)}
        >
          <Repeat2 size={20} strokeWidth={1.8} aria-hidden="true" />
          <span className="text-meta font-medium tabular-nums">{formatCount(repostCount)}</span>
        </button>
        <button
          type="button"
          aria-haspopup="dialog"
          aria-label={`Share post by ${authorLabel}`}
          onClick={() => setShareOpen(true)}
          className={actionClass(false)}
        >
          <Share2 size={20} strokeWidth={1.8} aria-hidden="true" />
          <span className={cn('text-meta font-medium', ACTION_LABEL)}>Share</span>
        </button>
        <button
          type="button"
          aria-haspopup="dialog"
          aria-label={saved ? `Save post by ${authorLabel} to a shelf, saved now` : `Save post by ${authorLabel} to a shelf`}
          onClick={() => setShelfOpen(true)}
          className={cn(actionClass(saved), 'ml-auto')}
        >
          <Bookmark size={20} strokeWidth={1.8} fill={saved ? 'currentColor' : 'none'} aria-hidden="true" />
          <span className={cn('text-meta font-medium', ACTION_LABEL)}>{saved ? 'Saved' : 'Save'}</span>
        </button>
      </div>

      <div className="flex items-center gap-3 px-4 pt-1 md:px-0">
        <SoundCredit soundId={item.soundId} authorId={item.authorId} plain className="min-w-0 flex-1" />
        <span className="shrink-0 text-meta tabular-nums text-text-3">
          {detail ? views.toLocaleString('en-US') : formatCount(views)} {views === 1 ? 'view' : 'views'}
        </span>
      </div>

      <Sheet open={menuOpen} onClose={() => setMenuOpen(false)} title="Post options" description={`@${author.handle}`}>
        <div className="flex flex-col pb-1">
          <button
            type="button"
            className={MENU_ROW}
            onClick={() => {
              setMenuOpen(false)
              setWhyOpen(true)
            }}
          >
            <HelpCircle size={18} strokeWidth={1.8} aria-hidden="true" />
            Why am I seeing this?
          </button>
          <button
            type="button"
            className={MENU_ROW}
            onClick={() => {
              setMenuOpen(false)
              hidePost()
            }}
          >
            <EyeOff size={18} strokeWidth={1.8} aria-hidden="true" />
            {hidden ? 'Undo not interested' : 'Not interested'}
          </button>
          <button
            type="button"
            className={MENU_ROW}
            onClick={() => {
              setMenuOpen(false)
              void copyLink()
            }}
          >
            <Link2 size={18} strokeWidth={1.8} aria-hidden="true" />
            Copy link
          </button>
          {moderation ? (
            <>
              <button
                type="button"
                className={MENU_ROW}
                onClick={() => {
                  setMenuOpen(false)
                  moderation.onPin()
                }}
              >
                <Pin size={18} strokeWidth={1.8} aria-hidden="true" />
                {moderation.pinned ? 'Unpin post' : 'Pin post'}
              </button>
              <button
                type="button"
                className={MENU_ROW}
                onClick={() => {
                  setMenuOpen(false)
                  moderation.onRemove()
                }}
              >
                <Trash2 size={18} strokeWidth={1.8} aria-hidden="true" />
                Remove post…
              </button>
            </>
          ) : null}
          {item.communityId ? (
            <button
              type="button"
              className={MENU_ROW}
              onClick={() => {
                setMenuOpen(false)
                setReportOpen(true)
              }}
            >
              <Flag size={18} strokeWidth={1.8} aria-hidden="true" />
              Report post
            </button>
          ) : null}
        </div>
      </Sheet>

      <WhyThisSheet item={item} open={whyOpen} onClose={() => setWhyOpen(false)} />
      <ReportCommunitySheet item={item} open={reportOpen} onClose={() => setReportOpen(false)} />
      <NotInterestedSheet item={item} open={reasonOpen} onClose={() => setReasonOpen(false)} />
      <SaveToShelfSheet item={item} open={shelfOpen} onClose={() => setShelfOpen(false)} />
      <ShareSheet item={item} open={shareOpen} onClose={() => setShareOpen(false)} />
    </article>
  )
}
