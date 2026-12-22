import { ExternalLink } from 'lucide-react'
import { buttonClass } from '../../components/ui/Button'
import { APP_VERSION, REPO_URL } from '../../config'
import { SettingsCard } from './controls'

export function AboutSection() {
  return (
    <div className="flex flex-col gap-3">
      <SettingsCard>
        <dl className="divide-y divide-line">
          <div className="flex items-center justify-between gap-4 px-4 py-3.5">
            <dt className="shrink-0 text-body-sm text-text-2">Version</dt>
            <dd className="text-body-sm font-medium tabular-nums text-text">{APP_VERSION}</dd>
          </div>
          <div className="flex items-center justify-between gap-4 px-4 py-3.5">
            <dt className="shrink-0 text-body-sm text-text-2">Licence</dt>
            <dd className="text-right text-body-sm text-text">Demo project. Media credits in public/media/CREDITS.md.</dd>
          </div>
          <div className="flex items-center justify-between gap-4 px-4 py-3.5">
            <dt className="shrink-0 text-body-sm text-text-2">Made by</dt>
            <dd className="text-body-sm font-medium text-text">Manish</dd>
          </div>
        </dl>
        <div className="px-4 py-3.5">
          <a href={REPO_URL} target="_blank" rel="noreferrer noopener" className={buttonClass('secondary', 'md', 'w-full sm:w-auto')}>
            <ExternalLink size={16} strokeWidth={1.75} aria-hidden="true" />
            Repository on GitHub
          </a>
        </div>
      </SettingsCard>
      <p className="text-meta text-text-2">
        Vela is one app for short video, photo posts and long video. Your data stays on this device.
      </p>
    </div>
  )
}
