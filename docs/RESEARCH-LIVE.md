# Live research notes, piece 12 (polish pass)

Date: 2026-12-23. Goal: see how the big apps really do comments, post actions, view counts,
notifications and composers, then build to that instead of a generic pattern.

## What was opened directly

The cloud browser opened each site signed out at 390 px wide, then again at desktop width.

| Site | What loaded signed out | What was readable |
| --- | --- | --- |
| YouTube | Watch page loaded, comments area visible in the page flow (not behind a login wall). | `Comments · Sort by · Add a comment...`; each comment: avatar, `@handle`, age, text, like count, `Reply`, `N replies`. A pinned comment sits at the top. Search input at desktop: `border: 0`, `outline: none`, `box-shadow: none`, transparent background before and after focus: the only focus cue is the caret. |
| TikTok | Explore feed loaded signed out; a log-in prompt covers some actions. | For You / Explore rail, feed cards with view counts, a comment button. Comment thread details were confirmed from product teardown notes below. |
| X | Redirected to the onboarding wall (`Continue with phone / Google / Apple`). | Login-only. Post action order and wording taken from X Help Center and icon guides below. |
| Reddit | Blocked by network security for this network. | Not readable on this machine. Thread behaviour taken from Reddit Help and public UX write-ups below. |
| Instagram | Login page only. | Login-only. Comment and DM behaviour taken from Instagram Help Center below. |

Honest note: X, Reddit and Instagram are login/network gated from here, so their notes come from
their own help pages and product teardown write-ups, not from a live click-through. TikTok was seen on
explore only; the comment panel notes come from teardown write-ups and TikTok's help pages.

## YouTube (live + help pages)

- Comments sit in normal page flow on desktop; on phone they live in a sheet opened by a tap.
- Header row: `Comments` then a count, and a `Sort by` control with **Top comments** and **Newest first**.
- Composer: single line under a hairline "Add a comment…". No boxed input, no focus ring; caret only.
- One comment = avatar (left, 32–40 px), name + time in small grey, text 14/20, then a row of actions:
  like (thumb/heart) with a count, Reply, and a `⋯` menu with Reply / Report / Edit / Delete (own).
- Replies are threaded under the root, indented by one avatar width. Long threads stay collapsed:
  `N replies` with a chevron expands, and the expanded state has `Hide replies`.
- Pinned comment: top of the list, labelled with a pin glyph and "Pinned by <channel>". Only one pin per thread.
- A shared comment link highlights that comment and its thread (our version: `?comments=1&comment=<id>`
  opens the sheet, expands the thread and marks the comment).
- Own comments can be edited for a short window and deleted; both live in the `⋯` menu, not inline.
- Heart/like on a comment updates the count immediately and fills the icon; no modal.
- Helpers: YouTube Help "View, organize, or delete comments" (sort, highlighted comment link, edit/delete) and
  "Post & interact with comments" (pin wording: "Pinned by").

## TikTok (live explore + teardown notes)

- Replies are one level deep. Tapping "Reply" under a comment puts the other handle at the top of the input
  ("Replying to @name"). Replies to a reply land in the same flat list, prefixed with the @handle.
- Root comments fold their replies behind `View N replies`; the thread loads/expands in place.
- Each comment row: avatar left, `@handle` + time small grey, text 15 px, then `Reply` (weight 600) and time.
- Heart sits on the right column with the count under it; filled red when liked. "Liked by creator" avatar badge
  sits beside the heart when the video creator liked it.
- A `Creator` pill sits next to the author name on the creator's own comments; `Pinned` label sits above.
- Composer sits at the bottom of the panel with `@` mention and emoji buttons on the right, send on the right.
- Char cap is 150 on comments, larger on replies; the counter only shows near the limit.
- Long press on a comment opens a flat action sheet: Reply, Copy, Pin (own posts), Delete (own), Report.
- Sources: TikTok Help Center comments pages; tik.ninja "How TikTok comment replies and threads work";
  gencomment "Anatomy of a TikTok comment" (sizes, 52 px indent, 13 px meta).

