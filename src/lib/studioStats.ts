import type { AnalyticsEvent } from './analytics'
import { capWatchSeconds } from './analytics'
import { dayKey } from './time'
import type { ContentItem } from '../types/models'

/**
 * Studio aggregation. Built only from local analytics events on the signed-in profile's own
 * content. Events are stored in UTC and bucketed by day in one time zone (Studio time zone).
 * Every rate is guarded: zero views gives null, never NaN or Infinity.
 */
export type RangeId = '7' | '28' | '90' | 'lifetime'

export const ENGAGEMENT_VIEW_GATE = 100
export const DELTA_PREVIOUS_VIEW_GATE = 20
export const SPARKLINE_DAYS_GATE = 7
export const BEST_TIME_POSTS_GATE = 10
export const BEST_TIME_VIEWS_GATE = 500

export interface StudioDayPoint {
  day: string
  views: number
  watchSeconds: number
  avgViewSeconds: number | null
  followersNet: number
}

export interface StudioContentRow {
  id: string
  title: string
  kind: ContentItem['kind']
  createdAt: string
  views: number
  watchSeconds: number
  avgViewSeconds: number | null
  likes: number
  comments: number
  saves: number
  shares: number
}

export interface StudioDelta {
  /** Percent change, or absolute change for followersNet. Null when hidden or undefined. */
  value: number | null
  /** True when the value is an absolute count (followers), not a percent. */
  absolute: boolean
  shown: boolean
}

export interface StudioBestTime {
  gateMet: boolean
  posts: number
  views: number
  /** 7 rows (Mon first) x 24 hours of deduped views. */
  heat: number[][]
  max: number
  best: { dayIndex: number; hour: number; views: number } | null
  bestWindowViews: number
}

export interface StudioStats {
  range: RangeId
  label: string
  rangeDays: number
  timeZone: string
  startMs: number
  endMs: number
  views: number
  watchSeconds: number
  avgViewSeconds: number | null
  followersNet: number
  likes: number
  comments: number
  saves: number
  shares: number
  engagementRate: number | null
  engagementGateMet: boolean
  series: StudioDayPoint[]
  sparklineAllowed: boolean
  deltas: {
    views: StudioDelta
    watchSeconds: StudioDelta
    avgViewSeconds: StudioDelta
    followersNet: StudioDelta
  }
  previousViews: number
  topContent: StudioContentRow[]
  bestTime: StudioBestTime
  hasOwnContent: boolean
  hasAnyOwnEvents: boolean
  hasRangeEvents: boolean
}

export const RANGE_LABELS: Record<RangeId, string> = {
  '7': '7 days',
  '28': '28 days',
  '90': '90 days',
  lifetime: 'Lifetime',
}

const DAY_MS = 86400000
const WEEKDAYS_MON_FIRST = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']

function pad2(value: number): string {
  return String(value).padStart(2, '0')
}

function safeNumber(value: number): number {
  return Number.isFinite(value) ? value : 0
}

function round1(value: number): number {
  return Math.round(value * 10) / 10
}

export function addDaysToKey(key: string, delta: number): string {
  const [y, m, d] = key.split('-').map(Number)
  const date = new Date(Date.UTC(y, (m ?? 1) - 1, d ?? 1) + delta * DAY_MS)
  return `${date.getUTCFullYear()}-${pad2(date.getUTCMonth() + 1)}-${pad2(date.getUTCDate())}`
}

function daysBetweenKeys(fromKey: string, toKey: string): number {
  const [fy, fm, fd] = fromKey.split('-').map(Number)
  const [ty, tm, td] = toKey.split('-').map(Number)
  return Math.round((Date.UTC(ty, (tm ?? 1) - 1, td ?? 1) - Date.UTC(fy, (fm ?? 1) - 1, fd ?? 1)) / DAY_MS)
}

