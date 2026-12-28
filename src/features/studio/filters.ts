import type { FilterName } from '../../types/models'

export const FILTERS: Array<{ id: FilterName; label: string }> = [
  { id: 'original', label: 'Original' },
  { id: 'warm', label: 'Warm' },
  { id: 'cool', label: 'Cool' },
  { id: 'mono', label: 'Mono' },
  { id: 'fade', label: 'Fade' },
  { id: 'punch', label: 'Punch' },
  { id: 'film', label: 'Film' },
  { id: 'night', label: 'Night' },
]

/** The colours a text overlay can use: app tokens plus plain black and white. */
export const OVERLAY_COLORS: Array<{ id: string; label: string; value: string }> = [
  { id: 'white', label: 'White', value: '#FFFFFF' },
  { id: 'black', label: 'Black', value: '#000000' },
  { id: 'burgundy', label: 'Burgundy', value: '#7E1F31' },
  { id: 'soft', label: 'Rose', value: '#B84A5E' },
  { id: 'ink', label: 'Ink', value: '#151517' },
  { id: 'cream', label: 'Cream', value: '#F3E7D8' },
]

function n(value: number): string {
  return Number(value.toFixed(3)).toString()
}

/**
 * One filter string used for both the CSS preview and the canvas export, so what you see is
 * what gets encoded. Strength runs 0-100 and blends every value from its neutral point.
 */
export function filterCss(name: FilterName, strength = 100): string {
  const s = Math.min(100, Math.max(0, strength)) / 100
  if (s <= 0 || name === 'original') return 'none'
  switch (name) {
    case 'warm':
      return `saturate(${n(1 + 0.18 * s)}) sepia(${n(0.24 * s)}) brightness(${n(1 + 0.05 * s)})`
    case 'cool':
      return `saturate(${n(1 + 0.08 * s)}) hue-rotate(${n(-14 * s)}deg) brightness(${n(1 + 0.04 * s)})`
    case 'mono':
      return `grayscale(${n(s)}) contrast(${n(1 + 0.1 * s)})`
    case 'fade':
      return `contrast(${n(1 - 0.14 * s)}) saturate(${n(1 - 0.2 * s)}) brightness(${n(1 + 0.08 * s)})`
    case 'punch':
      return `saturate(${n(1 + 0.5 * s)}) contrast(${n(1 + 0.16 * s)})`
    case 'film':
      return `sepia(${n(0.3 * s)}) contrast(${n(1 + 0.12 * s)}) saturate(${n(1 - 0.12 * s)}) brightness(${n(1 - 0.04 * s)})`
    case 'night':
      return `brightness(${n(1 - 0.2 * s)}) contrast(${n(1 + 0.2 * s)}) saturate(${n(1 - 0.15 * s)}) hue-rotate(${n(6 * s)}deg)`
    default:
      return 'none'
  }
}
