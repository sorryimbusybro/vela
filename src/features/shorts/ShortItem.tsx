import { BadgeCheck, Bookmark, Check, FastForward, Heart, MessageCircle, Music, Play, Share2 } from 'lucide-react'
import {
  lazy,
  Suspense,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type KeyboardEvent,
  type PointerEvent as ReactPointerEvent,
} from 'react'
import { Link, useSearchParams } from 'react-router'
import { Avatar } from '../../components/ui/Avatar'
import { SOUNDS_BY_ID } from '../../data/seed/sounds'
import { useFollowAction } from '../../hooks/useFollowAction'
import { useWatchTimer } from '../../hooks/useWatchTimer'
import { cn } from '../../lib/cn'
import { formatCount, formatDuration } from '../../lib/format'
import { seedLikeCount } from '../../lib/rank'
import { actions, useAppState } from '../../store/appStore'
import { getCommentsFor, getSessionUser, getUser, isFollowing, isLiked, isSaved } from '../../store/selectors'
import type { ContentItem, WatchProgress } from '../../types/models'
import { ShareSheet } from '../home/ShareSheet'
import { SaveToShelfSheet } from '../library/SaveToShelfSheet'

const CommentsSheet = lazy(() => import('../home/CommentsSheet').then((module) => ({ default: module.CommentsSheet })))

interface ShortItemProps {
  short: ContentItem
  active: boolean
  near: boolean
  muted: boolean
  getSaved: (id: string) => WatchProgress | undefined
  onBlocked: () => void
}

const HOLD_MS = 280
const TAP_MS = 450
const MOVE_PX = 10

const CAPTION_CLASS = 'text-[14px] leading-[22px] font-normal text-on-accent'

