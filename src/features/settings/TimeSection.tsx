import { RotateCcw } from 'lucide-react'
import { useMemo, useState } from 'react'
import { Button } from '../../components/ui/Button'
import { Sheet } from '../../components/ui/Sheet'
import { useToast } from '../../components/ui/Toast'
import { dayKey, secondsWatchedOn, shiftDay, timeBudgetLeftMinutes } from '../../lib/time'
import { actions, useAppState } from '../../store/appStore'
import { SettingsCard, SwitchRow } from './controls'

const NEAR_MINUTES = 5

/** "24 min", "1 h 12 min", "2 h". Rounds down so the big number never overstates time spent. */
function formatSpent(seconds: number): string {
  const totalMinutes = Math.floor(seconds / 60)
  if (totalMinutes <= 0) return 'Less than a minute'
  if (totalMinutes < 60) return `${totalMinutes} min`
  const hours = Math.floor(totalMinutes / 60)
  const minutes = totalMinutes % 60
  return minutes === 0 ? `${hours} h` : `${hours} h ${minutes} min`
}

function formatLimit(minutes: number): string {
  if (minutes < 60) return `${minutes} min`
  const hours = Math.floor(minutes / 60)
  const rest = minutes % 60
  return rest === 0 ? (hours === 1 ? '1 hour' : `${hours} hours`) : `${hours} h ${rest} min`
}

const WEEKDAY_NARROW = ['S', 'M', 'T', 'W', 'T', 'F', 'S']

/**
 * Time budget: time spent today from real watch sessions stored on this device, a daily limit
 * with a slider, a warning near the limit, a soft block when the limit is spent (in Shorts and
 * Watch), a 7 day bar chart and a reset for today.
 * Wording follows Instagram Time management (Daily limit, time spent) and YouTube Time watched
 * (Take a break reminder, today and the past 7 days).
 */