## X (login wall; help pages + icon guides)

- Post action row order, left to right: **Reply** (bubble, count) · **Repost** (two arrows, count; tap opens
  Repost / Quote) · **Like** (heart, turns red, count) · **Views** (bar chart, count) · **Bookmark** · **Share**.
- On a post detail, the view count sits next to the date line ("N Views"); action counts are visible there.
- Reply threads: replies sit under the post; a sort picker between post and replies reads "Most relevant" and
  switches to "Most recent" / "Most liked". A reply to a reply shows a small "Replying to @name" line above it.
- Reply composer: "Post your reply" placeholder, Enter posts, Shift+Enter newline; character ring at the end.
- Share menu rows: Copy link, Send via Direct Message, Bookmark, Share via…
- Long-press/right-click on a post gives Copy text / Copy link.
- Sources: X Help "About conversations on X"; about.x.com display requirements; techpp icon guide; xautopilot sort-replies guide.

## Reddit (network blocked; Reddit Help + UX write-ups)

- Comments are a tree; each level indents, and the vertical thread line on the left collapses/expands the
  subtree with one tap. Collapsed state shows a `[+]` count.
- Sort control sits at the top: Best / Top / New / Old (public API: confidence, top, new, old, qa).
- Actions per comment: upvote/downvote or like count, Reply, Share, Award, `⋯` (Save, Report, Edit, Delete).
- Deleted comments leave the tree count intact for visible ones; empty states are plain text.
- Sources: Reddit Help "What filters and sorts are available"; openhandle API notes; iDevie Reddit collapse thread.

## Instagram (login page; Help Center + teardown notes)

- Comments: heart on the right of each comment, count under the text; tap count → "Liked by" list. Double-tap
  or double-click a comment likes it. Replying adds the @handle and groups the reply under the root.
- `View replies` expands threads; replies collapse by default.
- Comment sheet header: `Comments` centred with a count, hairline divider, composer fixed at the bottom with
  avatar + placeholder "Add a comment…", emoji and `Post` on the right.
- Post cards: heart, comment, share/send, bookmark on the right; double tap media = like burst on the spot;
  counts update optimistically everywhere the post appears.
- DM patterns: typing dots in a bubble, single tick = sent/delivered, double accent tick = read, "New" divider
  above the first unread message, long press on a bubble opens a small menu (Reply, Copy, Delete) and shows
  a quoted reply preview above the composer.
- Sources: Instagram Help "Like a comment", "Reply to a comment", blog "Introducing comment threads".

## Chat and notification conventions (cross-app)

- iMessage / WhatsApp / Instagram: bubbles group by day; own bubbles right; single check = delivered, double
  check = read; a "New" line separates unread history; reply preview is a small quoted block with a left rule
  and the handle; swipe right or long press starts a reply.
- Notifications (Instagram / TikTok activity): day groups (`Today`, `Yesterday`, earlier date), grouped rows
  like "Maya and Ava liked your post" with stacked avatars, unread dot per row, an explicit "Mark all as read"
  control, and a separate tab for follows. Badge = unread activity + unread messages + pending requests.

## Build rules taken from this

1. **Inputs**: flat surface, hairline border, caret in accent colour, zero outline/shadow/border-colour change
   on focus, tap or hover. Keyboard focus rings stay on buttons and links only. One rule in `index.css`, plus
   removal of every `focus:border-*`, `focus:bg-*`, `focus-visible:outline-*` on inputs and textareas.
2. **Comments sheet**: header `Comments` + count + `Top / Newest` segmented text toggle; loading skeletons on
   open; error line with Retry; pinned comment on top with pin glyph + "Pinned by @author"; root comment rows
   with avatar, name, @handle, time, `Pinned` label; `Liked by @x and N others` line; actions = heart (pop
   animation) + Reply + `⋯`; replies one level deep behind `View N replies`; reply chip `Replying to @name`
   above the composer; `@` autocomplete with avatars; emoji strip; counter near the limit; Enter sends on
   desktop, Shift+Enter newline; optimistic pending row with rollback + Retry when offline; no double posts.
