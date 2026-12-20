import type { ContentItem, Post, Short, Story, Video } from '../../types/models'

/**
 * Seed content is empty on main while no media files are stored in the repo.
 * The encoded clips, photos and posters exist only in the local worktree under public/media.
 * Items are added back here once those files are on main, so no screen can point at a missing file.
 */
export const POSTS: Post[] = []
export const SHORTS: Short[] = []
export const VIDEOS: Video[] = []
export const STORIES: Story[] = []

export const ALL_SEED_CONTENT: ContentItem[] = [...POSTS, ...SHORTS, ...VIDEOS, ...STORIES]

export const CONTENT_BY_ID: Record<string, ContentItem> = Object.fromEntries(
  ALL_SEED_CONTENT.map((item) => [item.id, item]),
)
