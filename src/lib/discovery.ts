import type { ContentItem, ContentShape, Mood, Sound, User } from '../types/models'
import type { AppState } from '../types/store'
import { SOUNDS_BY_ID } from '../data/seed/sounds'
import { formatCount, formatDate, relativeTime } from './format'
import { hashString, isFilteredOut, rankForYou, seedLikeCount, seedViewCount, type FeedSignals } from './rank'
import { hasShape } from './shapes'

/**
 * Search and discovery helpers: one pure module over local data.
 * Nothing here calls the network. Every number is computed from the seed data plus this
 * device's own likes, saves, views, watch history and uploads.
 */

// ---------------------------------------------------------------------------
// Words, typos and vocabulary
// ---------------------------------------------------------------------------

const STOP_WORDS = new Set([
  'the', 'and', 'for', 'with', 'that', 'this', 'from', 'your', 'you', 'are', 'was', 'were', 'have', 'has',
  'but', 'not', 'all', 'can', 'just', 'into', 'out', 'about', 'how', 'what', 'when', 'where', 'who', 'why',
  'its', 'it', 'of', 'to', 'in', 'on', 'at', 'is', 'be', 'my', 'me', 'we', 'our', 'so', 'up', 'one', 'day',
  'today', 'first', 'more', 'some', 'than', 'then', 'them', 'they', 'their', 'there', 'here', 'will', 'been',
  'after', 'before', 'over', 'under', 'very', 'too', 'own', 'off', 'get', 'got', 'did', 'does', 'doing',
])

