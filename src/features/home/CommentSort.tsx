import { cn } from '../../lib/cn'

export type CommentSortValue = 'top' | 'newest'

/**
 * Sort pills for comments: 44px tap height (30px look is inside the row), 6px corners, no track. "Top" first, then "Newest".
 */
export function CommentSortCapsule({
  value,
  onChange,
  className,
}: {
  value: CommentSortValue
  onChange: (next: CommentSortValue) => void
  className?: string
}) {
  return (
    <div role="group" aria-label="Sort comments" className={cn('inline-flex shrink-0 items-center gap-1.5', className)}>
      {(['top', 'newest'] as const).map((entry) => (
        <button
          key={entry}
          type="button"
          aria-pressed={value === entry}
          onClick={() => onChange(entry)}
          className={cn(
            'h-11 rounded-[6px] px-2.5 text-body-sm leading-4 transition-colors duration-[150ms] ease-out',
            value === entry
              ? 'border-line bg-surface-2 font-semibold text-text'
              : 'border-transparent font-medium text-text-2 hover:text-text',
          )}
        >
          {entry === 'top' ? 'Top' : 'Newest'}
        </button>
      ))}
    </div>
  )
}
