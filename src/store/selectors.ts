import { repository } from '../data/repository'
import { hashString, seedLikeCount } from '../lib/rank'
import type { Comment, ContentItem, User } from '../types/models'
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

export function isSaved(state: AppState, contentId: string): boolean {
  return state.saves.some((save) => save.contentId === contentId)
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

/** Seed comments merged with local comments and local like state. */
export function getCommentsFor(state: AppState, threadId: string): Comment[] {
  const seed = repository.getSeedComments().filter((comment) => comment.threadId === threadId)
  const local = state.comments.filter((comment) => comment.threadId === threadId)
  return [...seed, ...local]
    .map((comment) => {
      const liked = state.commentLikes.includes(comment.id)
      return {
        ...comment,
        likedByMe: liked || comment.likedByMe,
      }
    })
    .sort((a, b) => a.createdAt.localeCompare(b.createdAt))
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

/** Content authored by a user, newest first. */
export function getContentByAuthor(state: AppState, userId: string, kind?: ContentItem['kind']): ContentItem[] {
  return getAllContent(state)
    .filter((item) => item.authorId === userId && (kind ? item.kind === kind : item.kind !== 'story'))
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

export function unreadNotifications(state: AppState, userId: string) {
  return repository
    .getSeedNotifications()
    .filter((notification) => notification.actorId !== userId)
    .map((notification) => ({ ...notification, read: notification.read || state.notificationsRead.includes(notification.id) }))
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
}

export function getSavedContent(state: AppState): ContentItem[] {
  const all = getAllContent(state)
  return state.saves
    .slice()
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
    .map((save) => all.find((item) => item.id === save.contentId))
    .filter((item): item is ContentItem => Boolean(item))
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
