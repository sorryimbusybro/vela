# Vela

Vela is one app for short video, photo posts and long video.

It takes the best parts of TikTok, Instagram, YouTube and X and puts them in one place. It works on phone, tablet and desktop. You can install it like a normal app.

Vela is a demo first. The data is bundled and your actions are saved on your device. An optional Supabase backend comes later.

## Status

The app shell is rebuilt with the burgundy palette: 56px top bar, 48px tabs with a short pill indicator, flat rectangular filter chips (32px tall, 8px corners, hairline border, solid selected state), a 56px bottom bar, a tinted active side rail, compact empty states and an inline install bar. Surfaces are flat with hairline borders, no glass blur and no glow shadows.

Piece 3 is in place: all data types, a versioned localStorage store, the UI kit, seed data for posts, shorts, videos, stories, comments, notifications, playlists and users, and a dev-only kit page at `/dev/kit`. The encoded demo media lives in `public/media` (see `public/media/CREDITS.md` for sources and licenses).

Piece 5 is in place for posts: the Home feed shows post cards with real photos, a story tray with a story viewer, mood chips that filter the feed, loading skeletons and pull to refresh on touch. Likes, saves and comments are saved on your device. The comment sheet follows X and YouTube: 85% bottom sheet on phone, 560px panel on desktop, header with count and close, dividers, avatar aligned to the first line, reply flow and a fixed composer.

Piece 4 is in place for video:

- **Shorts** at `/shorts` and `/shorts/:id`: 16 vertical clips that fill the screen on phone and sit in a centred phone-sized column on desktop. Muted autoplay, playsinline, loop, poster until the first frame, only the visible clip plays while neighbours preload lightly. Touch swipe, wheel and arrow keys with CSS scroll snap, the URL stays in step, tap to pause or play, a sticky mute toggle, bottom progress line, like, comment, save and share with real store counts, creator, caption, hashtags and sound line. The comment sheet opens over the playing clip. Progress is saved per short and seen shorts are marked.
- **Watch** at `/watch/:id`: 8 long clips with a custom player (play and pause, seek bar with buffer, time and duration, volume and mute, playback speed, fullscreen). Below it: title, views and date, creator row with subscribe, like, save, share, description and an "Up next" list that plays on click. Progress is saved and resumes on reload; sound starts muted by default.

Piece 7 is in place for search, profiles and discovery:

- **Profile** at `/@handle`, `/u/:id` and `/profile` (redirects to the signed-in user): TikTok-style layout centred in a 720px column. Top bar with back arrow, centred @handle, share and three-dot menu under a hairline. 96px avatar, display name, @handle with a verified badge when verified, 2-line bio and link icons. Three stats (Following, Followers, Likes) with big tabular numbers. Solid burgundy Follow that turns into a bordered Following button with a chevron and an unfollow sheet; a 44px square friends button or a message button to Inbox; own profile shows Edit profile, share and saved. Sticky tab bar (Posts, Shorts, Videos, Liked as the store has data) with a 2px line under the bold active tab, a compact grid header row, and a 3 or 4 column square grid with 2px gaps and play count badges. Empty tabs use one plain line.
- **Other people:** every avatar, name and handle on posts, comments, shorts and the watch page opens that profile. Follow state and counts come from the store, so the Watch page and profile follow buttons stay in sync. Follow, unfollow, profile edits and tag follows persist on the device.
- **Search** at `/search`: sticky search bar with a back arrow, live results after a short debounce, Enter to submit, flat chips for Top, Videos, Shorts, People and Tags, people rows with a bordered Follow button, tag rows that open the tag page, recent searches with a remove X and seeded trending terms.
- **Tags** at `/tag/:name`: post count, a Follow button for the tag and the same tab bar and grid.
- **App icon:** the Vela mark is now a flat burgundy rounded square with the white flame, V and play triangle. The PWA icons (192, 512, maskable), Apple touch icon, favicon and in-app logo use the same flat artwork.

Piece 8 is in place for upload, the saved library and inbox basics:

