import { useSyncExternalStore } from 'react'
import { getPwaState, subscribePwa, type PwaState } from '../lib/pwa'

export function usePwaState(): PwaState {
  return useSyncExternalStore(subscribePwa, getPwaState)
}
