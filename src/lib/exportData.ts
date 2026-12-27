import { APP_VERSION } from '../config'
import { repository } from '../data/repository'
import { getSessionUser, getUser } from '../store/selectors'
import type { AppState } from '../types/store'

const EXPORT_FORMAT_VERSION = 1

function localDateStamp(date: Date): string {
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

/** File name for the export, in the browser's local date: vela-data-YYYY-MM-DD.json. */
export function exportFileName(date: Date = new Date()): string {
  return `vela-data-${localDateStamp(date)}.json`
}

/**
 * Everything this device holds for the signed-in profile, as one plain JSON document:
 * likes, saves, follows, comments, uploads, chats, watch history and settings, plus the
 * shelves, playlists, drafts and searches that go with them.
 */
export function buildDataExport(state: AppState, now: Date = new Date()) {
  const me = getSessionUser(state)
  const contents = new Map([...state.uploads, ...repository.getSeedContent()].map((item) => [item.id, item]))
  const contentRef = (id: string) => {
    const item = contents.get(id)
    if (!item) return { contentId: id, missing: true }
    const author = getUser(state, item.authorId)
    return {
      contentId: item.id,
      kind: item.kind,
      ...(item.shapes ? { shapes: item.shapes } : {}),
      title: item.title,
      caption: item.caption,
      author: author ? `@${author.handle}` : null,
    }
  }
  const handleOf = (userId: string) => {
    const user = getUser(state, userId)
    return user ? `@${user.handle}` : userId
  }
  const shelfName = (collectionId: string | null) =>
    collectionId ? (state.collections.find((collection) => collection.id === collectionId)?.name ?? collectionId) : null
  const commentLikes = new Set(state.commentLikes)

  return {
    app: 'Vela',
    appVersion: APP_VERSION,
    formatVersion: EXPORT_FORMAT_VERSION,
    exportedAt: now.toISOString(),
    profile: {
      id: me.id,
      name: me.name,
      handle: me.handle,
      bio: me.bio,
      link: me.link,
      avatarUrl: me.avatarUrl,
    },
    settings: state.settings,
    likes: state.likes
      .slice()
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
      .map((like) => ({ ...contentRef(like.contentId), likedAt: like.createdAt })),
    saves: state.saves
      .slice()
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
      .map((save) => ({ ...contentRef(save.contentId), shelf: shelfName(save.collectionId), savedAt: save.createdAt })),
    follows: state.follows
      .filter((follow) => follow.userId === me.id)
      .map((follow) => ({ user: handleOf(follow.targetId), notify: follow.notify, followedAt: follow.createdAt })),
    comments: state.comments
      .filter((comment) => comment.authorId === me.id)
      .slice()
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
      .map((comment) => ({
        id: comment.id,
        contentId: comment.contentId,
        threadId: comment.threadId,
        parentId: comment.parentId,
        replyToId: comment.replyToId ?? null,
        text: comment.text,
        likes: comment.likeCount + (commentLikes.has(comment.id) ? 1 : 0),
        createdAt: comment.createdAt,
        editedAt: comment.editedAt ?? null,
      })),
    uploads: state.uploads,
    chats: {
      messages: state.chatMessages
        .slice()
        .sort((a, b) => a.createdAt.localeCompare(b.createdAt))
        .map((message) => ({
          id: message.id,
          with: handleOf(message.userId),
          fromMe: message.senderId === me.id,
          kind: message.kind ?? 'text',
          text: message.text,
          contentId: message.contentId ?? null,
          createdAt: message.createdAt,
          readAt: message.readAt ?? null,
        })),
      readChats: state.readChats.map(handleOf),
    },
    watchHistory: state.watchProgress
      .slice()
      .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))
      .map((entry) => ({
        ...contentRef(entry.contentId),
        positionSec: entry.positionSec,
        durationSec: entry.durationSec,
        completed: entry.completed,
        updatedAt: entry.updatedAt,
      })),
    watchSessions: state.watchSessions,
    playlists: state.playlists.map((playlist) => ({
      ...playlist,
      items: playlist.itemIds.map(contentRef),
    })),
    collections: state.collections,
    drafts: state.drafts.map((draft) => ({
      id: draft.id,
      kind: draft.kind,
      shapes: draft.shapes ?? [draft.kind],
      caption: draft.caption,
      visibility: draft.visibility,
      createdAt: draft.createdAt,
      mediaCount: draft.mediaKeys.length,
      trimStartSec: draft.trimStartSec,
      trimEndSec: draft.trimEndSec,
      durationSec: draft.durationSec,
      soundId: draft.soundId,
      mood: draft.mood ?? [],
      location: draft.location,
      commentsEnabled: draft.commentsEnabled,
      collectionIds: draft.collectionIds,
    })),
    followedTags: state.followedTags,
    recentSearches: state.recentSearches,
    feedFeedback: {
      notInterested: state.notInterested,
      reasons: state.feedback,
      lessTopics: state.lessTopics,
      reportedContent: state.reportedContent,
    },
  }
}

export interface ExportResult {
  fileName: string
  bytes: number
}

/**
 * Build the JSON document and hand it to the browser as a real file download.
 * Uses a Blob and a hidden anchor with the download attribute; nothing is sent to a server.
 */
export function downloadDataExport(state: AppState, now: Date = new Date()): ExportResult {
  const fileName = exportFileName(now)
  const json = JSON.stringify(buildDataExport(state, now), null, 2)
  const blob = new Blob([json], { type: 'application/json' })
  const url = URL.createObjectURL(blob)
  const anchor = document.createElement('a')
  anchor.href = url
  anchor.download = fileName
  anchor.rel = 'noopener'
  anchor.style.display = 'none'
  document.body.appendChild(anchor)
  anchor.click()
  anchor.remove()
  window.setTimeout(() => URL.revokeObjectURL(url), 2000)
  return { fileName, bytes: blob.size }
}
