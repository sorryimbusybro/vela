# Vela Plan

This file lists what Vela will do, how it is built, and in what order. Design details live in `DESIGN.md`. Real-app research lives in `RESEARCH.md`.

## 1. Product in one line

Vela is one social video app for three formats: vertical shorts, photo and text posts, and long videos with channels and playlists. It runs as an installable web app on phone, tablet and desktop.

## 2. Names used in the product

- **Short**: a vertical video that fills the screen. The swipe feed lives in the Shorts tab.
- **Post**: a photo, carousel or text post with a like, save and comment row.
- **Video**: a long video with a channel, watch page, description and playlists. Short vertical videos from a channel can also appear in the Shorts tab.
- **Story**: a 24-hour photo or clip from a person you follow.
- **Mix**: the one feed on Home that blends all formats.

## 3. Feature set

### Core features

| Feature | What it does |
|---|---|
| Shorts swipe feed | Full-screen vertical videos. Swipe, tap pause, double tap like, hold for 2x. Right action rail. Comments sheet. |
| Posts home feed | Stories tray, post cards with photos and carousels, likes, saves, comments, share. Double tap to like. |
| Reels and Shorts shelf | Shorts also appear in Mix, in search, on profiles, and in the Videos shelf. |
| Videos home | Long video cards, topic chips, subscription shelf, grid on wider screens. |
| Watch page | Player with controls, title, channel row, Subscribe, action pills, description, threaded comments, wishlist queue. |
| Channels and subscriptions | Follow a person or channel. Notify on new uploads. Subscribed feed grouped by day. |
| Playlists | Create and edit playlists from any long video. Add a video to more than one playlist. |
| Profiles | Own profile and other profiles. Avatar, bio, stats, tabs for Posts, Shorts, Videos and Playlists. Edit profile. |
| Search | One search for people, channels, posts, shorts, videos, playlists and tags. Recent searches. Result tabs. |
| Upload | Upload from device. Trim a short, pick a cover, add title, caption, tags and mood. |
| Inbox | Likes, comments, replies, follows and mentions. Unread state. |
| Settings | Theme, playback, data saver, time budget, text size, accessibility, storage and reset. |
| Stories | Story rings on Home, story viewer with tap, hold and swipe. Story creation comes with upload. |

### Unique features (six)

1. **Mix feed.** One scrollable feed on Home with shorts, posts and long videos in one ranked order. Each item keeps its own card shape and a small format label on the media, so the format is clear at a glance. Filter chips on top switch to just Posts, Videos or Subscribed.
2. **One Shelf (universal library).** One library holds every saved post, short and long video, plus playlists and a continue-watching list across all formats. Filters show All, Shorts, Posts, Videos and Playlists, and user-made collections sit on top. Nothing saved in one format gets lost when you switch to another.
3. **One upload, many shapes.** One file or photo set can publish as a Short, a long Video and a Photo post at once. All shapes share one comment thread and one like base. A comment on the Short shows on the Video too, which keeps conversation together.
4. **Time budget.** You set a daily watch limit in minutes. A small ring in the profile menu and the desktop right column shows time left. When the limit is reached, the Shorts feed pauses with a calm card and a "Watch 5 more minutes" option. No lectures, no guilt text.
5. **Moods.** Five moods rank any feed by tone: Chill, Hype, Learn, Funny, Late night. Mood chips sit on Home, in the desktop rail and on the upload form so new content lands in the right moods. Each mood mixes all three formats.
6. **Catch-up.** A single recap queue of uploads you missed from channels and people you follow. It shows a short count, orders by channel and lets you clear it in a few minutes. One "Mark all as seen" button. It replaces the stress of an unread subscription list.

### Why these six

Each one needs all three formats to exist. One Shelf, Mix and One upload are weak or pointless inside TikTok, Instagram or YouTube alone. Time budget, Moods and Catch-up use the combined data: watch progress, content tone and follows across formats. None of them needs a backend to work in demo mode.

### Out of scope for now

- Live streaming, shopping, groups, DMs. Inbox is activity only. Group chat may come later.
- Direct video calling, sound recording and advanced editing.
- Public sign-up. Demo mode uses one local user. Auth comes with Supabase at the end.

## 4. Routes

All routes use React Router 7 with `BrowserRouter`. On GitHub Pages, a `404.html` copy of `index.html` handles deep links.

| Route | Screen | Shell | Notes |
|---|---|---|---|
| `/` | Home | Full | `?tab=mix` (default), `posts`, `videos`, `subscribed`. `?mood=chill` applies a mood. |
| `/shorts` | Shorts feed | Immersive on phone | `?tab=foryou` or `following`. `?start=<itemId>` opens at a short. |
| `/shorts/:id` | Single short permalink | Immersive | Opens the feed at this item. |
| `/watch/:id` | Watch page | Full | Long video. `?t=<sec>` start time. `?list=<playlistId>` in a playlist. |
| `/search` | Search | Full | `?q=&group=top|videos|shorts|people|tags`. Recent searches and trending terms on an empty query. |
| `/tag/:tag` | Tag results | Full | Posts, shorts and videos with that tag. Follow button and the profile tab bar. `?tab=`. |
| `/@handle` | Profile | Full | `?tab=posts|shorts|videos|liked`. Own handle shows Edit profile. |
| `/u/:id` | Profile | Full | Same profile page, by user id (`u_maya`) or handle. |
| `/profile` | Own profile | Full | Redirects to `/@<signed-in handle>`. |
| `/u/:id/followers` | Followers or following list | Full | `?view=following`. |
| `/stories/:handle` | Story viewer | Immersive | Full screen. Deep link opens the first unseen story. |
| `/upload` | Upload and cross-post | Immersive sheet | Steps handled inside the page. |
| `/inbox` | Activity | Full | `?tab=activity` (default) or `catchup`. |
| `/catchup` | Catch-up queue | Full | Same data as Inbox Catch-up, own entry point on desktop. |
| `/library` | One Shelf | Full | `?type=all|shorts|posts|videos|playlists&collection=<id>`. |
| `/playlists/:id` | Playlist | Full | Ordered list, play all, edit. |
| `/moods/:mood` | Mood feed | Full | `chill`, `hype`, `learn`, `funny`, `latenight`. |
| `/settings` | Settings | Full | Grouped list. Sections open as sub-pages. |
| `/settings/:section` | Settings section | Full | `appearance`, `playback`, `time`, `accessibility`, `data`, `about`. |
| `/create/playlist` | New or edit playlist | Sheet | `?id=` edits. |
| `/history` | Watch history | Full | Part of library on desktop. |
| `*` | Not found | Full | Sail V mark plus Go home. |

### Shell rules

- Phone: the bottom bar shows on Home, Search, Inbox, You, Library, Playlists and all other full pages. It hides on `/shorts`, `/stories/:handle`, `/upload`, and the watch page (a mini player takes its place when you leave).
- Desktop: the left rail is always visible. Shorts uses the rail and a centered vertical video column. Stories opens as a full-screen overlay.
- No tab state lives only in memory. Tab, mood and filter selections go in the URL query, so back and refresh work.

## 5. Data model

One content table holds all three formats. This is the main decision that makes Mix, One Shelf and cross-posting simple.

### Entities

**User**

| Field | Type | Notes |
|---|---|---|
| id | string | `u_...` |
| handle | string | Unique, no spaces. |
| name | string | Display name. |
| avatarUrl | string | Bundled image. |
| bio | string | Max 150 chars. |
| link | string or null | Profile link. |
| verified | boolean | Shows the Info badge. |
| isChannel | boolean | Creators with long videos. All users can post. |
| followerCount | number | Seed number. Live count adds local follows. |
| followingCount | number | Seed number. |
| createdAt | string | ISO string. |

**Follow** (local override on the seed graph)

`{ userId: string, targetId: string, notify: boolean, createdAt: string }`

Subscriptions and following are the same relation. `notify` drives the bell on a channel.

**ContentItem** (short, video, post, story)

| Field | Type | Notes |
|---|---|---|
| id | string | `c_...` |
| kind | `short \| video \| post \| story` | Format. |
| authorId | string | User id. |
| media | `Media[]` | One item for short, video, story. One to ten for a post carousel. |
| title | string or null | Required for video, optional for post. |
| caption | string | Plain text with #tags and @mentions. |
| hashtags | string[] | Derived from caption at save. |
| mood | `Mood[]` | One or more of `chill`, `hype`, `learn`, `funny`, `latenight`. |
| durationSec | number or null | Short and video only. |
| aspect | `9:16 \| 16:9 \| 4:5 \| 1:1 \| 3:4` | First media aspect. |
| topic | string or null | News, Music, Gaming, Tech, Food, Travel, Film, Sport, Study, Comedy. |
| soundId | string or null | For short and story. |
| threadId | string | Comment thread. Defaults to own id. Cross-posts share one. |
| groupId | string or null | Cross-post group. |
| sourceItemId | string or null | The upload this shape came from. |
| visibility | `public \| followers \| private` | Demo uploads default to public. |
| createdAt | string | ISO string. |
| status | `ready \| processing \| failed` | Demo uploads start ready. |

`Media = { id, type: 'video' | 'image', url, posterUrl?, width, height, alt, credit? }`

**Comment**

`{ id, threadId, contentId, authorId, parentId: string | null, text, createdAt, likeCount, likedByMe }`

**Engagement** (local for the demo user)

- `Like { contentId, createdAt }`
- `Save { contentId, createdAt, collectionId: string | null }`
- `WatchProgress { contentId, positionSec, durationSec, updatedAt, completed }`

**Collection** (One Shelf shelf)

`{ id, name, createdAt, isSystem }` with default system shelves: Watch later, Liked, Saved. A save can also go to a user collection. Saving from the action row puts it in Saved; the long-press menu or playlist picker picks another.

**Playlist**

`{ id, ownerId, title, description, visibility, itemIds: string[], createdAt, updatedAt }`

Only long videos and shorts can be added to a playlist. Order is the array order.

**Story** (stored as ContentItem with kind `story`)

Adds `expiresAt`. In demo mode seed stories stay active so the app is never empty.

**Notification**

`{ id, type: 'like' | 'comment' | 'reply' | 'follow' | 'mention' | 'upload', actorId, contentId?, commentId?, read, createdAt }`

**WatchSession**

`{ day: 'YYYY-MM-DD', seconds, contentId }` Used for the Time budget and History.

**Settings (local)**

`{ theme: 'dark' | 'light' | 'system', autoplay: boolean, mutedByDefault: boolean, dataSaver: boolean, defaultFeedTab, timeBudgetMin: number | null, textScale: 'normal' | 'large', reducedMotion: boolean }`

**RecentSearch**

`{ query, createdAt }` Max 10.

### Ranking in demo mode

No server. Ranking is a small pure function in `src/lib/rank.ts`.

- **Mix and For You:** a weighted pool. Shorts weigh 3, posts 2, videos 2, stories excluded. Apply a mood filter first if set. Penalize items from authors the user pressed "Not interested" on. Shuffle with a seed per session so the order is stable on refresh. Unseen items come first.
- **Posts:** people you follow first, then recommended, newest first inside each group.
- **Videos:** topic chips filter. Subscribed shelf is newest first from followed channels.
- **Subscribed:** reverse chronological, grouped by day.
- **Moods:** filter by mood tag, then use the Mix ranking.
- **Catch-up:** uploaded items from followed channels since the last "caught up at" stamp, grouped by channel.
- **Search:** case-insensitive match on name, handle, title, caption and hashtags. Prefix matches rank first.

### Persistence (demo mode)

- Key: `vela:v1`. One JSON object. Version field for migrations. On load, merge with seed data by id so new seed content appears without wiping user state.
- Stored: session user id (`u_me`), local follows, likes, saves, comments, uploads, view progress, watch sessions, notifications read state, settings, recent searches, catch-up stamp, not-interested ids.
- Seed data stays in code (read only). User state never edits the seed arrays.
- Later with Supabase: keep the same entity shapes. Replace the repository with Supabase queries. Local storage stays as an offline cache only. No keys in the repo. Keys go in `.env.local` (gitignored) and in GitHub Actions secrets.

## 6. Tech and structure

Stack, fixed for the whole project: React 19, Vite, TypeScript, Tailwind CSS v4, React Router 7, lucide-react. PWA with `vite-plugin-pwa`. State with React context plus `useSyncExternalStore` over one small store. No heavy state library. No UI kit. All components are ours.

- Vite base: `/vela/` for production. Dev stays at `/`.
- Routing on Pages: the build copies `index.html` to `404.html` so deep links work.
- Fonts: Instrument Sans and Instrument Serif, self-hosted WOFF2 in `public/fonts` (or via `@fontsource`). No runtime font CDN, so the offline app has its type.
- Tailwind v4: tokens are CSS variables in `src/styles/tokens.css` and mapped with `@theme` in `src/styles/index.css`. Tailwind classes read the tokens. No raw hex in components.
- Theme: `.dark` class on `<html>`. Dark is the default. "System" follows the OS.

### Folder structure

```
vela/
  index.html
  package.json
  vite.config.ts
  tsconfig.json
  eslint.config.js
  .gitignore
  .github/workflows/deploy.yml
  public/
    manifest.webmanifest
    icons/ (icon-192.png, icon-512.png, maskable-512.png, apple-touch-icon.png)
    fonts/
    media/ (small compressed clips, posters, photos)
    media/CREDITS.md
  docs/
    RESEARCH.md
    DESIGN.md
    PLAN.md
  src/
    main.tsx
    App.tsx
    router.tsx
    styles/
      tokens.css
      index.css
    types/
      models.ts
      store.ts
    data/
      seed/users.ts
      seed/content.ts
      seed/comments.ts
      seed/playlists.ts
      seed/notifications.ts
      seed/sounds.ts
      seed/index.ts
      repository.ts      (one interface for reading data; seed now, Supabase later)
    store/
      appStore.ts        (state, actions, persistence, useSyncExternalStore hooks)
      selectors.ts       (feed builders, library joins, time budget math)
    lib/
      cn.ts
      format.ts          (counts, durations, relative time)
      rank.ts            (Mix, moods, search, catch-up)
      storage.ts
      media.ts
      time.ts
    hooks/
      useMediaQuery.ts
      useTheme.ts
      useSwipeFeed.ts
      useDoubleTap.ts
      usePullToRefresh.ts
      useLongPress.ts
      useLockBodyScroll.ts
      useMiniPlayer.ts
      useTimeBudget.ts
    components/
      ui/ (Button, IconButton, Chip, Avatar, StoryRing, Badge, Input, Sheet, Modal, Popover, Tabs, Toast, Skeleton, EmptyState, Spinner, ProgressRing)
      layout/ (AppShell, BottomBar, SideRail, TopBar, PageHeader, SafeArea)
      media/ (VideoPlayer, ShortPlayer, MediaFrame, Carousel, DurationTag, ProgressBar, VolumeSlider)
      cards/ (PostCard, VideoCard, ShortCard, ChannelCard, PlaylistCard, StoryTrayItem, NotificationRow)
      comments/ (CommentSheet, CommentPanel, CommentItem, CommentComposer)
      playlist/ (AddToPlaylistSheet, PlaylistRow)
      share/ (ShareSheet)
    features/
      home/ (HomePage, MixFeed, PostsFeed, VideosFeed, SubscribedFeed, MoodChips, FeedSkeleton)
      shorts/ (ShortsPage, ShortsOverlay, ShortsActionRail)
      watch/ (WatchPage, WatchInfo, WatchActions, DescriptionBox, Recommendations)
      search/ (SearchPage, SearchResults, SearchStart)
      profiles/ (ProfilePage, ProfileHeader, ProfileTabs, EditProfileSheet, FollowListPage)
      stories/ (StoryViewer, StoryPage)
      upload/ (UploadPage, PickStep, ShapeStep, DetailsStep, PublishStep)
      inbox/ (InboxPage, ActivityList, CatchUpPage)
      library/ (LibraryPage, CollectionChips, SavedGrid, ContinueWatching)
      playlists/ (PlaylistPage, PlaylistEditor)
      moods/ (MoodPage)
      settings/ (SettingsPage, sections)
      miniplayer/ (MiniPlayer.tsx)
    pages/ (NotFoundPage.tsx, DevKitPage.tsx - dev only, not in production routes)
```