/** Date parts of one UTC instant in a time zone. */
export function zonedParts(ms: number, timeZone: string): { year: number; month: number; day: number; hour: number; minute: number; second: number } {
  try {
    const formatter = new Intl.DateTimeFormat('en-US', {
      timeZone,
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
      hourCycle: 'h23',
    })
    const parts = formatter.formatToParts(new Date(ms))
    const get = (type: string) => Number(parts.find((part) => part.type === type)?.value ?? '0')
    return {
      year: get('year'),
      month: get('month'),
      day: get('day'),
      hour: get('hour') % 24,
      minute: get('minute'),
      second: get('second'),
    }
  } catch {
    const date = new Date(ms)
    return {
      year: date.getUTCFullYear(),
      month: date.getUTCMonth() + 1,
      day: date.getUTCDate(),
      hour: date.getUTCHours(),
      minute: date.getUTCMinutes(),
      second: date.getUTCSeconds(),
    }
  }
}

/** Calendar day key YYYY-MM-DD of a UTC instant in the given time zone. */
export function zonedDayKey(ms: number, timeZone: string): string {
  const parts = zonedParts(ms, timeZone)
  return `${parts.year}-${pad2(parts.month)}-${pad2(parts.day)}`
}

function tzOffsetMs(ms: number, timeZone: string): number {
  const parts = zonedParts(ms, timeZone)
  const asUtc = Date.UTC(parts.year, parts.month - 1, parts.day, parts.hour, parts.minute, parts.second)
  return asUtc - Math.floor(ms / 1000) * 1000
}

/** UTC instant of local midnight for a YYYY-MM-DD key in the given time zone. */
export function zonedStartOfDay(key: string, timeZone: string): number {
  const [y, m, d] = key.split('-').map(Number)
  const guess = Date.UTC(y, (m ?? 1) - 1, d ?? 1)
  let result = guess - tzOffsetMs(guess, timeZone)
  result = guess - tzOffsetMs(result, timeZone)
  return result
}

/** Mon = 0 ... Sun = 6 for a YYYY-MM-DD key. */
function weekdayIndexMonFirst(key: string): number {
  const [y, m, d] = key.split('-').map(Number)
  const dow = new Date(Date.UTC(y, (m ?? 1) - 1, d ?? 1)).getUTCDay()
  return (dow + 6) % 7
}

export function weekdayLabel(dayIndex: number): string {
  return WEEKDAYS_MON_FIRST[((dayIndex % 7) + 7) % 7]
}

export function hourRangeLabel(hour: number): string {
  return `${pad2(hour % 24)}:00 to ${pad2((hour + 2) % 24)}:00`
}

export function formatDayShort(key: string): string {
  const [y, m, d] = key.split('-').map(Number)
  const date = new Date(Date.UTC(y, (m ?? 1) - 1, d ?? 1))
  try {
    return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric', timeZone: 'UTC' })
  } catch {
    return key
  }
}

export function contentTitle(item: ContentItem): string {
  const title = (item.title ?? '').trim()
  if (title) return title
  const caption = item.caption.trim()
  if (!caption) return 'Untitled'
  return caption.length > 64 ? `${caption.slice(0, 61)}…` : caption
}

/** Content length in seconds from the item, or from a view_start payload as fallback. */
function lengthFor(contentId: string, byId: Map<string, ContentItem>, events: AnalyticsEvent[]): number {
  const item = byId.get(contentId)
  if (item && typeof item.durationSec === 'number' && Number.isFinite(item.durationSec) && item.durationSec > 0) return item.durationSec
  for (const event of events) {
    if (event.kind !== 'view_start' || event.content_id !== contentId) continue
    const value = event.payload.length_sec
    if (typeof value === 'number' && Number.isFinite(value) && value > 0) return value
  }
  return 0
}

function watchSecondsOf(event: AnalyticsEvent, byId: Map<string, ContentItem>, events: AnalyticsEvent[]): number {
  const value = event.payload.watch_seconds
  if (typeof value !== 'number' || !Number.isFinite(value) || value <= 0) return 0
  return capWatchSeconds(value, lengthFor(event.content_id, byId, events) || null)
}

