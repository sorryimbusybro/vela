import { Sparkles, UsersRound, type LucideIcon } from 'lucide-react'
import { Link } from 'react-router'
import { MOODS, type MoodId } from '../../config'
import { cn } from '../../lib/cn'
import { MOOD_ICONS } from '../../lib/moodIcons'

function MoodLink({
  to,
  selected,
  icon: Icon,
  children,
}: {
  to: string
  selected: boolean
  icon: LucideIcon
  children: string
}) {
  return (
    <Link
      to={to}
      aria-current={selected ? 'page' : undefined}
      className={cn(
        'inline-flex h-11 shrink-0 items-center gap-1.5 rounded-sm px-2.5 text-body-sm leading-[18px] transition-colors duration-[120ms] ease-out first:pl-4 last:pr-4',
        selected ? 'font-semibold text-accent' : 'font-medium text-text-2 hover:text-text',
      )}
    >
      <Icon size={14} strokeWidth={1.8} aria-hidden="true" className={cn('shrink-0', selected ? 'text-accent' : 'text-text-3')} />
      {children}
    </Link>
  )
}

interface MoodTabsProps {
  active: MoodId | null
  hrefFor: (mood: MoodId | null) => string
  label?: string
  /** Label of the first chip that clears the mood. Home calls it "For you". */
  firstLabel?: string
  /** Home adds a "Following" chip at the end that filters to followed accounts. */
  following?: boolean
  followingHref?: string
  className?: string
}

/**
 * Quiet mood row: text and a small icon, no boxes. The selected mood sits in the accent color,
 * so it reads as a calm second level under the main tabs instead of fighting them.
 */
export function MoodTabs({ active, hrefFor, label = 'Moods', firstLabel = 'Any mood', following = false, followingHref, className }: MoodTabsProps) {
  return (
    <nav aria-label={label} className={cn('scroll-row flex items-center gap-0.5', className)}>
      <MoodLink to={hrefFor(null)} selected={active === null} icon={Sparkles}>
        {firstLabel}
      </MoodLink>
      {MOODS.map((mood) => (
        <MoodLink key={mood.id} to={hrefFor(mood.id)} selected={active === mood.id} icon={MOOD_ICONS[mood.id]}>
          {mood.label}
        </MoodLink>
      ))}
      {followingHref ? (
        <MoodLink to={followingHref} selected={following} icon={UsersRound}>
          Following
        </MoodLink>
      ) : null}
    </nav>
  )
}
