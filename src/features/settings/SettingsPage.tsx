import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router'
import { SETTINGS_SECTIONS, type SettingsSectionId } from '../../config'
import { usePageTitle } from '../../hooks/usePageTitle'
import { cn } from '../../lib/cn'
import { AboutSection } from './AboutSection'
import { AccountSection } from './AccountSection'
import { DataSection } from './DataSection'
import { FeedSection } from './FeedSection'
import { TimeSection } from './TimeSection'
import {
  AccessibilitySection,
  AppearanceSection,
  NotificationsSection,
  PlaybackSection,
  PrivacySection,
} from './PreferenceSections'

const SECTION_DESCRIPTIONS: Record<SettingsSectionId, string> = {
  account: 'Your name, handle, photo and links. Changes show everywhere in the app.',
  privacy: 'Who can comment and message you. These change how the app behaves.',
  feed: 'Your For You and Following feeds: muted topics, hidden words and restart.',
  playback: 'How videos and Shorts start and load.',
  time: 'Time spent today, a daily limit and the past 7 days.',
  notifications: 'Which actions add rows to your Inbox activity.',
  appearance: 'Theme and motion.',
  accessibility: 'Text size, contrast and captions.',
  data: 'What this browser stores, and ways to clear it.',
  about: 'Version, licence and credits.',
}

function SectionBody({ id }: { id: SettingsSectionId }) {
  switch (id) {
    case 'account':
      return <AccountSection />
    case 'privacy':
      return <PrivacySection />
    case 'feed':
      return <FeedSection />
    case 'playback':
      return <PlaybackSection />
    case 'time':
      return <TimeSection />
    case 'notifications':
      return <NotificationsSection />
    case 'appearance':
      return <AppearanceSection />
    case 'accessibility':
      return <AccessibilitySection />
    case 'data':
      return <DataSection />
    case 'about':
      return <AboutSection />
  }
}

function useIsDesktop(): boolean {
  const [desktop, setDesktop] = useState(() =>
    typeof window !== 'undefined' ? window.matchMedia('(min-width: 48rem)').matches : false,
  )
  useEffect(() => {
    const media = window.matchMedia('(min-width: 48rem)')
    const onChange = () => setDesktop(media.matches)
    media.addEventListener('change', onChange)
    return () => media.removeEventListener('change', onChange)
  }, [])
  return desktop
}

/**
 * Settings: sidebar plus one section on desktop; stacked sections on phone at /settings,
 * or a single section at /settings/:section with the back arrow in the top bar.
 */
export function SettingsPage() {
  const { section } = useParams()
  const desktop = useIsDesktop()
  const active = SETTINGS_SECTIONS.find((item) => item.id === section) ?? null
  const activeId: SettingsSectionId = active?.id ?? 'account'
  usePageTitle(active ? active.label : 'Settings')

  if (desktop) {
    return (
      <div className="mx-auto grid w-full max-w-[1080px] grid-cols-[220px_minmax(0,1fr)] gap-8 px-6 pb-14 pt-6 lg:grid-cols-[240px_minmax(0,1fr)] xl:px-8">
        <aside>
          <nav aria-label="Settings sections" className="sticky top-[60px] flex flex-col gap-0.5">
            {SETTINGS_SECTIONS.map((item) => {
              const isActive = item.id === activeId
              return (
                <Link
                  key={item.id}
                  to={`/settings/${item.id}`}
                  aria-current={isActive ? 'page' : undefined}
                  className={cn(
                    'flex h-10 items-center rounded-sm px-3 text-body-sm transition-colors duration-[120ms] ease-out',
                    isActive
                      ? 'bg-accent-soft font-semibold text-accent'
                      : 'font-medium text-text-2 hover:bg-surface-2 hover:text-text',
                  )}
                >
                  {item.label}
                </Link>
              )
            })}
          </nav>
        </aside>
        <div className="min-w-0 max-w-[720px]">
          <header className="pb-3">
            <h2 className="text-title-2 text-text">{SETTINGS_SECTIONS.find((item) => item.id === activeId)?.label}</h2>
            <p className="mt-1 text-body-sm text-text-2">{SECTION_DESCRIPTIONS[activeId]}</p>
          </header>
          <SectionBody id={activeId} />
        </div>
      </div>
    )
  }

  const sections = active ? [active] : SETTINGS_SECTIONS
  return (
    <div className="mx-auto flex w-full max-w-[680px] flex-col gap-8 px-4 pb-12 pt-3">
      {sections.map((item, index) => (
        <section
          key={item.id}
          aria-labelledby={`settings-${item.id}`}
          className={cn(index > 0 && !active && 'border-t border-line pt-8')}
        >
          <header className="pb-3">
            <h2 id={`settings-${item.id}`} className="text-title-2 text-text">
              {item.label}
            </h2>
            <p className="mt-1 text-body-sm text-text-2">{SECTION_DESCRIPTIONS[item.id]}</p>
          </header>
          <SectionBody id={item.id} />
        </section>
      ))}
    </div>
  )
}
