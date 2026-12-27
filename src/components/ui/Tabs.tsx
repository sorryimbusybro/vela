import { Link } from 'react-router'
import { cn } from '../../lib/cn'

export interface TabItem {
  id?: string
  label: string
  to?: string
  active: boolean
  count?: number
  onClick?: () => void
}

interface TabsProps {
  items: TabItem[]
  label: string
  /** home: 48px row, 15px labels, equal widths, 3px pill indicator centered under the label. */
  variant?: 'home' | 'inline'
  equal?: boolean
  className?: string
}

/**
 * Home tabs: a quiet 48px row, 15px labels, equal widths, and a clean 2px accent underline
 * that sits exactly under the active label. Inline tabs keep a short 3px pill under the label.
 */
function TabCount({ count }: { count?: number }) {
  if (!count || count <= 0) return null
  return (
    <span className="ml-1.5 inline-flex h-4 min-w-4 items-center justify-center rounded-full bg-accent-fill px-1 text-[10px] font-semibold leading-none tabular-nums text-on-accent">
      {count > 99 ? '99+' : count}
      <span className="sr-only"> unread</span>
    </span>
  )
}

export function Tabs({ items, label, variant = 'home', equal = true, className }: TabsProps) {
  return (
    <nav
      aria-label={label}
      className={cn(
        'no-scrollbar flex items-stretch overflow-x-auto',
        variant === 'home' ? 'h-12' : 'h-11 border-b border-line',
        className,
      )}
    >
      {items.map((item) => {
        const key = item.id ?? item.label
        const classes = cn(
          'relative flex h-full shrink-0 items-center justify-center whitespace-nowrap px-3 text-[15px] leading-5 transition-colors duration-[150ms] ease-out',
          variant === 'home'
            ? 'after:absolute after:bottom-0 after:left-3 after:right-3 after:h-[2px] after:origin-center after:rounded-full after:bg-accent after:transition-transform after:duration-[180ms] after:ease-out'
            : 'after:absolute after:bottom-1 after:left-1/2 after:h-[3px] after:w-6 after:-translate-x-1/2 after:rounded-full after:bg-accent after:transition-transform after:duration-[180ms] after:ease-out',
          item.active ? 'font-semibold text-text after:scale-x-100' : 'font-medium text-text-2 after:scale-x-0 hover:text-text',
          equal && variant === 'home' ? 'flex-1 basis-0' : '',
        )
        if (item.to) {
          return (
            <Link key={key} to={item.to} aria-current={item.active ? 'page' : undefined} className={classes}>
              {item.label}
              <TabCount count={item.count} />
            </Link>
          )
        }
        return (
          <button
            key={key}
            type="button"
            aria-pressed={item.active}
            onClick={item.onClick}
            className={classes}
          >
            {item.label}
            <TabCount count={item.count} />
          </button>
        )
      })}
    </nav>
  )
}
