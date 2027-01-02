import { avatarUrl, mediaUrl } from './media'
import { dayKey } from './time'
import type { Notification } from '../types/models'
import type {
  Channel,
  ChannelBell,
  ChannelInvite,
  ChannelLinkCard,
  ChannelMember,
  ChannelPoll,
  ChannelPollOption,
  ChannelPollVote,
  ChannelPost,
  ChannelPostKind,
  ChannelReaction,
} from '../types/models'

/** Local storage key for channels, posts, members, bells, reactions, poll votes and invites. */
export const CHANNELS_KEY = 'vela:channels:v1'
export const CHANNELS_VERSION = 1
export { CHANNEL_BELLS } from '../types/models'
const UPDATE_EVENT = 'vela:channels'

/** Caps from the piece 31 brief. */
export const CHANNEL_TEXT_MAX = 1000
export const CHANNEL_NAME_MAX = 40
export const CHANNEL_DESCRIPTION_MAX = 200
export const CHANNEL_POLL_QUESTION_MAX = 120
export const CHANNEL_POLL_OPTION_MAX = 60
export const CHANNEL_POLL_OPTIONS_MIN = 2
export const CHANNEL_POLL_OPTIONS_MAX = 4
export const CHANNEL_POLL_HOURS = 24
/** Non-members can read this many days of history. Older posts sit behind Join. */
export const CHANNEL_HISTORY_DAYS = 30
/** A creator needs this many followers to open a channel. */
export const CHANNEL_MIN_FOLLOWERS = 100
/** Hard cap on the whole invite store, and one invite per channel ever. */
export const CHANNEL_INVITES_MAX = 50
/** Reaction set: fixed six, one per person per post. */
export const CHANNEL_REACTIONS = ['❤️', '😂', '🔥', '👏', '😮', '🙌'] as const

export interface ChannelsData {
  channels: Channel[]
  posts: ChannelPost[]
  members: ChannelMember[]
  reactions: ChannelReaction[]
  pollVotes: ChannelPollVote[]
  invites: ChannelInvite[]
  reportedChannelIds: string[]
}

const EMPTY_DATA: ChannelsData = {
  channels: [],
  posts: [],
  members: [],
  reactions: [],
  pollVotes: [],
  invites: [],
  reportedChannelIds: [],
}

