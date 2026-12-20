import { Plus } from 'lucide-react'
import { cn } from '../../lib/cn'
import { Avatar } from './Avatar'

interface StoryRingProps {
  name: string
  src?: string
  size?: 40 | 48 | 64
  seen?: boolean
  own?: boolean
  className?: string
}

/**
 * Story ring: 3px gradient stroke with a 2px background gap around the avatar.
 * Total ring adds 10px to the avatar size. Seen rings swap to the neutral line color.
 */
export function StoryRing({ name, src, size = 64, seen = false, own = false, className }: StoryRingProps) {
  return (
    <span className={cn('relative inline-flex shrink-0', className)}>
      <span
        className={cn(
          'inline-flex rounded-full p-[3px]',
          seen ? 'bg-line-strong' : 'bg-[image:var(--ring-gradient)]',
        )}
      >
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
