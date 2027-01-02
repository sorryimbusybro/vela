import { dayKey } from './time'

/**
 * Local analytics event log for Studio. Nothing leaves the device.
 *
 * Every event carries: event_id, kind, content_id, author_id, session_id, created_at (UTC ISO)
 * and a small payload. Events live in localStorage under ANALYTICS_KEY as
 * { version: 1, events } and keep the newest ANALYTICS_MAX_EVENTS entries.
 * Every read and write is wrapped in try/catch so a corrupt or full key never breaks the app:
 * broken data reads as an empty list and failed writes are dropped silently.
 */
export type AnalyticsEventKind =
  | 'view_start'
  | 'view_end'
  | 'like'
  | 'comment'
  | 'save'
  | 'share'
  | 'follow'
  | 'unfollow'
  | 'profile_view'

export const ANALYTICS_KINDS: AnalyticsEventKind[] = [
  'view_start',
  'view_end',
  'like',
  'comment',
  'save',
  'share',
  'follow',
  'unfollow',
  'profile_view',
]

export interface AnalyticsEvent {
  event_id: string
  kind: AnalyticsEventKind
  /** Content id, or '' for events with no content (follow, unfollow, profile_view). */
  content_id: string
  /** Author of the content, or the profile that was followed or viewed. */
  author_id: string
  session_id: string
  /** UTC ISO timestamp. */
  created_at: string
  payload: Record<string, unknown>
}

export const ANALYTICS_KEY = 'vela:analytics:v1'
export const ANALYTICS_VERSION = 1
/** Rolling cap: the oldest events are pruned past this many. */
export const ANALYTICS_MAX_EVENTS = 5000

const SESSION_KEY = 'vela:analytics:session'
const PROFILE_VIEW_PREFIX = 'vela:analytics:pv:'
const UPDATE_EVENT = 'vela:analytics'
let memorySessionId: string | null = null

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function isKind(value: unknown): value is AnalyticsEventKind {
  return typeof value === 'string' && (ANALYTICS_KINDS as string[]).includes(value)
}

function isValidEvent(value: unknown): value is AnalyticsEvent {
  if (!isRecord(value)) return false
  return (
    typeof value.event_id === 'string' &&
    value.event_id.length > 0 &&
    isKind(value.kind) &&
    typeof value.content_id === 'string' &&
    typeof value.author_id === 'string' &&
    typeof value.session_id === 'string' &&
    typeof value.created_at === 'string' &&
    !Number.isNaN(new Date(value.created_at).getTime()) &&
    isRecord(value.payload)
  )
}

/** Session id for this tab session. Regenerated per tab session (sessionStorage). */
export function getAnalyticsSessionId(): string {
  try {
    const existing = sessionStorage.getItem(SESSION_KEY)
    if (existing) return existing
    const next = makeEventId('ses')
    sessionStorage.setItem(SESSION_KEY, next)
    return next
  } catch {
    // Private mode or blocked storage: keep one id in memory for this page.
    if (!memorySessionId) memorySessionId = makeEventId('ses')
    return memorySessionId
  }
}

