import { useEffect, useRef } from 'react'
import { actions } from '../store/appStore'

const FLUSH_SECONDS = 5

/**
 * Real watch time for the Time budget. Counts only while `playing` is true and the page is
 * visible. Adds whole seconds to the store every 5 seconds and flushes the rest on pause,
 * unmount, or when the tab is hidden. Never counts wall-clock time while paused.
 */
export function useWatchTimer(contentId: string, playing: boolean): void {
  const pendingRef = useRef(0)

  useEffect(() => {
    if (!playing || !contentId) return
    let last = performance.now()

    const addElapsed = () => {
      const now = performance.now()
      if (!document.hidden) pendingRef.current += (now - last) / 1000
      last = now
      if (pendingRef.current >= FLUSH_SECONDS) {
        const whole = Math.floor(pendingRef.current)
        pendingRef.current -= whole
        actions.addWatchSeconds(contentId, whole)
      }
    }

    const timer = window.setInterval(addElapsed, 1000)
    const onVisibility = () => {
      last = performance.now()
    }
    document.addEventListener('visibilitychange', onVisibility)

    return () => {
      window.clearInterval(timer)
      document.removeEventListener('visibilitychange', onVisibility)
      addElapsed()
      const whole = Math.floor(pendingRef.current)
      pendingRef.current = 0
      if (whole >= 1) actions.addWatchSeconds(contentId, whole)
    }
  }, [contentId, playing])
}
