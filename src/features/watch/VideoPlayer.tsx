import {
  Check,
  Maximize,
  Minimize,
  Pause,
  PictureInPicture,
  Play,
  RotateCcw,
  RotateCw,
  SkipForward,
  Volume2,
  VolumeX,
} from 'lucide-react'
import { useCallback, useEffect, useRef, useState } from 'react'
import { MissingMedia } from '../../components/ui/MissingMedia'
import { isMediaMissing } from '../../lib/mediaState'
import { useToast } from '../../components/ui/Toast'
import { useWatchTimer } from '../../hooks/useWatchTimer'
import { cn } from '../../lib/cn'
import { formatDuration } from '../../lib/format'
import { recordViewEnd, recordViewStart } from '../../lib/analytics'
import { actions, useAppState } from '../../store/appStore'
import type { ContentItem } from '../../types/models'

const RATES = [0.25, 0.5, 0.75, 1, 1.25, 1.5, 1.75, 2]
const IDLE_MS = 2500
const AUTOPLAY_SECONDS = 5

function normalizeRate(value: number): number {
  if (!Number.isFinite(value)) return 1
  const clamped = Math.min(2, Math.max(0.25, value))
  // Snap to a quarter step so the settings slider and the speed menu always agree.
  return Math.round(clamped * 4) / 4
}

function rateLabel(value: number): string {
  return value === 1 ? 'Normal' : `${value}x`
}

interface PlayRange {
  start: number
  end: number
  length: number
  trimmed: boolean
}

/**
 * Playable range of a clip. Uploads carry a trim in and trim out point; a clip with no trim
 * (or a full-length trim) plays from 0 to its whole length, exactly as before.
 */
function trimRange(total: number, trimStart?: number, trimEnd?: number): PlayRange {
  if (!Number.isFinite(total) || total <= 0) return { start: 0, end: 0, length: 0, trimmed: false }
  const rawStart = typeof trimStart === 'number' && Number.isFinite(trimStart) ? Math.max(0, trimStart) : 0
  const rawEnd = typeof trimEnd === 'number' && Number.isFinite(trimEnd) ? trimEnd : total
  const start = Math.min(rawStart, total)
  const end = Math.min(Math.max(rawEnd, start), total)
  if (end - start <= 0.05) return { start: 0, end: total, length: total, trimmed: false }
  return { start, end, length: end - start, trimmed: start > 0.05 || end < total - 0.05 }
}

const CTRL =
  'grid size-8 shrink-0 place-items-center rounded-full text-on-accent transition-colors duration-[120ms] hover:bg-on-accent/15 focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-on-accent sm:size-10'

interface VideoPlayerProps {
  video: ContentItem
  /** Next video for the End screen and the Next button. */
  nextVideo?: ContentItem
  /** Navigate to another video. Used by the Next button and the autoplay countdown. */
  onPlayNext?: (contentId: string) => void
}

/**
 * Custom Watch player. Thin scrub bar that grows on hover or drag with a time bubble and
 * buffered range; play/pause, skip 10, next; volume with hover slider; speed menu 0.25x to 2x
 * that writes the Playback default; fullscreen and double click; picture in picture;
 * captions; keyboard shortcuts with plain toasts; idle fade after 2.5s; End screen with
 * Replay and the next video card. Progress is saved so a reload resumes near the last spot.
 */
