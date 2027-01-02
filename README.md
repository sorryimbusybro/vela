# Vela

Vela is one app for short video, photo posts and long video.

It takes the best parts of TikTok, Instagram, YouTube and X and puts them in one place. It works on phone, tablet and desktop. You can install it like a normal app.

Vela is a demo first. The data is bundled and your actions are saved on your device. An optional hosted back end comes later.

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
- **Settings** at `/settings` and `/settings/:section`: sidebar with eight sections on desktop; stacked sections on phone, with a single section at `/settings/:section` and the back arrow. **Account**: avatar upload with a square crop preview stored locally, display name, handle with @ prefix, live allowed-character and taken checks, bio counter, link, Save updates the profile everywhere and shows a toast. **Privacy**: private account (adds a Private account label on your profile), who can comment (Everyone, Followers, Nobody - the comment sheet shows a plain line instead of the composer), who can message (Everyone, Followers, Nobody - controls New message and Requests), show activity status (the active line in chats). **Playback**: autoplay next (videos and Shorts start on their own, Watch advances when one ends), start muted, default speed 0.5x to 2x, data saver (lighter preloading in Watch and Shorts); all read by both players. **Notifications**: likes, comments, follows, messages and Pause all, respected when local inbox rows are created or counted. **Appearance**: Light / Dark / System segmented control that really changes the app and is remembered, plus reduce motion. **Accessibility**: larger text, high contrast and captions default on through root classes and tokens; Watch opens with captions and a CC switch. **Data**: storage used line, Clear watched history, Clear drafts and Reset demo data, each with a confirm row inside the sheet (no `confirm()`). **About**: version, repository link, licence note and "Made by Manish". Every switch and field saves to localStorage and is read back after reload.
- **Menus:** the profile three-dot menu has Edit profile, Your activity and Settings. The shell avatar menu has Your profile, Your activity, Settings and Sign out; Sign out clears nothing and shows the plain line that this demo has no account.

Piece 10 is in place for playback detail, the Shorts timeline and sound:

- **Watch player** at `/watch/:id`: custom controls only, no browser bar. A thin full-width scrub bar grows on hover or drag with a floating time bubble, shows the buffered range and works with the keyboard. Time readout `current / total` updates while playing. Play/pause, skip back 10, skip forward 10 and next video. Mute toggle plus a volume slider that opens on hover, stays open while dragging, and saves volume and mute to the store (mute agrees with Playback "Start muted"). Speed menu with 0.25x, 0.5x, 0.75x, Normal, 1.25x, 1.5x, 1.75x and 2x; it writes Playback "Default speed", and the Settings slider now covers 0.25x to 2x. Fullscreen button and double click on the video. Picture in picture button, shown only when the browser supports it. The CC toggle and captions default setting stay. Keyboard shortcuts with small plain toasts: Space or K play/pause, J/L ±10s, left/right ±5s, up/down volume, M mute, F fullscreen, 0–9 jump to a percent, Shift+, and Shift+. slower/faster. Autoplay next switch beside Up next; when a clip ends the End screen shows Replay and the next video card with a 5 second countdown when autoplay is on. Controls fade after 2.5 seconds idle and come back on move, tap or key press; reduced motion turns fades off and data saver keeps `preload="metadata"`. Progress still resumes on reload.
- **Shorts** at `/shorts` and `/shorts/:id`: the bottom bar is a real scrubber. Hover or drag grows it and shows elapsed / total time, and its input owns the touches, so dragging the bar seeks without swiping to another short. Tap toggles play/pause with a brief glyph; press and hold plays at 2x with a "2x speed" pill and restores the saved speed on release. Mute saves to the store and carries across shorts. Swipe up and down still snaps to the next short, the active clip loops with no dead end, and the feed and the single short page use the same component.
- **Sound and music:** every post, short and video card, plus the Watch page, shows a sound credit line: note glyph, track and artist, a long title that scrolls once and rests, a play/pause button that runs the sound on its own even while the video is paused (with moving equalizer bars), and a link to the sound page. `/sound/:id` shows the cover, track, artist, play/pause, the number of posts that use it, and videos, shorts and posts with that sound (local uploads included). Search finds sounds by title or artist in Top results and a Sounds group. Create post has an "Add sound" picker with the bundled library, search, preview and an Original audio choice; the pick is saved on the draft and on the published post, so uploaded posts show a credit after a reload like seed content.
- **Media:** 8 short loopable instrumental tracks live as MP3s in `public/media/sounds` with flat SVG covers in `public/media/sounds/covers`, about 1.9 MB in total. They are demo tones made for the app by `scripts/make-sounds.py`; no third-party audio is included. Never commit audio without the right to ship it.

Piece 12 is in place: the polish pass Gen Z asked for. Research notes from the real apps are in [docs/RESEARCH-LIVE.md](docs/RESEARCH-LIVE.md).

- **Text inputs:** one global rule in `src/styles/index.css` removes the outline, shadow, ring, border colour change and background change on focus, tap and hover for every input, textarea and select in the app: comments, chat, post captions, search, bio, handle, link, sound search and pickers. The caret stays in the accent colour and the field stays calm like YouTube's search. Keyboard focus outlines stay on buttons and links only; the old `focus:border-accent focus:bg-surface` classes were stripped from every field.
- **Comments sheet** rebuilt to match YouTube, TikTok and Instagram: loading skeletons on open, an error line with Retry (for example while offline), a real empty state, Top / Newest sort, pinned comment on top with a pin glyph and "Pinned by @channel", a Creator label on the post author's comments, one level of replies behind `View N replies` / `Hide replies`, a `Replying to @name` line on replies to replies, @ mention autocomplete with avatars and arrow-key selection, an emoji strip, a 430+/500 counter, Enter to send on desktop and Shift+Enter for a newline, no empty or whitespace posts, a posting lock against double sends, an optimistic "Sending…" row that rolls back with Retry if the post fails, like with a heart pop and `Liked by @name and N others` (tap for the list), long press or right click to copy, and a flat action sheet: Copy text, Copy link to comment (`?comments=1&comment=<id>` opens the post, expands the thread and highlights the comment), Pin / Unpin, Edit (own, 15 minute window, marks the comment edited), Delete (own) and Report.
- **Posts and feed:** cards have Like, Comment, Repost, Share and Save with counts from one store, a views line from the same view counter, double tap to like with a heart burst on the photo, and a share sheet with Copy link, Send in chat (sends a card with the post to any person), Save, Repost and Quote post (posts a local quote card with the original embedded). Posts have their own page at `/p/:id`, so comment and share links open straight to the post. Views count one real view when a card stays on screen, show exact on the post page and rounded on cards and the profile grid, and stay in step everywhere. Home feed has a skeleton, an empty state and an offline error state with Try again.
- **Chat and activity:** the open chat at `/inbox/chat/:id` follows Instagram DMs: an Instagram style one row composer, burgundy and grey bubbles with grouped rows, double tap to like, a long press menu (React, Reply, Copy, Forward, Delete), rich shared cards, stickers, GIFs, photo bubbles and voice notes with a progress bar, date chips, the `New messages · Mark as read` divider, typing dots and a `typing…` header line, single tick = Delivered and double accent tick = Read, a greyed `Sending…` state, a `Not sent · Retry` state, and an empty state for a new chat. Messages list rows have an actions sheet with Mark as read, Open chat and View profile. Activity groups likes on the same post in one day into one row with stacked avatars, has an explicit Mark all read, and the Inbox badge equals unread activity plus unread messages plus pending requests.
- **Sweep:** no glow on any field, keyboard focus rings only, no dead share buttons (Shorts and Watch now open the same share sheet), no horizontal overflow on 15 pages at 390, 0 console errors on normal loads.

Piece 13 is in place: playlists, stories, the time budget screen, mood pages and the PWA install and offline checks.

- **Playlists** at `/playlists` and `/playlists/:id`: list page with Your playlists, Saved playlists and From other creators, a New playlist button and an empty state. Create at `/create/playlist` with title, description and visibility. The detail page uses the first video as the cover, shows the owner and count, and has Play all, Edit, Delete, Save for other people's playlists, and ordered rows. Owners reorder by dragging or with the row menu (Move up, Move down, Remove from playlist), rename in a sheet and delete with a confirm row. Add to playlist is on the Watch page and in the video card options menu on Home. Play all opens `/watch/:id?list=<playlist>` and plays the queue in order, with a Playing from line, Next in and an End of playlist card. `/library?type=playlists` redirects to `/playlists`.
- **Stories** at `/stories/:handle` and from the home tray: full screen viewer with one progress bar per story, tap right for next, hold to pause, swipe down to close, seen and unseen rings on the tray avatars, "YOUR STORY" with "Expires in 24h" and a viewer list on your own story, and a reply box plus five emoji reactions that land in that person's chat. Progress uses real time and pauses while you hold, type or leave the tab.
- **Time budget** at `/settings/time`: Time spent today with a progress bar, Daily limit switch and a 5 min to 2 hour slider, a warning at 5 minutes left or less, a Past 7 days bar chart with the daily average, and Reset today with a confirm row. At the limit, Shorts and Watch show a soft block with "Take a break" and "Watch 5 more minutes". Time comes from real seconds while a video or Short is playing in this browser and stays after a reload.
- **Moods:** the Mood picker in Create post now works (up to two moods). Mood pages at `/mood/:name` show that mood's feed with chips for the other moods and an empty state; `/moods/:name` redirects there. A post shows its mood chips under it in the feed, and each chip opens that mood page.
- **PWA:** Android Chrome and desktop use the browser install prompt. iPhone and iPad show an install bar with a "How" sheet for Share > Add to Home Screen > Add. The built app opens offline from the home screen, shows the offline bar, and cached screens still open.

Piece 14 is in place: a UI and UX quality pass across the whole app. Research notes from X, Instagram, YouTube, Reddit and TikTok, and what people criticise in each, are in [docs/RESEARCH-LIVE.md](docs/RESEARCH-LIVE.md).

