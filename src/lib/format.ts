/** Number, duration and date formatting shared by every screen. */

export function formatCount(value: number): string {
  if (value < 1000) return String(value)
  if (value < 10_000) return `${trimZero(value / 1000)}K`
  if (value < 1_000_000) return `${trimZero(value / 1000)}K`
  if (value < 10_000_000) return `${trimZero(value / 1_000_000)}M`
  return `${Math.round(value / 1_000_000)}M`
}

function trimZero(value: number): string {
  const rounded = value >= 100 ? Math.round(value) : Math.round(value * 10) / 10
  return Number.isInteger(rounded) ? String(rounded) : rounded.toFixed(1)
}

export function formatDuration(totalSeconds: number): string {
  const seconds = Math.max(0, Math.floor(totalSeconds))
  const h = Math.floor(seconds / 3600)
  const m = Math.floor((seconds % 3600) / 60)
  const s = seconds % 60
  if (h > 0) return `${h}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`
  return `${m}:${String(s).padStart(2, '0')}`
}

export function formatMinutes(seconds: number): string {
  const minutes = Math.max(0, Math.ceil(seconds / 60))
  return minutes === 1 ? '1 min' : `${minutes} min`
}

export function relativeTime(iso: string, now: number = Date.now()): string {
  const then = new Date(iso).getTime()
  if (Number.isNaN(then)) return ''
  const diff = Math.max(0, now - then)
  const minute = 60_000
  const hour = 60 * minute
  const day = 24 * hour
  if (diff < minute) return 'Just now'
  if (diff < hour) return `${Math.floor(diff / minute)}m`
  if (diff < day) return `${Math.floor(diff / hour)}h`
  if (diff < 7 * day) return `${Math.floor(diff / day)}d`
  if (diff < 365 * day) return `${Math.floor(diff / (7 * day))}w`
  return `${Math.floor(diff / (365 * day))}y`
}

export function formatDate(iso: string): string {
  const date = new Date(iso)
  if (Number.isNaN(date.getTime())) return ''
  return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })
}

export function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value))
}
