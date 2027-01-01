import { BadgeCheck, Bookmark, Check, EyeOff, Heart, HelpCircle, ListPlus, MessageCircle, MoreHorizontal, Play, Share2 } from 'lucide-react'
import { lazy, Suspense, useRef, useState } from 'react'
import { Link } from 'react-router'
import { Avatar } from '../../components/ui/Avatar'
import { Badge } from '../../components/ui/Badge'
import { IconButton } from '../../components/ui/IconButton'
import { MissingMedia } from '../../components/ui/MissingMedia'
import { isMediaMissing } from '../../lib/mediaState'
import { MoodTags } from '../../components/ui/MoodTags'
import { Sheet } from '../../components/ui/Sheet'
import { SoundCredit } from '../../components/ui/SoundCredit'
import { useToast } from '../../components/ui/Toast'
import { useFollowAction } from '../../hooks/useFollowAction'
import { cn } from '../../lib/cn'
import { formatCount, formatDuration, relativeTime } from '../../lib/format'
import { seedLikeCount } from '../../lib/rank'
import { actions, useAppState } from '../../store/appStore'
import { getCommentsFor, getContentById, getSessionUser, getUser, getViewCount, isFollowing, isLiked, isSaved } from '../../store/selectors'
import type { ContentItem, ContentShape } from '../../types/models'
import { AddToPlaylistSheet } from '../playlists/AddToPlaylistSheet'
import { SaveToShelfSheet } from '../library/SaveToShelfSheet'
import { NotInterestedSheet, WhyThisSheet } from './FeedFeedbackSheets'
import { ShareSheet } from './ShareSheet'
import { ACTION_LABEL, actionClass } from './cardAction'

// The comment sheet is its own chunk: it loads the first time someone opens it.
const CommentsSheet = lazy(() => import('./CommentsSheet').then((module) => ({ default: module.CommentsSheet })))

const MENU_ROW =
  'flex h-10 w-full items-center gap-3 rounded-sm px-2 text-left text-body text-text transition-colors duration-[120ms] ease-out hover:bg-surface-2'

/**
 * Compact card for shorts and long videos inside the Mix, Posts, Videos, Shorts and Following feeds.
 * Same reading order as a post card: header, caption, mood tags, media, action row, sound.
 */
