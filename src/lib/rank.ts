import type { ContentItem, Mood } from '../types/models'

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

/** Demo view count for long videos. Stable per item id. */
export function seedViewCount(id: string): number {
  const hash = hashString(`view:${id}`)
  return 900 + (hash % 240000)
}

/** Shorts feed order: seeded shuffle per session, so a refresh keeps the same order. */
export function rankShorts(
  items: ContentItem[],
  options: { tab: 'foryou' | 'following'; followedIds: string[]; seed?: number },
): ContentItem[] {
  const followed = new Set(options.followedIds)
  const pool = items.filter(
    (item) => item.kind === 'short' && (options.tab === 'foryou' || followed.has(item.authorId)),
  )
  const random = mulberry32((options.seed ?? getSessionSeed()) ^ hashString(`shorts:${options.tab}`))
  const list = [...pool]
  for (let index = list.length - 1; index > 0; index -= 1) {
    const swap = Math.floor(random() * (index + 1))
    ;[list[index], list[swap]] = [list[swap], list[index]]
  }
  return list
}

export interface FeedOptions {
  mood: Mood | null
  followedIds: string[]
  seen: string[]
  notInterested: string[]
  seed?: number
}

/** Mix and For You: weighted pool, mood filter first, unseen first, not-interested last. */
export function rankMix(items: ContentItem[], options: FeedOptions): ContentItem[] {
  const pool = items.filter((item) => item.kind !== 'story' && matchesMood(item, options.mood))
  const weightOf = (item: ContentItem): number => (item.kind === 'short' ? 3 : 2)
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
  return [...shuffle(unseen), ...shuffle(seenItems), ...hidden]
}

/** Posts: people you follow first, then recommended, newest first inside each group. */
export function rankPosts(
  items: ContentItem[],
  options: { mood: Mood | null; followedIds: string[] },
): ContentItem[] {
  const followed = new Set(options.followedIds)
  const posts = items.filter((item) => item.kind === 'post' && matchesMood(item, options.mood))
  const byNewest = (a: ContentItem, b: ContentItem) => b.createdAt.localeCompare(a.createdAt)
  return [
    ...posts.filter((item) => followed.has(item.authorId)).sort(byNewest),
    ...posts.filter((item) => !followed.has(item.authorId)).sort(byNewest),
  ]
}

/** Videos: mood filter, newest first. */
export function rankVideos(items: ContentItem[], options: { mood: Mood | null }): ContentItem[] {
  return items
    .filter((item) => item.kind === 'video' && matchesMood(item, options.mood))
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
}

/** Subscribed: newest first from followed channels. Caller groups by day. */
export function rankSubscribed(
  items: ContentItem[],
  options: { mood: Mood | null; followedIds: string[] },
): ContentItem[] {
  const followed = new Set(options.followedIds)
  return items
    .filter((item) => item.kind !== 'story' && followed.has(item.authorId) && matchesMood(item, options.mood))
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
}
