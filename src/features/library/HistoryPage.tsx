import { Award, CheckCircle2, Clock, Flame, History, Pause, Play, RotateCcw, Snowflake, Trash2 } from 'lucide-react'
import { useMemo, useState } from 'react'
import { Link } from 'react-router'
import { Button } from '../../components/ui/Button'
import { EmptyState } from '../../components/ui/EmptyState'
import { Sheet } from '../../components/ui/Sheet'
import { Switch } from '../../components/ui/Switch'
import { useToast } from '../../components/ui/Toast'
import { usePageTitle } from '../../hooks/usePageTitle'
import { cn } from '../../lib/cn'
import { formatCount, formatDuration, relativeTime } from '../../lib/format'
import { contentPath } from '../../lib/links'
import { actions, useAppState } from '../../store/appStore'
import {
  STREAK_FREEZES,
  getBadges,
  getDailyRecap,
  getMemories,
  getStreak,
  getWatchHistory,
} from '../../store/selectors'
import type { ContentItem } from '../../types/models'

const CARD = 'rounded-lg border border-line bg-surface'

function Stat({ value, label }: { value: string; label: string }) {
  return (
    <div className="flex min-w-0 flex-col">
      <span className="text-title-3 tabular-nums text-text">{value}</span>
      <span className="text-meta text-text-2">{label}</span>
    </div>
  )
}

function HistoryRow({ item, position, duration, completed, updatedAt }: { item: ContentItem; position: number; duration: number; completed: boolean; updatedAt: string }) {
  const media = item.media[0]
  const ratio = duration > 0 ? Math.min(1, position / duration) : 0
  return (
    <li className="border-b border-line last:border-b-0">
      <Link
        to={contentPath(item)}
        className="flex items-center gap-3 rounded-sm px-2 py-3 transition-colors duration-[120ms] ease-out hover:bg-surface-2"
      >
        <span className="relative block h-14 w-24 shrink-0 overflow-hidden rounded-sm border border-line bg-surface-2">
          {media ? (
            <img src={media.posterUrl ?? media.url} alt="" loading="lazy" decoding="async" className="size-full object-cover" />
          ) : null}
          <span aria-hidden="true" className="absolute inset-0 grid place-items-center bg-scrim-strong/40 text-on-accent">
            <Play size={16} fill="currentColor" />
          </span>
          <span aria-hidden="true" className="absolute bottom-0 left-0 h-1 bg-accent" style={{ width: `${completed ? 100 : ratio * 100}%` }} />
        </span>
        <span className="min-w-0 flex-1">
          <span className="line-clamp-2 text-body-sm font-medium text-text">{item.title ?? item.caption}</span>
          <span className="mt-0.5 block text-meta text-text-2">
            {completed ? 'Finished' : duration > 0 ? `${formatDuration(Math.round(position))} of ${formatDuration(Math.round(duration))}` : 'Started'} ·{' '}
            <time dateTime={updatedAt}>{relativeTime(updatedAt)}</time>
          </span>
        </span>
      </Link>
    </li>
  )
}

/**
 * Watch history: the real list with pause and clear, plus honest retention:
 * today's recap, a streak with two freezes, progress badges and "on this day" memories.
 */
