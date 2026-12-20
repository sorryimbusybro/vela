import type { ReactNode } from 'react'
import { cn } from '../../lib/cn'

type BadgeVariant = 'count' | 'dot' | 'new' | 'live' | 'neutral' | 'soft'

const VARIANTS: Record<BadgeVariant, string> = {
  count: 'inline-flex h-4 min-w-4 items-center justify-center rounded-full bg-accent-fill px-1 text-[10px] font-bold leading-none text-on-accent tabular-nums',
  dot: 'inline-block size-2 rounded-full bg-accent-fill',
  new: 'inline-flex h-5 items-center rounded-full bg-accent-soft px-2 text-[11px] font-semibold leading-none text-accent',
  live: 'inline-flex h-4 items-center rounded-xs bg-danger px-1.5 text-[10px] font-bold uppercase leading-none tracking-wide text-on-accent',
  neutral: 'inline-flex h-5 items-center rounded-full bg-surface-2 px-2 text-[11px] font-semibold leading-none text-text-2',
  soft: 'inline-flex h-5 items-center rounded-full border border-line bg-surface px-2 text-[11px] font-medium leading-none text-text-2',
}

interface BadgeProps {
  variant?: BadgeVariant
  count?: number
  max?: number
  children?: ReactNode
  className?: string
  label?: string
}

export function Badge({ variant = 'neutral', count, max = 99, children, className, label }: BadgeProps) {
  if (variant === 'count') {
    const value = count ?? 0
    if (value <= 0) return null
    return (
      <span aria-label={label} className={cn(VARIANTS.count, className)}>
        {value > max ? `${max}+` : value}
      </span>
    )
  }
  if (variant === 'dot') {
    if (count === 0) return null
    return <span aria-label={label} className={cn(VARIANTS.dot, className)} />
  }
  return <span className={cn(VARIANTS[variant], className)}>{children}</span>
}
