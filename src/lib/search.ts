import type { ContentItem, ContentShape, Sound, User } from '../types/models'
import { hasShape } from './shapes'

/** Case-insensitive search over content, people and tags. Pure functions over data. */

export interface TagCount {
  tag: string
  count: number
}

export interface ContentResults {
  videos: ContentItem[]
  shorts: ContentItem[]
  posts: ContentItem[]
}

export function normalizeQuery(raw: string): string {
  return raw.trim().toLowerCase().replace(/^[#@]+/, '')
}

/** 3 = prefix, 2 = word start, 1 = substring, 0 = no match. */
export function matchScore(text: string | null | undefined, query: string): number {
  if (!text) return 0
  const lower = text.toLowerCase()
  const index = lower.indexOf(query)
  if (index === -1) return 0
  if (index === 0) return 3
  const before = lower[index - 1] ?? ''
  return /[\s#@_\-.,/]/.test(before) ? 2 : 1
}

function newestFirst(a: ContentItem, b: ContentItem): number {
  return b.createdAt.localeCompare(a.createdAt)
}

export function searchContent(items: ContentItem[], rawQuery: string, users: User[] = []): ContentResults {
  const query = normalizeQuery(rawQuery)
  if (!query) return { videos: [], shorts: [], posts: [] }
  const usersById = new Map(users.map((user) => [user.id, user]))

  const scored = items
    .filter((item) => item.kind !== 'story')
    .map((item) => {
      const author = usersById.get(item.authorId)
      const score = Math.max(
        matchScore(item.title, query) * 2,
        matchScore(item.caption, query),
        matchScore(item.topic, query) * 2,
        matchScore(author?.name, query) * 2,
        matchScore(author?.handle, query) * 2,
        ...item.hashtags.map((tag) => matchScore(tag, query) * 2),
        ...item.caption
          .split(/\s+/)
          .filter((word) => word.startsWith('#'))
          .map((word) => matchScore(word.slice(1), query) * 2),
      )
      return { item, score }
    })
    .filter((entry) => entry.score > 0)
    .sort((a, b) => b.score - a.score || newestFirst(a.item, b.item))

  const pick = (shape: ContentShape) => scored.filter((entry) => hasShape(entry.item, shape)).map((entry) => entry.item)
  return { videos: pick('video'), shorts: pick('short'), posts: pick('post') }
}

export function searchPeople(users: User[], rawQuery: string): User[] {
  const query = normalizeQuery(rawQuery)
  if (!query) return []
  return users
    .map((user) => {
      const score = Math.max(
        matchScore(user.handle, query) * 3,
        matchScore(user.name, query) * 3,
        matchScore(user.bio, query),
      )
      return { user, score }
    })
    .filter((entry) => entry.score > 0)
    .sort((a, b) => b.score - a.score || a.user.name.localeCompare(b.user.name))
    .map((entry) => entry.user)
}

export function getTagCounts(items: ContentItem[]): TagCount[] {
  const counts = new Map<string, number>()
  for (const item of items) {
    if (item.kind === 'story') continue
    const seen = new Set<string>()
    for (const raw of item.hashtags.length > 0 ? item.hashtags : item.caption.match(/#[\p{L}\p{N}_]+/gu)?.map((tag) => tag.slice(1)) ?? []) {
      const tag = raw.toLowerCase().replace(/^#/, '')
      if (!tag || seen.has(tag)) continue
      seen.add(tag)
      counts.set(tag, (counts.get(tag) ?? 0) + 1)
    }
  }
  return Array.from(counts.entries())
    .map(([tag, count]) => ({ tag, count }))
    .sort((a, b) => b.count - a.count || a.tag.localeCompare(b.tag))
}

export function searchTags(tags: TagCount[], rawQuery: string): TagCount[] {
  const query = normalizeQuery(rawQuery)
  if (!query) return []
  return tags
    .map((entry) => ({ entry, score: matchScore(entry.tag, query) }))
    .filter(({ score }) => score > 0)
    .sort((a, b) => b.score - a.score || b.entry.count - a.entry.count || a.entry.tag.localeCompare(b.entry.tag))
    .map(({ entry }) => entry)
}

export function searchSounds(sounds: Sound[], rawQuery: string): Sound[] {
  const query = normalizeQuery(rawQuery)
  if (!query) return []
  return sounds
    .map((sound) => ({
      sound,
      score: Math.max(matchScore(sound.title, query) * 2, matchScore(sound.artist, query) * 2),
    }))
    .filter((entry) => entry.score > 0)
    .sort((a, b) => b.score - a.score || b.sound.usageCount - a.sound.usageCount || a.sound.title.localeCompare(b.sound.title))
    .map((entry) => entry.sound)
}
