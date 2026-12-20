import type { AppState, StoredEnvelope } from '../types/store'

/**
 * One versioned JSON envelope.
 * v2 holds the full demo state. Older keys (vela:v1) are dropped, not migrated.
 */
export const STORAGE_KEY = 'vela:v2'
export const STORAGE_VERSION = 2
export const LEGACY_STORAGE_KEYS = ['vela:v1']

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

/** Returns stored state only when the envelope version and shape match. Otherwise null. */
export function readStoredState(): Partial<AppState> | null {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) return null
    const parsed: unknown = JSON.parse(raw)
    if (!isRecord(parsed)) return null
    if (parsed.version !== STORAGE_VERSION) return null
    if (!isRecord(parsed.state)) return null
    return parsed.state as Partial<AppState>
  } catch {
    return null
  }
}

export function writeStoredState(state: AppState): void {
  const envelope: StoredEnvelope = { version: STORAGE_VERSION, state }
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(envelope))
  } catch {
    // Private mode or full storage: the state still applies for this session.
  }
}

export function clearStoredState(): void {
  try {
    localStorage.removeItem(STORAGE_KEY)
    for (const key of LEGACY_STORAGE_KEYS) localStorage.removeItem(key)
  } catch {
    // Nothing to clear.
  }
}

/** Optional helper for other tabs or debug tools. */
export function readEnvelope(): StoredEnvelope | null {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) return null
    const parsed: unknown = JSON.parse(raw)
    if (!isRecord(parsed) || parsed.version !== STORAGE_VERSION || !isRecord(parsed.state)) return null
    return parsed as unknown as StoredEnvelope
  } catch {
    return null
  }
}