export function HistoryPage() {
  usePageTitle('Watch history')
  const state = useAppState()
  const toast = useToast()
  const [confirmClear, setConfirmClear] = useState(false)

  const history = useMemo(() => getWatchHistory(state), [state])
  const streak = useMemo(() => getStreak(state), [state])
  const recap = useMemo(() => getDailyRecap(state), [state])
  const badges = useMemo(() => getBadges(state), [state])
  const memories = useMemo(() => getMemories(state), [state])
  const earned = badges.filter((badge) => badge.earned).length
  const paused = state.settings.historyPaused

  const clearHistory = () => {
    actions.clearWatchHistory()
    setConfirmClear(false)
    toast.show('Watch history cleared', { tone: 'success' })
  }

  return (
    <div className="mx-auto w-full max-w-[680px] px-4 pb-12 pt-4 md:px-0">
      <h1 className="sr-only">Watch history</h1>

      <section aria-labelledby="history-list-heading" className="flex flex-col gap-3">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <h2 id="history-list-heading" className="text-title-3 text-text">
              Your watch history
            </h2>
            <p className="mt-0.5 text-body-sm text-text-2">Videos you opened on this device, newest first.</p>
          </div>
          {history.length > 0 ? (
            <Button type="button" variant="secondary" size="sm" onClick={() => setConfirmClear(true)}>
              <Trash2 size={16} strokeWidth={1.75} aria-hidden="true" />
              Clear
            </Button>
          ) : null}
        </div>

        <div className={cn(CARD, 'flex items-center justify-between gap-4 px-4 py-3.5')}>
          <div className="min-w-0 flex-1">
            <p className="flex items-center gap-1.5 text-body text-text">
              {paused ? (
                <Pause size={16} strokeWidth={1.75} aria-hidden="true" className="text-text-2" />
              ) : (
                <History size={16} strokeWidth={1.75} aria-hidden="true" className="text-text-2" />
              )}
              Pause history
            </p>
            <p className="mt-0.5 text-meta text-text-2">
              {paused
                ? 'History is paused. Videos you watch now are not added and saved positions do not move. The time budget still counts.'
                : 'Stops new videos and saved positions from being added. Your history stays as it is.'}
            </p>
          </div>
          <Switch
            checked={paused}
            onChange={(next) => {
              actions.updateSettings({ historyPaused: next })
              toast.show(next ? 'Watch history paused' : 'Watch history resumed', { tone: 'success' })
            }}
            label="Pause history"
          />
        </div>

        {history.length === 0 ? (
          <EmptyState
            icon={History}
            title="No watch history yet"
            help={paused ? 'History is paused. Resume it to start saving videos here.' : 'Start a video and it shows up here with your place saved.'}
            action={
              <Link to="/" className="inline-flex h-9 items-center rounded-sm border border-line bg-surface-2 px-3 text-body-sm font-medium text-text hover:bg-surface-3">
                Find something to watch
              </Link>
            }
          />
        ) : (
          <div className={cn(CARD, 'px-2')}>
            <ul aria-label="Watch history">
              {history.map((entry) => (
                <HistoryRow
                  key={entry.contentId}
                  item={entry.item}
                  position={entry.positionSec}
                  duration={entry.durationSec}
                  completed={entry.completed}
                  updatedAt={entry.updatedAt}
                />
              ))}
            </ul>
          </div>
        )}
      </section>

      <section aria-labelledby="recap-heading" className="mt-8 flex flex-col gap-3">
        <div>
          <h2 id="recap-heading" className="text-title-3 text-text">
            Today so far
          </h2>
          <p className="mt-0.5 text-body-sm text-text-2">Your daily recap from real activity. It starts again at midnight.</p>
        </div>
        <div className={cn(CARD, 'px-4 py-4')}>
          {recap.seconds === 0 && recap.items.length === 0 && recap.likes + recap.comments + recap.saves === 0 ? (
            <p className="text-body-sm text-text-2">Nothing yet today. Watch a video or like a post and your recap fills in.</p>
          ) : (
            <>
              <div className="grid grid-cols-3 gap-3 sm:grid-cols-6">
                <Stat value={recap.seconds > 0 && recap.seconds < 60 ? '<1m' : `${Math.round(recap.seconds / 60)}m`} label="Watched" />
                <Stat value={String(recap.items.length)} label={recap.items.length === 1 ? 'Video opened' : 'Videos opened'} />
                <Stat value={String(recap.completed)} label="Finished" />
                <Stat value={String(recap.likes)} label="Likes" />
                <Stat value={String(recap.comments)} label="Comments" />
                <Stat value={String(recap.saves)} label="Saves" />
              </div>
              <p className="mt-3 flex items-start gap-1.5 text-meta text-text-2">
                <Clock size={14} strokeWidth={1.75} aria-hidden="true" className="mt-0.5 shrink-0" />
                {recap.seconds >= 60
                  ? `You have watched ${Math.round(recap.seconds / 60)} ${Math.round(recap.seconds / 60) === 1 ? 'minute' : 'minutes'} today.`
                  : 'Your watch time today is under a minute.'}{' '}
                Nothing here is shared with anyone.
              </p>
            </>
          )}
        </div>
      </section>

      <section aria-labelledby="streak-heading" className="mt-8 flex flex-col gap-3">
        <div>
          <h2 id="streak-heading" className="text-title-3 text-text">
            Watch streak
          </h2>
          <p className="mt-0.5 text-body-sm text-text-2">A day counts when you watch for one minute. Two freeze days protect a missed day.</p>
        </div>
        <div className={cn(CARD, 'px-4 py-4')}>
          <div className="flex items-center gap-4">
            <span
              key={streak.current}
              aria-hidden="true"
              className={cn(
                'gentle-pop grid size-14 shrink-0 place-items-center rounded-full',
                streak.current > 0 ? 'bg-accent-soft text-accent' : 'bg-surface-2 text-text-3',
              )}
            >
              <Flame size={26} strokeWidth={1.75} />
            </span>
            <div className="min-w-0 flex-1">
              <p className="text-title-2 tabular-nums text-text">
                {streak.current} {streak.current === 1 ? 'day' : 'days'}
              </p>
              <p className="mt-0.5 text-body-sm text-text-2">
                {streak.current === 0
                  ? 'Watch for a minute today to start a streak.'
                  : streak.watchedToday
                    ? 'You watched today. Your streak is safe until tomorrow.'
                    : streak.atRisk
                      ? 'Today is not counted yet. Watch a minute to keep your streak going.'
                      : 'Your streak is running.'}
              </p>
            </div>
          </div>

          <div className="mt-4 flex items-center justify-between gap-3">
            <ol className="flex flex-1 items-center justify-between gap-1" aria-label="Last 7 days">
              {streak.days.map((day) => {
                const when = new Date(`${day.day}T12:00:00`)
                return (
                  <li key={day.day} className="flex min-w-0 flex-1 flex-col items-center gap-1">
                    <span
                      className={cn(
                        'grid size-8 place-items-center rounded-full border text-meta font-semibold',
                        day.watched
                          ? 'border-accent bg-accent-fill text-on-accent'
                          : day.frozen
                            ? 'border-accent bg-accent-soft text-accent'
                            : 'border-line bg-surface-2 text-text-3',
                      )}
                      aria-label={`${when.toLocaleDateString(undefined, { weekday: 'long' })}: ${day.watched ? 'watched' : day.frozen ? 'frozen' : 'no watch'}`}
                    >
                      {day.watched ? (
                        <CheckCircle2 size={16} strokeWidth={2} aria-hidden="true" />
                      ) : day.frozen ? (
                        <Snowflake size={15} strokeWidth={2} aria-hidden="true" />
                      ) : (
                        <span aria-hidden="true" className="size-1.5 rounded-full bg-current" />
                      )}
                    </span>
                    <span className="text-micro text-text-3" aria-hidden="true">
                      {when.toLocaleDateString(undefined, { weekday: 'narrow' })}
                    </span>
                  </li>
                )
              })}
            </ol>
          </div>

          <p className="mt-3 text-meta text-text-2">
            Freeze days left: {streak.freezesLeft} of {STREAK_FREEZES}.
            {streak.freezesUsed > 0 ? ` ${streak.freezesUsed} ${streak.freezesUsed === 1 ? 'freeze is' : 'freezes are'} holding your current streak.` : ''} Best
            streak: {streak.best} {streak.best === 1 ? 'day' : 'days'}. No pressure: a streak is just a record, not a score.
          </p>
        </div>
      </section>

      <section aria-labelledby="badges-heading" className="mt-8 flex flex-col gap-3">
        <div className="flex items-baseline justify-between gap-3">
          <div>
            <h2 id="badges-heading" className="text-title-3 text-text">
              Badges
            </h2>
            <p className="mt-0.5 text-body-sm text-text-2">Earned from things you really did. No badge for opening the app.</p>
          </div>
          <span className="shrink-0 text-meta tabular-nums text-text-2">
            {earned} of {badges.length}
          </span>
        </div>
        <ul className={cn(CARD, 'grid grid-cols-1 gap-x-4 divide-y divide-line px-4 sm:grid-cols-2 sm:divide-y-0')}>
          {badges.map((badge) => (
            <li key={badge.id} className="flex items-center gap-3 py-3">
              <span
                aria-hidden="true"
                className={cn(
                  'grid size-9 shrink-0 place-items-center rounded-full',
                  badge.earned ? 'bg-accent-soft text-accent' : 'bg-surface-2 text-text-3',
                )}
              >
                <Award size={18} strokeWidth={1.75} />
              </span>
              <span className="min-w-0 flex-1">
                <span className={cn('block text-body-sm font-semibold', badge.earned ? 'text-text' : 'text-text-2')}>
                  {badge.label}
                  {badge.earned ? <span className="sr-only"> (earned)</span> : null}
                </span>
                <span className="block text-meta text-text-2">
                  {badge.earned ? badge.help : `${badge.help} ${formatCount(badge.progress)} of ${formatCount(badge.target)}.`}
                </span>
              </span>
            </li>
          ))}
        </ul>
      </section>

      <section aria-labelledby="memories-heading" className="mt-8 flex flex-col gap-3">
        <div>
          <h2 id="memories-heading" className="text-title-3 text-text">
            On this day
          </h2>
          <p className="mt-0.5 text-body-sm text-text-2">Videos you watched on this date in an earlier year.</p>
        </div>
        {memories.length === 0 ? (
          <div className={cn(CARD, 'px-4 py-4')}>
            <p className="text-body-sm text-text-2">
              No memories from this day yet. They appear here when you have watch history from an earlier year. Nothing is shown from
              anyone else.
            </p>
          </div>
        ) : (
          memories.map((group) => (
            <div key={group.year} className="flex flex-col gap-2">
              <h3 className="text-meta font-semibold uppercase tracking-wide text-text-3">{group.year}</h3>
              <div className={cn(CARD, 'px-2')}>
                <ul aria-label={`Watched on this day in ${group.year}`}>
                  {group.items.map((item) => (
                    <li key={item.id} className="border-b border-line last:border-b-0">
                      <Link
                        to={contentPath(item)}
                        className="flex items-center gap-3 rounded-sm px-2 py-2.5 transition-colors duration-[120ms] ease-out hover:bg-surface-2"
                      >
                        <span className="block h-11 w-16 shrink-0 overflow-hidden rounded-sm border border-line bg-surface-2">
                          {item.media[0] ? (
                            <img
                              src={item.media[0].posterUrl ?? item.media[0].url}
                              alt=""
                              loading="lazy"
                              decoding="async"
                              className="size-full object-cover"
                            />
                          ) : null}
                        </span>
                        <span className="min-w-0 flex-1 truncate text-body-sm font-medium text-text">{item.title ?? item.caption}</span>
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          ))
        )}
      </section>

      <Sheet open={confirmClear} onClose={() => setConfirmClear(false)} title="Clear watch history?" className="md:max-w-[440px]">
        <div className="flex flex-col gap-4 px-2 pb-2">
          <p className="text-body-sm text-text-2">
            This removes every video in your watch history and your saved playback positions. Your likes, saves, badges and screen-time
            totals stay.
          </p>
          <div className="flex flex-wrap justify-end gap-2">
            <Button type="button" variant="secondary" size="sm" onClick={() => setConfirmClear(false)}>
              Keep history
            </Button>
            <Button type="button" variant="primary" size="sm" onClick={clearHistory}>
              <RotateCcw size={16} strokeWidth={1.75} aria-hidden="true" />
              Clear watch history
            </Button>
          </div>
        </div>
      </Sheet>
    </div>
  )
}
