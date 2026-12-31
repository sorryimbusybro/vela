import { X } from 'lucide-react'
import { useEffect, useId, useRef, type ReactNode } from 'react'
import { createPortal } from 'react-dom'
import { cn } from '../../lib/cn'
import { IconButton } from './IconButton'

interface SheetProps {
  open: boolean
  onClose: () => void
  title?: string
  description?: string
  children?: ReactNode
  footer?: ReactNode
  className?: string
}

/**
 * Bottom sheet on phone, centered dialog on tablet and desktop.
 * Escape or a tap on the scrim closes it. Focus moves in on open and returns on close.
 */
export function Sheet({ open, onClose, title, description, children, footer, className }: SheetProps) {
  const panelRef = useRef<HTMLDivElement>(null)
  const returnFocusRef = useRef<HTMLElement | null>(null)
  const titleId = useId()
  const descId = useId()

  useEffect(() => {
    if (!open) return
    returnFocusRef.current = document.activeElement instanceof HTMLElement ? document.activeElement : null
    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.stopPropagation()
        onClose()
        return
      }
      if (event.key !== 'Tab') return
      const panel = panelRef.current
      if (!panel) return
      const focusable = panel.querySelectorAll<HTMLElement>(
        'a[href], button:not([disabled]), textarea, input, select, [tabindex]:not([tabindex="-1"])',
      )
      if (focusable.length === 0) {
        event.preventDefault()
        panel.focus()
        return
      }
      const first = focusable[0]
      const last = focusable[focusable.length - 1]
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault()
        last.focus()
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault()
        first.focus()
      }
    }
    document.addEventListener('keydown', onKeyDown)
    const focusTimer = window.setTimeout(() => panelRef.current?.focus(), 20)
    return () => {
      document.body.style.overflow = previousOverflow
      document.removeEventListener('keydown', onKeyDown)
      window.clearTimeout(focusTimer)
      returnFocusRef.current?.focus()
    }
  }, [open, onClose])

  if (!open) return null

  return createPortal(
    <div className="fixed inset-0 z-50 flex items-end justify-center md:items-center md:p-6">
      <button
        type="button"
        aria-label="Close sheet"
        tabIndex={-1}
        onClick={onClose}
        className="animate-fade-in absolute inset-0 cursor-default bg-overlay"
      />
      <div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={title ? titleId : undefined}
        aria-describedby={description ? descId : undefined}
        tabIndex={-1}
        className={cn(
          'animate-sheet-in relative flex max-h-[88dvh] w-full flex-col overflow-hidden rounded-t-[10px] border-t border-line bg-surface outline-none',
          'md:max-h-[80dvh] md:max-w-[480px] md:rounded-md md:border',
          className,
        )}
      >
        <div aria-hidden="true" className="mx-auto mt-1.5 h-1 w-8 shrink-0 rounded-full bg-line-strong md:hidden" />
        {title ? (
          <header className="flex h-11 shrink-0 items-center gap-2 px-4">
            <div className="min-w-0 flex-1">
              <h2 id={titleId} className="truncate text-title-3 text-text">
                {title}
              </h2>
              {description ? (
                <p id={descId} className="truncate text-meta text-text-2">
                  {description}
                </p>
              ) : null}
            </div>
            <IconButton label="Close" onClick={onClose} className="-mr-2 size-9">
              <X size={20} strokeWidth={1.8} aria-hidden="true" />
            </IconButton>
          </header>
        ) : (
          <div className="flex justify-end px-2 pt-1.5">
            <IconButton label="Close" onClick={onClose} className="-mr-0 size-9">
              <X size={20} strokeWidth={1.8} aria-hidden="true" />
            </IconButton>
          </div>
        )}
        <div className="min-h-0 flex-1 overflow-y-auto px-4 pb-4">{children}</div>
        {footer ? (
          <footer className="shrink-0 border-t border-line px-4 pb-[calc(10px+env(safe-area-inset-bottom))] pt-2.5 md:pb-2.5">
            {footer}
          </footer>
        ) : (
          <div className="h-[env(safe-area-inset-bottom)] shrink-0 md:hidden" />
        )}
      </div>
    </div>,
    document.body,
  )
}