### Demo media

No grey boxes and no stock-looking placeholders.

- Bundle 14 to 18 short vertical clips, 8 to 10 long clips (or 3 to 5 real long clips trimmed to 1 to 2 minutes for demo), 20 to 30 photos, plus posters and 12 to 16 avatars. Keep the whole `public/media` folder under about 25 MB. Use small MP4 (H.264, no audio track, under 1.5 MB per short), WebM fallback optional.
- Sources: free-license libraries such as Pexels, Pixabay, Mixkit and Coverr. Save the credit and license for each file in `public/media/CREDITS.md`.
- The 8 to 10 demo creators are fictional people with real-looking names, handles, bios, and consistent avatars.
- Captions, titles and comments are written by hand for each item. No generated filler.
- Story clips reuse a few short clips and photos with an expiry stamp.

## 7. Build order

Each piece ends with a working app and a commit. Pieces can ship on their own.

### Piece 1: Research and plan (done)

Docs, README and the public repo.

### Piece 2: Foundation, tokens and shell

- Scaffold Vite + React 19 + TS + Tailwind v4 + Router 7 + lucide-react.
- Add tokens, fonts, theme toggle, AppShell, BottomBar, SideRail, TopBar, responsive breakpoints.
- Add PWA manifest, icons, service worker, `base: '/vela/'`, 404 fallback and the Pages deploy workflow.
- Add the routes with real page headers and empty content areas. No fake data yet.
- **Done when:** the app builds, deploys to GitHub Pages, installs as a PWA, and the shell switches between phone and desktop at the right widths. Dark and light themes work and persist.

### Piece 3: Data, store and UI kit

- Types and seed data with bundled media and credits.
- Store with localStorage persistence and merge-on-load.
- UI kit: Button, IconButton, Chip, Avatar, StoryRing, Badge, Input, Tabs, Sheet, Toast, Skeleton, EmptyState, ProgressRing.
- Dev-only kit page to see every component state in both themes.
- **Done when:** the kit page renders every state, the store survives a refresh, and no component uses raw hex colors.

### Piece 4: Shorts

- Full-screen vertical pager, snap scroll, one active video, muted autoplay, pause on tap.
- Right rail with avatar, like, comment, share, save and sound disc. Overlay text block and progress bar.
- Double tap like, hold for 2x, keyboard shortcuts on desktop.
- Comments sheet with list, reply and composer.
- **Done when:** swiping is smooth on a mid-range phone, only one video plays, likes and comments persist after refresh, and the sheet opens and closes by tap, swipe and Escape.

### Piece 5: Home and posts

- Home top tabs, mood chips, Mix, Posts, Videos, Subscribed.
- Stories tray and story viewer.
- Post card, carousel, like, save, comment, share, double tap, pull to refresh, not interested.
- Skeletons for each tab.
- **Done when:** every tab loads from seed data, Mix shows all three card shapes, stories open and advance, and pull to refresh works on touch devices.

### Piece 6: Videos, watch page and playlists

- Video cards, topic chips, subscription shelf, grid at desktop.
- Watch page with custom player, controls, keyboard shortcuts, double tap seek, resume from saved position.
- Channel row with Subscribe and bell, action pills, description, threaded comments, wishlist queue.
- Mini player when leaving the watch page during playback.
- Playlist create, add, remove and reorder.
- **Done when:** a long video plays from start to finish, progress resumes after reload, the mini player keeps playing across routes, and a playlist plays in order.

### Piece 7: Search, profiles and discovery (done)

- Search start, typing results, tabs, recent searches, top result.
- Tag pages.
- Own and other profiles, follow, followers list, edit profile, tabs with grids.
- **Done when:** search finds people, videos, shorts, posts, playlists and tags, and profile tabs show the right items for each format.
- **Shipped:** TikTok-style profile at `/@handle`, `/u/:id` and `/profile` (centred top bar, 96px avatar, verified badge, stats, Follow / Following with unfollow sheet, friends or message button, Edit profile, tab bar, square grid, likes tab, empty states). People rows in search and follower lists with Follow buttons. Search at `/search` with live debounce, Enter, flat group chips, recent searches and trending terms. Tag pages at `/tag/:name` with count, Follow button and the same tab bar. Follows, tag follows and recent searches persist in the store. Flat burgundy app icon with the white flame, V and play triangle, regenerated for PWA, maskable, Apple touch and favicon.

### Piece 8: Upload, One Shelf and inbox basics (done)

- Upload flow with file pick, type (Short, Video, Photo post), cover, caption with @ and # autocomplete, tags, visibility, comment switch, location, shelves and publish or save to drafts.
- One Shelf: saved items across formats, shelf chips and cards, a 3 or 5 column grid, a save-to-shelf sheet on posts, shorts and videos, edit mode with multi-select, remove, move, create, rename and delete shelves.
- Your activity: Your posts, Drafts, Liked, Saved, Comments and Watch history with real counts and filtered views.
- Inbox basics: Activity list with unread dots, folded into the tabs, and Messages with seeded conversations and a local chat composer.
- **Done when:** an uploaded video is on the feed, profile, chosen shelves and Your activity after a reload, shelves stay in sync from every save button, and activity and chat read and write the store.
- **Shipped:** `/upload` with the TikTok-style create screen (own top bar, square or 16:9 dropzone, drag and drop, photo strip with drag reorder and remove X, video player with frame strip, trim handles and cover picker, caption autocomplete and hashtag chips, Type, Visibility, Comments, Location, Add to shelf with inline create, Save to drafts, Post, toast with an Open link, plain error lines, `?type=short` and `?draft=` deep links). Files live in IndexedDB, metadata in the store; reloads keep posts and drafts. `/shelf` and `/shelf/:id` with shelf chips, shelf cards, 3/5 column grid, shared save sheet (checks on shelves holding the item), long-press or Edit multi-select, remove, move, create, rename, delete with a confirm row. `/activity` with six rows and filtered grids or lists. `/inbox` with Activity and Messages tabs, seeded conversations, `/inbox/chat/:userId`, unread clear on open, profile Message button linked. `/library` and `/history` redirect; side rail and create/saved buttons point at the new screens.
- **Still open for a later piece (all closed in piece 19):** cross-posting one file to several shapes in one post, comment threads on uploaded posts, catch-up, and trim playback in Watch.

### Piece 9: Inbox, settings and polish (done)

- Activity list with unread badges, mark read on open, day groups, filters and real rows from local actions.
- Messages with search, a people picker, requests with Accept and Decline, richer chat with day groups, read ticks, plain-text emoji and Escape/back paths.
- Settings: Account, Privacy, Playback, Notifications, Appearance, Accessibility, Data and About, all wired to real behaviour and persisted.
- Shell menus: profile three-dot has Settings and Your activity; shell avatar menu has Settings, Your activity and Sign out.
- **Done when:** the checks below hold at 390 and 1440 in dark and light, typecheck, lint and both builds pass, and the live site is verified.
- **Shipped:** `/inbox` top bar with search and settings icons, Activity/Messages tabs with unread counts, Activity filter chips, day groups (Today, Yesterday, date), rows with medium-weight handle, thumbnail, clock time and unread dot, post sheet or short/watch/profile targets, Mark all as read in an overflow menu, one-line empty states per filter. Local notifications from like, comment/reply, follow and save rows sit above the seeded rows; unread counts drive tab and shell badges. Messages: search, New message people picker, conversation rows, Requests view with Accept/Decline, private message-request seeds. Chat: View profile link, day groups, time under each bubble, right-aligned burgundy-tint own bubbles, single then double read ticks, emoji button inserting plain text `:)`, Escape closes and back works. Settings at `/settings` (stacked on phone) and `/settings/:section` (sidebar sections on desktop): Account with square-crop avatar upload, handle check and Save; Privacy switches and segmented controls that change the comment composer, messages and requests, chat activity line and a private profile label; Playback read by VideoPlayer (autoplay, speed, data saver) and Shorts (autoplay, speed, muted, data saver); Notification switches and Pause all gating local rows; theme segmented control and reduce motion; larger text, high contrast and captions default through root classes and tokens; storage line and three clear actions with confirm rows inside sheets; About. Shell avatar menu with Sign out plain line. README and screenshots updated.
- **Still open for a later piece:** time budget screen, offline/PWA polish, catch-up refinements, folder-level data export, and an account system (Sign out is a demo plain line by design).

### Piece 10: Playback detail, Shorts timeline and sound (done)

- Watch player with custom controls: growing scrub bar with time bubble, buffered range, keyboard seeking; play/pause, skip ±10, next; hover volume slider with saved volume and mute; speed menu 0.25x–2x tied to Playback default speed; fullscreen and double click; picture in picture when supported; captions and captions default; keyboard shortcuts with plain toasts; Autoplay next switch and End screen with Replay and next card; controls fade after 2.5s idle; touch-safe; reduced motion and data saver respected.
- Shorts: scrubbable bottom bar with elapsed/total time on touch; tap pause/play with brief glyph; hold for 2x speed; remembered mute; swipe still changes short and dragging the bar does not; loops with no dead end; feed and single short page share one component.
- Sound: credit line on every post, short and video card and on Watch (note glyph, scrolling long names, independent play/pause with equalizer, link to `/sound/:id`); `/sound/:id` with cover, title, artist, play/pause, post count and the videos, shorts and posts that use it; sounds in search (Top and Sounds group); Create post "Add sound" picker with search, preview, Original audio, saved on draft and post.
- Media: `scripts/make-sounds.py` synthesises 8 loopable demo tracks and SVG covers; MP3s and covers in `public/media/sounds`, 1.9 MB total, documented in README and `public/media/CREDITS.md`.
- Sweep: no bare browser controls, no "not built yet" text left, playlists and stories placeholder copy says "coming soon", volume/speed/mute/theme live in the store, no layout jump on control fade, no horizontal overflow at 390 or 1440.
- **Done when:** lint, typecheck, both builds pass; the live site plays, scrubs, changes speed, opens a sound page, plays a short, keeps mute across reload and logs 0 console errors; screenshots `watch-phone-dark`, `watch-desktop-light`, `shorts-phone-dark` and `sound-phone-dark` are reviewed.
- **Shipped:** custom `VideoPlayer` (scrub bar with hover/drag grow, time bubble, buffered track and keyboard range; `current / total`; play/pause, skip ±10 and next; volume hover slider with saved `settings.volume` and persisted mute; speed menu 0.25x–2x that writes `settings.defaultSpeed`; fullscreen and double click; PiP when `document.pictureInPictureEnabled`; CC and captions default; global shortcuts with toasts and focus handling; Autoplay next switch and End screen with Replay and next card with a 5s countdown; 2.5s idle fade and wake; data saver preload). Rewritten `ShortItem` (24px bottom range input with `touch-action: none`, grow + elapsed/total bubble, tap/hold 2x with "2x speed" pill and release restore, brief glyph, remembered mute, loop kept, sound credit overlay). Sound system: `src/lib/soundPlayer.ts` shared Audio controller, `SoundCredit` with marquee and equalizer, `/sound/:id` page, search sound rows and Sounds group, `SoundPickerSheet` in Create post with preview and Original audio, `soundId` kept on drafts and uploads. 8 demo MP3 tracks and covers in `public/media/sounds`. Seed posts, shorts and videos all carry a sound. README, PLAN and CREDITS updated; screenshots reviewed.
- **Still open after piece 12:** PWA install check on Android and desktop, offline launch check, time budget screen, playlists pages, stories pages and mood pages for uploads.

### Piece 12: Polish pass (done)

Gen Z asked for anti-AI look in everything, smooth and easy use, extreme comments, perfect posts, minimal inputs with no glow, and every small detail of chats and notifications right, based on deep research of the successful apps.

