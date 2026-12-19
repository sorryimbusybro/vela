import { cn } from '../../lib/cn'

const SIZES = {
  24: 'size-6 text-[10px]',
  32: 'size-8 text-micro',
  40: 'size-10 text-meta',
  48: 'size-12 text-body-sm',
  64: 'size-16 text-title-3',
  96: 'size-24 text-title-1',
} as const

export type AvatarSize = keyof typeof SIZES

function initialsOf(name: string): string {
  const parts = name.trim().split(/\s+/).slice(0, 2)
  const letters = parts.map((part) => part[0]?.toUpperCase() ?? '').join('')
  return letters || '?'
}

export function Avatar({ name, size = 32, className }: { name: string; size?: AvatarSize; className?: string }) {
  return (
    <span
      aria-hidden="true"
      className={cn(
        'inline-flex shrink-0 select-none items-center justify-center rounded-full bg-surface-2 font-semibold text-text-2',
        SIZES[size],
        className,
      )}
    >
      {initialsOf(name)}
    </span>
  )
}
