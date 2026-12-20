import type { ButtonHTMLAttributes, ReactNode } from 'react'
import { Link, type LinkProps } from 'react-router'
import { cn } from '../../lib/cn'
import { Spinner } from './Spinner'

export type ButtonVariant = 'primary' | 'secondary' | 'ghost' | 'outline' | 'danger'
export type ButtonSize = 'sm' | 'md' | 'lg'

const BASE =
  'inline-flex shrink-0 items-center justify-center gap-2 whitespace-nowrap rounded-md font-semibold transition-[transform,background-color,color,border-color,opacity] duration-[120ms] ease-out active:scale-[0.97] disabled:pointer-events-none disabled:opacity-[0.38] aria-disabled:pointer-events-none aria-disabled:opacity-[0.38]'

const VARIANTS: Record<ButtonVariant, string> = {
  primary: 'bg-accent-fill text-on-accent hover:bg-accent-fill-hover active:bg-accent-fill-press',
  secondary: 'border border-line bg-surface-2 text-text hover:bg-surface-3 active:bg-surface-3',
  ghost: 'text-text hover:bg-surface-2 active:bg-surface-3',
  outline: 'border border-line bg-transparent text-text hover:bg-surface-2 active:bg-surface-3',
  danger: 'bg-danger text-on-accent hover:brightness-95 active:brightness-90',
}

const SIZES: Record<ButtonSize, string> = {
  sm: 'h-8 rounded-full px-3.5 text-meta font-semibold',
  md: 'h-11 px-5 text-body-strong md:h-10',
  lg: 'h-12 px-6 text-body-strong',
}

export function buttonClass(variant: ButtonVariant = 'primary', size: ButtonSize = 'md', className?: string): string {
  return cn(BASE, VARIANTS[variant], SIZES[size], className)
}

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant
  size?: ButtonSize
  loading?: boolean
  loadingLabel?: string
  icon?: ReactNode
}

export function Button({
  variant = 'primary',
  size = 'md',
  className,
  type = 'button',
  loading = false,
  loadingLabel = 'Loading',
  icon,
  disabled,
  children,
  ...props
}: ButtonProps) {
  return (
    <button
      type={type}
      className={buttonClass(variant, size, className)}
      disabled={disabled || loading}
      aria-busy={loading || undefined}
      {...props}
    >
      {loading ? <Spinner size={size === 'sm' ? 14 : 18} /> : icon}
      {loading ? <span className="sr-only">{loadingLabel}</span> : null}
      {children}
    </button>
  )
}

interface ButtonLinkProps extends LinkProps {
  variant?: ButtonVariant
  size?: ButtonSize
  icon?: ReactNode
}

export function ButtonLink({ variant = 'primary', size = 'md', className, icon, children, ...props }: ButtonLinkProps) {
  return (
    <Link className={buttonClass(variant, size, className)} {...props}>
      {icon}
      {children}
    </Link>
  )
}
