import { Check, Share, SquarePlus, X } from 'lucide-react'
import { useEffect, useState } from 'react'
import { useInstallPrompt } from '../../hooks/useInstallPrompt'
import { Button } from './Button'
import { IconButton } from './IconButton'
import { SailMark } from './Logo'
import { Sheet } from './Sheet'

const IOS_STEPS = [
  { icon: Share, title: 'Tap the Share button', help: 'It sits in the toolbar in Safari. On iPad it is at the top right.' },
  { icon: SquarePlus, title: 'Scroll down and tap Add to Home Screen', help: 'It is in the list of actions below the page options.' },
  { icon: Check, title: 'Tap Add', help: 'Vela opens from your Home Screen in its own window, like an app.' },
]

/**
 * Slim inline install bar that sits above the bottom bar (phone) or under the top bar (desktop).
 * Full width, 1px border, 44px tall. It is not a floating toast.
 * Android Chrome and desktop show an Install button that opens the browser prompt.
 * iOS Safari has no prompt, so the button opens the Share > Add to Home Screen steps.
 */
export function InstallBar({ aboveBottomBar = true }: { aboveBottomBar?: boolean }) {
  const { canInstall, iosInstall, install, dismiss } = useInstallPrompt()
  const [stepsOpen, setStepsOpen] = useState(false)
  const show = canInstall || iosInstall
  const fixedOnPhone = show && !aboveBottomBar

  // Pages that hide the phone bottom bar lift their own bottom controls by --install-lift (44px)
  // while the fixed install bar is on screen, so the bar never covers a composer or player controls.
  useEffect(() => {
    const root = document.documentElement
    root.classList.toggle('has-install-bar', fixedOnPhone)
    return () => root.classList.remove('has-install-bar')
  }, [fixedOnPhone])

  if (!show) return null

  return (
    <>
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
        <p className="min-w-0 flex-1 truncate text-meta font-medium text-text">
          {iosInstall ? 'Add Vela to your Home Screen.' : 'Install Vela for the full-screen app.'}
        </p>
        {iosInstall ? (
          <Button size="sm" onClick={() => setStepsOpen(true)}>
            How
          </Button>
        ) : (
          <Button size="sm" onClick={() => void install()}>
            Install
          </Button>
        )}
        <IconButton label="Not now" onClick={dismiss} className="size-9 text-text-2">
          <X size={18} aria-hidden="true" />
        </IconButton>
      </div>

      <Sheet
        open={stepsOpen}
        onClose={() => setStepsOpen(false)}
        title="Add Vela to your Home Screen"
        description="Safari on iPhone and iPad"
        footer={
          <Button
            className="w-full"
            onClick={() => {
              setStepsOpen(false)
              dismiss()
            }}
          >
            Got it
          </Button>
        }
      >
        <ol className="flex flex-col gap-4 pb-1">
          {IOS_STEPS.map((step, index) => {
            const Icon = step.icon
            return (
              <li key={step.title} className="flex items-start gap-3">
                <span
                  aria-hidden="true"
                  className="grid size-9 shrink-0 place-items-center rounded-md border border-line bg-surface-2 text-text"
                >
                  <Icon size={18} strokeWidth={1.75} />
                </span>
                <div className="min-w-0 flex-1 pt-0.5">
                  <p className="text-body font-medium text-text">
                    {index + 1}. {step.title}
                  </p>
                  <p className="mt-0.5 text-meta text-text-2">{step.help}</p>
                </div>
              </li>
            )
          })}
        </ol>
        <p className="mt-4 text-meta text-text-2">This uses Safari. Chrome on iPhone does not offer Add to Home Screen.</p>
      </Sheet>
    </>
  )
}
