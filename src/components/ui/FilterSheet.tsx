import { Check } from 'lucide-react'
import type { ReactNode } from 'react'
import { cn } from '../../lib/cn'
import { Sheet } from './Sheet'

export interface FilterOption {
  id: string
  label: string
  count?: number
}

export interface FilterGroup {
  id: string
  label: string
  options: FilterOption[]
  value: string | null
  onChange: (id: string) => void
}

/**
 * Small sheet behind the filter icon on Search, Explore, Trending and community search.
 * One group is a radio list of 44px rows: the sort options sit on top, filters below.
 */
export function FilterSheet({
  open,
  onClose,
  title,
  description,
  groups,
  footer,
}: {
  open: boolean
  onClose: () => void
  title: string
  description?: string
  groups: FilterGroup[]
  footer?: ReactNode
}) {
  return (
    <Sheet open={open} onClose={onClose} title={title} description={description} footer={footer}>
      <div className="flex flex-col gap-4 pb-1">
        {groups.map((group) => (
          <div key={group.id} role="radiogroup" aria-label={group.label}>
            <p className="px-1 pb-1 text-meta font-semibold text-text-3">{group.label}</p>
            <div className="flex flex-col">
              {group.options.map((option) => {
                const selected = group.value === option.id
                return (
                  <button
                    key={option.id}
                    type="button"
                    role="radio"
                    aria-checked={selected}
                    onClick={() => group.onChange(option.id)}
                    className={cn(
                      'flex min-h-11 w-full items-center gap-3 rounded-sm px-2 text-left text-body text-text transition-colors duration-[120ms] ease-out hover:bg-surface-2',
                      selected && 'font-semibold',
                    )}
                  >
                    <span
                      aria-hidden="true"
                      className={cn(
                        'grid size-5 shrink-0 place-items-center rounded-full border',
                        selected ? 'border-accent bg-accent-fill text-on-accent' : 'border-line-strong',
                      )}
                    >
                      {selected ? <Check size={13} strokeWidth={2.6} /> : null}
                    </span>
                    <span className="min-w-0 flex-1 truncate">{option.label}</span>
                    {option.count !== undefined ? <span className="shrink-0 text-meta font-normal tabular-nums text-text-3">{option.count}</span> : null}
                  </button>
                )
              })}
            </div>
          </div>
        ))}
      </div>
    </Sheet>
  )
}

/** Round 44px filter icon button used in the Search header and on Explore, Trending and Communities. */
export function FilterButton({
  onClick,
  active = false,
  label = 'Sort and filter',
  disabled = false,
  className,
}: {
  onClick: () => void
  active?: boolean
  label?: string
  disabled?: boolean
  className?: string
}) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      aria-haspopup="dialog"
      disabled={disabled}
      onClick={onClick}
      className={cn(
        'relative inline-flex size-11 shrink-0 items-center justify-center rounded-full transition-colors duration-[120ms] ease-out focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent disabled:pointer-events-none disabled:opacity-[0.38]',
        active ? 'bg-accent-soft text-accent' : 'bg-surface-2 text-text hover:bg-surface-3 active:bg-surface-3',
        className,
      )}
    >
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden="true">
        <path d="M4 7h10M18 7h2M4 17h2M10 17h10M4 12h4M12 12h8" />
        <circle cx="16" cy="7" r="2" />
        <circle cx="8" cy="17" r="2" />
        <circle cx="10" cy="12" r="2" />
      </svg>
      {active ? <span aria-hidden="true" className="absolute right-1.5 top-1.5 size-2 rounded-full bg-accent" /> : null}
    </button>
  )
}
