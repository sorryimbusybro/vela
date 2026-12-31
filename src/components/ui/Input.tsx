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
  { label, hint, error, icon: Icon, trailing, className, wrapperClassName, id, disabled, required, maxLength = 200, ...props },
  ref,
) {
  const autoId = useId()
  const inputId = id ?? autoId
  const describedBy = error ? `${inputId}-error` : hint ? `${inputId}-hint` : undefined
  return (
    <div className={cn('flex w-full flex-col gap-1', wrapperClassName)}>
      {label ? (
        <label htmlFor={inputId} className="text-meta font-medium text-text">
          {label}
          {required ? <span className="text-accent"> *</span> : null}
        </label>
      ) : null}
      <div className="relative flex items-center">
        {Icon ? <Icon size={18} strokeWidth={1.8} aria-hidden="true" className="pointer-events-none absolute left-3 text-text-3" /> : null}
        <input
          ref={ref}
          id={inputId}
          disabled={disabled}
          required={required}
          maxLength={maxLength}
          aria-invalid={error ? true : undefined}
          aria-describedby={describedBy}
          className={cn(
            'h-10 w-full rounded-sm border border-line bg-surface px-3 text-body text-text placeholder:text-text-3 disabled:cursor-not-allowed disabled:opacity-[0.38]',
            'aria-[invalid=true]:border-danger',
            Icon ? 'pl-9' : 'pl-3',
            trailing ? 'pr-10' : 'pr-3',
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
