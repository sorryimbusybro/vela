import type { Collection, Playlist } from '../../types/models'

export const PLAYLISTS: Playlist[] = [
  {
    id: 'pl_slow_mornings',
    ownerId: 'u_maya',
    title: 'Slow Mornings',
    description: 'Coffee, light, and nothing urgent.',
    visibility: 'public',
    itemIds: [],
    createdAt: '2026-11-02T08:00:00.000Z',
    updatedAt: '2026-12-18T08:00:00.000Z',
  },
  {
    id: 'pl_city_in_motion',
    ownerId: 'u_diego',
    title: 'City in Motion',
    description: 'Running routes and the streets they go through.',
    visibility: 'public',
    itemIds: [],
    createdAt: '2026-10-19T07:00:00.000Z',
    updatedAt: '2026-12-17T18:00:00.000Z',
  },
  {
    id: 'pl_trail_notes',
    ownerId: 'u_sam',
    title: 'Trail Notes',
    description: 'Camping clips and quiet places.',
    visibility: 'public',
    itemIds: [],
    createdAt: '2026-09-08T09:00:00.000Z',
    updatedAt: '2026-12-16T09:00:00.000Z',
  },
  {
    id: 'pl_after_11pm',
    ownerId: 'u_noor',
    title: 'After 11pm',
    description: 'Things to watch when you should be asleep.',
    visibility: 'public',
    itemIds: [],
    createdAt: '2026-11-21T23:00:00.000Z',
    updatedAt: '2026-12-14T23:00:00.000Z',
  },
]

export const SYSTEM_COLLECTIONS: Collection[] = [
  { id: 'col_watch_later', name: 'Watch later', createdAt: '2026-01-01T00:00:00.000Z', isSystem: true },
  { id: 'col_liked', name: 'Liked', createdAt: '2026-01-01T00:00:00.000Z', isSystem: true },
  { id: 'col_saved', name: 'Saved', createdAt: '2026-01-01T00:00:00.000Z', isSystem: true },
]
