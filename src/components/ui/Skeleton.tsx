import { cn } from '../../lib/cn'

export function Skeleton({ className }: { className?: string }) {
  return <div aria-hidden="true" className={cn('animate-skeleton rounded-md bg-surface-2', className)} />
}

export function SkeletonCircle({ size = 36, className }: { size?: number; className?: string }) {
  return (
    <div aria-hidden="true" style={{ width: size, height: size }} className={cn('animate-skeleton shrink-0 rounded-full bg-surface-2', className)} />
  )
}

export function SkeletonText({ lines = 2, className }: { lines?: number; className?: string }) {
  return (
    <div aria-hidden="true" className={cn('flex w-full flex-col gap-2', className)}>
      {Array.from({ length: lines }).map((_, index) => (
        <Skeleton key={index} className={cn('h-3.5 rounded-sm', index === lines - 1 && lines > 1 ? 'w-2/3' : 'w-full')} />
      ))}
    </div>
  )
}
