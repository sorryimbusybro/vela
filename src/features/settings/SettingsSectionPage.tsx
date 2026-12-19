import {
  Accessibility,
  Check,
  Database,
  Moon,
  Play,
  Smartphone,
  Sun,
  Timer,
  type LucideIcon,
} from 'lucide-react'
import { useParams } from 'react-router'
import { EmptyState } from '../../components/ui/EmptyState'
import { Logo } from '../../components/ui/Logo'
import { PageHeader } from '../../components/ui/PageHeader'
import { APP_VERSION, REPO_URL, SETTINGS_SECTIONS } from '../../config'
import { useTheme } from '../../hooks/useTheme'
import { cn } from '../../lib/cn'
import { NotFoundPage } from '../../pages/NotFoundPage'
import type { ThemeChoice } from '../../types/preferences'

const THEME_OPTIONS: Array<{ value: ThemeChoice; title: string; hint: string; icon: LucideIcon }> = [
  { value: 'dark', title: 'Harbor', hint: 'Deep ink and warm white. Easy on the eyes at night.', icon: Moon },
  { value: 'light', title: 'Daylight', hint: 'White canvas with cool gray surfaces.', icon: Sun },
  { value: 'system', title: 'System', hint: 'Follow your device setting.', icon: Smartphone },
]

const EMPTY_SECTIONS = {
  playback: {
    icon: Play,
    title: 'Playback settings are not built yet',
    help: 'Autoplay, sound and data saver options will live here.',
  },
  time: {
    icon: Timer,
    title: 'Time budget is not built yet',
    help: 'A daily watch limit and the time ring will live here.',
  },
  accessibility: {
    icon: Accessibility,
    title: 'Accessibility settings are not built yet',
    help: 'Text size, captions and reduced motion will live here.',
  },
  data: {
    icon: Database,
    title: 'Data controls are not built yet',
    help: 'Local storage, downloads and reset will live here.',
  },
} as const

function AppearanceSettings() {
  const { choice, setChoice } = useTheme()

  return (
    <div className="mx-auto w-full max-w-[680px]">
      <PageHeader title="Appearance" description="Choose how Vela looks." />
      <div className="px-4 md:px-6 xl:px-8">
        <div role="radiogroup" aria-label="Theme" className="overflow-hidden rounded-lg border border-line bg-surface">
          {THEME_OPTIONS.map((option) => {
            const Icon = option.icon
            const active = choice === option.value
            return (
              <button
                key={option.value}
                type="button"
                role="radio"
                aria-checked={active}
                onClick={() => setChoice(option.value)}
                className={cn(
                  'flex min-h-16 w-full items-center gap-3 border-b border-line px-4 py-3 text-left transition-colors duration-[120ms] ease-out last:border-b-0',
                  active ? 'bg-surface-2' : 'hover:bg-surface-2',
                )}
              >
                <span
                  aria-hidden="true"
                  className={cn(
                    'grid size-10 shrink-0 place-items-center rounded-full',
                    active ? 'bg-accent-soft text-accent' : 'bg-surface-2 text-text-2',
                  )}
                >
                  <Icon size={20} strokeWidth={1.75} />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block text-body-strong text-text">{option.title}</span>
                  <span className="mt-0.5 block text-meta text-text-2">{option.hint}</span>
                </span>
                <span
                  aria-hidden="true"
                  className={cn(
                    'grid size-5 shrink-0 place-items-center rounded-full border',
                    active ? 'border-accent bg-accent text-on-accent' : 'border-line-strong',
                  )}
                >
                  {active ? <Check size={14} strokeWidth={3} /> : null}
                </span>
              </button>
            )
          })}
        </div>
        <p className="mt-3 text-meta text-text-2">Your choice is saved on this device.</p>
      </div>
    </div>
  )
}

function AboutSection() {
  return (
    <div className="mx-auto w-full max-w-[680px]">
      <PageHeader title="About" />
      <div className="px-4 md:px-6 xl:px-8">
        <div className="rounded-lg border border-line bg-surface p-5">
          <Logo />
          <p className="mt-4 text-body text-text">Vela is one app for short video, photo posts and long video.</p>
          <p className="mt-1 text-body-sm text-text-2">
            Version {APP_VERSION}. Demo build. Your data stays on this device.
          </p>
          <a
            href={REPO_URL}
            target="_blank"
            rel="noreferrer"
            className="mt-5 inline-flex h-11 items-center justify-center rounded-md bg-surface-2 px-5 text-body-strong text-text transition-colors duration-[120ms] ease-out hover:bg-surface-3 active:scale-[0.97] md:h-10"
          >
            Open the project on GitHub
          </a>
        </div>
      </div>
    </div>
  )
}

export function SettingsSectionPage() {
  const { section } = useParams()
  const meta = SETTINGS_SECTIONS.find((item) => item.id === section)

  if (!meta) return <NotFoundPage />
  if (meta.id === 'appearance') return <AppearanceSettings />
  if (meta.id === 'about') return <AboutSection />

  const copy = EMPTY_SECTIONS[meta.id]
  return (
    <div className="mx-auto w-full max-w-[680px]">
      <PageHeader title={meta.label} />
      <EmptyState icon={copy.icon} title={copy.title} help={copy.help} />
    </div>
  )
}
