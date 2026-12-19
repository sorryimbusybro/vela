import { registerSW } from 'virtual:pwa-register'

export interface PwaState {
  needRefresh: boolean
  offlineReady: boolean
}

let state: PwaState = { needRefresh: false, offlineReady: false }
const listeners = new Set<() => void>()
let updateServiceWorker: ((reload?: boolean) => Promise<void>) | null = null

function setState(next: Partial<PwaState>): void {
  state = { ...state, ...next }
  listeners.forEach((listener) => listener())
}

export function subscribePwa(listener: () => void): () => void {
  listeners.add(listener)
  return () => {
    listeners.delete(listener)
  }
}

export function getPwaState(): PwaState {
  return state
}

export function dismissRefresh(): void {
  setState({ needRefresh: false })
}

export function dismissOfflineReady(): void {
  setState({ offlineReady: false })
}

export function applyUpdate(): void {
  if (updateServiceWorker) void updateServiceWorker(true)
}

export function registerPwa(): void {
  updateServiceWorker = registerSW({
    immediate: true,
    onNeedRefresh() {
      setState({ needRefresh: true })
    },
    onOfflineReady() {
      setState({ offlineReady: true })
    },
    onRegisteredSW(_url, registration) {
      if (!registration) return
      window.setInterval(() => {
        if (navigator.onLine) void registration.update()
      }, 60 * 60 * 1000)
    },
  })
}
