import { Check, Music, Pause, Play, Search, X } from 'lucide-react'
import { useEffect, useMemo, useRef, useState } from 'react'
import { Sheet } from '../../components/ui/Sheet'
import { SOUNDS } from '../../data/seed/sounds'
import { cn } from '../../lib/cn'
import { formatDuration } from '../../lib/format'
import { normalizeQuery } from '../../lib/search'
import { stopSound, toggleSound, usePlayingSoundId } from '../../lib/soundPlayer'

interface SoundPickerSheetProps {
  open: boolean
  onClose: () => void
  selectedId: string | null
  onSelect: (soundId: string | null) => void
}

/**
 * "Add sound" picker for Create: the bundled demo library with search, preview and a
 * choice that is saved on the draft and on the published post.
 */
export function SoundPickerSheet({ open, onClose, selectedId, onSelect }: SoundPickerSheetProps) {
  const [query, setQuery] = useState('')
  const playingId = usePlayingSoundId()
  const inputRef = useRef<HTMLInputElement>(null)

  // Closing the picker stops a preview so it does not keep playing in the background.
  useEffect(() => {
    if (!open) {
      stopSound()
      setQuery('')
    }
  }, [open])

  const matches = useMemo(() => {
    const needle = normalizeQuery(query)
    if (!needle) return SOUNDS
    return SOUNDS.filter((sound) => sound.title.toLowerCase().includes(needle) || sound.artist.toLowerCase().includes(needle))
  }, [query])

  const choose = (id: string | null) => {
    stopSound()
    onSelect(id)
  }

  return (
    <Sheet open={open} onClose={onClose} title="Add sound" description="Demo tracks bundled with Vela">
      <div className="relative flex items-center">
        <Search size={18} strokeWidth={1.75} aria-hidden="true" className="pointer-events-none absolute left-3 text-text-3" />
        <input
          ref={inputRef}
          type="text"
          inputMode="search"
          enterKeyHint="search"
          autoComplete="off"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder="Search tracks and artists"
          aria-label="Search sounds"
          className="h-10 w-full rounded-sm border border-line bg-surface-2 pl-9 pr-10 text-body text-text transition-colors duration-[120ms] ease-out placeholder:text-text-3 focus:border-accent focus:bg-surface focus-visible:outline-none"
        />
        {query ? (
          <button
            type="button"
            onClick={() => {
              setQuery('')
              inputRef.current?.focus()
            }}
            aria-label="Clear sound search"
            className="absolute right-1 grid size-8 place-items-center rounded-sm text-text-2 transition-colors duration-[120ms] hover:bg-surface-3 hover:text-text"
          >
            <X size={18} strokeWidth={1.75} aria-hidden="true" />
          </button>
        ) : null}
      </div>

      <ul className="mt-3 flex flex-col divide-y divide-line border-y border-line">
        <li className="flex items-center gap-1">
          <button
            type="button"
            onClick={() => choose(null)}
            aria-pressed={selectedId === null}
            className="flex min-w-0 flex-1 items-center gap-3 rounded-sm px-1 py-2.5 text-left transition-colors duration-[120ms] hover:bg-surface-2"
          >
            <span className="grid size-11 shrink-0 place-items-center rounded-sm border border-line bg-surface-2 text-text-2">
              <Music size={18} strokeWidth={1.75} aria-hidden="true" />
            </span>
            <span className="min-w-0 flex-1">
              <span className="block truncate text-body-sm font-medium text-text">Original audio</span>
              <span className="block truncate text-meta text-text-2">No added sound</span>
            </span>
            {selectedId === null ? <Check size={18} strokeWidth={2} className="shrink-0 text-accent" aria-hidden="true" /> : null}
          </button>
        </li>
        {matches.map((sound) => {
          const selected = selectedId === sound.id
          const playing = playingId === sound.id
          return (
            <li key={sound.id} className="flex items-center gap-1">
              <button
                type="button"
                onClick={() => choose(sound.id)}
                aria-pressed={selected}
                className="flex min-w-0 flex-1 items-center gap-3 rounded-sm px-1 py-2.5 text-left transition-colors duration-[120ms] hover:bg-surface-2"
              >
                <img src={sound.coverUrl} alt="" className="size-11 shrink-0 rounded-sm border border-line object-cover" />
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-body-sm font-medium text-text">{sound.title}</span>
                  <span className="block truncate text-meta text-text-2">
                    {sound.artist} · {formatDuration(sound.durationSec)}
                  </span>
                </span>
                {selected ? <Check size={18} strokeWidth={2} className="shrink-0 text-accent" aria-hidden="true" /> : null}
              </button>
              <button
                type="button"
                onClick={() => toggleSound(sound)}
                aria-label={playing ? `Pause preview of ${sound.title}` : `Preview ${sound.title}`}
                aria-pressed={playing}
                className={cn(
                  'grid size-9 shrink-0 place-items-center rounded-full border transition-colors duration-[120ms] ease-out active:scale-95',
                  playing ? 'border-accent/40 bg-accent-soft text-accent' : 'border-line bg-surface-2 text-text hover:bg-surface-3',
                )}
              >
                {playing ? <Pause size={14} fill="currentColor" aria-hidden="true" /> : <Play size={14} fill="currentColor" aria-hidden="true" className="translate-x-px" />}
              </button>
            </li>
          )
        })}
      </ul>
      {matches.length === 0 ? (
        <p className="py-8 text-center text-body-sm text-text-2">No sounds match “{query.trim()}”.</p>
      ) : null}
      <p className="mt-3 text-meta text-text-2">Tap Preview to hear a track. Pick a track to add its credit to your post.</p>
    </Sheet>
  )
}