- **Create post** at `/upload` (deep link `/upload?type=short` preselects Short): own top bar with X, centred "Create post" and a "Post" text button that stays disabled until there is content. A square dropzone on phone, 16:9 on desktop, with file picker and drag and drop. Several photos or one video, with plain error lines for wrong types and size limits (50 MB video, 10 MB photo, up to 10 photos). Video preview shows a real player, play and pause, a thumbnail scrubber and a trim handle pair for start and end. Photo preview is a strip with drag to reorder and a remove X on each tile. Caption box with @ people and # tag autocomplete from the store, a counter and hashtag suggestion chips. Type row (Short, Video, Post) preselected from the file, visibility (Everyone, Followers), comment switch, plain text location and a cover chooser beside the caption. "Add to shelf" chips with inline shelf creation. Bottom bar with bordered "Save to drafts" and solid burgundy "Post". Posted items go to the feed (your own items show first), your profile grid, the chosen shelves and Your activity. A toast confirms with an "Open" link. Drafts appear under Your activity and reopen in the create screen. Uploaded files live in IndexedDB on this device, so posts survive a reload.
- **One Shelf** at `/shelf` and `/shelf/:id`: header "Your library", flat shelf chips, an edit button and a shortcut to Your activity. Horizontal shelf cards with a cover, name and item count, then a 3-column phone or 5-column desktop grid of square cells with 2px gaps. Every save button on posts, shorts and videos opens a shelf sheet with checks on the shelves already holding the item. Edit mode (or a long press) selects several items to remove or move to another shelf; counts update. Custom shelves can be created, renamed and deleted with a confirm row inside the sheet. System shelves: Watch later, Favourites, Saved. Calm empty state with a link to the feed.
- **Your activity** at `/activity` (from the profile three-dot menu and Your library): rows for Your posts, Drafts, Liked, Saved, Comments and Watch history, each with a count and a chevron into a filtered grid or list from real store data.
- **Inbox** at `/inbox`: Activity and Messages tabs. Activity rows show the actor avatar, one line of text, the post thumbnail where it fits, the time and an unread dot; opening a row marks it read. Messages lists seeded conversations with avatar, name, last line and time, and opens a chat at `/inbox/chat/:userId` with a composer that appends local messages. The message button on profiles opens that chat.
- **Shell wiring:** the create button opens `/upload`, the saved icon on your profile opens `/shelf`, the side rail Library, Watch later and History links open real screens, and `/library` and `/history` redirect to `/shelf` and `/activity?view=history`.

Piece 9 is in place for the full inbox and real settings:

- **Inbox** at `/inbox`: top bar with Inbox, a search icon and a settings icon that opens `/settings`. Activity and Messages tabs carry unread counts. Activity has filter chips (All, Likes, Comments, Follows, Mentions), rows grouped by day (Today, Yesterday, date) with avatar, one line of text with the handle in medium weight, a thumbnail where it fits, clock time and an unread dot. Tapping a row opens the post in a sheet, or the short, watch page or profile, and marks it read. A small overflow menu holds Mark all as read. Each filter has its own one-line empty state. Liking, commenting, following and saving in this browser add local rows at the top of Today from the store, newest first, with seeded rows kept below; the shell badge and tab counts follow. Messages has a search field, a New message people picker from store people, conversation rows with avatar, name, last line, time and unread dot, and a Requests view with Accept and Decline for people you do not follow (accepted requests join the conversation list). Chat has a back arrow, avatar, name, View profile link, day groups, time under every bubble, own bubbles right in burgundy tint with read ticks (single then double), other bubbles in surface 2, and a composer with an input, send and an emoji button that inserts the plain text `:)`. Messages survive a reload; Escape closes a chat and in-app back works.
- **Settings** at `/settings` and `/settings/:section`: sidebar with eight sections on desktop; stacked sections on phone, with a single section at `/settings/:section` and the back arrow. **Account**: avatar upload with a square crop preview stored locally, display name, handle with @ prefix, live allowed-character and taken checks, bio counter, link, Save updates the profile everywhere and shows a toast. **Privacy**: private account (adds a Private account label on your profile), who can comment (Everyone, Followers, Nobody — the comment sheet shows a plain line instead of the composer), who can message (Everyone, Followers, Nobody — controls New message and Requests), show activity status (the active line in chats). **Playback**: autoplay next (videos and Shorts start on their own, Watch advances when one ends), start muted, default speed 0.5x to 2x, data saver (lighter preloading in Watch and Shorts); all read by both players. **Notifications**: likes, comments, follows, messages and Pause all, respected when local inbox rows are created or counted. **Appearance**: Light / Dark / System segmented control that really changes the app and is remembered, plus reduce motion. **Accessibility**: larger text, high contrast and captions default on through root classes and tokens; Watch opens with captions and a CC switch. **Data**: storage used line, Clear watched history, Clear drafts and Reset demo data, each with a confirm row inside the sheet (no `confirm()`). **About**: version, repository link, licence note and "Made by Manish". Every switch and field saves to localStorage and is read back after reload.
- **Menus:** the profile three-dot menu has Edit profile, Your activity and Settings. The shell avatar menu has Your profile, Your activity, Settings and Sign out; Sign out clears nothing and shows the plain line that this demo has no account.

