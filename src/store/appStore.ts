import { useSyncExternalStore } from 'react'
import { repository } from '../data/repository'
import { ME_ID, SEED_COMMUNITIES, SEED_COMMUNITY_POSTS } from '../data/seed'
import { deleteLocalFile, getLocalFile, MISSING_MEDIA_URL } from '../lib/localMedia'
import { writeStoredState, readStoredState, clearStoredState, readStoredCommunityData } from '../lib/storage'
import { COMMUNITY_DESCRIPTION_MAX, COMMUNITY_JOINED_MAX, COMMUNITY_NAME_MAX, COMMUNITY_RULE_MAX, COMMUNITY_RULES_MAX, canModerateCommunity, joinedCommunityIds, uniqueCommunitySlug } from '../lib/communities'
import { tapHaptic } from '../lib/haptics'
import { dayKey } from '../lib/time'
import type { ChatMessageInput, ChatMessageKind, Collection, Community, CommunityMembership, CommunityPrivacy, CommunityRemoval, CommunityReport, CommunityRule, ContentItem, Draft, NotInterestedReason, Notification, NotificationType, Playlist, ProfileEdit, Save, Settings, TimeBudget } from '../types/models'
import { safeExternalUrl } from '../lib/links'
import { recordComment, recordFollow, recordLike, recordSave, recordShare } from '../lib/analytics'
import type { AppState } from '../types/store'

const DEFAULT_SETTINGS: Settings = {
  theme: 'system',
  autoplay: true,
  mutedByDefault: true,
  dataSaver: false,
  defaultFeedTab: 'mix',
  timeBudgetMin: 30,
  textScale: 'normal',
  reducedMotion: false,
  defaultSpeed: 1,
  volume: 0.8,
  privateAccount: false,
  commentsAudience: 'everyone',
  messagesAudience: 'everyone',
  showActivityStatus: true,
  notifyLikes: true,
  notifyComments: true,
  notifyFollows: true,
  notifyMessages: true,
  pauseAllNotifications: false,
  highContrast: false,
  captionsDefault: false,
  feedMode: 'foryou',
  mutedTopics: [],
  hiddenWords: [],
  historyPaused: false,
  quietHours: false,
  quietStart: '22:00',
  quietEnd: '07:00',
  timeZone: 'Asia/Kathmandu',
}

/** Author of a content item from local state or seed data, for analytics events. */
function authorOfContent(state: AppState, contentId: string): string {
  const item =
    state.uploads.find((entry) => entry.id === contentId) ??
    state.communityPosts.find((entry) => entry.id === contentId) ??
    repository.getSeedContentById(contentId)
  return item?.authorId ?? ''
}

function defaultTimeBudget(): TimeBudget {
  return { dailyMinutes: 30, bonusMinutes: 0, bonusDay: '' }
}

export function createDefaultState(): AppState {
  const now = new Date().toISOString()
  return {
    sessionUserId: ME_ID,
    settings: { ...DEFAULT_SETTINGS },
    follows: repository.getSeedFollows().map((follow) => ({
      userId: follow.userId,
      targetId: follow.targetId,
      notify: true,
      createdAt: now,
    })),
    likes: [],
    dislikes: [],
    saves: [],
    comments: [],
    commentLikes: [],
    uploads: [],
    watchProgress: [],
    watchSessions: [],
    notificationsRead: [],
    notifications: [],
    acceptedRequests: [],
    declinedRequests: [],
    recentSearches: [],
    followedTags: [],
    savedProfiles: [],
    profileEdits: null,
    timeBudget: defaultTimeBudget(),
    seen: [],
    playlists: [],
    collections: repository.getSystemCollections().map((collection) => ({ ...collection })),
    drafts: [],
    chatMessages: [],
    readChats: [],
    chatReactions: {},
    chatDeleted: [],
    notInterested: [],
    feedback: {},
    lessTopics: [],
    reportedContent: [],
    catchUpAt: null,
    views: {},
    reposts: [],
    pinnedComments: [],
    reportedComments: [],
    savedPlaylists: [],
    storyExpiry: {},
    storyViews: {},
    pollVotes: {},
    storyPollVotes: {},
    storyReminders: [],
    storyPromptReplies: {},
    trendingStripDismissed: false,
    youMightLikeHiddenUntil: null,
    communities: SEED_COMMUNITIES.map((community) => ({
      ...community,
      moderatorIds: [...community.moderatorIds],
      memberIds: [...community.memberIds],
      rules: community.rules.map((rule) => ({ ...rule })),
      pinnedPostIds: [...community.pinnedPostIds],
    })),
    // Start in one community so "Your communities" has something real to show on first load.
    communityMemberships: [
      { communityId: 'cm_slow_coffee', userId: ME_ID, joinedAt: '2026-12-01T10:00:00.000Z', notify: false, rulesAcceptedAt: null },
    ],
    communityPosts: [],
    communityRemovals: [],
    communityReports: [],
  }
}

/** Clean a rules list: trim, cap each rule at 200 characters, keep at most 10 non-empty rules. */
function sanitizeRules(rules: Array<{ id: string; text: string }>): CommunityRule[] {
  return rules
    .map((rule) => ({ id: rule.id, text: rule.text.trim().slice(0, COMMUNITY_RULE_MAX) }))
    .filter((rule) => rule.text.length > 0)
    .slice(0, COMMUNITY_RULES_MAX)
}

/** Rebuild communities from stored data. Any broken entry makes the whole list fall back to seed. */
function sanitizeCommunities(value: unknown): Community[] | null {
  if (!Array.isArray(value) || value.length === 0) return null
  const out: Community[] = []
  for (const raw of value) {
    if (!raw || typeof raw !== 'object') return null
    const entry = raw as Partial<Community>
    if (typeof entry.id !== 'string' || typeof entry.slug !== 'string' || typeof entry.name !== 'string') return null
    const rules = Array.isArray(entry.rules)
      ? sanitizeRules(
          entry.rules
            .filter((rule): rule is CommunityRule => !!rule && typeof rule === 'object' && typeof (rule as CommunityRule).text === 'string')
            .map((rule, index) => ({ id: typeof rule.id === 'string' ? rule.id : `${entry.id}_r${index}`, text: rule.text })),
        )
      : []
    const strings = (list: unknown): string[] => (Array.isArray(list) ? list.filter((id): id is string => typeof id === 'string') : [])
    out.push({
      id: entry.id,
      slug: entry.slug,
      name: entry.name.trim().slice(0, COMMUNITY_NAME_MAX),
      topic: typeof entry.topic === 'string' && entry.topic.trim() ? entry.topic.trim().slice(0, 30) : 'Other',
      description: typeof entry.description === 'string' ? entry.description.slice(0, COMMUNITY_DESCRIPTION_MAX) : '',
      coverUrl: typeof entry.coverUrl === 'string' ? entry.coverUrl : null,
      createdAt: typeof entry.createdAt === 'string' ? entry.createdAt : nowIso(),
      ownerId: typeof entry.ownerId === 'string' ? entry.ownerId : ME_ID,
      moderatorIds: strings(entry.moderatorIds),
      memberIds: strings(entry.memberIds),
      rules,
      privacy: entry.privacy === 'request' ? 'request' : 'public',
      postApproval: entry.postApproval === true,
      whoCanPost: entry.whoCanPost === 'anyone' ? 'anyone' : 'members',
      pinnedPostIds: strings(entry.pinnedPostIds),
      isSeed: entry.isSeed === true || undefined,
    })
  }
  return out
}

/** Community posts, memberships, removals and reports from storage, shape-checked. */
function sanitizeCommunityPosts(value: unknown): ContentItem[] | null {
  if (!Array.isArray(value)) return null
  const out: ContentItem[] = []
  for (const raw of value) {
    if (!raw || typeof raw !== 'object') return null
    const entry = raw as Partial<ContentItem>
    if (typeof entry.id !== 'string' || typeof entry.communityId !== 'string' || typeof entry.authorId !== 'string') return null
    out.push(entry as ContentItem)
  }
  return out
}

function sanitizeMemberships(value: unknown): CommunityMembership[] | null {
  if (!Array.isArray(value)) return null
  const out: CommunityMembership[] = []
  for (const raw of value) {
    if (!raw || typeof raw !== 'object') return null
    const entry = raw as Partial<CommunityMembership>
    if (typeof entry.communityId !== 'string' || typeof entry.userId !== 'string') return null
    out.push({
      communityId: entry.communityId,
      userId: entry.userId,
      joinedAt: typeof entry.joinedAt === 'string' ? entry.joinedAt : nowIso(),
      notify: entry.notify === true,
      rulesAcceptedAt: typeof entry.rulesAcceptedAt === 'string' ? entry.rulesAcceptedAt : null,
    })
  }
  return out
}