/** Splits a caption into plain words and trailing #hashtags, the way TikTok shows them. */
function splitShortCaption(caption: string) {
  const tokens = caption.trim().split(/\s+/).filter(Boolean)
  const tags = tokens.filter((token) => /^#[A-Za-z0-9_]+$/.test(token))
  const body = tokens.filter((token) => !/^#[A-Za-z0-9_]+$/.test(token)).join(' ')
  return { body, tags }
}

/**
 * TikTok style caption block: author line with badge comes first (in ShortItem), then the caption
 * text, then the hashtags. Text longer than 2 lines clamps and ends with " ...more".
 * A tap expands the full text; a tap on the text again collapses it.
 */
function ShortCaption({ caption }: { caption: string }) {
  const { body, tags } = useMemo(() => splitShortCaption(caption), [caption])
  const [expanded, setExpanded] = useState(false)
  const [clamped, setClamped] = useState<string | null>(null)
  const wrapRef = useRef<HTMLDivElement>(null)
  const measureRef = useRef<HTMLSpanElement>(null)
  const fullText = useMemo(() => [body, tags.join(' ')].filter(Boolean).join(' '), [body, tags])

  // Measure the real rendered text against 2 lines. If it overflows, binary search for the
  // longest cut that still fits with " ...more" at the end, so the button sits on the last line.
  useLayoutEffect(() => {
    const measure = measureRef.current
    const wrap = wrapRef.current
    if (!measure || !wrap) return
    const compute = () => {
      const lineHeight = parseFloat(window.getComputedStyle(measure).lineHeight) || 22
      const maxHeight = lineHeight * 2 + 1
      const suffix = ' ...more'
      measure.textContent = fullText
      if (measure.getBoundingClientRect().height <= maxHeight) {
        setClamped(null)
        return
      }
      let lo = 0
      let hi = fullText.length
      while (lo < hi) {
        const mid = Math.ceil((lo + hi) / 2)
        measure.textContent = fullText.slice(0, mid) + suffix
        if (measure.getBoundingClientRect().height <= maxHeight) lo = mid
        else hi = mid - 1
      }
      let cut = fullText.slice(0, lo).replace(/\s+$/u, '')
      const lastSpace = cut.lastIndexOf(' ')
      if (lastSpace > lo * 0.6) cut = cut.slice(0, lastSpace)
      cut = cut.replace(/[\s,.;:!?-]+$/u, '')
      setClamped(cut || fullText.slice(0, Math.max(1, lo)))
    }
    compute()
    if (typeof ResizeObserver === 'undefined') return
    const observer = new ResizeObserver(compute)
    observer.observe(wrap)
    return () => observer.disconnect()
  }, [fullText])

  return (
    <div ref={wrapRef} className="relative">
      <span ref={measureRef} aria-hidden="true" className={`pointer-events-none invisible absolute left-0 top-0 block w-full break-words ${CAPTION_CLASS}`} />
      {expanded || !clamped ? (
        <p
          data-short-caption="full"
          aria-expanded={clamped ? true : undefined}
          onClick={(event) => {
            if ((event.target as HTMLElement).closest('a')) return
            if (clamped) setExpanded(false)
          }}
          className={`break-words ${CAPTION_CLASS} ${clamped ? 'cursor-pointer' : ''}`}
        >
          {body ? <span>{body}</span> : null}
          {tags.map((tag, index) => (
            <span key={`${tag}-${index}`}>
              {body || index > 0 ? ' ' : null}
              <Link
                to={`/tag/${tag.slice(1).toLowerCase()}`}
                onClick={(event) => event.stopPropagation()}
                className="font-semibold text-on-accent underline decoration-on-accent/50 underline-offset-2"
              >
                {tag}
              </Link>
            </span>
          ))}
        </p>
      ) : (
        <p data-short-caption="clamped" className={`cursor-pointer break-words ${CAPTION_CLASS}`} onClick={() => setExpanded(true)}>
          {clamped}
          <button type="button" aria-label="Read full caption" onClick={(event) => { event.stopPropagation(); setExpanded(true) }} className="inline font-semibold text-on-accent">
            {' ...more'}
          </button>
        </p>
      )}
    </div>
  )
}

function ShortItem({ short, active, near, muted, getSaved, onBlocked }: ShortItemProps) {
  const state = useAppState()
  const followAction = useFollowAction()
  const me = getSessionUser(state)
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
  const sound = short.soundId ? SOUNDS_BY_ID[short.soundId] : undefined

  // Real watch time for Settings > Time budget. Counts only the short on screen while it plays.
  useWatchTimer(short.id, active && !paused)
  const [current, setCurrent] = useState(0)
  const [duration, setDuration] = useState(0)
  const [scrubbing, setScrubbing] = useState(false)
  const [scrubTime, setScrubTime] = useState<number | null>(null)
  const [barHover, setBarHover] = useState(false)
  const [holding, setHolding] = useState(false)
  const [glyph, setGlyph] = useState<'play' | 'pause' | null>(null)
  const [commentsOpen, setCommentsOpen] = useState(false)
  const [shelfOpen, setShelfOpen] = useState(false)
  const [shareOpen, setShareOpen] = useState(false)
  const [anchorComment, setAnchorComment] = useState<string | null>(null)
  const [params, setParams] = useSearchParams()
  const autoComments = params.get('comments') === '1'
  const commentParam = params.get('comment')
  const likePopTimer = useRef<number | null>(null)
  const [likePop, setLikePop] = useState(false)

  const holdTimerRef = useRef<number | null>(null)
  const glyphTimerRef = useRef<number | null>(null)
  const holdingRef = useRef(false)
  const pressRef = useRef<{ x: number; y: number; time: number; id: number } | null>(null)

  const liked = isLiked(state, short.id)
  const saved = isSaved(state, short.id)
  const following = author ? isFollowing(state, author.id) : false
  const comments = getCommentsFor(state, short.threadId)
  const likeCount = seedLikeCount(short.id) + (liked ? 1 : 0)

  const baseRate = () => Math.min(2, Math.max(0.25, Number(settingsRef.current.defaultSpeed) || 1))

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
      video.playbackRate = baseRate()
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
      video.playbackRate = baseRate()
      if (holdTimerRef.current !== null) {
        window.clearTimeout(holdTimerRef.current)
        holdTimerRef.current = null
      }
      holdingRef.current = false
      pressRef.current = null
      setHolding(false)
      setScrubbing(false)
      setScrubTime(null)
      setBarHover(false)
    }
    // baseRate and onBlocked read refs or stable callbacks.
  }, [active, short.id, getSaved, onBlocked])

  useEffect(
    () => () => {
      if (holdTimerRef.current !== null) window.clearTimeout(holdTimerRef.current)
      if (glyphTimerRef.current !== null) window.clearTimeout(glyphTimerRef.current)
      if (likePopTimer.current !== null) window.clearTimeout(likePopTimer.current)
    },
    [],
  )

  // Shared comment links on a short open its comments sheet with the anchored thread expanded.
  useEffect(() => {
    if (!autoComments || !active) return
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
  }, [autoComments, active, commentParam, setParams])

  if (!author || !media) return null

  const showGlyph = (kind: 'play' | 'pause') => {
    setGlyph(kind)
    if (glyphTimerRef.current !== null) window.clearTimeout(glyphTimerRef.current)
    glyphTimerRef.current = window.setTimeout(() => {
      glyphTimerRef.current = null
      setGlyph(null)
    }, 520)
  }

  const togglePlay = () => {
    const video = videoRef.current
    if (!video) return
    if (video.paused) {
      if (video.ended || (Number.isFinite(video.duration) && video.currentTime >= video.duration - 0.05 && video.paused)) {
        // A looped clip restarts by itself. If it sits at the very end, nudge it.
        video.currentTime = 0
      }
      showGlyph('play')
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
      // Stop: the one centered Play badge appears by itself. No second glyph on top of it.
      video.pause()
      setPaused(true)
    }
  }

  const toggleFollow = () => {
    if (!author) return
    followAction(author)
  }

  // Tap toggles play/pause after a short press; holding reaches 2x speed until release.
  // A vertical swipe scrolls to the next short and cancels the press.
  const clearHoldTimer = () => {
    if (holdTimerRef.current !== null) {
      window.clearTimeout(holdTimerRef.current)
      holdTimerRef.current = null
    }
  }

  const endHold = () => {
    if (!holdingRef.current) return
    holdingRef.current = false
    setHolding(false)
    if (videoRef.current) videoRef.current.playbackRate = baseRate()
  }

  const onTapDown = (event: ReactPointerEvent<HTMLButtonElement>) => {
    if (event.pointerType === 'mouse' && event.button !== 0) return
    pressRef.current = { x: event.clientX, y: event.clientY, time: Date.now(), id: event.pointerId }
    clearHoldTimer()
    holdTimerRef.current = window.setTimeout(() => {
      holdTimerRef.current = null
      if (!pressRef.current) return
      holdingRef.current = true
      setHolding(true)
      if (videoRef.current) videoRef.current.playbackRate = 2
    }, HOLD_MS)
  }

  const onTapMove = (event: ReactPointerEvent<HTMLButtonElement>) => {
    const press = pressRef.current
    if (!press || press.id !== event.pointerId) return
    if (Math.abs(event.clientX - press.x) > MOVE_PX || Math.abs(event.clientY - press.y) > MOVE_PX) {
      pressRef.current = null
      clearHoldTimer()
      endHold()
    }
  }

  const onTapUp = (event: ReactPointerEvent<HTMLButtonElement>) => {
    const press = pressRef.current
    if (!press || press.id !== event.pointerId) return
    pressRef.current = null
    clearHoldTimer()
    if (holdingRef.current) {
      endHold()
      return
    }
    if (Date.now() - press.time < TAP_MS) togglePlay()
  }

  const onTapCancel = () => {
    pressRef.current = null
    clearHoldTimer()
    endHold()
  }

  const onTapKeyDown = (event: KeyboardEvent<HTMLButtonElement>) => {
    if (event.repeat) return
    if (event.key === ' ' || event.key === 'Enter') {
      event.preventDefault()
      togglePlay()
    }
  }

  const seekFromBar = (raw: string) => {
    const video = videoRef.current
    if (!video) return
    const total = Number.isFinite(video.duration) && video.duration > 0 ? video.duration : duration
    if (total <= 0) return
    const next = Math.min(total, Math.max(0, Number(raw) || 0))
    setScrubTime(next)
    setCurrent(next)
    try {
      video.currentTime = next
    } catch {
      // The clip may not be seekable yet. Ignore.
    }
  }

  const endScrub = () => {
    setScrubbing(false)
    setScrubTime(null)
    setBarHover(false)
  }

  const share = () => setShareOpen(true)

  const popLike = () => {
    setLikePop(true)
    if (likePopTimer.current !== null) window.clearTimeout(likePopTimer.current)
    likePopTimer.current = window.setTimeout(() => setLikePop(false), 340)
  }

  const total = duration > 0 ? duration : (short.durationSec ?? 0)
  const barPercent = total > 0 ? Math.min(100, Math.max(0, ((scrubTime ?? current) / total) * 100)) : 0
  const barActive = barHover || scrubbing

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
            videoRef.current.playbackRate = baseRate()
          }
        }}
        onLoadedMetadata={(event) => {
          const length = event.currentTarget.duration
          if (Number.isFinite(length) && length > 0) setDuration(length)
        }}
        onTimeUpdate={(event) => {
          const video = event.currentTarget
          if (!Number.isFinite(video.duration) || video.duration <= 0) return
          setDuration(video.duration)
          setCurrent(video.currentTime)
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
            onPointerDown={onTapDown}
            onPointerMove={onTapMove}
            onPointerUp={onTapUp}
            onPointerCancel={onTapCancel}
            onPointerLeave={(event) => {
              if (event.pointerType === 'mouse' && pressRef.current) onTapCancel()
            }}
            onKeyDown={onTapKeyDown}
            onContextMenu={(event) => event.preventDefault()}
            aria-label={paused ? `Play short by ${author.name}` : `Pause short by ${author.name}. Hold for 2x speed`}
            className="absolute inset-0 z-0 cursor-pointer touch-pan-y select-none [-webkit-touch-callout:none]"
          >
            <span className="sr-only">{paused ? 'Play' : 'Pause'}</span>
          </button>

          {paused && !holding ? (
            <span
              aria-hidden="true"
              className="pointer-events-none absolute left-1/2 top-1/2 z-10 grid size-10 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full bg-scrim-strong/80 text-on-accent"
            >
              <Play size={22} fill="currentColor" className="translate-x-0.5" />
            </span>
          ) : null}

          {glyph === 'play' && !paused ? (
            <span
              aria-hidden="true"
              className="shorts-glyph pointer-events-none absolute left-1/2 top-1/2 z-10 grid size-10 place-items-center rounded-full bg-scrim-strong/80 text-on-accent"
            >
              <Play size={22} fill="currentColor" className="translate-x-0.5" />
            </span>
          ) : null}

          {holding ? (
            <span
              role="status"
              className="pointer-events-none absolute left-1/2 top-[calc(env(safe-area-inset-top)+72px)] z-20 flex -translate-x-1/2 items-center gap-1.5 rounded-sm bg-scrim-strong/85 px-3 py-1.5 text-meta font-semibold text-on-accent"
            >
              <FastForward size={15} fill="currentColor" aria-hidden="true" />
              2x speed
            </span>
          ) : null}

          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 bottom-0 z-10 h-64 bg-gradient-to-t from-scrim-strong via-scrim-strong/60 to-transparent"
          />

          <div className="absolute bottom-[calc(env(safe-area-inset-bottom)+80px+var(--install-lift,0px))] right-2 z-20 flex flex-col items-center gap-3.5 md:bottom-[80px]">
            <button
              type="button"
              aria-pressed={liked}
              aria-label={liked ? `Unlike short by ${author.name}, ${formatCount(likeCount)} likes` : `Like short by ${author.name}, ${formatCount(likeCount)} likes`}
              onClick={() => {
                actions.toggleLike(short.id)
                popLike()
              }}
              className="flex flex-col items-center gap-1 rounded-[10px] text-on-accent"
            >
              <span
                className={cn(
                  'grid size-9 place-items-center rounded-[10px] bg-scrim-strong/70 transition-[background-color,transform,color] duration-[120ms] hover:bg-scrim-strong active:scale-95',
                  liked && 'text-accent',
                )}
              >
                <Heart
                  size={20}
                  strokeWidth={1.8}
                  fill={liked ? 'currentColor' : 'none'}
                  aria-hidden="true"
                  className={cn(likePop && 'like-pop')}
                />
              </span>
              <span key={likeCount} className="count-roll text-meta font-medium tabular-nums" aria-live="polite">
                {formatCount(likeCount)}
              </span>
            </button>

            <button
              type="button"
              aria-label={`Comment on short by ${author.name}, ${comments.length} comments`}
              onClick={() => setCommentsOpen(true)}
              className="flex flex-col items-center gap-1 rounded-[10px] text-on-accent"
            >
              <span className="grid size-9 place-items-center rounded-[10px] bg-scrim-strong/70 transition-[background-color,transform] duration-[120ms] hover:bg-scrim-strong active:scale-95">
                <MessageCircle size={20} strokeWidth={1.8} aria-hidden="true" />
              </span>
              <span key={comments.length} className="count-roll text-meta font-medium tabular-nums">{formatCount(comments.length)}</span>
            </button>

            <button
              type="button"
              aria-haspopup="dialog"
              aria-label={saved ? `Save short by ${author.name} to a shelf, saved now` : `Save short by ${author.name} to a shelf`}
              onClick={() => setShelfOpen(true)}
              className="flex flex-col items-center gap-1 rounded-[10px] text-on-accent"
            >
              <span
                className={cn(
                  'grid size-9 place-items-center rounded-[10px] bg-scrim-strong/70 transition-[background-color,transform,color] duration-[120ms] hover:bg-scrim-strong active:scale-95',
                  saved && 'text-accent',
                )}
              >
                <Bookmark size={20} strokeWidth={1.8} fill={saved ? 'currentColor' : 'none'} aria-hidden="true" />
              </span>
              <span className="text-meta font-medium">{saved ? 'Saved' : 'Save'}</span>
            </button>

            <button
              type="button"
              aria-label={`Share short by ${author.name}`}
              onClick={share}
              className="flex flex-col items-center gap-1 rounded-[10px] text-on-accent"
            >
              <span className="grid size-9 place-items-center rounded-[10px] bg-scrim-strong/70 transition-[background-color,transform] duration-[120ms] hover:bg-scrim-strong active:scale-95">
                <Share2 size={20} strokeWidth={1.8} aria-hidden="true" />
              </span>
              <span className="text-meta font-medium">Share</span>
            </button>
          </div>

          <div className="pointer-events-none absolute inset-x-0 bottom-0 z-20 bg-gradient-to-t from-scrim-strong via-scrim-strong/45 to-transparent px-4 pb-[calc(env(safe-area-inset-bottom)+24px+var(--install-lift,0px))] pr-[76px] pt-8 text-on-accent">
            <div className="pointer-events-auto">
              {/* Author line with its verified badge, then the caption, then the hashtags. */}
              <div className="flex items-center gap-2">
                <Link to={`/u/${author.handle}`} aria-label={`${author.name} profile`} className="shrink-0 rounded-full">
                  <Avatar name={author.name} src={author.avatarUrl} size={32} alt="" />
                </Link>
                <Link
                  to={`/u/${author.handle}`}
                  aria-label={`${author.name} profile, @${author.handle}`}
                  className="min-w-0 truncate text-[14px] font-semibold leading-5 text-white hover:underline"
                >
                  @{author.handle}
                </Link>
                {author.verified ? (
                  <BadgeCheck size={16} strokeWidth={2} className="shrink-0 text-[#7cc8ff]" aria-label="Verified" role="img" />
                ) : null}
                {author.id !== me.id ? (
                  <button
                    type="button"
                    aria-pressed={following}
                    aria-label={following ? `Unfollow ${author.name}` : `Follow ${author.name}`}
                    onClick={toggleFollow}
                    className={cn(
                      'inline-flex h-8 shrink-0 items-center rounded-sm px-3 text-[12px] font-semibold leading-4 transition-colors duration-[120ms] ease-out active:opacity-85',
                      // Over a video the fill is always white or dark scrim, in both themes.
                      // So the text is fixed: black on white, white on dark.
                      following
                        ? 'border border-white/45 bg-black/55 text-white'
                        : 'bg-white text-[#0f0f11]',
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
                ) : null}
              </div>
              <div className="mt-2">
                <ShortCaption caption={short.caption} />
              </div>
              {short.duetOfId || short.stitchOfId || short.replyToCommentId ? (
                <div className="pointer-events-auto mt-1.5 flex flex-wrap gap-1.5">
                  {short.duetOfId || short.stitchOfId ? (
                    <Link
                      to={`/watch/${short.duetOfId ?? short.stitchOfId}`}
                      className="inline-flex h-8 items-center rounded-sm bg-scrim-strong/70 px-2.5 text-[12px] font-semibold text-white"
                    >
                      {short.duetOfId ? 'Duet' : 'Stitch'} · view source
                    </Link>
                  ) : null}
                  {short.replyToCommentId ? (
                    <span className="inline-flex h-8 items-center rounded-sm bg-scrim-strong/70 px-2.5 text-[12px] font-semibold text-white">
                      Video reply
                    </span>
                  ) : null}
                </div>
              ) : null}
            </div>
          </div>

          {/* Round sound disc above the bottom bar, like TikTok: the cover spins while the clip
              plays and freezes on pause. A tap opens the sound page. 44px target, thin ring, no glow. */}
          {sound ? (
            <Link
              to={`/sound/${sound.id}`}
              aria-label={`Sound ${sound.title} by ${sound.artist}. Open sound page`}
              className="absolute bottom-[calc(env(safe-area-inset-bottom)+24px+var(--install-lift,0px))] right-2 z-20 grid size-11 place-items-center rounded-full focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white md:hidden"
            >
              <span className="grid size-11 place-items-center rounded-full border border-white/60 bg-black/45 p-[3px]">
                <span className="block size-full overflow-hidden rounded-full">
                  {(sound.coverUrl ?? author.avatarUrl) ? (
                    <img
                      src={sound.coverUrl ?? author.avatarUrl}
                      alt=""
                      loading="lazy"
                      decoding="async"
                      draggable={false}
                      data-short-disc="cover"
                      className={cn('sound-disc block size-full rounded-full object-cover', paused && 'sound-disc-paused')}
                    />
                  ) : (
                    <Music size={16} strokeWidth={1.8} aria-hidden="true" className="m-auto text-white" />
                  )}
                </span>
              </span>
            </Link>
          ) : (
            <span
              aria-hidden="true"
              className="absolute bottom-[calc(env(safe-area-inset-bottom)+24px+var(--install-lift,0px))] right-2 z-20 grid size-11 place-items-center rounded-full border border-white/60 bg-black/45 md:hidden"
            >
              <span className="block size-full overflow-hidden rounded-full">
                <img
                  src={author.avatarUrl}
                  alt=""
                  loading="lazy"
                  decoding="async"
                  draggable={false}
                  data-short-disc="cover"
                  className={cn('sound-disc block size-full rounded-full object-cover', paused && 'sound-disc-paused')}
                />
              </span>
            </span>
          )}

          {/* Scrub bar: thin line at the bottom, grows on hover or drag with elapsed / total time.
              The input owns its touches so dragging never swipes to another short. */}
          <div
            className="absolute inset-x-0 bottom-[var(--install-lift,0px)] z-30 touch-none select-none"
            onPointerEnter={(event) => {
              if (event.pointerType === 'mouse') setBarHover(true)
            }}
            onPointerLeave={(event) => {
              if (event.pointerType === 'mouse' && !scrubbing) setBarHover(false)
            }}
          >
            {total > 0 && barActive ? (
              <span
                aria-hidden="true"
                className="pointer-events-none absolute bottom-[14px] -translate-x-1/2 whitespace-nowrap rounded-xs bg-scrim-strong px-2 py-1 text-[11px] font-medium tabular-nums text-on-accent"
                style={{ left: `clamp(56px, ${barPercent}%, calc(100% - 56px))` }}
              >
                {formatDuration(scrubTime ?? current)} / {formatDuration(total)}
              </span>
            ) : null}
            <div
              className={cn(
                'pointer-events-none absolute inset-x-0 bottom-0 bg-on-accent/25',
                !state.settings.reducedMotion && 'transition-[height] duration-150 ease-out',
                barActive ? 'h-[5px]' : 'h-[3px]',
              )}
            >
              <div className="h-full bg-on-accent" style={{ width: `${barPercent}%` }} />
              {barActive ? (
                <span
                  className="absolute top-1/2 size-3 -translate-x-1/2 -translate-y-1/2 rounded-full bg-on-accent"
                  style={{ left: `${barPercent}%` }}
                />
              ) : null}
            </div>
            <input
              type="range"
              min={0}
              max={total > 0 ? total : 0}
              step={0.05}
              value={total > 0 ? Math.min(total, Math.max(0, scrubTime ?? current)) : 0}
              disabled={total <= 0}
              aria-label={`Scrub short by ${author.name}`}
              aria-valuetext={`${formatDuration(scrubTime ?? current)} of ${formatDuration(total)}`}
              onPointerDown={(event) => {
                event.stopPropagation()
                setScrubbing(true)
                setBarHover(true)
              }}
              onPointerUp={(event) => {
                event.stopPropagation()
                endScrub()
              }}
              onPointerCancel={endScrub}
              onInput={(event) => seekFromBar(event.currentTarget.value)}
              onChange={(event) => seekFromBar(event.target.value)}
              onKeyDown={(event) => event.stopPropagation()}
              className="absolute inset-x-0 bottom-0 h-6 w-full cursor-pointer touch-none appearance-none bg-transparent opacity-0 disabled:cursor-default"
            />
          </div>
        </>
      ) : null}

      {commentsOpen ? (
        <Suspense fallback={null}>
          <CommentsSheet
            open
            onClose={() => {
              setCommentsOpen(false)
              setAnchorComment(null)
            }}
            item={short}
            authorName={author.name}
            initialCommentId={anchorComment}
          />
        </Suspense>
      ) : null}
      <SaveToShelfSheet item={short} open={shelfOpen} onClose={() => setShelfOpen(false)} />
      <ShareSheet item={short} open={shareOpen} onClose={() => setShareOpen(false)} />
    </section>
  )
}

export { ShortItem }
