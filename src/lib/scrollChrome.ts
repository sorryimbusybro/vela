/**
 * Scroll driven motion for the top bar and the Home tabs.
 *
 * Every element marked with `data-chrome-block` travels as one rigid block through the shared
 * `--chrome-shift` variable: the block moves up by the same pixels the page scrolls down and
 * comes back the same way on scroll up. One rAF loop eases the offset toward its target with a
 * light spring style easing, so the block feels weighted but never jumps or snaps.
 *
 * The hairline, colours and layout stay with the components. This file only moves the block.
 */
const TOP_HOLD = 8
const TOP_ZONE = 96
const HIDE_TAU = 28
const SHOW_TAU = 22
const EPSILON = 0.05

let current = 0
let target = 0
let distance = 0
let lastY = 0
let lastTime = 0
let rafId = 0
let scrollDirty = false
let needsMeasure = true
let away = false
let listening = false

/** The OS setting and the app's own Reduce motion switch both turn the travel off. */
function prefersReduced(): boolean {
  if (typeof window === 'undefined') return false
  const root = document.documentElement.classList
  const os = typeof window.matchMedia === 'function' && window.matchMedia('(prefers-reduced-motion: reduce)').matches
  return root.contains('reduce-motion') || os
}

/** Total height of the chrome block. The block shifts by its own height, so it hides fully. */
function measure(): void {
  needsMeasure = false
  if (typeof document === 'undefined') return
  let total = 0
  document.querySelectorAll<HTMLElement>('[data-chrome-block]').forEach((node) => {
    total += node.offsetHeight
  })
  distance = total
  target = Math.min(target, distance)
  current = Math.min(current, distance)
}

function apply(): void {
  if (typeof document === 'undefined') return
  const root = document.documentElement
  const shift = distance > 0 ? Math.min(distance, Math.max(0, current)) : 0
  root.style.setProperty('--chrome-shift', `${shift.toFixed(2)}px`)
  const nextAway = distance > 0 && shift >= distance - 0.75
  if (nextAway !== away) {
    away = nextAway
    root.classList.toggle('chrome-away', away)
  }
}

function readScroll(): void {
  if (needsMeasure) measure()
  const y = Math.max(0, window.scrollY)
  // A sheet or dialog on top pauses the hide rule.
  if (typeof document !== 'undefined' && document.querySelector('[role="dialog"]')) {
    lastY = y
    target = 0
    return
  }
  const dy = y - lastY
  lastY = y
  // Reduced motion: no travel. Just show near the top and hide past the top zone.
  if (prefersReduced()) {
    target = y <= TOP_ZONE ? 0 : distance
    return
  }
  // Reaching the top brings the block fully back.
  if (y <= TOP_HOLD) {
    target = 0
    return
  }
  if (Math.abs(dy) < 0.5) return
  // Scroll down moves the block up by the same pixels; scroll up brings it back by the same pixels.
  target = Math.min(distance, Math.max(0, target + dy))
}

function schedule(): void {
  if (rafId) return
  rafId = window.requestAnimationFrame(tick)
}

function tick(now: number): void {
  rafId = 0
  if (scrollDirty) {
    scrollDirty = false
    readScroll()
  }
  if (needsMeasure) measure()
  const reduced = prefersReduced()
  const dt = lastTime > 0 ? Math.min(64, Math.max(1, now - lastTime)) : 16
  lastTime = now
  if (target !== current) {
    if (reduced) {
      current = target
    } else {
      // Soft easing toward the target: quick to follow the finger, settles without a bounce.
      const tau = target > current ? HIDE_TAU : SHOW_TAU
      current += (target - current) * (1 - Math.exp(-dt / tau))
      if (Math.abs(target - current) < EPSILON) current = target
    }
  }
  apply()
  if (target !== current || scrollDirty || needsMeasure) {
    schedule()
  } else {
    lastTime = 0
  }
}

function onScroll(): void {
  scrollDirty = true
  schedule()
}

function onResize(): void {
  needsMeasure = true
  schedule()
}

function onKeyDown(event: KeyboardEvent): void {
  // Keyboard paging or arrow scrolling should bring the bar back.
  if (event.key === 'ArrowUp' || event.key === 'PageUp' || event.key === 'Home') showChrome()
}

/** Bring the chrome back now, for example when a control inside it gets keyboard focus. */
export function showChrome(): void {
  if (typeof window === 'undefined') return
  target = 0
  scrollDirty = false
  lastY = Math.max(0, window.scrollY)
  if (prefersReduced()) current = 0
  schedule()
}

/** Route change: start each page with the block fully visible and the scroll origin reset. */
export function resetScrollChrome(): void {
  if (typeof window === 'undefined' || typeof document === 'undefined') return
  lastY = Math.max(0, window.scrollY)
  target = 0
  current = 0
  scrollDirty = false
  needsMeasure = true
  away = false
  document.documentElement.style.setProperty('--chrome-shift', '0px')
  document.documentElement.classList.remove('chrome-away')
  schedule()
}

/** Attach the scroll listeners once for the whole app. */
export function startScrollChrome(): () => void {
  if (typeof window === 'undefined') return () => {}
  if (!listening) {
    listening = true
    lastY = Math.max(0, window.scrollY)
    window.addEventListener('scroll', onScroll, { passive: true })
    window.addEventListener('resize', onResize)
    window.addEventListener('keydown', onKeyDown)
  }
  needsMeasure = true
  schedule()
  return () => {}
}
