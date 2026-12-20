import { cn } from '../../lib/cn'

interface ProgressRingProps {
  /** 0 to 1 */
  value: number
  size?: number
  stroke?: number
  label?: string
  center?: string | number
  tone?: 'accent' | 'sun' | 'sea'
  className?: string
}

/** Circular progress. Used for the time budget ring and loading states that need a value. */
export function ProgressRing({ value, size = 40, stroke = 4, label, center, tone = 'accent', className }: ProgressRingProps) {
  const clamped = Math.min(1, Math.max(0, Number.isFinite(value) ? value : 0))
  const radius = (size - stroke) / 2
  const circumference = 2 * Math.PI * radius
  const dash = circumference * clamped
  const toneClass = tone === 'sun' ? 'text-sun' : tone === 'sea' ? 'text-sea' : 'text-accent'
  const centerText = center ?? `${Math.round(clamped * 100)}%`
  return (
    <span
      role="img"
      aria-label={label ?? `Progress ${Math.round(clamped * 100)} percent`}
      className={cn('relative inline-flex shrink-0 items-center justify-center', className)}
      style={{ width: size, height: size }}
    >
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} aria-hidden="true" className="-rotate-90">
        <circle cx={size / 2} cy={size / 2} r={radius} fill="none" stroke="var(--surface-3)" strokeWidth={stroke} />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke="currentColor"
          strokeWidth={stroke}
          strokeLinecap="round"
          strokeDasharray={`${dash} ${circumference}`}
          className={cn('transition-[stroke-dasharray] duration-300 ease-out', toneClass)}
        />
      </svg>
      <span aria-hidden="true" className="absolute inset-0 flex items-center justify-center text-[10px] font-semibold tabular-nums text-text">
        {centerText}
      </span>
    </span>
  )
}