function sanitizeRemovals(value: unknown): CommunityRemoval[] | null {
  if (!Array.isArray(value)) return null
  const out: CommunityRemoval[] = []
  for (const raw of value) {
    if (!raw || typeof raw !== 'object') return null
    const entry = raw as Partial<CommunityRemoval>
    if (typeof entry.postId !== 'string' || typeof entry.communityId !== 'string') return null
    out.push({
      postId: entry.postId,
      communityId: entry.communityId,
      reason: typeof entry.reason === 'string' ? entry.reason : '',
      removedBy: typeof entry.removedBy === 'string' ? entry.removedBy : ME_ID,
      removedAt: typeof entry.removedAt === 'string' ? entry.removedAt : nowIso(),
    })
  }
  return out
}

function sanitizeReports(value: unknown): CommunityReport[] | null {
  if (!Array.isArray(value)) return null
  const out: CommunityReport[] = []
  for (const raw of value) {
    if (!raw || typeof raw !== 'object') return null
    const entry = raw as Partial<CommunityReport>
    if (typeof entry.contentId !== 'string' || typeof entry.communityId !== 'string') return null
    out.push({
      contentId: entry.contentId,
      communityId: entry.communityId,
      reason: typeof entry.reason === 'string' ? entry.reason : '',
      createdAt: typeof entry.createdAt === 'string' ? entry.createdAt : nowIso(),
    })
  }
  return out
}

/** System shelves always exist; custom shelves from storage are kept after them. */
function mergeCollections(base: Collection[], stored: unknown): Collection[] {
  if (!Array.isArray(stored)) return base
  const storedList = stored.filter(
    (entry): entry is Collection =>
      !!entry && typeof entry === 'object' && typeof (entry as Collection).id === 'string' && typeof (entry as Collection).name === 'string',
  )
  const storedById = new Map(storedList.map((collection) => [collection.id, collection]))
  const systems = base
    .filter((collection) => collection.isSystem)
    .map((collection) => {
      const saved = storedById.get(collection.id)
      return saved ? { ...collection, name: saved.name || collection.name, createdAt: saved.createdAt ?? collection.createdAt } : collection
    })
  const customs = storedList
    .filter((collection) => !collection.isSystem)
    .map((collection) => ({ ...collection, isSystem: false }))
  return [...systems, ...customs]
}

function isProfileEdit(value: unknown): value is ProfileEdit {
  if (!value || typeof value !== 'object') return false
  const record = value as Record<string, unknown>
  return typeof record.name === 'string' && typeof record.bio === 'string' && (record.link === null || typeof record.link === 'string')
}

/** Older stored edits have no handle or avatar. Fill them from the seed user. */
function normalizeProfileEdit(value: unknown): ProfileEdit | null {
  if (!isProfileEdit(value)) return null
  const record = value as unknown as Record<string, unknown>
  const base = repository.getUser(ME_ID)
  return {
    name: value.name,
    bio: value.bio,
    link: value.link,
    handle: typeof record.handle === 'string' && record.handle.trim() ? record.handle : (base?.handle ?? 'manish'),
    avatarUrl: typeof record.avatarUrl === 'string' ? record.avatarUrl : null,
  }
}

function uniqueById<T extends { id: string }>(items: T[]): T[] {
  const seen = new Set<string>()
  const out: T[] = []
  for (const item of items) {
    if (seen.has(item.id)) continue
    seen.add(item.id)
    out.push(item)
  }
  return out
}

/**
 * Merge stored state on top of fresh defaults so new seed fields or system collections
 * appear without wiping what the user did. Arrays come from storage when present.
 */
export function mergeWithDefaults(stored: Partial<AppState> | null): AppState {
  const base = createDefaultState()
  if (!stored) return base
  const settings: Settings = { ...base.settings, ...(stored.settings ?? {}) }
  settings.feedMode = settings.feedMode === 'following' ? 'following' : 'foryou'
  settings.mutedTopics = Array.isArray(settings.mutedTopics) ? settings.mutedTopics.filter((value) => typeof value === 'string') : []
  settings.hiddenWords = Array.isArray(settings.hiddenWords) ? settings.hiddenWords.filter((value) => typeof value === 'string') : []
  settings.quietStart = /^\d{2}:\d{2}$/.test(settings.quietStart) ? settings.quietStart : base.settings.quietStart
  settings.quietEnd = /^\d{2}:\d{2}$/.test(settings.quietEnd) ? settings.quietEnd : base.settings.quietEnd
  settings.historyPaused = settings.historyPaused === true
  settings.quietHours = settings.quietHours === true
  settings.timeZone =
    typeof settings.timeZone === 'string' && settings.timeZone.length > 0 && settings.timeZone.length <= 64
      ? settings.timeZone
      : base.settings.timeZone
  const timeBudget = { ...base.timeBudget, ...(stored.timeBudget ?? {}) }
  if (settings.timeBudgetMin === undefined) settings.timeBudgetMin = timeBudget.dailyMinutes
  const collections = mergeCollections(base.collections, stored.collections)
  const knownCollectionIds = new Set(collections.map((collection) => collection.id))
  // Old saves with no shelf (or an old system shelf) land in Saved.
  const storedSaves: Save[] = Array.isArray(stored.saves)
    ? stored.saves.map((save) => ({
        ...save,
        collectionId: save.collectionId && knownCollectionIds.has(save.collectionId) ? save.collectionId : 'col_saved',
      }))
    : base.saves
  const merged: AppState = {
    ...base,
    ...stored,
    settings,
    timeBudget,
    sessionUserId: stored.sessionUserId || base.sessionUserId,
    follows: Array.isArray(stored.follows) ? stored.follows : base.follows,
    likes: Array.isArray(stored.likes) ? stored.likes : base.likes,
    dislikes: Array.isArray(stored.dislikes) ? stored.dislikes : base.dislikes,
    saves: storedSaves,
    comments: Array.isArray(stored.comments) ? stored.comments : base.comments,
    commentLikes: Array.isArray(stored.commentLikes) ? stored.commentLikes : base.commentLikes,
    uploads: Array.isArray(stored.uploads) ? stored.uploads : base.uploads,
    watchProgress: Array.isArray(stored.watchProgress) ? stored.watchProgress : base.watchProgress,
    watchSessions: Array.isArray(stored.watchSessions) ? stored.watchSessions : base.watchSessions,
    notificationsRead: Array.isArray(stored.notificationsRead) ? stored.notificationsRead : base.notificationsRead,
    recentSearches: Array.isArray(stored.recentSearches) ? stored.recentSearches : base.recentSearches,
    followedTags: Array.isArray(stored.followedTags) ? stored.followedTags : base.followedTags,
    savedProfiles: Array.isArray(stored.savedProfiles) ? stored.savedProfiles : base.savedProfiles,
    profileEdits: normalizeProfileEdit(stored.profileEdits) ?? base.profileEdits,
    seen: Array.isArray(stored.seen) ? stored.seen : base.seen,
    playlists: Array.isArray(stored.playlists) ? stored.playlists : base.playlists,
    collections,
    drafts: Array.isArray(stored.drafts) ? stored.drafts : base.drafts,
    chatMessages: Array.isArray(stored.chatMessages) ? stored.chatMessages : base.chatMessages,
    readChats: Array.isArray(stored.readChats) ? stored.readChats : base.readChats,
    chatReactions:
      stored.chatReactions && typeof stored.chatReactions === 'object' && !Array.isArray(stored.chatReactions)
        ? Object.fromEntries(
            Object.entries(stored.chatReactions as Record<string, unknown>).filter(
              (entry): entry is [string, { mine?: string | null; theirs?: string | null }] =>
                !!entry[1] && typeof entry[1] === 'object' && !Array.isArray(entry[1]),
            ),
          )
        : base.chatReactions,
    chatDeleted: Array.isArray(stored.chatDeleted) ? stored.chatDeleted : base.chatDeleted,
    notifications: Array.isArray(stored.notifications) ? stored.notifications : base.notifications,
    acceptedRequests: Array.isArray(stored.acceptedRequests) ? stored.acceptedRequests : base.acceptedRequests,
    declinedRequests: Array.isArray(stored.declinedRequests) ? stored.declinedRequests : base.declinedRequests,
    notInterested: Array.isArray(stored.notInterested) ? stored.notInterested : base.notInterested,
    feedback:
      stored.feedback && typeof stored.feedback === 'object' && !Array.isArray(stored.feedback)
        ? Object.fromEntries(
            Object.entries(stored.feedback as Record<string, unknown>).filter(
              (entry): entry is [string, NotInterestedReason] =>
                entry[1] === 'not_for_me' || entry[1] === 'repetitive' || entry[1] === 'already_seen' || entry[1] === 'wrong_mood',
            ),
          )
        : base.feedback,
    lessTopics: Array.isArray(stored.lessTopics) ? stored.lessTopics.filter((value): value is string => typeof value === 'string') : base.lessTopics,
    reportedContent: Array.isArray(stored.reportedContent)
      ? stored.reportedContent.filter((value): value is string => typeof value === 'string')
      : base.reportedContent,
    catchUpAt: typeof stored.catchUpAt === 'string' ? stored.catchUpAt : base.catchUpAt,
    views:
      stored.views && typeof stored.views === 'object' && !Array.isArray(stored.views)
        ? Object.fromEntries(
            Object.entries(stored.views as Record<string, unknown>).filter(
              (entry): entry is [string, number] => typeof entry[1] === 'number' && Number.isFinite(entry[1]) && entry[1] > 0,
            ),
          )
        : base.views,
    reposts: Array.isArray(stored.reposts) ? stored.reposts : base.reposts,
    pinnedComments: Array.isArray(stored.pinnedComments) ? stored.pinnedComments : base.pinnedComments,
    reportedComments: Array.isArray(stored.reportedComments) ? stored.reportedComments : base.reportedComments,
    savedPlaylists: Array.isArray(stored.savedPlaylists) ? stored.savedPlaylists : base.savedPlaylists,
    storyExpiry:
      stored.storyExpiry && typeof stored.storyExpiry === 'object' && !Array.isArray(stored.storyExpiry)
        ? Object.fromEntries(Object.entries(stored.storyExpiry).filter((entry): entry is [string, string] => typeof entry[1] === 'string'))
        : base.storyExpiry,
    storyViews:
      stored.storyViews && typeof stored.storyViews === 'object' && !Array.isArray(stored.storyViews)
        ? Object.fromEntries(
            Object.entries(stored.storyViews).filter((entry): entry is [string, string[]] => Array.isArray(entry[1])),
          )
        : base.storyViews,
    pollVotes:
      stored.pollVotes && typeof stored.pollVotes === 'object' && !Array.isArray(stored.pollVotes)
        ? Object.fromEntries(Object.entries(stored.pollVotes).filter((entry): entry is [string, string] => typeof entry[1] === 'string'))
        : base.pollVotes,
    storyPollVotes:
      stored.storyPollVotes && typeof stored.storyPollVotes === 'object' && !Array.isArray(stored.storyPollVotes)
        ? Object.fromEntries(
            Object.entries(stored.storyPollVotes).filter((entry): entry is [string, string] => typeof entry[1] === 'string'),
          )
        : base.storyPollVotes,
    storyReminders: Array.isArray(stored.storyReminders)
      ? stored.storyReminders.filter((entry): entry is string => typeof entry === 'string')
      : base.storyReminders,
    storyPromptReplies:
      stored.storyPromptReplies && typeof stored.storyPromptReplies === 'object' && !Array.isArray(stored.storyPromptReplies)
        ? Object.fromEntries(
            Object.entries(stored.storyPromptReplies).filter((entry): entry is [string, string[]] => Array.isArray(entry[1])),
          )
        : base.storyPromptReplies,
    trendingStripDismissed: stored.trendingStripDismissed === true,
    youMightLikeHiddenUntil: typeof stored.youMightLikeHiddenUntil === 'string' ? stored.youMightLikeHiddenUntil : null,
    communities: sanitizeCommunities(stored.communities) ?? base.communities,
    communityMemberships: sanitizeMemberships(stored.communityMemberships) ?? base.communityMemberships,
    communityPosts: sanitizeCommunityPosts(stored.communityPosts) ?? base.communityPosts,
    communityRemovals: sanitizeRemovals(stored.communityRemovals) ?? base.communityRemovals,
    communityReports: sanitizeReports(stored.communityReports) ?? base.communityReports,
  }
  // Seed stories stay active in demo mode. The signed-in user's own seed story gets a real
  // 24 hour expiry the first time it appears, so the countdown is honest and it does expire.
  const now = Date.now()
  for (const item of repository.getSeedContent()) {
    if (item.kind !== 'story' || item.authorId !== merged.sessionUserId) continue
    if (!merged.storyExpiry[item.id]) merged.storyExpiry[item.id] = new Date(now + 24 * 60 * 60 * 1000).toISOString()
  }
  return merged
}