- **Research first:** `docs/RESEARCH-LIVE.md` records what loaded signed out on YouTube (watch page and comments), TikTok (explore) and what was login or network gated (X, Reddit, Instagram), plus the behaviour confirmed from their own help pages and teardown notes; it ends with the build rules used.
- **Inputs:** a global rule removes outline, shadow, border colour and background change on focus, tap and hover for every input, textarea and select; caret in accent colour; keyboard rings on buttons and links only. All `focus:border-*`, `focus:bg-*` and input `focus-visible:outline-*` classes removed.
- **Comments:** skeletons, error with Retry, empty state, Top / Newest sort, pinned comment with "Pinned by", Creator label, one-level replies behind View N replies / Hide replies, `Replying to @name` on nested replies, @ mentions with avatars, emoji strip, counter, Enter send and Shift+Enter newline, whitespace block, double-send lock, optimistic row with rollback and Retry, like with heart pop and Liked by line and list, long press / right click copy, action sheet (copy, share link with `?comments=1&comment=<id>`, pin, edit in 15 minute window with edited mark, delete, report).
- **Posts and feed:** view counts that add one view when a card is seen and agree across card, post page and profile grid; double tap like burst; Repost; Share sheet (copy link, send in chat, save, repost, quote post creating a local quote card); comment count from one selector; `/p/:id` post page for links; home feed error state with Retry.
- **Chat and inbox:** typing dots and header line, Delivered / Read ticks, unread divider with Mark as read, swipe right or long press actions (reply, copy, delete own), quoted reply preview in the bubble and composer, emoji strip, textarea composer; Messages list action sheet with Mark as read; Activity liked-post grouping with stacked avatars, explicit Mark all read, badge counts agree with tabs and rows; no dead taps.
- **Checks:** `npm run lint` 0 errors and the 4 fast-refresh warnings, typecheck, `npm run build`, `VITE_BASE=/vela/ npm run build`; 15 pages have no horizontal overflow at 390; inputs calm in a focus sweep; 0 console errors on normal loads; live site verified after deploy (comment, reply, like, share link, chat, badge counts, no input glow). Screenshots `comments-phone-light`, `comments-desktop-dark`, `post-actions-phone-dark`, `composer-focus-phone-light`, `chat-phone-dark`, `notifications-phone-light` reviewed.
- **Still open:** playlists pages, stories pages, time budget screen, mood pages for uploads, PWA/offline install checks, real device touch check for hold 2x and swipe reply, and the optional Supabase piece (only after Gen Z's input).

### Piece 13: Playlists, stories, time budget, moods and PWA (done)

- **Playlists** at `/playlists` and `/playlists/:id`: list page with Your playlists, Saved playlists and From other creators, a New playlist button, and a clean empty state. Create at `/create/playlist` (title, description, visibility). The detail page uses the first video as the cover, shows the owner and video count, and has Play all, Edit, Delete, Save for other people's playlists, and ordered rows with a drag handle. Owners reorder by drag or by the row menu (Move up, Move down, Remove from playlist), and can rename or delete with a confirm row in the sheet. Add to playlist lives on the Watch page and in the video card options menu on Home. Play all opens `/watch/:id?list=<playlist>` and plays the queue in order, with "Playing from", "Next in" and an End of playlist card. `/library?type=playlists` redirects to `/playlists`.
- **Stories** at `/stories/:handle` and from the home tray: full screen viewer with a progress bar for each story, tap right for next, hold to pause ("Paused"), swipe down to close, seen rings on the tray avatars, "YOUR STORY" with "Expires in 24h" for your own story, a viewer list on your own story, and a reply box plus five emoji reactions that land in that person's chat. Progress runs on real time and pauses while you type, hold, or leave the tab.
- **Time budget** at `/settings/time`: Time spent today with a progress bar, Daily limit switch and a 5 min to 2 hour slider, a warning banner at 5 minutes left or less, and a soft block at the limit in Shorts and on Watch with "Take a break" and "Watch 5 more minutes". Past 7 days bar chart with the daily average, and Reset today with a confirm row. Time comes from real seconds while a video or Short plays in this browser.
- **Moods:** the Mood picker in Create post is real (up to two moods). Mood pages at `/mood/:name` show that mood's mix feed with chips for the other moods and an empty state; `/moods/:name` redirects there. Your post shows mood chips under it in the feed, each one opens that mood page.
- **PWA:** Android Chrome and desktop use the browser install prompt. iPhone and iPad get an install bar with a "How" sheet that walks through Share > Add to Home Screen > Add. The built app caches its shell and media, so it opens offline from the home screen.
- **Checks:** lint, typecheck, `npm run build` and `VITE_BASE=/vela/ npm run build` pass. All new screens were clicked through on phone size in light and dark, and again on the live site with the service worker active and 0 console errors. Offline launch, the offline bar and cached screens were checked on the live site. Screenshots `playlist-phone-light`, `playlists-phone-light`, `playlist-desktop-dark`, `stories-phone-light`, `stories-phone-dark`, `stories-own-phone-light`, `story-viewers-phone-light`, `time-budget-phone-light`, `time-budget-desktop-dark`, `shorts-block-phone-light`, `mood-phone-light`, `mood-phone-dark`, `upload-mood-phone-light` and `install-ios-phone-light` were reviewed.
- **Still open:** a real phone check by Gen Z (hold 2x on Shorts, chat swipe to reply and soft keyboard, the install bar, and the Add to Home Screen steps on an iPhone). Sound credit look needs sign-off. The back end piece is next, only after Gen Z's input.

### Piece 14: UI/UX quality pass (done)

Gen Z asked for the app to look and feel like a real shipped product, using the phone screenshot and the Instagram inbox screenshot as the brief.

- **Auto-hide header:** on Home the top bar, tab row and mood row slide up and away when you scroll down and come back on scroll up. The bars move with a transform, so the page never jumps; they always come back near the top and on every page change. On Shorts the top chrome fades out 3 seconds after a clip starts and returns on a tap, move or key press.
- **Quiet moods:** the boxed mood chips are gone. Moods are a calm second row of text with a small icon; the active mood uses the burgundy accent. Post mood tags use the same quiet style.
- **Sound disc:** every card shows the sound like a music app: a 36px cover disc that turns while the track plays and pauses in place, a small play or pause badge, track and artist on two lines, and the view count on the right. Tapping the disc plays or pauses. Tapping the text opens the sound page, which uses the same disc.
- **Card order:** all cards follow one order: header, caption or title, mood tags, media, action row, sound row with views. Clip cards gained a full action row (like, comment, share, save).
- **Not interested:** the post and clip menus now have Not interested, which moves the item to the end of every Home tab on this device. The post menu also has Copy link.
- **Messages:** the Home top bar and the desktop top bar have a message bubble with an unread count that opens `/inbox?tab=messages`. The Messages screen follows the Instagram inbox: title with Requests and compose, rounded search, a story notes row, clean conversation rows with online dots, last message or Active now, time, unread count, and a camera shortcut that opens the chat with the composer ready. It reuses the existing chats, requests and stories.
- **Research:** findings and sources from X, Instagram, YouTube, Reddit and TikTok are in `docs/RESEARCH-LIVE.md`.
- **Checks:** lint, typecheck, `npm run build` and `VITE_BASE=/vela/ npm run build` pass. Phone at 390 and 320, and desktop at 1440, were clicked through in light and dark. All new screens were checked again on the live site. Screenshots `home-phone-light`, `home-phone-dark`, `home-desktop-light`, `home-desktop-dark`, `home-scrolled-phone-light`, `post-card-phone-dark`, `messages-phone-light`, `messages-phone-dark`, `messages-desktop-light`, `shorts-phone-dark`, `shorts-full-phone-dark`, `sound-phone-dark`, `mood-phone-light` and `mood-phone-dark` were reviewed.

### Piece 15: Instagram style chat screen (done)

Gen Z said the messages list was good but the open chat felt plain next to Instagram. This piece rebuilds `/inbox/chat/:id`; `/inbox?tab=messages` keeps its layout.

- **Composer:** one row with emoji at the left, a pill input (placeholder `Message...` on one line), a photo, sticker and GIF button inside the pill, a mic when the box is empty and a burgundy send arrow when there is text. No focus ring or glow. Enter sends on a keyboard, Shift and Enter adds a newline. `interactive-widget=resizes-content` on the viewport meta keeps the composer above the soft keyboard.
- **Bubbles:** mine on the right in `accent-fill` (burgundy) with `on-accent` text, theirs on the left in `surface-2` (grey), radius 22px, 15px text on a 20px line. Rows from the same sender within 5 minutes group: avatar once, time and ticks under the last bubble only, and the last bubble gets a 6px tail corner. Single tick = Delivered, double accent tick = Read.
- **Gestures and features:** double tap or double click likes with a heart burst and a heart badge; hold, right click or the hover More button opens the actions sheet with an 8 emoji reaction tray and Reply, Copy, Forward and Delete; the other person's reaction shows as a small bubble on the message; Forward sends the message to any person; typing dots and the `typing…` header line show for 1.6 seconds after a text is sent; swipe right starts a reply. Copy is hidden on voice and photo messages, which have no text to copy.
- **Shared content:** ShareSheet sends a `content` message with the item id. The chat draws a card with the thumb, type label, title and handle that opens the item page. Stickers show large with no bubble, GIFs play as muted bundled loops, photos are resized to a JPEG data URL from the picked file, and voice notes play real audio with a progress bar and full duration.
- **Voice recording:** the mic uses `getUserMedia` and `MediaRecorder` (opus, 32 kbps, 60 second cap) and shows a red dot and timer while recording. If the mic is off or missing, a toast says so. Recordings are saved as data URLs with the message on this device.
- **Header:** back, avatar with presence dot, name, Active now or Active recently, `typing…`, View profile next to the name, and call and video buttons that open a small sheet saying calls are not in Vela yet.
- **Extras:** day chips, the `New messages · Mark as read` divider, scroll to the newest message on open, a greyed `Sending…` bubble with ticks on delivery, `Not sent · Retry` when offline, and an empty state for a new chat with three starter lines. Requests rows use the same avatar size, meta type and buttons, with View profile added.
- **Data:** `ChatMessage` gained `kind`, `contentId`, `mediaUrl`, `posterUrl` and `durationSec`. `AppState` gained `chatReactions` and `chatDeleted`. Seed chat has a shared post card (`dm_11`), a sticker (`dm_12`) and reactions (`SEED_CHAT_REACTIONS`). New actions: `sendChat`, `toggleChatReaction`, `deleteChatMessage`. `Avatar` gained a 28px size. New shared pieces: `PresenceDot`, `chat/ChatComposer`, `chat/MessageBubble`, `chat/chatUtils`.
- **Checks:** typecheck, lint (0 errors, 4 old fast refresh warnings), `npm run build` and `VITE_BASE=/vela/ npm run build` pass. Checked on the dev server at 390 and 1440 in light and dark, and at 320 for overflow. Clicked through: send, sending and read ticks, offline Not sent and Retry, typing, double click like, reaction tray, long press menu, Reply, Forward, Delete, sticker, GIF, photo upload, voice note playback, share a post from its page to a chat, call sheet, empty chat and Requests. Screenshots `piece15-*` were reviewed. The live site was checked after deploy.
- **Still open:** real phone check by Gen Z of voice note recording, double tap and long press, and the soft keyboard over the composer.

### Piece 16: Smooth header scroll (replaced by piece 17)

Gen Z sent a video of Instagram and said the Vela header scrolls unprofessionally. This piece replaced the old 24px and 10px switch with one chrome block driven by the scroll through `--chrome-shift`, eased by a rAF lerp loop. A phone test showed the follow loop feels laggy. Piece 17 replaces this approach.

- **One block, transform only:** the top bar and the Home tab and mood rows carry `data-chrome-block` and the `chrome-shift` class. `scrollChrome.ts` writes one shared `--chrome-shift` pixel value to the root every frame and both elements use the same `translate3d(0, -shift, 0)`. They stay sticky and adjacent, so there is no layout jump, gap or content shift. When fully up, `html.chrome-away` turns pointer events off; focus inside the bar calls `showChrome`.
- **Continuous target:** scroll down adds `dy` to the target offset, up to the measured block height. Scroll up subtracts `dy`. At 8px from the top the target is 0. There is no threshold and no direction switch. The hairline rule is unchanged: the top bar border appears after 4px of scroll.
- **Weighted motion:** one rAF loop eases `current` toward `target` with an exponential lerp (28ms time constant to hide, 22ms to show) and stops when both match. No CSS transform transition remains on the chrome. Measured on dev: block edges stay 0px apart, the shift rises and falls without overshoot, and tiny back and forth moves change the shift by under 1px per frame with no away flicker.
- **Reduced motion:** with `prefers-reduced-motion: reduce` or the app's `reduce-motion` class the loop jumps straight to the target: shown at 96px or less from the top, hidden below that.
- **Pages:** Home uses the block (top bar plus tabs and mood rows). The profile bar also hides as a single block of its own height. Search, inbox, chat and other pages have no `data-chrome-block`, so their top bar stays fixed. The old `useChromeHidden` hook and its boolean state are removed.
- **Extra fix:** at 768 wide the desktop top bar was 70px wider than the viewport (this was already there before this piece). The left title basis is 160px from md and 220px from xl, and the search box and right cluster can shrink. There is no horizontal overflow at 768, 820, 900, 1024, 1200 or 1440.
- **Checks:** typecheck, lint (0 errors, 4 old warnings) and both builds pass. Dev server checks at 320, 390, 768 and 1440 in light and dark covered slow drags, fast flicks, momentum decay, mid-flight reversal and small moves. Scroll height and card position stay the same, the hidden header is not tappable, and there are no console errors. OS reduced motion and the app setting both jump without animation. Search, inbox, profile and SPA navigation (hidden Home, then Inbox, then Home) were checked. Screenshots `piece16-header-mid-390-light`, `piece16-header-mid-390-dark` and `piece16-header-mid-1440-light` were reviewed. The live site was checked after deploy.
- **Still open:** real phone check by Gen Z of the scroll feel under a thumb: iOS momentum, the rubber band at the top, and taps after the bar hides.

### Piece 17: Header scroll, second pass (replaced by piece 18)

Gen Z tested piece 16 on a real phone and said it feels laggy. Their final notes: the header should work like Instagram. Fixed at the top and peel away with the finger when scrolling down from the top; gone while scrolling down; scrolling up mid page brings back only the top bar (logo, search, messages); the tabs and mood rows come back only at the top.

- **Two layers, transform only:** the top bar carries `chrome-topbar` and the Home tabs and mood rows carry `chrome-tabs`. Both stay sticky and only move with `translate3d`. Heights are measured outside the scroll handler (`--top-h`, `--chrome-block-h`, kept up to date by a ResizeObserver and on reset and resize).
- **Peel at the top:** while the page has not yet scrolled a full block height (146px on phone, 154px on wide desktop) the top bar moves up by `min(y, top height)` and the tabs by `min(y, block height)`, so both peel in step with the scroll, with `transition: none`. Scrolling back up in this zone reverses it the same way. The top bar is fully gone at 57px (65px at 1440); the tabs finish at 146px (154px).
- **Hidden past the top zone:** the whole block stays hidden while scrolling down. Scrolling up brings back only the top bar after 8px of upward travel, with a 220ms `cubic-bezier(0.2, 0.75, 0.2, 1)` transform transition. It hides again after 12px of downward travel. The tabs stay at their hidden offset.
- **Tabs back at the top:** the tabs use their own scroll offset, so they stay hidden past the top zone and slide back in only in the last block height before the top, fully shown at the top under the top bar.
- **No smoothing loop:** a passive scroll listener schedules one rAF to batch the write once per frame. The offset is the scroll position, so there is no chase or trailing. No layout reads run in the handler.
- **Hidden means hidden:** `chrome-top-away` and `chrome-tabs-away` turn pointer events off when a layer is fully hidden. Focus inside the bar and the Up, Page Up and Home keys call `showChrome`.
- **Reduced motion:** with the OS setting or the app's `reduce-motion` class, no peel and no transition. Everything shows at or above the top zone and hides past it with a straight jump.
- **Pages:** the profile bar peels and hides the same way as the top bar with its own height as the block height. Search, inbox, chat and other pages have no `data-chrome-block` and keep a fixed top bar. The 768 wide overflow fix and the hairline rule are kept.
- **Checks:** typecheck, lint (0 errors, 4 old warnings) and both builds pass. Dev checks at 320, 390, 768 and 1440 in light and dark: peel in step (block edges 0px to 1px apart, at most one frame behind a 4px per frame drag), full hide, top bar only after 20px up, tiny moves do not flip, tabs and mood rows back at the top, taps hit the feed when hidden and below the bar, hairline transparent at the top and visible after scroll in both themes, no horizontal overflow, reduced motion by OS and app class with a straight jump, profile at 320 and 390, search, inbox and chat fixed, and page changes (hidden Home to Inbox, then back Home). Screenshots `piece17-peel-390-light`, `piece17-topbar-only-390-dark` and `piece17-topbar-only-1440-light` were reviewed. The live site was checked after deploy.
- **Still open:** a real phone check by Gen Z of the peel and slide feel under a thumb.

### Piece 18: Header scroll, third pass (done)

Gen Z tested piece 17 on a real phone and did not like it. In their words: the header should not feel like it disappears, it should feel stuck there, and the current slide while coming back is improper and lags.

- **Top bar always stuck:** the Vela top bar (logo, search, messages, and the profile bar on profile pages) is a plain sticky bar. It never slides, fades or hides, and it has no transform, no transition on position and no scroll listener. The hairline rule is unchanged: the top bar border appears after 4px of scroll.
- **Home tabs back in the flow:** the Home tab row and mood row are a normal block under the top bar. They scroll away with the feed and are there again when the page is back at the top. They are not sticky, and they have no transform or transition.
- **Scroll system removed:** `src/lib/scrollChrome.ts` is deleted. The `chrome-topbar`, `chrome-tabs`, `chrome-peeling`, `chrome-top-hidden`, `chrome-top-away` and `chrome-tabs-away` classes, the `--top-h`, `--chrome-block-h`, `--top-peel`, `--tabs-peel` and `--topbar-h` CSS values, the rAF scroll listener and resize observers, the pointer-events toggles, the keyboard and focus restore, the `data-chrome-block` hooks and the `autoHide` route flag are all gone. The app shell no longer starts a scroll listener.
- **Kept:** the 768px desktop top bar overflow fix, the sticky and fixed top bars on search, inbox, chat, settings and the profile page, the hairline, and the reduced motion setting. The reduced motion rules for the rest of the app are untouched.
- **Checks:** typecheck, lint (0 errors, 4 old warnings) and both builds pass. Dev checks at 320, 390, 768 and 1440 in light and dark: the top bar stays at the top with no transform and the border colour transition only, the tabs scroll out with the page (top 57 at the top, about -243 at 300px, back at 57 at the top), the feed starts right under the tabs at the top (146px on phone, 154px at 1440), taps land on the feed, no horizontal overflow, the hairline turns from transparent to the line colour after scroll, no chrome classes in the page, no console or page errors. Search, inbox, chat, settings and the profile page keep a fixed top bar. Page changes from a scrolled Home to Search and back keep the top bar at the top. Reduced motion by app class keeps the top bar and the tabs in the flow. Screenshots `piece18-home-top-390-dark`, `piece18-home-scrolled-390-light` and `piece18-home-scrolled-1440-dark` were reviewed. The live site was checked after deploy.
- **Still open:** a real phone check by Gen Z of the new plain scrolling feel.

### Piece 19: Leftover features and rough edges (done)

Gen Z asked to close the remaining gaps from the piece 8 and 9 notes and the rough edges they hit on phone and desktop. Research notes for this piece are at the end of `docs/RESEARCH-LIVE.md`.

- **Cross-post one upload:** `/upload` replaces the single Type row with "Post as" chips (Post, Short, Video). A video can pick one, two or all three; photos stay Post only. One item is created with `shapes` on it, one id, one caption, one cover and one comment thread. New helper `src/lib/shapes.ts` (`getShapes`, `hasShape`) drives every shape filter: Home Mix, Posts, Videos and Subscribed, `/shorts`, Watch and its Up next list, playlists, search, tag pages, sound pages, profile tabs and the profile grid. `PostCard`, `ClipCard` and `ProfileGrid` take the shape of the list they sit in, so a cross-post shows as a post card in Posts, a video in Videos and Watch, and a short in Shorts, and the profile tabs count it in each place it appears. Drafts store the chosen shapes. The `@` and `#` suggestion list is now a floating list, so closing it on blur never shifts a chip under a finger.
- **Comments on your own uploads:** the comment sheet already worked on any thread id; this piece verified the full flow on an uploaded item: add a comment, reply, like a comment, edit your own (edited mark), delete your own, and reload. Comments, likes and edits persist. The card, the Watch page and the comment sheet all show the same count from `getCommentsFor`. The upload's comment switch and the "who can comment" setting still apply.
- **Trim playback in Watch:** `VideoPlayer` computes a play range from `trimStartSec` and `trimEndSec`. Playback starts at trim in (or resumes a saved spot only inside the range), stops at trim out with the End screen and saves the clip as finished, and the time readout shows elapsed / trimmed length (`0:03 / 0:08`). The scrub bar, buffer fill, hover bubble, skip keys, 0–9 jump and replay all work in the trimmed range. A clip with no trim (or a full-length trim) plays from 0 to its end as before. The upload trim strip now keeps the two handles outside the clipped frame area, so the full grab area is visible and usable at 0% and 100%.
- **Catch-up:** new `getCatchUpItems` selector returns unseen non-story items from people you follow, newest first, and `getInboxCounts` adds `catchUp`, so the Inbox badge = Activity + Catch-up + Messages. Inbox has a Catch-up tab (`/inbox?tab=catchup`) and `/catchup` is a real page. Rows are grouped by actual day (Today, Yesterday, then a date), carry an unread dot, and open the item while marking it seen, so the row, dot and count clear at once. "Mark all as read" clears the list, the badge drops, and the all-caught-up empty state shows and stays after reload.
- **Data export:** new `src/lib/exportData.ts` builds one JSON document (profile, settings, likes, saves, follows, comments, uploads, chats, watch history and sessions, playlists, shelves, drafts, followed tags, recent searches) and downloads it with a Blob and a hidden anchor as `vela-data-YYYY-MM-DD.json` in local date. `/settings/data` has an "Export your data" card with a short list of what is inside, a Download JSON button, a toast, and a success line with the file name and size; the button turns into Download again.
- **Install strip on wide screens:** `InstallBar` is now phone only (`md:hidden`). It stays fixed on phones (above the bottom bar or at the bottom edge) and is gone from 768px up, so it never sits in the flow. Home tabs sit right under the top bar on first load at 320, 390, 768 and 1440 (57px on phone and 768, 65px at 1440).
- **Also fixed on the way:** post media now shows the cover frame for a video entry (`PostCard`, search post rows and the sound page post grid), so a video posted as a post shows its cover image instead of a broken frame; the video player keeps the trimmed readout on the end frame.
- **Checks:** typecheck, lint (0 errors, 4 old fast-refresh warnings), `npm run build` and `VITE_BASE=/vela/ npm run build` pass. Dev checks on a fresh profile: one upload with all three shapes lands once in Posts, once in Shorts, once in Videos and in all three profile tabs with correct counts; `/shorts` opens on the cross-posted short; comment add, reply, like, edit, delete, reload and matching counts on card, Watch and Your activity; trimmed clip starts at 2s, stops at 10s, readout `0:08 / 0:08` on the End screen, Replay restarts at 2s, key 9 lands at 9.2s, scrub clicks at 25% and 95% land at 3.9s and 9.7s; untrimmed clip range 0 to 98s; Catch-up 20 rows across 10 day groups, badge 33 = 7 + 20 + 6, one row opened drops both row and badge by one, Mark all as read shows the empty state and the badge drops to 13, reload keeps it; export download produces `vela-data-2026-12-26.json` (88 KB) with all sections and parses as JSON; sweep at 320, 390, 768 and 1440 in light and dark on Home, Inbox, Settings Data, Upload, Watch, profile and Your activity: no horizontal overflow, 0 console errors, no install bar from 768px up, tabs at the top bar bottom. Screenshots `piece19-upload-shapes`, `piece19-upload-comments`, `piece19-watch-trim` and `piece19-export-success` were reviewed. The live site was checked after deploy.
- **Still open:** a real phone check of the shape chips and trim handles by thumb, the iOS install bar position above the bottom bar, and a decision from Gen Z on the default shapes for a video (Short + Video, or Post + Short as well) and whether catch-up should include likes and comments or stay uploads only.

### Piece 20: Header wordmark, header icons and Watch page (done)

Gen Z sent two reference screens: the Instagram top bar and the YouTube phone watch screen. Research notes for this piece are at the end of `docs/RESEARCH-LIVE.md`.

- **Header wordmark:** the app icon is gone from the top bar. The bar starts with the word "Vela" in Grand Hotel, a script typeface under SIL OFL 1.1, self-hosted from `src/assets/fonts/GrandHotel-Regular.ttf` (licence text sits next to it). Both suggested fonts (Grand Hotel and Yellowtail) were set at 26px and compared: Grand Hotel is upright and condensed and reads closest to the Instagram script; Yellowtail is slanted brush and also under Apache 2.0, not OFL. The font loads with `font-display: swap` and a serif fallback, so text is never invisible. The wordmark is real text in a link named "Vela home", uses the accent token (burgundy `#7E1F31` in light, the lighter accent `#B84A5E` in dark), and sits on the same centre line as the header icons (both centres at y=28 on phone, y=32 at 1440). The side rail uses the same wordmark at 1440. The old mark stays only where it belongs: the PWA icons, the favicon, the install bar, the not-found page and the narrow side rail.
- **Real header icons:** the main top bar has two icons on the right at every width: Search (magnifier) and Messages (a round chat bubble with a soft tail, drawn without any bolt inside). Both are 24px, 1.8px stroke, round caps, on 44px tap targets, and sit on the same grid. The unread count is a burgundy badge with white text, capped at `99+`; when notifications are paused the number is hidden and the icon shows a plain dot. The old header extras are removed: the desktop search field, Upload button, Inbox bell, Settings icon and account avatar. Upload stays reachable on desktop from a new Create item in the side rail, and on phones from the bottom bar. The top bar is still a plain sticky bar with the hairline rule and no hide or slide animation, and the tabs stay in normal flow under it.
- **Watch page:** `/watch/:id` is rebuilt like the YouTube phone watch screen. Player at the top, full width (it keeps every piece 10 control, plus speed, captions, picture in picture and fullscreen). Under it: the title, then one meta line (likes, views, age, and a "more" link that opens the description sheet). Channel row with avatar, name, verified badge, `@handle · N subscribers`, a Subscribe pill (solid burgundy when subscribed, label "Subscribed", tap toggles) and a reminder bell that toggles follow notifications. One joined pill group for the action row: Like with count, Dislike (new `dislikes` list in the store, likes and dislikes cancel each other), Share with the real repost count, Save, Remix and a "..." menu (Not interested, Copy link, Save to playlist, Open channel, Report video). Comments card with count, Top / Newest sort, an avatar and "Comment…" input that opens the composer, the top two comments and a "View all N comments" row that opens the full sheet; counts come from the same thread count as piece 19. Up next has real rows (thumbnail, duration chip, two-line title, channel, views and age), the autoplay switch and a queue line. At 1024px and up the page is two columns (player, info and comments on the left, Up next on the right, 396px wide at 1440); on phones everything stacks under the video. The Remix sheet opens `/upload` with `type` and `sound` set, so the chosen sound is preselected. Trim playback is unchanged: the trimmed clip still starts at trim in, stops at trim out and shows the trimmed length.
- **Checks:** typecheck, lint (0 errors, 4 old fast-refresh warnings), `npm run build` and `VITE_BASE=/vela/ npm run build` pass. Dev checks: Grand Hotel loads (`document.fonts.check` true, status loaded), wordmark and icons share one centre line at 390 and 1440, accent colours match both themes, header shows only Search and Messages at 44x44, tabs sit at the top bar bottom on Home. Watch at 390: like, dislike, cancel like, subscribe, unsubscribe, bell on/off, description sheet, shelf sheet, share sheet, more menu with Not interested and undo, Remix links (`/upload?type=short&sound=snd_park_bench`), comment sort, comments card count, add a comment from "Comment…" and see it counted on the card after reload, likes kept after reload. Trimmed clip: starts at 2s, readout `0:00 / 0:08` then `0:05 / 0:08` paused at 7.3s, stop at 10.2s with the End screen and `0:08 / 0:08`, seek range 2 to 10, Replay restarts at 2s. Sweep at 320, 390, 768 and 1440 in light and dark on Home, Watch, Inbox Catch-up, Settings Data, Upload and profile: no horizontal overflow, 0 console errors, no install bar from 768px up. Screenshots `piece20-header-390-light`, `piece20-header-390-dark`, `piece20-header-1440-light`, `piece20-header-1440-dark`, `piece20-watch-phone`, `piece20-watch-1440`, `piece20-watch-trim` and `piece20-comment-composer` were reviewed. The live site was checked after deploy.
- **Still open:** a real phone check of the header bubble and badge by thumb, the pill row scroll feel and the comment composer over the soft keyboard, and a decision from Gen Z on whether the wordmark should stay on Home only or appear on every tab, whether Save keeps its label on phones (the pill row scrolls on a 390 phone), and whether Dislike should send any signal or stay a private local mark.

### Piece 21: Audit and feed control (done)

Full findings and sources are in `docs/AUDIT.md`.

- **Audit:** live apps (Instagram "Your algorithm" and reset, TikTok "Why this post", Manage topics, keyword filters and feed refresh, YouTube history pause/clear and "Tell us why", X For You / Following) plus 2025–2026 store review complaints: Reddit forcing For You as the default (251 negative reviews in three 2026 waves), "not interested" fading unless repeated (Northeastern study, about 84% vs 48% for skipping), Snapchat notifications that will not turn off, hidden-posts tools that charge or leak, UK review themes and TikTok complaint threads.
- **UX gaps fixed:** scroll position is restored on back (`<ScrollRestoration />` in the shell) and new pages open at the top; the Home feed choice survives reload; "Report video" now stores the report and says it stays on this device; Following has real empty states (no follows yet, or nothing new) with a route to search; every Home feed ends with a "You're all caught up" card; a feed emptied by muted topics or hidden words explains why and links to Settings, Feed; the Watch history row in Your activity opens the new `/history` page.
- **Feed quality:** `rankForYou` in `src/lib/rank.ts` scores For You with real local signals: watch-through (finished or 85% or more), skip (under 20% and not finished), like, save, comment, follow, not-interested reason, Show fewer topics, recency, topic match, a small popularity prior and a stable session jitter. Pull to refresh rotates the seed. Shorts For You uses the same function for short items only. "Why am I seeing this?" is at the top of every card menu: one plain line from the strongest reason (for example "Because you follow Sam Whitaker.") and a "Show fewer like this" button that hides the item, records "Too repetitive" and lowers the topic.
- **Feed control:** Home tabs are now For You, Following, Posts and Videos. For You and Following remember the choice in `settings.feedMode` and use it when Home opens with no tab in the URL. "Not interested" asks one question with four answers (Not for me, Too repetitive, Already seen, Wrong mood), stored in `feedback`, and the menu then shows "Undo not interested". New Settings, Feed section: default feed, seven topics to mute, up to 30 hidden words (24 characters each, matched against caption, title, tags and topic), and "Restart my recommendations". New `/history` page: list with progress, Pause history (new positions are not saved; playback and the time budget still work), Clear with a confirm sheet (keeps likes, saves, badges and screen-time totals).
- **Privacy and security:** no `dangerouslySetInnerHTML` or `innerHTML`; upload type and size limits; React text rendering for all user text; local-only export. Fixed here: profile links pass through `safeExternalUrl` (only http and https, bare domain gets `https://`, `rel="noopener noreferrer nofollow ugc"`), the fake report toast, and feed state that was lost on reload. Labels with no back end (private account, audience rules, reports) and the "needs the back end" list are written down in `docs/AUDIT.md`, not faked.
- **Retention, done honestly:** on `/history`: streak from real watch time (one minute counts a day, two freeze days bridge missed days automatically, no loss threats), daily recap (minutes, videos opened, finished, likes, comments, saves), "On this day" memories with an honest empty state, eight progress badges from real actions only. Quiet hours in Settings, Notifications: a start and end time, and inside the window no new Inbox rows are added (nothing is queued). Every notification toggle changes real behaviour; quiet hours joins Pause all in `notifyAllowed`. The streak flame has one small gentle pop, off with Reduce motion.
- **Checks:** `tsc` 0 errors, `npm run lint` 0 errors (4 old fast-refresh warnings), `npm run build` and `VITE_BASE=/vela/ npm run build` pass. Dev checks on a fresh profile: card menu shows "Why am I seeing this?" with "Because you follow Sam Whitaker." and "Show fewer like this"; "Not interested" → "Too repetitive" stores `feedback: { c_p25: 'repetitive' }`, shows the toast and survives a reload; Following sets `feedMode` to `following` and Home reopens on Following; muting Travel and hiding "espresso" drops For You from 51 cards to 39 with no Travel card in the top 12; Watch played 9 seconds, the history row shows `0:11 of 1:38`; Pause history sets the flag; Clear empties history and keeps screen-time sessions; quiet hours toggles on and the line reads "Quiet hours are on now (22:00 to 07:00). New activity rows are held back."; "Restart my recommendations" clears notInterested, feedback, lessTopics and seen and keeps muted topics and hidden words. Screenshots `piece21-home-foryou-390-light`, `piece21-why-this-390-light`, `piece21-not-interested-390-light`, `piece21-following-390-light`, `piece21-feed-settings-filled-390-light`, `piece21-feed-settings-lower-390-light`, `piece21-history-390-light`, `piece21-history-390-dark`, `piece21-history-1440-light`, `piece21-badges-390-light` and `piece21-quiet-hours-390-dark` were viewed.
- **Still open:** a real phone check of the new sheets and switches, the native time picker for quiet hours, the hidden-word keyboard, and Safari private mode. Decisions for Gen Z: streak by one minute of watch or by a visit; whether Following includes your own posts; whether muted topics should also apply to search; and whether "Show fewer like this" should lower the topic only or the author too.

### Piece 22: Performance pass (done)

Full before/after numbers and what each change gave are in `docs/PERFORMANCE.md`.

- **Measured first:** baseline written to `docs/PERFORMANCE.md` before any change: one 815 KB JS file (232 KB gzip) before Home paints, 11 font files (125 KB of unused Instrument Serif), service worker precaching 100 entries / 5,316 KiB, Lighthouse mobile 65 (LCP 3.0 s, TBT 1,390 ms, CLS 0, 929 KiB).
- **Route-level splitting:** every page except Home and the shell is `React.lazy` with one `Suspense` boundary in `AppShell` and a `RouteSkeleton` fallback that matches the feed skeleton (no spinner). Home no longer downloads Watch, the player, Create post, Settings or Chat. First Home JS 232 KB gzip → 154 KB gzip. `ChatAttachSheet` is split out of the chat composer.
- **Heavy leaves:** lazy `VideoPlayer` on Watch (with an `aspect-video` placeholder), lazy `StoryViewer` on Home, lazy `CommentsSheet` mounted only when open, lazy media picker in chat.
- **Media:** first card image eager + `fetchpriority="high"`, below-fold images lazy and async decode, width/height on avatars and thumbnails, poster frames kept, Shorts preloads only the active and next video, Watch preloads only the next poster when autoplay is on.
- **Fonts:** Instrument Serif removed, Instrument Sans latin variable woff2 self-hosted, both fonts preloaded, `font-display: swap`, no second weight. Grand Hotel stays as one TTF because of its Reserved Font Name.
- **Paint and repeat visits:** app renders before `hydrateUploadMedia()` runs; service worker precaches only the shell and code (1,000 KiB) with a separate image cache for `/media/`; HTML is never runtime-cached and updates still ask first.
- **Result:** Lighthouse mobile 65 → 66 median (66 / 70 / 66), FCP 2.5 → 2.1 s, speed index 3.6 → 2.9 s, JS transfer 232 → 155 KB, total 929 → 804 KiB, fonts 11 files → 2, precache 5,316 → 1,000 KiB. TBT and LCP did not clearly move; TBT stays ~1.5 s because Home renders all feed cards at once. Nothing in this piece changes how any screen looks or behaves.
- **Checks:** `tsc`, lint (0 errors, 4 old warnings), `npm run build` and `VITE_BASE=/vela/ npm run build` pass. Dev smoke on a fresh profile: Home 51 cards, first card image eager + high priority, comment sheet opens (lazy), story viewer opens (lazy), Watch plays and preloads only `v03.jpg`, Shorts has one playing video (16 tags, 1 `src`, next one `preload="auto"`), chat attach sheet opens (lazy), Settings, History, Upload, Profile, Inbox load, 0 console errors. Lighthouse after on the live site (3 runs). Live build hash checked.
- **Still open:** a real phone check of first-load scroll feel, the image cache on iOS, Shorts autoplay/data use on cellular, and the update prompt after a deploy. Gen Z decisions: keep the image cache, keep prompt updates or auto-update, allow fewer cards on first paint to cut TBT, and whether to recompress `public/media`.

### Piece 23: Feedback pass: header, Watch, fullscreen, comments, Shorts (done)

Gen Z's notes on pieces 21 and 22 are fixed here. Nothing else on those pieces changed.

- **Home header:** the big row reads Mix / Posts / Videos / Shorts again, 15px labels in equal columns, with a 2px accent underline that sits exactly under the label and moves on the 180ms ease (no glow, no scale). For You / Following is now a quiet capsule switch under the tabs and remembers the choice; Following keeps the day-grouped list from people you follow and works inside every shape tab. The mood row starts with "Any mood" so it no longer clashes with "For You". The first paint shows 12 cards, then the next 12 join as the feed scrolls; "You're all caught up" shows only when the list ends.
- **Watch:** the action row is YouTube's capsule row: one joined capsule for Like with count and Dislike, then 36px capsules with a 6px gap for Share with count, Save (bookmark icon and Save / Saved label, accent when saved), Remix (music note only below 420px, like YouTube's icon) and more. At 390 all of it fits without scrolling; at 320 the row scrolls sideways like YouTube. Channel row reads Follow / Followed and "@handle · N followers"; the toast says Following / Unfollowed. Comments card uses the same sort capsule as the sheet: Top comments / Newest.
- **Fullscreen:** on phones the fullscreen call asks the browser to lock landscape (Screen Orientation API, coarse pointer and 900px or less) and unlocks on exit; when the lock is refused the video still fills the screen in the current turn. Browsers with no element fullscreen fall back to the native video player (which is landscape on iPhone). Desktop and tablets keep their turn.
- **Comments:** the sort is a hand-made capsule: light track, raised pill on the active choice, labels Top comments and Newest. Opening the sheet focuses the panel, not the field, so the keyboard stays down until the field is tapped.
- **Shorts:** the creator row on Shorts in Home and in the Shorts feed has a Follow / Followed pill. Stopping a Short shows one centered Play badge only; the second pause glyph that used to stack on top is gone. Resume shows one short Play flash.
- **Media, light recompress (quality checked side by side on p30):** all 70 JPGs re-encoded at q:v 6 with metadata stripped, same pixel sizes: photos 34 files 3,940,402 -> 3,764,738 B (-175,664, 4.5%), shorts posters 16 files 297,845 -> 297,618 B, video posters 8 files 129,665 -> 129,535 B, avatars 12 files 41,787 -> 40,012 B; total 4,409,699 -> 4,231,903 B (-177,796, 4%). MP4 and MP3 files were not touched: a test re-encode of the largest short at CRF 26 made it bigger (951,587 -> 1,346,668 B), so the originals stay.
- **Checks:** tsc 0 errors, lint 0 errors (4 old warnings), `npm run build` and `VITE_BASE=/vela/ npm run build` pass. Dev checks on a fresh profile: Home 12 cards then 24 after a scroll, tabs Mix / Posts / Videos / Shorts, For You / Following capsule switches and survives reload, Following shows day groups, Shorts tab shows Follow / Followed and toggles, Watch row fits at 390 (scroll 375 = client 375), Follow / Followed toggles with toast, comments sheet opens with focus on the panel (not the textarea) and capsule Top comments / Newest, Shorts tap to pause shows exactly one centered Play icon and resume plays, 320 and 1440 have no horizontal overflow, 0 console errors. Screenshots `piece23-home-header-390-light`, `piece23-home-header-320-light`, `piece23-home-header-1440-light`, `piece23-home-following-390-light`, `piece23-home-shorts-390-light`, `piece23-watch-390-light`, `piece23-watch-390-dark`, `piece23-watch-1440-dark`, `piece23-watch-320-light`, `piece23-comments-capsule-390-light` and `piece23-shorts-paused-390-light` were viewed. Live site checked after deploy.
- **Still open:** a real phone check of the fullscreen landscape lock on Android Chrome and the iPhone native player, the feel of the Follow pill on Shorts in both feeds, the capsule switch under the header by thumb, and the 320 sideways scroll of the Watch action row. Decisions for Gen Z: none needed on this pass beyond whether the Follow pill should also show on Home video cards (it is on shorts and on Watch now).

