import { cn } from '../../lib/cn'

/** Green presence dot that sits on the corner of an avatar. Hidden when the person is offline. */
export function PresenceDot({
  online,
  size = 'md',
  className,
}: {
  online: boolean
  size?: 'sm' | 'md' | 'lg'
  className?: string
}) {
  if (!online) return null
  return (
    <span
      role="img"
      aria-label="Active now"
      className={cn(
        'absolute rounded-full border-2 border-bg bg-success',
        size === 'sm' ? 'bottom-0 right-0 size-2.5' : size === 'lg' ? 'bottom-0.5 right-0.5 size-4' : 'bottom-0.5 right-0.5 size-3.5',
        className,
      )}
    />
  )
}
