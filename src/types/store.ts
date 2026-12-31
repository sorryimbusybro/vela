import type {
  ChatMessage,
  Collection,
  Comment,
  Community,
  CommunityMembership,
  CommunityRemoval,
  CommunityReport,
  ContentItem,
  Draft,
  Follow,
  Like,
  NotInterestedReason,
  Notification,
  Playlist,
  ProfileEdit,
  RecentSearch,
  Save,
  Settings,
  TimeBudget,
  WatchProgress,
  WatchSession,
} from './models'

/** Reactions on one chat message. `mine` is set on this device; `theirs` only for seed messages. */
export interface ChatReactionPair {
  mine?: string | null
  theirs?: string | null
}

/** Shape of vela:v3.state. Versioned so old shapes can be dropped safely. */
export interface AppState {
  sessionUserId: string
  settings: Settings
  follows: Follow[]
  likes: Like[]
  /** Content ids the demo user disliked. Liking a video clears its dislike, and the other way round. */
  dislikes: string[]
  saves: Save[]
  comments: Comment[]
  commentLikes: string[]
  uploads: ContentItem[]
  watchProgress: WatchProgress[]
  watchSessions: WatchSession[]
  notificationsRead: string[]
  /** Activity rows created by actions in this browser (likes, comments, follows, saves). */
  notifications: Notification[]
  /** Seed message request ids that were accepted or declined. */
  acceptedRequests: string[]
  declinedRequests: string[]
  recentSearches: RecentSearch[]
  followedTags: string[]
  savedProfiles: string[]
  profileEdits: ProfileEdit | null
  timeBudget: TimeBudget
  seen: string[]
  playlists: Playlist[]
  collections: Collection[]
  drafts: Draft[]
  chatMessages: ChatMessage[]
  readChats: string[]
  /** Reaction per message id. `mine` is set on this device; `theirs` only for seed messages. */
  chatReactions: Record<string, ChatReactionPair>
  /** Seed or received message ids hidden from the chat on this device. */
  chatDeleted: string[]
  notInterested: string[]
  /** Reason picked for each \"Not interested\" item. Missing entries are older hides with no reason. */
  feedback: Record<string, NotInterestedReason>
  /** Topics you asked to see fewer of with \"Show fewer like this\". Down-ranked, not hidden. */
  lessTopics: string[]
  /** Content you reported on this device. Not sent anywhere: there is no back end yet. */
  reportedContent: string[]
  catchUpAt: string | null
  /** Views added on this device per content id. Seed counts come from seedViewCount. */
  views: Record<string, number>
  /** Content ids the demo user reposted. */
  reposts: string[]
  /** Locally pinned comment ids, one per thread. */
  pinnedComments: string[]
  /** Comments the demo user reported. */
  reportedComments: string[]
  /** Playlist ids the demo user saved to their library. */
  savedPlaylists: string[]
  /** Own stories expire 24 hours after first becoming active in this browser. Key is story id. */
  storyExpiry: Record<string, string>
  /** People who opened each story on this device. Key is story id, value is user ids. */
  storyViews: Record<string, string[]>
  /** One poll vote per person. Key is content id, value is the option id. */
  pollVotes: Record<string, string>
  /** Story poll votes. Key is `${storyId}:${stickerId}`, value is the option id. */
  storyPollVotes: Record<string, string>
  /** Countdown stickers the person asked to be reminded about. Key is `${storyId}:${stickerId}`. */
  storyReminders: string[]
  /** "Add yours" prompt replies. Key is the prompt story id, value is the story ids that answered. */
  storyPromptReplies: Record<string, string[]>
  /** Home "Trending now" strip: set once dismissed, so it never comes back. */
  trendingStripDismissed: boolean
  /** Home "You might like" block: hidden until this ISO time after "Not for me" (7 days). */
  youMightLikeHiddenUntil: string | null
  /** Communities on this device (seed plus ones you created or edited). */
  communities: Community[]
  /** Community memberships saved on this device. */
  communityMemberships: CommunityMembership[]
  /** Posts written inside communities, plus your own community posts. */
  communityPosts: ContentItem[]
  /** Moderator removals with the rule reason. Removed posts are hidden everywhere. */
  communityRemovals: CommunityRemoval[]
  /** Reports on community posts, with the reason picked. Local only. */
  communityReports: CommunityReport[]
}

export interface StoredEnvelope {
  version: number
  state: AppState
}
