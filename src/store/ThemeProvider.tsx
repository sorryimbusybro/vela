import { useCallback, useEffect, useMemo, useState, type ReactNode } from 'react'
import { actions, useAppState } from './appStore'
import type { ThemeChoice } from '../types/preferences'
import { ThemeContext, type ResolvedTheme } from './themeContext'

const DARK_QUERY = '(prefers-color-scheme: dark)'
const THEME_COLORS: Record<ResolvedTheme, string> = { dark: '#0B0B0C', light: '#FAFAFA' }

function readSystemTheme(): ResolvedTheme {
  return window.matchMedia(DARK_QUERY).matches ? 'dark' : 'light'
}

/** Theme lives in the same versioned store as the rest of the demo state (settings.theme). */
export function ThemeProvider({ children }: { children: ReactNode }) {
  const { settings } = useAppState()
  const choice = settings.theme
  const [system, setSystem] = useState<ResolvedTheme>(() => readSystemTheme())

  useEffect(() => {
    const media = window.matchMedia(DARK_QUERY)
    const onChange = () => setSystem(media.matches ? 'dark' : 'light')
    media.addEventListener('change', onChange)
    return () => media.removeEventListener('change', onChange)
  }, [])

  const resolved: ResolvedTheme = choice === 'system' ? system : choice

  useEffect(() => {
    document.documentElement.classList.toggle('dark', resolved === 'dark')
    for (const meta of document.querySelectorAll('meta[name="theme-color"]')) {
      meta.setAttribute('content', THEME_COLORS[resolved])
    }
  }, [resolved])

  // Accessibility and motion choices apply through root classes and tokens.
  const { textScale, highContrast, reducedMotion, captionsDefault } = settings
  useEffect(() => {
    const root = document.documentElement
    root.classList.toggle('text-large', textScale === 'large')
    root.classList.toggle('high-contrast', highContrast)
    root.classList.toggle('reduce-motion', reducedMotion)
    root.classList.toggle('captions-on', captionsDefault)
  }, [textScale, highContrast, reducedMotion, captionsDefault])

  const setChoice = useCallback((next: ThemeChoice) => {
    actions.updateSettings({ theme: next })
  }, [])

  const value = useMemo(() => ({ choice, resolved, setChoice }), [choice, resolved, setChoice])

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>
}
