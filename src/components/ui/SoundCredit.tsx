import { Music, Pause, Play } from 'lucide-react'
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

interface SoundCreditProps {
  soundId: string | null
  authorId: string
  /** `page` sits on normal surfaces, `overlay` sits on top of video scrims (Shorts). */
  tone?: Tone
  /** A small, still sound name line with a note icon. No disc and no spin. Tapping opens the sound page. */
  plain?: boolean
  className?: string
}

/**
 * Music credit built like a music app: a small rotating disc with the cover art, the track name
 * and artist on two clean lines. The disc plays and pauses the track and keeps its angle while
 * paused. Tapping the text opens the sound page at /sound/:id. Content with no chosen sound
 * shows an Original audio credit with the author's avatar.
 */
export function SoundCredit({ soundId, authorId, tone = 'page', plain = false, className }: SoundCreditProps) {
  const state = useAppState()
  const playingId = usePlayingSoundId()
  const sound = soundId ? SOUNDS_BY_ID[soundId] : undefined
  const author = getUser(state, authorId)
  const playing = !!sound && playingId === sound.id
  const overlay = tone === 'overlay'
  const cover = sound?.coverUrl ?? author?.avatarUrl
  const title = sound ? sound.title : 'Original audio'
  const artist = sound ? sound.artist : (author?.name ?? 'Vela')

  // Feed cards: one quiet line, no spinning cover. Tapping the name opens the sound page.
  if (plain) {
    return (
      <div className={cn('flex min-w-0 items-center gap-1.5', className)}>
        <Music size={14} strokeWidth={1.8} aria-hidden="true" className={cn('shrink-0', overlay ? 'text-on-accent/80' : 'text-text-3')} />
        {sound ? (
          <Link
            to={`/sound/${sound.id}`}
            aria-label={`Sound ${sound.title} by ${sound.artist}. Open sound page`}
            className={cn(
              'relative min-w-0 truncate rounded-xs py-1 text-meta before:absolute before:-inset-y-2 before:inset-x-0 before:content-[""] hover:underline focus-visible:outline-2 focus-visible:outline-offset-2',
              overlay ? 'text-on-accent/90 focus-visible:outline-on-accent' : 'text-text-2 hover:text-text focus-visible:outline-accent',
            )}
          >
            {sound.title} · {sound.artist}
          </Link>
        ) : (
          <span className={cn('min-w-0 truncate py-1 text-meta', overlay ? 'text-on-accent/85' : 'text-text-2')}>
            Original audio · {artist}
          </span>
        )}
      </div>
    )
  }

  const disc = (
    <span
      className={cn(
        'relative block size-9 shrink-0 overflow-hidden rounded-full border',
        overlay ? 'border-on-accent/35 bg-on-accent/15 text-on-accent' : 'border-line bg-surface-2 text-text-3',
      )}
    >
      {cover ? (
        <img
          src={cover}
          alt=""
          loading="lazy"
          decoding="async"
          draggable={false}
          className={cn('sound-disc size-full object-cover', !playing && 'sound-disc-paused')}
        />
      ) : (
        <span className="grid size-full place-items-center">
          <Music size={15} strokeWidth={1.8} aria-hidden="true" />
        </span>
      )}
      {sound ? (
        <span
          aria-hidden="true"
          className={cn(
            'absolute bottom-0 right-0 grid size-[17px] place-items-center rounded-full border',
            overlay ? 'border-transparent bg-on-accent text-text' : 'border-line bg-bg text-text',
          )}
        >
          {playing ? (
            <Pause size={8} fill="currentColor" />
          ) : (
            <Play size={8} fill="currentColor" className="translate-x-px" />
          )}
        </span>
      ) : null}
    </span>
  )

  return (
    <div className={cn('flex min-w-0 items-center gap-2.5', className)}>
      {sound ? (
        <button
          type="button"
          onClick={() => toggleSound(sound)}
          aria-label={playing ? `Pause sound ${sound.title}` : `Play sound ${sound.title}`}
          aria-pressed={playing}
          className="shrink-0 rounded-full transition-transform duration-[120ms] ease-out active:scale-95"
        >
          {disc}
        </button>
      ) : (
        disc
      )}
      {sound ? (
        <Link
          to={`/sound/${sound.id}`}
          aria-label={`Sound ${sound.title} by ${sound.artist}`}
          className={cn(
            'min-w-0 flex-1 rounded-xs focus-visible:outline-2 focus-visible:outline-offset-2',
            overlay ? 'focus-visible:outline-on-accent' : 'focus-visible:outline-accent',
          )}
        >
          <span className={cn('block truncate text-body-sm font-semibold leading-[18px]', overlay ? 'text-on-accent' : 'text-text')}>
            {title}
          </span>
          <span className={cn('block truncate text-meta leading-4', overlay ? 'text-on-accent/75' : 'text-text-2')}>
            {artist}
          </span>
        </Link>
      ) : (
        <span className="min-w-0 flex-1">
          <span className={cn('block truncate text-body-sm font-semibold leading-[18px]', overlay ? 'text-on-accent' : 'text-text')}>
            {title}
          </span>
          <span className={cn('block truncate text-meta leading-4', overlay ? 'text-on-accent/75' : 'text-text-2')}>
            {artist}
          </span>
        </span>
      )}
      {playing ? <Equalizer className={overlay ? 'text-on-accent' : 'text-accent'} /> : null}
    </div>
  )
}
