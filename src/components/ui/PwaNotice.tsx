import { X } from 'lucide-react'
import { useEffect } from 'react'
import { usePwaState } from '../../hooks/usePwaState'
import { applyUpdate, dismissOfflineReady, dismissRefresh } from '../../lib/pwa'
import { Button } from './Button'
import { IconButton } from './IconButton'

export function PwaNotice() {
  const { needRefresh, offlineReady } = usePwaState()

  useEffect(() => {
    if (!offlineReady) return
    const timer = window.setTimeout(dismissOfflineReady, 5000)
    return () => window.clearTimeout(timer)
  }, [offlineReady])

  if (!needRefresh && !offlineReady) return null

  return (
    <div
      role="status"
      className="fixed inset-x-4 bottom-[calc(76px+env(safe-area-inset-bottom))] z-50 mx-auto flex max-w-[420px] items-center gap-3 rounded-md border border-line bg-surface-3 px-4 py-3 shadow-float md:bottom-6"
    >
      <p className="min-w-0 flex-1 text-body-sm font-medium text-text">
        {needRefresh ? 'A new version of Vela is ready.' : 'Vela is ready to work offline.'}
      </p>
      {needRefresh ? (
        <Button size="sm" onClick={applyUpdate}>
          Reload
        </Button>
      ) : null}
      <IconButton
        label="Dismiss"
        onClick={needRefresh ? dismissRefresh : dismissOfflineReady}
        className="-mr-2 size-9"
      >
        <X size={20} aria-hidden="true" />
      </IconButton>
    </div>
  )
}