// ---------- small guards ----------
function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}
function str(value: unknown, fallback = ''): string {
  return typeof value === 'string' ? value : fallback
}
function strOrNull(value: unknown): string | null {
  return typeof value === 'string' ? value : null
}
function numOrNull(value: unknown): number | null {
  return typeof value === 'number' && Number.isFinite(value) ? value : null
}
function isoOr(value: unknown, fallback: string): string {
  if (typeof value === 'string' && !Number.isNaN(new Date(value).getTime())) return value
  return fallback
}
function isBell(value: unknown): value is ChannelBell {
  return value === 'all' || value === 'some' || value === 'none'
}
function isPostKind(value: unknown): value is ChannelPostKind {
  return value === 'text' || value === 'image' || value === 'video' || value === 'voice' || value === 'poll' || value === 'link'
}
function randomId(prefix: string): string {
  try {
    if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') return `${prefix}_${crypto.randomUUID()}`
  } catch {
    // Fall through to the time based id.
  }
  return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 10)}`
}
function cleanText(value: unknown, max: number): string {
  return str(value).replace(/\s+/g, ' ').trim().slice(0, max)
}

// ---------- seed (demo) data ----------
function seedPoll(question: string, labels: string[], closesAt: string, closed = false): ChannelPoll {
  return {
    question,
    options: labels.map((label, index) => ({ id: `opt_${index + 1}`, label })),
    closesAt,
    closedAt: closed ? closesAt : null,
  }
}

function seedPost(
  id: string,
  channelId: string,
  authorId: string,
  kind: ChannelPostKind,
  createdAt: string,
  extra: Partial<ChannelPost> = {},
): ChannelPost {
  return {
    id,
    channelId,
    authorId,
    kind,
    text: '',
    createdAt,
    mediaUrl: null,
    posterUrl: null,
    durationSec: null,
    link: null,
    poll: null,
    ...extra,
  }
}

/**
 * Demo channels for creators the local user follows (Maya, Priya, Sam). They ship with the app so
 * the surface is not empty on first load. Marked isSeed and labelled Demo in the UI.
 */
export function buildSeedData(now: number = Date.now()): ChannelsData {
  const ago = (days: number, hours = 0) => new Date(now - days * 86400000 - hours * 3600000).toISOString()
  const channels: Channel[] = [
    {
      id: 'ch_maya',
      handle: 'maya.brews',
      name: 'Maya Chen',
      ownerId: 'u_maya',
      description: 'Espresso notes, market finds and first looks at new videos.',
      avatarUrl: avatarUrl('a-maya'),
      createdAt: ago(120),
      isSeed: true,
    },
    {
      id: 'ch_priya',
      handle: 'priya.kodak',
      name: 'Priya Nair',
      ownerId: 'u_priya',
      description: 'Film rolls, darkroom tests and photo walks.',
      avatarUrl: avatarUrl('a-priya'),
      createdAt: ago(90),
      isSeed: true,
    },
    {
      id: 'ch_sam',
      handle: 'sam.on.trail',
      name: 'Sam Whitaker',
      ownerId: 'u_sam',
      description: 'Trail reports, gear checks and the next trip date.',
      avatarUrl: avatarUrl('a-sam'),
      createdAt: ago(75),
      isSeed: true,
    },
  ]

  const member = (channelId: string, userId: string, daysAgo: number, bell: ChannelBell = 'some'): ChannelMember => ({
    channelId,
    userId,
    joinedAt: ago(daysAgo),
    bell,
    muted: false,
    lastReadAt: null,
  })
  const members: ChannelMember[] = [
    member('ch_maya', 'u_lena', 40),
    member('ch_maya', 'u_diego', 30),
    member('ch_maya', 'u_noor', 20, 'all'),
    member('ch_maya', 'u_kenji', 12),
    member('ch_maya', 'u_ava', 5),
    member('ch_maya', 'u_marcus', 2),
    member('ch_priya', 'u_maya', 35),
    member('ch_priya', 'u_lena', 25),
    member('ch_priya', 'u_sam', 18, 'all'),
    member('ch_priya', 'u_kenji', 9),
    member('ch_priya', 'u_wren', 3),
    member('ch_sam', 'u_diego', 28),
    member('ch_sam', 'u_noor', 15),
    member('ch_sam', 'u_maya', 10, 'all'),
    member('ch_sam', 'u_devon', 4),
    member('ch_sam', 'u_ava', 1),
  ]

  const posts: ChannelPost[] = [
    // Maya (ch_maya). The 45 day old post is older than 30 days on purpose.
    seedPost('chp_maya_1', 'ch_maya', 'u_maya', 'text', ago(0, 3), {
      text: 'New video is up tomorrow: dialing in a new espresso blend at nine bars. Three tries, one winner.',
    }),
    seedPost('chp_maya_2', 'ch_maya', 'u_maya', 'image', ago(3), {
      text: 'This morning pour. The crema finally held.',
      mediaUrl: mediaUrl('photos/p01.jpg'),
    }),
    seedPost('chp_maya_3', 'ch_maya', 'u_maya', 'poll', ago(0, 5), {
      text: 'Which one should I film next?',
      poll: seedPoll('Next brew method', ['Pour over', 'AeroPress', 'Moka pot'], new Date(now + 19 * 3600000).toISOString()),
    }),
    seedPost('chp_maya_4', 'ch_maya', 'u_maya', 'video', ago(8), {
      text: 'Thirty seconds of the morning rush on the bar.',
      mediaUrl: mediaUrl('videos/v02.mp4'),
      posterUrl: mediaUrl('videos/v02.jpg'),
      durationSec: 32,
    }),
    seedPost('chp_maya_5', 'ch_maya', 'u_maya', 'link', ago(12), {
      text: 'The beans I keep coming back to.',
      link: { url: 'https://github.com/sorryimbusybro/vela', title: 'Vela on GitHub', description: 'This demo app is open source. Read the code and the plan.' },
    }),
    seedPost('chp_maya_6', 'ch_maya', 'u_maya', 'text', ago(45), {
      text: 'Older post: the first market run of the year. Only members can see posts older than 30 days.',
    }),

    // Priya (ch_priya)
    seedPost('chp_priya_1', 'ch_priya', 'u_priya', 'voice', ago(1, 5), {
      text: 'Voice note from the darkroom.',
      mediaUrl: mediaUrl('sounds/snd_low_tide.mp3'),
      durationSec: 24,
    }),
    seedPost('chp_priya_2', 'ch_priya', 'u_priya', 'image', ago(4), {
      text: 'Roll 14, frame 8. Portra 400 at box speed.',
      mediaUrl: mediaUrl('photos/p11.jpg'),
    }),
    seedPost('chp_priya_3', 'ch_priya', 'u_priya', 'text', ago(6), {
      text: 'Photo walk this Sunday at the old market. Bring one camera and one roll.',
    }),
    seedPost('chp_priya_4', 'ch_priya', 'u_priya', 'poll', ago(2, 4), {
      text: 'Where should the next walk go?',
      poll: seedPoll('Next photo walk', ['Old market', 'Harbour', 'Hill trail', 'Station'], new Date(now - 2 * 86400000 + 20 * 3600000).toISOString(), true),
    }),

    // Sam (ch_sam)
    seedPost('chp_sam_1', 'ch_sam', 'u_sam', 'image', ago(2), {
      text: 'Camp spot from Friday. No signal, clear sky.',
      mediaUrl: mediaUrl('photos/p32.jpg'),
    }),
    seedPost('chp_sam_2', 'ch_sam', 'u_sam', 'text', ago(5), {
      text: 'Trail is muddy past the second bridge. Waterproof shoes or turn back.',
    }),
    seedPost('chp_sam_3', 'ch_sam', 'u_sam', 'poll', ago(0, 8), {
      text: 'Next trip date?',
      poll: seedPoll('Next trip', ['Saturday', 'Sunday'], new Date(now + 20 * 3600000).toISOString()),
    }),
  ]

  // Demo reactions (seed people only; the local user has none until they tap).
  const reactions: ChannelReaction[] = []
  const react = (postId: string, userIds: string[], emoji: string, daysAgo: number) => {
    for (const userId of userIds) reactions.push({ postId, userId, emoji, createdAt: ago(daysAgo, 1) })
  }
  react('chp_maya_1', ['u_lena', 'u_diego', 'u_noor'], '🔥', 0)
  react('chp_maya_1', ['u_kenji'], '❤️', 0)
  react('chp_maya_2', ['u_lena', 'u_ava', 'u_marcus', 'u_noor'], '❤️', 2)
  react('chp_maya_2', ['u_diego'], '👏', 2)
  react('chp_maya_4', ['u_lena', 'u_kenji'], '🔥', 7)
  react('chp_maya_4', ['u_noor'], '😮', 7)
  react('chp_priya_1', ['u_maya', 'u_sam'], '❤️', 1)
  react('chp_priya_1', ['u_lena'], '👏', 1)
  react('chp_priya_2', ['u_maya', 'u_lena', 'u_kenji', 'u_wren'], '❤️', 3)
  react('chp_sam_1', ['u_diego', 'u_noor', 'u_maya', 'u_ava'], '🔥', 1)
  react('chp_sam_1', ['u_devon'], '🙌', 1)

  // Demo poll votes, one per seed member.
  const pollVotes: ChannelPollVote[] = []
  const vote = (postId: string, optionId: string, userIds: string[], daysAgo: number) => {
    for (const userId of userIds) pollVotes.push({ postId, userId, optionId, createdAt: ago(daysAgo) })
  }
  vote('chp_maya_3', 'opt_1', ['u_lena', 'u_kenji', 'u_marcus'], 1)
  vote('chp_maya_3', 'opt_2', ['u_diego', 'u_noor'], 1)
  vote('chp_maya_3', 'opt_3', ['u_ava'], 1)
  vote('chp_priya_4', 'opt_1', ['u_maya', 'u_lena', 'u_wren'], 2)
  vote('chp_priya_4', 'opt_2', ['u_sam', 'u_kenji'], 2)
  vote('chp_sam_3', 'opt_1', ['u_diego', 'u_maya'], 0)
  vote('chp_sam_3', 'opt_2', ['u_noor', 'u_ava', 'u_devon'], 0)

  // One demo invite addressed to the local user. No channel can send a second invite.
  const invites: ChannelInvite[] = [
    { id: 'inv_seed_maya', channelId: 'ch_maya', fromUserId: 'u_maya', toUserId: 'u_me', createdAt: ago(1, 6) },
  ]

  return { channels, posts, members, reactions, pollVotes, invites, reportedChannelIds: [] }
}

// ---------- storage ----------
function sanitizePoll(value: unknown, createdAt: string): ChannelPoll | null {
  if (!isRecord(value)) return null
  const question = cleanText(value.question, CHANNEL_POLL_QUESTION_MAX)
  const rawOptions = Array.isArray(value.options) ? value.options : []
  const options: ChannelPollOption[] = []
  for (const entry of rawOptions) {
    if (!isRecord(entry)) continue
    const id = str(entry.id)
    const label = cleanText(entry.label, CHANNEL_POLL_OPTION_MAX)
    if (!id || !label) continue
    options.push({ id, label })
    if (options.length > CHANNEL_POLL_OPTIONS_MAX) break
  }
  if (!question || options.length < CHANNEL_POLL_OPTIONS_MIN) return null
  const fallbackClose = new Date(new Date(createdAt).getTime() + CHANNEL_POLL_HOURS * 3600000).toISOString()
  return {
    question,
    options,
    closesAt: isoOr(value.closesAt, fallbackClose),
    closedAt: value.closedAt ? isoOr(value.closedAt, '') || null : null,
  }
}

function sanitizeLink(value: unknown): ChannelLinkCard | null {
  if (!isRecord(value)) return null
  const url = str(value.url).trim().slice(0, 500)
  if (!/^https?:\/\//i.test(url)) return null
  return {
    url,
    title: cleanText(value.title, 80),
    description: cleanText(value.description, 160),
  }
}

function sanitizePost(value: unknown, fallbackIso: string): ChannelPost | null {
  if (!isRecord(value)) return null
  const id = str(value.id)
  const channelId = str(value.channelId)
  const authorId = str(value.authorId)
  const kind = value.kind
  if (!id || !channelId || !authorId || !isPostKind(kind)) return null
  const createdAt = isoOr(value.createdAt, fallbackIso)
  const text = str(value.text).slice(0, CHANNEL_TEXT_MAX)
  const poll = kind === 'poll' ? sanitizePoll(value.poll, createdAt) : null
  if (kind === 'poll' && !poll) return null
  const link = kind === 'link' ? sanitizeLink(value.link) : null
  if (kind === 'link' && !link) return null
  const mediaUrlValue = strOrNull(value.mediaUrl)
  if ((kind === 'image' || kind === 'video' || kind === 'voice') && !mediaUrlValue) return null
  if (kind === 'text' && !text.trim()) return null
  return {
    id,
    channelId,
    authorId,
    kind,
    text,
    createdAt,
    mediaUrl: mediaUrlValue,
    posterUrl: strOrNull(value.posterUrl),
    durationSec: numOrNull(value.durationSec),
    link,
    poll,
  }
}

/** Parse the stored envelope. Returns null for missing, corrupt or wrong-shape data. */
function parseStored(raw: string | null): ChannelsData | null {
  if (!raw) return null
  let parsed: unknown
  try {
    parsed = JSON.parse(raw)
  } catch {
    return null
  }
  if (!isRecord(parsed) || parsed.version !== CHANNELS_VERSION) return null
  if (!Array.isArray(parsed.channels) || !Array.isArray(parsed.posts) || !Array.isArray(parsed.members)) return null
  const nowIso = new Date().toISOString()
  const channels: Channel[] = []
  const channelIds = new Set<string>()
  for (const entry of parsed.channels) {
    if (!isRecord(entry)) continue
    const id = str(entry.id)
    const handle = str(entry.handle)
    const ownerId = str(entry.ownerId)
    if (!id || !handle || !ownerId || channelIds.has(id)) continue
    channelIds.add(id)
    channels.push({
      id,
      handle,
      name: cleanText(entry.name, CHANNEL_NAME_MAX) || handle,
      ownerId,
      description: cleanText(entry.description, CHANNEL_DESCRIPTION_MAX),
      avatarUrl: strOrNull(entry.avatarUrl),
      createdAt: isoOr(entry.createdAt, nowIso),
      ...(entry.isSeed === true ? { isSeed: true } : {}),
    })
  }
  const posts: ChannelPost[] = []
  const postIds = new Set<string>()
  for (const entry of Array.isArray(parsed.posts) ? parsed.posts : []) {
    const post = sanitizePost(entry, nowIso)
    if (!post || postIds.has(post.id) || !channelIds.has(post.channelId)) continue
    postIds.add(post.id)
    posts.push(post)
  }
  const postById = new Map(posts.map((post) => [post.id, post]))
  const members: ChannelMember[] = []
  const memberKeys = new Set<string>()
  for (const entry of Array.isArray(parsed.members) ? parsed.members : []) {
    if (!isRecord(entry)) continue
    const channelId = str(entry.channelId)
    const userId = str(entry.userId)
    const key = `${channelId}|${userId}`
    if (!channelIds.has(channelId) || !userId || memberKeys.has(key)) continue
    memberKeys.add(key)
    members.push({
      channelId,
      userId,
      joinedAt: isoOr(entry.joinedAt, nowIso),
      bell: isBell(entry.bell) ? entry.bell : 'some',
      muted: entry.muted === true,
      lastReadAt: entry.lastReadAt ? isoOr(entry.lastReadAt, '') || null : null,
    })
  }
  const reactions: ChannelReaction[] = []
  const reactionKeys = new Set<string>()
  for (const entry of Array.isArray(parsed.reactions) ? parsed.reactions : []) {
    if (!isRecord(entry)) continue
    const postId = str(entry.postId)
    const userId = str(entry.userId)
    const emoji = str(entry.emoji)
    if (!postById.has(postId) || !userId || !CHANNEL_REACTIONS.includes(emoji as (typeof CHANNEL_REACTIONS)[number])) continue
    // One reaction per person per post: first valid entry wins.
    if (reactionKeys.has(`${postId}|${userId}`)) continue
    reactionKeys.add(`${postId}|${userId}`)
    reactions.push({ postId, userId, emoji, createdAt: isoOr(entry.createdAt, nowIso) })
  }
  const pollVotes: ChannelPollVote[] = []
  const voteKeys = new Set<string>()
  for (const entry of Array.isArray(parsed.pollVotes) ? parsed.pollVotes : []) {
    if (!isRecord(entry)) continue
    const postId = str(entry.postId)
    const userId = str(entry.userId)
    const optionId = str(entry.optionId)
    const post = postById.get(postId)
    if (!post || !post.poll || !userId || !post.poll.options.some((option) => option.id === optionId)) continue
    if (voteKeys.has(`${postId}|${userId}`)) continue
    voteKeys.add(`${postId}|${userId}`)
    pollVotes.push({ postId, userId, optionId, createdAt: isoOr(entry.createdAt, nowIso) })
  }
  const invites: ChannelInvite[] = []
  const inviteChannels = new Set<string>()
  for (const entry of Array.isArray(parsed.invites) ? parsed.invites : []) {
    if (!isRecord(entry)) continue
    const id = str(entry.id)
    const channelId = str(entry.channelId)
    const fromUserId = str(entry.fromUserId)
    const toUserId = str(entry.toUserId)
    if (!id || !channelIds.has(channelId) || !fromUserId || !toUserId) continue
    // Hard caps: one invite per channel ever, never two invites from the same channel, and a fixed store size.
    if (inviteChannels.has(channelId)) continue
    if (invites.length >= CHANNEL_INVITES_MAX) continue
    inviteChannels.add(channelId)
    invites.push({ id, channelId, fromUserId, toUserId, createdAt: isoOr(entry.createdAt, nowIso) })
  }
  const reportedChannelIds = (Array.isArray(parsed.reportedChannelIds) ? parsed.reportedChannelIds : [])
    .filter((id): id is string => typeof id === 'string' && channelIds.has(id))
  return { channels, posts, members, reactions, pollVotes, invites, reportedChannelIds }
}

let snapshot: ChannelsData | null = null
let corrupt = false
let storageBound = false

function loadInitial(): ChannelsData {
  let raw: string | null = null
  try {
    raw = localStorage.getItem(CHANNELS_KEY)
  } catch {
    raw = null
  }
  if (raw === null) {
    // Fresh browser: start with the demo channels. Nothing is joined.
    corrupt = false
    return buildSeedData()
  }
  const parsed = parseStored(raw)
  if (parsed) {
    corrupt = false
    return parsed
  }
  // Corrupt or wrong shape: fall back to empty, never crash. Settings, Data has the reset row.
  corrupt = true
  return { ...EMPTY_DATA }
}

function notify(): void {
  try {
    window.dispatchEvent(new Event(UPDATE_EVENT))
  } catch {
    // No window: nothing to notify.
  }
}

export function getChannelsData(): ChannelsData {
  if (!snapshot) {
    if (!storageBound) {
      storageBound = true
      try {
        window.addEventListener('storage', (event) => {
          if (event.key === CHANNELS_KEY || event.key === null) {
            snapshot = null
            corrupt = false
            snapshot = loadInitial()
            notify()
          }
        })
      } catch {
        // No window.
      }
    }
    snapshot = loadInitial()
  }
  return snapshot
}

export function subscribeChannels(listener: () => void): () => void {
  try {
    window.addEventListener(UPDATE_EVENT, listener)
  } catch {
    // No window.
  }
  return () => {
    try {
      window.removeEventListener(UPDATE_EVENT, listener)
    } catch {
      // No window.
    }
  }
}

/** True when the stored key could not be read and the app fell back to empty channel data. */
export function isChannelsDataCorrupt(): boolean {
  getChannelsData()
  return corrupt
}

function persist(next: ChannelsData): void {
  snapshot = next
  corrupt = false
  try {
    localStorage.setItem(CHANNELS_KEY, JSON.stringify({ version: CHANNELS_VERSION, ...next }))
  } catch {
    // Storage full or blocked: the change still applies for this session.
  }
  notify()
}

/** Remove the stored key and put the demo channels back. */
export function resetChannelsData(now: number = Date.now()): void {
  try {
    localStorage.removeItem(CHANNELS_KEY)
  } catch {
    // Nothing to remove.
  }
  persist(buildSeedData(now))
}

// ---------- read selectors ----------
export function getChannelById(data: ChannelsData, channelId: string): Channel | undefined {
  return data.channels.find((channel) => channel.id === channelId)
}
export function getChannelByHandle(data: ChannelsData, handle: string): Channel | undefined {
  const clean = handle.replace(/^@/, '').toLowerCase()
  return data.channels.find((channel) => channel.handle.toLowerCase() === clean)
}
export function getChannelByOwner(data: ChannelsData, ownerId: string): Channel | undefined {
  return data.channels.find((channel) => channel.ownerId === ownerId)
}
export function getMembership(data: ChannelsData, channelId: string, userId: string): ChannelMember | undefined {
  return data.members.find((entry) => entry.channelId === channelId && entry.userId === userId)
}
export function isChannelMember(data: ChannelsData, channelId: string, userId: string): boolean {
  return !!getMembership(data, channelId, userId)
}
export function channelMemberCount(data: ChannelsData, channel: Channel): number {
  return data.members.filter((entry) => entry.channelId === channel.id && entry.userId !== channel.ownerId).length
}
/** Joined channels for one person, most recent post first. */
export function joinedChannels(data: ChannelsData, userId: string): Channel[] {
  const ids = new Set(data.members.filter((entry) => entry.userId === userId).map((entry) => entry.channelId))
  return data.channels
    .filter((channel) => ids.has(channel.id))
    .map((channel) => ({ channel, last: lastPostTime(data, channel.id) }))
    .sort((a, b) => b.last.localeCompare(a.last))
    .map((entry) => entry.channel)
}
export function channelPosts(data: ChannelsData, channelId: string): ChannelPost[] {
  return data.posts.filter((post) => post.channelId === channelId).sort((a, b) => b.createdAt.localeCompare(a.createdAt))
}
function lastPostTime(data: ChannelsData, channelId: string): string {
  let latest = ''
  for (const post of data.posts) if (post.channelId === channelId && post.createdAt > latest) latest = post.createdAt
  return latest
}
export function lastPostFor(data: ChannelsData, channelId: string): ChannelPost | undefined {
  return channelPosts(data, channelId)[0]
}
export function postsSince(data: ChannelsData, channelId: string, sinceIso: string | null): number {
  if (!sinceIso) return 0
  return data.posts.filter((post) => post.channelId === channelId && post.createdAt > sinceIso).length
}
/** Posts since the last time the member opened the channel page. Muted channels count 0. */
export function channelUnreadCount(data: ChannelsData, channelId: string, userId: string): number {
  const membership = getMembership(data, channelId, userId)
  if (!membership || membership.muted) return 0
  return postsSince(data, channelId, membership.lastReadAt ?? membership.joinedAt)
}
export function totalChannelUnread(data: ChannelsData, userId: string): number {
  let total = 0
  for (const membership of data.members) {
    if (membership.userId === userId) total += channelUnreadCount(data, membership.channelId, userId)
  }
  return total
}
/** Non-members read posts from the last 30 days. Members read everything. */
export function visiblePosts(data: ChannelsData, channel: Channel, userId: string, now: number = Date.now()): { visible: ChannelPost[]; hiddenCount: number } {
  const all = channelPosts(data, channel.id)
  if (isChannelMember(data, channel.id, userId)) return { visible: all, hiddenCount: 0 }
  const cutoff = new Date(now - CHANNEL_HISTORY_DAYS * 86400000).toISOString()
  const visible = all.filter((post) => post.createdAt >= cutoff)
  return { visible, hiddenCount: all.length - visible.length }
}
export interface ReactionTally {
  emoji: string
  count: number
  mine: boolean
}
/** Counts only, in the fixed reaction order. Who reacted is never shown. */
export function reactionTallies(data: ChannelsData, postId: string, userId: string): ReactionTally[] {
  const counts = new Map<string, number>()
  let mine: string | null = null
  for (const reaction of data.reactions) {
    if (reaction.postId !== postId) continue
    counts.set(reaction.emoji, (counts.get(reaction.emoji) ?? 0) + 1)
    if (reaction.userId === userId) mine = reaction.emoji
  }
  return CHANNEL_REACTIONS.map((emoji) => ({ emoji, count: counts.get(emoji) ?? 0, mine: mine === emoji })).filter(
    (entry) => entry.count > 0,
  )
}
/** Distinct people who reacted to one post. */
export function reactionPeopleCount(data: ChannelsData, postId: string): number {
  const people = new Set<string>()
  for (const reaction of data.reactions) if (reaction.postId === postId) people.add(reaction.userId)
  return people.size
}
export function myReaction(data: ChannelsData, postId: string, userId: string): string | null {
  return data.reactions.find((reaction) => reaction.postId === postId && reaction.userId === userId)?.emoji ?? null
}
export interface PollOptionState {
  id: string
  label: string
  votes: number
  percent: number
  mine: boolean
}
export interface PollState {
  question: string
  options: PollOptionState[]
  totalVotes: number
  myOptionId: string | null
  closed: boolean
  closesAt: string
}
/** Poll tally: one vote per person; percent guarded at zero votes; closed after 24 hours or manual close. */
export function pollState(data: ChannelsData, post: ChannelPost, userId: string, now: number = Date.now()): PollState | null {
  if (!post.poll) return null
  const votes = data.pollVotes.filter((vote) => vote.postId === post.id)
  const total = votes.length
  const mine = votes.find((vote) => vote.userId === userId)?.optionId ?? null
  const closed = post.poll.closedAt !== null && post.poll.closedAt !== undefined ? true : new Date(post.poll.closesAt).getTime() <= now
  return {
    question: post.poll.question,
    options: post.poll.options.map((option) => {
      const count = votes.filter((vote) => vote.optionId === option.id).length
      return {
        id: option.id,
        label: option.label,
        votes: count,
        percent: total > 0 ? Math.round((count / total) * 100) : 0,
        mine: mine === option.id,
      }
    }),
    totalVotes: total,
    myOptionId: mine,
    closed,
    closesAt: post.poll.closesAt,
  }
}
export interface ChannelPanelStats {
  members: number
  joinedLast7Days: number
  /** Joins in the last 7 days divided by the members who were already there 7 days ago. Null when that base is 0. */
  joinRatePercent: number | null
  postsThisWeek: number
  topPost: ChannelPost | null
  topPostReactions: number
}
/** Small owner panel numbers. All from real member and post records on this device. */
export function channelPanelStats(data: ChannelsData, channel: Channel, now: number = Date.now()): ChannelPanelStats {
  const sevenDaysAgo = now - 7 * 86400000
  const members = data.members.filter((entry) => entry.channelId === channel.id && entry.userId !== channel.ownerId)
  const joinedLast7Days = members.filter((entry) => new Date(entry.joinedAt).getTime() >= sevenDaysAgo).length
  const base = members.length - joinedLast7Days
  const joinRatePercent = base > 0 ? Math.round((joinedLast7Days / base) * 1000) / 10 : null
  const posts = data.posts.filter((post) => post.channelId === channel.id)
  const postsThisWeek = posts.filter((post) => new Date(post.createdAt).getTime() >= sevenDaysAgo).length
  let topPost: ChannelPost | null = null
  let topPostReactions = 0
  for (const post of posts) {
    const people = reactionPeopleCount(data, post.id)
    if (people > topPostReactions || (people === topPostReactions && topPost && post.createdAt < topPost.createdAt)) {
      topPost = post
      topPostReactions = people
    }
  }
  return { members: members.length, joinedLast7Days, joinRatePercent, postsThisWeek, topPost, topPostReactions }
}
/** A short one line preview for rows and notifications. */
export function postPreview(post: ChannelPost | undefined): string {
  if (!post) return 'No posts yet.'
  const text = post.text.trim()
  if (text) return text
  if (post.kind === 'image') return 'Photo'
  if (post.kind === 'video') return 'Video'
  if (post.kind === 'voice') return 'Voice note'
  if (post.kind === 'poll') return `Poll: ${post.poll?.question ?? ''}`
  if (post.kind === 'link') return post.link?.title || post.link?.url || 'Link'
  return 'Post'
}
export function kindLabel(kind: ChannelPostKind): string {
  if (kind === 'image') return 'Photo'
  if (kind === 'video') return 'Video'
  if (kind === 'voice') return 'Voice note'
  if (kind === 'poll') return 'Poll'
  if (kind === 'link') return 'Link'
  return 'Text'
}

/**
 * Activity rows for channel posts. Only joined channels with the bell on All or Some, and never
 * when the channel is muted. One row per post; the text adds the distinct reaction count.
 */
export function channelActivityNotifications(userId: string, now: number = Date.now()): Array<Notification & { source: 'local' }> {
  const data = getChannelsData()
  const out: Array<Notification & { source: 'local' }> = []
  for (const membership of data.members) {
    if (membership.userId !== userId || membership.muted || membership.bell === 'none') continue
    const channel = getChannelById(data, membership.channelId)
    if (!channel || channel.ownerId === userId) continue
    for (const post of data.posts) {
      if (post.channelId !== channel.id) continue
      // Only posts made after the person joined become activity rows.
      if (post.createdAt <= membership.joinedAt) continue
      const readAfter = membership.lastReadAt ? membership.lastReadAt : membership.joinedAt
      out.push({
        id: `channel:${post.id}`,
        type: 'channel',
        actorId: channel.ownerId,
        contentId: post.id,
        channelId: channel.id,
        detail: channel.name,
        source: 'local',
        read: post.createdAt <= readAfter,
        createdAt: post.createdAt,
      })
    }
  }
  void now
  return out.sort((a, b) => b.createdAt.localeCompare(a.createdAt))
}
/** Channels the local user follows the owner of and has not joined yet. */
export function joinableChannels(data: ChannelsData, userId: string, followedIds: string[]): Channel[] {
  const followed = new Set(followedIds)
  return data.channels
    .filter((channel) => channel.ownerId !== userId && followed.has(channel.ownerId) && !isChannelMember(data, channel.id, userId))
    .sort((a, b) => channelMemberCount(data, b) - channelMemberCount(data, a))
}
/** Invites addressed to one person, newest first. */
export function invitesFor(data: ChannelsData, userId: string): ChannelInvite[] {
  return data.invites.filter((invite) => invite.toUserId === userId).sort((a, b) => b.createdAt.localeCompare(a.createdAt))
}
/** True when a channel has already used its one invite ever. */
export function channelHasInvited(data: ChannelsData, channelId: string): boolean {
  return data.invites.some((invite) => invite.channelId === channelId)
}

// ---------- actions ----------
export type ChannelActionResult = { ok: true } | { ok: false; reason: string }

function requireOwner(data: ChannelsData, channelId: string, userId: string): Channel | null {
  const channel = getChannelById(data, channelId)
  if (!channel || channel.ownerId !== userId) return null
  return channel
}

export const channelsActions = {
  /** Join by tap. Nobody is auto-subscribed. Bell starts at Some and alerts stay off until a post. */
  join(channelId: string, userId: string): ChannelActionResult {
    const data = getChannelsData()
    const channel = getChannelById(data, channelId)
    if (!channel) return { ok: false, reason: 'Channel not found.' }
    if (getMembership(data, channelId, userId)) return { ok: true }
    const now = new Date().toISOString()
    persist({
      ...data,
      members: [...data.members, { channelId, userId, joinedAt: now, bell: 'some', muted: false, lastReadAt: now }],
      invites: data.invites.filter((invite) => !(invite.channelId === channelId && invite.toUserId === userId)),
    })
    return { ok: true }
  },
  /** Leave in one tap (after one confirm in the UI). Posts and reactions stay. */
  leave(channelId: string, userId: string): ChannelActionResult {
    const data = getChannelsData()
    if (!getMembership(data, channelId, userId)) return { ok: true }
    persist({ ...data, members: data.members.filter((entry) => !(entry.channelId === channelId && entry.userId === userId)) })
    return { ok: true }
  },
  setBell(channelId: string, userId: string, bell: ChannelBell): ChannelActionResult {
    const data = getChannelsData()
    const membership = getMembership(data, channelId, userId)
    if (!membership || !isBell(bell)) return { ok: false, reason: 'Join the channel first.' }
    persist({
      ...data,
      members: data.members.map((entry) =>
        entry.channelId === channelId && entry.userId === userId ? { ...entry, bell } : entry,
      ),
    })
    return { ok: true }
  },
  setMuted(channelId: string, userId: string, muted: boolean): ChannelActionResult {
    const data = getChannelsData()
    const membership = getMembership(data, channelId, userId)
    if (!membership) return { ok: false, reason: 'Join the channel first.' }
    persist({
      ...data,
      members: data.members.map((entry) =>
        entry.channelId === channelId && entry.userId === userId ? { ...entry, muted } : entry,
      ),
    })
    return { ok: true }
  },
  /** Mark the channel page as seen now (clears unread and channel activity rows). */
  markRead(channelId: string, userId: string): ChannelActionResult {
    const data = getChannelsData()
    const membership = getMembership(data, channelId, userId)
    if (!membership) return { ok: true }
    const now = new Date().toISOString()
    if (membership.lastReadAt && now < membership.lastReadAt) return { ok: true }
    persist({
      ...data,
      members: data.members.map((entry) =>
        entry.channelId === channelId && entry.userId === userId ? { ...entry, lastReadAt: now } : entry,
      ),
    })
    return { ok: true }
  },
  /** Open a channel for the local user. One channel per creator; needs 100 or more followers. */
  createChannel(userId: string, handle: string, name: string, description: string, followerCount: number): ChannelActionResult {
    const data = getChannelsData()
    if (getChannelByOwner(data, userId)) return { ok: false, reason: 'You already have a channel.' }
    if (followerCount < CHANNEL_MIN_FOLLOWERS) {
      return { ok: false, reason: `You need ${CHANNEL_MIN_FOLLOWERS} followers to open a channel.` }
    }
    const cleanName = cleanText(name, CHANNEL_NAME_MAX)
    if (!cleanName) return { ok: false, reason: 'Add a channel name.' }
    const cleanHandle = handle.replace(/^@/, '').toLowerCase() || `channel-${Date.now().toString(36)}`
    if (getChannelByHandle(data, cleanHandle)) return { ok: false, reason: 'That handle already has a channel.' }
    const channel: Channel = {
      id: `ch_own_${cleanHandle}`,
      handle: cleanHandle,
      name: cleanName,
      ownerId: userId,
      description: cleanText(description, CHANNEL_DESCRIPTION_MAX),
      avatarUrl: null,
      createdAt: new Date().toISOString(),
    }
    persist({ ...data, channels: [...data.channels, channel] })
    return { ok: true }
  },
  /** Publish one channel post. Owner only. No drafts, no schedule. */
  publishPost(input: {
    channelId: string
    userId: string
    kind: ChannelPostKind
    text?: string
    mediaUrl?: string | null
    posterUrl?: string | null
    durationSec?: number | null
    link?: ChannelLinkCard | null
    poll?: { question: string; options: string[] } | null
  }): ChannelActionResult {
    const data = getChannelsData()
    const channel = requireOwner(data, input.channelId, input.userId)
    if (!channel) return { ok: false, reason: 'Only the channel owner can post.' }
    const now = Date.now()
    const createdAt = new Date(now).toISOString()
    const text = str(input.text).slice(0, CHANNEL_TEXT_MAX).trim()
    const kind = input.kind
    if (!isPostKind(kind)) return { ok: false, reason: 'Unknown post type.' }
    let poll: ChannelPoll | null = null
    if (kind === 'poll') {
      const question = cleanText(input.poll?.question, CHANNEL_POLL_QUESTION_MAX)
      const labels = (input.poll?.options ?? []).map((label) => cleanText(label, CHANNEL_POLL_OPTION_MAX)).filter(Boolean)
      if (!question) return { ok: false, reason: 'Add a poll question.' }
      if (labels.length < CHANNEL_POLL_OPTIONS_MIN) return { ok: false, reason: 'Add at least two choices.' }
      if (labels.length > CHANNEL_POLL_OPTIONS_MAX) return { ok: false, reason: 'A poll can have up to four choices.' }
      poll = {
        question,
        options: labels.map((label, index) => ({ id: `opt_${index + 1}`, label })),
        closesAt: new Date(now + CHANNEL_POLL_HOURS * 3600000).toISOString(),
        closedAt: null,
      }
    }
    let link: ChannelLinkCard | null = null
    if (kind === 'link') {
      const rawUrl = str(input.link?.url).trim()
      if (!/^https?:\/\//i.test(rawUrl)) return { ok: false, reason: 'Add a full link that starts with http:// or https://.' }
      let fallbackHost = rawUrl
      try {
        fallbackHost = new URL(rawUrl).hostname.replace(/^www\./, '')
      } catch {
        return { ok: false, reason: 'That link is not valid.' }
      }
      link = {
        url: rawUrl.slice(0, 500),
        title: cleanText(input.link?.title, 80) || fallbackHost,
        description: cleanText(input.link?.description, 160),
      }
    }
    const mediaUrlValue = strOrNull(input.mediaUrl)
    if ((kind === 'image' || kind === 'video' || kind === 'voice') && !mediaUrlValue) {
      return { ok: false, reason: 'Add the file first.' }
    }
    if (kind === 'text' && !text) return { ok: false, reason: 'Write something first.' }
    if (kind === 'link' && !text && !link) return { ok: false, reason: 'Add a link first.' }
    const post: ChannelPost = {
      id: randomId('chp'),
      channelId: channel.id,
      authorId: input.userId,
      kind,
      text,
      createdAt,
      mediaUrl: mediaUrlValue,
      posterUrl: strOrNull(input.posterUrl),
      durationSec: numOrNull(input.durationSec),
      link,
      poll,
    }
    persist({ ...data, posts: [post, ...data.posts] })
    return { ok: true }
  },
  /** Toggle one reaction from the fixed set. One per person per post: a new emoji replaces the old one. */
  react(postId: string, userId: string, emoji: string): ChannelActionResult {
    if (!CHANNEL_REACTIONS.includes(emoji as (typeof CHANNEL_REACTIONS)[number])) return { ok: false, reason: 'Unknown reaction.' }
    const data = getChannelsData()
    const post = data.posts.find((entry) => entry.id === postId)
    if (!post) return { ok: false, reason: 'Post not found.' }
    const existing = data.reactions.find((entry) => entry.postId === postId && entry.userId === userId)
    if (existing && existing.emoji === emoji) {
      persist({ ...data, reactions: data.reactions.filter((entry) => !(entry.postId === postId && entry.userId === userId)) })
      return { ok: true }
    }
    persist({
      ...data,
      reactions: [
        ...data.reactions.filter((entry) => !(entry.postId === postId && entry.userId === userId)),
        { postId, userId, emoji, createdAt: new Date().toISOString() },
      ],
    })
    return { ok: true }
  },
  /** Vote in an open poll. One vote per person; a new choice replaces the old one. Members only. */
  votePoll(postId: string, userId: string, optionId: string): ChannelActionResult {
    const data = getChannelsData()
    const post = data.posts.find((entry) => entry.id === postId)
    if (!post || !post.poll) return { ok: false, reason: 'Poll not found.' }
    if (!isChannelMember(data, post.channelId, userId)) return { ok: false, reason: 'Join the channel to vote.' }
    if (!post.poll.options.some((option) => option.id === optionId)) return { ok: false, reason: 'Unknown choice.' }
    const state = pollState(data, post, userId)
    if (state?.closed) return { ok: false, reason: 'This poll is closed.' }
    persist({
      ...data,
      pollVotes: [
        ...data.pollVotes.filter((vote) => !(vote.postId === postId && vote.userId === userId)),
        { postId, userId, optionId, createdAt: new Date().toISOString() },
      ],
    })
    return { ok: true }
  },
  /** Owner closes a poll early. Voting stops; final counts stay. */
  closePoll(postId: string, userId: string): ChannelActionResult {
    const data = getChannelsData()
    const post = data.posts.find((entry) => entry.id === postId)
    if (!post || !post.poll) return { ok: false, reason: 'Poll not found.' }
    if (!requireOwner(data, post.channelId, userId)) return { ok: false, reason: 'Only the channel owner can close a poll.' }
    const now = new Date().toISOString()
    persist({
      ...data,
      posts: data.posts.map((entry) =>
        entry.id === postId && entry.poll ? { ...entry, poll: { ...entry.poll, closedAt: entry.poll.closedAt ?? now } } : entry,
      ),
    })
    return { ok: true }
  },
  /**
   * One invite per channel, ever, and never twice to the same person. The invite store is hard
   * capped at CHANNEL_INVITES_MAX records, one per channel.
   */
  sendInvite(channelId: string, fromUserId: string, toUserId: string): ChannelActionResult {
    const data = getChannelsData()
    const channel = requireOwner(data, channelId, fromUserId)
    if (!channel) return { ok: false, reason: 'Only the channel owner can send an invite.' }
    if (!toUserId || toUserId === fromUserId) return { ok: false, reason: 'Pick someone to invite.' }
    if (data.invites.some((invite) => invite.channelId === channelId)) {
      return { ok: false, reason: 'This channel already sent its one invite.' }
    }
    if (data.invites.some((invite) => invite.channelId === channelId && invite.toUserId === toUserId)) {
      return { ok: false, reason: 'That person already got an invite from this channel.' }
    }
    const invites = [...data.invites, { id: randomId('inv'), channelId, fromUserId, toUserId, createdAt: new Date().toISOString() }]
    persist({ ...data, invites: invites.slice(-CHANNEL_INVITES_MAX) })
    return { ok: true }
  },
  acceptInvite(inviteId: string, userId: string): ChannelActionResult {
    const data = getChannelsData()
    const invite = data.invites.find((entry) => entry.id === inviteId && entry.toUserId === userId)
    if (!invite) return { ok: false, reason: 'Invite not found.' }
    return channelsActions.join(invite.channelId, userId)
  },
  dismissInvite(inviteId: string): ChannelActionResult {
    const data = getChannelsData()
    persist({ ...data, invites: data.invites.filter((invite) => invite.id !== inviteId) })
    return { ok: true }
  },
  report(channelId: string): ChannelActionResult {
    const data = getChannelsData()
    if (!getChannelById(data, channelId)) return { ok: false, reason: 'Channel not found.' }
    if (data.reportedChannelIds.includes(channelId)) return { ok: true }
    persist({ ...data, reportedChannelIds: [...data.reportedChannelIds, channelId] })
    return { ok: true }
  },
}

/** Day key helper for channel UI date labels. */
export function channelDayKey(iso: string): string {
  return dayKey(new Date(iso))
}
