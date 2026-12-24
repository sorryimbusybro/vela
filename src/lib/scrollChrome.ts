import { useSyncExternalStore } from 'react'

/**
 * Shared scroll direction memory for the top bar and the Home tabs.
 * The chrome slides away while the page scrolls down and returns on the first clear scroll up,
 * the same way X and Instagram keep reading space open. One rAF-throttled listener for the app.
 */
const TRAVEL_DOWN = 24
const TRAVEL_UP = 10
const TOP_ZONE = 96

let hidden = false
let lastY = 0
let travel = 0
let direction = 0
let ticking = false
let listening = false
const listeners = new Set<() => void>()

function emit(): void {
  for (const listener of listeners) listener()
}

function setHidden(value: boolean): void {
  if (hidden === value) return
  hidden = value
  emit()
}

/** Bring the chrome back now, for example when a control inside it gets keyboard focus. */
export function showChrome(): void {
  travel = 0
  direction = 0
  setHidden(false)
}

/** Route change: start each page with the chrome visible and the scroll origin reset. */
export function resetScrollChrome(): void {
  lastY = typeof window === 'undefined' ? 0 : Math.max(0, window.scrollY)
  travel = 0
  direction = 0
  setHidden(false)
}

function readScroll(): void {
  const y = Math.max(0, window.scrollY)
  // A sheet or dialog on top pauses the hide rule.
  if (typeof document !== 'undefined' && document.querySelector('[role="dialog"]')) {
    lastY = y
    travel = 0
    setHidden(false)
    return
  }
  const dy = y - lastY
  lastY = y
  if (y <= TOP_ZONE) {
    travel = 0
    direction = 0
    setHidden(false)
    return
  }
  if (Math.abs(dy) < 1) return
  const nextDirection = dy > 0 ? 1 : -1
  if (nextDirection !== direction) {
    direction = nextDirection
    travel = 0
  }
  travel += Math.abs(dy)
  if (direction === 1 && !hidden && travel >= TRAVEL_DOWN) {
    travel = 0
    setHidden(true)
  } else if (direction === -1 && hidden && travel >= TRAVEL_UP) {
    travel = 0
    setHidden(false)
  }
}

function onScroll(): void {
  if (ticking) return
  ticking = true
  window.requestAnimationFrame(() => {
    ticking = false
    readScroll()
  })
}

function onKeyDown(event: KeyboardEvent): void {
  // Keyboard paging or arrow scrolling should bring the bar back.
  if (event.key === 'ArrowUp' || event.key === 'PageUp' || event.key === 'Home') showChrome()
}

/** Attach the scroll listener once for the whole app. */
export function startScrollChrome(): () => void {
  if (typeof window === 'undefined') return () => {}
  if (!listening) {
    listening = true
    lastY = Math.max(0, window.scrollY)
    window.addEventListener('scroll', onScroll, { passive: true })
    window.addEventListener('keydown', onKeyDown)
  }
  return () => {}
}

export function useChromeHidden(): boolean {
  return useSyncExternalStore(
    (listener) => {
      listeners.add(listener)
      return () => listeners.delete(listener)
    },
    () => hidden,
    () => false,
  )
}
