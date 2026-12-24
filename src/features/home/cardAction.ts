import { cn } from '../../lib/cn'

/** Shared action button style for the like, comment, repost, share and save row on every card. */
export function actionClass(active: boolean): string {
  return cn(
    'inline-flex h-10 min-w-0 items-center gap-1 rounded-full px-1.5 text-text-2 transition-[color,background-color,transform] duration-[120ms] ease-out hover:bg-surface-2 hover:text-text active:scale-[0.96]',
    active && 'text-accent hover:text-accent',
  )
}

/** Text labels on Share and Save fold away on the smallest phones so the row never wraps. */
export const ACTION_LABEL = 'hidden min-[360px]:inline'
