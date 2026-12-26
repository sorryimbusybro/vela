import { BadgeCheck, Bookmark, CirclePlay, Heart, ListPlus, ListVideo, MessageCircle, Share2 } from 'lucide-react'
import { useCallback, useEffect, useMemo, useState } from 'react'
import { Link, useNavigate, useParams, useSearchParams } from 'react-router'
import { Avatar } from '../../components/ui/Avatar'
import { Button, ButtonLink } from '../../components/ui/Button'
import { EmptyState } from '../../components/ui/EmptyState'
import { HashtagText } from '../../components/ui/HashtagText'
import { SoundCredit } from '../../components/ui/SoundCredit'
import { Switch } from '../../components/ui/Switch'
import { TimeLimitBlock } from '../../components/ui/TimeLimitBlock'
import { usePageTitle } from '../../hooks/usePageTitle'
import { cn } from '../../lib/cn'
import { formatCount, formatDate, formatDuration } from '../../lib/format'
import { rankVideos, seedLikeCount } from '../../lib/rank'
import { hasShape } from '../../lib/shapes'
import { timeBudgetLeftMinutes } from '../../lib/time'
import { actions, useAppState } from '../../store/appStore'
import {
  getAllContent,
  getCommentsFor,
  getPlaylistById,
  getPlaylistItems,
  getUser,
  getViewCount,
  isFollowing,
  isLiked,
  isSaved,
} from '../../store/selectors'
import type { ContentItem } from '../../types/models'
import { CommentsSheet } from '../home/CommentsSheet'
import { ShareSheet } from '../home/ShareSheet'
import { SaveToShelfSheet } from '../library/SaveToShelfSheet'
import { AddToPlaylistSheet } from '../playlists/AddToPlaylistSheet'
import { VideoPlayer } from './VideoPlayer'

function actionClass(active: boolean): string {
  return cn(
    'inline-flex h-10 items-center gap-2 rounded-full border border-line bg-surface-2 px-4 text-body-sm font-medium text-text transition-[color,background-color,transform] duration-[120ms] ease-out hover:bg-surface-3 active:scale-[0.97]',
    active && 'border-accent/40 bg-accent-soft text-accent hover:bg-accent-soft',
  )
}

function UpNextCard({ video, listId }: { video: ContentItem; listId?: string }) {
  const state = useAppState()
  const author = getUser(state, video.authorId)
  const media = video.media[0]
  if (!author || !media) return null
  const to = listId ? `/watch/${video.id}?list=${listId}` : `/watch/${video.id}`
  return (
    <li>
      <Link to={to} className="group -mx-1.5 flex gap-3 rounded-lg p-1.5 transition-colors duration-[120ms] hover:bg-surface-2">
        <div className="relative aspect-video w-[148px] shrink-0 overflow-hidden rounded-md bg-surface-2">
          <img src={media.posterUrl ?? media.url} alt={media.alt} loading="lazy" decoding="async" className="size-full object-cover" />
          {video.durationSec ? (
            <span className="absolute bottom-1 right-1 rounded-xs bg-scrim-strong px-1.5 py-0.5 text-micro tabular-nums text-on-accent">
              {formatDuration(video.durationSec)}
            </span>
          ) : null}
        </div>
        <div className="min-w-0 flex-1">
          <p className="line-clamp-2 text-body-sm font-semibold text-text group-hover:text-accent">{video.title ?? video.caption}</p>
          <p className="mt-1 truncate text-meta text-text-2">{author.name}</p>
          <p className="truncate text-meta text-text-2">
            {formatCount(getViewCount(state, video.id))} views · {formatDate(video.createdAt)}
          </p>
        </div>
      </Link>
    </li>
  )
}