- **Auto-hide header:** on Home, the top bar and the tab and mood rows used to slide away when you scroll down. Pieces 16 and 17 tried a peel and hide version, and piece 18 removed the scroll hide system: the top bar now stays stuck at the top at all times and the Home tabs and mood rows scroll away with the feed, as described below. On Shorts the top chrome (back, For you / Following, mute) fades out 3 seconds after a clip starts playing and comes back on a tap, a move or a key press. The action rail, caption, sound disc and scrub bar stay.
- **Quiet moods:** the boxed mood chips are gone. Moods are a calm second row of text with a small icon under the main tabs. The active mood uses the burgundy accent. There are no boxes, borders or glow. Mood pages and post tags use the same quiet style.
- **Sound disc:** every card shows the music like a music app: a 36px disc with the cover art that turns slowly while the track plays and holds its angle when paused, a small play or pause mark, the track name and artist on two clean lines, and the view count on the right. Tap the disc to play or pause. Tap the text to open `/sound/:id`. The sound page uses the same turning disc.
- **Card order:** every post, short and video card reads the same way: header (avatar, name, handle and time), caption or title, quiet mood tags, media, action row (like, comment, repost on posts, share, save), then the sound row with views. The old cramped line under the sound is gone. Clip cards now have a full action row too.
- **Not interested:** post and clip menus now have Not interested. It moves the item to the end of every Home tab and stays on this device. The post menu also has Copy link.
- **Messages:** the home top bar and the desktop top bar have a message bubble with an unread count, and it opens `/inbox?tab=messages`. The Messages screen follows the Instagram inbox: a Messages title with a Requests link and a compose button, a rounded search field, a row of story notes (tap one to open that story), and clean conversation rows with a 56px avatar, a green online dot, the name, the last message or Active now, the time, an unread count, and a camera shortcut that opens the chat with the composer ready. Long press a row on a phone, or use the small menu on desktop, for Mark as read, Open chat and View profile. It reuses the existing chats, requests and stories.

Piece 15 is in place: the open chat screen at `/inbox/chat/:id` now feels like Instagram DMs. The message list at `/inbox?tab=messages` keeps its layout and shares the avatar, presence dot, sheet and type styles with the chat. Research notes for this piece are at the end of [docs/RESEARCH-LIVE.md](docs/RESEARCH-LIVE.md).

- **Composer:** one row: emoji at the left, a rounded pill input with the placeholder "Message..." on one line, a photo, sticker and GIF button inside the pill, a mic when the box is empty and a burgundy send arrow when there is text. The input never glows and has no focus ring. Shift and Enter adds a newline; Enter sends on a keyboard. The viewport meta asks the browser to resize the page for the soft keyboard, so the composer stays above it.
- **Bubbles:** your messages sit on the right in burgundy, theirs on the left in grey, with a 22px radius and a tight line height. Rows from the same person within 5 minutes group together: the avatar shows once and the time and ticks show under the last bubble only. Single tick is Delivered and the double accent tick is Read. The last bubble in a group gets a small tail corner.
- **Gestures and reactions:** double tap or double click a message to like it with a heart pop and a heart badge under the bubble. Hold a message on touch, right click, or use the More button on desktop for React, Reply, Copy, Forward and Delete. The sheet has an 8 emoji reaction tray; the other person's reaction shows in a small bubble on the message. Forward sends the message to any person. The typing dots and the `typing…` header line show for 1.6 seconds after you send a text. Swipe right still starts a reply.
- **Shared content:** sharing a post, video or short from the share sheet sends a rich card with the thumb, type, title and handle, and the card opens the item. The composer's photo, sticker and GIF button sends a photo from this device (resized to a JPEG), a large sticker, or one of four short looping GIFs. A sticker shows large with no bubble; a photo shows in a rounded frame.
- **Voice notes:** the mic records with the browser's recorder when you allow the microphone, up to 60 seconds, with a red dot and a timer while it records. A voice bubble has a play button, a real progress bar and its full duration. If the microphone is off or missing, a toast says so.
- **Header:** back arrow, avatar with a green dot, name, Active now or Active recently or typing…, View profile on the name row, and call and video buttons that open a small sheet saying calls are not in Vela yet.
- **Extras:** day chips (Today, Yesterday, date), the New messages divider with Mark as read, a jump to the newest message on open, a greyed `Sending…` bubble that flips to ticks when it lands, a `Not sent · Retry` state when you are offline, and an empty state for a new chat with three starter lines.
- **Requests and list:** the Requests view uses the same 56px avatar rows, meta type, rounded buttons and a View profile link; the message list itself is unchanged.
- **Data:** a message can now be text, shared content, sticker, GIF, voice or photo. Reactions and hidden messages are kept on this device, and the seed chat has a shared post card, a sticker and two reactions so the new bubbles show on first open.
- **Still open:** a real phone check of voice note recording, double tap and long press on a touch screen, and the soft keyboard over the composer.

Piece 17 is in place: the header scroll, second pass. Gen Z tested piece 16 on a real phone and said it feels laggy. The follow loop that chased the scroll is gone. The header now works like Instagram.

- **Stuck at the top, peels with your finger:** at the top of the page the top bar, the Home tabs and the mood rows sit fixed at the top. As you start to scroll down, they move up by the same pixels as your finger, so they peel away like a sheet sliding up. There is no jump, no pop and no easing delay. Scrolling back up in the top zone reverses the peel the same way.
- **Hidden past the top zone:** after one block height of scroll (146px on phone, 154px on wide desktop) the whole block is gone and stays gone while you scroll down, even in the middle of the page.
- **Scroll up shows only the top bar:** scrolling up while down brings back only the top bar (logo, search, messages) with a short 220ms slide on transform. The tabs and mood rows stay hidden. Scrolling down again hides the top bar after about 12px of travel; an upward move of 8px brings it back.
- **Top again:** in the last block height before the top, the tabs and mood rows slide back in with the scroll and are fully shown at the top under the top bar.
- **No lag:** the offset comes from the scroll position itself, written once per frame from a passive scroll listener. There is no easing loop. Heights are measured outside the scroll handler. Only transform changes, so nothing reflows. The feed sits right under the top bar, with no gap and no overlap.
- **Hidden means hidden:** pointer events are off when a layer is fully hidden, so taps hit the feed. Keyboard focus brings the top bar back.
- **Reduced motion:** with the OS setting or the app switch, nothing slides. The chrome shows at or above the top zone and hides past it with a straight jump.
- **Other pages:** the profile bar peels and hides the same way. Search, inbox, chat and other pages keep a fixed top bar. The 768 wide top bar fix and the hairline stay.
- **Checks:** typecheck, lint and both builds pass. Dev checks at 320, 390, 768 and 1440 in light and dark covered the peel in step, the full hide, the top bar only on scroll up, the tabs back at the top, taps hitting the feed, the hairline, no horizontal overflow, reduced motion, profile, search, inbox, chat and page changes. Screenshots `piece17-peel-390-light`, `piece17-topbar-only-390-dark` and `piece17-topbar-only-1440-light` were reviewed. The live site was checked after deploy.
- **Still open:** a real phone check by Gen Z of the new peel and slide feel under a thumb.

Piece 18 is in place: the header scroll, third pass. Gen Z tested piece 17 on a real phone and did not like it. The header should not feel like it disappears, it should feel stuck there, and the slide while coming back felt improper and laggy.

- **Top bar always stuck:** the Vela top bar (logo, search, messages, and the profile bar on profile pages) is a plain sticky bar at the top of every page. It never slides, fades or hides, and it has no animation on its position, so nothing can lag or pop. The hairline under the top bar still appears after you scroll.
- **Home tabs scroll with the feed:** the Home tab row and mood row sit in the normal page flow right under the top bar. They scroll up and out of view with the feed, and they are naturally there again when you scroll back to the top. No transform, no transition and no scroll listener.
- **Scroll hide system removed:** the scroll controller file, the chrome classes, the scroll listener and its rAF batching, the hidden pointer-events rules and the keyboard restore are all gone. The reduced motion setting and the rest of the app are untouched.
- **Kept:** the 768 wide top bar overflow fix, the fixed top bars on search, inbox, chat, settings and profile pages, the sticky top bar, the hairline, no layout jump, no overlap and no gap. The feed starts right under the tabs at the top and right under the top bar when scrolled.
- **Checks:** typecheck, lint and both builds pass. Dev checks at 320, 390, 768 and 1440 in light and dark covered the top bar staying at the top at every scroll position, the tabs scrolling away with the feed, taps hitting the feed, the hairline, no horizontal overflow, reduced motion, other pages and page changes. Screenshots `piece18-home-top-390-dark`, `piece18-home-scrolled-390-light` and `piece18-home-scrolled-1440-dark` were reviewed. The live site was checked after deploy.
- **Still open:** a real phone check by Gen Z of the plain scrolling feel.

Piece 19 is in place: leftover features and rough edges. Research notes are at the end of [docs/RESEARCH-LIVE.md](docs/RESEARCH-LIVE.md).

