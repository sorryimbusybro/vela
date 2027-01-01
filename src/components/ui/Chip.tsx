import type { LucideIcon } from 'lucide-react'
import type { ButtonHTMLAttributes, ReactNode } from 'react'
import { Link, type LinkProps } from 'react-router'
import { cn } from '../../lib/cn'

/**
 * One chip style everywhere. YouTube-style filter chip: 32px tall, 8px corners, 14px medium,
 * 1px hairline border, no shadow and no gradient. Off: surface with muted text.
 * On: solid text color with the page color as the label (near-black chip in light, light chip in dark).
 * All chips carry an icon, or none do. Do not mix inside one row.
 */
const BASE =
  'relative inline-flex h-8 shrink-0 snap-chip select-none items-center gap-1.5 rounded-sm border px-2.5 text-body-sm font-medium leading-none transition-[background-color,border-color,color] duration-[120ms] ease-out before:absolute before:-inset-y-1.5 before:inset-x-0 before:content-[""] disabled:pointer-events-none disabled:opacity-[0.38] aria-disabled:pointer-events-none aria-disabled:opacity-[0.38]'

const SELECTED = 'border-text bg-text text-bg hover:bg-text/90'
const UNSELECTED = 'border-line bg-surface text-text-2 hover:border-line-strong hover:bg-surface-2 hover:text-text'

export function chipClass(selected: boolean, className?: string): string {
  return cn(BASE, selected ? SELECTED : UNSELECTED, className)
}

interface ChipProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  selected?: boolean
  icon?: LucideIcon
}

export function Chip({ selected = false, icon: Icon, className, children, type = 'button', ...props }: ChipProps) {
  return (
    <button type={type} aria-pressed={selected} className={chipClass(selected, className)} {...props}>
      {Icon ? <Icon size={14} strokeWidth={1.8} aria-hidden="true" /> : null}
      {children}
    </button>
  )
}

interface ChipLinkProps extends LinkProps {
  selected?: boolean
  icon?: LucideIcon
}

export function ChipLink({ selected = false, icon: Icon, className, children, ...props }: ChipLinkProps) {
  return (
    <Link aria-current={selected ? 'page' : undefined} className={chipClass(selected, className)} {...props}>
      {Icon ? <Icon size={15} strokeWidth={1.75} aria-hidden="true" /> : null}
      {children}
    </Link>
  )
}

/** Horizontal scrolling chip row: 8px gap, 16px start padding, snap, no scrollbar, soft right fade on phone. */
export function ChipRow({ children, className, label }: { children: ReactNode; className?: string; label?: string }) {
  return (
    <div role={label ? 'group' : undefined} aria-label={label} className={cn('chip-row px-4 pb-2 md:px-0', className)}>
      {children}
    </div>
  )
}
