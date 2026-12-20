import type { ButtonHTMLAttributes } from 'react'
import { Link, type LinkProps } from 'react-router'
import { cn } from '../../lib/cn'
import { Spinner } from './Spinner'

type IconButtonVariant = 'ghost' | 'tonal' | 'primary'
type IconButtonSize = 'sm' | 'md' | 'lg'

const BASE =
  'inline-flex shrink-0 items-center justify-center rounded-full transition-[background-color,color,transform,opacity] duration-[120ms] ease-out active:scale-[0.94] disabled:pointer-events-none disabled:opacity-[0.38] aria-disabled:pointer-events-none aria-disabled:opacity-[0.38]'

const VARIANTS: Record<IconButtonVariant, string> = {
  ghost: 'text-text-2 hover:bg-surface-2 hover:text-text active:bg-surface-3',
  tonal: 'bg-surface-2 text-text hover:bg-surface-3 active:bg-surface-3',
  primary: 'bg-accent-fill text-on-accent hover:bg-accent-fill-hover active:bg-accent-fill-press',
}

const SIZES: Record<IconButtonSize, string> = {
  sm: 'size-9',
  md: 'size-11',
  lg: 'size-12',
}

export function iconButtonClass(variant: IconButtonVariant = 'ghost', size: IconButtonSize = 'md', className?: string): string {
  return cn(BASE, VARIANTS[variant], SIZES[size], className)
}

interface IconButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  label: string
  variant?: IconButtonVariant
  size?: IconButtonSize
  loading?: boolean
}

export function IconButton({
  label,
  variant = 'ghost',
  size = 'md',
  loading = false,
  className,
  type = 'button',
  disabled,
  children,
  ...props
}: IconButtonProps) {
  return (
    <button
      type={type}
      aria-label={label}
      title={label}
      className={iconButtonClass(variant, size, className)}
      disabled={disabled || loading}
      aria-busy={loading || undefined}
      {...props}
    >
      {loading ? <Spinner size={18} /> : children}
    </button>
  )
}

interface IconLinkProps extends LinkProps {
  label: string
  variant?: IconButtonVariant
  size?: IconButtonSize
}

export function IconLink({ label, variant = 'ghost', size = 'md', className, children, ...props }: IconLinkProps) {
  return (
    <Link aria-label={label} title={label} className={iconButtonClass(variant, size, className)} {...props}>
      {children}
    </Link>
  )
}
