import { CircleAlert, CircleCheck, Info } from 'lucide-react'
import { createContext, useCallback, useContext, useMemo, useRef, useState, type ReactNode } from 'react'
import { cn } from '../../lib/cn'

type ToastTone = 'default' | 'success' | 'error'

interface ToastItem {
  id: number
  message: string
  tone: ToastTone
}

interface ToastValue {
  show: (message: string, options?: { tone?: ToastTone; durationMs?: number }) => void
}

const ToastContext = createContext<ToastValue | null>(null)

const TONE_ICON: Record<ToastTone, typeof Info> = { default: Info, success: CircleCheck, error: CircleAlert }
const TONE_CLASS: Record<ToastTone, string> = {
  default: 'bg-surface-3 text-text',
  success: 'bg-surface-3 text-text',
  error: 'border-danger/40 bg-surface-3 text-text',
}

export function ToastProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<ToastItem[]>([])
  const nextId = useRef(1)

  const dismiss = useCallback((id: number) => {
    setToasts((current) => current.filter((toast) => toast.id !== id))
  }, [])

  const show = useCallback(
    (message: string, options?: { tone?: ToastTone; durationMs?: number }) => {
      const id = nextId.current++
      const item: ToastItem = { id, message, tone: options?.tone ?? 'default' }
      setToasts((current) => [...current.slice(-2), item])
      window.setTimeout(() => dismiss(id), options?.durationMs ?? 3500)
    },
    [dismiss],
  )

  const value = useMemo(() => ({ show }), [show])

  return (
    <ToastContext.Provider value={value}>
      {children}
      <div
        aria-live="polite"
        aria-atomic="false"
        className="pointer-events-none fixed inset-x-4 bottom-[calc(72px+env(safe-area-inset-bottom))] z-[60] flex flex-col items-center gap-2 md:bottom-6"
      >
        {toasts.map((toast) => {
          const Icon = TONE_ICON[toast.tone]
          return (
            <div
              key={toast.id}
              role="status"
              className={cn(
                'animate-toast-in pointer-events-auto flex max-w-[min(100%,380px)] items-center gap-2.5 rounded-md border border-line px-4 py-2.5 text-body-sm font-medium shadow-float',
                TONE_CLASS[toast.tone],
              )}
            >
              <Icon
                size={18}
                strokeWidth={1.75}
                aria-hidden="true"
                className={toast.tone === 'error' ? 'shrink-0 text-danger' : toast.tone === 'success' ? 'shrink-0 text-success' : 'shrink-0 text-text-2'}
              />
              <span className="min-w-0">{toast.message}</span>
            </div>
          )
        })}
      </div>
    </ToastContext.Provider>
  )
}

export function useToast(): ToastValue {
  const value = useContext(ToastContext)
  if (!value) throw new Error('useToast must be used inside ToastProvider')
  return value
}
