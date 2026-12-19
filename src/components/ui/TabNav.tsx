import { Link } from 'react-router'
import { cn } from '../../lib/cn'

export interface TabItem {
  to: string
  label: string
  active: boolean
}

export function TabNav({ items, label, className }: { items: TabItem[]; label: string; className?: string }) {
  return (
    <nav aria-label={label} className={cn('no-scrollbar flex items-center gap-2 overflow-x-auto', className)}>
      {items.map((item) => (
        <Link
          key={item.label}
          to={item.to}
          aria-current={item.active ? 'page' : undefined}
          className={cn(
            'relative shrink-0 px-1 py-2.5 text-[16px] font-semibold leading-6 transition-colors duration-[120ms] ease-out',
            "after:absolute after:inset-x-0 after:bottom-0 after:h-[3px] after:origin-center after:rounded-full after:bg-accent after:transition-transform after:duration-[180ms] after:ease-out",
            item.active ? 'text-text after:scale-x-100' : 'text-text-2 after:scale-x-0 hover:text-text',
          )}
        >
          {item.label}
        </Link>
      ))}
    </nav>
  )
}
