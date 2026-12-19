import type { ButtonHTMLAttributes } from 'react'
import { Link, type LinkProps } from 'react-router'
import { cn } from '../../lib/cn'

const BASE =
  'inline-flex size-11 shrink-0 items-center justify-center rounded-full text-text-2 transition-colors duration-[120ms] ease-out hover:bg-surface-2 hover:text-text active:bg-surface-3 disabled:pointer-events-none disabled:opacity-[0.38]'

interface IconButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  label: string
}

export function IconButton({ label, className, type = 'button', ...props }: IconButtonProps) {
  return <button type={type} aria-label={label} className={cn(BASE, className)} {...props} />
}

interface IconLinkProps extends LinkProps {
  label: string
}

export function IconLink({ label, className, ...props }: IconLinkProps) {
  return <Link aria-label={label} className={cn(BASE, className)} {...props} />
}