3. **Comment menu** (flat sheet rows): Copy, Share (copy anchored link), Pin / Unpin, Edit (own, 15 min window),
   Delete (own), Report. Long press or right click copies text directly.
4. **Post cards**: action row = Like (heart burst on double tap) · Comment · Repost · Share · Save, with counts
   synced from selectors; views line under the caption; share sheet rows = Copy link, Send in chat, Save,
   Repost, Quote; quote opens a small composer and posts a local quote card (`sourceItemId`).
5. **Chat**: textarea composer (Enter sends, Shift+Enter newline), typing dots after send, single tick =
   Delivered, double accent tick = Read, "New" unread divider, swipe right / long press = reply with quoted
   preview, message menu (Reply, Copy, Delete own), emoji strip. No glow on the composer.
6. **Activity**: day groups; likes on the same post in one day fold into one grouped row with stacked avatars
   and a combined read state; explicit `Mark all read`; badges stay from `getInboxCounts`.

## Piece 13 research: time budget and install

Opened the help pages of Instagram and YouTube, and checked how iPhone Safari installs a web app.

- **Instagram, daily limit** (help.instagram.com/2049425491975359 and help.instagram.com/195902884574087):
  "Time management" holds "Daily limit" with a switch, a "Time spent today" line and a reminder banner.
  The limit choices are 15 min, 30 min, 45 min, 1 hour and 2 hours. Instagram warns when 5 minutes remain,
  and when the limit is hit it shows a calm screen with "Take a break" plus the option to add more time.
  It also shows the average time over the last 7 days.
- **YouTube, time watched** (support.google.com/youtube/answer/9012667 and answer/9012523):
  "Time watched" in the profile menu shows today and the past 7 days with a daily average.
  "Take a break" has a "Remind me to take a break" switch with a frequency, and the prompt says
  "Take a break" with a "Dismiss" button. No lecture text.
- **iOS Safari install** (Apple Support, "Add a website to your Home Screen"):
  there is no install event on iPhone. Steps: tap the Share button in Safari, scroll down, tap
  "Add to Home Screen", then tap "Add". Chrome on iPhone cannot add to the Home Screen; it offers Safari.

### Build rules taken from this

1. **Wording:** "Time budget", "Time spent today", "Daily limit", "Past 7 days", "Take a break",
   "Watch 5 more minutes", "Reset today". Limit slider goes 5 min to 2 hours in 5 minute steps with
   marks at 5 min, 30 min, 1 hour and 2 hours. Warn at 5 minutes left or less.
2. **Soft block:** at the limit, Shorts and Watch show "You have reached your daily limit" with
   "Take a break" and "Watch 5 more minutes". The rest of the app is never blocked.
3. **Tracking:** count only real seconds while a video or Short is actually playing and the tab is visible.
   Store sessions per local day, so the 7 day chart is real data. Reset today clears only today.
4. **Install:** Android Chrome and desktop use the browser install prompt. iPhone and iPad show
   "Add Vela to your Home Screen" with a "How" button that opens the Share > Add to Home Screen > Add steps.

## Piece 14 research: what the big apps get right and wrong

This pass looked at how X, Instagram, YouTube, Reddit and TikTok handle chrome, chips, music and messages,
and at what people criticise in each app. The help pages of the big apps describe what controls do, but they
do not publish scroll thresholds or exact pixel sizes, so the rules below are design choices for Vela, not
copies of hidden code.

### Patterns that work

- **Hide the bar while reading, show it on scroll up.** X, Instagram and TikTok all keep the timeline tabs
  near the top, and reading apps hide the chrome while the page moves down. The common implementation is a
  direction check with a small dead zone, moving the bar with a transform so the page height never changes
  (see the collapsible header notes at dev.to/scanner/why-collapsible-tab-headers-jump-in-react-native-and-how-to-fix-it-5d4f).
  Vela: hide after 24px of downward travel, show after 10px up, always show in the top 96px, move with a
  200ms transform, and reset on every route change. Keyboard focus inside the bar brings it back.
