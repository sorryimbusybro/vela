import { CirclePlay, Pause, Scissors, Users } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router'
import { contentPath } from '../../lib/links'
import { useAppState } from '../../store/appStore'
import { getContentById, getUser } from '../../store/selectors'
import type { ContentItem } from '../../types/models'

function useVideoTimeSync(primary: HTMLVideoElement | null, secondary: HTMLVideoElement | null, active: boolean) {
  useEffect(() => {
    if (!active) return
    const timer = window.setInterval(() => {
      if (!primary || !secondary) return
      if (!primary.paused && secondary.paused && secondary.readyState >= 2) void secondary.play().catch(() => undefined)
      if (primary.paused && !secondary.paused) secondary.pause()
    }, 300)
    return () => window.clearInterval(timer)
  }, [primary, secondary, active])
}

/**
 * Duet and stitch player used on Watch in place of the normal player.
 * Duet: the source clip and your clip play side by side, both looping.
 * Stitch: the picked segment of the source plays first, then your clip plays in full, then it loops.
 */
export function DuetStage({ video }: { video: ContentItem }) {
  const state = useAppState()
  const isDuet = !!video.duetOfId
  const sourceId = isDuet ? video.duetOfId : video.stitchOfId
  const source = sourceId ? getContentById(state, sourceId) : undefined
  const sourceMedia = source?.media.find((entry) => entry.type === 'video')
  const ownMedia = video.media.find((entry) => entry.type === 'video')
  const sourceAuthor = source ? getUser(state, source.authorId) : undefined
  const ownAuthor = getUser(state, video.authorId)
  const sourceRef = useRef<HTMLVideoElement>(null)
  const ownRef = useRef<HTMLVideoElement>(null)
  const [playing, setPlaying] = useState(false)
  const [phase, setPhase] = useState<'source' | 'own'>(isDuet ? 'own' : 'source')
  const segmentStart = Math.max(0, video.stitchStartSec ?? 0)
  const segmentEnd = Math.max(segmentStart + 0.5, video.stitchEndSec ?? segmentStart + 5)
  useVideoTimeSync(sourceRef.current, ownRef.current, isDuet && playing)

  // Stitch: run the source segment, then hand over to the own clip.
  useEffect(() => {
    if (isDuet) return
    const own = ownRef.current
    const src = sourceRef.current
    if (!own || !src) return
    if (playing) {
      if (phase === 'source') {
        if (!sourceMedia) {
          own.currentTime = 0
          void own.play().catch(() => undefined)
          return
        }
        try {
          if (Math.abs(src.currentTime - segmentStart) > 0.35) src.currentTime = segmentStart
        } catch {
          // Ignore a refused seek.
        }
        own.pause()
        void src.play().catch(() => undefined)
      } else {
        src.pause()
        if (own.currentTime >= (own.duration || 0) - 0.05) own.currentTime = 0
        void own.play().catch(() => undefined)
      }
    } else {
      src.pause()
      own.pause()
    }
  }, [isDuet, playing, phase, sourceMedia, segmentStart, segmentEnd])

  const toggle = () => {
    setPlaying((prev) => {
      const next = !prev
      if (isDuet) {
        const a = sourceRef.current
        const b = ownRef.current
        if (next) {
          a?.play().catch(() => undefined)
          b?.play().catch(() => undefined)
        } else {
          a?.pause()
          b?.pause()
        }
      }
      return next
    })
  }

  const restart = () => {
    setPhase(isDuet ? 'own' : 'source')
    setPlaying(false)
    window.setTimeout(() => {
      const a = sourceRef.current
      const b = ownRef.current
      if (a) a.currentTime = isDuet ? 0 : segmentStart
      if (b) b.currentTime = 0
      setPlaying(true)
      if (isDuet) {
        a?.play().catch(() => undefined)
        b?.play().catch(() => undefined)
      }
    }, 30)
  }

  return (
    <div className="w-full border-b border-line bg-scrim-strong md:rounded-md md:border">
      <div className="relative aspect-video w-full overflow-hidden bg-scrim-strong md:rounded-md">
        {isDuet ? (
          <div className="grid size-full grid-cols-2 gap-px bg-scrim-strong">
            <div className="relative min-w-0 overflow-hidden bg-black">
              {sourceMedia ? (
                <video
                  ref={sourceRef}
                  src={sourceMedia.url}
                  poster={sourceMedia.posterUrl}
                  muted
                  loop
                  playsInline
                  preload="metadata"
                  className="size-full object-cover"
                />
              ) : (
                <span className="grid size-full place-items-center px-3 text-center text-meta text-on-accent/80">Source clip is not on this device</span>
              )}
              <span className="absolute left-2 top-2 inline-flex items-center gap-1 rounded-full bg-scrim-strong/75 px-2 py-0.5 text-[11px] font-semibold text-on-accent">
                <Users size={12} strokeWidth={2} aria-hidden="true" />
                @{sourceAuthor?.handle ?? 'source'}
              </span>
            </div>
            <div className="relative min-w-0 overflow-hidden bg-black">
              {ownMedia ? (
                <video
                  ref={ownRef}
                  src={ownMedia.url}
                  poster={ownMedia.posterUrl}
                  playsInline
                  preload="metadata"
                  className="size-full object-cover"
                  onEnded={() => {
                    const el = ownRef.current
                    if (!el) return
                    el.currentTime = 0
                    void el.play().catch(() => undefined)
                  }}
                />
              ) : null}
              <span className="absolute left-2 top-2 inline-flex items-center gap-1 rounded-full bg-scrim-strong/75 px-2 py-0.5 text-[11px] font-semibold text-on-accent">
                <Users size={12} strokeWidth={2} aria-hidden="true" />
                @{ownAuthor?.handle ?? 'you'}
              </span>
            </div>
          </div>
        ) : (
          <div className="relative size-full bg-black">
            {sourceMedia ? (
              <video
                ref={sourceRef}
                src={sourceMedia.url}
                poster={sourceMedia.posterUrl}
                playsInline
                preload="metadata"
                className={`absolute inset-0 size-full object-contain ${phase === 'source' ? '' : 'invisible'}`}
                onTimeUpdate={(event) => {
                  const el = event.currentTarget
                  if (el.currentTime >= segmentEnd - 0.02) {
                    el.pause()
                    setPhase('own')
                  }
                }}
                onEnded={() => setPhase('own')}
              />
            ) : null}
            {ownMedia ? (
              <video
                ref={ownRef}
                src={ownMedia.url}
                poster={ownMedia.posterUrl}
                playsInline
                preload="metadata"
                className={`absolute inset-0 size-full object-contain ${phase === 'own' ? '' : 'invisible'}`}
                onEnded={() => {
                  setPhase('source')
                  const el = ownRef.current
                  if (el) el.currentTime = 0
                  const src = sourceRef.current
                  if (src) {
                    try {
                      src.currentTime = segmentStart
                    } catch {
                      // Ignore.
                    }
                    void src.play().catch(() => undefined)
                  }
                }}
              />
            ) : null}
          </div>
        )}

        {!playing ? (
          <button
            type="button"
            onClick={toggle}
            aria-label={isDuet ? 'Play duet' : 'Play stitch'}
            className="absolute inset-0 z-10 grid place-items-center bg-scrim-strong/35 text-on-accent"
          >
            <span className="grid size-14 place-items-center rounded-full bg-scrim-strong/70">
              <CirclePlay size={32} strokeWidth={1.6} aria-hidden="true" />
            </span>
          </button>
        ) : null}

        <div className="absolute bottom-2 left-2 right-2 z-10 flex items-center gap-2">
          <span className="inline-flex items-center gap-1 rounded-full bg-scrim-strong/80 px-2.5 py-1 text-[11px] font-semibold text-on-accent">
            {isDuet ? <Users size={12} strokeWidth={2} aria-hidden="true" /> : <Scissors size={12} strokeWidth={2} aria-hidden="true" />}
            {isDuet ? 'Duet' : phase === 'source' ? `Stitch · source ${Math.round(segmentStart)}s–${Math.round(segmentEnd)}s` : 'Stitch · your clip'}
          </span>
          <span className="inline-flex min-w-0 items-center gap-1 truncate rounded-full bg-scrim-strong/80 px-2.5 py-1 text-[11px] font-medium text-on-accent">
            {isDuet ? null : (
              <Link to={source ? contentPath(source) : '#'} className="truncate hover:underline">
                @{sourceAuthor?.handle ?? 'source'}
              </Link>
            )}
            {isDuet ? (
              <span className="truncate">@{sourceAuthor?.handle ?? 'source'} + @{ownAuthor?.handle ?? 'you'}</span>
            ) : (
              <>
                {' '}+ @{ownAuthor?.handle ?? 'you'}
              </>
            )}
          </span>
          <span className="ml-auto flex items-center gap-1">
            {playing ? (
              <button
                type="button"
                onClick={toggle}
                aria-label="Pause"
                className="grid size-10 place-items-center rounded-full bg-scrim-strong/80 text-on-accent hover:bg-scrim-strong"
              >
                <Pause size={17} strokeWidth={2} aria-hidden="true" />
              </button>
            ) : null}
            <button
              type="button"
              onClick={restart}
              className="h-10 rounded-full bg-scrim-strong/80 px-3 text-meta font-semibold text-on-accent hover:bg-scrim-strong"
            >
              Replay
            </button>
          </span>
        </div>
      </div>
    </div>
  )
}