- **Cross-post one upload:** on `/upload` the old Type row is now a "Post as" row of chips (Post, Short, Video). A video can go out as any mix of the three; photos stay Post only. One upload creates one item with one id, one caption and one comment thread, and `shapes` on the item lists where it shows: the normal post in the Home feed posts and the Posts tab, the Short in `/shorts` and the Shorts tab, the long video in Home Videos, Watch and every video list. Home, Shorts, Watch, playlists, search, tag and sound pages and the profile grid and tabs all filter by shape, so the item lands once in each place and the counts stay right. Drafts keep the chosen shapes. The `@` and `#` suggestion list floats over the fields, so closing it never moves a chip under your finger.
- **Comments on your own uploads:** the comment sheet works on any post id, uploads included. Read the thread, add a comment, reply, like, edit your own comment (with the edited mark) and delete your own; everything is saved and comes back after a reload. The count on the card, on the Watch page and in the sheet is the same thread count.
- **Trim playback in Watch:** a clip uploaded with a trim in and trim out point starts at the trim in point, stops at the trim out point with the End screen, and shows the trimmed length in the readout (`0:03 / 0:08`). The scrub bar, hover bubble, buffer, skip buttons, 0–9 keys and Replay all work in the trimmed range. A clip with no trim plays from 0 to its end as before. The trim handles in Create post are now fully visible and grabbable at both ends of the strip.
- **Catch-up:** a new Catch-up tab in Inbox (`/inbox?tab=catchup`) and page at `/catchup` list unseen uploads from people you follow, grouped by day. Every row has an unread dot, opening a row marks it seen and clears it, the count matches the Inbox badge (Activity + Catch-up + Messages), Mark all as read clears the list and the badge, and the all-caught-up empty state stays after a reload.
- **Data export:** `/settings/data` has an "Export your data" card that explains what is inside and downloads one real JSON file named `vela-data-YYYY-MM-DD.json` with your profile, settings, likes, saves, follows, comments, uploads, chats, watch history, playlists, shelves and drafts. A toast and a success line show the file name and size; the button becomes Download again.
- **Install strip:** the install bar is phone only now. From 768px up it is hidden, so it no longer sits between the top bar and the tabs. The tabs sit right under the top bar on first load at 320, 390, 768 and 1440.
- **Checks:** typecheck, lint and both builds pass. On a fresh profile the piece 19 flows were clicked through (upload with three shapes, comment add/reply/like/edit/delete/reload, trimmed play and scrub, catch-up open and mark all, export download and JSON check), and a sweep at 320, 390, 768 and 1440 in light and dark found no horizontal overflow, no console errors and no install bar on wide screens. Screenshots `piece19-upload-shapes`, `piece19-upload-comments`, `piece19-watch-trim` and `piece19-export-success` were reviewed. The live site was checked after deploy.
- **Still open:** a real phone check of the shape chips and the trim handles by thumb, and the iOS install bar above the bottom bar. Gen Z should decide the default shapes for a video upload and whether catch-up covers uploads only.

Piece 20 is in place: the header wordmark, real header icons and a YouTube-level Watch page. Research notes are at the end of [docs/RESEARCH-LIVE.md](docs/RESEARCH-LIVE.md).

- **Header wordmark:** the app icon is gone from the top bar. The bar starts with "Vela" in a script logotype, the way Instagram sets its name. The font is Grand Hotel (SIL OFL 1.1), self-hosted from `src/assets/fonts` with its licence file, loaded with `font-display: swap` and a serif fallback so text is never invisible. Grand Hotel and Yellowtail were both tried at 26px; Grand Hotel reads closest to the Instagram script. The wordmark is real text in a link named "Vela home", uses burgundy `#7E1F31` in light and the lighter accent in dark, and sits on the same centre line as the icons. The side rail shows the same wordmark at 1440. Credits are in [CREDITS.md](CREDITS.md).
- **Real header icons:** two icons on the right, Search and Messages, at every width. Messages is a round chat bubble with a soft tail and no bolt inside. Both are 24px with a 1.8px stroke, round caps and 44px tap targets. The unread badge is burgundy with white text and shows `99+` past 99; when notifications are paused it becomes a plain dot. The old header extras are removed; Upload is still on the bottom bar on phones and in a new Create item in the side rail on desktop. The top bar is still a plain sticky bar with the hairline after scroll, and the tabs sit right under it.
- **Watch page:** the player sits at the top, full width, with its full chrome. Under it come the title, one meta line (likes, views, age and a "more" link that opens the description sheet), the channel row with avatar, subscriber count, Subscribe pill and reminder bell, and one joined action pill group: Like with count, Dislike, Share with the repost count, Save, Remix and a "..." menu. Remix opens Create with the video's sound chosen. A comments card shows the count, Top / Newest sort, a "Comment…" input that opens the composer, the top comments and "View all N comments"; the full thread is the same sheet and the count matches everywhere. Up next has real rows, the autoplay switch and a queue line. At 1024px and up the page is two columns with Up next on the right; on phones everything stacks under the video. Trim playback is unchanged.
- **Checks:** typecheck, lint and both builds pass. Dev checks covered the wordmark font load and colours in both themes, header icon size and position, tabs under the top bar, every Watch action (like, dislike, subscribe, bell, sheets, more menu, Remix link, comment add and reload, trimmed playback start/stop/replay), and a sweep at 320, 390, 768 and 1440 in light and dark with no horizontal overflow and 0 console errors. Screenshots `piece20-header-390-light`, `piece20-header-390-dark`, `piece20-header-1440-light`, `piece20-header-1440-dark`, `piece20-watch-phone`, `piece20-watch-1440`, `piece20-watch-trim` and `piece20-comment-composer` were reviewed. The live site was checked after deploy.
- **Still open:** a real phone check of the header bubble and badge, the action pill row scroll and the comment composer over the soft keyboard. Gen Z should decide whether the wordmark appears on every tab or Home only, whether Save keeps its text label on phones, and whether Dislike does anything beyond a private local mark.

Piece 21 is in place: the professional audit and the feed-control upgrade. Findings, sources, the privacy review, the "needs the back end" list and what Gen Z must do themselves are in [docs/AUDIT.md](docs/AUDIT.md).

- **Feed quality:** For You is ranked from real signals: watch-through, skip, like, save, comment, follow, not-interested reason, recency and topic match. The card menu starts with "Why am I seeing this?": one plain line and a "Show fewer like this" button.
- **Feed control:** a clear For You / Following switch on Home that remembers the choice; "Not interested" asks why once (Not for me, Too repetitive, Already seen, Wrong mood); Settings, Feed has seven topics to mute, up to 30 hidden words and "Restart my recommendations"; the new `/history` page has Clear and Pause history.
- **Retention, done honestly:** a watch streak with two freeze days, a daily recap, "On this day" memories with an honest empty state, eight badges from real actions, quiet hours in Notifications, a "You're all caught up" end card, and one gentle pop on the streak flame. Every notification toggle changes real behaviour.
- **Security:** profile links only open http and https links through `safeExternalUrl`; "Report video" saves the report on this device and says so; scroll position is restored on back; feed choices survive a reload.
- **Checks:** typecheck, lint and both builds pass. The new sheets, the Feed settings and the history page were clicked through on a fresh profile and the screenshots were reviewed. The live site was checked after deploy.
- **Still open:** a real phone check of the new sheets and the quiet hours time picker. The optional back end is now piece 23 and still needs Gen Z's input.

Piece 22 is in place: the performance pass. Numbers before and after, and what each change gave, are in [docs/PERFORMANCE.md](docs/PERFORMANCE.md).

- **Less JS on first load:** every page except Home and the shell is a lazy chunk (`React.lazy` + `Suspense`, one skeleton fallback that matches the feed look, no spinner). Home no longer downloads the Watch player, Create post, Settings or Chat. First Home JS went from 232 KB to 154 KB gzip.
- **Heavy leaves split too:** the custom video player, the story viewer and the comment sheet load only when they are needed; the emoji and media picker is split out of the chat composer.
- **Images:** the first feed image is eager with high fetch priority, below-fold images are lazy with async decode, avatars and thumbnails carry width and height, video poster frames are used instead of video data, and only the next short and the next Watch poster are preloaded.
- **Fonts:** Instrument Serif is gone (no screen used it), Instrument Sans latin is one self-hosted variable woff2, both fonts are preloaded and use `font-display: swap`. Build fonts went from 11 files (231 KB) to 2 files (95 KB).
- **Faster repeat visits:** the app paints before the upload store is read, and the service worker precaches only the shell and code (1,000 KiB instead of 5,316 KiB) with a separate image cache for `/media/`. No cache can serve stale HTML; updates still ask first.
- **Result:** Lighthouse mobile 65 → 66 median (66 / 70 / 66), FCP 2.5 → 2.1 s, speed index 3.6 → 2.9 s, total first-load bytes 929 → 804 KiB, CLS 0. TBT stayed around 1.5 s because Home still renders all feed cards at once. Nothing looks or behaves differently.
- **Still open:** a real phone check of first-load scroll feel, the image cache on iOS, Shorts autoplay data use on cellular, and the update prompt after a deploy. Gen Z should decide whether to keep the image cache, keep prompt updates or auto-update, allow fewer cards on first paint to cut the blocking time, and whether to recompress media.

Piece 23 is in place: the feedback pass on the header, Watch, fullscreen, comments and Shorts.

- **Home header:** the big row is Mix / Posts / Videos / Shorts again with a clean 2px accent underline under the active label. For You / Following is a quiet capsule switch under the tabs and remembers the choice. The mood row starts with "Any mood". Home paints 12 cards, then adds 12 more as you scroll.
- **Watch:** the action row is YouTube's capsule row: joined Like / Dislike, then Share with count, Save with its icon and label, Remix and more. The channel row says Follow / Followed and counts followers; Subscribe and Subscribed are gone from every video surface.
- **Fullscreen:** on phones the player asks the browser to lock landscape and fills the screen like YouTube, with a plain fallback when the lock is refused and the native player on iPhone.
- **Comments:** the sort is a clean hand-made capsule (Top comments / Newest) in the sheet and on the Watch card. Opening comments no longer focuses the field, so the keyboard stays down until you tap it.
- **Shorts:** a Follow / Followed pill sits on the creator row in the Shorts feed and on Shorts in Home. Pausing shows one centered Play badge only.
- **Media:** all 70 JPGs were re-encoded lightly at the same pixel sizes, saving 177,796 B in total (photos 4.5% smaller); videos and sounds are unchanged because a test re-encode made them bigger.
- **Checks:** typecheck, lint and both builds pass; dev checks covered the header, the Watch row at 390 and 320, Follow toggles, fullscreen code, comments focus and capsule, Shorts pause and 1440 layout, and the screenshots listed below were viewed. The live site was checked after deploy.
- **Still open:** a real phone check of the landscape fullscreen lock (Android Chrome and iPhone), the Shorts Follow pill by thumb, and the 320 sideways scroll of the Watch action row.

Piece 24 is in place: the creation studio. Create post is now an editor plus post options, and stories have tools.