### Piece 24: Creation studio (done)

The Create screen is now a real tool set: a CapCut-lite editor, post options after editing, and story tools. Everything stays on this device (localStorage + IndexedDB); there is no cloud upload and no new database.

- **Editor before publishing (`/studio`, lazy route, opened from Create post):** video and photo posts can be edited before they go out. The studio opens on a working draft (Create post saves one and hands over `?draft=<id>`), and Done writes the whole edit back to the draft, so drafts save and resume the edit itself.
- **Trim:** filmstrip with 8 thumbnail frames, start and end handles with big grab areas, tap the strip to move the playhead, "Start at end of playhead" buttons, live preview, and a real cut on export. Output length updates with speed.
- **Speed:** 0.5x, 1x, 1.5x, 2x chips. The preview video plays at that rate (playbackRate) and export sets the same playbackRate, so two minutes at 2x
 becomes one minute in the file.
- **Filters:** eight named looks (Original, Warm, Cool, Mono, Fade, Punch, Film, Night) built as one CSS filter string used by the CSS preview and by canvas `ctx.filter` on export, with a 0–100 strength slider. Swatch tiles preview each look on the photo (or its name when there is no still).
- **Text overlay:** up to 4 overlays. Add text, drag it on the preview (pointer events, works with touch), colour from tokens plus black and white (White, Black, Burgundy, Rose, Ink, Cream), size 12–44, align left/centre/right, background chip on/off, Show from / Show until sliders, remove, and an Undo stack (20 steps). The last 3 dragged positions are remembered as Position 1–3 chips and can be re-applied. Overlay timing uses source time, so a trimmed/speed clip shows the overlay at the right moment.
- **Cover picker:** scrub the playhead then "Use current frame" (renders the frame with filter and overlays at 360 px JPEG), or upload a cover photo (JPG/PNG/WebP up to 10 MB, saved as a 360 px JPEG data URL). The chosen cover becomes `posterUrl`, so it shows in the feed and on Watch.
- **Sound picker:** the same bundled demo tracks as before (public/media/sounds, listed in public/media/CREDITS.md), plus "Use original sound instead". Start offset and volume sliders (sound start 0 to length−1 s, volume 0–100%). The chosen sound is stored on the draft and mixed into the export from the offset at the volume.
- **Encode on publish (`src/features/studio/encode.ts`):** on Post, an edited clip is rendered in the browser: a canvas capped at 720 px on the long side (even width and height) gets the filter and overlays per frame; `canvas.captureStream(30)` plus a Web Audio `MediaStreamDestination` (the picked sound from its offset at its volume, or the clip's own audio) feed a `MediaRecorder` (`video/webm;codecs=vp9,opus` where supported). The trim range and speed set the real duration. Photos go through a canvas + `ctx.filter` + overlays and come out as JPEG. The exported blob is stored under a new IndexedDB key and published through the same upload path; the raw cut file keys are deleted. The 50 MB video and 10 MB photo limits are unchanged. A progress bar shows "Encoding … n%" in the bottom bar and header button; if the browser cannot encode (no MediaRecorder, no captureStream, or an error), the post falls back to the raw file, shows "This browser could not encode the edit. Posted the original clip." as a toast and a note on the Create screen, and still publishes.
- **Drafts:** "Save to drafts" stores the whole edit (`draft.edit`), `updatedAt`, post type and schedule. Your activity → Drafts lists each draft with its thumbnail, "Edited / Saved" and relative last-edited time, and a resume button ("Edit" goes back into the studio, "Open" to the post screen). Delete asks for confirm and removes the draft with its files; the empty drafts state is a proper EmptyState with a Create post button. Closing the studio with unsaved changes opens a sheet: Save edits and go back, Reset to last saved, or Leave without saving; `beforeunload` also warns.
- **Post options (Create post):** Post / Poll / Q&A chips. Poll takes a question and 2–4 answers; on the post, each option is a 44 px button, `actions.votePoll(contentId, optionId)` stores one vote per device in `state.pollVotes`, and the results (percent plus "Your vote") replace the buttons after voting. Q&A takes an optional prompt and shows a question box on the post; a question is saved with `actions.addComment({ isQuestion: true })`, listed under the Q&A box, and shows a "Question" chip in the comments sheet.
- **Schedule:** a Schedule row opens a sheet with a local date-time picker and the line "Local only: the post goes live on this device when Vela is open, or the next time you open it after this time." A scheduled post has `scheduledAt` in the future and is filtered out of every feed (`isScheduled`, `getLiveUploads`, `getAllContent`, `getContentById`). `/scheduled` lists them soonest first with Publish now, Reschedule (sheet) and Cancel (confirm sheet that removes the post and its files); the header has a local-schedule note and an empty state. Home ticks every 30 s so a post that becomes due joins the feed while the app is open; after a reload, due posts are live on first render.
- **Video reply:** "Reply with video" in a comment's options sheet closes the comments and opens Create post with `?reply=<contentId>&comment=<commentId>`, a quote banner at the top ("Video reply to @handle" and the comment text), and the comment fields stored on the post (`replyToCommentId`, `replyToHandle`, `replyToText`, `replyToContentId`). The comment row then shows a "Watch video reply" link, the reply post carries the quoted comment, and Watch shows the quote with a link back to the original video.
- **Duet and Stitch:** Watch's "…" sheet and the Share sheet on video items offer Duet and Stitch. Duet opens Create post with `?duet=<id>` and a banner; Stitch opens `?stitch=<id>&s=0&e=5` with a banner and segment start/end inputs. The post stores `duetOfId` or `stitchOfId` (+ `stitchStartSec`, `stitchEndSec`). Watch plays a duet in `DuetStage` as two side-by-side panes (source muted, both looping, one Play/Pause/Replay) and a stitch as the source segment first and then the own clip, labelled by phase. Both ways: a duet/stitch links to its source ("Duet with @handle · view source"), and the source page lists its duets and stitches as links. Home video cards and Shorts carry a Duet/Stitch/Video reply mark too (no Follow pill was added on Home video cards).
- **Story tools (`/studio/story`, reached from "New story" in the story tray and from an "Add yours" prompt):** burgundy background or a photo (JPG/PNG/WebP up to 10 MB, stored in IndexedDB), big text, and stickers: poll (question + two answers, one vote per device in `state.storyPollVotes`, results after voting), countdown (label + date/time, shows d/h/m left, "Remind me" toggles `state.storyReminders`), mention (@handle, checked against real accounts, links to the profile) and "Add yours" prompt. Everything renders inside the existing StoryViewer; a story with stickers waits on screen instead of auto-advancing so it can be used, and tapping an "Add yours" prompt opens the story studio with that prompt pinned (`?prompt=<storyId>`), storing the reply link in `state.storyPromptReplies` and showing the reply count on the prompt.
- **Polish:** all tool buttons and pickers are 44 px or larger, inputs only show a 2 px outline for keyboard focus (`focus-visible`), the studio bottom rail has 50 px wide tools so all six fit at 320, the stage is an aspect-fit box (`44dvh`, `52dvh` on desktop) so overlays stay touch-safe, the story studio works with the phone keyboard (single column, no fixed footer), focus is not trapped.
- **Guardrails:** burgundy tokens only, no purple, no gradients beyond the existing scrims; no external calls (fonts, sounds and all logic are local); the editor routes are separate lazy chunks so Home does not download them (see `docs/PERFORMANCE.md`).
- **Checks:** tsc 0 errors, lint 0 errors (4 old fast-refresh warnings), `npm run build` and `VITE_BASE=/vela/ npm run build` pass (entry 517.26 kB / 157.95 kB gzip, StudioPage lazy 31.63 kB / 9.92 kB gzip, precache 77 entries / 1,104.4 KiB). Dev checks on a 390×844 profile (light and dark) plus 320, 768, 1440: dragged the trim end handle (0:06 → 0:04), set 2x (output 0:03), Punch filter, added "Golden hour" text and dragged it 3 times (Position 1–3: 69%/58%, 52%/86%, 77%/67%), cover from current frame, sound Kitchen Light, Done → "Edited in the studio · trim · 2x speed · Punch · 1 text · cover · sound" → Post showed "Encoding 13%…" → published upload `usedEditor: true`, media key `edit_…`, poster data URL, durationSec 2. The stored file is `video/webm;codecs=vp9,opus`, ffprobe shows vp9 406×720 + opus, and it plays to the end (2.029 s) on Watch. Photo edit (Warm + text) published as JPEG with a Poll ("Which edit do you like?"): before voting both options were buttons, after voting results showed 50% / 50% with "Your vote" and no buttons left. Q&A post stored the question (`isQuestion`) and listed it under the box. Video reply from a comment quoted it ("Does the punch filter work?") and the comment then showed "Watch video reply". Duet played both clips together at 1.5 s and the source page showed "Duet · @manish"; Stitch played source 0–5 s then the own clip, with the phase label changing. Story with text + poll + countdown + mention + prompt: vote showed 69% · yours / 31%, Reminder me toggled to "Reminder on", "Add yours" opened the studio with the prompt and the reply was stored in `storyPromptReplies`. Drafts: saved (thumbnail, "Edited Just now · studio edit"), resumed with 1.5x and Cool kept, discard sheet on close, "Leave without saving" kept the draft unchanged, delete confirm removed it and showed the empty state. Schedule: a future post stayed out of the feed, Reschedule moved its time, Publish now published it, Cancel removed it; a post scheduled 77 s ahead appeared on Home 21 s after its time while the app stayed open, and due posts were live on reload. 0 console errors in the runs. Screenshots `piece24-*` (37 files) saved and viewed at 320 / 390 / 768 / 1440 in light and dark.
- **Still open:** a real phone check of the encode time and heat for a 60 s 1080p clip (encoding runs in real time, so a 60 s clip takes about 60 s at 1x), iOS Safari `MediaRecorder` (no WebM on older iOS, the mp4 path is tried, else the raw fallback), audio/video drift and sound quality from the Web Audio graph, the soft keyboard over the studio bottom rail, and the native date/time pickers on Android and iOS. Gen Z decisions: keep the 720 px cap and ~2.2 Mbps bitrate for edited clips; keep vs drop the "a story with stickers waits for a tap" rule; whether a poll should show seeded demo tallies or start from zero; whether duet/stitch should be offered on Shorts' Share sheet too (now Watch + Share on video cards).

### Piece 24 follow-up: the lost edited clip (done)

First live check after the Piece 24 deploy: the first edited clip published on the new build ("Live edited clip", key `edit_21d3b9a9`) was still in the post list after reload, but the IndexedDB store `vela-media` held no file for its key (it held no keys at all), and the post showed a blank player with no message. The loss did not recur on that build: four clean runs of the same order (clear service worker, caches and localStorage, load, publish an edited clip, reload, play) kept the key and played the clip. The audit of the edited-media path found these defects, and they are fixed:

- **Post saved without a proven file.** `putLocalFile` resolved on the transaction's `oncomplete`, nothing read the file back, and `handlePost` never checked the store before `addUpload`. If a commit did not survive (lost write, aborted transaction, full disk), the post was still saved pointing at `edit_…`. Now `putLocalFile` (`src/lib/localMedia.ts`) reads the file back and compares its size, retries a transient failure once, and throws `MediaStoreError` (`quota`, `blocked`, `write`, `verify`). `handlePost` checks `hasLocalFile` for every exported key before it builds the post; if one is gone it revokes the export, deletes what was written and posts the raw file with the note "This device did not keep the edited file. Posted the original clip." (photos: "…original photos."). A full disk shows "This device is out of storage space. Posted the original clip."; a failed raw save shows "This device is out of storage space. Free some space, then try again." and nothing is posted. Orphaned `edit_…` keys from a failed encode are deleted in the catch.
- **Unordered cleanup deletes.** Put and delete each opened their own connection, and the raw-file and stale-draft `deleteLocalFile` calls were fire-and-forget next to the save; the raw keys check read a stale copy of the store state. A delete could commit after a newer write. Now all file writes and deletes run through one queue in order (`runExclusive`). Cleanup runs after `addUpload` with `await`, and only releases keys that no saved post, remaining draft or kept media points at (the raw keys of a published edit are now freed, which also removes the old leak).
- **A missing file was hidden.** `hydrateUploadMedia` swapped a missing key for the 1×1 pixel GIF, so the card or player just looked blank, and it wrote its result back over the latest `uploads` list (a post published while the boot check was still running could be dropped from memory). Now each media entry gets `missing: true` when its file is absent, the result is applied to the latest state without touching newer uploads, and `isMediaMissing` (`src/lib/mediaState.ts`) drives a clear `MissingMedia` panel ("Media missing on this device") in `PostCard`, `ClipCard` and `VideoPlayer` (Watch) instead of a blank player. Screenshots: `piece24-missing-post.png`, `piece24-missing-watch.png`.
- **Checks and proof.** tsc 0 errors, lint 0 errors (4 old warnings), both builds pass. Dev: publish an edited clip stores the file and frees the raw key; deleting the stored key and reloading shows the missing panel on the Home card and on the Watch player (no `<video>`, no 1×1 GIF); a forced `QuotaExceededError` on `edit_*` writes posts the raw file (540×960, 965,502 B) with the quota note and leaves no orphan key. Live, after the fix (build `index-DXlQgjwn.js`; same order as the failure: unregister the service worker, delete caches and localStorage, load, create and edit a clip, post, reload, play), 0 console errors and 0 page errors in every round:

| Round | Post | Media key | Stored bytes | After reload |
| --- | --- | --- | --- | --- |
| 1 | "Fix check one" (1.5x, Warm) | `edit_e7aa5dc3` | 515,728 (WebM vp9 + opus, 406×720) | plays, 1.2 s in, no missing notice |
| 2 | "Fix check two" (2x, Cool) | `edit_85e70fbc` | 398,199 (WebM vp9 + opus, 406×720) | plays, 1.1 s in, no missing notice |
| 3 | "Fix check three" (1.5x, Punch, 1 text, cover) | `edit_e7d96b69` | 521,927 (WebM vp9 + opus, 406×720) | plays, 1.1 s in, no missing notice |
| 4, both from one load | "Fix double one" (Warm) | `edit_47031d34` | 773,623 | plays, 1.0 s in |
| 4, both from one load | "Fix double two" (Cool) | `edit_d14f8c4f` | 780,573 | plays, 1.0 s in |

In every round the raw upload key was gone from the store after the post was saved (the new ordered cleanup freed it), the store held exactly the keys the posts point at, and no draft was left behind. On the old build (`0d93e92`) the same order also ran four times clean (rounds: `edit_23c3d7dc` 770,795 B; `edit_2b5fd645` 518,337 B; `edit_713a6ecf` 395,041 B; double `edit_073565aa` 877,233 B and `edit_fca4a9b1` 791,800 B) - the original loss did not reproduce, which is why the fix targets the defects above and adds a visible state instead of hiding a missing file.

### Piece 25: Search and discovery (done)

Research first: a web brief on TikTok search and Discover, YouTube search tabs and filters, Instagram Explore and search typeahead, and the complaints people repeat. The recurring complaints: typos are ignored, there are no filters, recent searches are lost, Explore only pushes big accounts, and Trending never says why. Vela now fixes each of those with local data only: no new database, no external calls, works offline.

- **Search (`/search`) rebuilt.** The search box sits at the top in a sticky header with a back arrow and an Explore (compass) button to its right. A tap shows no ring or glow; a key press (Tab, arrow keys) brings back a 2px accent ring. Typeahead while typing: people (@handle and name), hashtags, sounds and post-text words, max 8, each with an avatar or icon, and a short hint line. Up and Down move through the suggestions, Enter sends the highlighted one or the typed words, Escape closes. Recent searches are saved on every send (max 10) and shown as chips with a remove X on each and a Clear all button. Capsule tabs under the box: Top, Videos, Posts, Shorts, People, Sounds, Hashtags, with counts. Every control on the page is at least 44px tall.
- **Typo tolerance.** A word that hits the vocabulary as typed stays. A word of 5 to 7 letters with no direct hit may be corrected by 1 edit; a word of 8 or more letters by up to 2 edits (Levenshtein, prefix hits are never treated as typos). When corrected, a line says "Showing results for “coffee”" with a "Search instead for “cofee”" button that re-runs the exact typed words (`exact=1`).
- **Ranking.** Text match first with field weights: exact tag or handle 26, prefix tag or handle 23, exact name 20, prefix name 17, topic 12, title and caption word 10, prefix 8, loose substring 5, typo hit 3; all words matched adds 10. Then likes, saves, views, watch time from history, recency and a small boost for followed people and tags. So an exact or prefix tag or handle hit always beats a loose body match. A small "Matched: tag" hint shows the field. Sort capsule: Relevance, Newest, Most liked, Most viewed. Filter chips: All, Videos, Photos, Shorts, People you follow, Watched, Not watched, Under 1 min, 1–3 min, Over 3 min, This week. Any combination shows an honest "No results … with these filters" state with Clear filters.
- **Results.** Top runs across everything: People (max 3 with avatar, name, handle, follower count, Follow / Followed and top 3 recent works as thumbnails), Top results (first 6 mixed posts, videos and shorts), Sounds (cover, title, artist, bundled plus local count, inline preview, Use sound → `/upload?sound=id`, Open sound) and Hashtags (top posts grid, Follow tag → added to `followedTags`, which now also lifts that tag in For You). Sounds, Hashtags and People tabs show the full lists. Empty state names the search and offers 3 topic chips from the week's most viewed tags.
- **Explore (`/explore`, lazy).** Reachable from the compass button beside the search box; the top-bar search icon still opens Search. A sideways chip row: Trending (opens `/trending`), For you, the 5 moods, then the 8 top tags. Masonry grid of posts, videos and shorts: 3 columns on phones, 4 at 768, 5 at 1440, 2px gaps, first 3 images eager and the rest lazy through the existing `vela-media` cache. First paint is 12 tiles; loading more arms after the first scroll and fetches 12 more at a time (51 tiles in total for the seed set). Tiles are links, so Back from a post, video or short restores the same scroll spot; the grid remembers its page count for the session so the restored height is there. A chip with no posts shows an empty state with a way back to For you.
- **Trending (`/trending`, lazy).** Boards for This week, Today and Rising, each with Hashtags, Sounds, Creators and Posts (5 entries each). Each entry says why with real local numbers: posts in the window, views (seed views plus views on this device), and the change in views against the window of equal length right before it; "new" means nothing matched earlier. Rising keeps entries that are up at least 10% or are new with real posts; Rising posts are the newest posts with traction. Top 3 carry a rank badge. A note on the page states the window and the method; no number is estimated.
- **Home.** "Trending now" strip under the mood row on Mix only: 6 tags with the most views this week, sideways scroll, dismiss X that saves `trendingStripDismissed` so it never returns. "You might like" block right after the 12th Mix card, built from tags the person follows or has watched, liked or saved: up to 3 cards with a reason line, preferring items not already in the 12 cards above; "Not for me" saves `youMightLikeHiddenUntil` (7 days) and hides it.
- **Missing media, last gap closed.** The compact `MissingMedia` panel (icon, "Media missing", screen-reader text) now fills a missing thumbnail in Shelf tiles, every search row (video, short, post, person works, hashtag grid), Profile grid tiles, Explore tiles and the You might like cards.
- **Design calls made here.** (1) The discovery clock ends at the newest post on this device (20 Dec 2026 for the seed set). Windows count back from it, and the page says so. Without this, seed posts dated 11–20 Dec would show empty Today and This week boards on 29 Dec. Once you post, your own post sets the clock. (2) The bottom bar stays at 5 items (Home, Shorts, Create, Inbox, You): adding Explore would drop each slot under 60px at 320px. Explore is one tap from Search and one from the URL. (3) Edit limits are 1 edit for 5–7 letters and 2 for 8+, not 2 for all 5+ words, so short words do not over-correct. (4) Sounds show both the bundled post count and how many posts here use the sound. (5) "Use sound" opens Create with the sound chosen (`/upload?sound=`), the same path as Remix, then the studio. (6) Tag follows now boost that tag in For You, so "adds it to the feed's following topics" is true in the ranking, not only on the tag page. (7) Tags, search rows and capsules on the new pages use 44px targets; existing pages keep their 32px chips.
- **Checks and numbers.** tsc 0 errors, lint 0 errors (4 old fast-refresh warnings), `npm run build` and `VITE_BASE=/vela/ npm run build` pass. Browser checks in the dev server (Playwright Chromium, 390×844 unless noted, zero console errors in every run): Search 48 checks pass - typeahead for "cof" offers #coffee, "m" caps at 8 with people and hashtags first, tap leaves `outline-style: none`, arrow key gives solid 2px accent ring, Escape closes; "cofee" shows "Showing results for “coffee”" and 13 results, "Search instead for" gives an empty honest state for the typed word; recent chips remove one and clear all; "coffee" gives Top 9 = Videos 2, Posts 5, Shorts 2; two different sort orders change the first row; Photos 5 / Videos 2 / Shorts 2 / Watched 0 / Not watched 6 / Under 1 min 2 / 1–3 min 2 / Over 3 min 0; Follow tag saves `coffee`; a person row shows 3 works and Follow toggles to Followed; Use sound links to `/upload?sound=snd_kitchen_light` and the preview plays and pauses. Explore and Trending 38 checks pass: 12 tiles first, 12 more per scroll up to 51, columns 3 / 3 / 4 / 5 at 320 / 390 / 768 / 1440, chips row 1,658px wide in a 390 viewport, chips 44px, Back restores scroll after a post, a video and a short (33 → 33; debug run 311 → 311 after a video), Trending week boards 5 entries each with rank badges on 1–3 and numbers in every why line. Home and missing media: strip shows 6 tags (#coffee #camping #pasta #latenight #running #dance), Mix only, dismiss survives reload; You might like renders 3 cards with "Because you follow #coffee" and after card 12, Not for me hides it for 7.00 days and survives reload; a real photo upload lost from IndexedDB shows the compact panel on Shelf, Search and Profile. No horizontal overflow at 320, 390, 768 or 1440 on Search, Explore, Trending or Home (light and dark). Built PWA offline (`vite preview`, base `/vela/`): precache 81 entries; offline reload of Home, search → result → Watch, Explore → Trending and a cold deep link to `/explore` all render; the only console errors offline are `net::ERR_FAILED` for media images not yet in the runtime cache.
- **Screenshots.** 33 `piece25-*` files in `docs/screenshots`, saved and looked at: search typeahead, typo correction, recent, top, people, sounds, hashtags, empty, exact-empty, dark filters, 320/768/1440; Explore 390 light, 320 dark, 768 light, 1440 dark, tag chip, after Back; Trending 390 light, rising 390 dark, 320 dark, 768 today, 1440 dark; Home strip 390 light, 320 dark, 768 light, 1440 light; You might like dark; missing shelf, search and profile.
- **Still needs a real phone.** Keyboard behaviour with the native keyboard open (suggestions sitting above the keyboard, Enter key label), 44px targets with a thumb, scroll smoothness of the masonry grid and image decode on a low-end Android, sound preview volume and audio focus, and how Back feels on iOS Safari with the edge swipe (scroll restoration depends on React Router's `ScrollRestoration`).
- **Decisions only Gen Z can make.** Whether the bottom bar stays at 5 or gains Explore at the cost of a tighter 320px bar; whether the typo auto-correction should be on by default or only offered as "Did you mean"; whether Today and the strip should stay anchored to the newest post (good for a demo) or switch to the real calendar day once there are real users; and whether Follow tag should keep boosting the Mix feed as strongly as 3.5 points (it is easy to miss that a tag follow changed the feed).

### Piece 26: Gen Z feedback pass (done)

Source: the Gen Z message of 29 Dec 2026 with a TikTok For You screenshot, plus the follow-up of 30 Dec about the look of Search, Explore and Trending. Pieces 20 to 25 stay in place. All data is local (localStorage and IndexedDB), no new database and no external calls.

- **Home rows.** Row 1 stays Mix, Posts, Videos, Shorts. Row 2 is the mood row again and starts with "For you" as the default chip, then Chills, Study and the other moods. The For You / Following capsule switch is gone (the "Home opens on" row is gone from Feed settings too; the `feedMode` field stays in the store, unused). "Trending now" sits under row 2. Home also keeps its loaded cards and order in a small session memory, so Back renders real cards at once and the scroll spot lands on them.
- **Shorts.** The top tabs (For You, Following) never auto-hide. A TikTok style sound disc sits at the bottom right, above the bottom bar: 44px round cover art with a thin 1px ring and no shadow. It spins while the clip plays, stops when paused, and opens `/sound/:id` on tap. Clips without a sound show the plain avatar disc. The caption block shows the author line with badge, the caption and the hashtags, clamped to 2 lines with " ...more"; a tap expands the full text and a tap again collapses it. The block sits 24px above the bottom edge and leaves 76px on the right so text never sits under the rail or the bottom bar; the rail bottom moved up to clear the disc. The Follow button is white with black text (`#0f0f11` on white, contrast 19.15:1) in both themes; after following it becomes a bordered dark chip with white text.
- **Home cards.** The rotating disc is gone from video cards. A small static sound name line sits in the meta row and opens the sound page on tap.
- **Post full screen (X style).** One tap anywhere on a post card (not on a link or button) opens `/p/:id` as a full screen route and drops the bottom bar: own top bar with back, post at the top, comments below in the same page scroll (the comments sheet gained an inline mode, no portal, no backdrop, no scroll lock, sticky composer). Inbox post rows and every other post opener (Profile, Tag, Sound, Activity, Shelf) now go to `/p/:id` instead of a sheet. The detail page keeps double-tap like and the comment button opens the same page.
- **Back keeps the spot.** One `ScrollRestoration` now sits at a stable spot in the shell, outside the fullscreen and normal branches, so Back across a full screen page restores the feed. Home also skips its skeleton on a return visit. Search keeps its own scroll per history entry (the page is a lazy chunk, so the shell restore can run before the rows exist). Shorts no longer re-rank while a clip is playing: watch progress changes every second and used to rebuild the list under the viewer, which changed the URL. Back now restores the exact scroll on every path: post from Home, Inbox, Explore; Shorts; profile; search result; browser Back.
- **Search, Explore and Trending restyled (follow-up, 30 Dec).** Same features, older Vela shapes: filter chips are 32px `chipClass` chips with 8px corners in one sideways row on phones (no stacked pills), result tabs and the Trending window switch are plain text buttons with a 2px accent underline and no pill background, the search field is a compact 40px flat field with an 8px radius, the sort switch is a 32px segmented control, recent chips are 32px, Explore topic chips are 32px `ChipLink`s, and Explore and Trending use a plain 16px semibold heading with a small count beside it, the same scale as the Home section titles.
- **Design calls made here.** (1) Home is always For You now, so a returning user never lands on a different feed after visiting Shorts. (2) Post cards open on a single tap anywhere outside links and buttons; the old double-tap like on the card moved to the full screen post only. (3) Following and follow buttons over video keep literal colours (white fill, near-black text) so contrast does not depend on the clip behind them. (4) The Shorts list is fixed for the session while watching; sorting again happens on the next visit, not under the viewer's thumb. (5) Search restores its own scroll per history entry because lazy chunks mount after the router restore. (6) The restyled Search input uses 8px corners, not 6px, to match the chip radius family; the tab buttons are 44px targets that read as plain text.
- **Checks and numbers.** tsc 0 errors, lint 0 errors (4 old fast-refresh warnings), `npm run build` and `VITE_BASE=/vela/ npm run build` pass. Entry `index-C8AnmlJF.js` 526.39 kB (160.73 kB gzip); precache 82 entries (1157.46 KiB). Browser checks in the dev server with Playwright and Chrome for Testing headless shell (H.264 works there, so Shorts really play), 390x844 unless noted, 0 console errors in both runs: Part A 57 pass / 0 fail: Home rows and no switch, strip under row 2, no discs on Home cards, static sound link and tap to sound, mood filter, full screen post with back, no bottom bar, comments below, deep link, Inbox post full screen, Home loads 24 and 36 cards on scroll, Shorts tabs visible after idle (top 12, h 36), Shorts video plays (readyState 4, currentTime moves), disc 44x44 at right 382, top 776, bottom 820, ring 1px, no shadow, animation `running` while playing and `paused` after pause, tap opens the sound and Back returns to the same short, caption clamped to 44px with "...more", 22px collapsed, expands to 66px full, collapses again, caption right edge clear of the rail, 24px bottom room, Follow `rgb(15, 15, 17)` on `rgb(255, 255, 255)` at 19.15:1 in light and dark, Followed white on dark, no overflow at 320, 768 and 1440. Part B 23 pass / 0 fail: Home short link opens Shorts and Back restores y 910 to 910 with 24 of 24 cards, profile round trip y 13460 to 13460 with 36 of 36 cards, Explore tile opens the post full screen and Back restores y 99 to 99, search result and Back keep `?q=coffee` and y 600 to 600 with 13 rows, result tabs plain with 2px underline and no pill, filter chips 32px, 8px radius, one row that scrolls sideways, search field 40px and 8px radius, sort 32px, 7 tabs kept, Explore heading 16px with 15 chips of 32px, Trending heading 16px with plain 2px underline window tabs, window switch still works, no overflow in Search, Explore and Trending at 320, 390, 768 and 1440 in light and dark, zero console errors.
- **Screenshots.** 39 `piece26-*` files in `docs/screenshots`, saved and looked at. Before and after pairs at 390 light: `piece26-before-search-390-light.png` (fat capsule tabs, 44px pills), `piece26-after-search-390-light.png`, `piece26-before-explore-390-light.png`, `piece26-after-explore-390-light.png`, `piece26-before-trending-390-light.png`, `piece26-after-trending-390-light.png`. Also Search, Explore and Trending after at 320 light, 390 dark, 768 dark, 1440 light; Home two rows at 320 dark, 390 light, 768 light, 1440 dark; Shorts caption clamped at 390 light, expanded, desktop 768 light and 1440 dark, 320 dark; Shorts disc playing and paused at 390 light; Follow and Followed at 390 light and dark; post full page at 320 light, 390 light, 390 dark, 768 dark, 1440 light; Inbox post full page; back scroll.
- **Still needs a real phone.** Whether the 44px disc and rail are easy to hit with a thumb over moving video, real autoplay policy on iOS Safari (the disc state follows the real `play` and `pause` events), the soft keyboard over the inline comment composer on the full screen post, native edge-swipe Back on iOS with the full screen post route, and long-press versus tap on the caption.
- **Decisions only Gen Z can make.** Whether the Post caption should keep hashtags inline in the 2-line clamp or move them to a separate line before " ...more"; whether the sound disc should also show on the single Short page at desktop widths; whether Home should ever come back to Following now that the switch is gone (a Following mood chip would be the way); whether the search input keeps the 8px radius or goes back to 6px; and whether Explore and Trending should keep the plain 16px heading with a count, or use the larger 20px page title the Home feed had before piece 25.

### Piece 27: Compact design pass (done)

Source: the compact brief and the research sheet of 30 Dec 2026, plus the Gen Z add-on of 30 Dec 17:42. All features, routes and local data stay. No new database and no external calls.

- **Whole app compact.** Shared tokens: body 14, secondary 12 to 13, meta 12, page titles 16 on phone and 20 at 768px, section headings 16, radii 6 to 10px, 1px lines, no shadows or gradients. Top bar 48 plus a 1px line (49 measured) on every screen, bottom bar 48 plus the line. Side rail 68 on tablet and 216 at 1200 and up. Buttons 32 (small), 36 (medium), 40 (large); chips 32; sort pills 30. 44px invisible tap targets stay.
- **Home.** "You might like" is a plain quiet row after the 12th Mix card: three 3:4 thumbs in a tight grid, one 13px title each, a 13px heading and the quiet "Not for me" action (no grey card, no "Because" line per item, no cut off column; 443px tall before, 330px after at 390). Following is the last mood chip and filters to followed accounts (`?following=1`); Home still opens on For you. New items get a small "New" dot and a "New posts" chip slides in and scrolls to the top.
- **Gen Z's five choices.** Hashtags stay inline inside the 2-line clamp. The sound disc is phone only (hidden at 768 and up). Following is the last mood chip. The search field has 6px corners. Explore and Trending headings are 16 on phone and 20 on desktop.
- **Comments.** Pure white in light and pure black in dark, same surface for the sheet and the list, one 1px top line, no grey panels. Row: 32px avatar, 13px bold name, 14px comment, 12px time and Reply inline, 18px heart on the right with a 12px count. Sort pills "Top" and "Newest" are 30px high with 6px corners and no track. Composer 40px, 14px text, transparent fill, no glow. Replies indent 36px with a thin left line. Watch preview and Post inline comments use the same layout.
- **Quiet dopamine.** Double tap heart pop about 220ms at the tap point (burst 700ms), count roll 200ms, like/save/follow spring 1 to 1.18 to 1 in 220ms in burgundy, `navigator.vibrate(8)` on Android for like, save and follow. Follow flips to Followed with a check and a 3.5s toast "You will see more from @handle" with Undo. Badges bounce 1s only when the count rises. Posting shows "Posted" and opens the post. Empty states are a small icon, a 14px title, one 13px line and a 32px button. Reduced motion turns every animation off.
- **Inputs and header.** Text inputs never show a ring on tap or focus; keyboard focus keeps the accent ring. Top bar is fixed in place, no hide and no animation: Grand Hotel "Vela" wordmark, search and messages, no app icon. Burgundy `#7E1F31` stays the one accent in both themes.
- **Security items.** CSP meta tag in `index.html`; `rel="noopener noreferrer"` on every `target="_blank"` link (profile link adds `nofollow ugc`); `maxLength` on every text field (shared Input defaults to 200, plus field caps); saved state reads in `src/lib/storage.ts` and the inline theme script are wrapped in try/catch with a version and shape check, so corrupt `vela:v2` falls back to seed data.
- **Checks and numbers.** tsc 0 errors, lint 0 errors (4 old fast-refresh warnings), `npm run build` and `VITE_BASE=/vela/ npm run build` pass. Local build `index-kq09-_70.js` 528.87 kB (161.47 kB gzip), precache 81 entries (1160.88 KiB). Dev browser checks at 390 light, 1440 dark, 320 light and 768 light: top bar 49, bottom bar 49, body 14, secondary 12 to 13, chips 32, sort pills 30, primary buttons 36, chips/follow 32, search field 6px corners, comment composer 40, gutter 16 (14 at 320), headings 16 phone / 20 desktop, overflow 0 at 320, 390, 768 and 1440 on Home, Watch, Shorts, Explore, Inbox, Profile and Settings, 0 console errors. After screenshots at 390 and 1440 in light and dark for the seven screens, plus before/after pairs for "You might like", comments sheet (short, watch), Post inline comments and the Watch comments preview.
- **Research table.** In `docs/DESIGN.md` section 14 (Instagram, YouTube, X, TikTok estimates against Vela values).
- **Still needs Gen Z and a real phone.** Whether the comment rows read right at real phone text size; thumb feel of the new 32px chips and the 36px Follow; iOS Safari behaviour for the comment sheet keyboard and the inline composer; the "New posts" chip and badge bounce timing on a real device; Android vibration feel for `navigator.vibrate(8)`.

### Piece 28: Communities and groups (done)

Source: the piece 28 communities brief and context pack of 31 Dec 2026. Local data only; no new database, no external calls, no secrets.

- **Routes:** `/communities` (Your communities, Suggested for you, New community button, search field), `/c/:slug` (cover, name, topic, member count, Join pill, bell, Invite, About, Settings for the owner and moderators, composer, rules card, New and Top sort, feed), `/c/:slug/about` (description, rules with accept once, moderators, members, invite box), `/c/:slug/settings` (details, rules, posting and privacy, moderators; owner and moderators only), `/c/new` (three steps: name and topic, description and rules, cover and privacy). A Communities link sits in the left rail under Library.
- **Join and leave:** the Join pill flips to Joined with a check; a toast names the community and offers Undo; leaving shows "Left <name>" with Undo. Both are saved in memberships. The owner cannot leave (plain toast). Cap: 20 joined communities.
- **Feed:** the same PostCard with the community tag. Pinned posts come first, then New (newest) or Top (seed like counts). The composer opens Create post with a "Posting in <name>" banner and publishes a plain post into the community. Removed posts disappear from the feed, from Home and from post links.
- **Community tag:** a 12px link with a small people glyph on every post that has a community id, with a 44px tall tap area; it opens the community.
- **Rules:** the card shows before the first post in the feed and in About. "I agree to these rules" saves `rulesAcceptedAt` once; after that the feed card hides and About shows when the rules were accepted.
- **Moderation:** the post menu gets Pin or Unpin and Remove post. The remove sheet lists the community rules as reasons, plus Other reason with a 200 character note. Settings edits details, rules (up to 10 rules of 200 characters), post approval, who can post, privacy, and adds or removes moderators (the owner is never removable). A member who is not a moderator and opens `/c/:slug/settings` sees the "Moderators only" state. The local user is a moderator of Slow Coffee Club, so the tools can be tried there.
- **Invite:** the link `/c/slug?invite=1` comes with Copy and Share to a chat (existing chat). The UI says plainly that the local demo link works on this device only, and the `?invite=1` page shows the same note.
- **Suggestions:** `/communities`, Explore (For you) and the Search start screen show communities based on followed tags, likes, saves and watch history topic mapping. Joined communities are never suggested, and no community appears twice in one list.
- **Notifications:** one `community` Inbox row per new community post when the community bell is on and the post is not waiting for approval. It uses the existing quiet hours and pause-all check, and the row opens the post.
- **Report:** community posts get Report post in the post menu. The sheet lists the community rules plus Spam or selling, Harassment or bullying and Something else. The report is saved in `communityReports` on this device and marks the post reported.
- **Member counts:** `memberIds.length`, nothing seeded or inflated. About lists the real members (minus the local user).
- **Data:** `vela:v3` envelope; a `vela:v2` envelope is migrated once and removed. Community data lives in `vela:communities:v1` as `{version:1, communities, memberships, posts, removals, reports}`. 8 seed communities with 3 posts each (24 posts) and real seed members. Caps: name 40, description 500, rule 200, 10 rules, 20 joined. A corrupt or wrong-shape community key falls back to the seed communities; a corrupt state key falls back to the default state; neither blanks the app. The inline theme script reads v3, then v2.
- **Checks:** tsc 0 errors, lint 0 errors (7 fast-refresh warnings, 3 of them from the new `communityUi.tsx`), `npm run build` and `VITE_BASE=/vela/ npm run build` pass. Local build `index-jPocaxf7.js` 573.46 kB (172.99 kB gzip), precache 86 entries (1245.58 KiB). Dev browser flow: 75 checks pass, 0 fail, 0 console errors (join, undo, leave, reload, rule accept, bell, sort, composer post, tag, pin, remove with a rule reason, report, edit rule, add and remove moderator, details save, approval toggle, non-moderator guard, invite copy and share, invite banner, create in three steps, owner leave block, one notification per post, bell off, pause all, quiet hours, corrupt community key, corrupt state key, malformed fields, v2 migration). Screenshots: 56 `piece28-*` files at 320, 390, 768 and 1440 in light and dark for the five routes, plus invite banner, settings guard, Explore suggestions and Search suggestions at 390 and 1440. Overflow 0 on every route and width. New controls are 44px tall (Join, bell, Invite, About, Settings, composer, sort tabs, Save buttons, cover tiles, accept rules, Copy, Share, create steps). PostCard's own compact action buttons stay at the piece 27 sizes (36px).
- **Still needs Gen Z and a real phone:** the tag and Join pill in the thumb zone; whether the rules card before the first post is read or skipped; Copy on iOS Safari clipboard; the three-step create form with a small keyboard open; the pending approval banner and the moderator menu.

### Piece 29: Type scale and phone feedback (done)

Source: the piece 29 feedback brief and context pack of 31 Dec 2026, plus the owner screenshot from Brave on Android. Local data only; no new database, no external calls, no secrets.

- **Type scale:** rem tokens in `src/styles/index.css`: display 24, title-1 20 phone, title-2 18 phone / 20 desktop, title-3 16, body 15, body-sm 14, meta 13, micro 12 (floor), nav 12, overlays 15 / 14 / 12. All px text utilities across `src` replaced with these tokens, so 200% text resize scales the whole app. Comments are 15px body, 14px semibold name, 13px handle, time and Reply. Chip labels 14px. Section headings use title-2; card headings use title-3.
- **Tap targets:** chips stay 32px tall with a 44px hit area; mood chips are 44px tall; comment sort pills, Settings segmented options, inbox "Mark all read", plain sound credit links, clip Follow and photo dots all have 44px hit areas.
- **Community rows:** name only. 48px cover, 15px semibold name on two lines (no cut-off), topic and member count in one 13px line, compact 36px Join button (76px min width), 68px minimum row height. No description on the card; description stays in About. Used in Search start, Explore, /communities and community search results.
- **Search:** compass link and "Sort" header row removed. 44px search field with a 44px filter icon button on the right; result-type chips (All, Videos, Posts, Shorts, People, Sounds, Hashtags) in one sideways row with counts, active chip solid and scrolled into view; the icon opens a sheet with Sort by (Relevance, Newest, Most liked, Most viewed) plus Type, People, Watched, Length and When filters, Reset and Show results, and an accent dot when active. Same icon and sheet pattern on Explore (sort and type), Trending (sort boards) and /communities (sort). No row whose only job is "Sort" or "All".
- **Home "You might like":** rebuilt as a quiet shelf: 15px heading with "See all" to /explore, horizontal row of 116px 2:3 covers, 8px gap, 14px two-line title, no panel, box or dividers. Per-item three-dot button opens a sheet with "Not interested in this post" and "Hide this shelf for a week". Up to 8 items now instead of 3.
- **Home polish:** trending strip heading 14px, tag chips 32px in 44px rows with 16px start padding, dismiss 44px, mood chips 44px with 14px labels, post captions 15px, photo dots 44px hit areas.
- **Rules reminder:** joined members who have not accepted the rules see one 13px line under the composer: "Read the community rules once before your first post." linking to About. The rules card before the first post and accept-once stay.
- **Checks:** tsc 0 errors, eslint 0 errors (7 old fast-refresh warnings), `npm run build` and `VITE_BASE=/vela/ npm run build` pass; local build `index-D5-M7i8w.js` 575.47 kB (173.40 kB gzip), precache 88 entries (1251.79 KiB). Dev browser audit at 390 light, 1440 dark, 320 and 768: overflow 0 on all 12 screens plus the Home shelf (50 of 50 runs), 0 text under 12px, 0 console errors; measured page titles 20px phone and 24px desktop, section headings 18px phone and 20px desktop, comments 15px body with 14px name and 13px meta. 34 `piece29-*` screenshots in `docs/screenshots`. Details are in `docs/DESIGN.md` section 16.
- **Still needs Gen Z and a real phone:** the feel of 15px body at real phone size, the side-scrolling chip row with the thumb, the filter sheet with a small keyboard open, the three-dot hit area on the shelf covers, and whether the single rules line replaces the rules card well enough.

### Piece 30: Real creator dashboard in Studio (done)

Source: the piece 30 studio brief and the creator dashboard research of 1 Jan 2027 (context pack attached to the brief). Local data only; no new database, no external calls, no secrets.

- **Event log:** `src/lib/analytics.ts`. Key `vela:analytics:v1`, shape `{version: 1, events}`, newest 5000 events, every read and write in `try/catch`. A corrupt or full key never breaks the app. Fields: `event_id`, `kind`, `content_id`, `author_id`, `session_id`, `created_at` (UTC ISO) and `payload`. Kinds: `view_start`, `view_end` (with `watch_seconds`), `like`, `comment`, `save`, `share`, `follow`, `unfollow`, `profile_view`. Session id lives in `sessionStorage` (`vela:analytics:session`). Seed and demo content never counts as the user's own views.
- **Wiring:** Watch player (`VideoPlayer.tsx`) records `view_start` on play and `view_end` on pause, end, trim end and unmount, with watch seconds counted from real playback steps and capped at the content length. Views dedupe by content, session and viewer local day. Store actions record like, save, comment, follow, unfollow and repost. `ShareSheet.tsx` records share for copy link, send in chat and quote post. `ProfilePage.tsx` records one profile view per profile per tab session.
- **Studio at `/studio`:** the creator dashboard now sits at `/studio` with the normal shell and a back top bar. The CapCut style editor moved to `/studio/edit`; old `/studio?draft=...` links redirect there and Upload and Activity links point to the editor path. Entry points: a Studio icon on the own profile header and a Studio row in the own profile account menu.
- **Ranges and time zone:** sticky pills 7, 28 and 90 days (32px pills with 44px hit areas), default 28. Lifetime shows only when the profile is 30 or more days old (`u_me.createdAt` 2025-01-12, so it shows). All grouping uses the profile time zone, default `Asia/Kathmandu`, set in Settings, Account. Events stay in UTC.
- **KPI cards:** Views, Watch time in hours, Average view duration, Followers gained (net). Delta against the previous period hides when the previous period has under 20 views. Grid: 4 across desktop (min 220px), 2 at 768 and below, 1 at 480 and below. Padding 16, radius 12, label 13px, value 24px bold, delta 13px. Sparklines are 60 by 24 and show only with 7 or more days of data.
- **Charts:** one views per day line chart, 200px tall at 768 and up and 160px on phones, drawn in SVG at the measured width. Engagement rate card gated at 100 views: `(likes + comments + saves + shares) / views * 100`, one decimal. Below the gate it says "Not enough views to show this rate yet." Best time to post is a 7 by 24 heatmap from `view_start` in Studio time zone, gated at 10 posts AND 500 views; it shows one best 2 hour window with the sample size. Below the gate it says "Not enough data yet".
- **Top content:** sortable table on desktop with 44px header buttons and `aria-sort` (title, date, views, watch time, likes, saves; default views), 5 rows then "See all". Phone uses 32px sort chips with 44px hit areas and stacked rows, no sideways table scroll. Rows link to the post. Export CSV downloads a real client side blob with all sorted rows for the range.
- **No fake numbers:** empty state "No data yet. Post your first video to see stats here."; gated card "Not enough views to show this rate yet."; rates return an en dash at 0 views and never NaN or Infinity; watch time capped at content length; no negative counts.
- **Settings:** Data gets "Clear analytics data" with a confirm; it removes the analytics key and the profile view marks and leaves posts, likes, saves and history alone. The Data row shows the live event count. Account gets a Studio time zone select.
- **Docs:** `docs/ANALYTICS.md` lists the events, storage, formulas, gates, caps and the CSV format. Details of the look are in `docs/DESIGN.md` section 17.
- **Checks:** tsc 0 errors, eslint 0 errors (7 old fast-refresh warnings), `npm run build` and `VITE_BASE=/vela/ npm run build` pass; local build `index-CZWAy_ns.js` 579.81 kB (174.81 kB gzip), precache 91 entries (1289.74 KiB). Dev browser pass: 90 checks pass, 0 fail, 0 console errors. Audits at 320, 390, 768 and 1440 in light and dark on the loaded dashboard: overflow 0, no text under 12px, taps 32px or more, 0 console errors. Flow checks: empty state, six kinds of corrupt or wrong-shape analytics keys, gated states under 20 previous views, under 100 views and under 10 posts, seeded real events for every range, sort order and `aria-sort`, CSV download content, time zone switch, clear analytics with confirm, the editor at `/studio/edit`, the `?draft=` redirect, and real UI actions writing events (play, pause, like, save, share, comment, profile view, follow and unfollow, view dedupe). 18 `piece30-*` screenshots in `docs/screenshots`.
- **Note on the wiring test:** the headless browser used for the checks has no H.264 decoder, so `play()` was stubbed with a fake clock to drive the player's own play, pause and timeupdate handlers. Real video playback still needs a browser with H.264.
- **Still needs Gen Z:** whether the four KPI cards are the right four, whether the range pills and best time window match how they plan posts, whether the heatmap reads well on a phone in bright light, and whether the empty state should link straight to Create.

### Piece 31: Broadcast channels (done)

Source: the piece 31 broadcast brief and context pack of 2 Jan 2027 (with the broadcast notification research it cites). Local data only; no new database, no external calls, no secrets.

- **Store:** `src/lib/channels.ts` with key `vela:channels:v1`, shape `{version: 1, channels, posts, members, reactions, pollVotes, invites, reportedChannelIds}`. Every read and write is in `try/catch`. A missing key starts with seed data in memory (nothing is written until the first action). A corrupt or wrong-shape key never breaks the app: it falls back to empty data with a one-line hint and a reset row in Settings, Data. React reads it through `useChannels()` (`useSyncExternalStore` over a module snapshot, a custom event and the `storage` event).
- **Seed (demo):** three channels owned by creators the local user follows: Maya Chen (`maya.brews`), Priya Nair (`priya.kodak`) and Sam Whitaker (`sam.on.trail`). Every seed channel is marked Demo in rows, headers and post cards. 13 seed posts cover text, image, video, voice note, poll and link card, including one 45 day old post for the 30 day gate, one open poll and one closed poll. Seed members, reactions and poll votes use seed people only. One seed invite from Maya to the local user. The About sheet says plainly that channels are a local demo under `vela:channels:v1`.
- **Routes:** `/channels` (invites, joined rows, From people you follow, Your channel or Start a channel). `/channel/:handle` (header with avatar 40, name, handle, member count and description; owner panel and composer for the owner; posts newest first; non-member gate; leave confirm sheet; invite sheet; overflow menu). Both routes use the back top bar and normal shell.
- **Rules from the brief:**
  - No auto-subscribe. The Joined list is empty until a tap on Join or Accept.
  - One invite per creator ever and never twice to the same person. `sendInvite` refuses when the channel has any invite, the store is hard capped at 50 invites and at most one invite per channel on load and on every write. The invite sheet shows "Invite sent" and no picker after the one send. Invites to the local user accept or dismiss from `/channels`.
  - Alerts off by default: joining sets bell Some and no alerts fire until a new post arrives. Bell levels are All, Some (default) and None. One tap on the header bell cycles Some, All, None, Some; the row menu and the channel overflow menu list all three with the current one checked. The level is announced in a live region and a toast.
  - Mute and leave are one tap in the header and in the row menu. Leave asks once, keeps posts, and puts the channel back under From people you follow.
  - Non-members read posts from the last 30 days. Older posts sit behind a "N older posts are hidden" card with Join. Members read the full history.
  - Reactions are a fixed set of six (heart, laugh, fire, clap, wow, raised hands). One per person per post: tapping the same emoji removes it, a new emoji replaces the old one. Counts show; who reacted is hidden. No replies or comments.
- **Post formats:** text (max 1,000 characters), image (resized to a data URL under 2.5 MB), video (file up to 2 MB, stored as a data URL), voice note (MediaRecorder, up to 60 seconds, with a play button and progress), poll (question and 2 to 4 choices, closes 24 hours after posting; one vote per person; owner can close early; rows are 44px with a filled bar and percent; non-members cannot vote), link card (URL, optional title and note, safe external link with `noopener noreferrer nofollow ugc`). The owner composer takes one update at a time: no editor, no drafts, no schedule. Only the owner can post; the store checks this again on write.
- **Inbox:** the Messages tab has a Channels row at the top (56px, 40px radio icon, 15px semibold "Channels", preview of the newest joined channel post, 8px unread dot, 18px count badge). It never merges into the DM list. Channel unread counts posts since that channel page was last opened, zero when muted and zero for the owner. `getInboxCounts` adds a `channels` field and adds it to `messages`, so the Inbox Messages tab count and the shell badge include channel unread; the total does not count it twice.
- **Activity:** channel posts add rows only for joined, unmuted channels with the bell on All or Some, one row per post created after the join. Text: "New post in {channel}: {preview}" plus "· N people reacted" when reactions exist (distinct people). A row opens the channel; opening the channel or tapping the row marks its rows read. "Mark all read" marks channel rows too. No full notification centre was built.
- **Creator panel (owner only):** member count (members except the owner), joins in the last 7 days, join rate for the last 7 days (joins divided by members who were already there 7 days ago, "No base yet" when that base is 0), posts this week, and the top post by distinct people who reacted ("No reactions yet." when none). All from local records, labelled as device-only numbers.
- **Entry points:** the own profile and any creator profile with a channel gets a "Channel" button. Studio shows "Start a channel" for a creator with 100 or more followers, "Your channel" with Open channel once it exists, and an honest reason with the follower count below 100 followers. Studio also shows the corrupt-data hint.
- **Settings, Data:** "Reset channel data" row with a confirm; it restores the demo channels and clears the corrupt flag. The description changes to a reset prompt when the stored key is unreadable.
- **Also fixed:** a pre-existing Studio chart bug where the y-axis ticks [0, 0.5, 1] gave two "1" keys at small peaks (React duplicate key warning); the tick key now includes its index.
- **Decisions to check with Gen Z:** the owner cannot react to or vote on their own posts; the invite sheet lets the owner pick the one person for the channel's single invite; "Some" currently sends every post to Activity because there is no highlights model yet; video is capped at 2 MB because media is stored as a data URL in localStorage.
- **Checks:** tsc 0 errors, eslint 0 errors (7 old fast-refresh warnings), `npm run build` and `VITE_BASE=/vela/ npm run build` pass; local build `index-BIsYIgH0.js` 599.97 kB (181.12 kB gzip), precache 98 entries (1367.16 KiB). Dev browser pass with Playwright headless shell: 84 checks pass, 0 fail, 0 console errors. Covered: no auto-join on first load, seed invite accept and dismiss, 30 day gate before join and full history after join, join, leave from header and row menu with posts kept, header bell cycle and live region, row menu bell levels, mute and unmute from header and row menu, unread count and dot and badge, Inbox Channels row count and position above DMs, Messages tab count, Activity rows with bell Some, All and None and muted, distinct reaction people count, Activity row to channel, text, image, video, voice (real MediaRecorder with a fake audio device), poll, link and link refusal, all six formats stored under `vela:channels:v1`, react, unreact and replace with one reaction per person, counts-only labels, poll vote and vote change with percentages, owner poll close, creator panel numbers, invite send once and used-sheet, tampered duplicate invites deduped on load and write, corrupt JSON and wrong-shape fallback, Settings, Data reset, profile Channel button, Studio Start a channel and Your channel. Audit at 320, 390, 768 and 1440 in light and dark (7 pages, 56 runs): overflow 0 on all, smallest text 12px, 0 text under 12px, 0 console errors, tap targets 32px or more on every new surface (one pre-existing 239x18 profile link on the profile page remains). 18 `piece31-*` screenshots in `docs/screenshots`.
- **Live:** local commit `bac68ca`, pushed to main as `0ba8acb` then `ea9d434` (payload workflow removed). Deploy workflow run 75 succeeded on `ea9d434`. Live bundle changed from `index-B6dsRGMH.js` to `index-BvyZp-gE.js`. Live browser check on the phone width: Inbox, Messages shows the Channels row, Channels shows the Maya invite, Accept joins and the Maya channel shows the 45 day old post, the open poll and the header bell (Some), mute and leave. One console 404 comes from the GitHub Pages deep link fallback, as in piece 30.
- **Not exercised in the browser pass:** the under-100-followers Studio reason (the local user has 312 followers and there is no UI to change that count), clipboard copy when the browser blocks clipboard access, and real phone microphone and file picker behaviour.
- **Still needs Gen Z and a real phone:** whether "Some" should mean highlights only, whether the owner should be able to react and vote on their own posts, whether one invite per channel ever is too strict for creators with several friends to invite, whether 24 hour polls and a 30 day history window fit their posting rhythm, and how voice notes and a 2 MB video cap feel on a real phone.

### Piece 32: Optional backend and phone app (next, only with Gen Z's input)

- Optional Supabase (own piece, do not start without Gen Z's input): own project, tables that match the entities, row-level security, storage bucket for uploads, auth. Keys only in secrets and `.env.local`. Demo mode stays the default if keys are absent.
- Later, agreed but not started: a phone app wrapper (Capacitor) that builds an `.aab`.

## 8. What done looks like for each screen

| Screen | Done means |
|---|---|
| Home (Mix, Posts, Videos, Subscribed) | Each tab loads from seed data, keeps tab and mood in the URL, shows skeletons on first load, skeletons on refresh, and a real empty state. Likes, saves, comments and follows survive refresh. |
| Shorts feed | One video plays at a time. Swipe snaps one screen. Tap, double tap, hold, comment, share and save all work by button and by gesture. Empty and end-of-feed state shows when no items match. Keyboard works on desktop. |
| Story viewer | Progress bars advance by time. Tap, hold and swipe work. Seen rings update. Exits to the right place. |
| Watch page | Player plays, seeks, changes speed, toggles captions (demo text track) and goes full screen. Title, one meta line with a more link, channel row with Subscribe and reminder bell, one joined action pill group, comments card with sort and composer, and Up next with autoplay and queue hint are live. At 1440 the page is two columns with Up next on the right; on phones everything stacks under the video. |
| Search | Empty query shows recent and trending. Typing filters live. Each result tab works. No results state shows the query. |
| Profile | Own profile shows Edit profile. Other profile shows Follow and it toggles. Tabs show Posts grid, Shorts grid, Videos grid, Playlists. Empty tabs use the right empty state. |
| Upload | Picking a file shows a real preview. Post as chips pick one or more shapes and publish one item with one caption and one id. The item appears in each matching feed and profile tab. Errors show inline. |
| One Shelf | Shows saved posts, shorts and videos together. Filters and collections work. Continue watching resumes each format at the saved second. |
| Time budget | Ring shows minutes used. Reaching the limit pauses Shorts and offers 5 more minutes. The state survives refresh. |
| Moods | Each of the five moods shows a mixed feed with the right items and an empty state when items run out. |
| Catch-up | Lists unseen uploads from people you follow, grouped by day, with a count that matches the Inbox badge. Opening an item marks it seen and clears its row. "Mark all as read" clears the list and shows the all-caught-up state, which stays after reload. |
| Playlist | Shows ordered items, plays all, allows remove and reorder. Owner can edit title and description. Empty state explains how to add videos. |
| Inbox | Shows likes, comments, replies, follows and uploads. Unread badge drops to zero when opened. Each row opens the right item or profile. |
| Settings | Every setting works and persists. Reset demo data asks for confirm, then restores the first-run state. |
| Not found | Shows the Sail V mark, one line and a working Go home button. |

## 9. Risks and how to handle them

- **Swipe feed on mobile browsers:** autoplay needs `muted` and `playsInline`. iOS blocks autoplay without both. Use IntersectionObserver to play the active video and pause others. Keep at most 3 videos mounted.
- **GitHub Pages deep links:** copy `index.html` to `404.html` in the build. Test a hard refresh on `/vela/watch/c_1`.
- **PWA scope under `/vela/`:** manifest `start_url` and `scope` must include `/vela/`. Icons and service worker need the same base.
- **Bundle size:** route-level code splitting. Video files load on demand with preload for the next short only.
- **Media weight:** compress clips before adding to the repo. Never commit a clip over 3 MB.
- **Feature creep:** the six unique features are fixed. New ideas go on a later list, not this build.
- **Supabase keys:** never committed. Demo mode must run with no env file at all.
