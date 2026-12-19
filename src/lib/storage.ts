import type { ThemeChoice } from '../types/preferences'

export const STORAGE_KEY = 'vela:v1'

interface PersistedState {
  theme?: ThemeChoice
}

function readState(): PersistedState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) return {}
    const parsed: unknown = JSON.parse(raw)
    return parsed && typeof parsed === 'object' ? (parsed as PersistedState) : {}
  } catch {
    return {}
  }
}

function writeState(state: PersistedState): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state))
  } catch {
    // Private mode or full storage: the choice still applies for this session.
  }
}

export function readStoredTheme(): ThemeChoice {
  const theme = readState().theme
  return theme === 'dark' || theme === 'light' || theme === 'system' ? theme : 'system'
}

export function writeStoredTheme(theme: ThemeChoice): void {
  writeState({ ...readState(), theme })
}