- **Editor (`/studio`):** trim with a filmstrip, handles and a real cut; speed 0.5x / 1x / 1.5x / 2x in preview and export; eight filters (Original, Warm, Cool, Mono, Fade, Punch, Film, Night) with a strength slider, applied in preview and on export; draggable text overlays with token colours plus black and white, size, align, background chip, start and end time, undo and 3 remembered positions; cover from the current frame or an uploaded photo; sound from the bundled tracks with start offset and volume, or the original sound.
- **Publish the edit:** a canvas + Web Audio + MediaRecorder encode runs on the device when you post, writes a WebM (vp9 + opus, long side capped at 720 px, about 2.2 Mbps) or a JPEG, stores it under a new key and publishes that file, not the raw one. Progress shows "Encoding n%". If the browser cannot encode, the original file is posted with the toast "This browser could not encode the edit. Posted the original clip." The 50 MB video and 10 MB photo limits stay.
- **Drafts:** the whole edit saves to the draft; Your activity → Drafts shows thumbnail, last edited time and Edit / Open; delete asks first; leaving the editor with changes offers save, reset or leave; empty drafts shows a real empty state.
- **Post options:** Schedule (date and time; the post stays out of feeds until then and Home picks it up on a 30 s tick or next open; `/scheduled` has Publish now, Reschedule and Cancel; says plainly it is local only); Poll (2–4 answers, one vote per device, results after voting); Q&A (question box on the post, questions listed and marked "Question" in comments); Reply with video (from a comment's options, quotes the comment at the top and links back both ways); Duet and Stitch (from Watch's "…" and the Share sheet; duet plays side by side, stitch plays the source segment then your clip; marked on the post, linked both ways and listed on the source video).
- **Story tools:** `/studio/story` (from "New story" in the story tray or an "Add yours" prompt): text on burgundy or a photo, poll sticker, countdown sticker with Remind me, mention sticker, and an "Add yours" prompt chain. All shown in the existing story viewer; a story with stickers waits for a tap instead of auto-advancing.
- **Design choices:** the studio sits on draft hand-off (`?draft=`), so Create post stays the single place that publishes; filter and overlay code is shared between CSS preview and canvas export so the two cannot drift; the bottom tool rail lists Trim, Speed, Filter, Text, Cover, Sound in that order (photos show Filter, Text, Cover only); the cover is a 360 px JPEG; overlays are capped at 4 with a 20-step undo; the sticker story holds instead of auto-advancing so a poll can be answered.
- **Checks:** tsc 0 errors, lint 0 errors (4 old fast-refresh warnings), `npm run build` and `VITE_BASE=/vela/ npm run build` pass; dev checks at 320, 390, 768 and 1440 in light and dark covered every tool, a real encoded publish (WebM vp9 406×720 + opus, 2.029 s, plays on Watch), a photo edit with poll (vote locks in and shows results), Q&A question, video reply, duet, stitch, every story sticker, draft save / resume / discard / delete, and schedule (reschedule, publish now, cancel, auto-publish while open). 37 `piece24-*` screenshots saved and viewed.
- **Still open:** a real phone check of encode time for long clips (real-time encoding), iOS Safari MediaRecorder, sound quality and sync from the Web Audio mix, the soft keyboard over the bottom tool rail, and native date/time pickers.

Piece 25 is in place: search and discovery. All of it is local (localStorage and IndexedDB), with no new database and no external calls, and it works offline in the built PWA.

- **Search (`/search`) rebuilt:** sticky search box with no ring on tap and a 2px accent ring for keyboard use, an Explore button to its right, typeahead for people, hashtags, sounds and post text (max 8, arrow keys, Enter, Escape), recent searches as chips with remove and clear all, capsule tabs with counts (Top, Videos, Posts, Shorts, People, Sounds, Hashtags), typo tolerance with "Showing results for …" and "Search instead for …", sort capsule (Relevance, Newest, Most liked, Most viewed), filter chips (type, people you follow, watched or not watched, length, this week), and an empty state with 3 topic chips. People rows show follower count, Follow / Followed and the top 3 recent works; sounds play inline and have Use sound; hashtag results show a top posts grid and Follow tag, which now also lifts the tag in For You.
- **Explore (`/explore`, lazy):** masonry grid of posts, videos and shorts (3 columns on phones, 4 at 768, 5 at 1440), chips for Trending, For you, moods and top tags, 12 tiles then 12 more per scroll, lazy images, and Back keeps the scroll position.
- **Trending (`/trending`, lazy):** This week, Today and Rising boards for hashtags, sounds, creators and posts, each entry with a real why line (posts, views, change against the previous window, "new"), rank badges on the top 3, and a note that states the window and the method.
- **Home:** a dismissible "Trending now" strip of 6 tags under the mood row on Mix, and a "You might like" block after the 12th card from tags you follow or have watched, with "Not for me" hiding it for 7 days.
- **Missing media:** the compact missing panel now covers Shelf, search and profile thumbnails, plus Explore tiles and You might like cards.
- **Checks:** tsc 0 errors, lint 0 errors (4 old fast-refresh warnings), both builds pass; browser checks at 320, 390, 768 and 1440 in light and dark (search 48 checks, Explore and Trending 38, Home and missing media 20, zero console errors), a built-PWA offline run (Home, search → result → Watch, Explore → Trending, cold deep link) and 33 `piece25-*` screenshots saved and viewed. Bundle numbers are in `docs/PERFORMANCE.md`: entry +1.77 kB gzip, discovery code in a lazy 15.6 kB chunk, Explore 5.2 kB and Trending 5.8 kB lazy.

Piece 26 is in place: the Gen Z feedback pass plus the restyle of Search, Explore and Trending. Local data only, no new database, no external calls; pieces 20 to 25 stay.

- **Home rows:** row 1 stays Mix, Posts, Videos, Shorts. Row 2 is the mood row again, starting with "For you", then the moods. The For You / Following capsule switch is gone and "Trending now" sits under row 2. Home remembers its loaded cards for the session so Back lands on real cards at the same spot.
- **Shorts:** top tabs never auto-hide. A 44px TikTok style sound disc sits above the bottom bar: it spins while the clip plays, stops when paused, and opens the sound page on tap. The caption block is author with badge, caption and hashtags, clamped to 2 lines with " ...more"; tap to expand, tap again to collapse, with room kept clear of the rail and bottom bar. Follow is white with black text in both themes, and Followed is a dark bordered chip.
- **Home cards:** no rotating disc. A small static sound name line opens the sound page.
- **Post full screen:** one tap on a post opens `/p/:id` as a full page with its own back bar, the post at the top and comments below in one scroll. Inbox and every other post opener use the same page, not a slider.
- **Back keeps the spot:** exact scroll, loaded feed, no reload and no tab reset on every path (post from Home, Inbox and Explore, Shorts, profile, search result, browser Back, deep link). Search keeps its own scroll per history entry, and Shorts no longer re-rank while a clip is playing.
- **Search, Explore and Trending restyled:** the same features in the older Vela language. Plain text tabs with a 2px underline, 32px filter chips in one sideways row on phones (8px corners), compact 40px flat search field with 8px corners, 32px sort segments, 32px Explore chips, plain 16px headings with small counts on Explore and Trending, and the Trending window switch as plain text tabs.
- **Checks:** tsc 0 errors, lint 0 errors (4 old fast-refresh warnings), `npm run build` and `VITE_BASE=/vela/ npm run build` pass; entry `index-C8AnmlJF.js` 526.39 kB (160.73 kB gzip), precache 82 entries (1157.46 KiB). Dev browser checks with Chrome for Testing (real H.264 playback): 57 + 23 = 80 checks pass, 0 fail, 0 console errors, at 320, 390, 768 and 1440 in light and dark. 39 `piece26-*` screenshots saved and viewed, including before and after pairs of Search, Explore and Trending.
- **Still needs a real phone:** thumb reach on the disc and rail over video, iOS Safari autoplay and edge-swipe Back with the full screen post, the soft keyboard over the inline comment composer, and long-press versus tap on the caption.

Piece 30 is in place: the creator dashboard in Studio, built only from events Vela records locally. Local data only; no new database, no external calls, no secrets. The compact look from pieces 27 and 29 stays.

- **Event log:** `src/lib/analytics.ts` stores events under `vela:analytics:v1` (newest 5000), with `event_id`, `kind`, `content_id`, `author_id`, `session_id`, `created_at` in UTC and a small payload. Kinds: `view_start`, `view_end` (with `watch_seconds`), `like`, `comment`, `save`, `share`, `follow`, `unfollow`, `profile_view`. Session id lives in `sessionStorage`. Every read and write is in `try/catch`; a corrupt or full key never breaks the app.
- **Wiring:** Watch player records views and watch time (real playback steps, capped at content length, deduped by content, session and local day). Post cards and the Share sheet record like, save, share and comment through the store actions. Follow and unfollow record on the follow toggle; profile visits record once per profile per tab session.
- **Studio at `/studio`:** the dashboard now lives at `/studio` in the normal shell; the editor moved to `/studio/edit` and old `?draft=` links redirect there. Range pills 7, 28 and 90 days (default 28) plus Lifetime when the profile is 30 or more days old. Time zone comes from Settings, Account (default `Asia/Kathmandu`). KPI cards for Views, Watch time, Average view duration and Followers gained (net) with deltas that hide when the previous period has under 20 views. One views per day line chart, 60 by 24 sparklines with 7 or more days of data, engagement rate gated at 100 views, a 7 by 24 best time heatmap gated at 10 posts and 500 views, and a sortable Top content table with 5 rows and See all.
- **No fake numbers:** "No data yet. Post your first video to see stats here." when there are no events; "Not enough views to show this rate yet." below the engagement gate; "Not enough data yet" below the best time gate. Rates show an en dash at zero views and never NaN or Infinity.
- **CSV and clear:** Export CSV on Top content downloads the sorted rows for the range. Settings, Data has Clear analytics data with a confirm; it removes the analytics key and profile view marks only. `docs/ANALYTICS.md` lists the events, formulas, gates and caps.
- **Checks:** tsc 0 errors, lint 0 errors (7 old fast-refresh warnings), `npm run build` and `VITE_BASE=/vela/ npm run build` pass; local build `index-CZWAy_ns.js` 579.81 kB (174.81 kB gzip), precache 91 entries (1289.74 KiB). Dev browser pass: 90 checks pass, 0 fail, 0 console errors. Audit at 320, 390, 768 and 1440 in light and dark: overflow 0, no text under 12px, 0 console errors. 18 `piece30-*` screenshots in `docs/screenshots`. Details are in `docs/DESIGN.md` section 17, `docs/PLAN.md` piece 30 and `docs/ANALYTICS.md`.
- **Still needs Gen Z and a real phone:** whether these four KPI cards are the right four, whether the range pills and the best time window match how they plan posts, whether the heatmap reads well on a phone in bright light, and whether the empty state should link straight to Create.

