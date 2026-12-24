import { Link } from 'react-router'
import { MOODS } from '../../config'
import { cn } from '../../lib/cn'
import { MOOD_ICONS } from '../../lib/moodIcons'

/**
 * Quiet mood tags under a card caption. Small icon and text only, no boxes.
 * Each one opens that mood's feed at /mood/:name.
 */
export function MoodTags({ mood, className }: { mood: string[]; className?: string }) {
  const picked = MOODS.filter((entry) => mood.includes(entry.id))
  if (picked.length === 0) return null
  return (
    <div className={cn('flex flex-wrap items-center gap-x-3 gap-y-1 px-4 pt-1 md:px-0', className)}>
      {picked.map((entry) => {
        const Icon = MOOD_ICONS[entry.id]
        return (
          <Link
            key={entry.id}
            to={`/mood/${entry.id}`}
            className="inline-flex items-center gap-1 rounded-xs text-meta leading-[18px] text-text-3 transition-colors duration-[120ms] ease-out hover:text-accent"
          >
            <Icon size={13} strokeWidth={1.75} aria-hidden="true" />
            {entry.label}
          </Link>
        )
      })}
    </div>
  )
}
