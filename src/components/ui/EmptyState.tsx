import type { LucideIcon } from 'lucide-react'
import type { ReactNode } from 'react'

interface EmptyStateProps {
  icon: LucideIcon
  title: string
  help: string
  action?: ReactNode
  className?: string
}

/** Compact empty state: one small burgundy icon, 14px title, one 13px line and a 32px action. No big illustration. */
export function EmptyState({ icon: Icon, title, help, action, className }: EmptyStateProps) {
  return (
    <div className={className ? `mx-auto flex w-full max-w-[300px] flex-col items-center px-4 py-7 text-center ${className}` : 'mx-auto flex w-full max-w-[300px] flex-col items-center px-4 py-7 text-center'}>
      <Icon size={22} strokeWidth={1.8} aria-hidden="true" className="text-accent" />
      <h2 className="mt-2 text-body font-semibold leading-5 text-text">{title}</h2>
      <p className="mt-1 max-w-[260px] text-body-sm text-text-2">{help}</p>
      {action ? <div className="mt-3 flex flex-wrap items-center justify-center gap-2">{action}</div> : null}
    </div>
  )
}
