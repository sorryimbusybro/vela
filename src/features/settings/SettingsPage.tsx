import {
  Accessibility,
  ChevronRight,
  Database,
  Info,
  Palette,
  Play,
  Timer,
  type LucideIcon,
} from 'lucide-react'
import { Link } from 'react-router'
import { PageHeader } from '../../components/ui/PageHeader'
import { SETTINGS_SECTIONS, type SettingsSectionId } from '../../config'

const SECTION_ICONS: Record<SettingsSectionId, LucideIcon> = {
  appearance: Palette,
  playback: Play,
  time: Timer,
  accessibility: Accessibility,
  data: Database,
  about: Info,
}

export function SettingsPage() {
  return (
    <div className="mx-auto w-full max-w-[680px]">
      <PageHeader title="Settings" />
      <div className="px-4 md:px-6 xl:px-8">
        <div className="overflow-hidden rounded-lg border border-line bg-surface">
          <ul className="divide-y divide-line">
            {SETTINGS_SECTIONS.map((section) => {
              const Icon = SECTION_ICONS[section.id]
              return (
                <li key={section.id}>
                  <Link
                    to={`/settings/${section.id}`}
                    className="flex min-h-[52px] items-center gap-3 px-4 py-3 transition-colors duration-[120ms] ease-out hover:bg-surface-2"
                  >
                    <Icon size={20} strokeWidth={1.75} aria-hidden="true" className="shrink-0 text-text-2" />
                    <span className="flex-1 text-body font-medium text-text">{section.label}</span>
                    <ChevronRight size={20} aria-hidden="true" className="shrink-0 text-text-3" />
                  </Link>
                </li>
              )
            })}
          </ul>
        </div>
      </div>
    </div>
  )
}