- **Tabs first, filters second.** Material 3 puts secondary tabs under primary tabs and treats chips as a
  filter, not navigation (m3.material.io/components/tabs/guidelines, m3.material.io/components/chips/guidelines).
  YouTube keeps topics as a chip row under the top bar (support.google.com/youtube/answer/6342839).
  Vela: Mix, Posts, Videos and Subscribed stay as the bold tab row with the small accent underline. Moods
  became a quiet second row of text and a 14px icon, with the active mood in the accent colour and no boxes.
- **Why the old chips looked made by a machine.** Designers criticise generated interfaces for repeating
  pills everywhere, nested rounded boxes, gradients and glow, heavy outlines, and weak hierarchy
  (nngroup.com/articles/ai-prototyping, nngroup.com/articles/visual-hierarchy-ux-definition). Vela removed the
  boxed mood chips, the boxed tags under captions, and the cramped meta line under the sound row.
- **Sound like a music app.** TikTok puts the record near the lower right and the track line along the bottom;
  Instagram Reels makes the track name open the audio page (help.instagram.com/637936641677566,
  help.instagram.com/329208821595430). A small now-playing disc is about 40px and turns every 6 to 9 seconds
  while playing, pausing in place (remix-run/remix demo record-store now-playing-bar).
  Vela: a 36px disc with the cover art, one turn in 9 seconds, a tiny play or pause badge, track and artist
  on two lines, and the view count on the right. The disc pauses in place and stops under reduced motion.
- **Instagram DM inbox.** Meta's Direct pages and help pages show the inbox shape people know: Notes above the
  list, a search field, a Messages title with Requests, and rows with avatar, online dot, name, last text or
  "Active now", a time and a camera shortcut (about.instagram.com/features/direct,
  help.instagram.com/880279729597274, help.instagram.com/1082319066258843).
  Vela reuses its own conversations, requests and stories: story captions become the note bubbles, and the
  camera shortcut opens the chat with the composer focused. No second messaging system was added.

### What people criticise in each app, and what Vela did

- **X:** the feed opens on For You, and Following does not stick or stay chronological; the desktop layout has
  a lot of empty space; new features are hard to find
  (reddit.com/r/Twitter/comments/1pot546, reddit.com/r/Twitter/comments/1redns0,
  neogaf.com/threads/x-twitter-has-become-completely-useless-recently-defaults-to-for-you-instead-of-following-tab.1691424,
  techau.com.au/x-has-a-new-layout-lets-talk-about-it).
  Vela: the tab and mood live in the URL, so a reload or back keeps them. Subscribed is reverse chronological
  with day groups. The Messages entry is a bubble with a count in the Home header. One real gap was found and
  fixed: the store had a Not interested list and the ranker used it, but no button ever called it. Post and
  clip menus now have Not interested, and the item moves to the end of every Home tab and stays hidden on this
  device. The post menu also has Copy link.
- **Instagram:** ads and suggested posts crowd out people you follow, and a search test that turned results
  into a one-post-at-a-time feed was badly received; DMs and sharing with friends are what people value most
  (reddit.com/r/Instagram/comments/1l7kfq8, reddit.com/r/Instagram/comments/1lbzaci,
  reddit.com/r/Instagram/comments/1n91g2a, instagram.com/reel/DR2JkdtEYrV).
  Vela: no ads and no suggested cards between posts. Messages is one tap from the Home header, with a clear
  unread count, and the list follows the inbox shape from the reference screenshot. Search keeps a scannable
  result list with group tabs.
- **YouTube:** Shorts can start playing loudly without being chosen, overlays cover too much of a Short, and the
  new player controls are called cluttered; threaded comment replies are praised
  (reddit.com/r/youtube/comments/1j4uqn6, reddit.com/r/youtube/comments/1pnrzn0,
  androidauthority.com/poll-result-youtube-video-player-ui-3548752).
  Vela: Shorts start muted in this browser and remember the mute choice. The top chrome fades away after
  3 seconds of play, so only the action rail, caption, sound disc and scrub bar sit on the video. The scrub
  bar is always there and owns its touches, so seeking never swipes to the next clip.
