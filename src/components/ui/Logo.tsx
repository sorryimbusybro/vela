import { cn } from '../../lib/cn'

interface SailMarkProps {
  size?: number
  className?: string
}

export function SailMark({ size = 28, className }: SailMarkProps) {
  return (
    <svg width={size} height={size} viewBox="88 84 344 340" fill="none" aria-hidden="true" className={className}>
      <path d="M150 128 L256 400 C190 370 120 300 150 128 Z" fill="var(--accent)" />
      <path d="M256 400 L368 140" stroke="var(--text)" strokeWidth="18" strokeLinecap="round" />
      <circle cx="392" cy="122" r="22" fill="var(--sun)" />
    </svg>
  )
}

export function Logo({ className }: { className?: string }) {
  return (
    <span className={cn('inline-flex items-center gap-2', className)}>
      <SailMark size={28} />
      <span className="font-serif text-[24px] leading-none tracking-[-0.01em] text-text">vela</span>
    </span>
  )
}
