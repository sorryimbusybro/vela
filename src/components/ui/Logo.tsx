import { cn } from '../../lib/cn'

interface SailMarkProps {
  size?: number
  className?: string
}

/**
 * Vela app mark: flat burgundy rounded square with the white flame, V and play triangle.
 * Same artwork as the PWA icons and favicon (scripts/generate-icons.mjs). Colors come from tokens.
 */
export function SailMark({ size = 28, className }: SailMarkProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 512 512" fill="none" aria-hidden="true" className={className}>
      <rect width="512" height="512" rx="112" fill="var(--accent-fill)" />
      <g transform="translate(256 256) scale(0.92) translate(-287 -249)">
        <path d="M150 128 L256 400 C190 370 120 300 150 128 Z" fill="var(--on-accent)" />
        <path d="M256 400 L368 140" stroke="var(--on-accent)" strokeWidth="22" strokeLinecap="round" />
        <path
          d="M378 98 L424 123 L378 148 Z"
          fill="var(--on-accent)"
          stroke="var(--on-accent)"
          strokeWidth="10"
          strokeLinejoin="round"
        />
      </g>
    </svg>
  )
}

/** Sail V mark plus wordmark. Wordmark is 20px semibold, lowercase. */
export function Logo({ className, size = 'md' }: { className?: string; size?: 'sm' | 'md' }) {
  const mark = size === 'sm' ? 24 : 28
  return (
    <span className={cn('inline-flex items-center gap-2', className)}>
      <SailMark size={mark} />
      <span className="text-[20px] font-semibold leading-none tracking-[-0.02em] text-text">vela</span>
    </span>
  )
}
