import type { ReactNode } from 'react'
import { usePageTitle } from '../../hooks/usePageTitle'

interface PageHeaderProps {
  title: string
  description?: string
  action?: ReactNode
}

export function PageHeader({ title, description, action }: PageHeaderProps) {
  usePageTitle(title)
  return (
    <header className="flex flex-wrap items-center justify-between gap-2 px-4 pb-2 pt-3 md:px-6 md:pt-4 xl:px-8">
      <div className="min-w-0">
        <h1 className="text-title-1 text-text md:text-display">{title}</h1>
        {description ? <p className="mt-0.5 max-w-[52ch] text-body-sm text-text-2">{description}</p> : null}
      </div>
      {action}
    </header>
  )
}
