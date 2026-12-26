import { repository } from '../data/repository'
import { SEED_CHAT_REACTIONS } from '../data/seed/messages'
import { SEED_STORY_VIEWERS } from '../data/seed'
import { hashString, seedLikeCount, seedViewCount } from '../lib/rank'
import { hasShape } from '../lib/shapes'
import type { ChatMessageKind, Comment, ContentItem, Notification, Playlist, User } from '../types/models'
import type { AppState } from '../types/store'

/** Pure read helpers over seed data + local state. Safe to call in render. */
export function getSessionUser(state: AppState): User {
  return getUser(state, state.sessionUserId) ?? repository.getUsers()[0]
}

/** Seed user with the local profile edit applied for the signed-in user. */
export function withProfileEdit(state: AppState, user: User | undefined): User | undefined {
  if (!user) return undefined
  if (user.id === state.sessionUserId && state.profileEdits) {
    return {
      ...user,
      name: state.profileEdits.name,
      bio: state.profileEdits.bio,
      link: state.profileEdits.link,
      handle: state.profileEdits.handle,
      avatarUrl: state.profileEdits.avatarUrl ?? user.avatarUrl,
    }
  }
  return user
}

export function getUser(state: AppState, userId: string): User | undefined {
  return withProfileEdit(state, repository.getUser(userId))
}

/** Profile lookup that accepts a user id (u_...) or a handle (with or without @). */
export function resolveUser(state: AppState, idOrHandle: string): User | undefined {
  const raw = decodeURIComponent(idOrHandle).trim().replace(/^@/, '')
  if (!raw) return undefined
  const byId = repository.getUser(raw)
  if (byId) return withProfileEdit(state, byId)
  // The demo user's edited handle also resolves, even when the seed handle changed.
  const own = withProfileEdit(state, repository.getUser(state.sessionUserId))
  if (own && own.handle.toLowerCase() === raw.toLowerCase()) return own
  const byHandle = repository.getUserByHandle(raw)
  return withProfileEdit(state, byHandle)
}

export function getAllContent(state: AppState): ContentItem[] {
  return [...state.uploads, ...repository.getSeedContent()]
}

export function getContentById(state: AppState, id: string): ContentItem | undefined {
  return state.uploads.find((item) => item.id === id) ?? repository.getSeedContentById(id)
}

export function isLiked(state: AppState, contentId: string): boolean {
  return state.likes.some((like) => like.contentId === contentId)
}

/** Whether the demo user gave this item a thumbs down on this device. */
export function isDisliked(state: AppState, contentId: string): boolean {
  return (state.dislikes ?? []).includes(contentId)
}

export function isSaved(state: AppState, contentId: string): boolean {
  return state.saves.some((save) => save.contentId === contentId)
}

export function isReposted(state: AppState, contentId: string): boolean {
  return state.reposts.includes(contentId)
}

export function isSavedIn(state: AppState, contentId: string, collectionId: string): boolean {
  return state.saves.some((save) => save.contentId === contentId && save.collectionId === collectionId)
}

export function isFollowing(state: AppState, targetId: string): boolean {
  if (targetId === state.sessionUserId) return false
  return state.follows.some((follow) => follow.userId === state.sessionUserId && follow.targetId === targetId)
}

export function isNotifying(state: AppState, targetId: string): boolean {
  const follow = state.follows.find((entry) => entry.userId === state.sessionUserId && entry.targetId === targetId)
  return follow?.notify ?? false
}

export function isSeen(state: AppState, contentId: string): boolean {
  return state.seen.includes(contentId)
}

export function followerCountWithLocal(state: AppState, user: User): number {
  const localFollows = state.follows.filter((follow) => follow.targetId === user.id && follow.userId !== user.id).length
  const seedFollows = repository.getSeedFollows().filter((follow) => follow.targetId === user.id).length
  return user.followerCount + localFollows - seedFollows
}

export function followingCountWithLocal(state: AppState, user: User): number {
  const local = state.follows.filter((follow) => follow.userId === user.id).length
  const seed = repository.getSeedFollows().filter((follow) => follow.userId === user.id).length
  return user.followingCount + local - seed
}

/** Views shown everywhere a card appears: seed views plus real local views. */
export function getViewCount(state: AppState, contentId: string): number {
  return seedViewCount(contentId) + (state.views?.[contentId] ?? 0)
}