- **Reddit:** sudden navigation changes, huge search bars and larger ads made the feed harder to reach, and
  media that grows while scrolling feels jumpy (reddit.com/r/help/comments/1mr28ev,
  reddit.com/r/help/comments/1l1fjwu). Vela: the bottom bar and side rail keep the same five places. The Home
  header never changes height; it only slides out of the way and returns.
- **TikTok:** buttons keep piling onto the video canvas (large Not interested and Follow prompts), ads and
  shopping tags interrupt viewing, and some users lost the scrub bar (reddit.com/r/TikTok/comments/1p6ciip,
  reddit.com/r/TikTok/comments/1psahcn, reddit.com/r/TikTok/comments/1qnr7t7).
  Vela: the Shorts canvas keeps one action rail and no ads or shopping. Not interested lives inside the options
  menu on feed cards, not as a large button on the video.

### Build rules taken from this

1. **Home header:** top bar and the tab and mood rows move as one unit. Hide on scroll down, show on scroll up,
   always show near the top, and never change page height. No motion under reduced motion.
2. **Mood row:** quiet text with a small icon. Active mood in the accent colour. No box, border, gradient or glow.
3. **Sound:** rotating cover disc (paused angle kept), two lines of text, view count at the right, tap disc to
   play or pause, tap text for the sound page. Same disc on the sound page.
4. **Card order on every card:** header, caption or title, mood tags, media, action row, sound row with views.
5. **Messages:** inbox shape from the reference, built on the existing chats, requests and stories.
6. **Not interested:** real button on posts and clips, honoured by every Home tab, kept on this device.

## Piece 15: Instagram DMs (chat screen)

Opened in December 2026: Instagram's help centre pages and newsroom posts about Direct, signed out. No personal account was used.

### What Meta's own pages confirm

- Chat themes change the bubble colours and background of a chat (help.instagram.com/918640712797462, about.instagram.com/blog/announcements/new-instagram-dm-update-2025).
- Long press on a message offers Reply, Forward and reactions; message pinning arrived in 2025 (help.instagram.com/561290520611666, about.instagram.com/features/direct).
- Voice messages can be sent in a chat and can be transcribed (help.instagram.com/1164377657035425).
- The typing line and activity status follow the Activity Status setting; when it is off, people do not see when you are active or typing (help.instagram.com/906123729538696, help.instagram.com/136585180482293).
- Voice and video calls sit behind the phone and video icons at the top right of a chat (help.instagram.com/805014243174268).
- Shared posts and Reels show as content in the chat, and message requests from people you do not follow sit in their own view (about.instagram.com/features/direct, help.instagram.com/585369912141614).
- Activity status, read receipts and message requests each have their own help page (help.instagram.com/155540431448273).

### What no Meta page states, and what Vela chose

- Exact bubble radii and colour values. Vela uses 22px radius, a 6px tail corner on the last bubble of a group, burgundy `accent-fill` for your bubbles and `surface-2` grey for theirs, with the same tokens in light and dark.
- The gap that splits a group of messages. Vela groups the same sender within 5 minutes.
- Heart badge placement and the double tap to like gesture as a universal rule. Vela puts a small reaction bubble on the message edge and keeps a heart pop on double tap or double click, since taps cannot be tested on a phone here.
- The exact order of composer icons. Vela uses emoji, pill input with a photo, sticker and GIF button inside, then mic when empty or a burgundy send arrow when there is text.
- Voice bubble styling. Vela shows a play button, a progress bar and the full duration, and labels the total time from the real audio metadata.

### Build rules taken from this

1. No glow or focus ring on the composer input; one row, one line placeholder, clear burgundy send arrow when text exists.
2. Your bubbles right in burgundy, theirs left in grey; group same sender rows; avatar once, time and ticks under the last bubble only.
3. Long press or right click gives React, Reply, Copy, Forward and Delete; double tap likes; reactions sit on the message.
4. Shared posts open as a rich card that goes to the item; stickers, GIFs, photos and voice notes each have their own bubble.
5. Calls are honest: the phone and video buttons open a sheet that says calls are not in Vela yet.
6. Respect the Activity Status setting for the green dot and the typing line.

