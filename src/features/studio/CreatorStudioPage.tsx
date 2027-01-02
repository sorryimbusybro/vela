import { ArrowDown, ArrowUp, ArrowUpDown, BarChart3, Clock, Download, Eye, Heart, Bookmark, Radio, UserPlus, Share2, MessageCircle } from 'lucide-react'
import { useEffect, useMemo, useState } from 'react'
import { Link, Navigate, useSearchParams } from 'react-router'
import { Button, ButtonLink } from '../../components/ui/Button'
import { EmptyState } from '../../components/ui/EmptyState'
import { useToast } from '../../components/ui/Toast'
import { usePageTitle } from '../../hooks/usePageTitle'
import { useChannels } from '../../hooks/useChannels'
import { readAnalyticsEvents, subscribeAnalytics, type AnalyticsEvent } from '../../lib/analytics'
import { CHANNEL_MIN_FOLLOWERS, getChannelByOwner, isChannelsDataCorrupt } from '../../lib/channels'
import { cn } from '../../lib/cn'
import { formatCount, formatDuration } from '../../lib/format'
import { absoluteUrl, contentPath } from '../../lib/links'
import {
  BEST_TIME_POSTS_GATE,
  BEST_TIME_VIEWS_GATE,
  DELTA_PREVIOUS_VIEW_GATE,
  ENGAGEMENT_VIEW_GATE,
  computeStudioStats,
  formatDayShort,
  hourRangeLabel,
  isLifetimeAvailable,
  sortContentRows,
  weekdayLabel,
  zonedDayKey,
  type RangeId,
  type StudioContentRow,
  type StudioDelta,
  type StudioStats,
  type TopSortKey,
} from '../../lib/studioStats'
import { dayKey } from '../../lib/time'
import { useAppState } from '../../store/appStore'
import { followerCountWithLocal, getAllContent, getSessionUser } from '../../store/selectors'
import type { ContentItem } from '../../types/models'
import { BestTimeHeatmap, Sparkline, ViewsLineChart } from './StudioCharts'

const RANGE_OPTIONS: Array<{ id: RangeId; label: string }> = [
  { id: '7', label: '7 days' },
  { id: '28', label: '28 days' },
  { id: '90', label: '90 days' },
  { id: 'lifetime', label: 'Lifetime' },
]

const SORT_OPTIONS: Array<{ id: TopSortKey; label: string; short: string }> = [
  { id: 'views', label: 'Views', short: 'Views' },
  { id: 'watchSeconds', label: 'Watch time', short: 'Watch time' },
  { id: 'likes', label: 'Likes', short: 'Likes' },
  { id: 'saves', label: 'Saves', short: 'Saves' },
  { id: 'createdAt', label: 'Date', short: 'Date' },
  { id: 'title', label: 'Title', short: 'Title' },
]

function formatInt(value: number): string {
  if (!Number.isFinite(value)) return '0'
  return Math.max(0, Math.round(value)).toLocaleString('en-US')
}

function formatSigned(value: number): string {
  if (!Number.isFinite(value) || value === 0) return '0'
  return value > 0 ? `+${value}` : `-${Math.abs(value)}`
}

function formatHours(seconds: number): string {
  if (!Number.isFinite(seconds) || seconds <= 0) return '0 h'
  const hours = seconds / 3600
  if (hours > 0 && hours < 0.05) return '<0.1 h'
  return `${(Math.round(hours * 10) / 10).toFixed(1)} h`
}

function formatAvg(seconds: number | null): string {
  if (seconds === null || !Number.isFinite(seconds) || seconds <= 0) return '–'
  return formatDuration(seconds)
}

function deltaText(delta: StudioDelta): string | null {
  if (!delta.shown) return null
  if (delta.absolute) return `${formatSigned(delta.value ?? 0)} vs previous period`
  if (delta.value === null) return 'New vs previous period'
  const rounded = Math.round(delta.value * 10) / 10
  const sign = rounded > 0 ? '+' : ''
  return `${sign}${rounded}% vs previous period`
}