/** Seed comments merged with local comments and local like state. */
export function getCommentsFor(state: AppState, threadId: string): Comment[] {
  const seed = repository.getSeedComments().filter((comment) => comment.threadId === threadId)
  const local = state.comments.filter((comment) => comment.threadId === threadId)
  const pinned = new Set(state.pinnedComments)
  return [...seed, ...local]
    .map((comment) => {
      const liked = state.commentLikes.includes(comment.id)
      return {
        ...comment,
        likedByMe: liked || comment.likedByMe,
        pinned: Boolean(comment.pinned || pinned.has(comment.id)),
      }
    })
    .sort((a, b) => a.createdAt.localeCompare(b.createdAt))
}

/** Total comment count for a thread, the same number on every card and page. */
export function getCommentCount(state: AppState, threadId: string): number {
  return getCommentsFor(state, threadId).length
}

/** People behind a comment's like count: you first when you liked it, then seed people. */
export function getCommentLikers(state: AppState, comment: Comment): User[] {
  const total = comment.likeCount + (comment.likedByMe ? 1 : 0)
  if (total <= 0) return []
  const out: User[] = []
  const me = getSessionUser(state)
  if (comment.likedByMe) out.push(me)
  const pool = repository
    .getUsers()
    .filter((user) => user.id !== me.id && user.id !== comment.authorId)
    .map((user) => withProfileEdit(state, user) ?? user)
  let cursor = hashString(`likers:${comment.id}`) % Math.max(1, pool.length)
  while (out.length < total && pool.length > 0) {
    const candidate = pool[cursor % pool.length]
    cursor += 1
    if (!out.some((user) => user.id === candidate.id)) out.push(candidate)
    else if (out.length >= pool.length) break
  }
  return out
}

export function getPlaylistsFor(state: AppState, userId: string) {
  return [...state.playlists, ...repository.getSeedPlaylists()].filter((playlist) => playlist.ownerId === userId)
}

export function getPlaylistById(state: AppState, id: string) {
  return state.playlists.find((playlist) => playlist.id === id) ?? repository.getSeedPlaylists().find((playlist) => playlist.id === id)
}

export function getAllPlaylists(state: AppState) {
  return [...state.playlists, ...repository.getSeedPlaylists()]
}

/** Playlist items in playlist order. Missing items are skipped so counts stay honest. */
export function getPlaylistItems(state: AppState, playlist: Playlist): ContentItem[] {
  const all = getAllContent(state)
  const byId = new Map(all.map((item) => [item.id, item]))
  return playlist.itemIds.map((id) => byId.get(id)).filter((item): item is ContentItem => Boolean(item))
}

/** First video or short in the playlist, used for the cover. */
export function getPlaylistCover(state: AppState, playlist: Playlist): ContentItem | undefined {
  return getPlaylistItems(state, playlist)[0]
}

/** Playlists the demo user saved to their library, in save order (newest first). */
export function getSavedPlaylists(state: AppState): Playlist[] {
  const all = new Map(getAllPlaylists(state).map((playlist) => [playlist.id, playlist]))
  return state.savedPlaylists
    .map((id) => all.get(id))
    .filter((playlist): playlist is Playlist => Boolean(playlist))
    .reverse()
}

/** Playlists owned by other people, newest update first. */
export function getPublicPlaylists(state: AppState): Playlist[] {
  return getAllPlaylists(state)
    .filter((playlist) => playlist.ownerId !== state.sessionUserId)
    .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))
}

/** True for the signed-in user's own story after its 24 hour expiry has passed. */
export function isStoryExpired(state: AppState, story: ContentItem, now: number = Date.now()): boolean {
  if (story.kind !== 'story' || story.authorId !== state.sessionUserId) return false
  const at = state.storyExpiry[story.id]
  if (!at) return false
  const time = new Date(at).getTime()
  return Number.isFinite(time) && time <= now
}

/** People who viewed a story. Your own story shows seed demo viewers plus local views. */
export function getStoryViewers(state: AppState, story: ContentItem): User[] {
  const ids = new Set<string>([...(SEED_STORY_VIEWERS[story.id] ?? []), ...(state.storyViews[story.id] ?? [])])
  ids.delete(story.authorId)
  return Array.from(ids)
    .map((id) => getUser(state, id))
    .filter((user): user is User => Boolean(user))
}

/** Content authored by a user, newest first. */
export function getContentByAuthor(state: AppState, userId: string, kind?: ContentItem['kind']): ContentItem[] {
  return getAllContent(state)
    .filter((item) => {
      if (item.authorId !== userId) return false
      if (!kind) return item.kind !== 'story'
      if (kind === 'story') return item.kind === 'story'
      return hasShape(item, kind)
    })
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
}