interface RangeSummary {
  views: number
  watchSeconds: number
  likes: number
  comments: number
  saves: number
  shares: number
  followersNet: number
  perDay: Map<string, { views: number; watchSeconds: number; followers: number }>
  perContent: Map<string, { views: number; watchSeconds: number; likes: number; comments: number; saves: number; shares: number }>
  viewStarts: AnalyticsEvent[]
}

function summarize(ownEvents: AnalyticsEvent[], ownIds: Set<string>, byId: Map<string, ContentItem>, allEvents: AnalyticsEvent[], startMs: number, endMs: number, timeZone: string): RangeSummary {
  const summary: RangeSummary = {
    views: 0,
    watchSeconds: 0,
    likes: 0,
    comments: 0,
    saves: 0,
    shares: 0,
    followersNet: 0,
    perDay: new Map(),
    perContent: new Map(),
    viewStarts: [],
  }
  const seenViews = new Set<string>()
  const dayEntry = (key: string) => {
    let entry = summary.perDay.get(key)
    if (!entry) {
      entry = { views: 0, watchSeconds: 0, followers: 0 }
      summary.perDay.set(key, entry)
    }
    return entry
  }
  const contentEntry = (id: string) => {
    let entry = summary.perContent.get(id)
    if (!entry) {
      entry = { views: 0, watchSeconds: 0, likes: 0, comments: 0, saves: 0, shares: 0 }
      summary.perContent.set(id, entry)
    }
    return entry
  }
  for (const event of ownEvents) {
    const ms = new Date(event.created_at).getTime()
    if (!Number.isFinite(ms) || ms < startMs || ms >= endMs) continue
    const day = zonedDayKey(ms, timeZone)
    if (event.kind === 'follow' || event.kind === 'unfollow') {
      const delta = event.kind === 'follow' ? 1 : -1
      summary.followersNet += delta
      dayEntry(day).followers += delta
      continue
    }
    if (event.kind === 'profile_view') continue
    if (!event.content_id || !ownIds.has(event.content_id)) continue
    if (event.kind === 'view_start') {
      // Dedupe by (content, session, viewer local day). Never add daily uniques together.
      const dedupeKey = `${event.content_id}|${event.session_id}|${dayKey(new Date(event.created_at))}`
      if (seenViews.has(dedupeKey)) continue
      seenViews.add(dedupeKey)
      summary.views += 1
      summary.viewStarts.push(event)
      dayEntry(day).views += 1
      contentEntry(event.content_id).views += 1
    } else if (event.kind === 'view_end') {
      const watch = watchSecondsOf(event, byId, allEvents)
      if (watch <= 0) continue
      summary.watchSeconds += watch
      dayEntry(day).watchSeconds += watch
      contentEntry(event.content_id).watchSeconds += watch
    } else if (event.kind === 'like') {
      summary.likes += 1
      contentEntry(event.content_id).likes += 1
    } else if (event.kind === 'comment') {
      summary.comments += 1
      contentEntry(event.content_id).comments += 1
    } else if (event.kind === 'save') {
      summary.saves += 1
      contentEntry(event.content_id).saves += 1
    } else if (event.kind === 'share') {
      summary.shares += 1
      contentEntry(event.content_id).shares += 1
    }
  }
  return summary
}

function deltaOf(current: number, previous: number, gateMet: boolean, absolute: boolean): StudioDelta {
  if (!gateMet) return { value: null, absolute, shown: false }
  if (absolute) return { value: current - previous, absolute: true, shown: true }
  if (previous <= 0) {
    if (current <= 0) return { value: 0, absolute: false, shown: true }
    return { value: null, absolute: false, shown: true }
  }
  const pct = ((current - previous) / previous) * 100
  return { value: round1(safeNumber(pct)), absolute: false, shown: true }
}

export function isLifetimeAvailable(accountCreatedAt: string, now: number = Date.now()): boolean {
  const created = new Date(accountCreatedAt).getTime()
  if (!Number.isFinite(created)) return false
  return now - created >= 30 * DAY_MS
}

/**
 * Compute the Studio dashboard for one range. `ownItems` are the signed-in profile's content
 * (uploads and community posts), `events` is the full local event log.
 */
