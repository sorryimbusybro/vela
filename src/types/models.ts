export type Mood = 'chill' | 'hype' | 'learn' | 'funny' | 'latenight'

export type ContentKind = 'short' | 'video' | 'post' | 'story'

/** The three shapes one upload can go out as. A story is never a cross-post shape. */
export type ContentShape = 'post' | 'short' | 'video'

export type Aspect = '9:16' | '16:9' | '4:5' | '1:1' | '3:4'

export type Visibility = 'public' | 'followers' | 'private'

export type ContentStatus = 'ready' | 'processing' | 'failed'

export type Topic = 'News' | 'Music' | 'Gaming' | 'Tech' | 'Food' | 'Travel' | 'Film' | 'Sport' | 'Study' | 'Comedy'

export type NotificationType = 'like' | 'comment' | 'reply' | 'follow' | 'mention' | 'upload' | 'save'

/** The home feed switch: For You is ranked, Following is people you follow, newest first. */
export type FeedMode = 'foryou' | 'following'

/** Why you tapped "Not interested". Asked once per item, stored on this device. */
export type NotInterestedReason = 'not_for_me' | 'repetitive' | 'already_seen' | 'wrong_mood'

/** Who is allowed to comment on or message the signed-in user. */
export type Audience = 'everyone' | 'followers' | 'nobody'

/** A person or channel. PLAN.md calls this entity User. */
export interface User {
  id: string
  handle: string
  name: string
  avatarUrl: string
  bio: string
  link: string | null
  verified: boolean
  isChannel: boolean
  followerCount: number
  followingCount: number
  createdAt: string
}

/** Alias used by profile screens. Same shape as User. */
export type Profile = User

/** Local override on the seed follow graph. Subscriptions and following are the same relation. */
export interface Follow {
  userId: string
  targetId: string
  notify: boolean
  createdAt: string
}

export interface Media {
  id: string
  type: 'video' | 'image'
  url: string
  posterUrl?: string
  width: number
  height: number
  alt: string
  credit?: string
  /** IndexedDB key for a file the user uploaded on this device. */
  storageKey?: string
}

/** One content table holds shorts, videos, posts and stories. */
export interface ContentItem {
  id: string
  /** Primary shape. Also where the item lands first when opened from its own link. */
  kind: ContentKind
  /** Uploads only: every shape this one upload appears as. Seeds and older uploads have none and use kind. */
  shapes?: ContentShape[]
  authorId: string
  media: Media[]
  title: string | null
  caption: string
  hashtags: string[]
  mood: Mood[]
  durationSec: number | null
  aspect: Aspect
  topic: string | null
  soundId: string | null
  threadId: string
  groupId: string | null
  sourceItemId: string | null
  visibility: Visibility
  createdAt: string
  status: ContentStatus
  /** Story only. Seed stories stay active in demo mode. */
  expiresAt?: string | null
  /** Upload only: plain text location, comment switch and trimmed range. */
  location?: string | null
  commentsEnabled?: boolean
  trimStartSec?: number
  trimEndSec?: number
}

export type Post = ContentItem & { kind: 'post' }
export type Short = ContentItem & { kind: 'short' }
export type Video = ContentItem & { kind: 'video' }
export type Story = ContentItem & { kind: 'story'; expiresAt: string }

export interface Comment {
  id: string
  threadId: string
  contentId: string
  authorId: string
  /** Root comment id for replies. Replies never nest deeper than one level. */
  parentId: string | null
  /** Reply-to-comment id when this reply answers another reply. */
  replyToId?: string | null
  /** Handle shown in the "Replying to @name" chip on nested replies. */
  replyToHandle?: string | null
  text: string
  createdAt: string
  /** Shown with an "edited" note when the author changes the text. */
  editedAt?: string | null
  /** Seed pinned comments carry this flag. Local pins live in state.pinnedComments. */
  pinned?: boolean
  likeCount: number
  likedByMe: boolean
}

/** Local engagement for the demo user. */
export interface Like {
  contentId: string
  createdAt: string
}

/** A save is one item in one shelf. The same item can sit in several shelves. */
export interface Save {
  contentId: string
  createdAt: string
  collectionId: string | null
}

export interface WatchProgress {
  contentId: string
  positionSec: number
  durationSec: number
  updatedAt: string
  completed: boolean
}

export interface WatchSession {
  day: string
  seconds: number
  contentId: string
}

/** A shelf in One Shelf: Watch later, Favourites, Saved or a custom shelf. */
export interface Collection {
  id: string
  name: string
  createdAt: string
  isSystem: boolean
}

export interface Playlist {
  id: string
  ownerId: string
  title: string
  description: string
  visibility: Visibility
  itemIds: string[]
  createdAt: string
  updatedAt: string
}

/** Joined view of a playlist entry. Order lives in Playlist.itemIds. */
export interface PlaylistItem {
  id: string
  playlistId: string
  contentId: string
  position: number
}

