import {
  BadgeCheck,
  Bell,
  BellOff,
  Bookmark,
  ChevronRight,
  CirclePlay,
  Columns2,
  Flag,
  Link2,
  ListPlus,
  ListVideo,
  MoreHorizontal,
  Music2,
  Scissors,
  Share2,
  ThumbsDown,
  ThumbsUp,
  Check,
} from 'lucide-react'
import { lazy, Suspense, useCallback, useEffect, useMemo, useState } from 'react'
import { Link, useNavigate, useParams, useSearchParams } from 'react-router'
import { Avatar } from '../../components/ui/Avatar'
import { Button, ButtonLink } from '../../components/ui/Button'
import { EmptyState } from '../../components/ui/EmptyState'
import { HashtagText } from '../../components/ui/HashtagText'
import { IconButton } from '../../components/ui/IconButton'
import { Sheet } from '../../components/ui/Sheet'
import { SoundCredit } from '../../components/ui/SoundCredit'
import { Switch } from '../../components/ui/Switch'
import { TimeLimitBlock } from '../../components/ui/TimeLimitBlock'
import { useToast } from '../../components/ui/Toast'
import { useFollowAction } from '../../hooks/useFollowAction'
import { SOUNDS_BY_ID } from '../../data/seed/sounds'
import { usePageTitle } from '../../hooks/usePageTitle'
import { cn } from '../../lib/cn'
import { formatCount, formatDate, formatDuration, relativeTime } from '../../lib/format'
import { absoluteUrl, contentPath, copyText } from '../../lib/links'
import { DuetStage } from './DuetStage'
import { rankVideos, seedLikeCount, seedRepostCount } from '../../lib/rank'
import { hasShape } from '../../lib/shapes'
import { timeBudgetLeftMinutes } from '../../lib/time'
import { actions, useAppState } from '../../store/appStore'
import {
  followerCountWithLocal,
  getAllContent,
  getCommentsFor,
  getContentById,
  getPlaylistById,
  getPlaylistItems,
  getSessionUser,
  getUser,
  getViewCount,
  isDisliked,
  isFollowing,
  isLiked,
  isNotifying,
  isReposted,
  isSaved,
} from '../../store/selectors'
import type { Comment, ContentItem } from '../../types/models'
import { ShareSheet } from '../home/ShareSheet'
import { SaveToShelfSheet } from '../library/SaveToShelfSheet'
import { CommentSortCapsule } from '../home/CommentSort'
import { AddToPlaylistSheet } from '../playlists/AddToPlaylistSheet'

// Heavy leaves load when they are needed: the player with this page, the comment sheet on first open.
const VideoPlayer = lazy(() => import('./VideoPlayer').then((module) => ({ default: module.VideoPlayer })))
const CommentsSheet = lazy(() => import('../home/CommentsSheet').then((module) => ({ default: module.CommentsSheet })))

/** "3 days ago" from an ISO date, the way YouTube writes the age on a video. */
function ageText(iso: string): string {
  const then = new Date(iso).getTime()
  if (Number.isNaN(then)) return ''
  const diff = Math.max(0, Date.now() - then)
  const minute = 60_000
  const hour = 60 * minute
  const day = 24 * hour
  if (diff < minute) return 'Just now'
  if (diff < hour) {
    const n = Math.floor(diff / minute)
    return `${n} ${n === 1 ? 'minute' : 'minutes'} ago`
  }
  if (diff < day) {
    const n = Math.floor(diff / hour)
    return `${n} ${n === 1 ? 'hour' : 'hours'} ago`
  }
  if (diff < 7 * day) {
    const n = Math.floor(diff / day)
    return `${n} ${n === 1 ? 'day' : 'days'} ago`
  }
  if (diff < 365 * day) {
    const n = Math.floor(diff / (7 * day))
    return `${n} ${n === 1 ? 'week' : 'weeks'} ago`
  }
  const n = Math.floor(diff / (365 * day))
  return `${n} ${n === 1 ? 'year' : 'years'} ago`
}

function likeTotal(comment: Comment): number {
  return comment.likeCount + (comment.likedByMe ? 1 : 0)
}

/**
 * YouTube's action row: one joined capsule for Like and Dislike, then single capsules with a
 * small gap for Share, Save, Remix and more. Each capsule is 36px tall with a 13px label,
 * the same weight and shape across the row, so Save reads as a real YouTube Save pill.
 */