export function computeStudioStats(input: {
  events: AnalyticsEvent[]
  ownItems: ContentItem[]
  meId: string
  timeZone: string
  range: RangeId
  now?: number
}): StudioStats {
  const now = input.now ?? Date.now()
  const timeZone = input.timeZone
  const ownItems = input.ownItems.filter((item) => item.authorId === input.meId)
  const ownIds = new Set(ownItems.map((item) => item.id))
  const byId = new Map(ownItems.map((item) => [item.id, item]))

  // Events that belong to this profile: follows on this profile, or events on its own content.
  const ownEvents = input.events.filter((event) => {
    if (event.author_id !== input.meId) return false
    if (event.kind === 'follow' || event.kind === 'unfollow' || event.kind === 'profile_view') return true
    return ownIds.has(event.content_id)
  })

  const todayKey = zonedDayKey(now, timeZone)
  let startMs: number
  let endMs: number
  let rangeDays: number
  let startKey: string
  if (input.range === 'lifetime') {
    const earliest = ownEvents.reduce((min, event) => {
      const ms = new Date(event.created_at).getTime()
      return Number.isFinite(ms) && ms < min ? ms : min
    }, now)
    startKey = zonedDayKey(earliest, timeZone)
    startMs = zonedStartOfDay(startKey, timeZone)
    endMs = zonedStartOfDay(addDaysToKey(todayKey, 1), timeZone)
    rangeDays = Math.max(1, daysBetweenKeys(startKey, todayKey) + 1)
  } else {
    const days = Number(input.range)
    rangeDays = Number.isFinite(days) && days > 0 ? days : 28
    startKey = addDaysToKey(todayKey, -(rangeDays - 1))
    startMs = zonedStartOfDay(startKey, timeZone)
    endMs = zonedStartOfDay(addDaysToKey(todayKey, 1), timeZone)
  }
  const span = Math.max(1, endMs - startMs)
  const previous = input.range === 'lifetime' ? null : summarize(ownEvents, ownIds, byId, input.events, startMs - span, startMs, timeZone)
  const current = summarize(ownEvents, ownIds, byId, input.events, startMs, endMs, timeZone)

  const views = Math.max(0, current.views)
  const watchSeconds = Math.max(0, Math.round(current.watchSeconds * 10) / 10)
  const avgViewSeconds = views > 0 ? Math.round((watchSeconds / views) * 10) / 10 : null
  const engagementGateMet = views >= ENGAGEMENT_VIEW_GATE
  const engagementRaw = views > 0 ? ((current.likes + current.comments + current.saves + current.shares) / views) * 100 : null
  const engagementRate = engagementGateMet && engagementRaw !== null && Number.isFinite(engagementRaw) ? round1(engagementRaw) : null

  const previousViews = previous ? previous.views : 0
  const deltaGate = previous !== null && previousViews >= DELTA_PREVIOUS_VIEW_GATE
  const previousAvg = previous && previous.views > 0 ? previous.watchSeconds / previous.views : 0
  const deltas = {
    views: deltaOf(views, previousViews, deltaGate, false),
    watchSeconds: deltaOf(watchSeconds, previous ? previous.watchSeconds : 0, deltaGate, false),
    avgViewSeconds: deltaOf(avgViewSeconds ?? 0, previousAvg, deltaGate && avgViewSeconds !== null, false),
    followersNet: deltaOf(current.followersNet, previous ? previous.followersNet : 0, deltaGate, true),
  }

  // Day series across the exact range, in Studio time zone.
  const series: StudioDayPoint[] = []
  for (let offset = 0; offset < rangeDays; offset += 1) {
    const key = addDaysToKey(startKey, offset)
    const bucket = current.perDay.get(key) ?? { views: 0, watchSeconds: 0, followers: 0 }
    const dayWatch = Math.round(bucket.watchSeconds * 10) / 10
    series.push({
      day: key,
      views: Math.max(0, bucket.views),
      watchSeconds: Math.max(0, dayWatch),
      avgViewSeconds: bucket.views > 0 ? Math.round((dayWatch / bucket.views) * 10) / 10 : null,
      followersNet: bucket.followers,
    })
  }
  const sparklineAllowed = series.length >= SPARKLINE_DAYS_GATE

  // Top content: own items with at least one event in range.
  const topContent: StudioContentRow[] = []
  for (const [id, counters] of current.perContent) {
    const item = byId.get(id)
    if (!item) continue
    const contentViews = Math.max(0, counters.views)
    const contentWatch = Math.max(0, Math.round(counters.watchSeconds * 10) / 10)
    topContent.push({
      id,
      title: contentTitle(item),
      kind: item.kind,
      createdAt: item.createdAt,
      views: contentViews,
      watchSeconds: contentWatch,
      avgViewSeconds: contentViews > 0 ? Math.round((contentWatch / contentViews) * 10) / 10 : null,
      likes: Math.max(0, counters.likes),
      comments: Math.max(0, counters.comments),
      saves: Math.max(0, counters.saves),
      shares: Math.max(0, counters.shares),
    })
  }

  // Best time to post: 7 x 24 heatmap from view_start in Studio time zone.
  const heat: number[][] = Array.from({ length: 7 }, () => Array.from({ length: 24 }, () => 0))
  const postIds = new Set<string>()
  for (const event of current.viewStarts) {
    const ms = new Date(event.created_at).getTime()
    if (!Number.isFinite(ms)) continue
    const parts = zonedParts(ms, timeZone)
    const key = `${parts.year}-${pad2(parts.month)}-${pad2(parts.day)}`
    heat[weekdayIndexMonFirst(key)][parts.hour] += 1
    postIds.add(event.content_id)
  }
  const posts = postIds.size
  let max = 0
  for (const row of heat) for (const value of row) if (value > max) max = value
  const gateMet = posts >= BEST_TIME_POSTS_GATE && views >= BEST_TIME_VIEWS_GATE
  let best: StudioBestTime['best'] = null
  let bestWindowViews = 0
  if (gateMet) {
    for (let dayIndex = 0; dayIndex < 7; dayIndex += 1) {
      for (let hour = 0; hour < 24; hour += 1) {
        const total = heat[dayIndex][hour] + heat[dayIndex][(hour + 1) % 24]
        if (total > bestWindowViews) {
          bestWindowViews = total
          best = { dayIndex, hour, views: total }
        }
      }
    }
  }

  const hasAnyOwnEvents = ownEvents.length > 0
  const hasRangeEvents =
    views > 0 ||
    watchSeconds > 0 ||
    current.likes > 0 ||
    current.comments > 0 ||
    current.saves > 0 ||
    current.shares > 0 ||
    current.followersNet !== 0

  return {
    range: input.range,
    label: RANGE_LABELS[input.range],
    rangeDays,
    timeZone,
    startMs,
    endMs,
    views,
    watchSeconds,
    avgViewSeconds,
    followersNet: current.followersNet,
    likes: current.likes,
    comments: current.comments,
    saves: current.saves,
    shares: current.shares,
    engagementRate,
    engagementGateMet,
    series,
    sparklineAllowed,
    deltas,
    previousViews,
    topContent,
    bestTime: { gateMet, posts, views, heat, max, best, bestWindowViews },
    hasOwnContent: ownItems.length > 0,
    hasAnyOwnEvents,
    hasRangeEvents,
  }
}

export type TopSortKey = 'views' | 'watchSeconds' | 'likes' | 'saves' | 'createdAt' | 'title'

export function sortContentRows(rows: StudioContentRow[], key: TopSortKey, direction: 'asc' | 'desc'): StudioContentRow[] {
  const factor = direction === 'asc' ? 1 : -1
  return [...rows].sort((a, b) => {
    if (key === 'title') return a.title.localeCompare(b.title) * factor || b.views - a.views
    if (key === 'createdAt') return a.createdAt.localeCompare(b.createdAt) * factor || b.views - a.views
    return (a[key] - b[key]) * factor || b.views - a.views || a.title.localeCompare(b.title)
  })
}