/** Lowercase words of a query. "#Coffee" and "@maya.chen" both become plain words. */
export function queryWords(raw: string): string[] {
  return raw
    .toLowerCase()
    .replace(/[#@]+/g, ' ')
    .split(/[^\p{L}\p{N}_]+/u)
    .map((word) => word.replace(/^_+|_+$/g, ''))
    .filter(Boolean)
}

/** Plain words of a text (caption, name and so on), lowercased. */
function textWords(text: string | null | undefined): string[] {
  if (!text) return []
  return text
    .toLowerCase()
    .split(/[^\p{L}\p{N}_]+/u)
    .map((word) => word.replace(/^_+|_+$/g, ''))
    .filter(Boolean)
}

/** Typo rule: words of 5 to 7 letters allow 1 edit, words of 8 or more allow 2 edits. */
export function maxEditsFor(word: string): number {
  if (word.length >= 8) return 2
  if (word.length >= 5) return 1
  return 0
}

/** Levenshtein distance (insert, delete, replace), with an early exit above `limit`. */
export function editDistance(a: string, b: string, limit = 3): number {
  if (a === b) return 0
  if (Math.abs(a.length - b.length) > limit) return limit + 1
  const previous = new Array<number>(b.length + 1)
  const current = new Array<number>(b.length + 1)
  for (let j = 0; j <= b.length; j += 1) previous[j] = j
  for (let i = 1; i <= a.length; i += 1) {
    current[0] = i
    let rowMin = i
    for (let j = 1; j <= b.length; j += 1) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1
      const value = Math.min((previous[j] ?? 0) + 1, (current[j - 1] ?? 0) + 1, (previous[j - 1] ?? 0) + cost)
      current[j] = value
      if (value < rowMin) rowMin = value
    }
    if (rowMin > limit) return limit + 1
    for (let j = 0; j <= b.length; j += 1) previous[j] = current[j] ?? 0
  }
  return previous[b.length] ?? limit + 1
}

export interface DiscoveryContext {
  items: ContentItem[]
  users: User[]
  sounds: Sound[]
  state: AppState
  signals: FeedSignals
}

/** Every word a person could plausibly type: tags, topics, sounds, handles, names and captions. */
export function buildVocabulary(items: ContentItem[], users: User[], sounds: Sound[]): string[] {
  const words = new Set<string>()
  const add = (value: string) => {
    if (value.length >= 2) words.add(value)
  }
  for (const item of items) {
    if (item.kind === 'story') continue
    for (const tag of item.hashtags) add(tag.toLowerCase())
    if (item.topic) add(item.topic.toLowerCase())
    for (const word of textWords(item.caption)) if (word.length >= 3 && !STOP_WORDS.has(word)) add(word)
    for (const word of textWords(item.title)) if (word.length >= 3 && !STOP_WORDS.has(word)) add(word)
  }
  for (const user of users) {
    add(user.handle.toLowerCase())
    for (const word of textWords(user.name)) add(word)
  }
  for (const sound of sounds) {
    for (const word of textWords(sound.title)) if (word.length >= 3) add(word)
    for (const word of textWords(sound.artist)) add(word)
  }
  return Array.from(words).sort()
}

/** Top caption words for the "post text" suggestions, most used first. */
export function keywordCounts(items: ContentItem[], users: User[]): Array<{ word: string; count: number }> {
  const counts = new Map<string, number>()
  for (const item of items) {
    if (item.kind === 'story') continue
    const seen = new Set<string>()
    for (const word of textWords(item.caption)) {
      if (word.length < 3 || STOP_WORDS.has(word) || seen.has(word)) continue
      seen.add(word)
      counts.set(word, (counts.get(word) ?? 0) + 1)
    }
    if (item.topic) {
      const topic = item.topic.toLowerCase()
      counts.set(topic, (counts.get(topic) ?? 0) + 1)
    }
  }
  for (const user of users) {
    for (const word of textWords(user.name)) {
      if (word.length >= 3 && !STOP_WORDS.has(word)) counts.set(word, (counts.get(word) ?? 0) + 1)
    }
  }
  return Array.from(counts.entries())
    .map(([word, count]) => ({ word, count }))
    .sort((a, b) => b.count - a.count || a.word.localeCompare(b.word))
}

export interface ResolvedQuery {
  /** Exactly what was typed, trimmed. */
  typed: string
  /** What results are searched for: the typed words, or the corrected ones. */
  effective: string
  /** True when at least one word was replaced. */
  corrected: boolean
  /** Words of the typed text. */
  rawWords: string[]
  /** Words of the effective text. */
  words: string[]
}

function directHit(token: string, vocab: string[]): boolean {
  for (const word of vocab) {
    if (word === token || word.startsWith(token) || word.includes(token)) return true
  }
  return false
}

function closestWord(token: string, vocab: string[]): string | null {
  const allowed = maxEditsFor(token)
  if (allowed === 0) return null
  let best: { word: string; distance: number } | null = null
  for (const word of vocab) {
    if (Math.abs(word.length - token.length) > allowed) continue
    // A word that starts with the typed text is not a typo.
    if (word.startsWith(token)) return null
    const distance = editDistance(token, word, allowed)
    if (distance > allowed) continue
    if (!best || distance < best.distance || (distance === best.distance && (Math.abs(word.length - token.length) < Math.abs(best.word.length - token.length) || (Math.abs(word.length - token.length) === Math.abs(best.word.length - token.length) && word.localeCompare(best.word) < 0)))) {
      best = { word, distance }
    }
  }
  return best?.word ?? null
}

/**
 * Resolve what a query searches for. Words that hit the vocabulary stay as typed. Words of 5+
 * letters with no direct hit are corrected when a vocabulary word is within the edit limit.
 * `bypassTypo` is the "Search instead for …" path: the typed words are used as they are.
 */
export function resolveQuery(raw: string, vocab: string[], bypassTypo = false): ResolvedQuery {
  const typed = raw.trim()
  const rawWords = queryWords(typed)
  if (bypassTypo || rawWords.length === 0) {
    return { typed, effective: rawWords.join(' '), corrected: false, rawWords, words: rawWords }
  }
  let corrected = false
  const words = rawWords.map((token) => {
    if (token.length < 5 || directHit(token, vocab)) return token
    const fix = closestWord(token, vocab)
    if (!fix) return token
    corrected = true
    return fix
  })
  return { typed, effective: words.join(' '), corrected, rawWords, words }
}

// ---------------------------------------------------------------------------
// Content signals, scoring, sorting and filters
// ---------------------------------------------------------------------------

export interface ItemStats {
  likes: number
  saves: number
  views: number
  watchSec: number
}

/** Real local numbers per item: demo base counts plus this device's actions and watch time. */
export function getItemStats(items: ContentItem[], state: AppState): Map<string, ItemStats> {
  const liked = new Set(state.likes.map((like) => like.contentId))
  const saved = new Map<string, number>()
  for (const save of state.saves) saved.set(save.contentId, (saved.get(save.contentId) ?? 0) + 1)
  const watched = new Map<string, number>()
  for (const session of state.watchSessions) watched.set(session.contentId, (watched.get(session.contentId) ?? 0) + session.seconds)
  const stats = new Map<string, ItemStats>()
  for (const item of items) {
    stats.set(item.id, {
      likes: seedLikeCount(item.id) + (liked.has(item.id) ? 1 : 0),
      saves: saved.get(item.id) ?? 0,
      views: seedViewCount(item.id) + (state.views[item.id] ?? 0),
      watchSec: watched.get(item.id) ?? 0,
    })
  }
  return stats
}

export type SearchSort = 'relevance' | 'newest' | 'liked' | 'viewed'
export type ShapeFilter = 'all' | 'video' | 'photo' | 'short'
export type LengthFilter = 'any' | 'under1' | 'oneToThree' | 'over3'
export type WatchedFilter = 'any' | 'watched' | 'unwatched'

export interface SearchFilters {
  shape: ShapeFilter
  following: boolean
  watched: WatchedFilter
  length: LengthFilter
  week: boolean
}

export const DEFAULT_FILTERS: SearchFilters = { shape: 'all', following: false, watched: 'any', length: 'any', week: false }

export interface RankedItem {
  item: ContentItem
  /** Text match score: field weights plus a coverage bonus when every word matched. */
  match: number
  /** Match + engagement, engagement, recency and taste signals. Relevance sort uses this. */
  score: number
  stats: ItemStats
  /** Fields that matched, for "why" hints: tag, handle, name, topic, sound, title, caption. */
  fields: string[]
}

function scoreField(field: string | null | undefined, word: string): number {
  if (!field || !word) return 0
  const lower = field.toLowerCase()
  if (lower === word) return 3
  if (lower.startsWith(word)) return 2.4
  // Word start inside the field.
  for (const part of textWords(lower)) if (part === word) return 2
  for (const part of textWords(lower)) if (part.startsWith(word)) return 1.6
  if (lower.includes(word)) return 1
  if (maxEditsFor(word) > 0) {
    for (const part of textWords(lower)) {
      if (Math.abs(part.length - word.length) > maxEditsFor(word)) continue
      if (part.startsWith(word)) return 1.6
      if (editDistance(word, part, maxEditsFor(word)) <= maxEditsFor(word)) return 0.6
    }
  }
  return 0
}

/** How well one word matches one item, with field weights so exact tag and handle hits win. */
function wordMatch(item: ContentItem, author: User | undefined, sound: Sound | undefined, word: string): { value: number; field: string | null } {
  let best = { value: 0, field: null as string | null }
  const consider = (value: number, field: string) => {
    if (value > best.value) best = { value, field }
  }
  // Tag: exact 26, prefix 23, word/substring/fuzzy from scoreField x 8 (max 24, 19.2, 12, 8, 4.8).
  for (const tag of item.hashtags) {
    const raw = scoreField(tag, word)
    if (raw <= 0) continue
    consider(raw >= 3 ? 26 : raw >= 2.4 ? 23 : raw * 7, 'tag')
  }
  // Handle: exact 26, prefix 23. Name: exact 20, prefix 17.
  if (author) {
    const handle = scoreField(author.handle, word)
    if (handle >= 3) consider(26, 'handle')
    else if (handle >= 2.4) consider(23, 'handle')
    else if (handle >= 1) consider(handle * 6, 'handle')
    const name = scoreField(author.name, word)
    if (name >= 3) consider(20, 'name')
    else if (name >= 2.4) consider(17, 'name')
    else if (name > 0) consider(name * 5, 'name')
  }
  const topic = scoreField(item.topic, word)
  if (topic >= 3) consider(12, 'topic')
  else if (topic >= 2.4) consider(9, 'topic')
  else if (topic > 0) consider(topic * 3, 'topic')
  const title = scoreField(item.title, word)
  if (title >= 3) consider(10, 'title')
  else if (title >= 2.4) consider(8, 'title')
  else if (title > 0) consider(title * 3.5, 'title')
  const caption = scoreField(item.caption, word)
  if (caption >= 3) consider(10, 'caption')
  else if (caption >= 2.4) consider(8, 'caption')
  else if (caption >= 1) consider(caption * 3.5, 'caption')
  else if (caption > 0) consider(caption * 4, 'caption')
  if (sound) {
    const titleScore = Math.max(scoreField(sound.title, word), scoreField(sound.artist, word))
    if (titleScore >= 3) consider(10, 'sound')
    else if (titleScore >= 2.4) consider(8, 'sound')
    else if (titleScore > 0) consider(titleScore * 3, 'sound')
  }
  return best
}

/**
 * Rank every non-story item against a resolved query.
 * Order of weight: text match (exact/prefix tag or handle highest, then name, topic, sound, title,
 * caption word, loose body text, then typo hits), coverage of all words, then likes, saves, views,
 * watch time from history, recency and a small taste boost for followed people and tags.
 */
export function rankSearch(items: ContentItem[], resolved: ResolvedQuery, ctx: { users: User[]; state: AppState; stats: Map<string, ItemStats> }): RankedItem[] {
  const words = resolved.words
  if (words.length === 0) return []
  const usersById = new Map(ctx.users.map((user) => [user.id, user]))
  const followedAuthors = new Set(ctx.state.follows.filter((follow) => follow.userId === ctx.state.sessionUserId).map((follow) => follow.targetId))
  const followedTags = new Set(ctx.state.followedTags)
  const now = Date.now()
  const ranked: RankedItem[] = []
  for (const item of items) {
    if (item.kind === 'story') continue
    const author = usersById.get(item.authorId)
    const sound = item.soundId ? SOUNDS_BY_ID[item.soundId] : undefined
    let sum = 0
    let matched = 0
    const fields = new Set<string>()
    for (const word of words) {
      const hit = wordMatch(item, author, sound, word)
      if (hit.value > 0) {
        matched += 1
        sum += hit.value
        if (hit.field) fields.add(hit.field)
      }
    }
    if (matched === 0) continue
    const match = sum + (matched === words.length ? 10 : (matched / words.length) * 4)
    const stats = ctx.stats.get(item.id) ?? { likes: seedLikeCount(item.id), saves: 0, views: seedViewCount(item.id), watchSec: 0 }
    const ageDays = Math.max(0, (now - new Date(item.createdAt).getTime()) / 86400000)
    const engagement =
      1.5 * Math.log10(1 + stats.likes) +
      1.0 * Math.log10(1 + stats.saves) +
      1.2 * Math.log10(1 + stats.views / 100) +
      0.4 * Math.log10(1 + stats.watchSec) +
      2 * Math.exp(-ageDays / 21) +
      (followedAuthors.has(item.authorId) ? 0.8 : 0) +
      (item.hashtags.some((tag) => followedTags.has(tag)) ? 0.8 : 0)
    ranked.push({ item, match, score: match + engagement, stats, fields: Array.from(fields) })
  }
  return ranked
}

/** Sort a ranked list: relevance, newest, most liked or most viewed. */
export function sortRanked(list: RankedItem[], sort: SearchSort): RankedItem[] {
  const copy = [...list]
  if (sort === 'newest') return copy.sort((a, b) => b.item.createdAt.localeCompare(a.item.createdAt) || b.score - a.score)
  if (sort === 'liked') return copy.sort((a, b) => b.stats.likes - a.stats.likes || b.item.createdAt.localeCompare(a.item.createdAt))
  if (sort === 'viewed') return copy.sort((a, b) => b.stats.views - a.stats.views || b.item.createdAt.localeCompare(a.item.createdAt))
  return copy.sort((a, b) => b.score - a.score || b.match - a.match || b.item.createdAt.localeCompare(a.item.createdAt))
}

/** Newest local day used as "now" for "this week" style windows. */
export function dayStart(timestamp: number): number {
  const date = new Date(timestamp)
  date.setHours(0, 0, 0, 0)
  return date.getTime()
}

export function addDays(timestamp: number, days: number): number {
  const date = new Date(timestamp)
  date.setDate(date.getDate() + days)
  return date.getTime()
}

/** The discovery clock: the newest post on this device. Seed posts end on 20 Dec 2026. */
export function discoveryAnchor(items: ContentItem[]): number {
  let newest = 0
  for (const item of items) {
    if (item.kind === 'story') continue
    const time = new Date(item.createdAt).getTime()
    if (Number.isFinite(time) && time > newest) newest = time
  }
  return newest > 0 ? newest : Date.now()
}

/** Apply the filter chips to ranked results. */
export function applyFilters(ranked: RankedItem[], filters: SearchFilters, state: AppState, anchor: number): RankedItem[] {
  const followed = new Set(state.follows.filter((follow) => follow.userId === state.sessionUserId).map((follow) => follow.targetId))
  const watched = new Set(state.watchProgress.filter((entry) => entry.completed || entry.positionSec > 0).map((entry) => entry.contentId))
  const weekStart = addDays(dayStart(anchor), -6)
  const weekEnd = addDays(dayStart(anchor), 1)
  return ranked.filter(({ item }) => {
    if (filters.shape !== 'all') {
      const shape: ContentShape = filters.shape === 'photo' ? 'post' : filters.shape
      if (!hasShape(item, shape)) return false
    }
    if (filters.following && !followed.has(item.authorId)) return false
    if (filters.watched === 'watched' && !watched.has(item.id)) return false
    if (filters.watched === 'unwatched' && watched.has(item.id)) return false
    if (filters.length !== 'any') {
      const seconds = item.durationSec
      if (seconds === null || seconds <= 0) return false
      if (filters.length === 'under1' && !(seconds < 60)) return false
      if (filters.length === 'oneToThree' && !(seconds >= 60 && seconds <= 180)) return false
      if (filters.length === 'over3' && !(seconds > 180)) return false
    }
    if (filters.week) {
      const time = new Date(item.createdAt).getTime()
      if (!(time >= weekStart && time < weekEnd)) return false
    }
    return true
  })
}

export interface PersonHit {
  user: User
  /** Top 3 recent works, newest first. */
  works: ContentItem[]
  score: number
}

function worksBy(items: ContentItem[], authorId: string, count = 3): ContentItem[] {
  return items
    .filter((item) => item.authorId === authorId && item.kind !== 'story')
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
    .slice(0, count)
}

/** People results: @handle and name, exact and prefix first, typo hits after. Every word must hit. */
export function rankPeople(users: User[], resolved: ResolvedQuery, items: ContentItem[]): PersonHit[] {
  const words = resolved.words
  if (words.length === 0) return []
  const hits: PersonHit[] = []
  for (const user of users) {
    let sum = 0
    let matched = 0
    for (const word of words) {
      const best = Math.max(scoreField(user.handle, word) * 4, scoreField(user.name, word) * 3.5)
      if (best > 0) {
        matched += 1
        sum += best
      }
    }
    if (matched === 0 || matched < words.length) continue
    hits.push({ user, works: worksBy(items, user.id), score: sum + 0.5 * Math.log10(1 + user.followerCount) })
  }
  return hits.sort((a, b) => b.score - a.score || a.user.handle.localeCompare(b.user.handle))
}

export interface TagHit {
  tag: string
  count: number
  score: number
  /** Up to 6 top posts for the tag, most viewed first. */
  top: ContentItem[]
}

/** Hashtag results: exact tag first, then prefix, then typo hits, each with its top posts. */
export function rankTags(tagCounts: Array<{ tag: string; count: number }>, resolved: ResolvedQuery, items: ContentItem[], state: AppState): TagHit[] {
  const words = resolved.words
  if (words.length === 0) return []
  const hits: TagHit[] = []
  for (const entry of tagCounts) {
    let sum = 0
    let matched = 0
    for (const word of words) {
      const value = scoreField(entry.tag, word)
      if (value > 0) {
        matched += 1
        sum += value
      }
    }
    if (matched === 0) continue
    const top = items
      .filter((item) => item.kind !== 'story' && item.hashtags.includes(entry.tag))
      .map((item) => ({ item, views: seedViewCount(item.id) + (state.views[item.id] ?? 0) }))
      .sort((a, b) => b.views - a.views || b.item.createdAt.localeCompare(a.item.createdAt))
      .slice(0, 6)
      .map((entryItem) => entryItem.item)
    hits.push({ tag: entry.tag, count: entry.count, top, score: sum * 6 + (matched / words.length) * 4 + 0.5 * Math.log10(1 + entry.count) })
  }
  return hits.sort((a, b) => b.score - a.score || a.tag.localeCompare(b.tag))
}

export interface SoundHit {
  sound: Sound
  /** Posts on this device that use the sound. */
  localUses: number
  score: number
}

/** Sound results: title and artist, exact and prefix first. */
export function rankSounds(sounds: Sound[], resolved: ResolvedQuery, items: ContentItem[]): SoundHit[] {
  const words = resolved.words
  if (words.length === 0) return []
  const hits: SoundHit[] = []
  for (const sound of sounds) {
    let sum = 0
    let matched = 0
    for (const word of words) {
      const best = Math.max(scoreField(sound.title, word), scoreField(sound.artist, word) * 0.9)
      if (best > 0) {
        matched += 1
        sum += best
      }
    }
    if (matched === 0) continue
    const localUses = items.filter((item) => item.kind !== 'story' && item.soundId === sound.id).length
    hits.push({ sound, localUses, score: sum * 6 + (matched / words.length) * 4 })
  }
  return hits.sort((a, b) => b.score - a.score || a.sound.title.localeCompare(b.sound.title))
}

// ---------------------------------------------------------------------------
// Typeahead suggestions
// ---------------------------------------------------------------------------

export interface Suggestion {
  kind: 'person' | 'tag' | 'sound' | 'text'
  id: string
  label: string
  sub: string
  avatarUrl?: string
  /** Person suggestions open a profile; the rest send a search. */
  to?: string
  submit?: string
}

/**
 * Build at most 8 suggestions while typing: people (@handle and name), hashtags, sounds and
 * post text words. Exact and prefix hits come first, then one- or two-edit typo hits.
 */
export function buildSuggestions(
  raw: string,
  ctx: { items: ContentItem[]; users: User[]; sounds: Sound[]; tagCounts: Array<{ tag: string; count: number }>; keywords: Array<{ word: string; count: number }> },
): Suggestion[] {
  const token = queryWords(raw).join(' ')
  if (!token) return []
  const joined = queryWords(raw).join('')
  const scored: Array<{ score: number; order: number; value: Suggestion }> = []
  let order = 0
  const push = (score: number, value: Suggestion) => {
    if (score <= 0) return
    scored.push({ score, order: order++, value })
  }
  const wordScore = (text: string, boost: number): number => {
    const lower = text.toLowerCase()
    if (lower === token || lower === joined) return 30 * boost
    if (lower.startsWith(token) || lower.startsWith(joined)) return 22 * boost
    let best = 0
    for (const part of textWords(lower)) {
      if (part === token) best = Math.max(best, 18 * boost)
      else if (part.startsWith(token)) best = Math.max(best, 14 * boost)
      else if (part.includes(token)) best = Math.max(best, 8 * boost)
      else if (maxEditsFor(token) > 0 && Math.abs(part.length - token.length) <= maxEditsFor(token) && editDistance(token, part, maxEditsFor(token)) <= maxEditsFor(token)) {
        best = Math.max(best, 9 * boost)
      }
    }
    return best
  }
  // People: handle and name.
  for (const user of ctx.users) {
    const handle = wordScore(user.handle, 1.15)
    const name = wordScore(user.name, 1)
    const score = Math.max(handle, name)
    if (score <= 0) continue
    push(score, { kind: 'person', id: user.id, label: `@${user.handle}`, sub: `${user.name} · Person`, avatarUrl: user.avatarUrl, to: `/@${user.handle}` })
  }
  // Hashtags.
  const tagWords = new Set<string>()
  for (const entry of ctx.tagCounts) {
    const score = wordScore(entry.tag, 1.1)
    if (score <= 0) continue
    tagWords.add(entry.tag.toLowerCase())
    push(score, { kind: 'tag', id: `tag:${entry.tag}`, label: `#${entry.tag}`, sub: `Hashtag · ${entry.count} ${entry.count === 1 ? 'post' : 'posts'}`, submit: `#${entry.tag}` })
  }
  // Sounds.
  const soundWords = new Set<string>()
  for (const sound of ctx.sounds) {
    const score = Math.max(wordScore(sound.title, 1), wordScore(sound.artist, 0.9))
    if (score <= 0) continue
    for (const word of textWords(sound.title)) soundWords.add(word)
    push(score, { kind: 'sound', id: `sound:${sound.id}`, label: sound.title, sub: `Sound · ${sound.artist}`, submit: sound.title })
  }
  // Post text: top caption words and topics that start with or are near the typed text.
  // A word already offered as a hashtag or a sound is not repeated as plain post text.
  for (const entry of ctx.keywords) {
    if (entry.word.includes(' ') || tagWords.has(entry.word) || soundWords.has(entry.word)) continue
    const score = wordScore(entry.word, 0.92)
    if (score <= 0) continue
    push(score, { kind: 'text', id: `text:${entry.word}`, label: entry.word, sub: 'Post text', submit: entry.word })
  }
  scored.sort((a, b) => b.score - a.score || a.order - b.order)
  const seen = new Set<string>()
  const result: Suggestion[] = []
  for (const entry of scored) {
    const key = `${entry.value.kind}:${entry.value.label.toLowerCase()}`
    if (seen.has(key)) continue
    seen.add(key)
    result.push(entry.value)
    if (result.length >= 8) break
  }
  return result
}

// ---------------------------------------------------------------------------
// Trending
// ---------------------------------------------------------------------------

export interface TrendEntry {
  id: string
  kind: 'tag' | 'sound' | 'user' | 'post'
  label: string
  sub: string
  /** One plain line that says why this entry is on the list, with the real numbers. */
  why: string
  views: number
  posts: number
  changePct: number | null
  to: string
  image?: string
  avatarUrl?: string
}

export interface TrendBoard {
  /** Local-day window, [start, end). */
  start: number
  end: number
  hashtags: TrendEntry[]
  sounds: TrendEntry[]
  creators: TrendEntry[]
  posts: TrendEntry[]
}

export interface TrendingData {
  anchor: number
  week: TrendBoard
  today: TrendBoard
  rising: TrendBoard
}

interface WindowItem {
  item: ContentItem
  views: number
  likes: number
}

function inWindow(item: ContentItem, start: number, end: number): boolean {
  const time = new Date(item.createdAt).getTime()
  return time >= start && time < end
}

function collect(items: ContentItem[], state: AppState, start: number, end: number): WindowItem[] {
  const list: WindowItem[] = []
  for (const item of items) {
    if (item.kind === 'story' || !inWindow(item, start, end)) continue
    const views = seedViewCount(item.id) + (state.views[item.id] ?? 0)
    const likes = seedLikeCount(item.id) + (state.likes.some((like) => like.contentId === item.id) ? 1 : 0)
    list.push({ item, views, likes })
  }
  return list
}

function changePct(current: number, previous: number): number | null {
  if (previous <= 0) return null
  return Math.round(((current - previous) / previous) * 100)
}

function changeText(pct: number | null, period: string): string {
  if (pct === null) return ''
  if (pct === 0) return ` · level with the ${period} before`
  return ` · ${pct > 0 ? 'up' : 'down'} ${Math.abs(pct)}% on the ${period} before`
}

/** Three topic chips for the empty search state: popular tags that are not the query itself. */
export function topicSuggestions(items: ContentItem[], state: AppState, exclude: string[], count = 3): string[] {
  const anchor = discoveryAnchor(items)
  const end = addDays(dayStart(anchor), 1)
  const start = addDays(end, -7)
  const current = collect(items, state, start, end)
  const banned = new Set(exclude.flatMap((entry) => queryWords(entry)))
  const totals = new Map<string, number>()
  for (const entry of current) {
    for (const tag of entry.item.hashtags) totals.set(tag, (totals.get(tag) ?? 0) + entry.views)
  }
  const ranked = Array.from(totals.entries())
    .filter(([tag]) => !banned.has(tag))
    .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
    .map(([tag]) => tag)
  const fallback = ['coffee', 'running', 'plants', 'music', 'travel', 'books'].filter((tag) => !banned.has(tag))
  return Array.from(new Set([...ranked, ...fallback])).slice(0, count)
}

interface BoardInputs {
  items: ContentItem[]
  state: AppState
  users: User[]
  anchor: number
  start: number
  end: number
  prevStart: number
  prevEnd: number
  period: string
  prevPeriod: string
  label: string
}

function buildBoard(input: BoardInputs, rising = false): TrendBoard {
  const { items, state, users, start, end, prevStart, prevEnd, period, prevPeriod, label } = input
  const current = collect(items, state, start, end)
  const previous = collect(items, state, prevStart, prevEnd)
  const usersById = new Map(users.map((user) => [user.id, user]))
  const board: TrendBoard = { start, end, hashtags: [], sounds: [], creators: [], posts: [] }

  // Hashtags.
  const tagPosts = new Map<string, number>()
  const tagViews = new Map<string, number>()
  const tagPrev = new Map<string, number>()
  for (const entry of current) {
    for (const tag of new Set(entry.item.hashtags)) {
      tagPosts.set(tag, (tagPosts.get(tag) ?? 0) + 1)
      tagViews.set(tag, (tagViews.get(tag) ?? 0) + entry.views)
    }
  }
  for (const entry of previous) {
    for (const tag of new Set(entry.item.hashtags)) tagPrev.set(tag, (tagPrev.get(tag) ?? 0) + entry.views)
  }
  const tagList: TrendEntry[] = Array.from(tagPosts.keys()).map((tag): TrendEntry => {
    const views = tagViews.get(tag) ?? 0
    const prevViews = tagPrev.get(tag) ?? 0
    const posts = tagPosts.get(tag) ?? 0
    const pct = changePct(views, prevViews)
    const why = rising
      ? pct !== null
        ? `${pct >= 0 ? 'Up' : 'Down'} ${Math.abs(pct)}% views vs the ${prevPeriod} before`
        : `New this ${label} · ${formatCount(views)} views`
      : `${posts} ${posts === 1 ? 'post' : 'posts'} ${period} · ${formatCount(views)} views${changeText(pct, prevPeriod)}`
    return { id: tag, kind: 'tag', label: `#${tag}`, sub: `${posts} ${posts === 1 ? 'post' : 'posts'}`, why, views, posts, changePct: pct, to: `/tag/${encodeURIComponent(tag)}`, image: tagThumb(current, tag) ?? undefined }
  })
  tagList.sort(rising ? byGrowth : byViews)
  board.hashtags = tagList.slice(0, 5).filter((entry) => (rising ? risingQualifies(entry) : true))

  // Sounds.
  const soundPosts = new Map<string, number>()
  const soundViews = new Map<string, number>()
  const soundPrev = new Map<string, number>()
  for (const entry of current) {
    if (!entry.item.soundId) continue
    soundPosts.set(entry.item.soundId, (soundPosts.get(entry.item.soundId) ?? 0) + 1)
    soundViews.set(entry.item.soundId, (soundViews.get(entry.item.soundId) ?? 0) + entry.views)
  }
  for (const entry of previous) {
    if (!entry.item.soundId) continue
    soundPrev.set(entry.item.soundId, (soundPrev.get(entry.item.soundId) ?? 0) + entry.views)
  }
  const soundList: TrendEntry[] = Array.from(soundPosts.keys()).flatMap((id): TrendEntry[] => {
    const sound = SOUNDS_BY_ID[id]
    if (!sound) return []
    const views = soundViews.get(id) ?? 0
    const prevViews = soundPrev.get(id) ?? 0
    const posts = soundPosts.get(id) ?? 0
    const pct = changePct(views, prevViews)
    const why = rising
      ? pct !== null
        ? `${pct >= 0 ? 'Up' : 'Down'} ${Math.abs(pct)}% views vs the ${prevPeriod} before`
        : `New this ${label} · ${formatCount(views)} views`
      : `${posts} ${posts === 1 ? 'post' : 'posts'} ${period} · ${formatCount(views)} views${changeText(pct, prevPeriod)}`
    return [{ id: sound.id, kind: 'sound', label: sound.title, sub: sound.artist, why, views, posts, changePct: pct, to: `/sound/${sound.id}`, image: sound.coverUrl }]
  })
  soundList.sort(rising ? byGrowth : byViews)
  board.sounds = soundList.slice(0, 5).filter((entry) => rising ? risingQualifies(entry) : true)

  // Creators.
  const creatorPosts = new Map<string, number>()
  const creatorViews = new Map<string, number>()
  const creatorPrev = new Map<string, number>()
  for (const entry of current) {
    creatorPosts.set(entry.item.authorId, (creatorPosts.get(entry.item.authorId) ?? 0) + 1)
    creatorViews.set(entry.item.authorId, (creatorViews.get(entry.item.authorId) ?? 0) + entry.views)
  }
  for (const entry of previous) {
    creatorPrev.set(entry.item.authorId, (creatorPrev.get(entry.item.authorId) ?? 0) + entry.views)
  }
  const creatorList: TrendEntry[] = Array.from(creatorPosts.keys()).flatMap((id): TrendEntry[] => {
    const user = usersById.get(id)
    if (!user) return []
    const views = creatorViews.get(id) ?? 0
    const prevViews = creatorPrev.get(id) ?? 0
    const posts = creatorPosts.get(id) ?? 0
    const pct = changePct(views, prevViews)
    const why = rising
      ? pct !== null
        ? `${pct >= 0 ? 'Up' : 'Down'} ${Math.abs(pct)}% views vs the ${prevPeriod} before`
        : `New this ${label} · ${formatCount(views)} views`
      : `${posts} ${posts === 1 ? 'post' : 'posts'} ${period} · ${formatCount(views)} views${changeText(pct, prevPeriod)}`
    return [{ id: user.id, kind: 'user', label: user.name, sub: `@${user.handle}`, why, views, posts, changePct: pct, to: `/@${user.handle}`, avatarUrl: user.avatarUrl }]
  })
  creatorList.sort(rising ? byGrowth : byViews)
  board.creators = creatorList.slice(0, 5).filter((entry) => rising ? risingQualifies(entry) : true)

  // Posts: the most viewed posts of the window. Rising posts are the newest posts with traction.
  const postWindow = rising
    ? current.filter((entry) => new Date(entry.item.createdAt).getTime() >= addDays(end, -3))
    : current
  board.posts = postWindow
    .slice()
    .sort((a, b) => b.views - a.views || b.likes - a.likes)
    .slice(0, 5)
    .map((entry): TrendEntry => {
      const author = usersById.get(entry.item.authorId)
      const age = relativeTime(entry.item.createdAt, input.anchor)
      const when = age === 'Just now' ? 'posted just now' : `posted ${age} ago`
      const why = rising
        ? `Posted ${formatDate(entry.item.createdAt)} · ${formatCount(entry.views)} views · ${formatCount(entry.likes)} likes so far`
        : `${formatCount(entry.views)} views · ${formatCount(entry.likes)} likes · ${when}`
      return {
        id: entry.item.id,
        kind: 'post',
        label: entry.item.title ?? entry.item.caption,
        sub: author ? `${author.name} · @${author.handle}` : 'Vela',
        why,
        views: entry.views,
        posts: 1,
        changePct: null,
        to: entry.item.kind === 'video' ? `/watch/${entry.item.id}` : entry.item.kind === 'short' ? `/shorts/${entry.item.id}` : `/p/${entry.item.id}`,
        image: entry.item.media[0]?.posterUrl ?? entry.item.media[0]?.url,
      }
    })

  return board
}

function byViews(a: TrendEntry, b: TrendEntry): number {
  return b.views - a.views || b.posts - a.posts || a.label.localeCompare(b.label)
}

function byGrowth(a: TrendEntry, b: TrendEntry): number {
  const growthA = a.changePct === null ? Number.POSITIVE_INFINITY : a.changePct
  const growthB = b.changePct === null ? Number.POSITIVE_INFINITY : b.changePct
  if (growthA !== growthB) return (growthB === Number.POSITIVE_INFINITY ? -1 : growthA === Number.POSITIVE_INFINITY ? 1 : growthB - growthA)
  return b.views - a.views || a.label.localeCompare(b.label)
}

/** Rising entries must actually be up on the period before, or brand new with posts. */
function risingQualifies(entry: TrendEntry): boolean {
  return entry.posts > 0 && (entry.changePct === null || entry.changePct >= 10)
}

function tagThumb(current: WindowItem[], tag: string): string | null {
  let best: WindowItem | null = null
  for (const entry of current) {
    if (!entry.item.hashtags.includes(tag)) continue
    if (!best || entry.views > best.views) best = entry
  }
  return best?.item.media[0]?.posterUrl ?? best?.item.media[0]?.url ?? null
}

/**
 * Build the three trending boards. The clock ends at the newest post on this device, so the
 * bundled demo posts (11 to 20 Dec 2026) still show a full week and a full day. Once you post,
 * the newest post is your own and the windows move with it.
 */
export function getTrending(items: ContentItem[], state: AppState, users: User[]): TrendingData {
  const anchor = discoveryAnchor(items)
  const todayStart = dayStart(anchor)
  const tomorrow = addDays(todayStart, 1)
  const yesterday = addDays(todayStart, -1)
  const weekStart = addDays(todayStart, -6)
  const prevWeekStart = addDays(todayStart, -13)
  const shared = { items, state, users, anchor }
  const week = buildBoard({ ...shared, start: weekStart, end: tomorrow, prevStart: prevWeekStart, prevEnd: weekStart, period: 'this week', prevPeriod: '7 days', label: 'week' })
  const today = buildBoard({ ...shared, start: todayStart, end: tomorrow, prevStart: yesterday, prevEnd: todayStart, period: 'today', prevPeriod: 'day', label: 'day' })
  const rising = buildBoard({ ...shared, start: weekStart, end: tomorrow, prevStart: prevWeekStart, prevEnd: weekStart, period: 'this week', prevPeriod: '7 days', label: 'week' }, true)
  return { anchor, week, today, rising }
}

// ---------------------------------------------------------------------------
// Explore, You might like
// ---------------------------------------------------------------------------

export type ExploreTopic = { kind: 'foryou' } | { kind: 'trending' } | { kind: 'mood'; mood: Mood } | { kind: 'tag'; tag: string }

/** Stable per-item trending heat for Explore's Trending chip. */
export function heatScore(item: ContentItem, state: AppState, anchor: number): number {
  const views = seedViewCount(item.id) + (state.views[item.id] ?? 0)
  const likes = seedLikeCount(item.id) + (state.likes.some((like) => like.contentId === item.id) ? 1 : 0)
  const ageDays = Math.max(0, (anchor - new Date(item.createdAt).getTime()) / 86400000)
  return views * (1 + 2 * Math.exp(-ageDays / 10)) + likes * 250
}

/** Explore grid order for the picked chip: For you (taste), Trending (heat), a mood or a tag. */
export function exploreFeed(items: ContentItem[], state: AppState, signals: FeedSignals, topic: ExploreTopic): ContentItem[] {
  const anchor = discoveryAnchor(items)
  const base = items.filter((item) => item.kind !== 'story' && !state.notInterested.includes(item.id) && !isFilteredOut(item, signals))
  if (topic.kind === 'tag') {
    const tag = topic.tag.toLowerCase()
    return rankForYou(base.filter((item) => item.hashtags.includes(tag)), signals, null)
  }
  if (topic.kind === 'mood') {
    return rankForYou(base.filter((item) => item.mood.includes(topic.mood)), signals, topic.mood)
  }
  if (topic.kind === 'trending') {
    return base.slice().sort((a, b) => heatScore(b, state, anchor) - heatScore(a, state, anchor) || b.createdAt.localeCompare(a.createdAt))
  }
  return rankForYou(base, signals, null)
}

/** Tiny deterministic colour-free id helper for list keys (not security related). */
export function stableId(prefix: string, value: string): string {
  return `${prefix}_${hashString(value).toString(36)}`
}