Piece 31 is in place: broadcast channels. A creator opens a channel, posts one way updates (text, image, video, voice note, poll, link card), followers join by tap and react. Channels have their own row at the top of Inbox, Messages with an unread count, and never mix into the DM list. Local data only; no new database, no external calls, no secrets.

- **Store:** `src/lib/channels.ts` keeps channels, posts, members, reactions, poll votes and invites under `vela:channels:v1`. Every read and write is in `try/catch`. A missing key starts with demo data in memory; a corrupt or wrong-shape key falls back to empty with a one-line hint and a Reset channel data row in Settings, Data. Three demo channels (Maya Chen, Priya Nair, Sam Whitaker) are seeded and marked Demo, with 13 posts across all six formats, including a 45 day old post for the 30 day gate and one open and one closed poll.
- **Rules held:** no auto-subscribe; one invite per channel ever and never twice to the same person (store hard capped, deduped on load and write, "Invite sent" after the one send); alerts off by default, bell All / Some / None with Some as default, one tap change from the header (cycles levels and announces) and from the row menu; mute and leave one tap each in the header and row menu, leave asks once and keeps posts; non-members read the last 30 days and older posts sit behind Join; reactions are a fixed set of six, one per person per post, counts only and who reacted stays hidden; no replies or comments.
- **Post formats:** text (1,000 characters), image, video, voice note (MediaRecorder, 60 s max), poll (2 to 4 choices, closes after 24 hours, owner can close early, one vote per person, 44px bars with percent) and link card (safe external link). Owner composer only: text box, attach, poll builder, link builder, Send. No editor, drafts or schedule.
- **Pages:** `/channels` with invites, joined rows (64px, avatar 40, name 15px semibold, preview 13px, unread dot 8px, badge 18px), From people you follow and Your channel or Start a channel. `/channel/:handle` with the header (bell, mute, leave, overflow with alerts, mute, leave, report, copy link, About), owner creator panel (members, joins last 7 days, join rate for 7 days, posts this week, top post by reactions) and Invite, composer for the owner, posts newest first and the 30 day gate for non-members.
- **Inbox and Activity:** a Channels row sits at the top of the Messages tab with the unread count and the newest post preview. The Messages tab count and the shell badge include channel unread. Channel posts add one Activity row per post for joined, unmuted channels with the bell on All or Some, with a distinct people reacted count; no full notification centre was built.
- **Profiles and Studio:** profiles with a channel get a Channel button. Studio shows Start a channel at 100 or more followers, Your channel once it exists, and an honest reason with the follower count below 100.
- **Checks:** tsc 0 errors, eslint 0 errors (7 old fast-refresh warnings), `npm run build` and `VITE_BASE=/vela/ npm run build` pass; local build `index-BIsYIgH0.js` 599.97 kB (181.12 kB gzip), precache 98 entries (1367.16 KiB). Dev browser pass: 84 checks pass, 0 fail, 0 console errors. Audit at 320, 390, 768 and 1440 in light and dark on 7 pages (56 runs): overflow 0, smallest text 12px, 0 text under 12px, 0 console errors. 18 `piece31-*` screenshots in `docs/screenshots`. Details are in `docs/DESIGN.md` section 18 and `docs/PLAN.md` piece 31.
- **Live:** main `ea9d434` (piece payload `0ba8acb`), deploy run 75 success, live bundle `index-BvyZp-gE.js` (was `index-B6dsRGMH.js`).
- **Also fixed:** a pre-existing duplicate React key warning in the Studio views chart at small peaks (two "1" y-axis ticks).
- **Still needs Gen Z and a real phone:** whether Some should mean highlights only, whether the owner should be able to react and vote on their own posts, whether one invite per channel ever is too strict, whether 24 hour polls and a 30 day history window fit their rhythm, and how voice notes and the 2 MB video cap feel on a real phone.

Piece 29 is in place: the phone feedback pass. Bigger, readable type on every screen, name-only community rows, a YouTube-style search header with a filter icon and chip row, and a clean Home "You might like" shelf. Local data only; no new database, no external calls, no secrets.

- **Type scale:** rem tokens so text resizes to 200%. Body and captions 15 to 16px, comments 15px with a 14px semibold name, secondary 13px, meta 12px floor and never 11px, page titles 20px phone and 24px desktop, section headings 18px phone and 20px desktop, chip labels 14px. Layout stays compact: bars 49px, chips 32px with 44px tap areas, radius 6 to 10px, gutter 16px. The table is in `docs/DESIGN.md` section 16.
- **Community rows:** 48px cover, 15px semibold name with two lines allowed (no "Small Kitchen Su..."), topic and member count in one 13px line, a normal 36px Join or Joined button, 68px rows, no description paragraph. The description lives in About. Used in Suggested communities, Your communities, search results and Explore.
- **Search, Explore, Trending and community search:** the compass link and "Sort" header row are gone. A 44px filter icon sits on the right of the search field; result-type chips (All, Videos, Posts, Shorts, People, Sounds, Hashtags) scroll in one row below the bar and the active chip scrolls into view. The icon opens a sheet with Sort by (Relevance, Newest, Most liked, Most viewed) and Type, People, Watched, Length and When filters. Explore, Trending and /communities use the same icon and sheet with real sort options for that screen.
- **Home "You might like":** rebuilt as a quiet shelf: 15px heading with "See all", a sideways row of 116px 2:3 covers with an 8px gap and one 14px two-line title each, no grey panel, no border, no dividers. "Not interested" lives only in each cover's three-dot menu, with "Hide this shelf for a week" next to it. Shelf shows up to 8 items instead of 3.
- **Home polish:** trending strip heading 14px with 32px tag chips in 44px rows, 44px dismiss, mood chips 44px tall with 14px labels, post captions 15px, 44px photo dots.
- **Rules reminder:** after joining, one 13px line under the composer says "Read the community rules once before your first post." and links to About. The rules card before the first post stays, with the accept-once button.
- **Checks:** tsc 0 errors, lint 0 errors (7 old fast-refresh warnings), `npm run build` and `VITE_BASE=/vela/ npm run build` pass; local build `index-D5-M7i8w.js` 575.47 kB (173.40 kB gzip), precache 88 entries (1251.79 KiB). Dev browser audit at 320, 390, 768 and 1440 in light and dark: overflow 0 on all 12 screens plus the Home shelf (50 of 50), 0 text under 12px, 0 console errors. 34 `piece29-*` screenshots in `docs/screenshots`. Details are in `docs/DESIGN.md` section 16 and `docs/PLAN.md` piece 29.
- **Still needs Gen Z and a real phone:** whether the 15px body feels right on a real phone, the sideways chip row with a thumb, the filter sheet with the keyboard open, the three-dot button on shelf covers, and whether one rules line under the composer is enough.

Piece 28 is in place: communities and groups. Spaces people join, each with its own feed, rules and moderators. Local data only; no new database, no external calls, no secrets. The compact look from piece 27 stays.

- **Routes:** `/communities` (Your communities, Suggested for you, New community, search field), `/c/:slug` (cover, name, topic, member count, Join pill, bell, Invite, About, Settings, composer, rules card, New / Top sort, feed), `/c/:slug/about` (description, rules, moderators, members, invite box), `/c/:slug/settings` (details, rules, posting and privacy, moderators; owner and moderators only), `/c/new` (three steps: name and topic, description and rules, cover and privacy). A Communities link sits in the left rail under Library.
- **Join and leave:** Join flips to Joined with a check, a toast names the community with Undo; leaving says "Left <name>" with Undo. Both are saved. The owner cannot leave. Cap 20 joined communities.
- **Feed:** the same PostCard with a 12px tappable community tag on posts everywhere (44px tall tap area). Pinned posts first, then New or Top. The composer opens Create post with a "Posting in <name>" banner and posts into the community. Removed posts leave the feed, Home and post links.
- **Rules:** a rules card before the first post and in About; "I agree to these rules" is saved once, then the feed card hides and About shows when it was accepted.
- **Moderation:** post menu gets Pin or Unpin and Remove post (reason picked from the rules, or a short note). Settings edits details, rules (up to 10 of 200 characters), post approval, who can post, privacy, and adds or removes moderators (the owner stays). Non-moderators see a "Moderators only" state. The local user is a moderator of Slow Coffee Club so the tools can be tried.
- **Invite:** `/c/slug?invite=1` with Copy and Share to a chat. The UI says plainly that the local demo link works on this device only.
- **Suggestions:** Explore (For you), Search and `/communities` suggest communities from topics the person already follows or likes; joined ones are never suggested and none shows twice in a list.
- **Notifications:** one `community` Inbox row per new community post when that community's bell is on and the post is not waiting for approval; uses the existing quiet hours and pause-all check.
- **Report:** community posts get Report post in the post menu, with the community's rules plus generic reasons; saved on this device.
- **Member counts:** real member list lengths (6 to 8), nothing inflated.
- **Data:** `vela:v3` main envelope with a one-time migration from `vela:v2`; community data in `vela:communities:v1`. 8 seed communities with 3 posts each (24 posts). A corrupt community key or corrupt state key falls back to defaults and the app still loads. Caps: name 40, description 500, rule 200, 10 rules, 20 joined.
- **Checks:** tsc 0 errors, lint 0 errors (7 fast-refresh warnings), `npm run build` and `VITE_BASE=/vela/ npm run build` pass; local build `index-jPocaxf7.js` 573.46 kB (172.99 kB gzip), precache 86 entries (1245.58 KiB). Dev browser flow 75 checks pass, 0 fail, 0 console errors. 56 `piece28-*` screenshots at 320, 390, 768 and 1440 in light and dark; overflow 0 on every route and width; new controls 44px tall. The details are in `docs/DESIGN.md` section 15 and `docs/PLAN.md` piece 28.
- **Still needs Gen Z and a real phone:** the tag and Join pill in the thumb zone, whether the rules card before the first post is read or skipped, Copy on iOS Safari, the three-step create form with a small keyboard, and the pending approval banner.