const CAPSULE_GROUP = 'inline-flex h-9 shrink-0 items-center rounded-sm bg-surface-2'
const CAPSULE =
  'inline-flex h-9 shrink-0 items-center gap-1.5 rounded-sm bg-surface-2 px-2.5 text-[13px] font-medium leading-none text-text transition-colors duration-[120ms] ease-out hover:bg-surface-3 active:bg-surface-3 sm:px-3'
const CAPSULE_HALF =
  'inline-flex h-9 items-center gap-1.5 px-2.5 text-[13px] font-medium leading-none text-text transition-colors duration-[120ms] ease-out hover:bg-surface-3 active:bg-surface-3 sm:px-3'
const CAPSULE_DIVIDER = 'h-5 w-px shrink-0 bg-line'

function UpNextCard({ video, listId }: { video: ContentItem; listId?: string }) {
  const state = useAppState()
  const author = getUser(state, video.authorId)
  const media = video.media[0]
  if (!author || !media) return null
  const to = listId ? `/watch/${video.id}?list=${listId}` : `/watch/${video.id}`
  return (
    <li>
      <Link to={to} className="group -mx-1.5 flex gap-2.5 rounded-[10px] p-1.5 transition-colors duration-[120ms] hover:bg-surface-2">
        <div className="relative aspect-video w-[148px] shrink-0 overflow-hidden rounded-md bg-surface-2 xl:w-[168px]">
          <img src={media.posterUrl ?? media.url} alt={media.alt} loading="lazy" decoding="async" className="size-full object-cover" />
          {video.durationSec ? (
            <span className="absolute bottom-1 right-1 rounded-xs bg-scrim-strong px-1.5 py-0.5 text-micro tabular-nums text-on-accent">
              {formatDuration(video.durationSec)}
            </span>
          ) : null}
        </div>
        <div className="min-w-0 flex-1 pt-0.5">
          <p className="line-clamp-2 text-body-sm font-semibold leading-[18px] text-text group-hover:text-accent">
            {video.title ?? video.caption}
          </p>
          <p className="mt-1 truncate text-meta text-text-2">{author.name}</p>
          <p className="truncate text-meta text-text-2">
            {formatCount(getViewCount(state, video.id))} views · {ageText(video.createdAt)}
          </p>
        </div>
      </Link>
    </li>
  )
}

const SHEET_ROW =
  'flex w-full items-center gap-3 rounded-sm px-2 py-3 text-left text-body text-text transition-colors duration-[120ms] ease-out hover:bg-surface-2'