export function TimeSection() {
  const state = useAppState()
  const toast = useToast()
  const [resetOpen, setResetOpen] = useState(false)
  const today = dayKey()
  const budget = state.timeBudget
  const sessions = state.watchSessions
  const todaySeconds = secondsWatchedOn(sessions, today)
  const limitMinutes = budget.dailyMinutes
  const bonus = budget.bonusDay === today ? budget.bonusMinutes : 0
  const left = timeBudgetLeftMinutes(budget, sessions, today)
  const leftMinutes = left === null ? null : Math.ceil(left)
  const spent = leftMinutes !== null && leftMinutes <= 0
  const near = leftMinutes !== null && leftMinutes > 0 && leftMinutes <= NEAR_MINUTES
  const usedFraction = limitMinutes && limitMinutes > 0 ? Math.min(1, todaySeconds / ((limitMinutes + bonus) * 60)) : 0

  const week = useMemo(() => {
    const days = Array.from({ length: 7 }, (_, i) => shiftDay(today, i - 6))
    const seconds = days.map((day) => secondsWatchedOn(sessions, day))
    const max = Math.max(1, ...seconds)
    return days.map((day, i) => {
      const date = new Date(`${day}T12:00:00`)
      return {
        day,
        seconds: seconds[i],
        height: seconds[i] > 0 ? Math.max(6, Math.round((seconds[i] / max) * 100)) : 0,
        label: WEEKDAY_NARROW[date.getDay()],
        full: date.toLocaleDateString('en-US', { weekday: 'long' }),
        isToday: day === today,
      }
    })
  }, [sessions, today])
  const weekTotal = week.reduce((sum, entry) => sum + entry.seconds, 0)
  const weekAverage = Math.round(weekTotal / 7 / 60)

  const toggleLimit = (on: boolean) => {
    actions.setTimeBudget(on ? (limitMinutes && limitMinutes > 0 ? limitMinutes : 30) : null)
  }

  const confirmReset = () => {
    actions.resetTodayWatchTime()
    setResetOpen(false)
    toast.show("Today's time reset", { tone: 'success' })
  }

  return (
    <div className="flex flex-col gap-3">
      {/* Today */}
      <SettingsCard>
        <div className="flex flex-col gap-3 px-4 py-4">
          <div className="flex items-end justify-between gap-3">
            <div className="min-w-0">
              <p className="text-body text-text">Time spent today</p>
              <p className="mt-1 text-title-1 tabular-nums text-text">{formatSpent(todaySeconds)}</p>
            </div>
            {limitMinutes !== null ? (
              <p className="shrink-0 pb-1 text-meta tabular-nums text-text-2">
                {spent ? 'Limit reached' : `${leftMinutes} min left`}
              </p>
            ) : (
              <p className="shrink-0 pb-1 text-meta text-text-2">No limit</p>
            )}
          </div>
          {limitMinutes !== null ? (
            <div
              role="progressbar"
              aria-label="Daily limit used"
              aria-valuemin={0}
              aria-valuemax={100}
              aria-valuenow={Math.round(usedFraction * 100)}
              className="h-1.5 w-full overflow-hidden rounded-full bg-surface-2"
            >
              <div
                className={spent ? 'h-full rounded-full bg-danger' : 'h-full rounded-full bg-accent'}
                style={{ width: `${Math.max(spent ? 100 : usedFraction > 0 ? 3 : 0, Math.round(usedFraction * 100))}%` }}
              />
            </div>
          ) : null}
          <p className="text-meta text-text-2">
            {limitMinutes === null
              ? 'Counts only the time videos and Shorts are playing in this browser.'
              : spent
                ? 'You have reached your daily limit. It resets at midnight.'
                : `Daily limit: ${formatLimit(limitMinutes)}${bonus > 0 ? ` plus ${bonus} bonus min today` : ''}. Counts only the time videos and Shorts are playing in this browser.`}
          </p>

          {spent ? (
            <div role="status" className="flex flex-col gap-2 rounded-md border border-line bg-surface-2 p-3">
              <p className="text-body-sm font-medium text-text">Take a break.</p>
              <p className="text-meta text-text-2">Shorts and videos are paused until tomorrow. If you want to keep going, add 5 more minutes.</p>
              <div className="flex flex-wrap items-center gap-2 pt-0.5">
                <Button
                  size="sm"
                  onClick={() => {
                    actions.grantBonusMinutes(5)
                    toast.show('5 more minutes added', { tone: 'success' })
                  }}
                >
                  Watch 5 more minutes
                </Button>
                <Button size="sm" variant="secondary" onClick={() => setResetOpen(true)}>
                  Reset today
                </Button>
              </div>
            </div>
          ) : near ? (
            <div role="status" className="rounded-md border border-line bg-accent-soft px-3 py-2.5 text-body-sm text-accent">
              {leftMinutes === 1 ? '1 minute left' : `${leftMinutes} minutes left`} on your daily limit.
            </div>
          ) : null}
        </div>
      </SettingsCard>

      {/* Daily limit */}
      <SettingsCard>
        <SwitchRow
          label="Daily limit"
          description="Pauses Shorts and videos when today's time is used up, with an option to take a break."
          checked={limitMinutes !== null}
          onChange={toggleLimit}
        />
        {limitMinutes !== null ? (
          <div className="flex flex-col gap-2 px-4 py-3.5">
            <div className="flex items-baseline justify-between gap-3">
              <p className="text-body text-text">Time allowed each day</p>
              <span className="text-meta font-semibold tabular-nums text-text" aria-live="polite">
                {formatLimit(limitMinutes)}
              </span>
            </div>
            <input
              type="range"
              min={5}
              max={120}
              step={5}
              value={limitMinutes}
              onChange={(event) => actions.setTimeBudget(Number(event.target.value))}
              aria-label="Daily limit in minutes"
              aria-valuetext={`${limitMinutes} minutes`}
              className="h-6 w-full cursor-pointer"
              style={{ accentColor: 'var(--accent)' }}
            />
            <div className="flex justify-between text-meta tabular-nums text-text-3" aria-hidden="true">
              <span>5 min</span>
              <span>30 min</span>
              <span>1 hour</span>
              <span>2 hours</span>
            </div>
          </div>
        ) : null}
      </SettingsCard>

      {/* Past 7 days */}
      <SettingsCard>
        <div className="flex flex-col gap-3 px-4 py-4">
          <div className="flex items-baseline justify-between gap-3">
            <p className="text-body text-text">Past 7 days</p>
            <p className="text-meta tabular-nums text-text-2">
              {formatSpent(weekTotal)} · {weekAverage} min a day on average
            </p>
          </div>
          <div className="flex h-28 items-end gap-1.5" role="img" aria-label="Time watched on each of the past 7 days">
            {week.map((entry) => (
              <div key={entry.day} className="flex min-w-0 flex-1 flex-col items-center gap-1.5" title={`${entry.full}: ${formatSpent(entry.seconds)}`}>
                <div className="flex h-24 w-full items-end justify-center">
                  <div
                    className={entry.isToday ? 'w-full max-w-[26px] rounded-t-xs bg-accent' : 'w-full max-w-[26px] rounded-t-xs bg-line-strong'}
                    style={{ height: `${entry.height}%`, minHeight: entry.seconds > 0 ? 4 : 2 }}
                  />
                </div>
                <span className={entry.isToday ? 'text-[11px] font-semibold leading-4 text-text' : 'text-[11px] leading-4 text-text-3'}>
                  {entry.label}
                </span>
              </div>
            ))}
          </div>
          <p className="text-meta text-text-2">Bars show minutes watched each day on this device.</p>
        </div>
      </SettingsCard>

      {/* Reset today */}
      <SettingsCard>
        <div className="flex items-center justify-between gap-4 px-4 py-3.5">
          <div className="min-w-0 flex-1">
            <p className="text-body text-text">Reset today's time</p>
            <p className="mt-0.5 text-meta text-text-2">Sets today back to zero. Past days stay in the chart above.</p>
          </div>
          <Button
            variant="secondary"
            size="sm"
            icon={<RotateCcw size={15} strokeWidth={1.75} aria-hidden="true" />}
            onClick={() => setResetOpen(true)}
            disabled={todaySeconds === 0}
          >
            Reset
          </Button>
        </div>
      </SettingsCard>

      <p className="text-meta text-text-2">
        The daily limit is a reminder for you. It is stored on this device and never blocks Settings or your library.
      </p>

      <Sheet open={resetOpen} onClose={() => setResetOpen(false)} title="Reset today's time">
        <p className="pb-3 text-body-sm text-text-2">
          Today's watch time goes back to zero. Your limit stays where it is, and the past 7 days stay in the chart.
        </p>
        <div className="flex items-center justify-end gap-2">
          <Button variant="secondary" onClick={() => setResetOpen(false)}>
            Cancel
          </Button>
          <Button onClick={confirmReset}>Reset today</Button>
        </div>
      </Sheet>
    </div>
  )
}
