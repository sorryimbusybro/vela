/** Quiet haptics: one short 8ms tap on Android for like, save and follow. Silent elsewhere. */
export function tapHaptic(): void {
  try {
    if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') navigator.vibrate(8)
  } catch {
    // The browser does not allow vibration here. Nothing to do.
  }
}
