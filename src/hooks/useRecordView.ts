import { useEffect, useRef } from 'react'
import { actions } from '../store/appStore'

/** Counts one view per item per page session, after the card is actually on screen for a moment. */
const counted = new Set<string>()

export function useRecordView<T extends HTMLElement>(contentId: string) {
  const ref = useRef<T | null>(null)
  useEffect(() => {
    const el = ref.current
    if (!el || counted.has(contentId) || typeof IntersectionObserver === 'undefined') return
    let timer = 0
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            if (timer) continue
            timer = window.setTimeout(() => {
              if (counted.has(contentId)) return
              counted.add(contentId)
              actions.recordView(contentId)
              observer.disconnect()
            }, 900)
          } else if (timer) {
            window.clearTimeout(timer)
            timer = 0
          }
        }
      },
      { threshold: 0.5 },
    )
    observer.observe(el)
    return () => {
      observer.disconnect()
      if (timer) window.clearTimeout(timer)
    }
  }, [contentId])
  return ref
}