function downloadCsv(rows: StudioContentRow[], itemsById: Map<string, ContentItem>, rangeLabel: string): { fileName: string; bytes: number } {
  const escapeCell = (value: string) => {
    const text = value.replace(/"/g, '""')
    return /[",\n\r]/.test(text) ? `"${text}"` : text
  }
  const header = ['Title', 'Date', 'Views', 'Watch time (seconds)', 'Average view duration (seconds)', 'Likes', 'Comments', 'Saves', 'Shares', 'Link']
  const lines = [header.map(escapeCell).join(',')]
  for (const row of rows) {
    const item = itemsById.get(row.id)
    const link = item ? absoluteUrl(contentPath(item)) : ''
    lines.push(
      [
        row.title,
        row.createdAt,
        String(row.views),
        row.watchSeconds.toFixed(1),
        row.avgViewSeconds === null ? '' : String(row.avgViewSeconds),
        String(row.likes),
        String(row.comments),
        String(row.saves),
        String(row.shares),
        link,
      ]
        .map((cell) => escapeCell(String(cell)))
        .join(','),
    )
  }
  // UTF-8 BOM so spreadsheet apps read names and titles correctly.
  const blob = new Blob(['\ufeff', lines.join('\r\n')], { type: 'text/csv;charset=utf-8' })
  const fileName = `vela-studio-top-content-${rangeLabel.replace(/\s+/g, '-').toLowerCase()}-${dayKey()}.csv`
  const url = URL.createObjectURL(blob)
  const anchor = document.createElement('a')
  anchor.href = url
  anchor.download = fileName
  anchor.rel = 'noopener'
  anchor.style.display = 'none'
  document.body.appendChild(anchor)
  anchor.click()
  anchor.remove()
  window.setTimeout(() => URL.revokeObjectURL(url), 2000)
  return { fileName, bytes: blob.size }
}

function KpiCard({
  label,
  icon: Icon,
  value,
  delta,
  sparkline,
  helper,
}: {
  label: string
  icon: typeof Eye
  value: string
  delta: StudioDelta
  sparkline: number[] | null
  helper?: string
}) {
  const deltaLine = deltaText(delta)
  return (
    <article className="min-w-0 rounded-xl border border-line bg-surface p-4 lg:min-w-[220px]">
      <div className="flex items-start justify-between gap-2">
        <p className="flex min-w-0 items-center gap-1.5 text-meta text-text-2">
          <Icon size={15} strokeWidth={1.8} aria-hidden="true" className="shrink-0 text-text-3" />
          <span className="truncate">{label}</span>
        </p>
        {sparkline ? <Sparkline values={sparkline} label={label} /> : null}
      </div>
      <p className="mt-1.5 truncate text-[1.5rem] font-bold leading-8 tabular-nums text-text">{value}</p>
      {deltaLine ? <p className="mt-1 text-meta text-text-2">{deltaLine}</p> : null}
      {!deltaLine && helper ? <p className="mt-1 text-meta text-text-3">{helper}</p> : null}
    </article>
  )
}

function Card({ children, className }: { children: React.ReactNode; className?: string }) {
  return <section className={cn('min-w-0 rounded-xl border border-line bg-surface p-4', className)}>{children}</section>
}

function SortButton({
  active,
  direction,
  label,
  onClick,
}: {
  active: boolean
  direction: 'asc' | 'desc'
  label: string
  onClick: () => void
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={cn(
        'inline-flex h-11 items-center gap-1 rounded-sm px-1 text-meta font-semibold transition-colors duration-[120ms] ease-out hover:text-text focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent',
        active ? 'text-text' : 'text-text-2',
      )}
    >
      {label}
      {active ? (
        direction === 'desc' ? (
          <ArrowDown size={14} strokeWidth={2} aria-hidden="true" className="text-accent" />
        ) : (
          <ArrowUp size={14} strokeWidth={2} aria-hidden="true" className="text-accent" />
        )
      ) : (
        <ArrowUpDown size={13} strokeWidth={1.8} aria-hidden="true" className="text-text-3" />
      )}
    </button>
  )
}

/**
 * Studio: the creator dashboard. Every number comes from local analytics events on the signed-in
 * profile's own content. Empty ranges and small samples show plain text instead of a number.
 * The CapCut style editor that used to sit at /studio now lives at /studio/edit.
 */
export function CreatorStudioPage() {
  usePageTitle('Studio')
  const state = useAppState()
  const toast = useToast()
  const [params, setParams] = useSearchParams()
  const draftParam = params.get('draft')
  const me = getSessionUser(state)
  const channels = useChannels()
  const myChannel = getChannelByOwner(channels, me.id)
  const meFollowers = followerCountWithLocal(state, me)
  const channelDataCorrupt = isChannelsDataCorrupt()
  const timeZone = state.settings?.timeZone || 'Asia/Kathmandu'

  const [events, setEvents] = useState<AnalyticsEvent[]>(() => readAnalyticsEvents())
  useEffect(() => {
    const refresh = () => setEvents(readAnalyticsEvents())
    refresh()
    return subscribeAnalytics(refresh)
  }, [])

  const lifetimeAvailable = isLifetimeAvailable(me.createdAt)
  const rawRange = params.get('range')
  const requestedRange: RangeId =
    rawRange === '7' || rawRange === '28' || rawRange === '90' || rawRange === 'lifetime' ? rawRange : '28'
  const range: RangeId = requestedRange === 'lifetime' && !lifetimeAvailable ? '28' : requestedRange

  const ownItems = useMemo(
    () => getAllContent(state).filter((item) => item.authorId === me.id && item.kind !== 'story'),
    [state, me.id],
  )
  const itemsById = useMemo(() => new Map(ownItems.map((item) => [item.id, item])), [ownItems])

  const stats: StudioStats = useMemo(
    () => computeStudioStats({ events, ownItems, meId: me.id, timeZone, range }),
    [events, ownItems, me.id, timeZone, range],
  )
  const lifetimeStats: StudioStats = useMemo(
    () => computeStudioStats({ events, ownItems, meId: me.id, timeZone, range: 'lifetime' }),
    [events, ownItems, me.id, timeZone],
  )

  const setRange = (next: RangeId) => {
    setParams(
      (current) => {
        const search = new URLSearchParams(current)
        search.delete('draft')
        if (next === '28') search.delete('range')
        else search.set('range', next)
        return search
      },
      { replace: true },
    )
  }

  // Top content table state
  const [sortKey, setSortKey] = useState<TopSortKey>('views')
  const [sortDir, setSortDir] = useState<'asc' | 'desc'>('desc')
  const [showAll, setShowAll] = useState(false)
  useEffect(() => {
    setShowAll(false)
  }, [range])
  const sortedRows = useMemo(() => sortContentRows(stats.topContent, sortKey, sortDir), [stats.topContent, sortKey, sortDir])
  const visibleRows = showAll ? sortedRows : sortedRows.slice(0, 5)
  const pickSort = (key: TopSortKey) => {
    if (key === sortKey) {
      setSortDir((dir) => (dir === 'desc' ? 'asc' : 'desc'))
      return
    }
    setSortKey(key)
    setSortDir(key === 'title' ? 'asc' : 'desc')
  }

  const exportCsv = () => {
    if (sortedRows.length === 0) return
    try {
      const result = downloadCsv(sortedRows, itemsById, stats.label)
      toast.show(`Exported ${result.fileName}`, { tone: 'success' })
    } catch {
      toast.show('Could not build the CSV file. Try again.', { tone: 'error' })
    }
  }

  // Old editor links (/studio?draft=...) keep working.
  if (draftParam) return <Navigate to={`/studio/edit?draft=${encodeURIComponent(draftParam)}`} replace />

  const hasAnyData = lifetimeStats.hasAnyOwnEvents
  const tzLabel = timeZone.replace(/_/g, ' ')

  const rangePills = (
    <div className="sticky top-[49px] z-20 -mx-4 mb-3 border-b border-line bg-bg px-4 py-2 md:-mx-6 md:px-6">
      <div className="flex items-center gap-2">
        <div role="group" aria-label="Date range" className="chip-row items-center gap-1.5 bg-bg p-0">
          {RANGE_OPTIONS.filter((option) => option.id !== 'lifetime' || lifetimeAvailable).map((option) => {
            const selected = range === option.id
            return (
              <button
                key={option.id}
                type="button"
                aria-pressed={selected}
                onClick={() => setRange(option.id)}
                className={cn(
                  'relative inline-flex h-8 shrink-0 select-none items-center rounded-sm border px-3 text-body-sm font-medium leading-none transition-colors duration-[120ms] ease-out before:absolute before:-inset-y-1.5 before:inset-x-0 before:content-[""] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent',
                  selected ? 'border-text bg-text text-bg' : 'border-line bg-surface text-text-2 hover:border-line-strong hover:text-text',
                )}
              >
                {option.label}
              </button>
            )
          })}
        </div>
        <span className="ml-auto hidden shrink-0 text-micro font-normal text-text-3 sm:inline">Times in {tzLabel}</span>
      </div>
    </div>
  )

  return (
    <div className="mx-auto w-full max-w-[1120px] px-4 pb-20 pt-2 md:px-6">
      <h1 className="sr-only">Studio</h1>
      <section aria-label="Channel" className="mb-3 rounded-lg border border-line bg-surface px-3 py-2.5">
        {myChannel ? (
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="min-w-0 flex-1 text-body-sm text-text">
              <span className="font-semibold">Your channel</span>
              <span className="mt-0.5 block text-meta text-text-2">
                @{myChannel.handle} · {formatCount(channels.members.filter((entry) => entry.channelId === myChannel.id && entry.userId !== me.id).length)} members
              </span>
            </p>
            <ButtonLink to={`/channel/${myChannel.handle}`} size="sm" variant="secondary">
              <Radio size={15} strokeWidth={1.8} aria-hidden="true" />
              Open channel
            </ButtonLink>
          </div>
        ) : meFollowers >= CHANNEL_MIN_FOLLOWERS ? (
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="min-w-0 flex-1 text-body-sm text-text">
              <span className="font-semibold">Start a channel</span>
              <span className="mt-0.5 block text-meta text-text-2">
                You have {formatCount(meFollowers)} followers. Post one way updates: text, photo, video, voice, poll or link.
              </span>
            </p>
            <ButtonLink to="/channels?start=1" size="sm" variant="secondary">
              <Radio size={15} strokeWidth={1.8} aria-hidden="true" />
              Start a channel
            </ButtonLink>
          </div>
        ) : (
          <p className="text-body-sm text-text">
            <span className="font-semibold">Start a channel</span>
            <span className="mt-0.5 block text-meta text-text-2">
              You need {CHANNEL_MIN_FOLLOWERS} followers to start a channel. You have {formatCount(meFollowers)}.
            </span>
          </p>
        )}
        {channelDataCorrupt ? (
          <p className="mt-2 text-meta text-text-2">Channel data on this device was unreadable. Reset channel data in Settings, Data.</p>
        ) : null}
      </section>
      {!hasAnyData ? (
        <div className="pt-2">
          <EmptyState
            icon={BarChart3}
            title="No data yet. Post your first video to see stats here."
            help="Studio counts only real events on this device: views, watch time, likes, saves, comments, shares and follows on your own content. Nothing is sent anywhere."
            action={
              <ButtonLink to="/upload" size="md">
                Create post
              </ButtonLink>
            }
          />
          <p className="mt-3 text-center text-meta text-text-3">Times use {tzLabel}. Change it in Settings, Account.</p>
        </div>
      ) : (
        <>
          {rangePills}
          <p className="-mt-1 pb-3 text-meta text-text-3 sm:hidden">Times in {tzLabel}</p>

          {!stats.hasRangeEvents ? (
            <p className="mb-3 rounded-md border border-line bg-surface-2 px-3 py-2 text-meta text-text-2">
              No events in this range yet. Try 90 days or Lifetime, or post something new.
            </p>
          ) : null}

          {/* KPI cards: 4 across desktop, 2 at 768 and below, 1 at 480 and below. */}
          <div className="grid grid-cols-1 gap-3 min-[480px]:grid-cols-2 lg:grid-cols-4">
            <KpiCard
              label="Views"
              icon={Eye}
              value={formatInt(stats.views)}
              delta={stats.deltas.views}
              sparkline={stats.sparklineAllowed ? stats.series.map((point) => point.views) : null}
              helper={range === 'lifetime' ? 'All time on this device' : undefined}
            />
            <KpiCard
              label="Watch time"
              icon={Clock}
              value={formatHours(stats.watchSeconds)}
              delta={stats.deltas.watchSeconds}
              sparkline={stats.sparklineAllowed ? stats.series.map((point) => point.watchSeconds) : null}
              helper={range === 'lifetime' ? 'All time on this device' : undefined}
            />
            <KpiCard
              label="Average view duration"
              icon={BarChart3}
              value={formatAvg(stats.avgViewSeconds)}
              delta={stats.deltas.avgViewSeconds}
              sparkline={stats.sparklineAllowed ? stats.series.map((point) => point.avgViewSeconds ?? 0) : null}
              helper={stats.views === 0 ? 'No views in this range' : range === 'lifetime' ? 'All time on this device' : undefined}
            />
            <KpiCard
              label="Followers gained"
              icon={UserPlus}
              value={formatSigned(stats.followersNet)}
              delta={stats.deltas.followersNet}
              sparkline={
                stats.sparklineAllowed
                  ? stats.series.reduce<number[]>((acc, point) => {
                      const next = Math.max(0, (acc[acc.length - 1] ?? 0) + point.followersNet)
                      acc.push(next)
                      return acc
                    }, [])
                  : null
              }
              helper={range === 'lifetime' ? 'Net follows on this device' : undefined}
            />
          </div>

          <div className="mt-3 grid gap-3 lg:grid-cols-[minmax(0,2fr)_minmax(220px,1fr)]">
            <Card>
              <div className="flex flex-wrap items-baseline justify-between gap-2 pb-2">
                <h2 className="text-title-2 text-text">Views per day</h2>
                <span className="flex items-center gap-1.5 text-meta text-text-2">
                  <span aria-hidden="true" className="block h-0.5 w-4 rounded-full bg-accent" />
                  Views · {stats.label}
                </span>
              </div>
              <ViewsLineChart series={stats.series} rangeLabel={stats.label} />
              <p className="pt-1 text-meta text-text-3">
                {stats.views} {stats.views === 1 ? 'view' : 'views'} from {formatDayShort(stats.series[0]?.day ?? dayKey(new Date(stats.startMs)))} to{' '}
                {formatDayShort(stats.series[stats.series.length - 1]?.day ?? dayKey(new Date(stats.endMs - 1)))}.
              </p>
            </Card>

            <Card>
              <h2 className="text-title-2 text-text">Engagement rate</h2>
              {stats.engagementGateMet && stats.engagementRate !== null ? (
                <>
                  <p className="mt-2 text-[1.5rem] font-bold leading-8 tabular-nums text-text">{stats.engagementRate.toFixed(1)}%</p>
                  <p className="mt-1 text-meta text-text-2">(Likes + comments + saves + shares) ÷ views × 100</p>
                  <ul className="mt-3 flex flex-col gap-1.5 text-meta text-text-2">
                    <li className="flex items-center justify-between gap-2">
                      <span className="flex items-center gap-1.5">
                        <Heart size={14} strokeWidth={1.8} aria-hidden="true" /> Likes
                      </span>
                      <span className="tabular-nums text-text">{formatInt(stats.likes)}</span>
                    </li>
                    <li className="flex items-center justify-between gap-2">
                      <span className="flex items-center gap-1.5">
                        <MessageCircle size={14} strokeWidth={1.8} aria-hidden="true" /> Comments
                      </span>
                      <span className="tabular-nums text-text">{formatInt(stats.comments)}</span>
                    </li>
                    <li className="flex items-center justify-between gap-2">
                      <span className="flex items-center gap-1.5">
                        <Bookmark size={14} strokeWidth={1.8} aria-hidden="true" /> Saves
                      </span>
                      <span className="tabular-nums text-text">{formatInt(stats.saves)}</span>
                    </li>
                    <li className="flex items-center justify-between gap-2">
                      <span className="flex items-center gap-1.5">
                        <Share2 size={14} strokeWidth={1.8} aria-hidden="true" /> Shares
                      </span>
                      <span className="tabular-nums text-text">{formatInt(stats.shares)}</span>
                    </li>
                  </ul>
                </>
              ) : (
                <>
                  <p className="mt-2 text-body font-semibold text-text">Not enough views to show this rate yet.</p>
                  <p className="mt-1 text-meta text-text-2">
                    Needs {ENGAGEMENT_VIEW_GATE} views in this range. You have {formatInt(stats.views)}.
                  </p>
                  <p className="mt-3 text-meta text-text-3">Formula: (likes + comments + saves + shares) ÷ views × 100. Small samples make the rate jump, so it stays hidden until then.</p>
                </>
              )}
            </Card>
          </div>

          <Card className="mt-3">
            <div className="flex flex-wrap items-baseline justify-between gap-2 pb-2">
              <h2 className="text-title-2 text-text">Best time to post</h2>
              <span className="text-meta text-text-3">Your views by weekday and hour, {tzLabel}</span>
            </div>
            {stats.bestTime.gateMet && stats.bestTime.best ? (
              <>
                <p className="pb-3 text-body font-semibold text-text">
                  Best window: {weekdayLabel(stats.bestTime.best.dayIndex)} {hourRangeLabel(stats.bestTime.best.hour)}, based on {formatInt(stats.bestTime.bestWindowViews)} views in that window
                  {' '}({formatInt(stats.bestTime.views)} views across {formatInt(stats.bestTime.posts)} {stats.bestTime.posts === 1 ? 'post' : 'posts'} in this range).
                </p>
                <BestTimeHeatmap heat={stats.bestTime.heat} max={stats.bestTime.max} />
              </>
            ) : (
              <>
                <p className="text-body font-semibold text-text">Not enough data yet</p>
                <p className="mt-1 text-meta text-text-2">
                  Needs {BEST_TIME_POSTS_GATE} posts and {formatInt(BEST_TIME_VIEWS_GATE)} views in this range. You have {formatInt(stats.bestTime.posts)}{' '}
                  {stats.bestTime.posts === 1 ? 'post' : 'posts'} and {formatInt(stats.bestTime.views)} {stats.bestTime.views === 1 ? 'view' : 'views'}.
                </p>
              </>
            )}
          </Card>

          <Card className="mt-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="min-w-0">
                <h2 className="text-title-2 text-text">Top content</h2>
                <p className="text-meta text-text-2">
                  {sortedRows.length} {sortedRows.length === 1 ? 'item' : 'items'} with activity in {stats.label}
                </p>
              </div>
              <Button
                type="button"
                variant="secondary"
                size="sm"
                className="h-11 shrink-0"
                onClick={exportCsv}
                disabled={sortedRows.length === 0}
                icon={<Download size={16} strokeWidth={1.8} aria-hidden="true" />}
              >
                Export CSV
              </Button>
            </div>

            {sortedRows.length === 0 ? (
              <p className="py-6 text-center text-body text-text-2">No content data in this range yet.</p>
            ) : (
              <>
                {/* Phone: sort row and stacked rows, no sideways table scroll. */}
                <div className="mt-2 md:hidden">
                  <div role="group" aria-label="Sort top content" className="chip-row items-center gap-1.5 p-0">
                    {SORT_OPTIONS.map((option) => {
                      const active = sortKey === option.id
                      return (
                        <button
                          key={option.id}
                          type="button"
                          aria-pressed={active}
                          aria-label={`${active ? `Sorted by ${option.label}, ${sortDir === 'desc' ? 'descending' : 'ascending'}. Tap to reverse.` : `Sort by ${option.label}`}`}
                          onClick={() => pickSort(option.id)}
                          className={cn(
                            'relative inline-flex h-8 shrink-0 items-center gap-1 rounded-sm border px-2.5 text-body-sm font-medium leading-none transition-colors duration-[120ms] ease-out before:absolute before:-inset-y-1.5 before:inset-x-0 before:content-[""]',
                            active ? 'border-text bg-text text-bg' : 'border-line bg-surface text-text-2 hover:text-text',
                          )}
                        >
                          {option.short}
                          {active ? (
                            sortDir === 'desc' ? (
                              <ArrowDown size={13} strokeWidth={2} aria-hidden="true" />
                            ) : (
                              <ArrowUp size={13} strokeWidth={2} aria-hidden="true" />
                            )
                          ) : null}
                        </button>
                      )
                    })}
                  </div>
                  <ul className="mt-2 flex flex-col divide-y divide-line">
                    {visibleRows.map((row) => (
                      <li key={row.id} className="py-2.5">
                        <Link to={itemsById.get(row.id) ? contentPath(itemsById.get(row.id) as ContentItem) : '/studio'} className="block rounded-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent">
                          <span className="line-clamp-2 text-body font-semibold text-text">{row.title}</span>
                          <span className="mt-0.5 block text-meta text-text-3">
                            {formatDayShort(zonedDayKey(new Date(row.createdAt).getTime(), stats.timeZone))} · {row.kind}
                          </span>
                          <span className="mt-1 block text-meta text-text-2 tabular-nums">
                            {formatInt(row.views)} views · {formatHours(row.watchSeconds)} · {formatInt(row.likes)} likes · {formatInt(row.saves)} saves
                          </span>
                        </Link>
                      </li>
                    ))}
                  </ul>
                </div>

                {/* Desktop: sortable table with aria-sort on the active column. */}
                <div className="mt-2 hidden overflow-x-auto md:block">
                  <table className="w-full border-collapse text-left">
                    <thead>
                      <tr className="border-b border-line">
                        {(
                          [
                            ['title', 'Title'],
                            ['createdAt', 'Date'],
                            ['views', 'Views'],
                            ['watchSeconds', 'Watch time'],
                            ['likes', 'Likes'],
                            ['saves', 'Saves'],
                          ] as Array<[TopSortKey, string]>
                        ).map(([key, label]) => {
                          const active = sortKey === key
                          return (
                            <th
                              key={key}
                              scope="col"
                              aria-sort={active ? (sortDir === 'desc' ? 'descending' : 'ascending') : 'none'}
                              className="whitespace-nowrap py-0 pr-3 font-semibold first:pl-0 last:pr-0"
                            >
                              <SortButton active={active} direction={sortDir} label={label} onClick={() => pickSort(key)} />
                            </th>
                          )
                        })}
                      </tr>
                    </thead>
                    <tbody>
                      {visibleRows.map((row) => {
                        const item = itemsById.get(row.id)
                        return (
                          <tr key={row.id} className="border-b border-line last:border-b-0">
                            <td className="py-2.5 pr-3 align-middle">
                              <Link
                                to={item ? contentPath(item) : '/studio'}
                                className="line-clamp-2 min-h-8 max-w-[300px] rounded-sm py-1 text-body font-medium text-text hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
                              >
                                {row.title}
                              </Link>
                            </td>
                            <td className="whitespace-nowrap py-2.5 pr-3 align-middle text-meta text-text-2">{formatDayShort(dayKey(new Date(row.createdAt)))}</td>
                            <td className="whitespace-nowrap py-2.5 pr-3 align-middle text-body-sm tabular-nums text-text">{formatInt(row.views)}</td>
                            <td className="whitespace-nowrap py-2.5 pr-3 align-middle text-body-sm tabular-nums text-text">{formatHours(row.watchSeconds)}</td>
                            <td className="whitespace-nowrap py-2.5 pr-3 align-middle text-body-sm tabular-nums text-text">{formatInt(row.likes)}</td>
                            <td className="whitespace-nowrap py-2.5 align-middle text-body-sm tabular-nums text-text">{formatInt(row.saves)}</td>
                          </tr>
                        )
                      })}
                    </tbody>
                  </table>
                </div>

                {sortedRows.length > 5 ? (
                  <div className="pt-2">
                    <Button type="button" variant="secondary" size="sm" className="h-11 w-full md:w-auto" aria-expanded={showAll} onClick={() => setShowAll((value) => !value)}>
                      {showAll ? 'Show fewer' : `See all (${sortedRows.length})`}
                    </Button>
                  </div>
                ) : null}
              </>
            )}
          </Card>

          <p className="pt-4 text-meta text-text-3">
            Studio uses only events recorded on this device. Views count once per session per day. Watch time stops at the video length. Deltas appear when the previous period has at least{' '}
            {DELTA_PREVIOUS_VIEW_GATE} views. Export or clear analytics data in Settings, Data.
          </p>
        </>
      )}
    </div>
  )
}
