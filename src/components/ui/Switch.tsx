import { cn } from '../../lib/cn'

/** Flat hairline switch used in Settings, Watch and other toggles. */
export function Switch({
  checked,
  onChange,
  label,
  disabled,
}: {
  checked: boolean
  onChange: (next: boolean) => void
  label: string
  disabled?: boolean
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      disabled={disabled}
      onClick={() => onChange(!checked)}
      className={cn(
        'relative inline-flex h-6 w-11 shrink-0 items-center rounded-full border transition-colors duration-[120ms] ease-out disabled:pointer-events-none disabled:opacity-[0.38]',
        checked ? 'border-accent-fill bg-accent-fill' : 'border-line-strong bg-surface-3',
      )}
    >
      <span
        aria-hidden="true"
        className={cn(
          'block size-5 rounded-full border transition-transform duration-[120ms] ease-out',
          checked ? 'translate-x-[22px] border-accent-fill bg-on-accent' : 'translate-x-0.5 border-line-strong bg-surface',
        )}
      />
    </button>
  )
}