export function VideoPlayer({ video, nextVideo, onPlayNext }: VideoPlayerProps) {
  const state = useAppState()
  const toast = useToast()
  const media = video.media[0]
  const nextMedia = nextVideo?.media[0]
  const videoRef = useRef<HTMLVideoElement>(null)
  const containerRef = useRef<HTMLDivElement>(null)
  // Local analytics: one view_start per content per session per day; watch time per stretch,
  // counted from real playback steps and capped at the content length on record and on aggregate.
  const viewStartedRef = useRef(false)
  const watchedRef = useRef(0)
  const lastTimeRef = useRef<number | null>(null)
  const flushWatchRef = useRef<() => void>(() => {})
  flushWatchRef.current = () => {
    if (!viewStartedRef.current) return
    const seconds = watchedRef.current
    watchedRef.current = 0
    lastTimeRef.current = null
    if (seconds > 0) recordViewEnd(video.id, video.authorId, seconds, video.durationSec ?? null)
  }
  useEffect(() => () => flushWatchRef.current(), [])
  const savedRef = useRef(state.watchProgress)
  savedRef.current = state.watchProgress
  const autoplayRef = useRef(state.settings.autoplay)
  autoplayRef.current = state.settings.autoplay
  const mutedRef = useRef(state.settings.mutedByDefault)
  const volumeRef = useRef(0.8)
  const rateRef = useRef(1)
  const captionsRef = useRef(state.settings.captionsDefault)
  const dataSaver = state.settings.dataSaver
  const reducedMotion = state.settings.reducedMotion

  const initialRate = normalizeRate(state.settings.defaultSpeed)
  const storedVolume = Number(state.settings.volume)
  const volume = Number.isFinite(storedVolume) ? Math.min(1, Math.max(0, storedVolume)) : 0.8
  const mutedPreference = state.settings.mutedByDefault

  const [playing, setPlaying] = useState(false)
  const [current, setCurrent] = useState(0)
  const [duration, setDuration] = useState(0)
  const [buffered, setBuffered] = useState(0)
  const [muted, setMuted] = useState(mutedPreference)
  const [rate, setRate] = useState(initialRate)
  const [captions, setCaptions] = useState(state.settings.captionsDefault)
  const [fullscreen, setFullscreen] = useState(false)
  const [controlsVisible, setControlsVisible] = useState(true)
  const [speedOpen, setSpeedOpen] = useState(false)
  const [volOpen, setVolOpen] = useState(false)
  const [hoverRatio, setHoverRatio] = useState<number | null>(null)
  const [scrubDragging, setScrubDragging] = useState(false)
  const [dragTime, setDragTime] = useState<number | null>(null)
  const [pipSupported, setPipSupported] = useState(false)
  const [ended, setEnded] = useState(false)
  const [countdown, setCountdown] = useState<number | null>(null)

  // The scrub bar, readout, skip keys and progress save all work on this range.
  const trimInSec = video.trimStartSec
  const trimOutSec = video.trimEndSec
  const range = trimRange(duration, trimInSec, trimOutSec)
  const rangeRef = useRef(range)
  const trimRef = useRef({ start: trimInSec, end: trimOutSec })
  trimRef.current = { start: trimInSec, end: trimOutSec }

  // Real watch time for Settings > Time budget. Counts only while the video plays.
  useWatchTimer(video.id, playing)

  const idleTimerRef = useRef<number | null>(null)
  const lastWakeRef = useRef(0)
  const volDraggingRef = useRef(false)
  const volKeepRef = useRef(false)
  const playingRef = useRef(playing)
  const endedRef = useRef(ended)
  const speedOpenRef = useRef(speedOpen)
  const volOpenRef = useRef(volOpen)
  const scrubRef = useRef(scrubDragging || dragTime !== null)
  const onPlayNextRef = useRef(onPlayNext)
  onPlayNextRef.current = onPlayNext

  mutedRef.current = muted
  volumeRef.current = volume
  rateRef.current = rate
  captionsRef.current = captions
  playingRef.current = playing
  endedRef.current = ended
  speedOpenRef.current = speedOpen
  volOpenRef.current = volOpen
  scrubRef.current = scrubDragging || dragTime !== null
  rangeRef.current = range

  const flash = useCallback((message: string) => toast.show(message, { durationMs: 1400 }), [toast])

  // Settings can change in Settings, Shorts or another player tab: keep local state in step.
  useEffect(() => {
    setMuted(mutedPreference)
  }, [mutedPreference])

  useEffect(() => {
    const next = normalizeRate(state.settings.defaultSpeed)
    setRate(next)
  }, [state.settings.defaultSpeed])

  // Load the source, restore progress, then autoplay (muted fallback when the browser blocks sound).
  useEffect(() => {
    const el = videoRef.current
    if (!el) return
    setCurrent(0)
    setDuration(0)
    setBuffered(0)
    setPlaying(false)
    setEnded(false)
    setCountdown(null)
    el.load()
    const saved = savedRef.current.find((entry) => entry.contentId === video.id)
    const onMeta = () => {
      const total = Number.isFinite(el.duration) ? el.duration : 0
      setDuration(total)
      const active = trimRange(total, trimRef.current.start, trimRef.current.end)
      rangeRef.current = active
      // Start at the trim in point, or resume a saved spot only when it sits inside the range.
      const resume =
        saved && !saved.completed && saved.positionSec >= active.start + 2 && saved.positionSec < active.end - 2
          ? saved.positionSec
          : null
      const startAt = resume ?? active.start
      if (startAt > 0) {
        try {
          el.currentTime = startAt
          setCurrent(startAt)
        } catch {
          // Ignore a seek the browser refuses before the first frame.
        }
      }
      el.muted = mutedRef.current
      el.volume = volumeRef.current
      el.playbackRate = rateRef.current
      if (!autoplayRef.current) {
        // Autoplay is off in Settings > Playback: wait for Play.
        setPlaying(false)
        return
      }
      el.play()
        .then(() => actions.markSeen([video.id]))
        .catch(() => {
          // Unmuted autoplay can be blocked by the browser. Fall back to muted play.
          el.muted = true
          setMuted(true)
          el.play()
            .then(() => actions.markSeen([video.id]))
            .catch(() => setPlaying(false))
        })
    }
    el.addEventListener('loadedmetadata', onMeta, { once: true })
    return () => {
      el.removeEventListener('loadedmetadata', onMeta)
      el.pause()
    }
  }, [video.id])

  useEffect(() => {
    if (videoRef.current) videoRef.current.muted = muted
  }, [muted])

  useEffect(() => {
    if (videoRef.current) videoRef.current.volume = volume
  }, [volume])

  useEffect(() => {
    if (videoRef.current) videoRef.current.playbackRate = rate
  }, [rate])

  // Save progress once a second while playing, and once more when playback stops.
  useEffect(() => {
    if (!playing) return
    const save = () => {
      const el = videoRef.current
      const active = rangeRef.current
      if (!el || !Number.isFinite(el.duration) || el.duration <= 0 || el.currentTime <= 0.1) return
      if (active.length <= 0) return
      actions.setWatchProgress(video.id, el.currentTime, active.end, el.currentTime >= active.end - 0.5)
    }
    const timer = window.setInterval(save, 1000)
    return () => {
      window.clearInterval(timer)
      save()
    }
  }, [playing, video.id])

  useEffect(() => {
    const orientation = window.screen?.orientation as (ScreenOrientation & { unlock?: () => void }) | undefined
    const onChange = () => {
      const active = document.fullscreenElement === containerRef.current
      setFullscreen(active)
      // Leaving fullscreen: let the phone go back to its normal turn.
      if (!active && !document.fullscreenElement) {
        try {
          orientation?.unlock?.()
        } catch {
          // The browser did not lock the turn. Nothing to unlock.
        }
      }
    }
    document.addEventListener('fullscreenchange', onChange)
    return () => document.removeEventListener('fullscreenchange', onChange)
  }, [])

  useEffect(() => {
    setPipSupported(
      typeof document !== 'undefined' &&
        document.pictureInPictureEnabled === true &&
        typeof HTMLVideoElement !== 'undefined' &&
        typeof HTMLVideoElement.prototype.requestPictureInPicture === 'function',
    )
  }, [])

  // Controls fade out after 2.5s of idle while playing. Menus, dragging and pausing keep them.
  const scheduleHide = useCallback(() => {
    if (idleTimerRef.current !== null) {
      window.clearTimeout(idleTimerRef.current)
      idleTimerRef.current = null
    }
    if (
      !playingRef.current ||
      endedRef.current ||
      speedOpenRef.current ||
      scrubRef.current ||
      volOpenRef.current ||
      document.querySelector('[role="dialog"]')
    ) {
      return
    }
    idleTimerRef.current = window.setTimeout(() => {
      idleTimerRef.current = null
      if (playingRef.current && !endedRef.current && !speedOpenRef.current && !scrubRef.current && !volOpenRef.current) {
        setControlsVisible(false)
      }
    }, IDLE_MS)
  }, [])

  const wake = useCallback(() => {
    setControlsVisible(true)
    const now = Date.now()
    if (now - lastWakeRef.current < 120) return
    lastWakeRef.current = now
    scheduleHide()
  }, [scheduleHide])

  useEffect(() => {
    if (!playing || ended || speedOpen || scrubDragging || dragTime !== null || volOpen) {
      if (idleTimerRef.current !== null) {
        window.clearTimeout(idleTimerRef.current)
        idleTimerRef.current = null
      }
      if (playing || !ended) setControlsVisible(true)
      return
    }
    scheduleHide()
    return () => {
      if (idleTimerRef.current !== null) {
        window.clearTimeout(idleTimerRef.current)
        idleTimerRef.current = null
      }
    }
  }, [playing, ended, speedOpen, scrubDragging, dragTime, volOpen, scheduleHide])

  useEffect(
    () => () => {
      if (idleTimerRef.current !== null) window.clearTimeout(idleTimerRef.current)
    },
    [],
  )

  // Autoplay countdown on the End screen.
  useEffect(() => {
    if (!ended || !state.settings.autoplay || !nextVideo) {
      setCountdown(null)
      return
    }
    setCountdown(AUTOPLAY_SECONDS)
    const timer = window.setInterval(() => {
      setCountdown((value) => (value === null ? null : Math.max(0, value - 1)))
    }, 1000)
    return () => window.clearInterval(timer)
  }, [ended, state.settings.autoplay, nextVideo])

  useEffect(() => {
    if (countdown === 0 && ended && nextVideo) onPlayNextRef.current?.(nextVideo.id)
  }, [countdown, ended, nextVideo])

  const togglePlay = () => {
    const el = videoRef.current
    if (!el) return
    if (el.paused) {
      const active = rangeRef.current
      if (el.ended || (active.length > 0 && el.currentTime >= active.end - 0.05)) {
        setEnded(false)
        setCountdown(null)
        try {
          el.currentTime = active.start
        } catch {
          // Ignore a seek the browser refuses while the clip is ending.
        }
      }
      el.play().catch(() => setPlaying(false))
    } else {
      el.pause()
    }
  }

  const seekTo = (value: number) => {
    const el = videoRef.current
    if (!el || !Number.isFinite(el.duration) || el.duration <= 0) return
    const active = rangeRef.current
    const next = active.length > 0 ? Math.max(active.start, Math.min(active.end, value)) : Math.max(0, Math.min(el.duration, value))
    el.currentTime = next
    setCurrent(next)
  }

  const skipBy = (delta: number) => {
    const el = videoRef.current
    if (!el) return
    seekTo(el.currentTime + delta)
  }

  const toggleMute = () => {
    const next = !muted
    setMuted(next)
    if (videoRef.current) videoRef.current.muted = next
    actions.updateSettings({ mutedByDefault: next })
  }

  const changeVolume = (value: number) => {
    const next = Math.min(1, Math.max(0, value))
    actions.updateSettings({ volume: next })
    const el = videoRef.current
    if (el) el.volume = next
    if (next > 0 && muted) {
      setMuted(false)
      if (el) el.muted = false
      actions.updateSettings({ mutedByDefault: false })
    }
  }

  const changeVolumeBy = (delta: number) => {
    const next = Math.min(1, Math.max(0, Math.round((volume + delta) * 100) / 100))
    changeVolume(next)
    return next
  }

  const applyRate = (next: number, announce = false) => {
    setRate(next)
    if (videoRef.current) videoRef.current.playbackRate = next
    actions.updateSettings({ defaultSpeed: next })
    if (announce) flash(`Speed ${rateLabel(next)}`)
  }

  const stepRate = (direction: 1 | -1) => {
    const index = RATES.indexOf(rate)
    const next = RATES[Math.max(0, Math.min(RATES.length - 1, index + direction))] ?? rate
    if (next !== rate) applyRate(next, true)
  }

  const replay = () => {
    const el = videoRef.current
    if (!el) return
    const active = rangeRef.current
    setEnded(false)
    setCountdown(null)
    try {
      el.currentTime = active.start
    } catch {
      // Ignore a seek the browser refuses while the clip is ending.
    }
    setCurrent(active.start)
    el.play().catch(() => setPlaying(false))
  }

  const playNext = () => {
    if (!nextVideo) return
    setCountdown(null)
    onPlayNextRef.current?.(nextVideo.id)
  }

  const toggleFullscreen = () => {
    const container = containerRef.current
    const el = videoRef.current as (HTMLVideoElement & { webkitEnterFullscreen?: () => void }) | null
    if (document.fullscreenElement) {
      void document.exitFullscreen().catch(() => {})
      return
    }
    // Phones: turn the player sideways and fill the screen like YouTube. Tablets and desktops keep their turn.
    const lockLandscape = () => {
      const orientation = window.screen?.orientation as (ScreenOrientation & { lock?: (orientation: string) => Promise<void> }) | undefined
      if (!orientation?.lock) return
      if (!window.matchMedia('(pointer: coarse) and (max-width: 900px)').matches) return
      orientation.lock('landscape').catch(() => {
        // The browser did not allow the lock. Fullscreen still works in the current turn.
      })
    }
    if (container?.requestFullscreen) {
      container
        .requestFullscreen({ navigationUI: 'hide' })
        .then(lockLandscape)
        .catch(() => {
          // Element fullscreen was refused (some iOS builds): try the native video player.
          try {
            el?.webkitEnterFullscreen?.()
          } catch {
            // Fullscreen is not available on this browser.
          }
        })
    } else if (el?.webkitEnterFullscreen) {
      try {
        el.webkitEnterFullscreen()
      } catch {
        // Fullscreen is not available on this browser.
      }
    }
  }

  const togglePip = async () => {
    const el = videoRef.current
    if (!el || !pipSupported) return
    try {
      if (document.pictureInPictureElement === el) await document.exitPictureInPicture()
      else await el.requestPictureInPicture()
    } catch {
      flash('Picture in picture is not available')
    }
  }

  const updateBuffered = useCallback(() => {
    const el = videoRef.current
    const active = rangeRef.current
    if (!el || !Number.isFinite(el.duration) || el.duration <= 0 || active.length <= 0) return
    const loadedEnd = el.buffered.length > 0 ? el.buffered.end(el.buffered.length - 1) : 0
    setBuffered(Math.min(100, Math.max(0, ((loadedEnd - active.start) / active.length) * 100)))
  }, [])

  // Global shortcuts while the Watch page is open. Ignored while typing or in a dialog.
  const keyHandlerRef = useRef<(event: KeyboardEvent) => void>(() => {})
  keyHandlerRef.current = (event: KeyboardEvent) => {
    if (event.defaultPrevented || event.metaKey || event.ctrlKey || event.altKey) return
    if (document.querySelector('[role="dialog"]')) return
    const target = event.target as HTMLElement | null
    if (target && target.closest('input, textarea, select, [contenteditable="true"]')) return
    const el = videoRef.current
    if (!el) return
    const key = event.key
    const lower = key.length === 1 ? key.toLowerCase() : key

    if (speedOpen && key === 'Escape') {
      event.preventDefault()
      setSpeedOpen(false)
      return
    }
    if (key === ' ' || lower === 'k') {
      // A focused control keeps its own Space activation (play button, links).
      if (key === ' ' && target && target.closest('button, a, [role="button"]')) return
      event.preventDefault()
      wake()
      const wasPaused = el.paused
      togglePlay()
      flash(wasPaused ? 'Play' : 'Pause')
    } else if (lower === 'j') {
      event.preventDefault()
      wake()
      skipBy(-10)
      flash('Back 10 seconds')
    } else if (lower === 'l') {
      event.preventDefault()
      wake()
      skipBy(10)
      flash('Forward 10 seconds')
    } else if (key === 'ArrowLeft') {
      event.preventDefault()
      wake()
      skipBy(-5)
      flash('Back 5 seconds')
    } else if (key === 'ArrowRight') {
      event.preventDefault()
      wake()
      skipBy(5)
      flash('Forward 5 seconds')
    } else if (key === 'ArrowUp' || key === 'ArrowDown') {
      event.preventDefault()
      wake()
      const next = changeVolumeBy(key === 'ArrowUp' ? 0.05 : -0.05)
      flash(`Volume ${Math.round(next * 100)}%`)
    } else if (lower === 'm') {
      event.preventDefault()
      wake()
      toggleMute()
      flash(muted ? 'Unmuted' : 'Muted')
    } else if (lower === 'f') {
      event.preventDefault()
      wake()
      toggleFullscreen()
      flash(fullscreen ? 'Exit fullscreen' : 'Fullscreen')
    } else if (key >= '0' && key <= '9') {
      event.preventDefault()
      wake()
      const percent = Number(key) * 10
      const active = rangeRef.current
      if (active.length > 0) seekTo(active.start + (active.length * percent) / 100)
      flash(`Jump to ${percent}%`)
    } else if (key === '<') {
      event.preventDefault()
      wake()
      stepRate(-1)
    } else if (key === '>') {
      event.preventDefault()
      wake()
      stepRate(1)
    }
  }

  useEffect(() => {
    const listener = (event: KeyboardEvent) => keyHandlerRef.current(event)
    window.addEventListener('keydown', listener)
    return () => window.removeEventListener('keydown', listener)
  }, [])

  if (!media) return null

  const captionText = (video.caption || video.title || 'No captions for this video.').trim()
  const rangeStart = range.start
  const rangeEnd = range.end
  const rangeLength = range.length
  const pct = rangeLength > 0 ? Math.min(100, Math.max(0, ((current - rangeStart) / rangeLength) * 100)) : 0
  const dragPct =
    rangeLength > 0 && dragTime !== null ? Math.min(100, Math.max(0, ((dragTime - rangeStart) / rangeLength) * 100)) : null
  const activePct = dragPct ?? pct
  const bubbleRatio = scrubDragging && dragPct !== null ? dragPct / 100 : (hoverRatio ?? 0)
  const visible = controlsVisible || !playing || ended || speedOpen || volOpen || scrubDragging || dragTime !== null
  const barActive = hoverRatio !== null || scrubDragging

  // The stored file for this video is gone: say so on the post instead of showing a blank player.
  if (isMediaMissing(media)) {
    return (
      <div
        role="region"
        aria-label={`Video player: ${video.title ?? 'video'}`}
        className="relative aspect-video w-full select-none overflow-hidden bg-surface-2 md:rounded-md"
      >
        <MissingMedia type="video" />
      </div>
    )
  }

  return (
    <div
      ref={containerRef}
      role="region"
      aria-label={`Video player: ${video.title ?? 'video'}`}
      onPointerMove={wake}
      onPointerDown={wake}
      onTouchStart={wake}
      className={cn(
        'relative aspect-video w-full select-none overflow-hidden bg-surface-2 outline-none md:rounded-md',
        fullscreen && 'flex h-dvh w-screen items-center justify-center rounded-none bg-bg',
      )}
    >
      {/* Only the next video's poster is preloaded. The rest of Up next waits until it is scrolled to. */}
      {nextVideo && nextMedia && state.settings.autoplay ? (
        <link rel="preload" as="image" href={nextMedia.posterUrl ?? nextMedia.url} />
      ) : null}
      <video
        ref={videoRef}
        src={media.url}
        poster={media.posterUrl}
        muted={muted}
        playsInline
        preload={dataSaver ? 'metadata' : 'auto'}
        aria-label={media.alt}
        onClick={togglePlay}
        onDoubleClick={toggleFullscreen}
        onLoadedMetadata={(event) => setDuration(Number.isFinite(event.currentTarget.duration) ? event.currentTarget.duration : 0)}
        onTimeUpdate={(event) => {
          const el = event.currentTarget
          const active = rangeRef.current
          const at = el.currentTime
          const lastAt = lastTimeRef.current
          if (lastAt !== null && !el.paused) {
            const step = at - lastAt
            // Real playback only: small forward steps. Seeks and loops are ignored.
            if (step > 0 && step <= 2) {
              const length = typeof video.durationSec === 'number' && video.durationSec > 0 ? video.durationSec : Number.POSITIVE_INFINITY
              watchedRef.current = Math.min(length, watchedRef.current + step)
            }
          }
          lastTimeRef.current = at
          // Stop at the trim out point: the clip ends there, the End screen opens and progress saves.
          if (active.trimmed && active.end > 0 && el.currentTime >= active.end - 0.03) {
            if (playingRef.current) {
              el.pause()
              setPlaying(false)
              setEnded(true)
              setControlsVisible(true)
              actions.setWatchProgress(video.id, active.end, active.end, true)
              flushWatchRef.current()
              if (speedOpenRef.current) setSpeedOpen(false)
            }
            // Keep the readout on the trimmed length, not on the frame a few milliseconds earlier.
            setCurrent(active.end)
            updateBuffered()
            return
          }
          setCurrent(el.currentTime)
          updateBuffered()
        }}
        onProgress={updateBuffered}
        onPlay={(event) => {
          setPlaying(true)
          setEnded(false)
          lastTimeRef.current = event.currentTarget.currentTime
          if (!viewStartedRef.current) {
            viewStartedRef.current = true
            recordViewStart(video.id, video.authorId, video.durationSec ?? null)
          }
        }}
        onPause={() => {
          flushWatchRef.current()
          setPlaying(false)
        }}
        onEnded={() => {
          setPlaying(false)
          setEnded(true)
          setControlsVisible(true)
          const active = rangeRef.current
          if (active.end > 0) actions.setWatchProgress(video.id, active.end, active.end, true)
          flushWatchRef.current()
          if (speedOpen) setSpeedOpen(false)
        }}
        className="size-full cursor-pointer object-contain"
      />

      {!playing && !ended ? (
        <button
          type="button"
          onClick={togglePlay}
          aria-label="Play video"
          className={cn(
            'absolute left-1/2 top-1/2 z-10 grid size-10 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full bg-scrim-strong/80 text-on-accent',
            !reducedMotion && 'transition-transform duration-150 hover:scale-105',
          )}
        >
          <Play size={22} fill="currentColor" className="translate-x-0.5" aria-hidden="true" />
        </button>
      ) : null}

      {captions ? (
        <div className={cn('pointer-events-none absolute inset-x-4 z-10 flex justify-center', fullscreen ? 'bottom-[96px]' : 'bottom-[72px] sm:bottom-[80px]')}>
          <p className="max-w-[92%] rounded-xs bg-scrim-strong px-2.5 py-1 text-center text-meta text-on-accent">{captionText}</p>
        </div>
      ) : null}

      {/* End screen: Replay and the next video card, shown when the clip finishes. */}
      {ended ? (
        <div className="absolute inset-0 z-30 flex items-center justify-center gap-3 bg-scrim-strong/90 px-3 text-on-accent sm:gap-6 sm:px-6">
          <button
            type="button"
            onClick={replay}
            className="flex shrink-0 flex-col items-center gap-2 rounded-[10px] p-2 transition-colors duration-[120ms] hover:bg-on-accent/10 focus-visible:outline-2 focus-visible:outline-on-accent"
          >
            <span className="grid size-9 place-items-center rounded-full border border-on-accent/60 bg-scrim-strong/70 sm:size-10">
              <RotateCcw size={22} aria-hidden="true" />
            </span>
            <span className="text-meta font-medium">Replay</span>
          </button>
          {nextVideo && nextMedia ? (
            <button
              type="button"
              onClick={playNext}
              className="group flex min-w-0 max-w-[240px] flex-1 flex-col overflow-hidden rounded-md border border-on-accent/30 bg-scrim-strong/80 text-left transition-colors duration-[120ms] hover:border-on-accent/60 focus-visible:outline-2 focus-visible:outline-on-accent"
            >
              <span className="relative block aspect-video w-full overflow-hidden bg-scrim-strong">
                <img src={nextMedia.posterUrl ?? nextMedia.url} alt="" decoding="async" className="size-full object-cover" />
                {nextVideo.durationSec ? (
                  <span className="absolute bottom-1 right-1 rounded-xs bg-scrim-strong px-1.5 py-0.5 text-micro tabular-nums text-on-accent">
                    {formatDuration(nextVideo.durationSec)}
                  </span>
                ) : null}
              </span>
              <span className="block px-2.5 py-2">
                <span className="block text-micro font-medium uppercase text-on-accent/70">Next video</span>
                <span className="line-clamp-2 block text-body-sm font-semibold text-on-accent">{nextVideo.title ?? nextVideo.caption}</span>
                <span className="mt-1 block text-meta text-on-accent/75">
                  {countdown !== null ? `Playing in ${countdown}s` : nextVideo.durationSec ? 'Tap to play now' : 'Tap to play'}
                </span>
              </span>
            </button>
          ) : null}
        </div>
      ) : null}

      {/* Bottom controls: scrub bar plus one row of buttons. Fades out when idle. */}
      <div
        className={cn(
          'absolute inset-x-0 bottom-0 z-20 bg-gradient-to-t from-scrim-strong/95 via-scrim-strong/60 to-transparent px-2 pb-2 pt-10 text-on-accent sm:px-3',
          !reducedMotion && 'transition-opacity duration-200',
          visible ? 'opacity-100' : 'pointer-events-none opacity-0',
        )}
      >
        <div
          className="group/scrub relative flex h-6 items-center"
          onPointerMove={(event) => {
            if (rangeLength <= 0 || event.pointerType === 'touch') return
            const rect = event.currentTarget.getBoundingClientRect()
            if (!rect.width) return
            setHoverRatio(Math.min(1, Math.max(0, (event.clientX - rect.left) / rect.width)))
          }}
          onPointerLeave={(event) => {
            if (event.pointerType !== 'touch' && !scrubDragging) setHoverRatio(null)
          }}
        >
          {rangeLength > 0 && bubbleRatio >= 0 && (hoverRatio !== null || scrubDragging) ? (
            <span
              aria-hidden="true"
              className="pointer-events-none absolute -top-6 z-10 -translate-x-1/2 whitespace-nowrap rounded-xs bg-scrim-strong px-1.5 py-0.5 text-micro font-medium tabular-nums text-on-accent"
              style={{ left: `clamp(28px, ${bubbleRatio * 100}%, calc(100% - 28px))` }}
            >
              {formatDuration(Math.max(0, (dragTime ?? rangeStart + rangeLength * (hoverRatio ?? 0)) - rangeStart))}
            </span>
          ) : null}
          <div
            className="pointer-events-none absolute inset-x-0 top-1/2 -translate-y-1/2 overflow-visible rounded-full bg-on-accent/30"
            style={{ height: barActive ? 5 : 3 }}
          >
            <div className="absolute inset-y-0 left-0 rounded-full bg-on-accent/50" style={{ width: `${Math.min(100, buffered)}%` }} />
            <div className="absolute inset-y-0 left-0 rounded-full bg-on-accent" style={{ width: `${activePct}%` }} />
            {barActive && rangeLength > 0 ? (
              <span
                className="absolute top-1/2 size-3 -translate-x-1/2 -translate-y-1/2 rounded-full bg-on-accent"
                style={{ left: `${activePct}%` }}
              />
            ) : null}
          </div>
          <input
            type="range"
            min={rangeStart}
            max={rangeEnd || 0}
            step={0.1}
            value={Math.min(Math.max(dragTime ?? current, rangeStart), rangeEnd || 0)}
            onChange={(event) => {
              const next = Number(event.target.value)
              setDragTime(next)
              seekTo(next)
            }}
            onPointerDown={(event) => {
              event.stopPropagation()
              setScrubDragging(true)
              wake()
            }}
            onPointerUp={(event) => {
              setScrubDragging(false)
              setDragTime(null)
              // Give focus back to the page so keyboard shortcuts keep working after a drag.
              event.currentTarget.blur()
            }}
            onPointerCancel={() => {
              setScrubDragging(false)
              setDragTime(null)
            }}
            onBlur={() => {
              setScrubDragging(false)
              setDragTime(null)
            }}
            disabled={rangeLength <= 0}
            aria-label="Seek"
            aria-valuetext={`${formatDuration(Math.max(0, (dragTime ?? current) - rangeStart))} of ${formatDuration(rangeLength)}`}
            className="absolute inset-x-0 top-0 z-10 h-full w-full cursor-pointer touch-none appearance-none bg-transparent opacity-0 disabled:cursor-default"
          />
        </div>

        <div className="mt-0.5 flex items-center gap-0.5">
          <button type="button" onClick={togglePlay} aria-label={playing ? 'Pause video' : 'Play video'} className={CTRL}>
            {playing ? <Pause size={22} fill="currentColor" aria-hidden="true" /> : <Play size={22} fill="currentColor" aria-hidden="true" />}
          </button>
          <button type="button" onClick={() => skipBy(-10)} aria-label="Skip back 10 seconds" className={CTRL}>
            <span className="relative grid place-items-center">
              <RotateCcw size={21} strokeWidth={1.9} aria-hidden="true" />
              <span aria-hidden="true" className="absolute text-micro font-bold leading-none tabular-nums">
                10
              </span>
            </span>
          </button>
          <button type="button" onClick={() => skipBy(10)} aria-label="Skip forward 10 seconds" className={CTRL}>
            <span className="relative grid place-items-center">
              <RotateCw size={21} strokeWidth={1.9} aria-hidden="true" />
              <span aria-hidden="true" className="absolute text-micro font-bold leading-none tabular-nums">
                10
              </span>
            </span>
          </button>
          {nextVideo ? (
            <button type="button" onClick={playNext} aria-label={`Next video: ${nextVideo.title ?? nextVideo.caption}`} className={CTRL}>
              <SkipForward size={21} strokeWidth={1.9} aria-hidden="true" />
            </button>
          ) : null}
          <span className="ml-1 hidden whitespace-nowrap text-micro font-medium tabular-nums text-on-accent/90 min-[340px]:inline sm:text-meta sm:font-normal" aria-live="off">
            {formatDuration(Math.max(0, current - rangeStart))} / {formatDuration(rangeLength)}
          </span>

          <div className="ml-auto flex items-center gap-0.5">
            <div
              className="relative flex items-center"
              onPointerEnter={(event) => {
                if (event.pointerType === 'mouse') setVolOpen(true)
              }}
              onPointerLeave={(event) => {
                if (event.pointerType === 'mouse' && !volDraggingRef.current) setVolOpen(false)
              }}
              onFocus={() => setVolOpen(true)}
              onBlur={(event) => {
                if (!event.currentTarget.contains(event.relatedTarget as Node | null) && !volDraggingRef.current && !volKeepRef.current) {
                  setVolOpen(false)
                }
              }}
            >
              <button
                type="button"
                onClick={toggleMute}
                aria-label={muted ? 'Unmute' : 'Mute'}
                aria-pressed={muted}
                className={CTRL}
              >
                {muted || volume === 0 ? <VolumeX size={21} aria-hidden="true" /> : <Volume2 size={21} aria-hidden="true" />}
              </button>
              <div
                className={cn(
                  'flex items-center overflow-hidden',
                  !reducedMotion && 'transition-[width,opacity] duration-150 ease-out',
                  volOpen ? 'w-[68px] opacity-100' : 'w-0 opacity-0',
                )}
              >
                <input
                  type="range"
                  min={0}
                  max={1}
                  step={0.05}
                  value={muted ? 0 : volume}
                  onChange={(event) => changeVolume(Number(event.target.value))}
                  onPointerDown={() => {
                    volDraggingRef.current = true
                    setVolOpen(true)
                  }}
                  onPointerUp={(event) => {
                    volDraggingRef.current = false
                    // Release focus for shortcuts but keep the slider open while the pointer stays on it.
                    volKeepRef.current = true
                    event.currentTarget.blur()
                    volKeepRef.current = false
                  }}
                  onPointerCancel={() => {
                    volDraggingRef.current = false
                  }}
                  onBlur={() => {
                    volDraggingRef.current = false
                  }}
                  aria-label="Volume"
                  aria-valuetext={`${Math.round((muted ? 0 : volume) * 100)}%`}
                  className="h-6 w-[64px] shrink-0 cursor-pointer"
                  style={{ accentColor: 'var(--accent)' }}
                />
              </div>
            </div>

            <button
              type="button"
              onClick={() => setCaptions((on) => !on)}
              aria-label={captions ? 'Turn captions off' : 'Turn captions on'}
              aria-pressed={captions}
              className={cn(CTRL, 'text-meta font-semibold', !captions && 'text-on-accent/60')}
            >
              CC
            </button>

            <div className="relative">
              <button
                type="button"
                onClick={() => {
                  setSpeedOpen((open) => !open)
                  wake()
                }}
                aria-haspopup="menu"
                aria-expanded={speedOpen}
                aria-label={`Playback speed ${rateLabel(rate)}`}
                className={cn(CTRL, 'px-0.5 text-micro font-semibold tabular-nums sm:px-1 sm:text-meta')}
              >
                {rate}x
              </button>
              {speedOpen ? (
                <>
                  <button
                    type="button"
                    aria-label="Close speed menu"
                    tabIndex={-1}
                    onClick={() => setSpeedOpen(false)}
                    className="fixed inset-0 z-20 cursor-default"
                  />
                  <div
                    role="menu"
                    aria-label="Playback speed"
                    className="absolute bottom-full right-0 z-30 mb-2 w-36 overflow-hidden rounded-md border border-line bg-surface py-1 text-text"
                  >
                    {RATES.map((value) => {
                      const active = value === rate
                      return (
                        <button
                          key={value}
                          type="button"
                          role="menuitemradio"
                          aria-checked={active}
                          onClick={() => {
                            applyRate(value, true)
                            setSpeedOpen(false)
                          }}
                          className={cn(
                            'flex h-9 w-full items-center justify-between px-3 text-left text-body-sm transition-colors duration-[120ms] hover:bg-surface-2',
                            active ? 'font-semibold text-text' : 'text-text-2',
                          )}
                        >
                          {rateLabel(value)}
                          {active ? <Check size={15} aria-hidden="true" /> : null}
                        </button>
                      )
                    })}
                  </div>
                </>
              ) : null}
            </div>

            {pipSupported ? (
              <button type="button" onClick={() => void togglePip()} aria-label="Picture in picture" className={cn(CTRL, 'hidden sm:grid')}>
                <PictureInPicture size={21} aria-hidden="true" />
              </button>
            ) : null}

            <button
              type="button"
              onClick={toggleFullscreen}
              aria-label={fullscreen ? 'Exit fullscreen' : 'Enter fullscreen'}
              className={CTRL}
            >
              {fullscreen ? <Minimize size={21} aria-hidden="true" /> : <Maximize size={21} aria-hidden="true" />}
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}