function makeEventId(prefix: string): string {
  try {
    if (typeof crypto !== 'undefined' && 'randomUUID' in crypto) return `${prefix}_${crypto.randomUUID()}`
  } catch {
    // Fall through to the time based id.
  }
  return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 10)}`
}

/** Every stored event, newest last. Corrupt or wrong-shape data reads as an empty list. */
export function readAnalyticsEvents(): AnalyticsEvent[] {
  try {
    const raw = localStorage.getItem(ANALYTICS_KEY)
    if (!raw) return []
    const parsed: unknown = JSON.parse(raw)
    if (!isRecord(parsed) || parsed.version !== ANALYTICS_VERSION || !Array.isArray(parsed.events)) return []
    return parsed.events.filter(isValidEvent)
  } catch {
    return []
  }
}

function writeAnalyticsEvents(events: AnalyticsEvent[]): void {
  const kept = events.length > ANALYTICS_MAX_EVENTS ? events.slice(-ANALYTICS_MAX_EVENTS) : events
  try {
    localStorage.setItem(ANALYTICS_KEY, JSON.stringify({ version: ANALYTICS_VERSION, events: kept }))
  } catch {
    // Storage full or blocked: drop analytics silently. The app keeps working.
  }
  notifyAnalyticsChanged()
}

function notifyAnalyticsChanged(): void {
  try {
    window.dispatchEvent(new Event(UPDATE_EVENT))
  } catch {
    // No window (tests): nothing to notify.
  }
}

/** Subscribe to analytics writes (same tab) and other tabs (storage event). */
export function subscribeAnalytics(listener: () => void): () => void {
  const onStorage = (event: StorageEvent) => {
    if (event.key === ANALYTICS_KEY || event.key === null) listener()
  }
  window.addEventListener(UPDATE_EVENT, listener)
  window.addEventListener('storage', onStorage)
  return () => {
    window.removeEventListener(UPDATE_EVENT, listener)
    window.removeEventListener('storage', onStorage)
  }
}

export function getAnalyticsEventCount(): number {
  return readAnalyticsEvents().length
}

/** Append one event, prune the oldest past the cap. Returns the stored event. */
export function trackEvent(kind: AnalyticsEventKind, event: { contentId?: string; authorId?: string; payload?: Record<string, unknown> }): AnalyticsEvent {
  const entry: AnalyticsEvent = {
    event_id: makeEventId('evt'),
    kind,
    content_id: event.contentId ?? '',
    author_id: event.authorId ?? '',
    session_id: getAnalyticsSessionId(),
    created_at: new Date().toISOString(),
    payload: event.payload ?? {},
  }
  const events = readAnalyticsEvents()
  events.push(entry)
  writeAnalyticsEvents(events)
  return entry
}

/**
 * A view counts once per (content, session, local day of the viewer). The local day uses the
 * device time zone; created_at is always stored in UTC. Returns true when the view was new.
 */
export function recordViewStart(contentId: string, authorId: string, lengthSec?: number | null): boolean {
  if (!contentId) return false
  const events = readAnalyticsEvents()
  const session = getAnalyticsSessionId()
  const today = dayKey()
  const seen = events.some(
    (event) =>
      event.kind === 'view_start' &&
      event.content_id === contentId &&
      event.session_id === session &&
      dayKey(new Date(event.created_at)) === today,
  )
  if (seen) return false
  const length = typeof lengthSec === 'number' && Number.isFinite(lengthSec) && lengthSec > 0 ? lengthSec : null
  trackEvent('view_start', { contentId, authorId, payload: length !== null ? { length_sec: length } : {} })
  return true
}

/** capSeconds returns 0 when the length is unknown. watch_seconds is never negative. */
export function capWatchSeconds(seconds: number, lengthSec?: number | null): number {
  if (!Number.isFinite(seconds) || seconds <= 0) return 0
  const rounded = Math.round(seconds * 100) / 100
  if (typeof lengthSec === 'number' && Number.isFinite(lengthSec) && lengthSec > 0) {
    return Math.min(rounded, Math.round(lengthSec * 100) / 100)
  }
  return rounded
}

/** Close a view with the seconds watched in this stretch, capped at the content length. */
export function recordViewEnd(contentId: string, authorId: string, watchSeconds: number, lengthSec?: number | null): void {
  if (!contentId) return
  const watch = capWatchSeconds(watchSeconds, lengthSec)
  if (watch <= 0) return
  trackEvent('view_end', { contentId, authorId, payload: { watch_seconds: watch } })
}

export function recordLike(contentId: string, authorId: string): void {
  if (!contentId || !authorId) return
  trackEvent('like', { contentId, authorId })
}

export function recordSave(contentId: string, authorId: string): void {
  if (!contentId || !authorId) return
  trackEvent('save', { contentId, authorId })
}

export function recordComment(contentId: string, authorId: string): void {
  if (!contentId || !authorId) return
  trackEvent('comment', { contentId, authorId })
}

export function recordShare(contentId: string, authorId: string, how: string): void {
  if (!contentId || !authorId) return
  trackEvent('share', { contentId, authorId, payload: { how } })
}

/** author_id is the profile followed or unfollowed. */
export function recordFollow(targetId: string, on: boolean): void {
  if (!targetId) return
  trackEvent(on ? 'follow' : 'unfollow', { authorId: targetId })
}

/** One profile_view per viewed profile per tab session, so a refresh does not double count. */
export function recordProfileView(profileId: string): void {
  if (!profileId) return
  try {
    const key = `${PROFILE_VIEW_PREFIX}${profileId}`
    if (sessionStorage.getItem(key)) return
    sessionStorage.setItem(key, '1')
  } catch {
    // Storage blocked: fall through and record once for this call.
  }
  trackEvent('profile_view', { contentId: '', authorId: profileId })
}

/** Settings > Clear analytics data: remove every stored event and the per-session view marks. */
export function clearAnalyticsData(): void {
  try {
    localStorage.removeItem(ANALYTICS_KEY)
  } catch {
    // Nothing to clear.
  }
  try {
    for (let index = sessionStorage.length - 1; index >= 0; index -= 1) {
      const key = sessionStorage.key(index)
      if (key && key.startsWith(PROFILE_VIEW_PREFIX)) sessionStorage.removeItem(key)
    }
  } catch {
    // Nothing to clear.
  }
  notifyAnalyticsChanged()
}
