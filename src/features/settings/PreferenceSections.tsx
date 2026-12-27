import { Moon } from 'lucide-react'
import { useTheme } from '../../hooks/useTheme'
import { clamp } from '../../lib/format'
import { actions, inQuietHours, useAppState } from '../../store/appStore'
import type { Audience } from '../../types/models'
import type { ThemeChoice } from '../../types/preferences'
import { SegmentedRow, SettingsCard, Switch, SwitchRow } from './controls'

const AUDIENCE_OPTIONS: Array<{ value: Audience; label: string }> = [
  { value: 'everyone', label: 'Everyone' },
  { value: 'followers', label: 'Followers' },
  { value: 'nobody', label: 'Nobody' },
]

export function PrivacySection() {
  const { settings } = useAppState()
  return (
    <SettingsCard>
      <SwitchRow
        label="Private account"
        description="Adds a private label to your profile. Only people who follow you should see new posts."
        checked={settings.privateAccount}
        onChange={(next) => actions.updateSettings({ privateAccount: next })}
      />
      <SegmentedRow<Audience>
        name="commentsAudience"
        label="Who can comment"
        description="Followers lets you comment only on people you follow. Nobody turns the comment box off."
        value={settings.commentsAudience}
        options={AUDIENCE_OPTIONS}
        onChange={(next) => actions.updateSettings({ commentsAudience: next })}
      />
      <SegmentedRow<Audience>
        name="messagesAudience"
        label="Who can message you"
        description="Followers limits new chats to people you follow. Nobody turns new messages and requests off."
        value={settings.messagesAudience}
        options={AUDIENCE_OPTIONS}
        onChange={(next) => actions.updateSettings({ messagesAudience: next })}
      />
      <SwitchRow
        label="Show activity status"
        description="Shows an active line under names in chats."
        checked={settings.showActivityStatus}
        onChange={(next) => actions.updateSettings({ showActivityStatus: next })}
      />
    </SettingsCard>
  )
}

function SpeedRow() {
  const { settings } = useAppState()
  const speed = clamp(Number(settings.defaultSpeed) || 1, 0.25, 2)
  return (
    <div className="flex flex-col gap-2 px-4 py-3.5">
      <div className="flex items-baseline justify-between gap-3">
        <p className="text-body text-text">Default speed</p>
        <span className="text-meta font-semibold tabular-nums text-text" aria-live="polite">
          {speed}x
        </span>
      </div>
      <p className="text-meta text-text-2">Used when a video or Short starts. 0.25x to 2x. The Watch speed menu changes this too.</p>
      <input
        type="range"
        min={0.25}
        max={2}
        step={0.25}
        value={speed}
        onChange={(event) => actions.updateSettings({ defaultSpeed: clamp(Number(event.target.value), 0.25, 2) })}
        aria-label="Default speed"
        className="h-6 w-full cursor-pointer"
        style={{ accentColor: 'var(--accent)' }}
      />
      <div className="flex justify-between text-meta tabular-nums text-text-3" aria-hidden="true">
        <span>0.25x</span>
        <span>1x</span>
        <span>1.5x</span>
        <span>2x</span>
      </div>
    </div>
  )
}

export function PlaybackSection() {
  const { settings } = useAppState()
  return (
    <SettingsCard>
      <SwitchRow
        label="Autoplay next"
        description="Videos and Shorts start on their own, and the next video plays when one ends."
        checked={settings.autoplay}
        onChange={(next) => actions.updateSettings({ autoplay: next })}
      />
      <SwitchRow
        label="Start muted"
        description="Every video and Short starts with sound off."
        checked={settings.mutedByDefault}
        onChange={(next) => actions.updateSettings({ mutedByDefault: next })}
      />
      <SpeedRow />
      <SwitchRow
        label="Data saver"
        description="Loads less video ahead of time in Shorts and Watch."
        checked={settings.dataSaver}
        onChange={(next) => actions.updateSettings({ dataSaver: next })}
      />
    </SettingsCard>
  )
}

export function NotificationsSection() {
  const { settings } = useAppState()
  const paused = settings.pauseAllNotifications
  return (
    <SettingsCard>
      <p className="px-4 pb-1 pt-3.5 text-meta text-text-2">
        These control the rows added to Inbox when you like, comment, follow or save. They change what the app really does.
      </p>
      <SwitchRow
        label="Likes"
        description="Add a row when you like a post, short or video."
        checked={settings.notifyLikes}
        onChange={(next) => actions.updateSettings({ notifyLikes: next })}
        disabled={paused}
      />
      <SwitchRow
        label="Comments"
        description="Add a row when you comment or reply."
        checked={settings.notifyComments}
        onChange={(next) => actions.updateSettings({ notifyComments: next })}
        disabled={paused}
      />
      <SwitchRow
        label="Follows"
        description="Add a row when you follow someone."
        checked={settings.notifyFollows}
        onChange={(next) => actions.updateSettings({ notifyFollows: next })}
        disabled={paused}
      />
      <SwitchRow
        label="Messages"
        description="Count new message requests as unread in Inbox."
        checked={settings.notifyMessages}
        onChange={(next) => actions.updateSettings({ notifyMessages: next })}
        disabled={paused}
      />
      <SwitchRow
        label="Pause all"
        description="No new activity rows are added while paused. Existing rows stay."
        checked={paused}
        onChange={(next) => actions.updateSettings({ pauseAllNotifications: next })}
      />
      <QuietHoursBlock paused={paused} />
    </SettingsCard>
  )
}