Sources: help.instagram.com/918640712797462, help.instagram.com/561290520611666, help.instagram.com/805014243174268, help.instagram.com/136585180482293, help.instagram.com/906123729538696, help.instagram.com/1164377657035425, help.instagram.com/155540431448273, help.instagram.com/585369912141614, about.instagram.com/features/direct, about.instagram.com/blog/announcements/new-instagram-dm-update-2025.

## Piece 19: Cross-post, upload comments, trim playback, catch-up, export and install strip

Opened in December 2026: Instagram, X and YouTube help pages and newsroom posts, signed out. No personal account was used.

### What the real apps do

- **One upload, more than one place.** On Instagram a reel is one upload with one caption and one cover; the share screen has a Share to Feed toggle so the same reel also appears in the main grid alongside photos and carousels (about.instagram.com/blog/tips-and-tricks/how-to-make-instagram-reels). YouTube Studio can cut a segment out of a long video and publish it as a Short from the same Studio flow (support.google.com/youtube/answer/15824265).
- **Trim without losing the post.** YouTube Studio trims the start or end of a video in place; the URL, view count and comments stay the same (support.google.com/youtube/answer/9057455). YouTube Clips pick a start and an end on the player with a slider, 5 to 60 seconds (support.google.com/youtube/answer/10332730).
- **Comments on your own posts.** YouTube and Instagram let the author edit or delete their own comment and reply one level deep; the count next to the comment button is the thread count. TikTok comments use the same one-level reply model with a heart to like.
- **Export your data.** Instagram exports posts, likes, comments, messages and settings as machine readable JSON or HTML from Accounts Center (help.instagram.com/181231772500920, help.instagram.com/6947552812036899). X sends an archive of the account history for download (help.x.com/en/managing-your-account/how-to-download-your-x-archive). YouTube data goes through Google Takeout. In each case the user gets one real file, named and dated, and the app says when it is ready.
- **Catch-up.** YouTube subscriptions group new uploads by day and show a watched marker; nothing in the public YouTube help centre filters "unwatched only", so a short queue of unseen uploads from people you follow is Vela's own simple version of catch-up.
- **Install strip.** Chrome, Edge and Android Chrome show their own install prompt from the address bar. A permanent in-flow banner does not exist on their desktop sites, so a 44px strip between the top bar and the page tabs is a Vela problem, not a pattern to copy.

### Build rules taken from this

1. One upload is one item: one id, one caption, one thread. The shape chips pick where it shows (Post, Short, Video); each feed and profile tab filters by shape, so nothing is duplicated and no count doubles.
2. Comments read and write one thread keyed by the item's thread id, for seeds and uploads alike. Edit and delete only on your own comment, one level of replies, count from one selector.
3. Watch plays the trimmed range when a clip has one: starts at trim in, stops at trim out, readout and scrub bar use the trimmed length; a clip with no trim plays from 0 to its end as before.
4. Catch-up groups unseen uploads from followed people by real dates, clears a row when it is opened, and its count is part of the Inbox badge, so badge = Activity + Catch-up + Messages.
5. Export is local and real: one JSON file named vela-data-YYYY-MM-DD.json, built in the browser, with profile, settings, likes, saves, follows, comments, uploads, chats, watch history, playlists, shelves and drafts; a short list of what is inside; a success line with file name and size.
6. The install strip is for phones only. It is hidden from 768px up, so the install prompt never sits in the page flow and the tabs always sit right under the top bar.

Sources: about.instagram.com/blog/tips-and-tricks/how-to-make-instagram-reels, support.google.com/youtube/answer/15824265, support.google.com/youtube/answer/10332730, support.google.com/youtube/answer/9057455, help.instagram.com/181231772500920, help.instagram.com/6947552812036899, help.x.com/en/managing-your-account/how-to-download-your-x-archive.

## Piece 20: Header wordmark, header icons and Watch page

Gen Z sent two reference screens: the Instagram top bar and the YouTube phone watch screen. The notes below come from the live apps, the Instagram brand pages and the YouTube help pages, opened signed out.