## Docs

- [Research](docs/RESEARCH.md): what TikTok, Instagram and YouTube do, with numbers and sources.
- [Shell notes](docs/SHELL.md): concrete shell values from the big apps and what Vela uses.
- [Design](docs/DESIGN.md): Vela's colors, type, layout, components, navigation and gestures.
- [Plan](docs/PLAN.md): features, routes, data model, build order and what done means.
- [Design comparison](docs/COMPARISON.md): Vela vs YouTube, X, Reddit, TikTok and Kuaishou by element, with what changed in the finish pass.

## Screenshots

![Vela home feed on a phone in dark theme](docs/screenshots/shell-phone-dark.png)

![Vela home feed on a desktop in dark theme](docs/screenshots/shell-desktop-dark.png)

![Vela Shorts playing on a phone in dark theme](docs/screenshots/shorts-phone-dark.png)

![Vela Shorts on a desktop in dark theme](docs/screenshots/shorts-desktop-dark.png)

![Vela Watch page on a phone in dark theme](docs/screenshots/watch-phone-dark.png)

![Vela profile page on a phone in dark theme](docs/screenshots/profile-phone-dark.png)

![Vela profile page on a desktop in light theme](docs/screenshots/profile-desktop-light.png)

![Vela search results on a phone in dark theme](docs/screenshots/search-phone-dark.png)

![Vela search results on a desktop in light theme](docs/screenshots/search-desktop-light.png)

![Vela create post screen on a phone in dark theme](docs/screenshots/upload-phone-dark.png)

![Vela create post screen on a desktop in light theme](docs/screenshots/upload-desktop-light.png)

![Vela library on a phone in dark theme](docs/screenshots/shelf-phone-dark.png)

![Vela library on a desktop in light theme](docs/screenshots/shelf-desktop-light.png)

![Vela inbox activity on a phone in dark theme](docs/screenshots/inbox-phone-dark.png)

![Vela inbox activity on a desktop in light theme](docs/screenshots/inbox-desktop-light.png)

![Vela settings account section on a phone in dark theme](docs/screenshots/settings-phone-dark.png)

![Vela settings account section on a desktop in light theme](docs/screenshots/settings-desktop-light.png)

## Live app

https://sorryimbusybro.github.io/vela/

The site is built and deployed from `main` by GitHub Actions to GitHub Pages. Home, Shorts, Watch, profiles, search, the library, inbox and settings run on the bundled demo data and media. Uploads, drafts, shelves, chats, message requests, follows, profile edits, settings and recent searches are saved in this browser only. Uploaded files are stored in IndexedDB and are not sent anywhere. Trim sets the saved range and duration; playback of the full clip is unchanged. Playlists, stories, mood pages for uploads, the time budget screen and the remaining polish pass wait for a later piece.