Piece 27 is in place: the compact design pass on the whole app plus the Gen Z add-on (quiet "You might like" row, pure black/white comments, quiet micro-interactions) and four cheap security items. Every feature, route and local data file stays; no new database and no external calls.

- **Compact shell and kit:** top bar 48 plus a 1px line (49 measured) on every screen, bottom bar 48 plus the line, side rail 68 (216 at 1200 and up), body 14, secondary 12 to 13, page titles 16 on phone and 20 at 768px, section headings 16, radii 6 to 10px, 1px lines, no shadows, 44px invisible tap targets. Buttons 32/36/40, chips 32, sort pills 30. One 16px gutter (14 at 320).
- **Home "You might like":** the grey 3-column card is gone. A plain row after the 12th Mix card shows three 3:4 thumbs, one 13px title each, a 13px heading and the quiet "Not for me" action. 443px tall before, 330px after at 390 wide. "New" dots mark new items and a "New posts" chip slides in and scrolls to the top.
- **Gen Z's five choices:** hashtags inline inside the 2-line clamp; sound disc phone only (hidden at 768 and up); Following as the last mood chip filtering to followed accounts; search field 6px corners; Explore and Trending headings 16 on phone and 20 on desktop.
- **Comments:** pure white in light and pure black in dark, same surface for the sheet and the list, one 1px top line, no grey panels. Row: 32px avatar, 13px bold name, 14px comment, 12px time and Reply inline, 18px heart on the right with a 12px count. Sort pills "Top" and "Newest" 30px high, 6px corners, plain. Composer 40px, 14px text, no glow. Replies indent 36px with a thin left line. Watch preview and Post inline comments match.
- **Quiet micro-interactions:** double tap heart pop about 220ms at the tap point, count roll 200ms, like/save/follow spring 1 to 1.18 to 1 in 220ms in burgundy, `navigator.vibrate(8)` on Android for like, save and follow, Followed with a check and a toast "You will see more from @handle" with Undo, badge bounce 1s only when the count rises, "Posted" check then open the post, empty states with a small icon and one 32px button. Reduced motion turns animations off.
- **Inputs and header:** text inputs never show a ring on tap or focus (keyboard focus ring stays). Top bar stays at the top with no hide or animation: Grand Hotel "Vela" wordmark, search and messages, no app icon. Burgundy `#7E1F31` stays the one accent in both themes.
- **Security items:** CSP meta tag in `index.html`; `rel="noopener noreferrer"` on every `target="_blank"` link; `maxLength` caps on every text field; try/catch around saved state reads (`vela:v2` and the inline theme script) with a version and shape check so corrupt data falls back to seed data.
- **Checks:** tsc 0 errors, lint 0 errors (4 old fast-refresh warnings), `npm run build` and `VITE_BASE=/vela/ npm run build` pass; local build `index-kq09-_70.js` 528.87 kB (161.47 kB gzip), precache 81 entries (1160.88 KiB). Dev browser checks at 390 light, 1440 dark, 320 light and 768 light: top bar 49, bottom bar 49, body 14, secondary 12 to 13, chips 32, sort pills 30, primary buttons 36, gutter 16 (14 at 320), headings 16 phone / 20 desktop, overflow 0 at 320, 390, 768 and 1440 on Home, Watch, Shorts, Explore, Inbox, Profile and Settings, 0 console errors. After screenshots at 390 and 1440 in light and dark were viewed for the seven screens, plus before/after pairs for "You might like", the comments sheet, Post inline comments and Watch comments. The research table is in `docs/DESIGN.md` section 14.
- **Still needs Gen Z and a real phone:** comment row feel at real phone size, thumb feel of the 32px chips and 36px Follow, iOS Safari with the comment sheet keyboard and inline composer, "New posts" chip and badge bounce timing on a real device, and Android vibration feel.


## Docs

- [Research](docs/RESEARCH.md): what TikTok, Instagram and YouTube do, with numbers and sources.
- [Shell notes](docs/SHELL.md): concrete shell values from the big apps and what Vela uses.
- [Design](docs/DESIGN.md): Vela's colors, type, layout, components, navigation and gestures.
- [Plan](docs/PLAN.md): features, routes, data model, build order and what done means.
- [Design comparison](docs/COMPARISON.md): Vela vs YouTube, X, Reddit, TikTok and Kuaishou by element, with what changed in the finish pass.
- [Audit (piece 21)](docs/AUDIT.md): live app research, 2025–2026 store review complaints, UX gaps, privacy and security review, needs-the-back-end list and what Gen Z must do.
- [Live research](docs/RESEARCH-LIVE.md): what was opened in the real apps for the polish pass, signed out, and the build rules taken from it.
- [Credits](CREDITS.md): fonts, media and open-source licences, including the SIL OFL licence for the Grand Hotel wordmark font.
- [Performance (piece 22)](docs/PERFORMANCE.md): baseline and after numbers, Lighthouse mobile runs, and what each change gave.

## Screenshots

![Vela Home with two tab rows on a phone](docs/screenshots/piece26-home-rows-390-light.png)

![Vela Shorts with the clamped caption, the sound disc and the Follow button](docs/screenshots/piece26-shorts-caption-clamped-390-light.png)

![Vela post full screen on a phone](docs/screenshots/piece26-post-full-390-light.png)

![Vela Search after the restyle, with plain text tabs and small chips](docs/screenshots/piece26-after-search-390-light.png)

![Vela Search before the restyle, with fat capsule tabs and chips](docs/screenshots/piece26-before-search-390-light.png)

![Vela Explore after the restyle](docs/screenshots/piece26-after-explore-390-light.png)

![Vela Explore before the restyle](docs/screenshots/piece26-before-explore-390-light.png)

![Vela Trending after the restyle](docs/screenshots/piece26-after-trending-390-light.png)

![Vela Trending before the restyle](docs/screenshots/piece26-before-trending-390-light.png)

![Vela home feed on a phone in dark theme](docs/screenshots/shell-phone-dark.png)

![Vela home feed on a desktop in dark theme](docs/screenshots/shell-desktop-dark.png)

![Vela Shorts playing on a phone in dark theme](docs/screenshots/shorts-phone-dark.png)

![Vela Shorts on a desktop in dark theme](docs/screenshots/shorts-desktop-dark.png)

![Vela Watch page on a phone in dark theme](docs/screenshots/watch-phone-dark.png)

![Vela Watch page on a desktop in light theme](docs/screenshots/watch-desktop-light.png)

![Vela sound page on a phone in dark theme](docs/screenshots/sound-phone-dark.png)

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

![Vela comments sheet on a phone in light theme](docs/screenshots/comments-phone-light.png)

![Vela comments sheet on a desktop in dark theme](docs/screenshots/comments-desktop-dark.png)

![Vela post actions with a double tap like on a phone in dark theme](docs/screenshots/post-actions-phone-dark.png)

![Vela comment composer focused with the mention list on a phone in light theme](docs/screenshots/composer-focus-phone-light.png)

![Vela chat with a quoted reply and typing dots on a phone in dark theme](docs/screenshots/chat-phone-dark.png)

![Vela activity with grouped likes on a phone in light theme](docs/screenshots/notifications-phone-light.png)

![Vela playlists list on a phone in light theme](docs/screenshots/playlists-phone-light.png)

![Vela playlist with ordered videos on a phone in light theme](docs/screenshots/playlist-phone-light.png)

![Vela playlist on a desktop in dark theme](docs/screenshots/playlist-desktop-dark.png)

![Vela story viewer on a phone in light theme](docs/screenshots/stories-phone-light.png)

![Vela own story with the 24 hour label on a phone in dark theme](docs/screenshots/stories-phone-dark.png)

![Vela story viewer list on a phone in light theme](docs/screenshots/story-viewers-phone-light.png)

![Vela time budget on a phone in light theme](docs/screenshots/time-budget-phone-light.png)

![Vela time budget on a desktop in dark theme](docs/screenshots/time-budget-desktop-dark.png)

![Vela daily limit soft block on Shorts on a phone in light theme](docs/screenshots/shorts-block-phone-light.png)

![Vela mood page on a phone in light theme](docs/screenshots/mood-phone-light.png)

![Vela mood page on a phone in dark theme](docs/screenshots/mood-phone-dark.png)

![Vela mood picker in Create post on a phone in light theme](docs/screenshots/upload-mood-phone-light.png)

![Vela Add to Home Screen steps on iPhone in light theme](docs/screenshots/install-ios-phone-light.png)

![Vela home feed on a phone in light theme](docs/screenshots/home-phone-light.png)

![Vela home feed on a phone in dark theme](docs/screenshots/home-phone-dark.png)

![Vela home feed while scrolled with the header hidden on a phone in light theme](docs/screenshots/home-scrolled-phone-light.png)

![Vela post card with the sound disc and views on a phone in dark theme](docs/screenshots/post-card-phone-dark.png)

![Vela home feed on a desktop in light theme](docs/screenshots/home-desktop-light.png)

![Vela home feed on a desktop in dark theme](docs/screenshots/home-desktop-dark.png)

![Vela messages list on a phone in light theme](docs/screenshots/messages-phone-light.png)

![Vela messages list on a phone in dark theme](docs/screenshots/messages-phone-dark.png)

![Vela messages list on a desktop in light theme](docs/screenshots/messages-desktop-light.png)

![Vela Shorts with the top chrome still visible on a phone in dark theme](docs/screenshots/shorts-phone-dark.png)

![Vela Shorts with the top chrome faded away on a phone in dark theme](docs/screenshots/shorts-full-phone-dark.png)

![Vela sound page with the turning disc on a phone in dark theme](docs/screenshots/sound-phone-dark.png)

