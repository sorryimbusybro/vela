import { BadgeCheck, Bookmark, CirclePlay, Heart, Share2 } from 'lucide-react'
import { useCallback, useMemo, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router'
import { Avatar } from '../../components/ui/Avatar'
import { Button, ButtonLink } from '../../components/ui/Button'
import { EmptyState } from '../../components/ui/EmptyState'
import { HashtagText } from '../../components/ui/HashtagText'
import { SoundCredit } from '../../components/ui/SoundCredit'
import { Switch } from '../../components/ui/Switch'
import { useToast } from '../../components/ui/Toast'
import { usePageTitle } from '../../hooks/usePageTitle'
import { cn } from '../../lib/cn'
import { formatCount, formatDate, formatDuration } from '../../lib/format'
import { rankVideos, seedLikeCount, seedViewCount } from '../../lib/rank'
import { actions, useAppState } from '../../store/appStore'
import { getAllContent, getUser, isFollowing, isLiked, isSaved } from '../../store/selectors'
import type { ContentItem } from '../../types/models'
import { SaveToShelfSheet } from '../library/SaveToShelfSheet'
import { VideoPlayer } from './VideoPlayer'

function actionClass(active: boolean): string {
  return cn(
    'inline-flex h-10 items-center gap-2 rounded-full border border-line bg-surface-2 px-4 text-body-sm font-medium text-text transition-[color,background-color,transform] duration-[120ms] ease-out hover:bg-surface-3 active:scale-[0.97]',
    active && 'border-accent/40 bg-accent-soft text-accent hover:bg-accent-soft',
  )
}

function UpNextCard({ video }: { video: ContentItem }) {
  const state = useAppState()
  const author = getUser(state, video.authorId)
  const media = video.media[0]
  if (!author || !media) return null
  return (
    <li>
      <Link to={`/watch/${video.id}`} className="group -mx-1.5 flex gap-3 rounded-lg p-1.5 transition-colors duration-[120ms] hover:bg-surface-2">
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
            {formatCount(seedViewCount(video.id))} views · {formatDate(video.createdAt)}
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
  const toast = useToast()
  const [shelfOpen, setShelfOpen] = useState(false)
  const videos = useMemo(() => getAllContent(state).filter((item) => item.kind === 'video'), [state])
  const video = videos.find((item) => item.id === id)
  const upNext = useMemo(() => rankVideos(videos.filter((item) => item.id !== id), { mood: null }), [videos, id])
  const playNext = useCallback((nextId: string) => navigate(`/watch/${nextId}`), [navigate])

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

  const share = async () => {
    const url = `${window.location.origin}${import.meta.env.BASE_URL}watch/${video.id}`
    try {
      if (navigator.share) {
        await navigator.share({ title: video.title ?? 'Vela video', text: video.caption, url })
        return
      }
      await navigator.clipboard.writeText(url)
      toast.show('Link copied', { tone: 'success' })
    } catch {
      // The share sheet was dismissed. Nothing to do.
    }
  }

  return (
    <div className="mx-auto w-full max-w-[1280px] pb-10 md:px-6 md:py-6 xl:px-8">
      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_340px] xl:grid-cols-[minmax(0,1fr)_380px]">
        <div className="min-w-0">
          <VideoPlayer key={video.id} video={video} nextVideo={upNext[0]} onPlayNext={playNext} />

          <div className="px-4 pt-3 md:px-0 md:pt-4">
            <h1 className="text-title-2 text-text md:text-title-1">{video.title ?? video.caption}</h1>
            <p className="mt-1 text-meta text-text-2">
              {formatCount(seedViewCount(video.id))} views · <time dateTime={video.createdAt}>{formatDate(video.createdAt)}</time>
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
                aria-label={saved ? 'Save video to a shelf, saved now' : 'Save video to a shelf'}
                onClick={() => setShelfOpen(true)}
                className={actionClass(saved)}
              >
                <Bookmark size={18} strokeWidth={1.75} fill={saved ? 'currentColor' : 'none'} aria-hidden="true" />
                {saved ? 'Saved' : 'Save'}
              </button>
              <button type="button" aria-label="Share video" onClick={share} className={actionClass(false)}>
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

        <aside aria-label="Up next" className="px-4 md:px-0">
          <div className="flex items-center justify-between gap-3 pb-2">
            <h2 className="text-title-3 text-text">Up next</h2>
            <div className="flex items-center gap-2">
              <span className="text-meta text-text-2">Autoplay next</span>
              <Switch
                checked={state.settings.autoplay}
                onChange={(next) => actions.updateSettings({ autoplay: next })}
                label="Autoplay next"
              />
            </div>
          </div>
          <ul className="flex flex-col gap-2">
            {upNext.map((item) => (
              <UpNextCard key={item.id} video={item} />
            ))}
          </ul>
        </aside>
      </div>
      <SaveToShelfSheet item={video} open={shelfOpen} onClose={() => setShelfOpen(false)} />
    </div>
  )
}
