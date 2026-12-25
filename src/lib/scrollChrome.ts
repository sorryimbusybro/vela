/**
 * Top chrome motion: a sticky top bar, plus the Home tabs and mood rows as a second layer.
 *
 * There is no easing loop. The scroll position is the offset, written once per frame.
 *
 * - Top zone (the page is at the top, up to one block height down): the top bar and the Home tabs
 *   move up by the same pixels as the scroll. They feel stuck to the page and peel away with the
 *   finger. Scrolling back up in this zone reverses the peel the same way.
 * - Past the top zone: everything is hidden. Scrolling down keeps it hidden. Scrolling up brings
 *   back only the top bar (a short CSS transform transition on the element). The tabs stay hidden.
 * - Tabs and mood rows: their own scroll offset, so they stay hidden past the top zone and slide
 *   back in only near the top, fully shown at the top under the top bar.
 * - Reduced motion: no peel and no transition. The chrome shows at or above the top zone and hides
 *   past it, with a straight jump.
 *
 * The hairline, colours and layout stay with the components. This file only moves the layers.
 * Heights are measured outside the scroll handler, so the handler never reads layout.
 */
const HIDE_DOWN = 12
const SHOW_UP = 8

let topHeight = 0
let blockHeight = 0
let lastY = 0
let downTravel = 0
let upTravel = 0
// attached: the page started at the top and the scroll-linked peel applies.
let attached = true
// free mode only: the top bar is hidden by a downward scroll.
let topHidden = false
let scheduled = false
let listening = false
let resizeObserver: ResizeObserver | null = null
let reduceObserver: MutationObserver | null = null
let media: MediaQueryList | null = null
let observed: HTMLElement[] = []
let reduceClassWas = false

/** The OS setting and the app's own Reduce motion switch both turn the travel off. */
function prefersReduced(): boolean {
  if (typeof window === 'undefined') return false
  const root = document.documentElement.classList
  const os = typeof window.matchMedia === 'function' && window.matchMedia('(prefers-reduced-motion: reduce)').matches
  return root.contains('reduce-motion') || os
}

function blocks(): HTMLElement[] {
  return [...document.querySelectorAll<HTMLElement>('[data-chrome-block]')]
}

/** Watch the blocks so a breakpoint change or a late font updates the measured heights. */
function refreshObserved(): void {
  if (!resizeObserver) return
  observed.forEach((node) => resizeObserver?.unobserve(node))
  observed = blocks()
  observed.forEach((node) => resizeObserver?.observe(node))
}

/** Read the heights once, outside the scroll handler. Never called from onScroll. */
function measure(): void {
  if (typeof document === 'undefined') return
  let total = 0
  let top = 0
  blocks().forEach((node) => {
    const h = node.offsetHeight
    total += h
    if (node.classList.contains('chrome-topbar')) top = h
  })
  topHeight = top
  blockHeight = total
  const style = document.documentElement.style
  style.setProperty('--top-h', `${top}px`)
  style.setProperty('--chrome-block-h', `${total}px`)
}

function readY(): number {
  return Math.max(0, window.scrollY)
}