export function WatchPage() {
  usePageTitle('Watch')
  const { id = '' } = useParams()
  const navigate = useNavigate()
  const state = useAppState()
  const [shelfOpen, setShelfOpen] = useState(false)
  const [playlistOpen, setPlaylistOpen] = useState(false)
  const [shareOpen, setShareOpen] = useState(false)
  const [commentsOpen, setCommentsOpen] = useState(false)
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
  const saved = isSaved(state, video.id)
  const following = isFollowing(state, author.id)
  const likeCount = seedLikeCount(video.id) + (liked ? 1 : 0)
  const commentCount = getCommentsFor(state, video.threadId).length
  const viewCount = getViewCount(state, video.id)
  const share = () => setShareOpen(true)
  const inPlaylistCount = playlist ? playlist.itemIds.length : 0
  const positionInPlaylist = inPlaylist ? playlistVideos.findIndex((item) => item.id === id) + 1 : 0
  const isLastInPlaylist = inPlaylist && queue.length === 0

  return (
    <div className="mx-auto w-full max-w-[1280px] pb-10 md:px-6 md:py-6 xl:px-8">
      <div className="grid grid-cols-[minmax(0,1fr)] gap-6 lg:grid-cols-[minmax(0,1fr)_340px] xl:grid-cols-[minmax(0,1fr)_380px]">
        <div className="min-w-0">
          {spent ? (
            <div className="flex aspect-video w-full items-center justify-center border-b border-line bg-surface md:rounded-md md:border">
              <TimeLimitBlock />
            </div>
          ) : (
            <VideoPlayer key={video.id} video={video} nextVideo={upNext[0]} onPlayNext={playNext} />
          )}

          {near && !spent ? (
            <p role="status" className="px-4 pt-2 text-meta text-accent md:px-0">
              {leftMinutes} {leftMinutes === 1 ? 'minute' : 'minutes'} left on your daily limit today.
            </p>
          ) : null}

          <div className="px-4 pt-3 md:px-0 md:pt-4">
            {inPlaylist && playlist ? (
              <Link
                to={`/playlists/${playlist.id}`}
                className="mb-1.5 inline-flex items-center gap-1.5 rounded-sm text-meta font-medium text-accent hover:underline"
              >
                <ListVideo size={15} strokeWidth={1.75} aria-hidden="true" />
                Playing from {playlist.title} · {positionInPlaylist} of {inPlaylistCount}
              </Link>
            ) : null}
            <h1 className="text-title-2 text-text md:text-title-1">{video.title ?? video.caption}</h1>
            <p className="mt-1 text-meta text-text-2">
              {formatCount(viewCount)} views · <time dateTime={video.createdAt}>{formatDate(video.createdAt)}</time>
            </p>

            <div className="mt-4 flex flex-wrap items-center gap-3">
              <Link to={`/u/${author.handle}`} aria-label={`${author.name} profile`} className="rounded-full">
                <Avatar name={author.name} src={author.avatarUrl} size={48} alt="" />
              </Link>
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-1">
                  <Link to={`/u/${author.handle}`} className="truncate text-body-strong text-text hover:underline">
                    {author.name}
                  </Link>
                  {author.verified ? <BadgeCheck size={16} strokeWidth={2} className="shrink-0 text-accent" aria-label="Verified" role="img" /> : null}
                </div>
                <p className="truncate text-meta text-text-2">
                  @{author.handle} · {formatCount(author.followerCount)} followers
                </p>
              </div>
              <Button
                variant={following ? 'secondary' : 'primary'}
                size="sm"
                aria-pressed={following}
                onClick={() => actions.toggleFollow(author.id)}
                className="h-9 px-4"
              >
                {following ? 'Following' : 'Subscribe'}
              </Button>
            </div>

            <div className="mt-3 flex flex-wrap items-center gap-2">
              <button
                type="button"
                aria-pressed={liked}
                aria-label={liked ? `Unlike video, ${formatCount(likeCount)} likes` : `Like video, ${formatCount(likeCount)} likes`}
                onClick={() => actions.toggleLike(video.id)}
                className={actionClass(liked)}
              >
                <Heart size={18} strokeWidth={1.75} fill={liked ? 'currentColor' : 'none'} aria-hidden="true" />
                <span className="tabular-nums" aria-live="polite">
                  {formatCount(likeCount)}
                </span>
              </button>
              <button
                type="button"
                aria-haspopup="dialog"
                aria-label={`Comments on video, ${commentCount} comments`}
                onClick={() => setCommentsOpen(true)}
                className={actionClass(false)}
              >
                <MessageCircle size={18} strokeWidth={1.75} aria-hidden="true" />
                <span className="tabular-nums" aria-live="polite">
                  {formatCount(commentCount)}
                </span>
                <span className="sr-only">comments</span>
              </button>
              <button
                type="button"
                aria-haspopup="dialog"
                aria-label={saved ? 'Save video to a shelf, saved now' : 'Save video to a shelf'}
                onClick={() => setShelfOpen(true)}
                className={actionClass(saved)}
              >
                <Bookmark size={18} strokeWidth={1.75} fill={saved ? 'currentColor' : 'none'} aria-hidden="true" />
                {saved ? 'Saved' : 'Save'}
              </button>
              <button
                type="button"
                aria-haspopup="dialog"
                aria-label="Add video to a playlist"
                onClick={() => setPlaylistOpen(true)}
                className={actionClass(false)}
              >
                <ListPlus size={18} strokeWidth={1.75} aria-hidden="true" />
                Playlist
              </button>
              <button type="button" aria-haspopup="dialog" aria-label="Share video" onClick={share} className={actionClass(false)}>
                <Share2 size={18} strokeWidth={1.75} aria-hidden="true" />
                Share
              </button>
            </div>

            <p className="mt-4 whitespace-pre-line break-words text-body-sm text-text">
              <HashtagText text={video.caption} />
            </p>
            <SoundCredit soundId={video.soundId} authorId={video.authorId} className="mt-3" />
          </div>
        </div>

        <aside aria-label={inPlaylist && playlist ? `Playlist ${playlist.title}` : 'Up next'} className="min-w-0 px-4 md:px-0">
          <div className="flex items-center justify-between gap-3 pb-2">
            <h2 className="min-w-0 truncate text-title-3 text-text">
              {inPlaylist && playlist ? `Next in ${playlist.title}` : 'Up next'}
            </h2>
            <div className="flex shrink-0 items-center gap-2">
              <span className="text-meta text-text-2">Autoplay next</span>
              <Switch
                checked={state.settings.autoplay}
                onChange={(next) => actions.updateSettings({ autoplay: next })}
                label="Autoplay next"
              />
            </div>
          </div>
          {inPlaylist && playlist ? (
            <Link
              to={`/playlists/${playlist.id}`}
              className="mb-2 inline-flex items-center gap-1.5 text-meta font-medium text-accent hover:underline"
            >
              <ListVideo size={15} strokeWidth={1.75} aria-hidden="true" />
              Open {playlist.title}
            </Link>
          ) : null}
          {inPlaylist && isLastInPlaylist ? (
            <div className="rounded-md border border-line bg-surface px-4 py-4">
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
      <CommentsSheet
        open={commentsOpen}
        onClose={() => {
          setCommentsOpen(false)
          setAnchorComment(null)
        }}
        item={video}
        authorName={author.name}
        initialCommentId={anchorComment}
      />
      <ShareSheet item={video} open={shareOpen} onClose={() => setShareOpen(false)} />
    </div>
  )
}