![Vela chat screen with Instagram style bubbles on a phone in light theme](docs/screenshots/piece15-chat-maya-390-light.png)

![Vela chat screen on a phone in dark theme](docs/screenshots/piece15-chat-maya-390-dark.png)

![Vela chat screen on a desktop in light theme](docs/screenshots/piece15-chat-maya-1440-light.png)

![Vela chat screen on a desktop in dark theme](docs/screenshots/piece15-chat-maya-1440-dark.png)

![Vela composer with the burgundy send arrow on a phone in light theme](docs/screenshots/piece15-composer-typed-390.png)

![Vela long press message menu with reactions, Reply, Copy, Forward and Delete on a phone in light theme](docs/screenshots/piece15-chat-menu-390.png)

![Vela shared post card, sticker and GIF in chat on a phone in light theme](docs/screenshots/piece15-sticker-gif-390.png)

![Vela shared post card in chat on a phone in light theme](docs/screenshots/piece15-chat-shared-card-390.png)

![Vela voice note bubble with a progress bar and duration on a phone in light theme](docs/screenshots/piece15-voice-playing-390.png)

![Vela call sheet that says calls are not in Vela yet on a phone in light theme](docs/screenshots/piece15-call-sheet-390.png)

![Vela new chat empty state with starter lines on a phone in light theme](docs/screenshots/piece15-empty-chat-390.png)

![Vela requests screen with matching avatar rows on a phone in light theme](docs/screenshots/piece15-requests-390-light.png)

![Vela Home at the top with the top bar, tabs and mood rows on a phone in dark theme](docs/screenshots/piece18-home-top-390-dark.png)

![Vela Home scrolled down with the top bar still stuck at the top and the tabs gone on a phone in light theme](docs/screenshots/piece18-home-scrolled-390-light.png)

![Vela Home scrolled down with the top bar still stuck at the top and the tabs gone on a desktop in dark theme](docs/screenshots/piece18-home-scrolled-1440-dark.png)

![Vela Create post with the Post as chips set to Post, Short and Video on a phone in light theme](docs/screenshots/piece19-upload-shapes.png)

![Vela comment thread on an uploaded post with an edited comment and a liked reply on a phone in light theme](docs/screenshots/piece19-upload-comments.png)

![Vela Watch player on a trimmed clip showing 0:03 / 0:08 on a phone in dark theme](docs/screenshots/piece19-watch-trim.png)

![Vela Data settings with the export success line and file name on a phone in light theme](docs/screenshots/piece19-export-success.png)

![Vela Home header with the script Vela wordmark, search icon and messages icon with a count badge on a phone in light theme](docs/screenshots/piece20-header-390-light.png)

![Vela Home header with the script Vela wordmark, search icon and messages icon with a count badge on a phone in dark theme](docs/screenshots/piece20-header-390-dark.png)

![Vela Home header at 1440 with the side rail wordmark, the top bar wordmark and the two header icons in light theme](docs/screenshots/piece20-header-1440-light.png)

![Vela Home header at 1440 with the side rail wordmark, the top bar wordmark and the two header icons in dark theme](docs/screenshots/piece20-header-1440-dark.png)

![Vela Watch page on a phone in light theme with the player, title, meta line, channel row, action pill group, comments card and Up next](docs/screenshots/piece20-watch-phone.png)

![Vela Watch page at 1440 in light theme with the player and comments on the left and Up next on the right](docs/screenshots/piece20-watch-1440.png)

![Vela Watch page on a trimmed clip showing 0:05 / 0:08 paused on a phone in light theme](docs/screenshots/piece20-watch-trim.png)

![Vela comment composer open over the Watch page on a phone in light theme](docs/screenshots/piece20-comment-composer.png)

![Vela Home with the For You and Following tabs, the story tray and the first ranked card on a phone in light theme](docs/screenshots/piece21-home-foryou-390-light.png)

![Vela "Why am I seeing this?" sheet with one plain line and a Show fewer like this button on a phone in light theme](docs/screenshots/piece21-why-this-390-light.png)

![Vela "Why not?" sheet with four reasons for Not interested on a phone in light theme](docs/screenshots/piece21-not-interested-390-light.png)

![Vela Home on the Following feed in light theme on a phone](docs/screenshots/piece21-following-390-light.png)

![Vela Feed settings with For You selected, the muted Travel topic and the rest of the topic chips on a phone in light theme](docs/screenshots/piece21-feed-settings-filled-390-light.png)

![Vela Feed settings with the hidden word espresso and the Restart my recommendations button on a phone in light theme](docs/screenshots/piece21-feed-settings-lower-390-light.png)

![Vela Watch history page with the Pause history switch and a watched video on a phone in light theme](docs/screenshots/piece21-history-390-light.png)

![Vela Watch history page in dark theme on a phone](docs/screenshots/piece21-history-390-dark.png)

![Vela Watch history page at 1440 in light theme with the daily recap, the streak card and the badges](docs/screenshots/piece21-history-1440-light.png)

![Vela Watch history page scrolled to the streak card and the progress badges on a phone in light theme](docs/screenshots/piece21-badges-390-light.png)

![Vela Notifications settings with Quiet hours on, start and end times, and the line that quiet hours are on now, in dark theme on a phone](docs/screenshots/piece21-quiet-hours-390-dark.png)

![Vela Home header with Mix, Posts, Videos and Shorts tabs, the For You and Following capsule, and the Any mood row on a phone in light theme](docs/screenshots/piece23-home-header-390-light.png)

![Vela Home header at 320 with the four tabs and the Following capsule on a phone in light theme](docs/screenshots/piece23-home-header-320-light.png)

![Vela Home header at 1440 with Mix, Posts, Videos and Shorts and the For You and Following capsule in light theme](docs/screenshots/piece23-home-header-1440-light.png)

![Vela Home with the Following scope active, day groups, and the Shorts tab showing Follow pills on a phone in light theme](docs/screenshots/piece23-home-shorts-390-light.png)

![Vela Watch page with YouTube style capsules for Like, Dislike, Share, Save, Remix and more on a phone in light theme](docs/screenshots/piece23-watch-390-light.png)

![Vela Watch page with the capsule action row and the Top comments and Newest capsule on a phone in dark theme](docs/screenshots/piece23-watch-390-dark.png)

![Vela Watch page at 1440 in dark theme with the capsule action row, Follow pill and Up next column](docs/screenshots/piece23-watch-1440-dark.png)

![Vela comments sheet with the Top comments and Newest capsule on a phone in light theme](docs/screenshots/piece23-comments-capsule-390-light.png)

![Vela Shorts paused with one centered Play badge and a Followed pill on the creator row on a phone in light theme](docs/screenshots/piece23-shorts-paused-390-light.png)

![Vela Edit studio with the trim tool, filmstrip and handles on a phone in light theme](docs/screenshots/piece24-studio-trim-390-light.png)

![Vela Edit studio with the Punch filter selected on a phone in light theme](docs/screenshots/piece24-studio-filter-390-light.png)

![Vela Edit studio at 320 with the trim tool and the full tool rail](docs/screenshots/piece24-studio-320-light.png)

![Vela Edit studio at 320 in dark theme with the Filter tool and strength slider](docs/screenshots/piece24-studio-320-dark.png)

![Vela Edit studio at 1440 in dark theme with the eight filter swatches and the tool rail](docs/screenshots/piece24-studio-1440-dark.png)

![Vela Edit studio on a desktop at 1440 in light theme](docs/screenshots/piece24-studio-1440-light.png)

![Vela Edit studio with the Text tool, draggable overlay and remembered positions on a phone in light theme](docs/screenshots/piece24-studio-text-390-light.png)

![Vela Edit studio with the trim tool in dark theme on a phone](docs/screenshots/piece24-studio-390-dark.png)

![Vela Create post showing "Edited in the studio" with the edit summary before posting](docs/screenshots/piece24-upload-edited-390-light.png)

![Vela Watch playing the published edited clip on a phone in light theme](docs/screenshots/piece24-watch-edited-390-light.png)

![Vela Drafts list with thumbnail, Edited time and Edit button in Your activity](docs/screenshots/piece24-drafts-390-light.png)

![Vela discard sheet with Save edits and go back, Reset to last saved and Leave without saving](docs/screenshots/piece24-studio-discard-390-light.png)

![Vela delete draft confirm sheet](docs/screenshots/piece24-draft-delete-confirm-390-light.png)

![Vela empty drafts state with a Create post button](docs/screenshots/piece24-drafts-empty-390-light.png)

![Vela poll post on Home before voting with two option buttons on a phone in light theme](docs/screenshots/piece24-poll-390-light.png)

![Vela poll post after voting with results and Your vote, in dark theme on a phone](docs/screenshots/piece24-poll-390-dark.png)

![Vela Q&A post with a question box and a stored question in light theme on a phone](docs/screenshots/piece24-qa-390-light.png)

