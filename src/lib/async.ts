/**
 * Tiny stand-in for a network call. Comments and messages are stored on this device, so this
 * only adds a short delay and fails when the browser reports it is offline. That gives the UI a
 * real pending state, a real rollback path and a real error state with Retry.
 */
export function simulateRequest(ms = 280): Promise<void> {
  return new Promise((resolve, reject) => {
    if (typeof navigator !== 'undefined' && navigator.onLine === false) {
      window.setTimeout(() => reject(new Error('offline')), Math.min(ms, 160))
      return
    }
    window.setTimeout(() => {
      if (typeof navigator !== 'undefined' && navigator.onLine === false) reject(new Error('offline'))
      else resolve()
    }, ms)
  })
}

/** True when the primary pointer is a finger (used for Enter vs Shift+Enter in composers). */
export function isTouchKeyboard(): boolean {
  if (typeof window === 'undefined' || !window.matchMedia) return false
  return window.matchMedia('(pointer: coarse)').matches
}
