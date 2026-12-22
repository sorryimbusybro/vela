import type { ReactNode } from 'react'
import { cn } from '../../lib/cn'

/** One bordered card per group of settings rows. Hairline dividers, small radius, no shadow. */
export function SettingsCard({ children, className }: { children: ReactNode; className?: string }) {
  return <div className={cn('divide-y divide-line overflow-hidden rounded-lg border border-line bg-surface', className)}>{children}</div>
}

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

export function SwitchRow({
  label,
  description,
  checked,
  onChange,
  disabled,
}: {
  label: string
  description?: string
  checked: boolean
  onChange: (next: boolean) => void
  disabled?: boolean
}) {
  return (
    <div className="flex items-center justify-between gap-4 px-4 py-3.5">
      <div className="min-w-0 flex-1">
        <p className="text-body text-text">{label}</p>
        {description ? <p className="mt-0.5 text-meta text-text-2">{description}</p> : null}
      </div>
      <Switch checked={checked} onChange={onChange} label={label} disabled={disabled} />
    </div>
  )
}

export interface SegmentOption<T extends string> {
  value: T
  label: string
}

export function SegmentedRow<T extends string>({
  label,
  description,
  value,
  options,
  onChange,
  name,
}: {
  label: string
  description?: string
  value: T
  options: Array<SegmentOption<T>>
  onChange: (next: T) => void
  name: string
}) {
  return (
    <div className="flex flex-col gap-2.5 px-4 py-3.5" data-setting={name}>
      <div>
        <p className="text-body text-text">{label}</p>
        {description ? <p className="mt-0.5 text-meta text-text-2">{description}</p> : null}
      </div>
      <div role="radiogroup" aria-label={label} className="flex w-full gap-1 rounded-sm border border-line bg-surface-2 p-1">
        {options.map((option) => {
          const active = option.value === value
          return (
            <button
              key={option.value}
              type="button"
              role="radio"
              aria-checked={active}
              onClick={() => onChange(option.value)}
              className={cn(
                'h-8 min-w-0 flex-1 truncate rounded-xs px-2 text-meta font-medium transition-colors duration-[120ms] ease-out',
                active ? 'bg-text text-bg' : 'text-text-2 hover:bg-surface-3 hover:text-text',
              )}
            >
              {option.label}
            </button>
          )
        })}
      </div>
    </div>
  )
}