/** Quiet hours: new activity rows are held back inside the window. Nothing is queued or sent later. */
function QuietHoursBlock({ paused }: { paused: boolean }) {
  const { settings } = useAppState()
  const quietNow = inQuietHours(settings)
  const inputClass =
    'h-10 rounded-sm border border-line bg-surface-2 px-2.5 text-body-sm tabular-nums text-text'
  return (
    <div className="flex flex-col gap-3 px-4 py-3.5" data-setting="quietHours">
      <div className="flex items-center justify-between gap-4">
        <div className="min-w-0 flex-1">
          <p className="flex items-center gap-1.5 text-body text-text">
            <Moon size={16} strokeWidth={1.75} aria-hidden="true" className="text-text-2" />
            Quiet hours
          </p>
          <p className="mt-0.5 text-meta text-text-2">
            No new activity rows are added during these hours. Nothing is held and sent later. Messages you send and chats still work.
          </p>
        </div>
        <Switch
          checked={settings.quietHours}
          onChange={(next) => actions.updateSettings({ quietHours: next })}
          label="Quiet hours"
          disabled={paused}
        />
      </div>
      {settings.quietHours ? (
        <>
          <div className="flex flex-wrap items-end gap-3">
            <label className="flex flex-col gap-1 text-meta text-text-2">
              From
              <input
                type="time"
                value={settings.quietStart}
                onChange={(event) =>
                  actions.updateSettings({ quietStart: /^\d{2}:\d{2}$/.test(event.target.value) ? event.target.value : settings.quietStart })
                }
                className={inputClass}
              />
            </label>
            <label className="flex flex-col gap-1 text-meta text-text-2">
              To
              <input
                type="time"
                value={settings.quietEnd}
                onChange={(event) =>
                  actions.updateSettings({ quietEnd: /^\d{2}:\d{2}$/.test(event.target.value) ? event.target.value : settings.quietEnd })
                }
                className={inputClass}
              />
            </label>
          </div>
          <p className="text-meta text-text-2" aria-live="polite">
            {paused
              ? 'Pause all is on, so quiet hours make no extra difference right now.'
              : quietNow
                ? `Quiet hours are on now (${settings.quietStart} to ${settings.quietEnd}). New activity rows are held back.`
                : `Quiet hours are set from ${settings.quietStart} to ${settings.quietEnd}. They are off right now.`}
            {settings.quietStart === settings.quietEnd ? ' Start and end are the same, so quiet hours are off.' : ''}
          </p>
        </>
      ) : null}
    </div>
  )
}

const THEME_OPTIONS: Array<{ value: ThemeChoice; label: string }> = [
  { value: 'light', label: 'Light' },
  { value: 'dark', label: 'Dark' },
  { value: 'system', label: 'System' },
]

export function AppearanceSection() {
  const { choice, setChoice } = useTheme()
  const { settings } = useAppState()
  return (
    <div className="flex flex-col gap-3">
      <SettingsCard>
        <SegmentedRow<ThemeChoice>
          name="theme"
          label="Theme"
          description="Light, Dark or follow your device. Remembered on this device."
          value={choice}
          options={THEME_OPTIONS}
          onChange={setChoice}
        />
        <SwitchRow
          label="Reduce motion"
          description="Turns off transitions and animations where the browser allows it."
          checked={settings.reducedMotion}
          onChange={(next) => actions.updateSettings({ reducedMotion: next })}
        />
      </SettingsCard>
      <p className="text-meta text-text-2">Appearance changes apply right away and stay after a reload.</p>
    </div>
  )
}

export function AccessibilitySection() {
  const { settings } = useAppState()
  return (
    <SettingsCard>
      <SwitchRow
        label="Larger text"
        description="Scales text across the app."
        checked={settings.textScale === 'large'}
        onChange={(next) => actions.updateSettings({ textScale: next ? 'large' : 'normal' })}
      />
      <SwitchRow
        label="High contrast"
        description="Stronger text and borders in light and dark."
        checked={settings.highContrast}
        onChange={(next) => actions.updateSettings({ highContrast: next })}
      />
      <SwitchRow
        label="Captions default on"
        description="Videos open with captions on. Each player keeps its own CC switch."
        checked={settings.captionsDefault}
        onChange={(next) => actions.updateSettings({ captionsDefault: next })}
      />
    </SettingsCard>
  )
}
