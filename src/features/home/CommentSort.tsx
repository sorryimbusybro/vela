import { cn } from '../../lib/cn'

export type CommentSortValue = 'top' | 'newest'

/**
 * One clean capsule for the comment sort: a light track with a raised pill on the active
 * choice. Labels read "Top comments" and "Newest", the way YouTube words them.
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
    <div role="group" aria-label="Sort comments" className={cn('inline-flex shrink-0 items-center rounded-full bg-surface-2 p-[3px]', className)}>
      {(['top', 'newest'] as const).map((entry) => (
        <button
          key={entry}
          type="button"
          aria-pressed={value === entry}
          onClick={() => onChange(entry)}
          className={cn(
            'h-7 rounded-full px-3 text-[12px] leading-4 transition-colors duration-[120ms] ease-out',
            value === entry ? 'bg-bg font-semibold text-text' : 'font-medium text-text-2 hover:text-text',
          )}
        >
          {entry === 'top' ? 'Top comments' : 'Newest'}
        </button>
      ))}
    </div>
  )
}
