import { X } from 'lucide-react'
import { useEffect } from 'react'
import { useInstallPrompt } from '../../hooks/useInstallPrompt'
import { Button } from './Button'
import { IconButton } from './IconButton'
import { SailMark } from './Logo'

/**
 * Slim inline install bar that sits above the bottom bar (phone) or under the top bar (desktop).
 * Full width, 1px border, 44px tall. It is not a floating toast.
 */
export function InstallBar({ aboveBottomBar = true }: { aboveBottomBar?: boolean }) {
  const { canInstall, install, dismiss } = useInstallPrompt()
  const fixedOnPhone = canInstall && !aboveBottomBar

  // Pages that hide the phone bottom bar lift their own bottom controls by --install-lift (44px)
  // while the fixed install bar is on screen, so the bar never covers a composer or player controls.
  useEffect(() => {
    const root = document.documentElement
    root.classList.toggle('has-install-bar', fixedOnPhone)
    return () => root.classList.remove('has-install-bar')
  }, [fixedOnPhone])

  if (!canInstall) return null

  return (
    <div
      role="region"
      aria-label="Install Vela"
      className={
        aboveBottomBar
          ? 'fixed inset-x-0 bottom-[calc(56px+env(safe-area-inset-bottom))] z-30 flex h-11 items-center gap-2.5 border-t border-line bg-surface pl-4 pr-2 md:static md:z-auto md:h-11 md:border-b md:border-t-0 md:px-6 xl:px-8'
          : 'fixed inset-x-0 bottom-0 z-30 flex h-11 items-center gap-2.5 border-t border-line bg-surface pl-4 pr-2 md:static md:z-auto md:h-11 md:border-b md:border-t-0 md:px-6 xl:px-8'
      }
    >
      <SailMark size={28} className="shrink-0" />
      <p className="min-w-0 flex-1 truncate text-meta font-medium text-text">Install Vela for the full-screen app.</p>
      <Button size="sm" onClick={() => void install()}>
        Install
      </Button>
      <IconButton label="Not now" onClick={dismiss} className="size-9 text-text-2">
        <X size={18} aria-hidden="true" />
      </IconButton>
    </div>
  )
}
