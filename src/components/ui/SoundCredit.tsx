import { Music, Pause, Play } from 'lucide-react'
import { useEffect, useRef, useState, type CSSProperties } from 'react'
import { Link } from 'react-router'
import { SOUNDS_BY_ID } from '../../data/seed/sounds'
import { cn } from '../../lib/cn'
import { toggleSound, usePlayingSoundId } from '../../lib/soundPlayer'
import { useAppState } from '../../store/appStore'
import { getUser } from '../../store/selectors'

type Tone = 'page' | 'overlay'

/** Moving bars shown next to a credit while its sound is playing. */
export function Equalizer({ className }: { className?: string }) {
  return (
    <span aria-hidden="true" className={cn('inline-flex h-3 shrink-0 items-end gap-[2px]', className)}>
      <span className="sound-eq-bar h-full w-[2px] rounded-full bg-current" style={{ animationDelay: '0ms' }} />
      <span className="sound-eq-bar h-full w-[2px] rounded-full bg-current" style={{ animationDelay: '160ms' }} />
      <span className="sound-eq-bar h-full w-[2px] rounded-full bg-current" style={{ animationDelay: '320ms' }} />
    </span>
  )
}

/**
 * TikTok-style credit text: when a title is longer than its row, it scrolls once and rests.
 * Short titles just sit still. Reduced motion turns the scroll off.
 */
function MarqueeText({ text, tone }: { text: string; tone: Tone }) {
  const wrapRef = useRef<HTMLSpanElement>(null)
  const labelRef = useRef<HTMLSpanElement>(null)
  const [shift, setShift] = useState<{ distance: number; duration: number } | null>(null)

  useEffect(() => {
    const wrap = wrapRef.current
    const label = labelRef.current
    if (!wrap || !label) return
    const measure = () => {
      const overflow = label.scrollWidth - wrap.clientWidth
      if (overflow > 6) {
        const distance = overflow + 24
        setShift({ distance, duration: Math.max(4, distance / 32) })
      } else {
        setShift(null)
      }
    }
    measure()
    const observer = new ResizeObserver(measure)
    observer.observe(wrap)
    return () => observer.disconnect()
  }, [text])

  return (
    <span ref={wrapRef} className="relative block min-w-0 overflow-hidden">
      <span
        className={cn('flex w-max max-w-full', shift && 'sound-marquee')}
        style={
          shift
            ? ({
                '--marquee-shift': `-${shift.distance}px`,
                '--marquee-duration': `${shift.duration}s`,
              } as CSSProperties)
            : undefined
        }
      >
        <span ref={labelRef} className={cn('block whitespace-nowrap', !shift && 'truncate', tone === 'page' ? 'text-text' : 'text-on-accent')}>
          {text}
        </span>
        {shift ? (
          <span aria-hidden="true" className={cn('block whitespace-nowrap pl-6', tone === 'page' ? 'text-text' : 'text-on-accent')}>
            {text}
          </span>
        ) : null}
      </span>
    </span>
  )
}

interface SoundCreditProps {
  soundId: string | null
  authorId: string
  /** `page` sits on normal surfaces, `overlay` sits on top of video scrims (Shorts). */
  tone?: Tone
  className?: string
}

/**
 * Credit line for every post, short and video: note glyph, track and artist, a play button
 * that runs the sound on its own, and a link to the sound page. Content with no chosen
 * sound shows an Original audio credit for its author.
 */
export function SoundCredit({ soundId, authorId, tone = 'page', className }: SoundCreditProps) {
  const state = useAppState()
  const playingId = usePlayingSoundId()
  const sound = soundId ? SOUNDS_BY_ID[soundId] : undefined
  const author = getUser(state, authorId)
  const playing = !!sound && playingId === sound.id
  const overlay = tone === 'overlay'

  const label = sound ? `${sound.title} · ${sound.artist}` : `Original audio · ${author?.name ?? 'Vela'}`

  return (
    <div className={cn('flex min-w-0 items-center gap-2', className)}>
      {sound ? (
        <button
          type="button"
          onClick={() => toggleSound(sound)}
          aria-label={playing ? `Pause sound ${sound.title}` : `Play sound ${sound.title}`}
          aria-pressed={playing}
          className={cn(
            'grid shrink-0 place-items-center rounded-full border transition-colors duration-[120ms] ease-out active:scale-95',
            overlay
              ? 'size-8 border-transparent bg-scrim-strong/70 text-on-accent hover:bg-scrim-strong'
              : 'size-7 border-line bg-surface-2 text-text hover:bg-surface-3',
          )}
        >
          {playing ? (
            <Pause size={overlay ? 15 : 13} fill="currentColor" aria-hidden="true" />
          ) : (
            <Play size={overlay ? 15 : 13} fill="currentColor" aria-hidden="true" className="translate-x-px" />
          )}
        </button>
      ) : null}
      <Music size={14} strokeWidth={1.75} aria-hidden="true" className={cn('shrink-0', overlay ? 'text-on-accent/80' : 'text-text-3')} />
      {sound ? (
        <Link
          to={`/sound/${sound.id}`}
          aria-label={`Sound ${sound.title} by ${sound.artist}`}
          className={cn(
            'min-w-0 flex-1 rounded-xs text-meta hover:underline focus-visible:outline-2 focus-visible:outline-offset-2',
            overlay ? 'focus-visible:outline-on-accent' : 'focus-visible:outline-accent',
          )}
        >
          <MarqueeText text={label} tone={tone} />
        </Link>
      ) : (
        <span className={cn('min-w-0 flex-1 truncate text-meta', overlay ? 'text-on-accent/90' : 'text-text-2')}>{label}</span>
      )}
      {playing ? <Equalizer className={overlay ? 'text-on-accent' : 'text-accent'} /> : null}
    </div>
  )
}