export interface Notification {
  id: string
  type: NotificationType
  actorId: string
  contentId?: string
  commentId?: string
  /** Follow actions: the person who was followed. */
  targetUserId?: string
  /** Save actions: shelf name. */
  detail?: string
  /** Local rows come from actions in this browser. Seed rows stay below them. */
  source?: 'seed' | 'local'
  read: boolean
  createdAt: string
}

/** Local daily watch limit. bonusDay is the day the bonus was granted. */
export interface TimeBudget {
  dailyMinutes: number | null
  bonusMinutes: number
  bonusDay: string
}

export interface Settings {
  theme: 'dark' | 'light' | 'system'
  autoplay: boolean
  mutedByDefault: boolean
  dataSaver: boolean
  defaultFeedTab: string
  timeBudgetMin: number | null
  textScale: 'normal' | 'large'
  reducedMotion: boolean
  defaultSpeed: number
  volume: number
  privateAccount: boolean
  commentsAudience: Audience
  messagesAudience: Audience
  showActivityStatus: boolean
  notifyLikes: boolean
  notifyComments: boolean
  notifyFollows: boolean
  notifyMessages: boolean
  pauseAllNotifications: boolean
  highContrast: boolean
  captionsDefault: boolean
  /** Home feed choice. Remembered on this device and used when Home opens with no tab in the URL. */
  feedMode: FeedMode
  /** Topics (seed topic names) the For You feed should show less of. */
  mutedTopics: string[]
  /** Words that hide a feed item when they appear in its caption, title, tags or topic. */
  hiddenWords: string[]
  /** When on, new watch positions are not saved to history. */
  historyPaused: boolean
  /** Quiet hours hold back new Inbox activity rows, like Pause all does. */
  quietHours: boolean
  quietStart: string
  quietEnd: string
}

export interface RecentSearch {
  query: string
  createdAt: string
}

/** Local edit of the demo user's own profile. Overrides the seed user on read. */
export interface ProfileEdit {
  name: string
  bio: string
  link: string | null
  handle: string
  /** Square JPEG data URL stored on this device, or null for the seed avatar. */
  avatarUrl: string | null
}

export interface Sound {
  id: string
  title: string
  artist: string
  durationSec: number
  usageCount: number
  /** Bundled MP3 under public/media/sounds, resolved with the app base. */
  audioUrl: string
  /** Flat square SVG cover under public/media/sounds/covers. */
  coverUrl: string
}

/** Local draft from the Create screen. Files live in IndexedDB under mediaKeys. */
export interface Draft {
  id: string
  kind: 'short' | 'video' | 'post'
  /** Shapes picked on the Create screen. Older drafts have none and use kind. */
  shapes?: ContentShape[]
  caption: string
  visibility: Visibility
  commentsEnabled: boolean
  location: string
  collectionIds: string[]
  mediaKeys: string[]
  mediaTypes: Array<'video' | 'image'>
  posterDataUrl: string | null
  trimStartSec: number
  trimEndSec: number
  durationSec: number | null
  soundId: string | null
  /** Moods picked on the Create screen. Older drafts have none. */
  mood?: Mood[]
  createdAt: string
}

/** What a chat bubble holds. Older saved messages with no kind are text. */
export type ChatMessageKind = 'text' | 'content' | 'sticker' | 'gif' | 'voice' | 'photo'

/** A locally sent direct message. Seed messages live in data/seed/messages.ts. */
export interface ChatMessage {
  id: string
  userId: string
  senderId: string
  text: string
  createdAt: string
  /** Null until the read receipt fires. Older saved messages may not have the field. */
  readAt?: string | null
  /** Id of the message this one quotes in its reply preview. */
  replyToId?: string | null
  kind?: ChatMessageKind
  /** Content id for a shared post, video or short. */
  contentId?: string | null
  /** Photo data URL or voice note data URL. */
  mediaUrl?: string | null
  /** Still frame for a GIF clip. */
  posterUrl?: string | null
  /** Length of a voice note in seconds. */
  durationSec?: number | null
}

/** Input for sending one chat message. Text is required for text messages. */
export interface ChatMessageInput {
  userId: string
  text: string
  kind?: ChatMessageKind
  contentId?: string | null
  mediaUrl?: string | null
  posterUrl?: string | null
  durationSec?: number | null
  replyToId?: string | null
}

/** One seed chat message. It can be a plain text, a shared post, a sticker and more. */
export interface SeedChatMessage {
  id: string
  senderId: string
  text: string
  createdAt: string
  kind?: ChatMessageKind
  contentId?: string | null
  mediaUrl?: string | null
  posterUrl?: string | null
  durationSec?: number | null
}

/** Seed reactions: the other person's reaction to a seed message, or mine on a seed message. */
export interface SeedChatReaction {
  theirs?: string | null
  mine?: string | null
}

/** Seed conversation with one person. `unread` is cleared when the chat is opened. */
export interface SeedConversation {
  userId: string
  unread: number
  /** Demo presence for the green online dot and the Active now line. */
  online?: boolean
  messages: SeedChatMessage[]
}

/** A message request from a person the demo user does not follow. */
export interface SeedMessageRequest {
  id: string
  userId: string
  text: string
  createdAt: string
}
