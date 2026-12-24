import { Link } from 'react-router'
import { MOODS } from '../../config'
import { MOOD_ICONS } from '../../lib/moodIcons'

/** Small mood chips under a feed card. Each one opens that mood's feed at /mood/:name. */
export function MoodTags({ mood }: { mood: string[] }) {
  const picked = MOODS.filter((entry) => mood.includes(entry.id))
  if (picked.length === 0) return null
  return (
    <div className="flex flex-wrap items-center gap-1.5 px-4 pt-2 md:px-0">
      {picked.map((entry) => {
        const Icon = MOOD_ICONS[entry.id]
        return (
          <Link
            key={entry.id}
            to={`/mood/${entry.id}`}
            className="inline-flex h-6 items-center gap-1 rounded-full border border-line bg-surface-2 px-2.5 text-meta font-medium text-text-2 transition-colors duration-[120ms] hover:border-accent/40 hover:bg-accent-soft hover:text-accent"
          >
            <Icon size={12} strokeWidth={1.75} aria-hidden="true" />
            {entry.label}
          </Link>
        )
      })}
    </div>
  )
}