export function ClipCard({ item, shape, eager = false, isNew = false }: { item: ContentItem; shape?: ContentShape; eager?: boolean; isNew?: boolean }) {
  const state = useAppState()
  const toast = useToast()
  const followAction = useFollowAction()
  const [menuOpen, setMenuOpen] = useState(false)
  const [playlistOpen, setPlaylistOpen] = useState(false)
  const [shelfOpen, setShelfOpen] = useState(false)
  const [shareOpen, setShareOpen] = useState(false)
  const [commentsOpen, setCommentsOpen] = useState(false)
  const [whyOpen, setWhyOpen] = useState(false)
  const [reasonOpen, setReasonOpen] = useState(false)
  const [likePop, setLikePop] = useState(false)
  const likeTimer = useRef<number | null>(null)
  const me = getSessionUser(state)
  const author = getUser(state, item.authorId)
  const media = item.media[0]
  if (!author || !media) return null
  // A cross-posted upload shows the shape of the list it sits in, not always its primary kind.
  const shown = shape ?? item.kind
  const isShort = shown === 'short'
  const href = isShort ? `/shorts/${item.id}` : `/watch/${item.id}`
  const poster = media.posterUrl ?? media.url
  const title = item.title ?? item.caption
  const kindLabel = isShort ? 'Short' : 'Video'
  const liked = isLiked(state, item.id)
  const saved = isSaved(state, item.id)
  const hidden = state.notInterested.includes(item.id)
  const comments = getCommentsFor(state, item.threadId)
  const views = getViewCount(state, item.id)
  const likeCount = seedLikeCount(item.id) + (liked ? 1 : 0)
  const following = isFollowing(state, author.id)

  const toggleFollow = () => {
    followAction(author)
  }

  const toggleLike = () => {
    actions.toggleLike(item.id)
    setLikePop(true)
    if (likeTimer.current) window.clearTimeout(likeTimer.current)
    likeTimer.current = window.setTimeout(() => setLikePop(false), 340)
  }

  return (
    <article className="border-b border-line pb-3" aria-labelledby={`${item.id}-clip-title`}>
      <header className="flex items-center gap-2.5 px-4 pb-2 pt-3 md:px-0">
        <Link to={`/u/${author.handle}`} className="rounded-full" aria-label={`${author.name} profile`}>
          <Avatar name={author.name} src={author.avatarUrl} size={36} alt="" />
        </Link>
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-1">
            <Link to={`/u/${author.handle}`} className="truncate text-body-sm font-semibold text-text hover:underline">
              {author.name}
            </Link>
            {author.verified ? <BadgeCheck size={16} strokeWidth={2} className="shrink-0 text-accent" aria-label="Verified" role="img" /> : null}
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
        {isShort ? (
          author.id !== me.id ? (
            <button
              type="button"
              aria-pressed={following}
              aria-label={following ? `Unfollow ${author.name}` : `Follow ${author.name}`}
              onClick={toggleFollow}
              className={cn(
                'relative inline-flex h-7 shrink-0 items-center rounded-sm px-3 text-meta font-semibold leading-4 before:absolute before:-inset-y-2 before:inset-x-0 before:content-[""] transition-colors duration-[120ms] ease-out active:opacity-85',
                following ? 'border border-line bg-surface-2 text-text hover:bg-surface-3' : 'bg-accent-fill text-on-accent hover:opacity-90',
              )}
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
          ) : null
        ) : (
          <Badge variant="soft">{kindLabel}</Badge>
        )}
        <IconButton
          label={`More options for ${kindLabel.toLowerCase()}: ${title}`}
          aria-haspopup="dialog"
          size="sm"
          onClick={() => setMenuOpen(true)}
          className="-mr-1.5 text-text-2"
        >
          <MoreHorizontal size={20} strokeWidth={1.8} aria-hidden="true" />
        </IconButton>
      </header>

      <p id={`${item.id}-clip-title`} className="px-4 text-body-sm text-text md:px-0">
        <Link to={`/u/${author.handle}`} className="font-semibold hover:underline">
          {author.handle}
        </Link>{' '}
        {title}
      </p>
      <MoodTags mood={item.mood} />
      {item.duetOfId || item.stitchOfId || item.replyToCommentId || item.poll || item.qa ? (
        <div className="flex flex-wrap gap-1.5 px-4 pt-1.5 md:px-0">
          {item.duetOfId || item.stitchOfId ? (
            <Link
              to={`/watch/${item.duetOfId ?? item.stitchOfId}`}
              className="inline-flex h-7 items-center rounded-sm bg-surface-2 px-2.5 text-meta font-semibold text-text-2 hover:text-text"
            >
              {item.duetOfId ? 'Duet' : 'Stitch'} with @{getUser(state, getContentById(state, (item.duetOfId ?? item.stitchOfId) as string)?.authorId ?? '')?.handle ?? 'creator'}
            </Link>
          ) : null}
          {item.replyToCommentId ? (
            <span className="inline-flex h-7 items-center rounded-sm bg-surface-2 px-2.5 text-meta font-semibold text-text-2">Video reply</span>
          ) : null}
          {item.poll ? <span className="inline-flex h-7 items-center rounded-sm bg-surface-2 px-2.5 text-meta font-semibold text-text-2">Poll</span> : null}
          {item.qa ? (
            <span className="inline-flex h-7 items-center rounded-sm bg-surface-2 px-2.5 text-meta font-semibold text-text-2">Q&amp;A</span>
          ) : null}
        </div>
      ) : null}

      <Link to={href} aria-label={`${isShort ? 'Open short' : 'Open video'}: ${title}`} className="group relative mt-2.5 block overflow-hidden bg-surface-2">
        <div className="aspect-video w-full">
          {isMediaMissing(media) ? (
            <MissingMedia type="video" />
          ) : (
            <img
              src={poster}
              alt={media.alt}
              width={media.width}
              height={media.height}
              loading={eager ? 'eager' : 'lazy'}
              fetchPriority={eager ? 'high' : undefined}
              decoding="async"
              className="size-full object-cover"
            />
          )}
        </div>
        {isMediaMissing(media) ? null : (
          <span
            aria-hidden="true"
            className="absolute left-1/2 top-1/2 grid size-9 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full bg-scrim-strong text-on-accent transition-transform duration-150 group-hover:scale-105"
          >
            <Play size={22} fill="currentColor" />
          </span>
        )}
        {item.durationSec ? (
          <span className="absolute bottom-2 right-2 rounded-xs bg-scrim-strong px-1.5 py-0.5 text-micro tabular-nums text-on-accent">
            {formatDuration(item.durationSec)}
          </span>
        ) : null}
      </Link>

      <div className="flex items-center gap-0.5 px-2 pt-1.5 md:-mx-1.5 md:px-0">
        <button
          type="button"
          aria-pressed={liked}
          aria-label={liked ? `Unlike ${kindLabel.toLowerCase()} by ${author.name}, ${formatCount(likeCount)} likes` : `Like ${kindLabel.toLowerCase()} by ${author.name}, ${formatCount(likeCount)} likes`}
          onClick={toggleLike}
          className={actionClass(liked)}
        >
          <Heart
            size={22}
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
          aria-label={`Comment on ${kindLabel.toLowerCase()} by ${author.name}, ${comments.length} comments`}
          onClick={() => setCommentsOpen(true)}
          className={actionClass(false)}
        >
          <MessageCircle size={22} strokeWidth={1.8} aria-hidden="true" />
          <span key={comments.length} className="count-roll text-meta font-medium tabular-nums">{formatCount(comments.length)}</span>
        </button>
        <button
          type="button"
          aria-haspopup="dialog"
          aria-label={`Share ${kindLabel.toLowerCase()} by ${author.name}`}
          onClick={() => setShareOpen(true)}
          className={actionClass(false)}
        >
          <Share2 size={21} strokeWidth={1.8} aria-hidden="true" />
          <span className={cn('text-meta font-medium', ACTION_LABEL)}>Share</span>
        </button>
        <button
          type="button"
          aria-haspopup="dialog"
          aria-label={saved ? `Save ${kindLabel.toLowerCase()} by ${author.name} to a shelf, saved now` : `Save ${kindLabel.toLowerCase()} by ${author.name} to a shelf`}
          onClick={() => setShelfOpen(true)}
          className={cn(actionClass(saved), 'ml-auto')}
        >
          <Bookmark size={22} strokeWidth={1.8} fill={saved ? 'currentColor' : 'none'} aria-hidden="true" />
          <span className={cn('text-meta font-medium', ACTION_LABEL)}>{saved ? 'Saved' : 'Save'}</span>
        </button>
      </div>

      <div className="flex items-center gap-3 px-4 pt-1 md:px-0">
        <SoundCredit soundId={item.soundId} authorId={item.authorId} plain className="min-w-0 flex-1" />
        <span className="shrink-0 text-meta tabular-nums text-text-3">
          {formatCount(views)} {views === 1 ? 'view' : 'views'}
        </span>
      </div>

      <Sheet open={menuOpen} onClose={() => setMenuOpen(false)} title={`${kindLabel} options`} description={title.slice(0, 80)}>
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
              if (hidden) {
                actions.toggleNotInterested(item.id)
                toast.show('Not interested removed')
              } else {
                setReasonOpen(true)
              }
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
              setPlaylistOpen(true)
            }}
          >
            <ListPlus size={18} strokeWidth={1.8} aria-hidden="true" />
            Add to playlist
          </button>
          <button
            type="button"
            className={MENU_ROW}
            onClick={() => {
              setMenuOpen(false)
              setShelfOpen(true)
            }}
          >
            <Bookmark size={18} strokeWidth={1.8} aria-hidden="true" />
            Save to shelf
          </button>
          <button
            type="button"
            className={MENU_ROW}
            onClick={() => {
              setMenuOpen(false)
              setShareOpen(true)
            }}
          >
            <Share2 size={18} strokeWidth={1.8} aria-hidden="true" />
            Share
          </button>
        </div>
      </Sheet>
      <WhyThisSheet item={item} open={whyOpen} onClose={() => setWhyOpen(false)} />
      <NotInterestedSheet item={item} open={reasonOpen} onClose={() => setReasonOpen(false)} />
      {commentsOpen ? (
        <Suspense fallback={null}>
          <CommentsSheet open onClose={() => setCommentsOpen(false)} item={item} authorName={author.name} initialCommentId={null} />
        </Suspense>
      ) : null}
      <AddToPlaylistSheet item={item} open={playlistOpen} onClose={() => setPlaylistOpen(false)} />
      <SaveToShelfSheet item={item} open={shelfOpen} onClose={() => setShelfOpen(false)} />
      <ShareSheet item={item} open={shareOpen} onClose={() => setShareOpen(false)} />
    </article>
  )
}
