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
