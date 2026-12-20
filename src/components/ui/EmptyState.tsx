import type { LucideIcon } from 'lucide-react'
import type { ReactNode } from 'react'

interface EmptyStateProps {
  icon: LucideIcon
  title: string
  help: string
  action?: ReactNode
  className?: string
}

/**
 * Compact empty state: 64px tinted circle with a 28px burgundy icon, 16px semibold title,
 * 14px muted body capped at 280px. No giant grey icon.
 */
export function EmptyState({ icon: Icon, title, help, action, className }: EmptyStateProps) {
  return (
    <div className={className ? `mx-auto flex w-full max-w-[320px] flex-col items-center px-4 py-10 text-center ${className}` : 'mx-auto flex w-full max-w-[320px] flex-col items-center px-4 py-10 text-center'}>
      <span aria-hidden="true" className="grid size-16 place-items-center rounded-full bg-accent-soft text-accent">
        <Icon size={28} strokeWidth={1.75} />
      </span>
      <h2 className="mt-3 text-[16px] font-semibold leading-6 text-text">{title}</h2>
      <p className="mt-1 max-w-[280px] text-body-sm text-text-2">{help}</p>
      {action ? <div className="mt-4 flex flex-wrap items-center justify-center gap-2">{action}</div> : null}
    </div>
  )
}
