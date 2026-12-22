import type { Collection, Comment, ContentItem, Notification, Playlist, PlaylistItem, SeedConversation, SeedMessageRequest, Sound, User } from '../types/models'
import {
  ALL_SEED_CONTENT,
  COMMENTS,
  CONVERSATIONS,
  CONTENT_BY_ID,
  ME_ID,
  MESSAGE_REQUESTS,
  NOTIFICATIONS,
  PLAYLISTS,
  SOUNDS,
  SYSTEM_COLLECTIONS,
  USERS,
  USERS_BY_HANDLE,
  USERS_BY_ID,
} from './seed'

/**
 * One read interface for app data. Seed and local state now; Supabase later.
 * Screens read through these helpers so the storage source can change without touching UI code.
 */
export interface VelaRepository {
  getUsers(): User[]
  getUser(id: string): User | undefined
  getUserByHandle(handle: string): User | undefined
  getSeedContent(): ContentItem[]
  getSeedContentById(id: string): ContentItem | undefined
  getSeedComments(): Comment[]
  getSeedPlaylists(): Playlist[]
  getSeedNotifications(): Notification[]
  getSeedConversations(): SeedConversation[]
  getSeedMessageRequests(): SeedMessageRequest[]
  getSounds(): Sound[]
  getSystemCollections(): Collection[]
  getSeedFollows(): Array<{ userId: string; targetId: string }>
  getPlaylistItems(playlist: Playlist): PlaylistItem[]
}

const SEED_FOLLOWS = [
  { userId: ME_ID, targetId: 'u_maya' },
  { userId: ME_ID, targetId: 'u_sam' },
  { userId: ME_ID, targetId: 'u_priya' },
]

export const seedRepository: VelaRepository = {
  getUsers: () => USERS,
  getUser: (id) => USERS_BY_ID[id],
  getUserByHandle: (handle) => USERS_BY_HANDLE[handle.replace(/^@/, '').toLowerCase()],
  getSeedContent: () => ALL_SEED_CONTENT,
  getSeedContentById: (id) => CONTENT_BY_ID[id],
  getSeedComments: () => COMMENTS,
  getSeedPlaylists: () => PLAYLISTS,
  getSeedNotifications: () => NOTIFICATIONS,
  getSeedConversations: () => CONVERSATIONS,
  getSeedMessageRequests: () => MESSAGE_REQUESTS,
  getSounds: () => SOUNDS,
  getSystemCollections: () => SYSTEM_COLLECTIONS,
  getSeedFollows: () => SEED_FOLLOWS,
  getPlaylistItems: (playlist) =>
    playlist.itemIds.map((contentId, position) => ({
      id: `${playlist.id}_${contentId}`,
      playlistId: playlist.id,
      contentId,
      position,
    })),
}

export const repository: VelaRepository = seedRepository
