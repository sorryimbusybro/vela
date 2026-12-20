import type { InputHTMLAttributes, ReactNode } from 'react'
import { forwardRef, useId } from 'react'
import type { LucideIcon } from 'lucide-react'
import { cn } from '../../lib/cn'

interface InputProps extends InputHTMLAttributes<HTMLInputElement> {
  label?: string
  hint?: string
  error?: string
  icon?: LucideIcon
  trailing?: ReactNode
  wrapperClassName?: string
}

export const Input = forwardRef<HTMLInputElement, InputProps>(function Input(
  { label, hint, error, icon: Icon, trailing, className, wrapperClassName, id, disabled, required, ...props },
  ref,
) {
  const autoId = useId()
  const inputId = id ?? autoId
  const describedBy = error ? `${inputId}-error` : hint ? `${inputId}-hint` : undefined
  return (
    <div className={cn('flex w-full flex-col gap-1.5', wrapperClassName)}>
      {label ? (
        <label htmlFor={inputId} className="text-meta font-medium text-text">
          {label}
          {required ? <span className="text-accent"> *</span> : null}
        </label>
      ) : null}
      <div className="relative flex items-center">
        {Icon ? <Icon size={18} strokeWidth={1.75} aria-hidden="true" className="pointer-events-none absolute left-3.5 text-text-3" /> : null}
        <input
          ref={ref}
          id={inputId}
          disabled={disabled}
          required={required}
          aria-invalid={error ? true : undefined}
          aria-describedby={describedBy}
          className={cn(
            'h-11 w-full rounded-md border border-line bg-surface-2 text-body text-text transition-colors duration-[120ms] ease-out placeholder:text-text-3',
            'hover:border-line-strong focus:border-accent focus:bg-surface disabled:cursor-not-allowed disabled:opacity-[0.38]',
            'aria-[invalid=true]:border-danger',
            Icon ? 'pl-10' : 'pl-3.5',
            trailing ? 'pr-11' : 'pr-3.5',
            className,
          )}
          {...props}
        />
        {trailing ? <span className="absolute right-1.5 flex items-center">{trailing}</span> : null}
      </div>
      {error ? (
        <p id={`${inputId}-error`} role="alert" className="text-meta text-danger">
          {error}
        </p>
      ) : hint ? (
        <p id={`${inputId}-hint`} className="text-meta text-text-2">
          {hint}
        </p>
      ) : null}
    </div>
  )
})
