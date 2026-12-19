import type { LucideIcon } from 'lucide-react'
import type { ReactNode } from 'react'

interface EmptyStateProps {
  icon: LucideIcon
  title: string
  help: string
  action?: ReactNode
}

export function EmptyState({ icon: Icon, title, help, action }: EmptyStateProps) {
  return (
    <div className="mx-auto flex max-w-[320px] flex-col items-center px-4 py-16 text-center">
      <span aria-hidden="true" className="grid size-[72px] place-items-center rounded-full bg-surface-2 text-text-3">
        <Icon size={48} strokeWidth={1.75} />
      </span>
      <h2 className="mt-4 text-title-3 text-text">{title}</h2>
      <p className="mt-1 text-body-sm text-text-2">{help}</p>
      {action ? <div className="mt-5 flex flex-wrap items-center justify-center gap-2">{action}</div> : null}
    </div>
  )
}