![Vela Create post opened from a comment's Reply with video with the comment quoted at the top](docs/screenshots/piece24-video-reply-390-light.png)

![Vela comment row with the Watch video reply link on a phone in light theme](docs/screenshots/piece24-video-reply-comment-390-light.png)

![Vela Watch duet playing source and own clip side by side with the Duet badge and source link](docs/screenshots/piece24-duet-watch-390-light.png)

![Vela Watch stitch with the source segment label before the own clip](docs/screenshots/piece24-stitch-watch-390-light.png)

![Vela Create post with the Stitch banner and segment start and end fields](docs/screenshots/piece24-stitch-upload-390-light.png)

![Vela Scheduled list with Publish now, Reschedule and Cancel and the local schedule note](docs/screenshots/piece24-scheduled-390-light.png)

![Vela Scheduled empty state in dark theme on a phone](docs/screenshots/piece24-scheduled-empty-390-dark.png)

![Vela story studio with burgundy background, text and poll, countdown, mention and Add yours stickers](docs/screenshots/piece24-story-studio-390-light.png)

![Vela story viewer showing a story with text, poll, countdown, mention and Add yours stickers](docs/screenshots/piece24-story-viewer-390-light.png)

![Vela story viewer after voting in the poll, with Reminder on and percentage results](docs/screenshots/piece24-story-viewer-voted-390-light.png)

![Vela story viewer in dark theme with an Add yours prompt sticker](docs/screenshots/piece24-story-viewer-390-dark.png)

![Vela search typeahead for "cof" showing the #coffee suggestion above the results on a phone in light theme](docs/screenshots/piece25-search-typeahead-390-light.png)

![Vela search for "cofee" with the "Showing results for coffee" line and Search instead for link on a phone in light theme](docs/screenshots/piece25-search-typo-390-light.png)

![Vela search results for coffee with capsule tabs, sort capsule, filter chips and Top results on a phone in light theme](docs/screenshots/piece25-search-top-390-light.png)

![Vela search filters and Most liked sort active in dark theme on a phone](docs/screenshots/piece25-search-filters-390-dark.png)

![Vela People search result with avatar, follower count, Followed button and three recent works on a phone in light theme](docs/screenshots/piece25-search-people-390-light.png)

![Vela Sounds search result with inline preview, Use sound and post counts on a phone in light theme](docs/screenshots/piece25-search-sounds-390-light.png)

![Vela Hashtag search result with a top posts grid and Follow tag on a phone in light theme](docs/screenshots/piece25-search-hashtags-390-light.png)

![Vela search empty state with three topic chips to try on a phone in light theme](docs/screenshots/piece25-search-empty-390-light.png)

![Vela Explore masonry grid with topic chips and mixed posts, videos and shorts on a phone in light theme](docs/screenshots/piece25-explore-390-light.png)

![Vela Explore at 320 in dark theme with the chip row and three columns](docs/screenshots/piece25-explore-320-dark.png)

![Vela Explore at 1440 in dark theme with five masonry columns](docs/screenshots/piece25-explore-1440-dark.png)

![Vela Trending This week board with hashtags, rank badges and why lines on a phone in light theme](docs/screenshots/piece25-trending-390-light.png)

![Vela Trending Rising board with view change lines in dark theme on a phone](docs/screenshots/piece25-trending-rising-390-dark.png)

![Vela Trending Today board at 768 in light theme](docs/screenshots/piece25-trending-768-light-today.png)

![Vela Home with the Trending now strip of six tags under the mood row on a phone in light theme](docs/screenshots/piece25-home-strip-390-light.png)

![Vela Home You might like block after the 12th card with three cards and Not for me in dark theme on a phone](docs/screenshots/piece25-home-youmightlike-390-dark.png)

![Vela Shelf with a saved post thumbnail showing the compact Media missing panel](docs/screenshots/piece25-missing-shelf-390.png)

![Vela search result with the compact Media missing panel in the thumbnail](docs/screenshots/piece25-missing-search-390.png)

![Vela profile grid with the compact Media missing panel in a thumbnail](docs/screenshots/piece25-missing-profile-390.png)

## Live app

https://sorryimbusybro.github.io/vela/

The site is built and deployed from `main` by GitHub Actions to GitHub Pages. Home, Shorts, Watch, profiles, search, the library, inbox and settings run on the bundled demo data and media. Uploads, drafts, shelves, chats, message requests, follows, profile edits, settings and recent searches are saved in this browser only. Uploaded files are stored in IndexedDB and are not sent anywhere. Trim sets the range that Watch plays, and a clip with no trim plays in full. The polish pass (piece 12), piece 13 (playlists, stories, time budget, moods, PWA install and offline checks), piece 14 (UI and UX quality pass: auto-hide header, quiet moods, sound disc, card order, Messages screen) piece 15 (Instagram style chat screen: composer, bubbles, reactions, rich cards, voice notes, requests), piece 17 (header scroll second pass), piece 18 (header scroll third pass: top bar always stuck, Home tabs scroll with the feed, scroll hide system removed), piece 19 (cross-post one upload, comments on uploads, trim playback in Watch, catch-up, JSON data export, phone-only install strip) piece 20 (script Vela wordmark, two real header icons, YouTube-style Watch page) piece 21 (audit, real For You ranking, "Why am I seeing this?", For You / Following switch that is remembered, Not interested with a reason, Feed settings with muted topics, hidden words and restart, watch history page with pause and clear, honest streak, recap, memories, badges and quiet hours), piece 22 (performance pass: route-level code splitting, lazy player, story viewer, comment sheet and media picker, two preloaded fonts, lighter service worker, paint before IndexedDB) piece 23 (feedback pass: Mix / Posts / Videos / Shorts header with a Following capsule, YouTube capsule action row on Watch, Follow wording, landscape fullscreen, comments capsule without keyboard pop, Follow on Shorts, one-glyph pause, light JPG recompress) and piece 24 (creation studio: browser editor with trim, speed, filters, text overlays, cover and sound, publish of the encoded edit, drafts, schedule, poll, Q&A, video reply, duet, stitch and story tools) are done. Still open: a real phone check by Gen Z of the plain scrolling feel, the header bubble and badge, the upload shape chips and trim handles, the Watch action pill row and comment composer over the soft keyboard, hold 2x on Shorts, chat double tap and long press, voice note recording, the iOS install bar, the Add to Home Screen steps on an iPhone, and the new feed sheets and quiet hours time picker. The optional back end comes next, as its own piece (piece 29) and only after Gen Z's input.

![Vela Home after the compact pass, 390 light](docs/screenshots/piece27-after-home-390-light.png)

![Vela Home after the compact pass, 1440 dark](docs/screenshots/piece27-after-home-1440-dark.png)

![Vela Shorts after the compact pass, 390 light](docs/screenshots/piece27-after-shorts-390-light.png)

![Vela comments sheet on pure black, 390 dark](docs/screenshots/piece27-after-sheet-comments-watch-390-dark.png)

![Vela You might like before the add-on, 390 light](docs/screenshots/piece27-before-youmightlike-390-light.png)

![Vela You might like after the add-on, 390 light](docs/screenshots/piece27-after-youmightlike-390-light.png)

![Vela communities list, 390 light](docs/screenshots/piece28-communities-390-light.png)

![Vela community feed with rules card, 390 light](docs/screenshots/piece28-community-390-light.png)

![Vela community page, 1440 dark](docs/screenshots/piece28-community-1440-dark.png)

![Vela community settings, 390 light](docs/screenshots/piece28-community-settings-390-light.png)

![Vela new community step 1, 390 light](docs/screenshots/piece28-community-new-390-light.png)

![Vela suggested communities in Search, 390 light](docs/screenshots/piece28-search-suggested-390-light.png)

![Vela Home shelf after piece 29, 390 light](docs/screenshots/piece29-home-shelf-phone-light.png)

![Vela Home shelf three-dot menu, 390 light](docs/screenshots/piece29-home-shelf-menu-phone-light.png)

![Vela Search results with chip row and filter icon, 390 light](docs/screenshots/piece29-search-results-phone-light.png)

![Vela Search start with name-only community rows, 390 light](docs/screenshots/piece29-search-start-phone-light.png)

![Vela Search sort and filter sheet, 390 light](docs/screenshots/piece29-search-sheet-phone-light.png)

![Vela Comments sheet with 15px comments, 390 light](docs/screenshots/piece29-comments-phone-light.png)

![Vela Communities list, 390 light](docs/screenshots/piece29-communities-phone-light.png)

![Vela Home sheet and mobile feed, 1440 dark](docs/screenshots/piece29-home-desktop-dark.png)

![Vela Studio dashboard on a phone, 390 light](docs/screenshots/piece30-dashboard-phone-light.png)

![Vela Studio dashboard on desktop with KPIs, chart, heatmap and top content, 1440 light](docs/screenshots/piece30-dashboard-desktop-light.png)

![Vela Studio dashboard on desktop, 1440 dark](docs/screenshots/piece30-dashboard-desktop-dark.png)

![Vela Studio gated cards with 30 views, 390 light](docs/screenshots/piece30-gated-phone-light.png)

![Vela Studio empty state, 390 light](docs/screenshots/piece30-empty-phone-light.png)

![Vela Channels list on a phone, 390 light](docs/screenshots/piece31-channels-390-light.png)

![Vela Channels list on a phone, 390 dark](docs/screenshots/piece31-channels-390-dark.png)

![Vela Channels list on desktop, 1440 light](docs/screenshots/piece31-channels-1440-light.png)

![Vela Maya channel as a member on a phone, 390 light](docs/screenshots/piece31-channel-maya-390-light.png)

![Vela Maya channel as a member on a phone, 390 dark](docs/screenshots/piece31-channel-maya-390-dark.png)

![Vela channel on a small phone, 320 light](docs/screenshots/piece31-channel-maya-320-light.png)

![Vela own channel with creator panel and composer on a phone, 390 light](docs/screenshots/piece31-channel-owner-390-light.png)

![Vela own channel with creator panel and composer on desktop, 1440 dark](docs/screenshots/piece31-channel-owner-1440-dark.png)

![Vela Inbox Messages with the Channels row on a phone, 390 light](docs/screenshots/piece31-inbox-messages-390-light.png)

![Vela Inbox Activity with channel post rows, 390 light](docs/screenshots/piece31-inbox-activity-390-light.png)

![Vela Studio with Your channel, 390 light](docs/screenshots/piece31-studio-390-light.png)

![Vela Studio top content table after sorting by title, 1440 light](docs/screenshots/piece30-top-content-desktop-light.png)

![Vela Studio heatmap close up, 1440 light](docs/screenshots/piece30-heatmap-desktop-light.png)

![Vela Studio range pills on a phone, 390 light](docs/screenshots/piece30-range-pills-phone-light.png)

![Vela Studio Lifetime range on a phone, 390 light](docs/screenshots/piece30-lifetime-phone-light.png)

![Vela Studio after a corrupt analytics key, empty state, 390 light](docs/screenshots/piece30-corrupt-key-phone-light.png)

![Vela Settings Data with Clear analytics data, 1440 light](docs/screenshots/piece30-settings-data-desktop-light.png)

![Vela Settings clear analytics confirm, 1440 light](docs/screenshots/piece30-clear-analytics-confirm-desktop-light.png)
