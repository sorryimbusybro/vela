import { LoaderCircle } from 'lucide-react'
import { cn } from '../../lib/cn'

export function Spinner({ size = 18, className }: { size?: number; className?: string }) {
  return <LoaderCircle size={size} strokeWidth={2} aria-hidden="true" className={cn('animate-spin-slow shrink-0', className)} />
}
