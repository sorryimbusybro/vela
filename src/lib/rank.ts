import type { ContentItem, Mood } from '../types/models'
import { hasShape } from './shapes'

/**
 * Demo ranking. Pure functions over seed data, no server.
 * Mix uses a weighted pool (shorts 3, posts 2, videos 2) with a seed per session,
 * so the order is stable across refreshes. Unseen items come first.
 */

export function hashString(value: string): number {
  let hash = 2166136261
  for (let index = 0; index < value.length; index += 1) {
    hash ^= value.charCodeAt(index)
    hash = Math.imul(hash, 16777619)
  }
  return hash >>> 0
}

const SESSION_SEED_KEY = 'vela:feed-seed'

/** Stable for the browser session, so a refresh keeps the same Mix order. */
export function getSessionSeed(): number {
  try {
    const stored = window.sessionStorage.getItem(SESSION_SEED_KEY)
    if (stored && /^\d+$/.test(stored)) return Number(stored) >>> 0
    const fresh = (Math.floor(Math.random() * 0xffffffff) ^ Date.now()) >>> 0
    window.sessionStorage.setItem(SESSION_SEED_KEY, String(fresh))
    return fresh
  } catch {
    return 1
  }
}

function mulberry32(seed: number): () => number {
  let state = seed >>> 0
  return () => {
    state = (state + 0x6d2b79f5) >>> 0
    let t = state
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

function matchesMood(item: ContentItem, mood: Mood | null): boolean {
  return mood === null || item.mood.includes(mood)
}

/** Demo like count before the local like is applied. Stable per item id. */
export function seedLikeCount(id: string): number {
  const hash = hashString(`like:${id}`)
  return 18 + (hash % 860)
}

/** Demo view count for every item. Stable per item id; real local views are added in selectors. */
export function seedViewCount(id: string): number {
  const hash = hashString(`view:${id}`)
  return 900 + (hash % 240000)
}

/** Demo repost count before the local repost is applied. */
export function seedRepostCount(id: string): number {
  const hash = hashString(`repost:${id}`)
  return 4 + (hash % 140)
}

/** Shorts feed order: seeded shuffle per session, so a refresh keeps the same order. */
/** Your own uploads go first, in upload order (newest first). Nothing else moves. */
function ownFirst(list: ContentItem[], ownIds: string[] | undefined): ContentItem[] {
  if (!ownIds || ownIds.length === 0) return list
  const byId = new Map(list.map((item) => [item.id, item]))
  const own: ContentItem[] = []
  for (const id of ownIds) {
    const item = byId.get(id)
    if (item) {
      own.push(item)
      byId.delete(id)
    }
  }
  if (own.length === 0) return list
  return [...own, ...list.filter((item) => byId.has(item.id))]
}

export function rankShorts(
  items: ContentItem[],
  options: { tab: 'foryou' | 'following'; followedIds: string[]; ownIds?: string[]; seed?: number },
): ContentItem[] {
  const followed = new Set(options.followedIds)
  const pool = items.filter(
    (item) => hasShape(item, 'short') && (options.tab === 'foryou' || followed.has(item.authorId) || (options.ownIds ?? []).includes(item.id)),
  )
  const random = mulberry32((options.seed ?? getSessionSeed()) ^ hashString(`shorts:${options.tab}`))
  const list = [...pool]
  for (let index = list.length - 1; index > 0; index -= 1) {
    const swap = Math.floor(random() * (index + 1))
    ;[list[index], list[swap]] = [list[swap], list[index]]
  }
  return ownFirst(list, options.ownIds)
}

export interface FeedOptions {
  mood: Mood | null
  followedIds: string[]
  seen: string[]
  notInterested: string[]
  ownIds?: string[]
  seed?: number
}

/** Mix and For You: weighted pool, mood filter first, unseen first, not-interested last. */
export function rankMix(items: ContentItem[], options: FeedOptions): ContentItem[] {
  const pool = items.filter((item) => item.kind !== 'story' && matchesMood(item, options.mood))
  const weightOf = (item: ContentItem): number => (hasShape(item, 'short') ? 3 : 2)
  const seed = (options.seed ?? getSessionSeed()) ^ hashString(options.mood ?? 'all')
  const shuffle = (group: ContentItem[]): ContentItem[] => {
    const random = mulberry32(seed)
    const expanded: ContentItem[] = []
    for (const item of group) {
      for (let copy = 0; copy < weightOf(item); copy += 1) expanded.push(item)
    }
    for (let index = expanded.length - 1; index > 0; index -= 1) {
      const swap = Math.floor(random() * (index + 1))
      ;[expanded[index], expanded[swap]] = [expanded[swap], expanded[index]]
    }
    const seen = new Set<string>()
    const result: ContentItem[] = []
    for (const item of expanded) {
      if (seen.has(item.id)) continue
      seen.add(item.id)
      result.push(item)
    }
    return result
  }
  const notInterested = new Set(options.notInterested)
  const wanted = pool.filter((item) => !notInterested.has(item.id))
  const hidden = pool.filter((item) => notInterested.has(item.id))
  const seenIds = new Set(options.seen)
  const unseen = wanted.filter((item) => !seenIds.has(item.id))
  const seenItems = wanted.filter((item) => seenIds.has(item.id))
  return [...ownFirst([...shuffle(unseen), ...shuffle(seenItems)], options.ownIds), ...hidden]
}

/** Posts: your own posts first, then people you follow, then recommended, newest first inside each group. */
export function rankPosts(
  items: ContentItem[],
  options: { mood: Mood | null; followedIds: string[]; ownIds?: string[]; notInterested?: string[] },
): ContentItem[] {
  const followed = new Set(options.followedIds)
  const own = new Set(options.ownIds ?? [])
  const hidden = new Set(options.notInterested ?? [])
  const posts = items.filter((item) => hasShape(item, 'post') && matchesMood(item, options.mood) && !hidden.has(item.id))
  const byNewest = (a: ContentItem, b: ContentItem) => b.createdAt.localeCompare(a.createdAt)
  return [
    ...posts.filter((item) => own.has(item.id)).sort(byNewest),
    ...posts.filter((item) => !own.has(item.id) && followed.has(item.authorId)).sort(byNewest),
    ...posts.filter((item) => !own.has(item.id) && !followed.has(item.authorId)).sort(byNewest),
    ...items.filter((item) => hasShape(item, 'post') && matchesMood(item, options.mood) && hidden.has(item.id)).sort(byNewest),
  ]
}

/** Videos: mood filter, your own uploads first, then newest first. Not interested videos move to the end. */
export function rankVideos(
  items: ContentItem[],
  options: { mood: Mood | null; ownIds?: string[]; notInterested?: string[] },
): ContentItem[] {
  const hidden = new Set(options.notInterested ?? [])
  const videos = items.filter((item) => hasShape(item, 'video') && matchesMood(item, options.mood))
  const byNewest = (a: ContentItem, b: ContentItem) => b.createdAt.localeCompare(a.createdAt)
  return [
    ...ownFirst(videos.filter((item) => !hidden.has(item.id)).sort(byNewest), options.ownIds),
    ...videos.filter((item) => hidden.has(item.id)).sort(byNewest),
  ]
}

/** Subscribed: newest first from followed channels. Caller groups by day. Not interested items move to the end. */
export function rankSubscribed(
  items: ContentItem[],
  options: { mood: Mood | null; followedIds: string[]; notInterested?: string[] },
): ContentItem[] {
  const followed = new Set(options.followedIds)
  const hidden = new Set(options.notInterested ?? [])
  const pool = items
    .filter((item) => item.kind !== 'story' && followed.has(item.authorId) && matchesMood(item, options.mood))
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
  return [...pool.filter((item) => !hidden.has(item.id)), ...pool.filter((item) => hidden.has(item.id))]
}
