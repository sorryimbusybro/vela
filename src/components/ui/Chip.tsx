import type { LucideIcon } from 'lucide-react'
import type { ButtonHTMLAttributes, ReactNode } from 'react'
import { Link, type LinkProps } from 'react-router'
import { cn } from '../../lib/cn'

/**
 * One chip style everywhere. 32px tall, full radius, 13px medium, 12px start padding.
 * Selected: solid burgundy pill with white text. Unselected: raised surface, 1px border, muted text.
 * All chips carry an icon, or none do. Do not mix inside one row.
 */
const BASE =
  'inline-flex h-8 shrink-0 snap-chip select-none items-center gap-1.5 rounded-full border pl-3 pr-3.5 text-meta font-medium leading-none transition-[background-color,border-color,color,transform] duration-[120ms] ease-out active:scale-[0.97] disabled:pointer-events-none disabled:opacity-[0.38] aria-disabled:pointer-events-none aria-disabled:opacity-[0.38]'

const SELECTED = 'border-accent-fill bg-accent-fill text-on-accent hover:bg-accent-fill-hover'
const UNSELECTED = 'border-line bg-surface text-text-2 hover:bg-surface-2 hover:text-text active:bg-surface-3'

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
      {Icon ? <Icon size={15} strokeWidth={selected ? 2.25 : 1.75} aria-hidden="true" /> : null}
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
      {Icon ? <Icon size={15} strokeWidth={selected ? 2.25 : 1.75} aria-hidden="true" /> : null}
      {children}
    </Link>
  )
}

/** Horizontal scrolling chip row: 8px gap, 16px start padding, snap, no scrollbar, soft right fade on phone. */
export function ChipRow({ children, className, label }: { children: ReactNode; className?: string; label?: string }) {
  return (
    <div role={label ? 'group' : undefined} aria-label={label} className={cn('chip-row px-4 pb-2.5 md:px-0', className)}>
      {children}
    </div>
  )
}
