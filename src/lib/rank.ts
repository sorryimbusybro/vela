import type { ContentItem, Mood, NotInterestedReason, WatchProgress } from '../types/models'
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

/** Everything the For You ranking and the "Why am I seeing this?" line read. Built in selectors.getFeedSignals. */
export interface FeedSignals {
  followedAuthors: string[]
  /** Hashtags followed from tag pages or search: they lift matching items in For You. */
  followedTags: string[]
  ownIds: string[]
  likedIds: string[]
  savedIds: string[]
  commentedIds: string[]
  watchProgress: WatchProgress[]
  notInterested: string[]
  feedback: Record<string, NotInterestedReason>
  lessTopics: string[]
  mutedTopics: string[]
  hiddenWords: string[]
  seen: string[]
}

function itemText(item: ContentItem): string {
  return [item.title ?? '', item.caption, item.topic ?? '', item.hashtags.join(' ')].join(' ').toLowerCase()
}

/** True when a hidden word appears in the caption, title, tags or topic. */
export function matchesHiddenWord(item: ContentItem, words: string[]): boolean {
  if (words.length === 0) return false
  const text = itemText(item)
  return words.some((word) => {
    const clean = word.trim().toLowerCase()
    return clean.length > 0 && text.includes(clean)
  })
}

/** True when an item should not appear in For You at all (muted topic or hidden word). */
export function isFilteredOut(item: ContentItem, signals: Pick<FeedSignals, 'mutedTopics' | 'hiddenWords'>): boolean {
  if (item.topic && signals.mutedTopics.includes(item.topic)) return true
  return matchesHiddenWord(item, signals.hiddenWords)
}

export interface TasteWeights {
  topics: Map<string, number>
  authors: Map<string, number>
}

/** Taste from real actions: likes, saves, comments, finished videos, skips and feedback. */
export function buildTaste(all: ContentItem[], signals: FeedSignals): TasteWeights {
  const byId = new Map(all.map((item) => [item.id, item]))
  const topics = new Map<string, number>()
  const authors = new Map<string, number>()
  const add = (map: Map<string, number>, key: string | null | undefined, value: number) => {
    if (!key) return
    map.set(key, (map.get(key) ?? 0) + value)
  }
  const bump = (id: string, value: number) => {
    const item = byId.get(id)
    if (!item) return
    add(topics, item.topic, value)
    add(authors, item.authorId, value * 0.8)
  }
  for (const id of signals.likedIds) bump(id, 2)
  for (const id of signals.savedIds) bump(id, 2)
  for (const id of signals.commentedIds) bump(id, 1.5)
  for (const entry of signals.watchProgress) {
    const item = byId.get(entry.contentId)
    if (!item) continue
    const ratio = entry.durationSec > 0 ? entry.positionSec / entry.durationSec : 0
    if (entry.completed || ratio >= 0.85) bump(entry.contentId, 1.5)
    else if (!entry.completed && entry.durationSec > 0 && ratio < 0.2) bump(entry.contentId, -1)
  }
  for (const [id, reason] of Object.entries(signals.feedback)) {
    const item = byId.get(id)
    if (!item) continue
    if (reason === 'not_for_me') {
      add(authors, item.authorId, -2.5)
      add(topics, item.topic, -1)
    } else if (reason === 'repetitive') {
      add(topics, item.topic, -2)
    }
  }
  for (const topic of signals.lessTopics) add(topics, topic, -2)
  for (const topic of signals.mutedTopics) add(topics, topic, -8)
  return { topics, authors }
}

/**
 * For You: real ranking from watch-through, skips, likes, saves, comments, follows,
 * not-interested reasons, recency and topic match. Muted topics and hidden words are removed.
 * Items marked not interested move to the end so the choice can be undone.
 */
