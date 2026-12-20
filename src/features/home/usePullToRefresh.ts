import { useRef, useState, type TouchEvent } from 'react'

const THRESHOLD = 64
const MAX_DISTANCE = 104

/**
 * Pull to refresh for touch screens. Only arms when the page is at the top.
 * Returns the current pull distance, the reset state, and touch handlers to spread on the feed wrapper.
 */
export function usePullToRefresh({
  onRefresh,
  disabled = false,
}: {
  onRefresh: () => void
  disabled?: boolean
}) {
  const [distance, setDistance] = useState(0)
  const [refreshing, setRefreshing] = useState(false)
  const start = useRef<{ x: number; y: number } | null>(null)
  const resetTimer = useRef<number | null>(null)

  const arm = (event: TouchEvent<HTMLElement>) => {
    if (disabled || refreshing || event.touches.length !== 1 || window.scrollY > 0) {
      start.current = null
      return
    }
    start.current = { x: event.touches[0].clientX, y: event.touches[0].clientY }
  }

  const move = (event: TouchEvent<HTMLElement>) => {
    if (!start.current || event.touches.length !== 1) return
    const dy = event.touches[0].clientY - start.current.y
    const dx = Math.abs(event.touches[0].clientX - start.current.x)
    if (dy > 0 && dy > dx && window.scrollY <= 0) {
      setDistance(Math.min(MAX_DISTANCE, dy * 0.5))
    } else if (dy <= 0) {
      setDistance(0)
    }
  }

  const end = () => {
    if (!start.current) return
    start.current = null
    if (distance >= THRESHOLD) {
      setRefreshing(true)
      setDistance(THRESHOLD)
      onRefresh()
      if (resetTimer.current) window.clearTimeout(resetTimer.current)
      resetTimer.current = window.setTimeout(() => {
        setRefreshing(false)
        setDistance(0)
      }, 600)
    } else {
      setDistance(0)
    }
  }

  return {
    distance,
    refreshing,
    ready: distance >= THRESHOLD,
    handlers: {
      onTouchStart: arm,
      onTouchMove: move,
      onTouchEnd: end,
      onTouchCancel: end,
    },
  }
}
