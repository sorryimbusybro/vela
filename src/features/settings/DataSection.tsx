import { BarChart3, Check, ChevronRight, Download, FileX, History, Radio, RotateCcw } from 'lucide-react'
import { useEffect, useState, type ComponentType } from 'react'
import { useNavigate } from 'react-router'
import { Button } from '../../components/ui/Button'
import { Sheet } from '../../components/ui/Sheet'
import { useToast } from '../../components/ui/Toast'
import { cn } from '../../lib/cn'
import { clearAnalyticsData, getAnalyticsEventCount } from '../../lib/analytics'
import { isChannelsDataCorrupt, resetChannelsData } from '../../lib/channels'
import { downloadDataExport } from '../../lib/exportData'
import { STORAGE_KEY } from '../../lib/storage'
import { actions, useAppState } from '../../store/appStore'
import { SettingsCard } from './controls'

type DataAction = 'history' | 'drafts' | 'analytics' | 'channels' | 'reset'

const ACTIONS: Record<
  DataAction,
  { title: string; description: string; continueLabel: string; confirmLabel: string; done: string }
> = {
  history: {
    title: 'Clear watched history',
    description:
      'This removes everything in your watch history and your saved playback positions on this device. Shelves and likes stay as they are.',
    continueLabel: 'Clear watched history',
    confirmLabel: 'Yes, clear history',
    done: 'Watch history cleared',
  },
  drafts: {
    title: 'Clear drafts',
    description: 'This removes every saved draft and its uploaded files from this device. Published posts stay as they are.',
    continueLabel: 'Clear drafts',
    confirmLabel: 'Yes, clear drafts',
    done: 'Drafts cleared',
  },
  analytics: {
    title: 'Clear analytics data',
    description: 'This removes every Studio analytics event on this device: views, watch time, likes, saves, comments, shares, follows and profile views. Your posts, likes, saves and history stay as they are.',
    continueLabel: 'Clear analytics data',
    confirmLabel: 'Yes, clear analytics',
    done: 'Analytics data cleared',
  },
  channels: {
    title: 'Reset channel data',
    description:
      'This removes every channel post, member, reaction, poll vote and invite on this device, then restores the demo channels. Nothing else changes.',
    continueLabel: 'Reset channel data',
    confirmLabel: 'Yes, reset channel data',
    done: 'Channel data reset',
  },
  reset: {
    title: 'Reset demo data',
    description:
      'This clears everything the demo stores on this device: profile edits, likes, shelves, uploads, drafts, chats, settings and watch history. Seed content comes back.',
    continueLabel: 'Reset demo data',
    confirmLabel: 'Yes, reset everything',
    done: 'Demo data reset',
  },
}

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`
  if (bytes < 1024 * 1024) return `${Math.max(1, Math.round(bytes / 1024))} KB`
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`
}

function ActionRow({
  icon: Icon,
  label,
  description,
  onClick,
  danger = false,
}: {
  icon: ComponentType<{ size?: number; strokeWidth?: number; 'aria-hidden'?: 'true' | boolean; className?: string }>
  label: string
  description: string
  onClick: () => void
  danger?: boolean
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="flex w-full items-center gap-3 px-4 py-2.5 text-left transition-colors duration-[120ms] ease-out hover:bg-surface-2"
    >
      <Icon size={19} strokeWidth={1.8} aria-hidden="true" className={cn('shrink-0', danger ? 'text-danger' : 'text-text-2')} />
      <span className="min-w-0 flex-1">
        <span className={cn('block text-body', danger ? 'text-danger' : 'text-text')}>{label}</span>
        <span className="mt-0.5 block text-meta text-text-2">{description}</span>
      </span>
      <ChevronRight size={18} aria-hidden="true" className="shrink-0 text-text-3" />
    </button>
  )
}

/**
 * Data settings: real JSON export, storage line and three clear actions. Each clear action opens
 * a sheet with the confirm row inside it; the browser confirm() is never used.
 */
