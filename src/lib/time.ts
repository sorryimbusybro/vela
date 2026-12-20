import type { TimeBudget, WatchSession } from '../types/models'

/** Local-day helpers for the time budget and history. Days use local time, YYYY-MM-DD. */

export function dayKey(date: Date = new Date()): string {
  const y = date.getFullYear()
  const m = String(date.getMonth() + 1).padStart(2, '0')
  const d = String(date.getDate()).padStart(2, '0')
  return `${y}-${m}-${d}`
}

export function shiftDay(key: string, days: number): string {
  const [y, m, d] = key.split('-').map(Number)
  const date = new Date(y, (m ?? 1) - 1, d ?? 1)
  date.setDate(date.getDate() + days)
  return dayKey(date)
}

export function dayGroupLabel(key: string, today: string = dayKey()): string {
  if (key === today) return 'Today'
  if (key === shiftDay(today, -1)) return 'Yesterday'
  return 'Earlier'
}

export function secondsWatchedOn(sessions: WatchSession[], day: string): number {
  return sessions.reduce((total, session) => (session.day === day ? total + session.seconds : total), 0)
}

/** Minutes left today after the daily limit and any bonus. Null means no limit. */
export function timeBudgetLeftMinutes(budget: TimeBudget, sessions: WatchSession[], today: string = dayKey()): number | null {
  if (budget.dailyMinutes === null) return null
  const used = secondsWatchedOn(sessions, today)
  const bonus = budget.bonusDay === today ? budget.bonusMinutes : 0
  return Math.max(0, budget.dailyMinutes + bonus - used / 60)
}

export function timeBudgetUsedFraction(budget: TimeBudget, sessions: WatchSession[], today: string = dayKey()): number {
  if (budget.dailyMinutes === null || budget.dailyMinutes <= 0) return 0
  const bonus = budget.bonusDay === today ? budget.bonusMinutes : 0
  const limit = (budget.dailyMinutes + bonus) * 60
  return Math.min(1, secondsWatchedOn(sessions, today) / limit)
}

export function isBudgetSpent(budget: TimeBudget, sessions: WatchSession[], today: string = dayKey()): boolean {
  const left = timeBudgetLeftMinutes(budget, sessions, today)
  return left !== null && left <= 0
}
