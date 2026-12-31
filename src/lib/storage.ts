import type { AppState, StoredEnvelope } from '../types/store'
import type { Community, CommunityMembership, CommunityRemoval, CommunityReport, ContentItem } from '../types/models'

/**
 * One versioned JSON envelope.
 * v3 holds the full demo state. The communities data lives in its own key (see below) so a
 * damaged communities value can never take the rest of the app down with it.
 * Older keys (vela:v1) are dropped. vela:v2 is read once and migrated on first write.
 */
export const STORAGE_KEY = 'vela:v3'
export const STORAGE_VERSION = 3
export const LEGACY_STORAGE_KEYS = ['vela:v1', 'vela:v2']
const MIGRATE_FROM_V2 = 'vela:v2'

/** Communities, memberships, community posts, removals and reports live together in one key. */
export const COMMUNITY_KEY = 'vela:communities:v1'
export const COMMUNITY_VERSION = 1

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function readEnvelopeAt(key: string, acceptedVersions: number[]): Partial<AppState> | null {
  try {
    const raw = localStorage.getItem(key)
    if (!raw) return null
    const parsed: unknown = JSON.parse(raw)
    if (!isRecord(parsed)) return null
    if (typeof parsed.version !== 'number' || !acceptedVersions.includes(parsed.version)) return null
    if (!isRecord(parsed.state)) return null
    return parsed.state as Partial<AppState>
  } catch {
    return null
  }
}

/**
 * Returns stored state only when the envelope version and shape match. Otherwise null.
 * A v2 envelope from piece 27 is accepted once so the upgrade keeps likes, follows and uploads.
 */
export function readStoredState(): Partial<AppState> | null {
  const current = readEnvelopeAt(STORAGE_KEY, [STORAGE_VERSION])
  if (current) return current
  return readEnvelopeAt(MIGRATE_FROM_V2, [2, STORAGE_VERSION])
}

/** Community fields are written to COMMUNITY_KEY, never into the main envelope. */
export type CommunitySlice = Pick<AppState, 'communities' | 'communityMemberships' | 'communityPosts' | 'communityRemovals' | 'communityReports'>

export interface StoredCommunityData {
  version: number
  communities: Community[]
  memberships: CommunityMembership[]
  posts: ContentItem[]
  removals: CommunityRemoval[]
  reports: CommunityReport[]
}

export function writeStoredState(state: AppState): void {
  // Community fields go to their own key, never into the main envelope.
  const rest: Record<string, unknown> = { ...state }
  delete rest.communities
  delete rest.communityMemberships
  delete rest.communityPosts
  delete rest.communityRemovals
  delete rest.communityReports
  const envelope: StoredEnvelope = { version: STORAGE_VERSION, state: rest as unknown as AppState }
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(envelope))
    localStorage.removeItem(MIGRATE_FROM_V2)
  } catch {
    // Private mode or full storage: the state still applies for this session.
  }
  const data: StoredCommunityData = {
    version: COMMUNITY_VERSION,
    communities: state.communities,
    memberships: state.communityMemberships,
    posts: state.communityPosts,
    removals: state.communityRemovals,
    reports: state.communityReports,
  }
  try {
    localStorage.setItem(COMMUNITY_KEY, JSON.stringify(data))
  } catch {
    // Private mode or full storage: communities stay for this session only.
  }
}

export function clearStoredState(): void {
  try {
    localStorage.removeItem(STORAGE_KEY)
    localStorage.removeItem(COMMUNITY_KEY)
    for (const key of LEGACY_STORAGE_KEYS) localStorage.removeItem(key)
  } catch {
    // Nothing to clear.
  }
}

/**
 * Read the communities key. Any parse error, wrong version or broken entry returns null so the
 * store falls back to the seed communities instead of a blank screen.
 */
export function readStoredCommunityData(): StoredCommunityData | null {
  try {
    const raw = localStorage.getItem(COMMUNITY_KEY)
    if (!raw) return null
    const parsed: unknown = JSON.parse(raw)
    if (!isRecord(parsed) || parsed.version !== COMMUNITY_VERSION) return null
    if (!Array.isArray(parsed.communities) || !Array.isArray(parsed.memberships) || !Array.isArray(parsed.posts)) return null
    const communitiesOk = parsed.communities.every(
      (entry) =>
        isRecord(entry) &&
        typeof entry.id === 'string' &&
        typeof entry.slug === 'string' &&
        typeof entry.name === 'string' &&
        Array.isArray(entry.rules) &&
        Array.isArray(entry.memberIds) &&
        Array.isArray(entry.moderatorIds),
    )
    const membershipsOk = parsed.memberships.every(
      (entry) => isRecord(entry) && typeof entry.communityId === 'string' && typeof entry.userId === 'string',
    )
    const postsOk = parsed.posts.every((entry) => isRecord(entry) && typeof entry.id === 'string' && typeof entry.communityId === 'string')
    if (!communitiesOk || !membershipsOk || !postsOk) return null
    return {
      version: COMMUNITY_VERSION,
      communities: parsed.communities as Community[],
      memberships: parsed.memberships as CommunityMembership[],
      posts: parsed.posts as ContentItem[],
      removals: Array.isArray(parsed.removals) ? (parsed.removals as CommunityRemoval[]) : [],
      reports: Array.isArray(parsed.reports) ? (parsed.reports as CommunityReport[]) : [],
    }
  } catch {
    return null
  }
}

/** Optional helper for other tabs or debug tools. */
export function readEnvelope(): StoredEnvelope | null {
  try {
    const raw = localStorage.getItem(STORAGE_KEY) ?? localStorage.getItem(MIGRATE_FROM_V2)
    if (!raw) return null
    const parsed: unknown = JSON.parse(raw)
    if (!isRecord(parsed) || !isRecord(parsed.state)) return null
    if (parsed.version !== STORAGE_VERSION && parsed.version !== 2) return null
    return parsed as unknown as StoredEnvelope
  } catch {
    return null
  }
}