export function DataSection() {
  const state = useAppState()
  const toast = useToast()
  const navigate = useNavigate()
  const [action, setAction] = useState<DataAction | null>(null)
  const [confirming, setConfirming] = useState(false)
  const [siteUsage, setSiteUsage] = useState<number | null>(null)
  const [exported, setExported] = useState<{ fileName: string; bytes: number } | null>(null)

  let localBytes = 0
  try {
    localBytes = new Blob([localStorage.getItem(STORAGE_KEY) ?? '']).size
  } catch {
    localBytes = 0
  }

  useEffect(() => {
    let alive = true
    if (typeof navigator !== 'undefined' && navigator.storage?.estimate) {
      navigator.storage
        .estimate()
        .then((estimate) => {
          if (alive && typeof estimate.usage === 'number') setSiteUsage(estimate.usage)
        })
        .catch(() => {})
    }
    return () => {
      alive = false
    }
  }, [state])

  const runExport = () => {
    try {
      const result = downloadDataExport(state)
      setExported(result)
      toast.show('Data exported', { tone: 'success' })
    } catch {
      toast.show('Could not build the export file. Try again.')
    }
  }

  const openAction = (next: DataAction) => {
    setConfirming(false)
    setAction(next)
  }
  const closeSheet = () => {
    setAction(null)
    setConfirming(false)
  }

  const runAction = () => {
    if (!action) return
    const meta = ACTIONS[action]
    closeSheet()
    if (action === 'history') {
      actions.clearWatchProgress()
      toast.show(meta.done, { tone: 'success' })
    } else if (action === 'analytics') {
      clearAnalyticsData()
      toast.show(meta.done, { tone: 'success' })
    } else if (action === 'drafts') {
      actions.clearDrafts()
      toast.show(meta.done, { tone: 'success' })
    } else if (action === 'channels') {
      resetChannelsData()
      toast.show(meta.done, { tone: 'success' })
    } else {
      actions.resetDemoData()
      toast.show(meta.done, { tone: 'success' })
      navigate('/')
    }
  }

  const meta = ACTIONS[action ?? 'history']
  const draftCount = state.drafts.length
  const analyticsCount = getAnalyticsEventCount()
  const isReset = action === 'reset'

  return (
    <>
      <SettingsCard>
        <div className="flex flex-col gap-1 px-4 py-2.5">
          <p className="text-body text-text">Export your data</p>
          <p className="text-meta text-text-2">
            Get one JSON file with your likes, saves, follows, comments, uploads, chats, watch history and settings from this
            device. It is built in the browser and saved straight to your device.
          </p>
        </div>
        <div className="flex flex-col gap-2 px-4 py-2.5">
          <div>
            <Button
              variant="secondary"
              onClick={runExport}
              icon={<Download size={18} strokeWidth={1.8} aria-hidden="true" />}
              className="rounded-sm"
            >
              {exported ? 'Download again' : 'Download JSON'}
            </Button>
          </div>
          {exported ? (
            <div role="status" className="flex items-start gap-2.5 rounded-md border border-line bg-surface-2 px-3 py-2.5">
              <span
                aria-hidden="true"
                className="mt-0.5 grid size-5 shrink-0 place-items-center rounded-full bg-accent-soft text-accent"
              >
                <Check size={13} strokeWidth={2.5} />
              </span>
              <p className="min-w-0 flex-1 text-meta text-text-2">
                <span className="block break-all font-medium text-text">{exported.fileName}</span>
                Exported {formatBytes(exported.bytes)} to your device.
              </p>
            </div>
          ) : null}
        </div>
      </SettingsCard>

      <SettingsCard>
        <div className="flex flex-col gap-1 px-4 py-2.5">
          <p className="text-body text-text">Storage used</p>
          <p className="text-meta text-text-2">
            About {formatBytes(localBytes)} of app data in this browser
            {siteUsage !== null && siteUsage > 0 ? `, ${formatBytes(siteUsage)} of site storage in use` : ''}.
          </p>
        </div>
        <ActionRow
          icon={History}
          label="Clear watched history"
          description="Removes watch progress and the history list."
          onClick={() => openAction('history')}
        />
        <ActionRow
          icon={FileX}
          label="Clear drafts"
          description={draftCount === 0 ? 'No drafts saved right now.' : `${draftCount} ${draftCount === 1 ? 'draft' : 'drafts'} saved on this device.`}
          onClick={() => openAction('drafts')}
        />
        <ActionRow
          icon={BarChart3}
          label="Clear analytics data"
          description={analyticsCount === 0 ? 'No Studio analytics events on this device right now.' : `${analyticsCount} Studio analytics ${analyticsCount === 1 ? 'event' : 'events'} on this device.`}
          onClick={() => openAction('analytics')}
        />
        <ActionRow
          icon={Radio}
          label="Reset channel data"
          description={isChannelsDataCorrupt() ? 'Channel data on this device was unreadable. Tap to restore the demo channels.' : 'Restores the demo channels and clears channel posts, members and invites.'}
          onClick={() => openAction('channels')}
        />
        <ActionRow
          icon={RotateCcw}
          label="Reset demo data"
          description="Clears everything local and restores the seed state."
          danger
          onClick={() => openAction('reset')}
        />
      </SettingsCard>

      <Sheet open={action !== null} onClose={closeSheet} title={meta.title} description="This only affects this device.">
        <div className="flex flex-col gap-3 pt-1">
          <p className="text-body-sm text-text-2">{meta.description}</p>
          {confirming ? (
            <div
              role="group"
              aria-label="Confirm"
              className="flex flex-wrap items-center justify-between gap-3 rounded-md border border-line bg-surface-2 p-3"
            >
              <p className="min-w-0 flex-1 text-body-sm font-medium text-text">Are you sure? This cannot be undone.</p>
              <div className="ml-auto flex shrink-0 items-center gap-2">
                <Button size="sm" variant="secondary" onClick={() => setConfirming(false)}>
                  Cancel
                </Button>
                <Button size="sm" variant="danger" onClick={runAction}>
                  {meta.confirmLabel}
                </Button>
              </div>
            </div>
          ) : (
            <div className="flex items-center justify-end gap-2 pt-1">
              <Button variant="secondary" onClick={closeSheet}>
                Cancel
              </Button>
              <Button variant={isReset ? 'danger' : 'secondary'} onClick={() => setConfirming(true)}>
                {meta.continueLabel}
              </Button>
            </div>
          )}
        </div>
      </Sheet>
    </>
  )
}
