import { useEffect, useRef, useState, type ReactNode } from 'react'
import { cn } from '../../lib/cn'

type BadgeVariant = 'count' | 'dot' | 'new' | 'live' | 'neutral' | 'soft'

const VARIANTS: Record<BadgeVariant, string> = {
  count: 'inline-flex h-4 min-w-4 items-center justify-center rounded-full bg-accent-fill px-1 text-[10px] font-bold leading-none text-on-accent tabular-nums',
  dot: 'inline-block size-2 rounded-full bg-accent-fill',
  new: 'inline-flex h-[18px] items-center rounded-[6px] bg-accent-soft px-1.5 text-[10px] font-semibold leading-none text-accent',
  live: 'inline-flex h-4 items-center rounded-xs bg-danger px-1.5 text-[10px] font-bold uppercase leading-none tracking-wide text-on-accent',
  neutral: 'inline-flex h-[18px] items-center rounded-[6px] bg-surface-2 px-1.5 text-[10px] font-semibold leading-none text-text-2',
  soft: 'inline-flex h-[18px] items-center rounded-[6px] border border-line bg-surface px-1.5 text-[10px] font-medium leading-none text-text-2',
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
  const value = count ?? 0
  const previous = useRef(value)
  const [grew, setGrew] = useState(false)
  // A quiet 1s bounce, only when the count goes up, never on first load.
  useEffect(() => {
    if (value > previous.current) {
      setGrew(true)
      const timer = window.setTimeout(() => setGrew(false), 1000)
      previous.current = value
      return () => window.clearTimeout(timer)
    }
    previous.current = value
  }, [value])
  if (variant === 'count') {
    if (value <= 0) return null
    return (
      <span aria-label={label} className={cn(VARIANTS.count, grew && 'badge-bounce', className)}>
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