export function WatchPage() {
  usePageTitle('Watch')
  const { id = '' } = useParams()
  const navigate = useNavigate()
  const state = useAppState()
  const toast = useToast()
  const followAction = useFollowAction()
  const me = getSessionUser(state)
  const [shelfOpen, setShelfOpen] = useState(false)
  const [playlistOpen, setPlaylistOpen] = useState(false)
  const [shareOpen, setShareOpen] = useState(false)
  const [commentsOpen, setCommentsOpen] = useState(false)
  const [descriptionOpen, setDescriptionOpen] = useState(false)
  const [moreOpen, setMoreOpen] = useState(false)
  const [remixOpen, setRemixOpen] = useState(false)
  const [previewSort, setPreviewSort] = useState<'top' | 'newest'>('top')
  const [anchorComment, setAnchorComment] = useState<string | null>(null)
  const [params, setParams] = useSearchParams()
  const autoComments = params.get('comments') === '1'
  const commentParam = params.get('comment')
  const listId = params.get('list')

  // Shared comment links on a video open the comments sheet with the anchored thread expanded.
  useEffect(() => {
    if (!autoComments || !id) return
    if (commentParam) setAnchorComment(commentParam)
    setCommentsOpen(true)
    setParams(
      (prev) => {
        const next = new URLSearchParams(prev)
        next.delete('comments')
        next.delete('comment')
        return next
      },
      { replace: true },
    )
  }, [autoComments, commentParam, id, setParams])

  const videos = useMemo(() => getAllContent(state).filter((item) => hasShape(item, 'video')), [state])
  const video = videos.find((item) => item.id === id)

  // Playlist queue: ?list=<playlistId> plays the playlist's videos in order and stops at the end.
  const playlist = listId ? getPlaylistById(state, listId) : undefined
  const playlistVideos = playlist ? getPlaylistItems(state, playlist).filter((item) => hasShape(item, 'video')) : []
  const queueIndex = playlistVideos.findIndex((item) => item.id === id)
  const inPlaylist = queueIndex >= 0 && !!playlist
  const queue = inPlaylist ? playlistVideos.slice(queueIndex + 1) : []
  const upNext = inPlaylist ? queue : rankVideos(videos.filter((item) => item.id !== id), { mood: null })
  const playNext = useCallback(
    (nextId: string) => navigate(inPlaylist && playlist ? `/watch/${nextId}?list=${playlist.id}` : `/watch/${nextId}`),
    [navigate, inPlaylist, playlist],
  )

  // Comments preview: root comments sorted the same way as the sheet (pinned first in Top).
  const threadComments = useMemo(() => (video ? getCommentsFor(state, video.threadId) : []), [state, video])
  const previewRoots = useMemo(() => {
    const roots = threadComments.filter(
      (comment) => !comment.parentId || !threadComments.some((parent) => parent.id === comment.parentId),
    )
    const pinned = previewSort === 'top' ? roots.find((comment) => comment.pinned) : undefined
    const ordered = roots
      .filter((comment) => comment.id !== pinned?.id)
      .sort((a, b) =>
        previewSort === 'top'
          ? likeTotal(b) - likeTotal(a) || b.createdAt.localeCompare(a.createdAt)
          : b.createdAt.localeCompare(a.createdAt),
      )
    return pinned ? [pinned, ...ordered] : ordered
  }, [threadComments, previewSort])

  // Time budget: soft block when the limit is spent, quiet line when 5 minutes or less remain.
  const left = timeBudgetLeftMinutes(state.timeBudget, state.watchSessions)
  const leftMinutes = left === null ? null : Math.ceil(left)
  const spent = leftMinutes !== null && leftMinutes <= 0
  const near = leftMinutes !== null && leftMinutes > 0 && leftMinutes <= 5

  if (!video) {
    return (
      <div className="mx-auto w-full max-w-[680px] px-4 py-10 md:px-6">
        <EmptyState
          icon={CirclePlay}
          title="This video is not here"
          help="The link may be old, or the video was removed. Try the Videos tab on Home."
          action={
            <ButtonLink to="/?tab=videos" variant="secondary" size="sm">
              Browse videos
            </ButtonLink>
          }
        />
      </div>
    )
  }

  const author = getUser(state, video.authorId)
  if (!author) return null
  const liked = isLiked(state, video.id)
  const disliked = isDisliked(state, video.id)
  const saved = isSaved(state, video.id)
  const reposted = isReposted(state, video.id)
  const following = isFollowing(state, author.id)
  const notifying = isNotifying(state, author.id)
  const likeCount = seedLikeCount(video.id) + (liked ? 1 : 0)
  const shareCount = seedRepostCount(video.id) + (reposted ? 1 : 0)
  const commentCount = threadComments.length
  const viewCount = getViewCount(state, video.id)
  const followers = followerCountWithLocal(state, author)
  const sound = video.soundId ? SOUNDS_BY_ID[video.soundId] : undefined
  const notInterested = state.notInterested.includes(video.id)
  const inPlaylistCount = playlist ? playlist.itemIds.length : 0
  const positionInPlaylist = inPlaylist ? playlistVideos.findIndex((item) => item.id === id) + 1 : 0
  const isLastInPlaylist = inPlaylist && queue.length === 0
  const previewComments = previewRoots.slice(0, 2)
  const queueTitle = inPlaylist && playlist ? `Next in ${playlist.title}` : 'Up next'
  const queueHint =
    inPlaylist && playlist
      ? `${queue.length} ${queue.length === 1 ? 'video' : 'videos'} left in this playlist`
      : `${upNext.length} ${upNext.length === 1 ? 'video' : 'videos'} in queue`

  const toggleFollow = () => {
    const next = followAction(author)
    if (!next) return
  }

  const toggleBell = () => {
    const next = !notifying
    actions.setFollowNotify(author.id, next)
    toast.show(next ? `Notifications on for ${author.name}` : `Notifications off for ${author.name}`)
  }

  const toggleDislike = () => {
    const next = actions.toggleDislike(video.id)
    toast.show(next ? 'Noted. You disliked this video' : 'Dislike removed', { durationMs: 1400 })
  }

  const openComment = (commentId: string) => {
    setAnchorComment(commentId)
    setCommentsOpen(true)
  }

  const copyVideoLink = async () => {
    setMoreOpen(false)
    const ok = await copyText(absoluteUrl(contentPath(video)))
    toast.show(ok ? 'Link copied' : 'Could not copy the link', ok ? { tone: 'success' } : { tone: 'error' })
  }

  const toggleNotInterested = () => {
    setMoreOpen(false)
    actions.toggleNotInterested(video.id)
    toast.show(notInterested ? 'Not interested removed' : "We'll show fewer videos like this")
  }

  const reportVideo = () => {
    setMoreOpen(false)
    actions.reportContent(video.id)
    // No back end yet, so say where the report went instead of promising a moderator will see it.
    toast.show('Reported. It is saved on this device only.', { tone: 'success' })
  }

  const remixPath = (kind: 'short' | 'video') => `/upload?type=${kind}${video.soundId ? `&sound=${video.soundId}` : ''}`

  return (
    <div className="mx-auto w-full max-w-[1440px] pb-12 lg:px-6 lg:py-6 xl:px-8">
      <div className="grid grid-cols-[minmax(0,1fr)] gap-x-8 gap-y-5 lg:grid-cols-[minmax(0,1fr)_356px] xl:grid-cols-[minmax(0,1fr)_396px]">
        <div className="min-w-0">
          {spent ? (
            <div className="flex aspect-video w-full items-center justify-center border-b border-line bg-surface md:rounded-md md:border">
              <TimeLimitBlock />
            </div>
          ) : (video.duetOfId || video.stitchOfId ? (
            <DuetStage key={video.id} video={video} />
          ) : (
            <Suspense fallback={<div className="aspect-video w-full bg-surface-2 md:rounded-md" aria-hidden="true" />}>
              <VideoPlayer key={video.id} video={video} nextVideo={upNext[0]} onPlayNext={playNext} />
            </Suspense>
          ))}

          {near && !spent ? (
            <p role="status" className="px-4 pt-2 text-meta text-accent lg:px-0">
              {leftMinutes} {leftMinutes === 1 ? 'minute' : 'minutes'} left on your daily limit today.
            </p>
          ) : null}

          <div className="px-4 pt-3 lg:px-0 lg:pt-3">
            {inPlaylist && playlist ? (
              <Link
                to={`/playlists/${playlist.id}`}
                className="mb-1.5 inline-flex items-center gap-1.5 rounded-sm text-meta font-medium text-accent hover:underline"
              >
                <ListVideo size={15} strokeWidth={1.8} aria-hidden="true" />
                Playing from {playlist.title} · {positionInPlaylist} of {inPlaylistCount}
              </Link>
            ) : null}

            <h1 className="break-words text-title-1 text-text md:text-display">
              {video.title ?? video.caption}
            </h1>

            {/* One meta line: likes, views, age, and the more link that opens the description sheet. */}
            <p className="mt-1.5 flex flex-wrap items-center gap-x-1.5 gap-y-0.5 text-meta text-text-2">
              <span className="font-medium text-text">{formatCount(likeCount)} likes</span>
              <span aria-hidden="true">·</span>
              <span>{formatCount(viewCount)} views</span>
              <span aria-hidden="true">·</span>
              <time dateTime={video.createdAt}>{ageText(video.createdAt)}</time>
              <button
                type="button"
                aria-haspopup="dialog"
                onClick={() => setDescriptionOpen(true)}
                className="ml-0.5 rounded-sm px-0.5 font-medium text-text-2 underline-offset-2 transition-colors hover:text-text hover:underline"
              >
                more
              </button>
            </p>

            {/* Video reply: the comment it answers, quoted, with a link back to the original video. */}
            {video.replyToCommentId ? (
              <div className="mt-2.5 rounded-sm border-l-2 border-accent bg-surface-2 px-3 py-2">
                <p className="text-meta font-semibold text-accent">
                  Video reply{video.replyToHandle ? ` to @${video.replyToHandle}` : ''}
                  {video.replyToContentId ? (
                    <>
                      {' · '}
                      <Link to={`/watch/${video.replyToContentId}`} className="font-medium hover:underline">
                        watch the original
                      </Link>
                    </>
                  ) : null}
                </p>
                {video.replyToText ? <p className="mt-0.5 break-words text-body-sm text-text-2">“{video.replyToText}”</p> : null}
              </div>
            ) : null}

            {/* Duet and stitch links, both ways: a duet/stitch links to its source, a source lists its duets and stitches. */}
            {(() => {
              const sourceItem = video.duetOfId ? getContentById(state, video.duetOfId) : video.stitchOfId ? getContentById(state, video.stitchOfId) : undefined
              const sourceAuthorItem = sourceItem ? getUser(state, sourceItem.authorId) : undefined
              const relatives = state.uploads.filter(
                (entry) =>
                  (entry.duetOfId === video.id || entry.stitchOfId === video.id) &&
                  !(entry.scheduledAt && new Date(entry.scheduledAt).getTime() > Date.now()),
              )
              if (!video.duetOfId && !video.stitchOfId && relatives.length === 0) return null
              return (
                <div className="mt-2 flex flex-wrap items-center gap-1.5">
                  {video.duetOfId || video.stitchOfId ? (
                    <Link
                      to={sourceItem ? contentPath(sourceItem) : '#'}
                      className="inline-flex h-8 max-w-full items-center gap-1.5 rounded-sm bg-accent-soft px-3 text-meta font-semibold text-accent hover:underline"
                    >
                      {video.duetOfId ? <Columns2 size={14} strokeWidth={1.8} aria-hidden="true" /> : <Scissors size={14} strokeWidth={1.8} aria-hidden="true" />}
                      <span className="truncate">
                        {video.duetOfId ? 'Duet' : 'Stitch'} with @{sourceAuthorItem?.handle ?? 'creator'} · view source
                      </span>
                    </Link>
                  ) : null}
                  {relatives.map((entry) => {
                    const relativeAuthor = getUser(state, entry.authorId)
                    return (
                      <Link
                        key={entry.id}
                        to={contentPath(entry)}
                        className="inline-flex h-8 max-w-full items-center gap-1.5 rounded-sm bg-surface-2 px-3 text-meta font-medium text-text-2 hover:bg-surface-3 hover:text-text"
                      >
                        {entry.duetOfId ? <Columns2 size={14} strokeWidth={1.8} aria-hidden="true" /> : <Scissors size={14} strokeWidth={1.8} aria-hidden="true" />}
                        <span className="truncate">
                          {entry.duetOfId ? 'Duet' : 'Stitch'} · @{relativeAuthor?.handle ?? 'someone'}
                        </span>
                      </Link>
                    )
                  })}
                </div>
              )
            })()}

            {/* Channel row: avatar, name, follower count, Follow pill and the reminder bell. */}
            <div className="mt-3 flex items-center gap-2.5">
              <Link to={`/u/${author.handle}`} aria-label={`${author.name} profile`} className="shrink-0 rounded-full">
                <Avatar name={author.name} src={author.avatarUrl} size={40} alt="" />
              </Link>
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-1">
                  <Link to={`/u/${author.handle}`} className="truncate text-body-strong text-text hover:underline">
                    {author.name}
                  </Link>
                  {author.verified ? (
                    <BadgeCheck size={15} strokeWidth={2} className="shrink-0 text-accent" aria-label="Verified" role="img" />
                  ) : null}
                </div>
                <p className="text-meta leading-[18px] text-text-2">
                  @{author.handle} · <span className="whitespace-nowrap">{formatCount(followers)} followers</span>
                </p>
              </div>
              {/* You cannot follow yourself, so your own uploads show no Follow pill or bell. */}
              {author.id !== me.id ? (
                <>
                  <Button
                    variant={following ? 'secondary' : 'primary'}
                    size="sm"
                    aria-pressed={following}
                    onClick={toggleFollow}
                    className="h-9 shrink-0 px-4"
                  >
                    {following ? (
                      <>
                        <Check size={14} strokeWidth={2} aria-hidden="true" />
                        Followed
                      </>
                    ) : (
                      'Follow'
                    )}
                  </Button>
                  {following ? (
                    <IconButton
                      label={notifying ? `Turn off notifications for ${author.name}` : `Turn on notifications for ${author.name}`}
                      aria-pressed={notifying}
                      onClick={toggleBell}
                      variant="tonal"
                      className="-mr-1"
                    >
                      {notifying ? (
                        <Bell size={17} strokeWidth={1.8} fill="currentColor" aria-hidden="true" />
                      ) : (
                        <BellOff size={17} strokeWidth={1.8} aria-hidden="true" />
                      )}
                    </IconButton>
                  ) : null}
                </>
              ) : null}
            </div>

            {/* Action row: YouTube capsules. Joined Like / Dislike, then Share, Save, Remix, more. */}
            <div
              className="-mx-4 mt-3.5 flex items-center gap-1 overflow-x-auto px-4 pb-0.5 no-scrollbar sm:gap-1.5 lg:mx-0 lg:px-0"
              role="group"
              aria-label="Video actions"
            >
              <div className={CAPSULE_GROUP}>
                <button
                  type="button"
                  aria-pressed={liked}
                  aria-label={liked ? `Unlike video, ${formatCount(likeCount)} likes` : `Like video, ${formatCount(likeCount)} likes`}
                  onClick={() => actions.toggleLike(video.id)}
                  className={cn(CAPSULE_HALF, 'rounded-l-sm', liked && 'text-accent hover:text-accent')}
                >
                  <ThumbsUp size={18} strokeWidth={1.8} fill={liked ? 'currentColor' : 'none'} aria-hidden="true" />
                  <span key={likeCount} className="count-roll tabular-nums" aria-live="polite">
                    {formatCount(likeCount)}
                  </span>
                </button>
                <span aria-hidden="true" className={CAPSULE_DIVIDER} />
                <button
                  type="button"
                  aria-pressed={disliked}
                  aria-label={disliked ? 'Remove dislike' : 'Dislike video'}
                  onClick={toggleDislike}
                  className={cn(CAPSULE_HALF, 'rounded-r-sm pr-3 sm:pr-3.5', disliked && 'text-accent hover:text-accent')}
                >
                  <ThumbsDown size={18} strokeWidth={1.8} fill={disliked ? 'currentColor' : 'none'} aria-hidden="true" />
                </button>
              </div>
              <button
                type="button"
                aria-haspopup="dialog"
                aria-label={`Share video, ${formatCount(shareCount)} shares`}
                onClick={() => setShareOpen(true)}
                className={CAPSULE}
              >
                <Share2 size={18} strokeWidth={1.8} aria-hidden="true" />
                <span className="tabular-nums">{formatCount(shareCount)}</span>
              </button>
              <button
                type="button"
                aria-haspopup="dialog"
                aria-pressed={saved}
                aria-label={saved ? 'Save video to a shelf, saved now' : 'Save video to a shelf'}
                onClick={() => setShelfOpen(true)}
                className={cn(CAPSULE, saved && 'text-accent hover:text-accent')}
              >
                <Bookmark size={18} strokeWidth={1.8} fill={saved ? 'currentColor' : 'none'} aria-hidden="true" />
                <span>{saved ? 'Saved' : 'Save'}</span>
              </button>
              <button
                type="button"
                aria-haspopup="dialog"
                aria-label="Remix this video"
                onClick={() => setRemixOpen(true)}
                className={cn(CAPSULE, 'px-2.5 sm:px-3')}
              >
                <Music2 size={18} strokeWidth={1.8} aria-hidden="true" />
                <span className="hidden min-[420px]:inline">Remix</span>
              </button>
              <button
                type="button"
                aria-haspopup="dialog"
                aria-label="More actions"
                onClick={() => setMoreOpen(true)}
                className={cn(CAPSULE, 'px-2.5 sm:px-3')}
              >
                <MoreHorizontal size={20} strokeWidth={1.8} aria-hidden="true" />
              </button>
            </div>

            {/* Comments preview card: count, sort, composer entry and the top comments. */}
            <section aria-labelledby="watch-comments-heading" className="comments-surface mt-2 border-y border-line">
              <div className="flex items-center justify-between gap-3 px-4 pb-1 pt-2.5">
                <h2 id="watch-comments-heading" className="flex items-baseline gap-1.5 text-body font-semibold text-text">
                  Comments
                  <span className="text-meta font-normal tabular-nums text-text-2" aria-live="polite">
                    {commentCount}
                  </span>
                </h2>
                <CommentSortCapsule value={previewSort} onChange={setPreviewSort} />
              </div>

              <div className="flex items-center gap-2.5 px-4 py-2.5">
                <Avatar name={me.name} src={me.avatarUrl} size={32} alt="" />
                <button
                  type="button"
                  aria-haspopup="dialog"
                  aria-label="Add a comment"
                  onClick={() => {
                    setAnchorComment(null)
                    setCommentsOpen(true)
                  }}
                  className="h-10 min-w-0 flex-1 truncate rounded-[8px] border border-line bg-transparent px-3 text-left text-body text-text-3 transition-colors duration-[150ms] hover:bg-surface-2 hover:text-text-2"
                >
                  Comment…
                </button>
              </div>

              {previewComments.length === 0 ? (
                <p className="border-t border-line px-4 py-3 text-body-sm text-text-2">
                  No comments yet. Start the conversation.
                </p>
              ) : (
                <ul className="border-t border-line">
                  {previewComments.map((comment) => {
                    const commentAuthor = getUser(state, comment.authorId)
                    if (!commentAuthor) return null
                    const replies = threadComments.filter((entry) => entry.parentId === comment.id).length
                    const likes = likeTotal(comment)
                    return (
                      <li key={comment.id} className="border-b border-line last:border-b-0">
                        <button
                          type="button"
                          onClick={() => openComment(comment.id)}
                          className="flex w-full items-start gap-2.5 px-4 py-2.5 text-left transition-colors duration-[150ms] hover:bg-surface-2"
                        >
                          <Avatar name={commentAuthor.name} src={commentAuthor.avatarUrl} size={32} alt="" />
                          <span className="min-w-0 flex-1">
                            <span className="flex flex-wrap items-center gap-x-1.5 text-[13px] leading-[18px] text-meta text-text-2">
                              <span className="font-semibold text-text">{commentAuthor.name}</span>
                              {comment.authorId === video.authorId ? (
                                <span className="rounded-xs bg-accent-soft px-1 py-px text-[10px] font-semibold uppercase leading-3 tracking-wide text-accent">
                                  Creator
                                </span>
                              ) : null}
                              <span aria-hidden="true">·</span>
                              <span>{relativeTime(comment.createdAt)}</span>
                              {comment.pinned ? (
                                <>
                                  <span aria-hidden="true">·</span>
                                  <span>Pinned</span>
                                </>
                              ) : null}
                            </span>
                            <span className="mt-0.5 line-clamp-3 block whitespace-pre-wrap break-words text-body leading-5 text-text">
                              {comment.text}
                            </span>
                            <span className="mt-1 flex flex-wrap items-center gap-x-2 text-meta text-text-2">
                              {likes > 0 ? (
                                <span className="tabular-nums">
                                  {formatCount(likes)} {likes === 1 ? 'like' : 'likes'}
                                </span>
                              ) : null}
                              {replies > 0 ? (
                                <span className="tabular-nums">
                                  {replies} {replies === 1 ? 'reply' : 'replies'}
                                </span>
                              ) : null}
                              <span className="ml-auto inline-flex items-center gap-0.5 font-medium text-accent">
                                Open thread
                                <ChevronRight size={14} strokeWidth={2} aria-hidden="true" />
                              </span>
                            </span>
                          </span>
                        </button>
                      </li>
                    )
                  })}
                </ul>
              )}

              {commentCount > 0 ? (
                <button
                  type="button"
                  aria-haspopup="dialog"
                  onClick={() => {
                    setAnchorComment(null)
                    setCommentsOpen(true)
                  }}
                  className="flex w-full items-center justify-between gap-2 border-t border-line px-4 py-2.5 text-left text-body-sm font-semibold text-accent transition-colors duration-[150ms] hover:bg-surface-2"
                >
                  View all {commentCount} {commentCount === 1 ? 'comment' : 'comments'}
                  <ChevronRight size={16} strokeWidth={2} aria-hidden="true" />
                </button>
              ) : null}
            </section>
          </div>
        </div>

        <aside aria-label={inPlaylist && playlist ? `Playlist ${playlist.title}` : 'Up next'} className="min-w-0 px-4 pb-2 lg:px-0">
          <div className="flex items-end justify-between gap-3 pb-2">
            <div className="min-w-0">
              <h2 className="truncate text-title-3 text-text">{queueTitle}</h2>
              <p className="mt-0.5 truncate text-meta text-text-3">{queueHint}</p>
            </div>
            <div className="flex shrink-0 items-center gap-2 pb-0.5">
              <span className="text-meta text-text-2">Autoplay</span>
              <Switch
                checked={state.settings.autoplay}
                onChange={(next) => {
                  actions.updateSettings({ autoplay: next })
                  toast.show(next ? 'Autoplay on' : 'Autoplay off', { durationMs: 1400 })
                }}
                label="Autoplay next"
              />
            </div>
          </div>
          {inPlaylist && playlist ? (
            <Link
              to={`/playlists/${playlist.id}`}
              className="mb-2 inline-flex items-center gap-1.5 text-meta font-medium text-accent hover:underline"
            >
              <ListVideo size={15} strokeWidth={1.8} aria-hidden="true" />
              Open {playlist.title}
            </Link>
          ) : null}
          {inPlaylist && isLastInPlaylist ? (
            <div className="rounded-md border border-line bg-surface px-4 py-3">
              <p className="text-body-sm font-medium text-text">End of playlist</p>
              <p className="mt-0.5 text-meta text-text-2">That was the last video in {playlist?.title}.</p>
              <Link
                to={`/playlists/${playlist?.id}`}
                className="mt-2 inline-flex rounded-sm text-meta font-semibold text-accent hover:underline"
              >
                Back to playlist
              </Link>
            </div>
          ) : (
            <ul className="flex flex-col gap-2">
              {upNext.map((item) => (
                <UpNextCard key={item.id} video={item} listId={inPlaylist && playlist ? playlist.id : undefined} />
              ))}
            </ul>
          )}
        </aside>
      </div>

      <SaveToShelfSheet item={video} open={shelfOpen} onClose={() => setShelfOpen(false)} />
      <AddToPlaylistSheet item={video} open={playlistOpen} onClose={() => setPlaylistOpen(false)} />
      {commentsOpen ? (
        <Suspense fallback={null}>
          <CommentsSheet
            open
            onClose={() => {
              setCommentsOpen(false)
              setAnchorComment(null)
            }}
            item={video}
            authorName={author.name}
            initialCommentId={anchorComment}
          />
        </Suspense>
      ) : null}
      <ShareSheet item={video} open={shareOpen} onClose={() => setShareOpen(false)} />

      {/* "more": the full description in a sheet, like the YouTube description panel. */}
      <Sheet
        open={descriptionOpen}
        onClose={() => setDescriptionOpen(false)}
        title={video.title ?? 'Description'}
        description={`${formatCount(viewCount)} views · ${formatDate(video.createdAt)}`}
      >
        <div className="flex flex-col gap-3 pt-1">
          <p className="whitespace-pre-line break-words text-body-sm text-text">
            <HashtagText text={video.caption} />
          </p>
          <SoundCredit soundId={video.soundId} authorId={video.authorId} />
          <p className="text-meta text-text-2">
            {formatCount(likeCount)} likes · {formatCount(commentCount)} comments · {formatCount(shareCount)} shares
          </p>
          <p className="text-meta text-text-3">
            Posted {formatDate(video.createdAt)} by @{author.handle}
          </p>
        </div>
      </Sheet>

      {/* Remix: open Create with this sound already chosen. */}
      <Sheet open={remixOpen} onClose={() => setRemixOpen(false)} title="Remix this video" description={`@${author.handle}`}>
        <div className="flex flex-col gap-3 pt-1">
          <p className="text-body-sm text-text-2">
            Make your own clip with the same sound. It opens in Create with{' '}
            {sound ? `"${sound.title}"` : 'the original audio'} already chosen.
          </p>
          <SoundCredit soundId={video.soundId} authorId={video.authorId} />
          <div className="flex flex-wrap gap-2 pt-1">
            <ButtonLink to={remixPath('short')} onClick={() => setRemixOpen(false)}>
              Make a Short
            </ButtonLink>
            <ButtonLink to={remixPath('video')} variant="secondary" onClick={() => setRemixOpen(false)}>
              Make a video
            </ButtonLink>
          </div>
        </div>
      </Sheet>

      {/* "..." menu: every row does something real. */}
      <Sheet open={moreOpen} onClose={() => setMoreOpen(false)} title="Video options" description={video.title ?? undefined}>
        <div role="menu" aria-label="Video options" className="flex flex-col pb-1">
          <button type="button" role="menuitem" onClick={toggleNotInterested} className={SHEET_ROW}>
            <Flag size={18} strokeWidth={1.8} aria-hidden="true" />
            {notInterested ? 'Undo "Not interested"' : 'Not interested'}
          </button>
          <button type="button" role="menuitem" onClick={() => void copyVideoLink()} className={SHEET_ROW}>
            <Link2 size={18} strokeWidth={1.8} aria-hidden="true" />
            Copy link
          </button>
          <button
            type="button"
            role="menuitem"
            onClick={() => {
              setMoreOpen(false)
              navigate(`/upload?duet=${video.id}`)
            }}
            className={SHEET_ROW}
          >
            <Columns2 size={18} strokeWidth={1.8} aria-hidden="true" />
            Duet with this video
          </button>
          <button
            type="button"
            role="menuitem"
            onClick={() => {
              setMoreOpen(false)
              navigate(`/upload?stitch=${video.id}&s=0&e=${Math.max(2, Math.min(5, Math.round(video.durationSec ?? 5)))}`)
            }}
            className={SHEET_ROW}
          >
            <Scissors size={18} strokeWidth={1.8} aria-hidden="true" />
            Stitch this video
          </button>
          <button
            type="button"
            role="menuitem"
            onClick={() => {
              setMoreOpen(false)
              setPlaylistOpen(true)
            }}
            className={SHEET_ROW}
          >
            <ListPlus size={18} strokeWidth={1.8} aria-hidden="true" />
            Save to playlist
          </button>
          <Link to={`/u/${author.handle}`} onClick={() => setMoreOpen(false)} role="menuitem" className={SHEET_ROW}>
            <BadgeCheck size={18} strokeWidth={1.8} aria-hidden="true" />
            Open channel
          </Link>
          <button type="button" role="menuitem" onClick={reportVideo} className={SHEET_ROW}>
            <Flag size={18} strokeWidth={1.8} aria-hidden="true" />
            Report video
          </button>
        </div>
      </Sheet>
    </div>
  )
}
