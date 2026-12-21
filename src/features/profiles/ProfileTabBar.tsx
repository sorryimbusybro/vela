import { cn } from '../../lib/cn'

export interface ProfileTab {
  id: string
  label: string
}

interface ProfileTabBarProps {
  tabs: ProfileTab[]
  active: string
  onChange: (id: string) => void
  label: string
  className?: string
}

/**
 * Sticky tab bar above a profile or tag grid. The active tab is a bold label
 * with a 2px line under it. Switching tabs updates the URL, never reloads the page.
 */
export function ProfileTabBar({ tabs, active, onChange, label, className }: ProfileTabBarProps) {
  if (tabs.length === 0) return null
  return (
    <div
      className={cn(
        'sticky top-[calc(56px+env(safe-area-inset-top))] z-20 border-b border-line bg-bg md:top-14 xl:top-16',
        className,
      )}
    >
      <nav aria-label={label} role="tablist" className="no-scrollbar flex h-11 items-stretch overflow-x-auto">
        {tabs.map((tab) => {
          const selected = tab.id === active
          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={selected}
              onClick={() => onChange(tab.id)}
              className={cn(
                'relative flex h-full shrink-0 items-center px-5 text-[15px] leading-5 transition-colors duration-[120ms] ease-out',
                selected ? 'font-semibold text-text' : 'font-medium text-text-2 hover:text-text',
              )}
            >
              {tab.label}
              {selected ? <span aria-hidden="true" className="absolute inset-x-4 bottom-0 h-0.5 bg-text" /> : null}
            </button>
          )
        })}
      </nav>
    </div>
  )
}
