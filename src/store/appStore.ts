import { useSyncExternalStore } from 'react'
import { repository } from '../data/repository'
import { ME_ID } from '../data/seed'
import { getLocalFile, MISSING_MEDIA_URL } from '../lib/localMedia'
import { writeStoredState, readStoredState, clearStoredState } from '../lib/storage'
import { dayKey } from '../lib/time'
import type { Collection, ContentItem, Draft, Playlist, ProfileEdit, Save, Settings, TimeBudget } from '../types/models'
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
    saves: [],
    comments: [],
    commentLikes: [],
    uploads: [],
    watchProgress: [],
    watchSessions: [],
    notificationsRead: [],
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
    notInterested: [],
    catchUpAt: null,
  }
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
  const settings = { ...base.settings, ...(stored.settings ?? {}) }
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
    profileEdits: isProfileEdit(stored.profileEdits) ? stored.profileEdits : base.profileEdits,
    seen: Array.isArray(stored.seen) ? stored.seen : base.seen,
    playlists: Array.isArray(stored.playlists) ? stored.playlists : base.playlists,
    collections,
    drafts: Array.isArray(stored.drafts) ? stored.drafts : base.drafts,
    chatMessages: Array.isArray(stored.chatMessages) ? stored.chatMessages : base.chatMessages,
    readChats: Array.isArray(stored.readChats) ? stored.readChats : base.readChats,
    notInterested: Array.isArray(stored.notInterested) ? stored.notInterested : base.notInterested,
    catchUpAt: typeof stored.catchUpAt === 'string' ? stored.catchUpAt : base.catchUpAt,
  }
  return merged
}

let state: AppState = mergeWithDefaults(readStoredState())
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
 * Runs once before the first render, so uploaded media survives a reload.
 */
export async function hydrateUploadMedia(): Promise<void> {
  const current = state
  if (current.uploads.length === 0) return
  const cache = new Map<string, string>()
  let changed = false
  const uploads = await Promise.all(
    current.uploads.map(async (item) => {
      if (!item.media.some((media) => media.storageKey)) return item
      const media = await Promise.all(
        item.media.map(async (entry) => {
          if (!entry.storageKey) return entry
          let url = cache.get(entry.storageKey)
          if (!url) {
            const blob = await getLocalFile(entry.storageKey).catch(() => undefined)
            url = blob ? URL.createObjectURL(blob) : MISSING_MEDIA_URL
            cache.set(entry.storageKey, url)
          }
          return url === entry.url ? entry : { ...entry, url }
        }),
      )
      if (media.every((entry, index) => entry === item.media[index])) return item
      changed = true
      return { ...item, media }
    }),
  )
  if (changed) {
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

export const actions = {
  toggleLike(contentId: string): boolean {
    let liked = false
    setState((current) => {
      const exists = current.likes.some((like) => like.contentId === contentId)
      liked = !exists
      return {
        ...current,
        likes: exists ? current.likes.filter((like) => like.contentId !== contentId) : [...current.likes, { contentId, createdAt: nowIso() }],
      }
    })
    return liked
  },

  /** Quick bookmark toggle: adds to one shelf or removes the item from every shelf. */
  toggleSave(contentId: string, collectionId: string | null = 'col_saved'): boolean {
    let saved = false
    setState((current) => {
      const exists = current.saves.some((save) => save.contentId === contentId)
      saved = !exists
      return {
        ...current,
        saves: exists
          ? current.saves.filter((save) => save.contentId !== contentId)
          : [...current.saves, { contentId, createdAt: nowIso(), collectionId: collectionId ?? 'col_saved' }],
      }
    })
    return saved
  },

  /** Put one item in a shelf, or take it out of that shelf. Other shelves are not touched. */
  setSaveIn(contentId: string, collectionId: string, on: boolean): void {
    setState((current) => {
      const exists = current.saves.some((save) => save.contentId === contentId && save.collectionId === collectionId)
      if (on) {
        if (exists) return current
        return { ...current, saves: [...current.saves, { contentId, createdAt: nowIso(), collectionId }] }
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

  sendMessage(userId: string, text: string): void {
    const clean = text.trim().slice(0, 1000)
    if (!userId || !clean) return
    setState((current) => ({
      ...current,
      chatMessages: [
        ...current.chatMessages,
        { id: makeId('dm_local'), userId, senderId: current.sessionUserId, text: clean, createdAt: nowIso() },
      ],
    }))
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
    setState((current) => {
      const exists = current.follows.some((follow) => follow.userId === current.sessionUserId && follow.targetId === targetId)
      following = !exists
      return {
        ...current,
        follows: exists
          ? current.follows.filter((follow) => !(follow.userId === current.sessionUserId && follow.targetId === targetId))
          : [...current.follows, { userId: current.sessionUserId, targetId, notify, createdAt: nowIso() }],
      }
    })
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

  addComment(input: { contentId: string; threadId?: string; text: string; parentId?: string | null }): string {
    const id = makeId('cm_local')
    const text = input.text.trim()
    if (!text) return id
    setState((current) => ({
      ...current,
      comments: [
        ...current.comments,
        {
          id,
          threadId: input.threadId ?? input.contentId,
          contentId: input.contentId,
          authorId: current.sessionUserId,
          parentId: input.parentId ?? null,
          text,
          createdAt: nowIso(),
          likeCount: 0,
          likedByMe: false,
        },
      ],
    }))
    return id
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
    return saved
  },

  updateProfile(patch: { name?: string; bio?: string; link?: string | null }): void {
    setState((current) => {
      const base = repository.getUser(current.sessionUserId)
      if (!base) return current
      const previous: ProfileEdit = current.profileEdits ?? { name: base.name, bio: base.bio, link: base.link }
      const name = (patch.name ?? previous.name).trim().slice(0, 40) || base.name
      const bio = (patch.bio ?? previous.bio).trim().slice(0, 150)
      const rawLink = patch.link === undefined ? previous.link : patch.link
      const link = rawLink && rawLink.trim() ? rawLink.trim().slice(0, 200) : null
      return { ...current, profileEdits: { name, bio, link } }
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
    setState((current) => ({ ...current, playlists: current.playlists.filter((playlist) => playlist.id !== id) }))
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

  markNotificationsRead(ids: string[]): void {
    if (ids.length === 0) return
    setState((current) => ({
      ...current,
      notificationsRead: Array.from(new Set([...current.notificationsRead, ...ids])),
    }))
  },

  markAllNotificationsRead(ids: string[]): void {
    setState((current) => ({ ...current, notificationsRead: Array.from(new Set([...current.notificationsRead, ...ids])) }))
  },

  toggleNotInterested(contentId: string): void {
    setState((current) => ({
      ...current,
      notInterested: current.notInterested.includes(contentId)
        ? current.notInterested.filter((id) => id !== contentId)
        : [...current.notInterested, contentId],
    }))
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
    clearStoredState()
    state = createDefaultState()
    writeStoredState(state)
    listeners.forEach((listener) => listener())
  },
}
