import { CalendarClock, Trash2 } from 'lucide-react'
import { useMemo, useState } from 'react'
import { Link } from 'react-router'
import { Button, ButtonLink } from '../../components/ui/Button'
import { EmptyState } from '../../components/ui/EmptyState'
import { Sheet } from '../../components/ui/Sheet'
import { useToast } from '../../components/ui/Toast'
import { usePageTitle } from '../../hooks/usePageTitle'
import { contentPath } from '../../lib/links'
import { deleteLocalFile } from '../../lib/localMedia'
import { actions, useAppState } from '../../store/appStore'
import { getUser, isScheduled } from '../../store/selectors'
import type { ContentItem } from '../../types/models'

function whenLabel(iso: string): string {
  const date = new Date(iso)
  return date.toLocaleString(undefined, { weekday: 'short', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })
}

function toLocalInput(iso: string): string {
  const date = new Date(iso)
  const pad = (n: number) => String(n).padStart(2, '0')
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`
}

/**
 * Scheduled posts list. Local only: a scheduled post goes live when Vela is open or next opened
 * after its time. From here you can publish now, reschedule or cancel.
 */
export function ScheduledPage() {
  usePageTitle('Scheduled')
  const state = useAppState()
  const toast = useToast()
  const [rescheduleId, setRescheduleId] = useState<string | null>(null)
  const [when, setWhen] = useState('')
  const [cancelItem, setCancelItem] = useState<ContentItem | null>(null)
  const scheduled = useMemo(
    () =>
      state.uploads
        .filter((item) => isScheduled(item) && item.authorId === state.sessionUserId)
        .sort((a, b) => (a.scheduledAt ?? '').localeCompare(b.scheduledAt ?? '')),
    [state.uploads, state.sessionUserId],
  )
  const target = rescheduleId ? scheduled.find((item) => item.id === rescheduleId) : null

  const publishNow = (item: ContentItem) => {
    const stamp = new Date().toISOString()
    actions.updateUpload(item.id, { scheduledAt: null, createdAt: stamp })
    toast.show('Published now', { tone: 'success', action: { label: 'Open', to: contentPath(item) } })
  }

  const saveReschedule = () => {
    if (!target || !when) return
    const time = new Date(when).getTime()
    if (!Number.isFinite(time) || time <= Date.now()) {
      toast.show('Pick a time in the future', { tone: 'error' })
      return
    }
    actions.updateUpload(target.id, { scheduledAt: new Date(time).toISOString() })
    setRescheduleId(null)
    toast.show(`Scheduled for ${whenLabel(new Date(time).toISOString())}`, { tone: 'success' })
  }

  const confirmCancel = () => {
    if (!cancelItem) return
    for (const media of cancelItem.media) {
      if (media.storageKey) void deleteLocalFile(media.storageKey)
    }
    actions.removeUpload(cancelItem.id)
    setCancelItem(null)
    toast.show('Scheduled post cancelled', { tone: 'success' })
  }

  return (
    <div className="mx-auto w-full max-w-[600px] px-4 pb-16 pt-4 md:px-6">
      <div className="rounded-md border border-line bg-surface-2 px-3.5 py-3">
        <p className="flex items-center gap-2 text-body-sm font-semibold text-text">
          <CalendarClock size={17} strokeWidth={1.75} aria-hidden="true" />
          Local schedule
        </p>
        <p className="mt-1 text-meta text-text-2">
          Scheduled posts publish on this device when Vela is open, or the next time you open it after the set time. Nothing is sent to a server.
        </p>
      </div>

      {scheduled.length === 0 ? (
        <EmptyState
          icon={CalendarClock}
          title="Nothing scheduled"
          help="Pick a date and time in Create post, under Schedule, and the post shows up here until it goes live."
          action={
            <ButtonLink to="/upload" variant="secondary" size="sm">
              Create post
            </ButtonLink>
          }
        />
      ) : (
        <ul className="mt-4 flex flex-col divide-y divide-line border-y border-line">
          {scheduled.map((item) => {
            const author = getUser(state, item.authorId)
            const poster = item.media[0]?.posterUrl ?? item.media[0]?.url
            return (
              <li key={item.id} className="flex items-center gap-3 py-3">
                <span className="block size-14 shrink-0 overflow-hidden rounded-sm border border-line bg-surface-2">
                  {poster ? <img src={poster} alt="" loading="lazy" decoding="async" className="size-full object-cover" /> : null}
                </span>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-body-sm font-medium text-text">{item.title ?? (item.caption.trim().split('\n')[0] || 'Untitled post')}</p>
                  <p className="text-meta text-text-2">
                    {author?.name ?? 'You'} · <time dateTime={item.scheduledAt ?? undefined}>{item.scheduledAt ? whenLabel(item.scheduledAt) : ''}</time>
                  </p>
                  <div className="mt-1.5 flex flex-wrap gap-1.5">
                    <Button type="button" variant="secondary" size="sm" className="h-9 px-3 text-body-sm" onClick={() => publishNow(item)}>
                      Publish now
                    </Button>
                    <Button
                      type="button"
                      variant="secondary"
                      size="sm"
                      className="h-9 px-3 text-body-sm"
                      onClick={() => {
                        setRescheduleId(item.id)
                        setWhen(item.scheduledAt ? toLocalInput(item.scheduledAt) : '')
                      }}
                    >
                      Reschedule
                    </Button>
                    <button
                      type="button"
                      onClick={() => setCancelItem(item)}
                      className="inline-flex h-9 items-center gap-1 rounded-full px-3 text-body-sm font-medium text-danger hover:bg-surface-2"
                    >
                      <Trash2 size={15} strokeWidth={1.75} aria-hidden="true" />
                      Cancel
                    </button>
                  </div>
                </div>
              </li>
            )
          })}
        </ul>
      )}

      <p className="mt-4 text-meta text-text-3">
        While a post is scheduled it stays out of every feed. Open it from the feed check later at{' '}
        <Link to="/activity?view=drafts" className="font-medium text-accent hover:underline">
          Drafts
        </Link>
        .
      </p>

      <Sheet open={!!target} onClose={() => setRescheduleId(null)} title="Reschedule post" description={target ? whenLabel(target.scheduledAt ?? new Date().toISOString()) : undefined}>
        <div className="flex flex-col gap-3 pt-1">
          <label className="block">
            <span className="mb-1 block text-meta text-text-2">New date and time</span>
            <input
              type="datetime-local"
              value={when}
              onChange={(event) => setWhen(event.target.value)}
              aria-label="New date and time"
              className="h-11 w-full rounded-md border border-line bg-surface-2 px-3 text-body text-text focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent focus:outline-none"
            />
          </label>
          <Button type="button" className="w-full" onClick={saveReschedule}>
            Save new time
          </Button>
        </div>
      </Sheet>

      <Sheet open={!!cancelItem} onClose={() => setCancelItem(null)} title="Cancel this scheduled post?" description="The post and its file are removed from this device. This cannot be undone.">
        <div className="flex flex-col gap-2 pt-1">
          <Button type="button" variant="primary" className="w-full !bg-danger" onClick={confirmCancel}>
            Cancel post
          </Button>
          <Button type="button" variant="secondary" className="w-full" onClick={() => setCancelItem(null)}>
            Keep it scheduled
          </Button>
        </div>
      </Sheet>
    </div>
  )
}