/**
 * Load v3 state (or migrate v2 once) and the communities key separately. When the communities
 * key is corrupt or missing, the app still loads with the seed communities and default state.
 */
function loadInitialState(): AppState {
  const stored = readStoredState()
  const communityData = readStoredCommunityData()
  if (!stored && !communityData) return mergeWithDefaults(null)
  return mergeWithDefaults({
    ...(stored ?? {}),
    ...(communityData
      ? {
          communities: communityData.communities,
          communityMemberships: communityData.memberships,
          communityPosts: communityData.posts,
          communityRemovals: communityData.removals,
          communityReports: communityData.reports,
        }
      : {}),
  })
}

let state: AppState = loadInitialState()
let initialized = false
const listeners = new Set<() => void>()

export function getState(): AppState {
  if (!initialized) {
    initialized = true
    // Drop an old shape and save the merged shape so future loads are stable.
    writeStoredState(state)
  }
  return state
}

export function subscribe(listener: () => void): () => void {
  listeners.add(listener)
  return () => {
    listeners.delete(listener)
  }
}

function setState(updater: (current: AppState) => AppState): void {
  const next = updater(state)
  if (next === state) return
  state = next
  writeStoredState(state)
  listeners.forEach((listener) => listener())
}

/** Replace state from outside (tests, debug tools, storage events). */
export function replaceState(next: Partial<AppState>): void {
  state = mergeWithDefaults(next)
  writeStoredState(state)
  listeners.forEach((listener) => listener())
}

export function useAppState(): AppState {
  return useSyncExternalStore(subscribe, getState, getState)
}

/**
 * Replace stored upload file references with fresh object URLs from IndexedDB.
 * Runs once after the first paint, so uploaded media survives a reload. When the store no longer
 * holds a file, the media is marked missing so its post can say so instead of showing a blank
 * player. The result is applied to the latest state, so a post published while files are still
 * loading is never dropped.
 */
export async function hydrateUploadMedia(): Promise<void> {
  const snapshot = state.uploads
  if (snapshot.length === 0) return
  const cache = new Map<string, { url: string; missing: boolean }>()
  const hydrated = await Promise.all(
    snapshot.map(async (item) => {
      if (!item.media.some((media) => media.storageKey)) return item
      const media = await Promise.all(
        item.media.map(async (entry) => {
          if (!entry.storageKey) return entry
          let hit = cache.get(entry.storageKey)
          if (!hit) {
            const blob = await getLocalFile(entry.storageKey).catch(() => undefined)
            hit = blob ? { url: URL.createObjectURL(blob), missing: false } : { url: MISSING_MEDIA_URL, missing: true }
            cache.set(entry.storageKey, hit)
          }
          if (entry.url === hit.url && !!entry.missing === hit.missing) return entry
          return { ...entry, url: hit.url, missing: hit.missing }
        }),
      )
      if (media.every((entry, index) => entry === item.media[index])) return item
      return { ...item, media }
    }),
  )
  const byId = new Map(hydrated.map((item) => [item.id, item]))
  const uploads = state.uploads.map((item) => {
    const next = byId.get(item.id)
    if (!next || next === item) return item
    // Only apply when the record still points at the same files; anything newer stays as it is.
    const same = next.media.length === item.media.length && next.media.every((entry, index) => entry.storageKey === item.media[index]?.storageKey)
    return same ? next : item
  })
  if (uploads.some((item, index) => item !== state.uploads[index])) {
    state = { ...state, uploads }
    listeners.forEach((listener) => listener())
  }
}

function nowIso(): string {
  return new Date().toISOString()
}

function makeId(prefix: string): string {
  const random = typeof crypto !== 'undefined' && 'randomUUID' in crypto ? crypto.randomUUID().slice(0, 8) : Math.random().toString(36).slice(2, 10)
  return `${prefix}_${random}`
}

/** True when the clock is inside the quiet hours window. Handles windows that cross midnight. */
export function inQuietHours(settings: Settings, now: Date = new Date()): boolean {
  if (!settings.quietHours) return false
  const toMinutes = (value: string) => {
    const [hours, minutes] = value.split(':').map(Number)
    return (Number.isFinite(hours) ? hours : 0) * 60 + (Number.isFinite(minutes) ? minutes : 0)
  }
  const start = toMinutes(settings.quietStart)
  const end = toMinutes(settings.quietEnd)
  const current = now.getHours() * 60 + now.getMinutes()
  if (start === end) return false
  return start < end ? current >= start && current < end : current >= start || current < end
}

