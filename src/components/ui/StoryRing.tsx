import { Plus } from 'lucide-react'
import { cn } from '../../lib/cn'
import { Avatar } from './Avatar'

interface StoryRingProps {
  name: string
  src?: string
  size?: 40 | 48 | 56 | 64
  seen?: boolean
  own?: boolean
  className?: string
}

/**
 * Story ring: 3px solid stroke with a 2px background gap around the avatar.
 * Unseen uses the burgundy accent; seen swaps to the neutral line color. No gradient.
 */
export function StoryRing({ name, src, size = 56, seen = false, own = false, className }: StoryRingProps) {
  return (
    <span className={cn('relative inline-flex shrink-0', className)}>
      <span className={cn('inline-flex rounded-full p-[3px]', seen ? 'bg-line-strong' : 'bg-accent')}>
        <span className="inline-flex rounded-full bg-bg p-[2px]">
          <Avatar name={name} src={src} size={size} />
        </span>
      </span>
      {own ? (
        <span
          aria-hidden="true"
          className="absolute -bottom-0.5 -right-0.5 grid size-5 place-items-center rounded-full border-2 border-bg bg-accent-fill text-on-accent"
        >
          <Plus size={12} strokeWidth={3} />
        </span>
      ) : null}
    </span>
  )
}
