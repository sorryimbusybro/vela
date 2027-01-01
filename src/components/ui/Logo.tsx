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

/**
 * Vela wordmark: real text set in Grand Hotel (SIL OFL 1.1), a self-hosted script loaded from
 * src/assets/fonts with font-display swap. Same idea as Instagram's script name in the top bar:
 * no image, so the text scales, reads in both themes and keeps an accessible name from its link.
 * Burgundy in light theme, the lighter accent in dark theme (both from the accent token).
 */
export function Wordmark({ className }: { className?: string }) {
  return (
    <span
      className={cn(
        'select-none font-wordmark text-[1.5rem] font-normal leading-none tracking-[0.005em] text-accent',
        className,
      )}
    >
      Vela
    </span>
  )
}

/** Wordmark only. Kept as an alias so older call sites keep working. */
export function Logo({ className }: { className?: string; size?: 'sm' | 'md' }) {
  return <Wordmark className={className} />
}
