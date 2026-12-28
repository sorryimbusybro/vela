import { FileX, ImageOff } from 'lucide-react'
import { cn } from '../../lib/cn'
import type { Media } from '../../types/models'

/**
 * Clear state for a post whose file is no longer on this device. Sits where the photo or video
 * would sit, so the card keeps its shape and the person sees why nothing plays.
 */
export function MissingMedia({ type = 'video', className }: { type?: Media['type']; className?: string }) {
  const Icon = type === 'image' ? ImageOff : FileX
  return (
    <div
      role="status"
      className={cn(
        'flex size-full flex-col items-center justify-center gap-1.5 rounded-[inherit] border border-dashed border-line bg-surface-2 px-5 py-6 text-center',
        className,
      )}
    >
      <span aria-hidden="true" className="mb-0.5 grid size-11 place-items-center rounded-full border border-line bg-surface text-text-2">
        <Icon size={20} strokeWidth={1.75} />
      </span>
      <p className="text-body-sm font-semibold text-text">Media missing on this device</p>
      <p className="max-w-[260px] text-meta text-text-2">
        {type === 'image' ? 'This photo' : 'This clip'} is no longer in local storage, so it cannot play here. Post it again to
        restore it.
      </p>
    </div>
  )
}
