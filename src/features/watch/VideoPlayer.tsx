import { Maximize, Minimize, Pause, Play, Volume2, VolumeX } from 'lucide-react'
import { useEffect, useRef, useState, type KeyboardEvent } from 'react'
import { cn } from '../../lib/cn'
import { formatDuration } from '../../lib/format'
import { actions, useAppState } from '../../store/appStore'
import type { ContentItem } from '../../types/models'

const RATES = [0.5, 0.75, 1, 1.25, 1.5, 2]

function normalizeRate(value: number): number {
  if (!Number.isFinite(value)) return 1
  const clamped = Math.min(2, Math.max(0.5, value))
  // Snap to a quarter step so the label and the speed list always agree.
  return Math.round(clamped * 4) / 4
}

/**
 * Custom player for long videos: play and pause, seek bar with loaded buffer, time,
 * volume and mute, playback speed and fullscreen. Muted by default from settings.
 * Progress is saved to the store so a reload resumes near the last position.
 */
export function VideoPlayer({ video, onEnded }: { video: ContentItem; onEnded?: () => void }) {
  const state = useAppState()
  const media = video.media[0]
  const videoRef = useRef<HTMLVideoElement>(null)
  const containerRef = useRef<HTMLDivElement>(null)
  const savedRef = useRef(state.watchProgress)
  savedRef.current = state.watchProgress
  const mutedRef = useRef(state.settings.mutedByDefault)
  const autoplayRef = useRef(state.settings.autoplay)
  autoplayRef.current = state.settings.autoplay
  const volumeRef = useRef(0.8)
  const initialRate = normalizeRate(state.settings.defaultSpeed)
  const rateRef = useRef(initialRate)
  const [playing, setPlaying] = useState(false)
  const [current, setCurrent] = useState(0)
  const [duration, setDuration] = useState(0)
  const [buffered, setBuffered] = useState(0)
  const [muted, setMuted] = useState(state.settings.mutedByDefault)
  const [volume, setVolume] = useState(0.8)
  const [rate, setRate] = useState(initialRate)
  const [fullscreen, setFullscreen] = useState(false)
  const [captions, setCaptions] = useState(state.settings.captionsDefault)
  mutedRef.current = muted
  volumeRef.current = volume
  rateRef.current = rate

  // New source: load it, resume saved progress, and start muted playback.
  useEffect(() => {
    const el = videoRef.current
    if (!el) return
    setCurrent(0)
    setDuration(0)
    setBuffered(0)
    setPlaying(false)
    el.load()
    const saved = savedRef.current.find((entry) => entry.contentId === video.id)
    const onMeta = () => {
      const total = Number.isFinite(el.duration) ? el.duration : 0
      setDuration(total)
      if (saved && !saved.completed && saved.positionSec > 2 && saved.positionSec < total - 2) {
        try {
          el.currentTime = saved.positionSec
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

  // Save progress once a second while playing, and once more when playback stops.
  useEffect(() => {
    if (!playing) return
    const save = () => {
      const el = videoRef.current
      if (!el || !Number.isFinite(el.duration) || el.duration <= 0 || el.currentTime <= 0.1) return
      actions.setWatchProgress(video.id, el.currentTime, el.duration, el.currentTime >= el.duration - 0.5)
    }
    const timer = window.setInterval(save, 1000)
    return () => {
      window.clearInterval(timer)
      save()
    }
  }, [playing, video.id])

  useEffect(() => {
    const onChange = () => setFullscreen(document.fullscreenElement === containerRef.current)
    document.addEventListener('fullscreenchange', onChange)
    return () => document.removeEventListener('fullscreenchange', onChange)
  }, [])

  const togglePlay = () => {
    const el = videoRef.current
    if (!el) return
    if (el.paused) {
      if (el.ended || (Number.isFinite(el.duration) && el.currentTime >= el.duration - 0.05)) el.currentTime = 0
      el.play().catch(() => setPlaying(false))
    } else {
      el.pause()
    }
  }

  const seekTo = (value: number) => {
    const el = videoRef.current
    if (!el || !Number.isFinite(el.duration) || el.duration <= 0) return
    const next = Math.max(0, Math.min(el.duration, value))
    el.currentTime = next
    setCurrent(next)
  }

  const toggleMute = () => {
    const next = !muted
    setMuted(next)
    if (videoRef.current) videoRef.current.muted = next
    actions.updateSettings({ mutedByDefault: next })
  }

  const changeVolume = (value: number) => {
    setVolume(value)
    const el = videoRef.current
    if (!el) return
    el.volume = value
    if (value > 0 && muted) {
      setMuted(false)
      el.muted = false
      actions.updateSettings({ mutedByDefault: false })
    }
  }

  const cycleRate = () => {
    const next = RATES[(RATES.indexOf(rate) + 1) % RATES.length] ?? 1
    setRate(next)
    if (videoRef.current) videoRef.current.playbackRate = next
  }

  const toggleFullscreen = () => {
    if (document.fullscreenElement) {
      void document.exitFullscreen()
    } else if (containerRef.current?.requestFullscreen) {
      containerRef.current.requestFullscreen().catch(() => {})
    }
  }

  const onKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    const target = event.target as HTMLElement
    if (target.closest('input, select, textarea, button, a')) return
    if (event.key === ' ' || event.key === 'k' || event.key === 'K') {
      event.preventDefault()
      togglePlay()
    } else if (event.key === 'ArrowRight') {
      event.preventDefault()
      seekTo((videoRef.current?.currentTime ?? 0) + 5)
    } else if (event.key === 'ArrowLeft') {
      event.preventDefault()
      seekTo((videoRef.current?.currentTime ?? 0) - 5)
    } else if (event.key === 'm' || event.key === 'M') {
      event.preventDefault()
      toggleMute()
    } else if (event.key === 'f' || event.key === 'F') {
      event.preventDefault()
      toggleFullscreen()
    }
  }

  const updateBuffered = () => {
    const el = videoRef.current
    if (!el || !Number.isFinite(el.duration) || el.duration <= 0 || el.buffered.length === 0) return
    setBuffered((el.buffered.end(el.buffered.length - 1) / el.duration) * 100)
  }

  if (!media) return null

  const captionText = (video.caption || video.title || 'No captions for this video.').trim()

  return (
    <div
      ref={containerRef}
      role="region"
      aria-label={`Video player: ${video.title ?? 'video'}`}
      tabIndex={0}
      onKeyDown={onKeyDown}
      className={cn(
        'group relative aspect-video w-full overflow-hidden bg-surface-2 outline-none focus-visible:outline-2 focus-visible:outline-accent md:rounded-md',
        fullscreen && 'flex h-dvh w-screen items-center justify-center rounded-none bg-bg',
      )}
    >
      <video
        ref={videoRef}
        src={media.url}
        poster={media.posterUrl}
        muted={muted}
        playsInline
        preload={state.settings.dataSaver ? 'metadata' : 'auto'}
        aria-label={media.alt}
        onClick={togglePlay}
        onDoubleClick={toggleFullscreen}
        onLoadedMetadata={(event) => setDuration(Number.isFinite(event.currentTarget.duration) ? event.currentTarget.duration : 0)}
        onTimeUpdate={(event) => {
          setCurrent(event.currentTarget.currentTime)
          updateBuffered()
        }}
        onProgress={updateBuffered}
        onPlay={() => setPlaying(true)}
        onPause={() => setPlaying(false)}
        onEnded={() => {
          setPlaying(false)
          const el = videoRef.current
          if (el && Number.isFinite(el.duration) && el.duration > 0) actions.setWatchProgress(video.id, el.duration, el.duration, true)
          onEnded?.()
        }}
        className="size-full cursor-pointer object-contain"
      />

      {!playing ? (
        <button
          type="button"
          onClick={togglePlay}
          aria-label="Play video"
          className="absolute left-1/2 top-1/2 z-10 grid size-16 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full bg-scrim-strong/80 text-on-accent transition-transform duration-150 hover:scale-105"
        >
          <Play size={30} fill="currentColor" className="translate-x-0.5" aria-hidden="true" />
        </button>
      ) : null}

      {captions ? (
        <div className="pointer-events-none absolute inset-x-4 bottom-[76px] z-10 flex justify-center">
          <p className="max-w-[92%] rounded-xs bg-scrim-strong px-2.5 py-1 text-center text-meta text-on-accent">
            {captionText}
          </p>
        </div>
      ) : null}

      <div className="absolute inset-x-0 bottom-0 z-20 bg-gradient-to-t from-scrim-strong/95 via-scrim-strong/60 to-transparent px-3 pb-2 pt-10 text-on-accent">
        <div className="relative flex h-5 items-center rounded-full focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-accent">
          <div className="pointer-events-none absolute inset-x-0 top-1/2 h-1 -translate-y-1/2 overflow-hidden rounded-full bg-on-accent/25">
            <div className="absolute inset-y-0 left-0 bg-on-accent/40" style={{ width: `${Math.min(100, buffered)}%` }} />
            <div
              className="absolute inset-y-0 left-0 bg-on-accent"
              style={{ width: `${duration > 0 ? Math.min(100, (current / duration) * 100) : 0}%` }}
            />
          </div>
          <input
            type="range"
            min={0}
            max={duration || 0}
            step={0.1}
            value={Math.min(current, duration || 0)}
            onChange={(event) => seekTo(Number(event.target.value))}
            disabled={duration <= 0}
            aria-label="Seek"
            aria-valuetext={`${formatDuration(current)} of ${formatDuration(duration)}`}
            className="absolute inset-0 h-full w-full cursor-pointer opacity-0 disabled:cursor-default"
          />
        </div>

        <div className="mt-1 flex items-center gap-1.5">
          <button
            type="button"
            onClick={togglePlay}
            aria-label={playing ? 'Pause video' : 'Play video'}
            className="grid size-10 place-items-center rounded-full transition-colors duration-[120ms] hover:bg-on-accent/15"
          >
            {playing ? <Pause size={22} fill="currentColor" aria-hidden="true" /> : <Play size={22} fill="currentColor" aria-hidden="true" />}
          </button>
          <span className="text-meta tabular-nums text-on-accent/90">
            {formatDuration(current)} / {formatDuration(duration)}
          </span>
          <div className="ml-auto flex items-center gap-1">
            <button
              type="button"
              onClick={toggleMute}
              aria-label={muted ? 'Unmute' : 'Mute'}
              aria-pressed={muted}
              className="grid size-10 place-items-center rounded-full transition-colors duration-[120ms] hover:bg-on-accent/15"
            >
              {muted || volume === 0 ? <VolumeX size={20} aria-hidden="true" /> : <Volume2 size={20} aria-hidden="true" />}
            </button>
            <input
              type="range"
              min={0}
              max={1}
              step={0.05}
              value={muted ? 0 : volume}
              onChange={(event) => changeVolume(Number(event.target.value))}
              aria-label="Volume"
              className="h-1 w-14 cursor-pointer sm:w-20"
              style={{ accentColor: 'var(--accent)' }}
            />
            <button
              type="button"
              onClick={() => setCaptions((on) => !on)}
              aria-label={captions ? 'Turn captions off' : 'Turn captions on'}
              aria-pressed={captions}
              className={cn(
                'h-10 min-w-10 rounded-full px-2 text-meta font-semibold transition-colors duration-[120ms] hover:bg-on-accent/15',
                captions ? 'text-on-accent' : 'text-on-accent/60',
              )}
            >
              CC
            </button>
            <button
              type="button"
              onClick={cycleRate}
              aria-label={`Playback speed ${rate}x`}
              className="h-10 min-w-10 rounded-full px-2 text-meta font-semibold tabular-nums transition-colors duration-[120ms] hover:bg-on-accent/15"
            >
              {rate}x
            </button>
            <button
              type="button"
              onClick={toggleFullscreen}
              aria-label={fullscreen ? 'Exit fullscreen' : 'Enter fullscreen'}
              className="grid size-10 place-items-center rounded-full transition-colors duration-[120ms] hover:bg-on-accent/15"
            >
              {fullscreen ? <Minimize size={20} aria-hidden="true" /> : <Maximize size={20} aria-hidden="true" />}
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}