/** Notification switches gate every activity row created by a local action. */
function notifyAllowed(settings: Settings, type: NotificationType): boolean {
  if (settings.pauseAllNotifications) return false
  if (inQuietHours(settings)) return false
  if (type === 'like') return settings.notifyLikes
  if (type === 'comment' || type === 'reply') return settings.notifyComments
  if (type === 'follow') return settings.notifyFollows
  return true
}

/** Newest local row first. Seed rows are read separately and always stay below. */
function withLocalNotification(
  current: AppState,
  input: { type: NotificationType; contentId?: string; commentId?: string; targetUserId?: string; detail?: string },
): Notification[] {
  if (!notifyAllowed(current.settings, input.type)) return current.notifications
  const entry: Notification = {
    id: makeId('nt_local'),
    type: input.type,
    actorId: current.sessionUserId,
    contentId: input.contentId,
    commentId: input.commentId,
    targetUserId: input.targetUserId,
    detail: input.detail,
    read: false,
    createdAt: nowIso(),
    source: 'local',
  }
  return [entry, ...current.notifications]
}

function shelfName(current: AppState, collectionId: string): string {
  return current.collections.find((collection) => collection.id === collectionId)?.name ?? 'Saved'
}

export const actions = {
  toggleLike(contentId: string): boolean {
    let liked = false
    let authorId = ''
    setState((current) => {
      const exists = current.likes.some((like) => like.contentId === contentId)
      liked = !exists
      authorId = authorOfContent(current, contentId)
      return {
        ...current,
        likes: exists ? current.likes.filter((like) => like.contentId !== contentId) : [...current.likes, { contentId, createdAt: nowIso() }],
        // A like replaces a dislike on the same item.
        dislikes: exists ? current.dislikes : current.dislikes.filter((id) => id !== contentId),
        notifications: exists ? current.notifications : withLocalNotification(current, { type: 'like', contentId }),
      }
    })
    if (liked) {
      tapHaptic()
      recordLike(contentId, authorId)
    }
    return liked
  },

  /** Thumbs down. Tapping again removes it; a dislike removes a like on the same item. */
  toggleDislike(contentId: string): boolean {
    let disliked = false
    setState((current) => {
      const exists = current.dislikes.includes(contentId)
      disliked = !exists
      return {
        ...current,
        dislikes: exists ? current.dislikes.filter((id) => id !== contentId) : [...current.dislikes, contentId],
        likes: exists ? current.likes : current.likes.filter((like) => like.contentId !== contentId),
      }
    })
    return disliked
  },

  /** Quick bookmark toggle: adds to one shelf or removes the item from every shelf. */
  toggleSave(contentId: string, collectionId: string | null = 'col_saved'): boolean {
    let saved = false
    let authorId = ''
    setState((current) => {
      const exists = current.saves.some((save) => save.contentId === contentId)
      saved = !exists
      authorId = authorOfContent(current, contentId)
      const targetShelf = collectionId ?? 'col_saved'
      return {
        ...current,
        saves: exists
          ? current.saves.filter((save) => save.contentId !== contentId)
          : [...current.saves, { contentId, createdAt: nowIso(), collectionId: targetShelf }],
        notifications: exists
          ? current.notifications
          : withLocalNotification(current, { type: 'save', contentId, detail: shelfName(current, targetShelf) }),
      }
    })
    if (saved) {
      tapHaptic()
      recordSave(contentId, authorId)
    }
    return saved
  },

  /** Put one item in a shelf, or take it out of that shelf. Other shelves are not touched. */
  setSaveIn(contentId: string, collectionId: string, on: boolean): void {
    setState((current) => {
      const exists = current.saves.some((save) => save.contentId === contentId && save.collectionId === collectionId)
      if (on) {
        if (exists) return current
        return {
          ...current,
          saves: [...current.saves, { contentId, createdAt: nowIso(), collectionId }],
          notifications: withLocalNotification(current, { type: 'save', contentId, detail: shelfName(current, collectionId) }),
        }
      }
      if (!exists) return current
      return {
        ...current,
        saves: current.saves.filter((save) => !(save.contentId === contentId && save.collectionId === collectionId)),
      }
    })
  },

  /** Remove items from one shelf, or from every shelf when collectionId is null. */
  removeSaves(contentIds: string[], collectionId: string | null): void {
    if (contentIds.length === 0) return
    const ids = new Set(contentIds)
    setState((current) => ({
      ...current,
      saves: current.saves.filter(
        (save) => !(ids.has(save.contentId) && (collectionId === null || save.collectionId === collectionId)),
      ),
    }))
  },

  /** Move items into a shelf. fromCollectionId null means take them out of every shelf first. */
  moveSaves(contentIds: string[], toCollectionId: string, fromCollectionId: string | null): void {
    if (contentIds.length === 0) return
    const ids = new Set(contentIds)
    const time = nowIso()
    setState((current) => {
      const rest = current.saves.filter(
        (save) => !(ids.has(save.contentId) && (fromCollectionId === null || save.collectionId === fromCollectionId)),
      )
      const already = new Set(rest.filter((save) => save.collectionId === toCollectionId).map((save) => save.contentId))
      const additions: Save[] = contentIds
        .filter((id) => !already.has(id))
        .map((contentId) => ({ contentId, createdAt: time, collectionId: toCollectionId }))
      return { ...current, saves: [...rest, ...additions] }
    })
  },

  createCollection(name: string): string {
    const id = makeId('col_local')
    const clean = name.trim().slice(0, 24) || 'New shelf'
    setState((current) => ({
      ...current,
      collections: [...current.collections, { id, name: clean, createdAt: nowIso(), isSystem: false }],
    }))
    return id
  },

  renameCollection(id: string, name: string): void {
    const clean = name.trim().slice(0, 24)
    if (!clean) return
    setState((current) => ({
      ...current,
      collections: current.collections.map((collection) => (collection.id === id ? { ...collection, name: clean } : collection)),
    }))
  },

  /** Delete a custom shelf. System shelves cannot be deleted. Items on it stay in other shelves. */
  deleteCollection(id: string): void {
    setState((current) => {
      const target = current.collections.find((collection) => collection.id === id)
      if (!target || target.isSystem) return current
      return {
        ...current,
        collections: current.collections.filter((collection) => collection.id !== id),
        saves: current.saves.filter((save) => save.collectionId !== id),
      }
    })
  },

  addDraft(draft: Draft): void {
    setState((current) => ({ ...current, drafts: uniqueById([draft, ...current.drafts.filter((entry) => entry.id !== draft.id)]) }))
  },

  removeDraft(id: string): void {
    setState((current) => ({ ...current, drafts: current.drafts.filter((draft) => draft.id !== id) }))
  },

  sendMessage(userId: string, text: string, replyToId?: string | null): string {
    return this.sendChat({ userId, text, replyToId })
  },

  /** Send one message of any kind: text, shared content, sticker, GIF, voice note or photo. */
  sendChat(input: ChatMessageInput): string {
    const id = input.userId ? makeId('dm_local') : ''
    if (!id) return ''
    const kind: ChatMessageKind = input.kind ?? 'text'
    const clean = input.text.trim().slice(0, 1000)
    if (kind === 'text' && !clean) return ''
    if (kind === 'content' && !input.contentId) return ''
    if ((kind === 'voice' || kind === 'photo') && !input.mediaUrl) return ''
    if (kind === 'gif' && !clean) return ''
    if (kind === 'sticker' && !clean) return ''
    setState((current) => ({
      ...current,
      chatMessages: [
        ...current.chatMessages,
        {
          id,
          userId: input.userId,
          senderId: current.sessionUserId,
          text: clean,
          createdAt: nowIso(),
          readAt: null,
          replyToId: input.replyToId ?? null,
          kind,
          contentId: input.contentId ?? null,
          mediaUrl: input.mediaUrl ?? null,
          posterUrl: input.posterUrl ?? null,
          durationSec: input.durationSec ?? null,
        },
      ],
    }))
    return id
  },

  /** Set or clear your reaction on one message. The same emoji twice removes it. */
  toggleChatReaction(messageId: string, emoji: string): void {
    if (!messageId || !emoji) return
    setState((current) => {
      const entry = current.chatReactions[messageId] ?? {}
      const nextMine = entry.mine === emoji ? null : emoji
      return {
        ...current,
        chatReactions: { ...current.chatReactions, [messageId]: { ...entry, mine: nextMine } },
      }
    })
  },

  /** Hide a seed or received message on this device, or delete your own local message. */
  deleteChatMessage(messageId: string): void {
    if (!messageId) return
    setState((current) => {
      const own = current.chatMessages.find((message) => message.id === messageId)
      if (own) {
        if (own.senderId !== current.sessionUserId) return current
        return {
          ...current,
          chatMessages: current.chatMessages
            .filter((message) => message.id !== messageId)
            .map((message) => (message.replyToId === messageId ? { ...message, replyToId: null } : message)),
        }
      }
      if (current.chatDeleted.includes(messageId)) return current
      return {
        ...current,
        chatDeleted: [...current.chatDeleted, messageId],
        chatMessages: current.chatMessages.map((message) =>
          message.replyToId === messageId ? { ...message, replyToId: null } : message,
        ),
      }
    })
  },

  /** Delete one of your own locally sent messages. */
  removeChatMessage(messageId: string): void {
    if (!messageId) return
    setState((current) => {
      const target = current.chatMessages.find((message) => message.id === messageId)
      if (!target || target.senderId !== current.sessionUserId) return current
      return {
        ...current,
        chatMessages: current.chatMessages
          .filter((message) => message.id !== messageId)
          .map((message) => (message.replyToId === messageId ? { ...message, replyToId: null } : message)),
      }
    })
  },

  /** Read receipts for locally sent messages in one chat. */
  markMyChatMessagesRead(userId: string): void {
    if (!userId) return
    setState((current) => {
      const pending = current.chatMessages.some(
        (message) => message.userId === userId && message.senderId === current.sessionUserId && message.readAt === null,
      )
      if (!pending) return current
      const readAt = nowIso()
      return {
        ...current,
        chatMessages: current.chatMessages.map((message) =>
          message.userId === userId && message.senderId === current.sessionUserId && message.readAt === null
            ? { ...message, readAt }
            : message,
        ),
      }
    })
  },

  acceptRequest(requestId: string): void {
    if (!requestId) return
    setState((current) =>
      current.acceptedRequests.includes(requestId)
        ? current
        : {
            ...current,
            acceptedRequests: [...current.acceptedRequests, requestId],
            declinedRequests: current.declinedRequests.filter((id) => id !== requestId),
          },
    )
  },

  declineRequest(requestId: string): void {
    if (!requestId) return
    setState((current) =>
      current.declinedRequests.includes(requestId) && !current.acceptedRequests.includes(requestId)
        ? current
        : {
            ...current,
            declinedRequests: Array.from(new Set([...current.declinedRequests, requestId])),
            acceptedRequests: current.acceptedRequests.filter((id) => id !== requestId),
          },
    )
  },

  markChatRead(userId: string): void {
    if (!userId) return
    setState((current) =>
      current.readChats.includes(userId) ? current : { ...current, readChats: [...current.readChats, userId] },
    )
  },

  moveSave(contentId: string, collectionId: string | null): void {
    setState((current) => ({
      ...current,
      saves: current.saves.map((save) => (save.contentId === contentId ? { ...save, collectionId } : save)),
    }))
  },

  toggleFollow(targetId: string, notify = true): boolean {
    let following = false
    let self = false
    let changed = false
    setState((current) => {
      const exists = current.follows.some((follow) => follow.userId === current.sessionUserId && follow.targetId === targetId)
      following = !exists
      self = targetId === current.sessionUserId
      changed = !self
      if (exists || targetId === current.sessionUserId) {
        return {
          ...current,
          follows: current.follows.filter((follow) => !(follow.userId === current.sessionUserId && follow.targetId === targetId)),
        }
      }
      return {
        ...current,
        follows: [...current.follows, { userId: current.sessionUserId, targetId, notify, createdAt: nowIso() }],
        notifications: withLocalNotification(current, { type: 'follow', targetUserId: targetId }),
      }
    })
    if (following) tapHaptic()
    if (changed) recordFollow(targetId, following)
    return following
  },

  setFollowNotify(targetId: string, notify: boolean): void {
    setState((current) => ({
      ...current,
      follows: current.follows.map((follow) =>
        follow.userId === current.sessionUserId && follow.targetId === targetId ? { ...follow, notify } : follow,
      ),
    }))
  },

  addComment(input: {
    contentId: string
    threadId?: string
    text: string
    parentId?: string | null
    replyToId?: string | null
    replyToHandle?: string | null
    isQuestion?: boolean
  }): string {
    const id = makeId('cm_local')
    const text = input.text.trim()
    if (!text) return id
    let authorId = ''
    setState((current) => {
      authorId = authorOfContent(current, input.contentId)
      return {
      ...current,
      comments: [
        ...current.comments,
        {
          id,
          threadId: input.threadId ?? input.contentId,
          contentId: input.contentId,
          authorId: current.sessionUserId,
          parentId: input.parentId ?? null,
          replyToId: input.replyToId ?? null,
          replyToHandle: input.replyToHandle ?? null,
          text,
          createdAt: nowIso(),
          editedAt: null,
          likeCount: 0,
          likedByMe: false,
          ...(input.isQuestion ? { isQuestion: true } : {}),
        },
      ],
      notifications: withLocalNotification(current, {
        type: input.parentId ? 'reply' : 'comment',
        contentId: input.contentId,
        commentId: id,
      }),
      }
    })
    recordComment(input.contentId, authorId)
    return id
  },

  /** Edit your own comment inside the edit window. Empty text is ignored. */
  editComment(commentId: string, text: string): boolean {
    const clean = text.trim()
    if (!commentId || !clean) return false
    let changed = false
    setState((current) => {
      const target = current.comments.find((comment) => comment.id === commentId)
      if (!target || target.authorId !== current.sessionUserId || target.text === clean) return current
      changed = true
      return {
        ...current,
        comments: current.comments.map((comment) =>
          comment.id === commentId ? { ...comment, text: clean, editedAt: nowIso() } : comment,
        ),
      }
    })
    return changed
  },

  /** Pin or unpin a comment. One pinned comment per thread: pinning replaces the old pin. */
  togglePinComment(commentId: string, threadId: string): boolean {
    let pinned = false
    setState((current) => {
      const already = current.pinnedComments.includes(commentId)
      pinned = !already
      const threadIds = new Set(
        [...repository.getSeedComments(), ...current.comments]
          .filter((comment) => comment.threadId === threadId)
          .map((comment) => comment.id),
      )
      const others = current.pinnedComments.filter((id) => id !== commentId && !threadIds.has(id))
      return {
        ...current,
        pinnedComments: already ? others : [...others, commentId],
      }
    })
    return pinned
  },

  reportComment(commentId: string): void {
    if (!commentId) return
    setState((current) =>
      current.reportedComments.includes(commentId)
        ? current
        : { ...current, reportedComments: [...current.reportedComments, commentId] },
    )
  },

  /** Count one real view when a card is actually seen on screen. */
  recordView(contentId: string): void {
    if (!contentId) return
    setState((current) => ({
      ...current,
      views: { ...current.views, [contentId]: (current.views[contentId] ?? 0) + 1 },
    }))
  },

  toggleRepost(contentId: string): boolean {
    let reposted = false
    let authorId = ''
    setState((current) => {
      const exists = current.reposts.includes(contentId)
      reposted = !exists
      authorId = authorOfContent(current, contentId)
      return {
        ...current,
        reposts: exists ? current.reposts.filter((id) => id !== contentId) : [...current.reposts, contentId],
      }
    })
    if (reposted) recordShare(contentId, authorId, 'repost')
    return reposted
  },

  deleteComment(commentId: string): void {
    setState((current) => ({
      ...current,
      comments: current.comments.filter((comment) => comment.id !== commentId && comment.parentId !== commentId),
    }))
  },

  toggleCommentLike(commentId: string): void {
    setState((current) => {
      const exists = current.commentLikes.includes(commentId)
      return {
        ...current,
        commentLikes: exists ? current.commentLikes.filter((id) => id !== commentId) : [...current.commentLikes, commentId],
      }
    })
  },

  setWatchProgress(contentId: string, positionSec: number, durationSec: number, completed = false): void {
    setState((current) => {
      // History paused: nothing new is saved. Playback and the time budget keep working.
      if (current.settings.historyPaused) return current
      const entry = {
        contentId,
        positionSec: Math.max(0, Math.round(positionSec)),
        durationSec: Math.max(0, Math.round(durationSec)),
        updatedAt: nowIso(),
        completed: completed || (durationSec > 0 && positionSec >= durationSec - 1),
      }
      const rest = current.watchProgress.filter((item) => item.contentId !== contentId)
      return { ...current, watchProgress: [...rest, entry] }
    })
  },

  removeWatchProgress(contentId: string): void {
    setState((current) => ({
      ...current,
      watchProgress: current.watchProgress.filter((item) => item.contentId !== contentId),
    }))
  },

  clearWatchProgress(): void {
    setState((current) => ({ ...current, watchProgress: [], watchSessions: [] }))
  },

  addWatchSeconds(contentId: string, seconds: number): void {
    if (seconds <= 0) return
    const day = dayKey()
    setState((current) => ({
      ...current,
      watchSessions: [...current.watchSessions, { day, seconds: Math.round(seconds), contentId }],
    }))
  },

  addRecentSearch(query: string): void {
    const trimmed = query.trim()
    if (!trimmed) return
    setState((current) => {
      const rest = current.recentSearches.filter((item) => item.query.toLowerCase() !== trimmed.toLowerCase())
      return {
        ...current,
        recentSearches: [{ query: trimmed, createdAt: nowIso() }, ...rest].slice(0, 10),
      }
    })
  },

  removeRecentSearch(query: string): void {
    setState((current) => ({
      ...current,
      recentSearches: current.recentSearches.filter((item) => item.query !== query),
    }))
  },

  clearRecentSearches(): void {
    setState((current) => ({ ...current, recentSearches: [] }))
  },

  toggleTagFollow(tag: string): boolean {
    const clean = tag.trim().replace(/^#/, '').toLowerCase()
    if (!clean) return false
    let following = false
    setState((current) => {
      const exists = current.followedTags.includes(clean)
      following = !exists
      return {
        ...current,
        followedTags: exists ? current.followedTags.filter((entry) => entry !== clean) : [...current.followedTags, clean],
      }
    })
    if (following) tapHaptic()
    return following
  },

  toggleSavedProfile(userId: string): boolean {
    if (!userId) return false
    let saved = false
    setState((current) => {
      const exists = current.savedProfiles.includes(userId)
      saved = !exists
      return {
        ...current,
        savedProfiles: exists ? current.savedProfiles.filter((entry) => entry !== userId) : [...current.savedProfiles, userId],
      }
    })
    if (saved) tapHaptic()
    return saved
  },

  updateProfile(patch: { name?: string; bio?: string; link?: string | null; handle?: string; avatarUrl?: string | null }): void {
    setState((current) => {
      const base = repository.getUser(current.sessionUserId)
      if (!base) return current
      const previous: ProfileEdit = current.profileEdits ?? {
        name: base.name,
        bio: base.bio,
        link: base.link,
        handle: base.handle,
        avatarUrl: null,
      }
      const name = (patch.name ?? previous.name).trim().slice(0, 40) || base.name
      const bio = (patch.bio ?? previous.bio).trim().slice(0, 150)
      const rawLink = patch.link === undefined ? previous.link : patch.link
      // Only http and https links are kept. A javascript: or data: link is dropped, not shown.
      const link = rawLink && rawLink.trim() ? safeExternalUrl(rawLink.trim().slice(0, 200)) : null
      const rawHandle = (patch.handle ?? previous.handle).trim().replace(/^@/, '').toLowerCase()
      const handle = rawHandle || base.handle
      const avatarUrl = patch.avatarUrl === undefined ? previous.avatarUrl : patch.avatarUrl
      return { ...current, profileEdits: { name, bio, link, handle, avatarUrl } }
    })
  },

  setTimeBudget(dailyMinutes: number | null): void {
    setState((current) => ({
      ...current,
      settings: { ...current.settings, timeBudgetMin: dailyMinutes },
      timeBudget: { ...current.timeBudget, dailyMinutes },
    }))
  },

  grantBonusMinutes(minutes: number): void {
    const today = dayKey()
    setState((current) => ({
      ...current,
      timeBudget: {
        dailyMinutes: current.timeBudget.dailyMinutes,
        bonusMinutes: current.timeBudget.bonusDay === today ? current.timeBudget.bonusMinutes + minutes : minutes,
        bonusDay: today,
      },
    }))
  },

  markSeen(contentIds: string[]): void {
    if (contentIds.length === 0) return
    setState((current) => {
      if (contentIds.every((id) => current.seen.includes(id))) return current
      return {
        ...current,
        seen: Array.from(new Set([...current.seen, ...contentIds])),
      }
    })
  },

  /** Record that a person opened a story. Used for the viewer list on your own story. */
  addStoryView(storyId: string, userId: string): void {
    if (!storyId || !userId) return
    setState((current) => {
      const list = current.storyViews[storyId] ?? []
      if (list.includes(userId)) return current
      return { ...current, storyViews: { ...current.storyViews, [storyId]: [...list, userId] } }
    })
  },

  /** Save or unsave a playlist to your library. */
  toggleSavedPlaylist(playlistId: string): boolean {
    if (!playlistId) return false
    let saved = false
    setState((current) => {
      const exists = current.savedPlaylists.includes(playlistId)
      saved = !exists
      return {
        ...current,
        savedPlaylists: exists
          ? current.savedPlaylists.filter((id) => id !== playlistId)
          : [...current.savedPlaylists, playlistId],
      }
    })
    if (saved) tapHaptic()
    return saved
  },

  /** Clear today's watch time. Past days stay in the history for the weekly chart. */
  resetTodayWatchTime(): void {
    const today = dayKey()
    setState((current) => ({
      ...current,
      watchSessions: current.watchSessions.filter((session) => session.day !== today),
    }))
  },

  markCaughtUp(at: string = nowIso()): void {
    setState((current) => ({ ...current, catchUpAt: at }))
  },

  createPlaylist(input: { title: string; description?: string; visibility?: Playlist['visibility']; itemIds?: string[] }): string {
    const id = makeId('pl_local')
    const time = nowIso()
    setState((current) => ({
      ...current,
      playlists: [
        ...current.playlists,
        {
          id,
          ownerId: current.sessionUserId,
          title: input.title.trim() || 'New playlist',
          description: input.description?.trim() ?? '',
          visibility: input.visibility ?? 'public',
          itemIds: input.itemIds ?? [],
          createdAt: time,
          updatedAt: time,
        },
      ],
    }))
    return id
  },

  updatePlaylist(id: string, patch: Partial<Pick<Playlist, 'title' | 'description' | 'visibility' | 'itemIds'>>): void {
    setState((current) => ({
      ...current,
      playlists: current.playlists.map((playlist) =>
        playlist.id === id ? { ...playlist, ...patch, updatedAt: nowIso() } : playlist,
      ),
    }))
  },

  deletePlaylist(id: string): void {
    setState((current) => ({
      ...current,
      playlists: current.playlists.filter((playlist) => playlist.id !== id),
      savedPlaylists: current.savedPlaylists.filter((entry) => entry !== id),
    }))
  },

  addToPlaylist(playlistId: string, contentId: string): void {
    setState((current) => ({
      ...current,
      playlists: current.playlists.map((playlist) =>
        playlist.id === playlistId && !playlist.itemIds.includes(contentId)
          ? { ...playlist, itemIds: [...playlist.itemIds, contentId], updatedAt: nowIso() }
          : playlist,
      ),
    }))
  },

  removeFromPlaylist(playlistId: string, contentId: string): void {
    setState((current) => ({
      ...current,
      playlists: current.playlists.map((playlist) =>
        playlist.id === playlistId && playlist.itemIds.includes(contentId)
          ? { ...playlist, itemIds: playlist.itemIds.filter((id) => id !== contentId), updatedAt: nowIso() }
          : playlist,
      ),
    }))
  },

  reorderPlaylist(playlistId: string, itemIds: string[]): void {
    setState((current) => ({
      ...current,
      playlists: current.playlists.map((playlist) =>
        playlist.id === playlistId ? { ...playlist, itemIds, updatedAt: nowIso() } : playlist,
      ),
    }))
  },

  addUpload(item: ContentItem): void {
    setState((current) => ({ ...current, uploads: uniqueById([item, ...current.uploads.filter((entry) => entry.id !== item.id)]) }))
  },

  removeUpload(id: string): void {
    setState((current) => ({ ...current, uploads: current.uploads.filter((item) => item.id !== id) }))
  },

  /** Change fields on one of your uploads (reschedule, publish now, edit post options). */
  updateUpload(id: string, patch: Partial<ContentItem>): void {
    setState((current) => ({
      ...current,
      uploads: current.uploads.map((item) => (item.id === id ? { ...item, ...patch } : item)),
    }))
  },

  /** One vote per person on a poll post. A second tap on the same option does nothing. */
  votePoll(contentId: string, optionId: string): boolean {
    if (!contentId || !optionId) return false
    if (state.pollVotes[contentId]) return false
    setState((current) => ({ ...current, pollVotes: { ...current.pollVotes, [contentId]: optionId } }))
    return true
  },

  /** One vote per person on a story poll sticker. */
  voteStoryPoll(key: string, optionId: string): boolean {
    if (!key || !optionId) return false
    if (state.storyPollVotes[key]) return false
    setState((current) => ({ ...current, storyPollVotes: { ...current.storyPollVotes, [key]: optionId } }))
    return true
  },

  /** Remind me on a countdown sticker. Toggles the local flag. */
  toggleStoryReminder(key: string): boolean {
    const on = !state.storyReminders.includes(key)
    setState((current) => ({
      ...current,
      storyReminders: on ? [...current.storyReminders, key] : current.storyReminders.filter((entry) => entry !== key),
    }))
    return on
  },

  /** Record that a story answered an "Add yours" prompt. */
  addStoryPromptReply(promptStoryId: string, replyStoryId: string): void {
    if (!promptStoryId || !replyStoryId) return
    setState((current) => {
      const list = current.storyPromptReplies[promptStoryId] ?? []
      if (list.includes(replyStoryId)) return current
      return { ...current, storyPromptReplies: { ...current.storyPromptReplies, [promptStoryId]: [...list, replyStoryId] } }
    })
  },

  // ---- Communities -------------------------------------------------------

  /**
   * Join a community. Returns false when the community is missing, already joined, or the cap
   * of 20 joined communities is reached.
   */
  joinCommunity(communityId: string): boolean {
    let joined = false
    setState((current) => {
      const community = current.communities.find((entry) => entry.id === communityId)
      if (!community) return current
      if (current.communityMemberships.some((entry) => entry.communityId === communityId && entry.userId === current.sessionUserId)) return current
      if (joinedCommunityIds(current).length >= COMMUNITY_JOINED_MAX) return current
      joined = true
      return {
        ...current,
        communityMemberships: [
          ...current.communityMemberships,
          { communityId, userId: current.sessionUserId, joinedAt: nowIso(), notify: false, rulesAcceptedAt: null },
        ],
        communities: current.communities.map((entry) =>
          entry.id === communityId && !entry.memberIds.includes(current.sessionUserId)
            ? { ...entry, memberIds: [...entry.memberIds, current.sessionUserId] }
            : entry,
        ),
      }
    })
    if (joined) tapHaptic()
    return joined
  },

  /** Leave a community. The owner cannot leave their own community. */
  leaveCommunity(communityId: string): boolean {
    let left = false
    setState((current) => {
      const membership = current.communityMemberships.find((entry) => entry.communityId === communityId && entry.userId === current.sessionUserId)
      if (!membership) return current
      const community = current.communities.find((entry) => entry.id === communityId)
      if (community && community.ownerId === current.sessionUserId) return current
      left = true
      return {
        ...current,
        communityMemberships: current.communityMemberships.filter((entry) => entry !== membership),
        communities: current.communities.map((entry) =>
          entry.id === communityId
            ? {
                ...entry,
                memberIds: entry.memberIds.filter((id) => id !== current.sessionUserId),
                moderatorIds: entry.moderatorIds.filter((id) => id !== current.sessionUserId),
              }
            : entry,
        ),
      }
    })
    if (left) tapHaptic()
    return left
  },

  /** Community bell: when on, each new community post adds one Inbox row. */
  setCommunityBell(communityId: string, notify: boolean): void {
    setState((current) => ({
      ...current,
      communityMemberships: current.communityMemberships.map((entry) =>
        entry.communityId === communityId && entry.userId === current.sessionUserId ? { ...entry, notify } : entry,
      ),
    }))
  },

  /** Accept the community rules once. The rules card hides after that for this person. */
  acceptCommunityRules(communityId: string): void {
    setState((current) => ({
      ...current,
      communityMemberships: current.communityMemberships.map((entry) =>
        entry.communityId === communityId && entry.userId === current.sessionUserId && !entry.rulesAcceptedAt
          ? { ...entry, rulesAcceptedAt: nowIso() }
          : entry,
      ),
    }))
  },

  /** Create a community. The creator is the owner, a moderator and the first member. */
  createCommunity(input: {
    name: string
    topic: string
    description: string
    rules: string[]
    coverUrl: string | null
    privacy: CommunityPrivacy
  }): string | null {
    const name = input.name.trim().slice(0, COMMUNITY_NAME_MAX)
    if (name.length < 3) return null
    if (joinedCommunityIds(state).length >= COMMUNITY_JOINED_MAX) return null
    if (state.communities.some((entry) => entry.name.toLowerCase() === name.toLowerCase())) return null
    const id = makeId('cm')
    const rules = sanitizeRules(input.rules.map((text, index) => ({ id: `${id}_r${index + 1}`, text })))
    let created = false
    setState((current) => {
      if (current.communities.some((entry) => entry.id === id)) return current
      const community: Community = {
        id,
        slug: uniqueCommunitySlug(name, current.communities),
        name,
        topic: input.topic.trim().slice(0, 30) || 'Other',
        description: input.description.trim().slice(0, COMMUNITY_DESCRIPTION_MAX),
        coverUrl: input.coverUrl,
        createdAt: nowIso(),
        ownerId: current.sessionUserId,
        moderatorIds: [current.sessionUserId],
        memberIds: [current.sessionUserId],
        rules,
        privacy: input.privacy === 'request' ? 'request' : 'public',
        postApproval: false,
        whoCanPost: 'members',
        pinnedPostIds: [],
      }
      created = true
      return {
        ...current,
        communities: [...current.communities, community],
        communityMemberships: [
          ...current.communityMemberships,
          { communityId: id, userId: current.sessionUserId, joinedAt: nowIso(), notify: false, rulesAcceptedAt: nowIso() },
        ],
      }
    })
    return created ? id : null
  },

  /** Edit community details. Only the owner and moderators can change anything. */
  updateCommunity(
    communityId: string,
    patch: Partial<Pick<Community, 'name' | 'topic' | 'description' | 'coverUrl' | 'privacy' | 'postApproval' | 'whoCanPost'>>,
  ): boolean {
    let ok = false
    setState((current) => {
      const target = current.communities.find((entry) => entry.id === communityId)
      if (!target || !canModerateCommunity(current, target)) return current
      const next: Community = { ...target }
      if (patch.name !== undefined) {
        const name = patch.name.trim().slice(0, COMMUNITY_NAME_MAX)
        if (name.length < 3) return current
        next.name = name
      }
      if (patch.topic !== undefined) next.topic = patch.topic.trim().slice(0, 30) || target.topic
      if (patch.description !== undefined) next.description = patch.description.trim().slice(0, COMMUNITY_DESCRIPTION_MAX)
      if (patch.coverUrl !== undefined) next.coverUrl = patch.coverUrl
      if (patch.privacy !== undefined) next.privacy = patch.privacy === 'request' ? 'request' : 'public'
      if (patch.postApproval !== undefined) next.postApproval = patch.postApproval === true
      if (patch.whoCanPost !== undefined) next.whoCanPost = patch.whoCanPost === 'anyone' ? 'anyone' : 'members'
      ok = true
      return { ...current, communities: current.communities.map((entry) => (entry.id === communityId ? next : entry)) }
    })
    return ok
  },

  /** Replace the rules list. Empty rows drop out; at most 10 rules of 200 characters stay. */
  setCommunityRules(communityId: string, rules: Array<{ id?: string; text: string }>): boolean {
    let ok = false
    setState((current) => {
      const target = current.communities.find((entry) => entry.id === communityId)
      if (!target || !canModerateCommunity(current, target)) return current
      const nextRules = sanitizeRules(
        rules.map((rule, index) => ({ id: rule.id || `${communityId}_r_${Date.now()}_${index}`, text: rule.text })),
      )
      ok = true
      return { ...current, communities: current.communities.map((entry) => (entry.id === communityId ? { ...entry, rules: nextRules } : entry)) }
    })
    return ok
  },

  addCommunityModerator(communityId: string, userId: string): boolean {
    let ok = false
    setState((current) => {
      const target = current.communities.find((entry) => entry.id === communityId)
      if (!target || !canModerateCommunity(current, target)) return current
      if (!target.memberIds.includes(userId) || target.moderatorIds.includes(userId)) return current
      ok = true
      return {
        ...current,
        communities: current.communities.map((entry) =>
          entry.id === communityId ? { ...entry, moderatorIds: [...entry.moderatorIds, userId] } : entry,
        ),
      }
    })
    return ok
  },

  /** Remove a moderator. The owner can never be removed. */
  removeCommunityModerator(communityId: string, userId: string): boolean {
    let ok = false
    setState((current) => {
      const target = current.communities.find((entry) => entry.id === communityId)
      if (!target || !canModerateCommunity(current, target)) return current
      if (userId === target.ownerId || !target.moderatorIds.includes(userId)) return current
      ok = true
      return {
        ...current,
        communities: current.communities.map((entry) =>
          entry.id === communityId ? { ...entry, moderatorIds: entry.moderatorIds.filter((id) => id !== userId) } : entry,
        ),
      }
    })
    return ok
  },

  /** Publish a post inside a community. It waits for approval when the community asks for it. */
  addCommunityPost(item: ContentItem): void {
    setState((current) => {
      const community = current.communities.find((entry) => entry.id === item.communityId)
      if (!community) return current
      const needsApproval = community.postApproval && !canModerateCommunity(current, community)
      const entry: ContentItem = { ...item, communityId: community.id, communityPending: needsApproval || undefined }
      const posts = [entry, ...current.communityPosts.filter((existing) => existing.id !== entry.id)]
      const bellOn = current.communityMemberships.some((membership) => membership.communityId === community.id && membership.notify)
      if (!needsApproval && bellOn && notifyAllowed(current.settings, 'community')) {
        return {
          ...current,
          communityPosts: posts,
          notifications: withLocalNotification(current, { type: 'community', contentId: entry.id, detail: community.name }),
        }
      }
      return { ...current, communityPosts: posts }
    })
  },

  approveCommunityPost(postId: string): boolean {
    let ok = false
    setState((current) => {
      const post = current.communityPosts.find((entry) => entry.id === postId)
      const community = current.communities.find((entry) => entry.id === post?.communityId)
      if (!post || !community || !canModerateCommunity(current, community)) return current
      ok = true
      return {
        ...current,
        communityPosts: current.communityPosts.map((entry) => (entry.id === postId ? { ...entry, communityPending: false } : entry)),
      }
    })
    return ok
  },

  /** Pin or unpin a post at the top of the community feed. */
  toggleCommunityPin(communityId: string, postId: string): boolean {
    let pinned = false
    setState((current) => {
      const target = current.communities.find((entry) => entry.id === communityId)
      if (!target || !canModerateCommunity(current, target)) return current
      const isPinned = target.pinnedPostIds.includes(postId)
      pinned = !isPinned
      return {
        ...current,
        communities: current.communities.map((entry) =>
          entry.id === communityId
            ? { ...entry, pinnedPostIds: isPinned ? entry.pinnedPostIds.filter((id) => id !== postId) : [postId, ...entry.pinnedPostIds] }
            : entry,
        ),
      }
    })
    return pinned
  },

  /** Remove a community post with a reason from the rules. It is hidden everywhere after that. */
  removeCommunityPost(communityId: string, postId: string, reason: string): boolean {
    let ok = false
    setState((current) => {
      const target = current.communities.find((entry) => entry.id === communityId)
      if (!target || !canModerateCommunity(current, target)) return current
      if (current.communityRemovals.some((entry) => entry.postId === postId)) return current
      ok = true
      return {
        ...current,
        communities: current.communities.map((entry) =>
          entry.id === communityId ? { ...entry, pinnedPostIds: entry.pinnedPostIds.filter((id) => id !== postId) } : entry,
        ),
        communityRemovals: [
          ...current.communityRemovals,
          {
            postId,
            communityId,
            reason: reason.trim().slice(0, COMMUNITY_RULE_MAX) || 'Removed by a moderator',
            removedBy: current.sessionUserId,
            removedAt: nowIso(),
          },
        ],
      }
    })
    return ok
  },

  /** Report a community post with a reason. Saved on this device only, like every report. */
  reportCommunityPost(contentId: string, reason: string): void {
    setState((current) => {
      const post = current.communityPosts.find((entry) => entry.id === contentId) ?? SEED_COMMUNITY_POSTS.find((entry) => entry.id === contentId)
      if (!post || !post.communityId) return current
      if (current.communityReports.some((entry) => entry.contentId === contentId)) return current
      return {
        ...current,
        communityReports: [
          ...current.communityReports,
          { contentId, communityId: post.communityId, reason: reason.slice(0, COMMUNITY_RULE_MAX), createdAt: nowIso() },
        ],
        reportedContent: current.reportedContent.includes(contentId) ? current.reportedContent : [...current.reportedContent, contentId],
      }
    })
  },

  markNotificationsRead(ids: string[]): void {
    if (ids.length === 0) return
    setState((current) => {
      const missing = ids.filter((id) => !current.notificationsRead.includes(id))
      if (missing.length === 0) return current
      return { ...current, notificationsRead: [...current.notificationsRead, ...missing] }
    })
  },

  markAllNotificationsRead(ids: string[]): void {
    setState((current) => {
      const missing = ids.filter((id) => !current.notificationsRead.includes(id))
      if (missing.length === 0) return current
      return { ...current, notificationsRead: [...current.notificationsRead, ...missing] }
    })
  },

  /** Remove every draft and its stored files. */
  clearDrafts(): void {
    setState((current) => {
      if (current.drafts.length === 0) return current
      for (const draft of current.drafts) {
        for (const key of draft.mediaKeys) void deleteLocalFile(key)
      }
      return { ...current, drafts: [] }
    })
  },

  toggleNotInterested(contentId: string): void {
    setState((current) => {
      const exists = current.notInterested.includes(contentId)
      const feedback = { ...current.feedback }
      if (exists) delete feedback[contentId]
      return {
        ...current,
        notInterested: exists ? current.notInterested.filter((id) => id !== contentId) : [...current.notInterested, contentId],
        feedback,
      }
    })
  },

  /** Hide one item and remember the reason picked in the \"Not interested\" sheet. */
  markNotInterested(contentId: string, reason: NotInterestedReason): void {
    if (!contentId) return
    setState((current) => ({
      ...current,
      notInterested: current.notInterested.includes(contentId) ? current.notInterested : [...current.notInterested, contentId],
      feedback: { ...current.feedback, [contentId]: reason },
    }))
  },

  /** \"Show fewer like this\": hide the item and add its topic to the down-ranked list. */
  showFewerLikeThis(contentId: string, topic: string | null): void {
    const clean = topic?.trim() ?? ''
    setState((current) => ({
      ...current,
      notInterested: current.notInterested.includes(contentId) ? current.notInterested : [...current.notInterested, contentId],
      feedback: { ...current.feedback, [contentId]: 'repetitive' },
      lessTopics: clean && !current.lessTopics.includes(clean) ? [...current.lessTopics, clean] : current.lessTopics,
    }))
  },

  /** Report a video on this device. There is no back end, so nothing is sent anywhere. */
  reportContent(contentId: string): void {
    if (!contentId) return
    setState((current) =>
      current.reportedContent.includes(contentId)
        ? current
        : { ...current, reportedContent: [...current.reportedContent, contentId] },
    )
  },

  /** Clear watch history, saved positions and recently seen marks. Watch time totals stay. */
  clearWatchHistory(): void {
    setState((current) => ({ ...current, watchProgress: [], seen: [] }))
  },

  /**
   * Restart recommendations: clear Not interested choices, Show fewer topics and recently seen marks.
   * Likes, saves, comments, watch history and follows stay. A new session seed reshuffles the base order.
   */
  restartRecommendations(): void {
    try {
      window.sessionStorage.removeItem('vela:feed-seed')
    } catch {
      // Private mode: the seed just stays for this session.
    }
    setState((current) => ({
      ...current,
      notInterested: [],
      feedback: {},
      lessTopics: [],
      seen: [],
    }))
  },

  /** Home "Trending now" strip: dismiss for good on this device. */
  dismissTrendingStrip(): void {
    setState((current) => ({ ...current, trendingStripDismissed: true }))
  },

  /** Home "You might like" block: "Not for me" hides it for one week. */
  hideYouMightLikeForWeek(): void {
    setState((current) => ({ ...current, youMightLikeHiddenUntil: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString() }))
  },

  setSession(userId: string): void {
    setState((current) => ({ ...current, sessionUserId: userId || ME_ID }))
  },

  updateSettings(patch: Partial<Settings>): void {
    setState((current) => ({
      ...current,
      settings: { ...current.settings, ...patch },
      timeBudget:
        patch.timeBudgetMin !== undefined
          ? { ...current.timeBudget, dailyMinutes: patch.timeBudgetMin }
          : current.timeBudget,
    }))
  },

  /** Reset everything local. Seed data stays in code and is never edited. */
  resetDemoData(): void {
    for (const item of state.uploads) {
      for (const media of item.media) {
        if (media.storageKey) void deleteLocalFile(media.storageKey)
      }
    }
    for (const draft of state.drafts) {
      for (const key of draft.mediaKeys) void deleteLocalFile(key)
    }
    clearStoredState()
    state = createDefaultState()
    writeStoredState(state)
    listeners.forEach((listener) => listener())
  },
}
