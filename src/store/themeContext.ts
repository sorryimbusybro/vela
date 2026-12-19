import { createContext } from 'react'
import type { ThemeChoice } from '../types/preferences'

export type ResolvedTheme = 'dark' | 'light'

export interface ThemeValue {
  choice: ThemeChoice
  resolved: ResolvedTheme
  setChoice: (choice: ThemeChoice) => void
}

export const ThemeContext = createContext<ThemeValue | null>(null)