- **Instagram wordmark.** Instagram sets its name in the top bar as a script logotype in the accent black, on the same line as the header icons, with no app mark beside it. The old wordmark came from a commercial script (Billabong) and was redrawn by hand in 2013; the 2026 refresh (about.instagram.com/brand/type, meta.com/design-at-meta/blog/the-new-instagram-brand-identity) keeps a connected script look with a few squared letters. No free font reproduces it, so the closest open option is an upright, condensed, connected script.
- **Grand Hotel vs Yellowtail.** Both suggestions were set at 26px on a header row and compared. Grand Hotel (Astigmatic, 2012) is upright and condensed with joined letters, close to the shape of the Instagram script. Yellowtail (Astigmatic) is a slanted flat brush script with looser letterforms, and the copy in Google Fonts is under Apache 2.0. Grand Hotel is SIL OFL 1.1 and is the first pick, so it is the one in the app. Font file and licence: github.com/google/fonts/tree/main/ofl/grandhotel.
- **Header icons.** Instagram keeps only two icons in the main top bar: search and messages. The messages icon is a round bubble with a soft tail; the unread number is a small accent badge on the icon corner (capped at 99+). TikTok and YouTube phone bars also keep the count small and on the icon, never as a wide pill. Vela draws both icons on one 24px grid, 1.8px stroke, round caps, on 44px tap targets, with the Messenger style bubble and no bolt inside.
- **YouTube phone watch screen.** The layout order from the live app and YouTube's help and design notes: 16:9 player full width at the top; title (20px, up to two or three lines); one small meta line with likes, views and age; channel row with 40px avatar, channel name, subscriber count and a Subscribe pill (filled when subscribed, a bell beside it); one joined action pill group (Like and Dislike, Share, Save or Download, Remix, "..."); a comments preview card with the count, an avatar and "Comment…" row that opens the composer and the top comments; then Up next rows with thumbnail, duration chip, two-line title, channel and views, with an autoplay switch and a queue line. On desktop the player and info stay on the left and Up next moves to the right column of about 400px. Sources: brands.nickharty.com/designs/youtube/DESIGN.md, github.com/Meliwat/awesome-ios-design-md (YouTube design notes), 9to5google.com/2025/10/14/youtube-video-player-redesign-more, support.google.com/youtube/answer/3008060.
- **Trim stays.** YouTube's "play a section" sets a start and end on the player and plays only that range; Vela's upload trim already does this, so the new layout keeps the same player and the trim readout.

### Build rules taken from this

1. The header is the wordmark plus two icons. No app mark in the bar, no desktop search field, no upload button, no bell, no avatar in the bar. Upload stays reachable from the bottom bar on phones and the side rail on desktop.
2. The wordmark is real text in Grand Hotel, self-hosted with its OFL file, `font-display: swap` and a serif fallback. It takes the accent token so it is burgundy in light and the lighter accent in dark, and it shares the icons' centre line.
3. The chat bubble is a round bubble with a soft tail and nothing inside. Counts sit in a burgundy badge (white text, `99+` cap); a dot when numbers are hidden.
4. Watch follows the YouTube order: player, title, one meta line with "more", channel row, joined action group, comments card, Up next. Everything past the player stacks under the video on phones and splits into two columns from 1024px, with Up next at 396px on the right at 1440.
5. Every row in the "..." menu and every pill does something real: Like and Dislike are stored and cancel each other, Share shows the repost count and opens the share sheet, Save opens shelves, Remix opens Create with the sound chosen, Not interested toggles.

Sources: about.instagram.com/brand/type, meta.com/design-at-meta/blog/the-new-instagram-brand-identity, fonts.google.com/specimen/Grand+Hotel/about, fonts.google.com/specimen/Yellowtail/about, github.com/google/fonts/tree/main/ofl/grandhotel, brands.nickharty.com/designs/youtube/DESIGN.md, 9to5google.com/2025/10/14/youtube-video-player-redesign-more, support.google.com/youtube/answer/3008060.