/** Total likes on a user's content: seed like counts plus local likes. */
export function likesCountFor(state: AppState, userId: string): number {
  return getContentByAuthor(state, userId).reduce(
    (sum, item) => sum + seedLikeCount(item.id) + (isLiked(state, item.id) ? 1 : 0),
    0,
  )
}

/** Posts, shorts and videos that carry this hashtag, newest first. */
export function getContentByTag(state: AppState, tag: string): ContentItem[] {
  const clean = tag.trim().replace(/^#/, '').toLowerCase()
  if (!clean) return []
  return getAllContent(state)
    .filter((item) => item.kind !== 'story' && item.hashtags.some((entry) => entry.toLowerCase() === clean))
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
}

export function isTagFollowed(state: AppState, tag: string): boolean {
  return state.followedTags.includes(tag.trim().replace(/^#/, '').toLowerCase())
}

function followUsers(state: AppState, userId: string, view: 'followers' | 'following'): User[] {
  const all = repository.getUsers()
  const edgeIds = new Set(
    state.follows
      .filter((follow) => (view === 'followers' ? follow.targetId === userId : follow.userId === userId))
      .map((follow) => (view === 'followers' ? follow.userId : follow.targetId)),
  )
  const edges = all
    .filter((user) => edgeIds.has(user.id) && user.id !== userId)
    .map((user) => withProfileEdit(state, user) ?? user)
  const padded = all
    .filter((user) => user.id !== userId && !edgeIds.has(user.id))
    .sort((a, b) => hashString(`${view}:${userId}:${a.id}`) - hashString(`${view}:${userId}:${b.id}`))
  const need = Math.max(0, 6 - edges.length)
  return [...edges, ...padded.slice(0, need).map((user) => withProfileEdit(state, user) ?? user)]
}

/** People who follow this user. Local follows plus a stable demo sample of seed people. */
export function getFollowerUsers(state: AppState, userId: string): User[] {
  return followUsers(state, userId, 'followers')
}

/** People this user follows. Local follows plus a stable demo sample of seed people. */
export function getFollowingUsers(state: AppState, userId: string): User[] {
  return followUsers(state, userId, 'following')
}

export type InboxNotification = Notification & { source: 'seed' | 'local' }

/**
 * Activity rows: local rows from this browser first (newest first), seed rows below.
 * Read state lives in notificationsRead for both kinds.
 */
export function unreadNotifications(state: AppState, userId: string): InboxNotification[] {
  const readSet = new Set(state.notificationsRead)
  const local = state.notifications
    .slice()
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
    .map((notification) => ({ ...notification, source: 'local' as const, read: notification.read || readSet.has(notification.id) }))
  const seed = repository
    .getSeedNotifications()
    .filter((notification) => notification.actorId !== userId)
    .map((notification) => ({ ...notification, source: 'seed' as const, read: notification.read || readSet.has(notification.id) }))
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
  return [...local, ...seed]
}

export interface InboxCounts {
  activity: number
  catchUp: number
  messages: number
  requests: number
  total: number
}

/** Unread counts for the Inbox tabs and the shell badge. The badge is the sum of the three tabs. */
export function getInboxCounts(state: AppState): InboxCounts {
  const activity = unreadNotifications(state, state.sessionUserId).filter((notification) => !notification.read).length
  const catchUp = getCatchUpItems(state).length
  const chats = getConversations(state).reduce((sum, conversation) => sum + conversation.unread, 0)
  const notifyOn = state.settings.notifyMessages && !state.settings.pauseAllNotifications
  const requests = notifyOn ? getMessageRequests(state).length : 0
  const messages = chats + requests
  return { activity, catchUp, messages, requests, total: activity + catchUp + messages }
}

/**
 * Catch-up: uploads from people you follow that you have not seen yet, newest first.
 * Opening one marks it seen (actions.markSeen), so it clears from this list and the badge.
 */
export function getCatchUpItems(state: AppState): ContentItem[] {
  const me = state.sessionUserId
  const followed = new Set(
    state.follows.filter((follow) => follow.userId === me && follow.targetId !== me).map((follow) => follow.targetId),
  )
  if (followed.size === 0) return []
  const seen = new Set(state.seen)
  return getAllContent(state)
    .filter((item) => item.kind !== 'story' && followed.has(item.authorId) && item.authorId !== me && !seen.has(item.id))
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
}

/** Pending message requests. Only people who can message you can send one. */
export function getMessageRequests(state: AppState) {
  if (state.settings.messagesAudience !== 'everyone') return []
  return repository
    .getSeedMessageRequests()
    .filter((request) => !state.acceptedRequests.includes(request.id) && !state.declinedRequests.includes(request.id))
    .map((request) => {
      const user = getUser(state, request.userId)
      return user ? { id: request.id, user, text: request.text, createdAt: request.createdAt } : null
    })
    .filter((request): request is NonNullable<typeof request> => Boolean(request))
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
}

/** Whether the signed-in user can comment on an item, under Settings > Privacy > Who can comment. */
export function getCommentPermission(state: AppState, item: ContentItem): { allowed: boolean; reason: string | null } {
  if (item.commentsEnabled === false) return { allowed: false, reason: 'Comments are turned off for this post.' }
  const audience = state.settings.commentsAudience
  if (audience === 'everyone') return { allowed: true, reason: null }
  if (audience === 'nobody') {
    return {
      allowed: false,
      reason:
        item.authorId === state.sessionUserId
          ? 'Comments are turned off on your posts in Settings.'
          : 'Comments are turned off in Settings.',
    }
  }
  if (item.authorId === state.sessionUserId || isFollowing(state, item.authorId)) return { allowed: true, reason: null }
  return { allowed: false, reason: 'Only people you follow can be commented on. Change this in Settings.' }
}

export function getSavedContent(state: AppState): ContentItem[] {
  const all = getAllContent(state)
  const seen = new Set<string>()
  const out: ContentItem[] = []
  for (const save of state.saves.slice().sort((a, b) => b.createdAt.localeCompare(a.createdAt))) {
    if (seen.has(save.contentId)) continue
    const item = all.find((entry) => entry.id === save.contentId)
    if (!item) continue
    seen.add(save.contentId)
    out.push(item)
  }
  return out
}

/** Saved items in one shelf, newest save first. One cell per item even if saved twice. */
export function getShelfContent(state: AppState, collectionId: string): ContentItem[] {
  const all = getAllContent(state)
  const seen = new Set<string>()
  const out: ContentItem[] = []
  for (const save of state.saves.slice().sort((a, b) => b.createdAt.localeCompare(a.createdAt))) {
    if ((save.collectionId ?? 'col_saved') !== collectionId || seen.has(save.contentId)) continue
    const item = all.find((entry) => entry.id === save.contentId)
    if (!item) continue
    seen.add(save.contentId)
    out.push(item)
  }
  return out
}

/** Unique item count for every shelf id. */
export function getShelfCounts(state: AppState): Record<string, number> {
  const known = new Set(getAllContent(state).map((item) => item.id))
  const perShelf = new Map<string, Set<string>>()
  for (const save of state.saves) {
    if (!known.has(save.contentId)) continue
    const shelfId = save.collectionId ?? 'col_saved'
    const set = perShelf.get(shelfId) ?? new Set<string>()
    set.add(save.contentId)
    perShelf.set(shelfId, set)
  }
  return Object.fromEntries(Array.from(perShelf.entries()).map(([id, set]) => [id, set.size]))
}

/** Own local comments, newest first. */
export function getOwnComments(state: AppState) {
  return state.comments
    .filter((comment) => comment.authorId === state.sessionUserId)
    .slice()
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
}

/** Watched items, newest first, with saved progress. */
export function getWatchHistory(state: AppState) {
  const all = getAllContent(state)
  return state.watchProgress
    .slice()
    .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))
    .map((entry) => ({ ...entry, item: all.find((item) => item.id === entry.contentId) }))
    .filter((entry): entry is typeof entry & { item: ContentItem } => Boolean(entry.item))
}

export interface ConversationMessage {
  id: string
  senderId: string
  text: string
  createdAt: string
  /** Seed messages and accepted requests count as read. Local messages get a tick when readAt is set. */
  read: boolean
  /** Quoted message id when this message is a reply. */
  replyToId?: string | null
  kind: ChatMessageKind
  contentId: string | null
  mediaUrl: string | null
  posterUrl: string | null
  durationSec: number | null
  /** Your reaction on this message, if any. */
  reactionMine: string | null
  /** The other person's reaction on this message, if any. */
  reactionTheirs: string | null
}

export interface ConversationView {
  user: User
  messages: ConversationMessage[]
  lastText: string
  lastAt: string
  lastFromMe: boolean
  unread: number
  /** Seeded presence: shows the green dot and the Active now line when activity status is on. */
  online: boolean
}

/** Seed conversations, accepted requests and locally started chats, newest conversation first. */
export function getConversations(state: AppState): ConversationView[] {
  const seed = repository.getSeedConversations()
  const accepted = repository.getSeedMessageRequests().filter((request) => state.acceptedRequests.includes(request.id))
  const userIds = new Set<string>([
    ...seed.map((conversation) => conversation.userId),
    ...accepted.map((request) => request.userId),
    ...state.chatMessages.map((message) => message.userId),
  ])
  const list: ConversationView[] = []
  for (const userId of userIds) {
    const view = getConversation(state, userId)
    if (view && view.messages.length > 0) list.push(view)
  }
  return list.sort((a, b) => b.lastAt.localeCompare(a.lastAt))
}

export function getConversation(state: AppState, userId: string): ConversationView | null {
  const user = getUser(state, userId)
  if (!user) return null
  const seedConversation = repository.getSeedConversations().find((conversation) => conversation.userId === userId)
  const acceptedRequest = repository
    .getSeedMessageRequests()
    .find((request) => request.userId === userId && state.acceptedRequests.includes(request.id))
  const local = state.chatMessages.filter((message) => message.userId === userId)
  const deleted = new Set(state.chatDeleted)
  const reactionsFor = (id: string): { reactionMine: string | null; reactionTheirs: string | null } => {
    const seed = SEED_CHAT_REACTIONS[id]
    const own = state.chatReactions[id]
    return {
      reactionMine: own?.mine ?? seed?.mine ?? null,
      reactionTheirs: own?.theirs ?? seed?.theirs ?? null,
    }
  }
  const messages: ConversationMessage[] = [
    ...(seedConversation?.messages ?? []).map((message) => ({
      id: message.id,
      senderId: message.senderId,
      text: message.text,
      createdAt: message.createdAt,
      read: true,
      replyToId: null,
      kind: message.kind ?? 'text',
      contentId: message.contentId ?? null,
      mediaUrl: message.mediaUrl ?? null,
      posterUrl: message.posterUrl ?? null,
      durationSec: message.durationSec ?? null,
      ...reactionsFor(message.id),
    })),
    ...(acceptedRequest
      ? [
          {
            id: acceptedRequest.id,
            senderId: acceptedRequest.userId,
            text: acceptedRequest.text,
            createdAt: acceptedRequest.createdAt,
            read: true,
            replyToId: null,
            kind: 'text' as const,
            contentId: null,
            mediaUrl: null,
            posterUrl: null,
            durationSec: null,
            ...reactionsFor(acceptedRequest.id),
          },
        ]
      : []),
    ...local.map((message) => ({
      id: message.id,
      senderId: message.senderId,
      text: message.text,
      createdAt: message.createdAt,
      read: message.readAt !== null && message.readAt !== undefined,
      replyToId: message.replyToId ?? null,
      kind: message.kind ?? 'text',
      contentId: message.contentId ?? null,
      mediaUrl: message.mediaUrl ?? null,
      posterUrl: message.posterUrl ?? null,
      durationSec: message.durationSec ?? null,
      ...reactionsFor(message.id),
    })),
  ]
    .filter((message) => !deleted.has(message.id))
    .sort((a, b) => a.createdAt.localeCompare(b.createdAt))
  const last = messages[messages.length - 1]
  const read = state.readChats.includes(userId)
  return {
    user,
    messages,
    lastText: last?.text ?? '',
    lastAt: last?.createdAt ?? '',
    lastFromMe: last?.senderId === state.sessionUserId,
    unread: read ? 0 : (seedConversation?.unread ?? 0) + (acceptedRequest ? 1 : 0),
    online: Boolean(seedConversation?.online),
  }
}

export function getLikedContent(state: AppState): ContentItem[] {
  const all = getAllContent(state)
  return state.likes
    .slice()
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
    .map((like) => all.find((item) => item.id === like.contentId))
    .filter((item): item is ContentItem => Boolean(item))
}

export function getContinueWatching(state: AppState) {
  const all = getAllContent(state)
  return state.watchProgress
    .filter((entry) => !entry.completed)
    .slice()
    .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))
    .map((entry) => ({ ...entry, item: all.find((item) => item.id === entry.contentId) }))
    .filter((entry): entry is typeof entry & { item: ContentItem } => Boolean(entry.item))
}
