import { X } from 'lucide-react'
import { useInstallPrompt } from '../../hooks/useInstallPrompt'
import { Button } from './Button'
import { IconButton } from './IconButton'
import { SailMark } from './Logo'

export function InstallPrompt() {
  const { canInstall, install, dismiss } = useInstallPrompt()

  if (!canInstall) return null

  return (
    <div
      role="region"
      aria-label="Install Vela"
      className="fixed inset-x-4 bottom-[calc(68px+env(safe-area-inset-bottom))] z-40 mx-auto flex max-w-[420px] items-center gap-3 rounded-lg border border-line bg-surface p-3 shadow-float md:bottom-6"
    >
      <SailMark size={28} />
      <p className="min-w-0 flex-1 text-body-sm font-medium text-text">Install Vela for the full screen app.</p>
      <Button size="sm" onClick={() => void install()}>
        Install
      </Button>
      <IconButton label="Not now" onClick={dismiss} className="-mr-1 size-9">
        <X size={18} aria-hidden="true" />
      </IconButton>
    </div>
  )
}
