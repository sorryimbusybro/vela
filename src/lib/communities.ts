import { repository } from '../data/repository'
import type { Community, ContentItem } from '../types/models'
import type { AppState } from '../types/store'

/** Field caps from the piece 28 brief. The store enforces them too. */
export const COMMUNITY_NAME_MAX = 40
export const COMMUNITY_DESCRIPTION_MAX = 500
export const COMMUNITY_RULE_MAX = 200
export const COMMUNITY_RULES_MAX = 10
export const COMMUNITY_JOINED_MAX = 20

/** Topic labels offered when creating or editing a community. */
export const COMMUNITY_TOPICS = [
  'Coffee',
  'Cooking',
  'Photography',
  'Running',
  'Outdoors',
  'Books',
  'Music',
  'Plants',
  'Film',
  'Tech',
  'Study',
  'Comedy',
] as const

/** Community feed sort. Pinned posts stay first in both orders. */
export type CommunitySort = 'new' | 'top'

/** Cover choices: the bundled Pexels photos, picked by name. */
export const COMMUNITY_COVERS: Array<{ file: string; label: string }> = [
  { file: 'p01', label: 'Coffee' },
  { file: 'p07', label: 'Pasta' },
  { file: 'p11', label: 'Film camera' },
  { file: 'p31', label: 'Running' },
  { file: 'p32', label: 'Tents' },
  { file: 'p24', label: 'Books' },
  { file: 'p19', label: 'Vinyl' },
  { file: 'p14', label: 'Plants' },
]

export function slugifyCommunity(name: string): string {
  const base = name
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 32)
  return base || 'community'
}

export function uniqueCommunitySlug(name: string, existing: Community[], ignoreId?: string): string {
  const taken = new Set(existing.filter((entry) => entry.id !== ignoreId).map((entry) => entry.slug))
  const base = slugifyCommunity(name)
  if (!taken.has(base)) return base
  for (let index = 2; index < 100; index += 1) {
    const next = `${base}-${index}`
    if (!taken.has(next)) return next
  }
  return `${base}-${Date.now().toString(36)}`
}

/** Every community the local user joined, newest join first. */
export function joinedCommunityIds(state: AppState): string[] {
  return state.communityMemberships
    .filter((entry) => entry.userId === state.sessionUserId)
    .sort((a, b) => b.joinedAt.localeCompare(a.joinedAt))
    .map((entry) => entry.communityId)
}

/** True when the local user is the owner or a moderator, so settings and mod tools are allowed. */
export function canModerateCommunity(state: AppState, community: Community): boolean {
  const userId = state.sessionUserId
  return community.ownerId === userId || community.moderatorIds.includes(userId)
}

/** The 1 or 2 topics a person already follows or likes, used to suggest communities. */
export function tasteTopics(state: AppState): string[] {
  const topicForContent = (item: ContentItem | undefined): string[] => {
    if (!item) return []
    const out: string[] = []
    if (item.topic === 'Food') out.push('Cooking', 'Coffee')
    else if (item.topic === 'Travel') out.push('Outdoors')
    else if (item.topic === 'Sport') out.push('Running')
    else if (item.topic === 'Tech') out.push('Photography')
    else if (item.topic === 'Study') out.push('Books')
    else if (item.topic) out.push(item.topic)
    const tags = new Set(item.hashtags.map((tag) => tag.toLowerCase()))
    if (tags.has('coffee') || tags.has('pour-over')) out.push('Coffee')
    if (tags.has('plants') || tags.has('plant')) out.push('Plants')
    if (tags.has('filmphotography') || tags.has('film') || tags.has('camera')) out.push('Photography')
    if (tags.has('camping') || tags.has('hiking')) out.push('Outdoors')
    if (tags.has('running') || tags.has('track')) out.push('Running')
    if (tags.has('books') || tags.has('reading')) out.push('Books')
    if (tags.has('vinyl') || tags.has('guitar')) out.push('Music')
    if (tags.has('pasta') || tags.has('cooking') || tags.has('bread')) out.push('Cooking')
    return out
  }
  const byId = new Map(repository.getSeedContent().map((item) => [item.id, item]))
  const counts = new Map<string, number>()
  const add = (topics: string[]) => {
    for (const topic of topics) counts.set(topic, (counts.get(topic) ?? 0) + 1)
  }
  for (const tag of state.followedTags) {
    const lower = tag.toLowerCase()
    for (const item of repository.getSeedContent()) {
      if (item.hashtags.some((entry) => entry.toLowerCase() === lower)) add(topicForContent(item))
    }
  }
  for (const like of state.likes) add(topicForContent(byId.get(like.contentId) ?? state.communityPosts.find((item) => item.id === like.contentId)))
  for (const save of state.saves) add(topicForContent(byId.get(save.contentId) ?? state.communityPosts.find((item) => item.id === save.contentId)))
  for (const entry of state.watchProgress) {
    if (entry.completed || entry.positionSec >= 3) add(topicForContent(byId.get(entry.contentId)))
  }
  return [...counts.entries()].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0])).map(([topic]) => topic)
}

/**
 * Communities to suggest: topics the person follows or likes first, then any public community not
 * joined yet. Joined communities never appear here, and each community shows once.
 */
export function suggestedCommunities(state: AppState, limit = 3): Community[] {
  const joined = new Set(joinedCommunityIds(state))
  const taste = tasteTopics(state)
  const seen = new Set<string>()
  const scored = state.communities
    .filter((community) => !joined.has(community.id) && community.privacy === 'public')
    .map((community) => {
      const tasteIndex = taste.indexOf(community.topic)
      return { community, score: tasteIndex >= 0 ? 100 - tasteIndex : 0 }
    })
    .sort((a, b) => b.score - a.score || b.community.createdAt.localeCompare(a.community.createdAt))
  const out: Community[] = []
  for (const entry of scored) {
    if (seen.has(entry.community.id)) continue
    seen.add(entry.community.id)
    out.push(entry.community)
    if (out.length >= limit) break
  }
  return out
}

/** Search communities by name and topic (plus a light description match). */
export function searchCommunities(state: AppState, query: string, limit = 4): Community[] {
  const needle = query.trim().toLowerCase()
  if (!needle) return []
  const words = needle.split(/\s+/).filter(Boolean)
  return state.communities
    .map((community) => {
      const name = community.name.toLowerCase()
      const topic = community.topic.toLowerCase()
      let score = 0
      for (const word of words) {
        if (name.startsWith(word)) score += 6
        else if (name.includes(word)) score += 4
        if (topic === word) score += 5
        else if (topic.includes(word)) score += 3
        if (community.description.toLowerCase().includes(word)) score += 1
      }
      return { community, score }
    })
    .filter((entry) => entry.score > 0)
    .sort((a, b) => b.score - a.score || b.community.memberIds.length - a.community.memberIds.length)
    .slice(0, limit)
    .map((entry) => entry.community)
}

/** Member count is the real member list length. No seeded or invented big numbers. */
export function communityMemberCount(community: Community): number {
  return community.memberIds.length
}

/** Cover URL for one of the bundled photos, or null. */
export function coverUrlForFile(file: string | null): string | null {
  if (!file) return null
  const match = COMMUNITY_COVERS.find((entry) => entry.file === file)
  if (!match) return null
  return `${import.meta.env.BASE_URL}media/photos/${match.file}.jpg`
}

export function coverFileFromUrl(url: string | null): string | null {
  if (!url) return null
  const match = COMMUNITY_COVERS.find((entry) => url.endsWith(`/photos/${entry.file}.jpg`))
  return match ? match.file : null
}