export function rankForYou(items: ContentItem[], signals: FeedSignals, mood: Mood | null, seed?: number): ContentItem[] {
  const pool = items.filter((item) => item.kind !== 'story' && matchesMood(item, mood) && !isFilteredOut(item, signals))
  const taste = buildTaste(items, signals)
  const resolvedSeed = (seed ?? getSessionSeed()) ^ hashString(mood ?? 'all')
  const followedSet = new Set(signals.followedAuthors)
  const followedTagSet = new Set(signals.followedTags ?? [])
  const ownSet = new Set(signals.ownIds)
  const hiddenSet = new Set(signals.notInterested)
  const savedSet = new Set(signals.savedIds)
  const likedSet = new Set(signals.likedIds)
  const commentedSet = new Set(signals.commentedIds)
  const watched = new Map(signals.watchProgress.map((entry) => [entry.contentId, entry]))
  const seenSet = new Set(signals.seen)
  const now = Date.now()

  const score = (item: ContentItem): number => {
    if (ownSet.has(item.id)) return 100
    let total = 0
    if (followedSet.has(item.authorId)) total += 6
    if (followedTagSet.size > 0 && item.hashtags.some((tag) => followedTagSet.has(tag))) total += 3.5
    total += Math.max(-8, Math.min(4, taste.topics.get(item.topic ?? '') ?? 0)) * 1.4
    total += Math.max(-6, Math.min(4, taste.authors.get(item.authorId) ?? 0)) * 1.6
    if (likedSet.has(item.id)) total += 5
    if (savedSet.has(item.id)) total += 4
    if (commentedSet.has(item.id)) total += 4
    const progress = watched.get(item.id)
    if (progress) {
      const ratio = progress.durationSec > 0 ? progress.positionSec / progress.durationSec : 0
      if (progress.completed || ratio >= 0.85) total += 3
      else if (!progress.completed && progress.durationSec > 0 && ratio < 0.2) total -= 4
      else if (progress.positionSec > 0) total += 0.5
    }
    if (seenSet.has(item.id)) total -= 2
    const ageDays = Math.max(0, (now - new Date(item.createdAt).getTime()) / 86400000)
    total += 3 * Math.exp(-ageDays / 12)
    total += Math.min(1.5, Math.log10(seedViewCount(item.id)) / 4)
    // Small stable jitter per item and session, so a refresh keeps the same order.
    total += ((hashString(`${resolvedSeed}:${item.id}`) % 1000) / 1000) * 0.6
    return total
  }

  const visible = pool.filter((item) => !hiddenSet.has(item.id)).map((item) => ({ item, score: score(item) }))
  visible.sort((a, b) => b.score - a.score || b.item.createdAt.localeCompare(a.item.createdAt))
  const hidden = pool.filter((item) => hiddenSet.has(item.id)).map((item) => ({ item, score: score(item) }))
  hidden.sort((a, b) => b.score - a.score)
  return [...visible, ...hidden].map((entry) => entry.item)
}

/** The strongest positive reason this item is in For You, as one plain line. */
export function whySeeing(
  item: ContentItem,
  signals: FeedSignals,
  all: ContentItem[],
  authorLabel?: string,
  moodLabel?: string | null,
): string {
  if (signals.ownIds.includes(item.id)) return 'This is your own post.'
  const author = authorLabel ?? 'this person'
  if (signals.followedAuthors.includes(item.authorId)) return `Because you follow ${author}.`
  const taste = buildTaste(all, signals)
  const topicScore = item.topic ? (taste.topics.get(item.topic) ?? 0) : 0
  const authorScore = taste.authors.get(item.authorId) ?? 0
  if (item.topic && topicScore > 0.5) return `Because you liked, saved or watched other ${item.topic} posts.`
  if (authorScore > 0.5) return `Because you often like or watch ${author}.`
  if (signals.likedIds.includes(item.id)) return 'Because you liked this before.'
  if (signals.savedIds.includes(item.id)) return 'Because you saved this.'
  if (moodLabel) return `Because it matches the ${moodLabel} mood you picked.`
  const ageDays = (Date.now() - new Date(item.createdAt).getTime()) / 86400000
  if (ageDays < 7) return 'Because it is new this week and you have not seen it yet.'
  return 'It is popular on Vela right now and you have not seen it yet.'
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
