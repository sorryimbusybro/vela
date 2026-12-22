import { BadgeCheck, Bookmark, Heart, MessageCircle, Music, Play, Share2 } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router'
import { Avatar } from '../../components/ui/Avatar'
import { HashtagText } from '../../components/ui/HashtagText'
import { useToast } from '../../components/ui/Toast'
import { SOUNDS_BY_ID } from '../../data/seed/sounds'
import { cn } from '../../lib/cn'
import { formatCount, relativeTime } from '../../lib/format'
import { seedLikeCount } from '../../lib/rank'
import { actions, useAppState } from '../../store/appStore'
import { getCommentsFor, getUser, isLiked, isSaved } from '../../store/selectors'
import type { ContentItem, WatchProgress } from '../../types/models'
import { CommentsSheet } from '../home/CommentsSheet'
import { SaveToShelfSheet } from '../library/SaveToShelfSheet'

interface ShortItemProps {
  short: ContentItem
  active: boolean
  near: boolean
  muted: boolean
  getSaved: (id: string) => WatchProgress | undefined
  onBlocked: () => void
}

function ShortItem({ short, active, near, muted, getSaved, onBlocked }: ShortItemProps) {
  const state = useAppState()
  const toast = useToast()
  const author = getUser(state, short.authorId)
  const media = short.media[0]
  const videoRef = useRef<HTMLVideoElement>(null)
  const completedRef = useRef(false)
  const mutedRef = useRef(muted)
  mutedRef.current = muted
  const settingsRef = useRef(state.settings)
  settingsRef.current = state.settings
  const dataSaver = state.settings.dataSaver
  const [paused, setPaused] = useState(true)
  const [progress, setProgress] = useState(0)
  const [commentsOpen, setCommentsOpen] = useState(false)
  const [shelfOpen, setShelfOpen] = useState(false)

  const liked = isLiked(state, short.id)
  const saved = isSaved(state, short.id)
  const comments = getCommentsFor(state, short.threadId)
  const likeCount = seedLikeCount(short.id) + (liked ? 1 : 0)
  const sound = short.soundId ? SOUNDS_BY_ID[short.soundId] : undefined

  // Keep the mute choice in sync on every video, including ones that mount later.
  useEffect(() => {
    if (videoRef.current) videoRef.current.muted = muted
  }, [muted, near])

  // Play only the active short. Save progress and pause when it leaves the screen.
  useEffect(() => {
    const video = videoRef.current
    if (!video) return
    if (!active) {
      video.pause()
      setPaused(false)
      return
    }
    const savedEntry = getSaved(short.id)
    completedRef.current = savedEntry?.completed ?? false
    const applyResume = () => {
      if (savedEntry && !savedEntry.completed && savedEntry.positionSec > 1.5) {
        const total = Number.isFinite(video.duration) && video.duration > 0 ? video.duration : savedEntry.durationSec
        if (!total || savedEntry.positionSec < total - 1.5) {
          try {
            video.currentTime = savedEntry.positionSec
          } catch {
            // Some browsers refuse a seek before the first frame is ready. Ignore.
          }
        }
      }
      video.muted = mutedRef.current
      video.playbackRate = Math.min(2, Math.max(0.5, Number(settingsRef.current.defaultSpeed) || 1))
      if (!settingsRef.current.autoplay) {
        // Autoplay is off in Settings > Playback: stay paused until Play.
        setPaused(true)
        return
      }
      video.play().then(() => setPaused(false)).catch(() => {
        // Unmuted autoplay can be blocked by the browser. Fall back to muted play.
        if (!video.muted) {
          video.muted = true
          onBlocked()
          video.play().then(() => setPaused(false)).catch(() => setPaused(true))
        } else {
          setPaused(true)
        }
      })
    }
    if (video.readyState >= 1) applyResume()
    else video.addEventListener('loadedmetadata', applyResume, { once: true })

    const save = () => {
      const total = video.duration
      if (Number.isFinite(total) && total > 0 && video.currentTime > 0.1) {
        actions.setWatchProgress(short.id, video.currentTime, total, completedRef.current || video.currentTime >= total - 0.4)
      }
    }
    const timer = window.setInterval(save, 1000)
    return () => {
      window.clearInterval(timer)
      save()
      video.removeEventListener('loadedmetadata', applyResume)
      video.pause()
    }
  }, [active, short.id, getSaved, onBlocked])

  if (!author || !media) return null

  const togglePlay = () => {
    const video = videoRef.current
    if (!video) return
    if (video.paused) {
      if (video.ended || (Number.isFinite(video.duration) && video.currentTime >= video.duration - 0.05 && video.paused)) {
        // A looped clip restarts by itself. If it sits at the very end, nudge it.
        video.currentTime = 0
      }
      video.play().then(() => setPaused(false)).catch(() => {
        if (!video.muted) {
          video.muted = true
          onBlocked()
          video.play().then(() => setPaused(false)).catch(() => setPaused(true))
        } else {
          setPaused(true)
        }
      })
    } else {
      video.pause()
      setPaused(true)
    }
  }

  const share = async () => {
    const url = `${window.location.origin}${import.meta.env.BASE_URL}shorts/${short.id}`
    try {
      if (navigator.share) {
        await navigator.share({ title: `Short by ${author.name}`, text: short.caption, url })
        return
      }
      await navigator.clipboard.writeText(url)
      toast.show('Link copied', { tone: 'success' })
    } catch {
      // The share sheet was dismissed. Nothing to do.
    }
  }

  return (
    <section
      aria-label={`Short by ${author.name}`}
      aria-roledescription="short"
      className="relative h-full w-full shrink-0 snap-start snap-always overflow-hidden bg-bg"
    >
      <video
        ref={videoRef}
        src={near || active ? media.url : undefined}
        poster={media.posterUrl}
        muted={muted}
        loop
        playsInline
        preload={active ? (dataSaver ? 'metadata' : 'auto') : near ? 'metadata' : 'none'}
        aria-hidden="true"
        tabIndex={-1}
        onLoadedData={() => {
          if (videoRef.current && Number.isFinite(videoRef.current.duration)) {
            videoRef.current.muted = mutedRef.current
            videoRef.current.playbackRate = Math.min(2, Math.max(0.5, Number(settingsRef.current.defaultSpeed) || 1))
          }
        }}
        onTimeUpdate={(event) => {
          const video = event.currentTarget
          if (!Number.isFinite(video.duration) || video.duration <= 0) return
          setProgress((video.currentTime / video.duration) * 100)
          if (video.currentTime >= video.duration - 0.4) completedRef.current = true
        }}
        onPlay={() => setPaused(false)}
        onPause={() => {
          if (active) setPaused(true)
        }}
        className="absolute inset-0 size-full object-cover"
      />

      {active ? (
        <>
          <button
            type="button"
            onClick={togglePlay}
            aria-label={paused ? `Play short by ${author.name}` : `Pause short by ${author.name}`}
            className="absolute inset-0 z-0 cursor-pointer"
          >
            <span className="sr-only">{paused ? 'Play' : 'Pause'}</span>
          </button>

          {paused ? (
            <span
              aria-hidden="true"
              className="pointer-events-none absolute left-1/2 top-1/2 z-10 grid size-16 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full bg-scrim-strong/80 text-on-accent"
            >
              <Play size={30} fill="currentColor" className="translate-x-0.5" />
            </span>
          ) : null}

          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 bottom-0 z-10 h-64 bg-gradient-to-t from-scrim-strong via-scrim-strong/60 to-transparent"
          />

          <div className="absolute bottom-[calc(env(safe-area-inset-bottom)+64px)] right-2 z-20 flex flex-col items-center gap-3.5 md:bottom-20">
            <button
              type="button"
              aria-pressed={liked}
              aria-label={liked ? `Unlike short by ${author.name}, ${formatCount(likeCount)} likes` : `Like short by ${author.name}, ${formatCount(likeCount)} likes`}
              onClick={() => actions.toggleLike(short.id)}
              className="flex flex-col items-center gap-1 rounded-lg text-on-accent"
            >
              <span
                className={cn(
                  'grid size-11 place-items-center rounded-full bg-scrim-strong/70 transition-[background-color,transform,color] duration-[120ms] hover:bg-scrim-strong active:scale-95',
                  liked && 'text-accent',
                )}
              >
                <Heart size={24} strokeWidth={1.75} fill={liked ? 'currentColor' : 'none'} aria-hidden="true" />
              </span>
              <span className="text-meta font-medium tabular-nums" aria-live="polite">
                {formatCount(likeCount)}
              </span>
            </button>

            <button
              type="button"
              aria-label={`Comment on short by ${author.name}, ${comments.length} comments`}
              onClick={() => setCommentsOpen(true)}
              className="flex flex-col items-center gap-1 rounded-lg text-on-accent"
            >
              <span className="grid size-11 place-items-center rounded-full bg-scrim-strong/70 transition-[background-color,transform] duration-[120ms] hover:bg-scrim-strong active:scale-95">
                <MessageCircle size={24} strokeWidth={1.75} aria-hidden="true" />
              </span>
              <span className="text-meta font-medium tabular-nums">{formatCount(comments.length)}</span>
            </button>

            <button
              type="button"
              aria-haspopup="dialog"
              aria-label={saved ? `Save short by ${author.name} to a shelf, saved now` : `Save short by ${author.name} to a shelf`}
              onClick={() => setShelfOpen(true)}
              className="flex flex-col items-center gap-1 rounded-lg text-on-accent"
            >
              <span
                className={cn(
                  'grid size-11 place-items-center rounded-full bg-scrim-strong/70 transition-[background-color,transform,color] duration-[120ms] hover:bg-scrim-strong active:scale-95',
                  saved && 'text-accent',
                )}
              >
                <Bookmark size={24} strokeWidth={1.75} fill={saved ? 'currentColor' : 'none'} aria-hidden="true" />
              </span>
              <span className="text-meta font-medium">{saved ? 'Saved' : 'Save'}</span>
            </button>

            <button
              type="button"
              aria-label={`Share short by ${author.name}`}
              onClick={share}
              className="flex flex-col items-center gap-1 rounded-lg text-on-accent"
            >
              <span className="grid size-11 place-items-center rounded-full bg-scrim-strong/70 transition-[background-color,transform] duration-[120ms] hover:bg-scrim-strong active:scale-95">
                <Share2 size={24} strokeWidth={1.75} aria-hidden="true" />
              </span>
              <span className="text-meta font-medium">Share</span>
            </button>
          </div>

          <div className="pointer-events-none absolute inset-x-0 bottom-0 z-10 px-4 pb-[calc(env(safe-area-inset-bottom)+18px)] pr-[76px] text-on-accent">
            <div className="pointer-events-auto">
              <div className="flex items-center gap-2">
                <Link to={`/u/${author.handle}`} aria-label={`${author.name} profile`} className="rounded-full">
                  <Avatar name={author.name} src={author.avatarUrl} size={36} alt="" />
                </Link>
                <Link to={`/u/${author.handle}`} className="truncate text-body-strong text-on-accent hover:underline">
                  @{author.handle}
                </Link>
                {author.verified ? <BadgeCheck size={16} strokeWidth={2} className="shrink-0 text-on-accent" aria-label="Verified" role="img" /> : null}
                <span className="shrink-0 text-meta text-on-accent/75">{relativeTime(short.createdAt)}</span>
              </div>
              <p className="mt-2 break-words text-body-sm text-on-accent">
                <HashtagText
                  text={short.caption}
                  linkClassName="font-semibold text-on-accent underline decoration-on-accent/60 underline-offset-2"
                />
              </p>
              {sound ? (
                <p className="mt-2 flex items-center gap-1.5 text-meta text-on-accent/90">
                  <Music size={14} aria-hidden="true" className="shrink-0" />
                  <span className="truncate">
                    {sound.title} · {sound.artist}
                  </span>
                </p>
              ) : null}
            </div>
          </div>

          <div className="absolute inset-x-0 bottom-0 z-20 h-0.5 bg-on-accent/25" aria-hidden="true">
            <div className="h-full bg-on-accent" style={{ width: `${Math.min(100, Math.max(0, progress))}%` }} />
          </div>
        </>
      ) : null}

      <CommentsSheet open={commentsOpen} onClose={() => setCommentsOpen(false)} item={short} authorName={author.name} />
      <SaveToShelfSheet item={short} open={shelfOpen} onClose={() => setShelfOpen(false)} />
    </section>
  )
}

export { ShortItem }
