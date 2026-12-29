import type { ContentItem } from '../types/models'
import type { AppState } from '../types/store'
import { seedLikeCount, seedViewCount } from './rank'

/**
 * Small Home-only discovery helpers. Kept apart from lib/discovery.ts so the search, explore
 * and trending code stays in lazy chunks and does not grow the entry bundle.
 * Every number comes from the seed data plus this device's own views and likes.
 */

function dayStart(timestamp: number): number {
  const date = new Date(timestamp)
  date.setHours(0, 0, 0, 0)
  return date.getTime()
}

function addDays(timestamp: number, days: number): number {
  const date = new Date(timestamp)
  date.setDate(date.getDate() + days)
  return date.getTime()
}

/** The discovery clock: the newest post on this device (seed posts end on 20 Dec 2026). */
function anchorOf(items: ContentItem[]): number {
  let newest = 0
  for (const item of items) {
    if (item.kind === 'story') continue
    const time = new Date(item.createdAt).getTime()
    if (Number.isFinite(time) && time > newest) newest = time
  }
  return newest > 0 ? newest : Date.now()
}

function viewsOf(item: ContentItem, state: AppState): number {
  return seedViewCount(item.id) + (state.views[item.id] ?? 0)
}

function likesOf(item: ContentItem, state: AppState): number {
  return seedLikeCount(item.id) + (state.likes.some((like) => like.contentId === item.id) ? 1 : 0)
}

/** Six hashtags with the most views in the 7 days ending at the newest post. */
export function topTrendingTags(items: ContentItem[], state: AppState, count = 6): string[] {
  const end = addDays(dayStart(anchorOf(items)), 1)
  const start = addDays(end, -7)
  const totals = new Map<string, number>()
  for (const item of items) {
    if (item.kind === 'story') continue
    const time = new Date(item.createdAt).getTime()
    if (!(time >= start && time < end)) continue
    const views = viewsOf(item, state)
    for (const tag of item.hashtags) totals.set(tag, (totals.get(tag) ?? 0) + views)
  }
  return Array.from(totals.entries())
    .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
    .slice(0, count)
    .map(([tag]) => tag)
}

/**
 * "You might like": up to 3 items that carry a tag the person follows, or a tag from something
 * they watched, liked or saved. Returns nothing until there is at least one such tag.
 */
export function youMightLike(items: ContentItem[], state: AppState, excludeIds: Set<string>, count = 3): ContentItem[] {
  const byId = new Map(items.map((item) => [item.id, item]))
  const tasteTags = new Set<string>(state.followedTags)
  const addTags = (contentId: string) => {
    const item = byId.get(contentId)
    if (item) for (const tag of item.hashtags) tasteTags.add(tag)
  }
  for (const entry of state.watchProgress) if (entry.completed || entry.positionSec >= 3) addTags(entry.contentId)
  for (const like of state.likes) addTags(like.contentId)
  for (const save of state.saves) addTags(save.contentId)
  if (tasteTags.size === 0) return []
  const anchor = anchorOf(items)
  return items
    .filter((item) => item.kind !== 'story' && !state.notInterested.includes(item.id))
    .map((item) => {
      const shared = item.hashtags.filter((tag) => tasteTags.has(tag))
      if (shared.length === 0) return { item, score: Number.NEGATIVE_INFINITY }
      const followedHit = shared.some((tag) => state.followedTags.includes(tag))
      const ageDays = Math.max(0, (anchor - new Date(item.createdAt).getTime()) / 86400000)
      const heat = viewsOf(item, state) * (1 + 2 * Math.exp(-ageDays / 10)) + likesOf(item, state) * 250
      // Items already in the 12 cards above the block get a strong penalty, so the block adds
      // something new. If a taste tag has fewer than 3 other items, the rest fill in from the feed.
      const fresh = excludeIds.has(item.id) ? -100 : 0
      return { item, score: shared.length * 4 + (followedHit ? 2 : 0) + Math.log10(1 + heat) + fresh }
    })
    .filter((entry) => Number.isFinite(entry.score))
    .sort((a, b) => b.score - a.score || b.item.createdAt.localeCompare(a.item.createdAt))
    .slice(0, count)
    .map((entry) => entry.item)
}

/** One-line reason a "You might like" item is shown. */
export function youMightLikeReason(item: ContentItem, state: AppState): string {
  const followed = item.hashtags.find((tag) => state.followedTags.includes(tag))
  if (followed) return `Because you follow #${followed}`
  const tag = item.hashtags[0]
  return tag ? `Because you watched or liked #${tag} posts` : 'Because of what you watched'
}