/** Write the offsets and classes for the current scroll position. One call per frame at most. */
function sync(): void {
  if (typeof document === 'undefined') return
  const root = document.documentElement
  const style = root.style
  const y = readY()

  if (blockHeight <= 0) {
    root.classList.remove('chrome-peeling', 'chrome-top-hidden', 'chrome-top-away', 'chrome-tabs-away')
    style.setProperty('--top-peel', '0px')
    style.setProperty('--tabs-peel', '0px')
    lastY = y
    return
  }

  // Reduced motion: no peel, no transition. Shown in the top zone, hidden past it.
  if (prefersReduced()) {
    const away = y > blockHeight
    attached = !away
    topHidden = away
    downTravel = 0
    upTravel = 0
    style.setProperty('--top-peel', '0px')
    style.setProperty('--tabs-peel', away ? `${blockHeight}px` : '0px')
    root.classList.remove('chrome-peeling')
    root.classList.toggle('chrome-top-hidden', away)
    root.classList.toggle('chrome-top-away', away)
    root.classList.toggle('chrome-tabs-away', away)
    lastY = y
    return
  }

  // A sheet or dialog on top pauses the hide rule: keep the top bar shown.
  if (document.querySelector('[role="dialog"]')) {
    topHidden = false
    downTravel = 0
    upTravel = 0
    lastY = y
    root.classList.remove('chrome-top-hidden', 'chrome-top-away')
  }

  const dy = y - lastY
  lastY = y

  // Back at the very top: the peel starts fresh and everything is shown.
  if (y <= 0.5) {
    attached = true
    topHidden = false
  }

  if (attached) {
    if (y > blockHeight) {
      // The block has fully peeled away. From here only the direction rules move the top bar.
      attached = false
      topHidden = true
      downTravel = 0
      upTravel = 0
    } else {
      // Scroll-linked peel. Both rows move up by the same pixels as the scroll, with no delay.
      const topPeel = Math.min(y, topHeight)
      const tabsPeel = Math.min(y, blockHeight)
      downTravel = 0
      upTravel = 0
      topHidden = false
      style.setProperty('--top-peel', `${topPeel}px`)
      style.setProperty('--tabs-peel', `${tabsPeel}px`)
      root.classList.add('chrome-peeling')
      root.classList.remove('chrome-top-hidden')
      root.classList.toggle('chrome-top-away', topPeel >= topHeight - 0.5)
      root.classList.toggle('chrome-tabs-away', tabsPeel >= blockHeight - 0.5)
      return
    }
  }

  // Past the top zone. The tabs stay hidden and only the top bar follows the scroll direction.
  const tabsPeel = Math.min(y, blockHeight)
  style.setProperty('--tabs-peel', `${tabsPeel}px`)
  root.classList.remove('chrome-peeling')
  root.classList.toggle('chrome-tabs-away', tabsPeel >= blockHeight - 0.5)

  // In the top zone the top bar is always fully shown.
  if (y <= blockHeight) topHidden = false

  if (dy > 0) {
    downTravel += dy
    upTravel = 0
    if (!topHidden && downTravel >= HIDE_DOWN) topHidden = true
  } else if (dy < 0) {
    upTravel -= dy
    downTravel = 0
    if (topHidden && upTravel >= SHOW_UP) topHidden = false
  }

  root.classList.toggle('chrome-top-hidden', topHidden)
  root.classList.toggle('chrome-top-away', topHidden)
}

/** One rAF per frame at most, to batch the write. Nothing runs between scroll events. */
function schedule(): void {
  if (scheduled || typeof window === 'undefined') return
  scheduled = true
  window.requestAnimationFrame(() => {
    scheduled = false
    sync()
  })
}

function onScroll(): void {
  schedule()
}

function onResize(): void {
  measure()
  schedule()
}

function onMediaChange(): void {
  schedule()
}

function onKeyDown(event: KeyboardEvent): void {
  // Keyboard paging or arrow scrolling should bring the bar back.
  if (event.key === 'ArrowUp' || event.key === 'PageUp' || event.key === 'Home') showChrome()
}

/** Bring the top bar back now, for example when a control inside it gets keyboard focus. */
export function showChrome(): void {
  if (typeof window === 'undefined' || typeof document === 'undefined') return
  topHidden = false
  downTravel = 0
  upTravel = 0
  lastY = readY()
  const root = document.documentElement
  root.classList.remove('chrome-top-hidden', 'chrome-top-away')
  schedule()
}

/** Route change: start each page with the block fully visible and the scroll origin reset. */
export function resetScrollChrome(): void {
  if (typeof window === 'undefined' || typeof document === 'undefined') return
  const root = document.documentElement
  lastY = readY()
  downTravel = 0
  upTravel = 0
  attached = true
  topHidden = false
  root.classList.remove('chrome-peeling', 'chrome-top-hidden', 'chrome-top-away', 'chrome-tabs-away')
  root.style.setProperty('--top-peel', '0px')
  root.style.setProperty('--tabs-peel', '0px')
  measure()
  refreshObserved()
  schedule()
}

/** Attach the scroll listeners once for the whole app. */
export function startScrollChrome(): () => void {
  if (typeof window === 'undefined' || typeof document === 'undefined') return () => {}
  if (!listening) {
    listening = true
    lastY = readY()
    window.addEventListener('scroll', onScroll, { passive: true })
    window.addEventListener('resize', onResize, { passive: true })
    window.addEventListener('keydown', onKeyDown)
    if (typeof ResizeObserver === 'function') {
      resizeObserver = new ResizeObserver(() => {
        measure()
        schedule()
      })
    }
    if (typeof window.matchMedia === 'function') {
      media = window.matchMedia('(prefers-reduced-motion: reduce)')
      media.addEventListener?.('change', onMediaChange)
    }
    reduceClassWas = document.documentElement.classList.contains('reduce-motion')
    if (typeof MutationObserver === 'function') {
      reduceObserver = new MutationObserver(() => {
        const now = document.documentElement.classList.contains('reduce-motion')
        if (now !== reduceClassWas) {
          reduceClassWas = now
          schedule()
        }
      })
      reduceObserver.observe(document.documentElement, { attributes: true, attributeFilter: ['class'] })
    }
  }
  measure()
  refreshObserved()
  sync()
  return () => {}
}
