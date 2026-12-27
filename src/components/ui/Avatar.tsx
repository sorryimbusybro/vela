import { cn } from '../../lib/cn'

const SIZES = {
  24: 'size-6 text-[10px]',
  28: 'size-7 text-[10px]',
  32: 'size-8 text-micro',
  36: 'size-9 text-meta',
  40: 'size-10 text-meta',
  48: 'size-12 text-body-sm',
  56: 'size-14 text-body-sm',
  64: 'size-16 text-title-3',
  96: 'size-24 text-title-1',
} as const

export type AvatarSize = keyof typeof SIZES

function initialsOf(name: string): string {
  const parts = name.trim().split(/\s+/).slice(0, 2)
  const letters = parts.map((part) => part[0]?.toUpperCase() ?? '').join('')
  return letters || '?'
}

export interface AvatarProps {
  name: string
  src?: string
  size?: AvatarSize
  alt?: string
  className?: string
}

export function Avatar({ name, src, size = 32, alt = '', className }: AvatarProps) {
  return (
    <span
      className={cn(
        'inline-flex shrink-0 select-none items-center justify-center overflow-hidden rounded-full bg-surface-2 font-semibold text-text-2',
        SIZES[size],
        className,
      )}
    >
      {src ? (
        <img src={src} alt={alt} width={size} height={size} loading="lazy" decoding="async" className="size-full object-cover" />
      ) : (
        <span aria-hidden="true">{initialsOf(name)}</span>
      )}
    </span>
  )
}
