# Vela audit, piece 21

This is the audit behind piece 21. It covers the live apps, the review complaints from 2025 and 2026, the gaps found in Vela, and what each finding led to. Everything here was checked against the code in this repository on 26 December 2026.

---

## 1. What we looked at

Live apps and their help pages:

- **Instagram:** "Your algorithm" (tune topics to see more or less, and a "Why you are seeing this" line), "Reset your suggested content", and "Tune your algorithm". Sources: CNN, 22 October 2026, "Taking back the algorithm"; Instagram Help Center, `help.instagram.com/1941193210111174` and `help.instagram.com/556617736965724`.
- **TikTok:** "Why this post", "Not interested", "Manage topics" (dial a topic up or down), "Smart keyword filters" (up to 200 words), "Refresh your For You feed". Sources: TikTok Newsroom, 3 June 2025, "TikTok's new features to help you Control your scroll"; `support.tiktok.com/.../refresh-your-for-you-feed`.
- **YouTube:** watch history pause, clear and restart; "Not interested" then "Tell us why" (already watched, don't like, don't recommend channel). Sources: `support.google.com/youtube/answer/95725` and `answer/6342839`.
- **X:** For You and Following tabs, and "Not interested in this post or topic". Source: `help.x.com/en/rules-and-policies/recommendations`.

App store review complaints and studies:

- **Reddit, "For You" forced as the default.** A review of US Google Play reviews found 251 negative reviews in three waves in 2026 (June, early September, and from 30 September). Reviewers said the app opened on For You, no way to set Following as the default, and the home setting that kept recommendations out was gone or did nothing. The workaround was to tap Following every time the app opened. Source: Unstar, 13 October 2026.
- **TikTok, "not interested" works but fades.** A Northeastern University study found "not interested" cut unwanted content by about 84%, while skipping only cut it by about 48%. The effect faded over time unless the user gave the same feedback again, and the button was hard to find. Source: Ars Technica, 8 July 2026, on the ICWSM paper.
- **Snapchat, notifications won't turn off.** Of 1,672 detailed negative Google Play reviews, 152 said every notification was off except messages and alerts still arrived. Source: Unstar, 4 September 2026.
- **Hiding suggested posts is often paid or leaks.** Of 1,355 App Store reviews of Reels and Shorts blockers, 10.9% of low ratings said hiding suggested posts needed a payment, and 8.8% said items still slipped through. Source: dev.to analysis, 2026.
- **What UK users complain about.** In 1 and 2 star UK reviews across 15 apps, the latest update or redesign was the top complaint (15%). Too many ads was 12%, bugs 11%, and the feed or algorithm 7%. Source: Optimate research, 21 December 2026.
- **TikTok complaint threads** (Reddit, July 2026) repeat three things: "not interested" does not seem to stick, the feed is full of content I never asked for, and there is no clear way back to a normal feed.

What this led to: the feed controls in this piece are built to answer those exact complaints. The switch is visible on Home, never hidden, and it is remembered. Feedback asks one plain question and then really changes the order. Settings lists every feed control in one place. Nothing that hides content asks for money.

---

## 2. UX gaps

| Finding | What it led to |
|---|---|
| Back from a card lost the feed scroll position. | Added React Router `<ScrollRestoration />` in the shell. Back from a post, Short or Watch returns to the same spot. New pages open at the top. |
| The Home feed choice was in the URL only. A reload of `/` fell back to the default. | The For You / Following choice is saved in settings (`feedMode`) and used when Home opens with no tab in the URL. |
| "Report video" on Watch showed a "Thanks, reported" toast but stored nothing. | It now saves the report in `reportedContent` and the toast says it is saved on this device only. No fake promise of moderation. |
| Watch history was a grid inside "Your activity" with no pause and no clear. | New `/history` page: the list with progress, a Pause history switch, Clear with a confirm sheet, and the activity row links to it. |
| Empty states said "No subscriptions yet" with only a "Back to Mix" button. | Following now says "You are not following anyone yet" and offers "Find people" (search). If you follow people but nothing is new, it says so and offers For You. |
| A feed that ran out stopped with a plain sentence. | A shared "You're all caught up" end card on For You, Following, Posts and Videos, with one real next step. |
| A feed emptied by the user's own filters had no explanation. | For You says muted topics or hidden words are hiding items and links to Settings, Feed. |
| Spacing and touch targets in the new controls. | All new rows use the existing 44–48px row heights and the same hairline borders and card radius as the rest of Settings. Topic and word chips are 36px high with a 8px gap. |
| Deep links and the back arrow. | The existing rule is kept: in-app back when there is history, Home when the page was opened by a link. |

---

## 3. Feed quality

**Before:** For You (called Mix) was a seeded shuffle with a fixed weight for Shorts. The only "signal" was "seen or not seen". Skipping a video changed nothing.

**Now:** `rankForYou` in `src/lib/rank.ts` is a pure function over real local state. It reads these signals:

| Signal | Where it comes from | How it moves the score |
|---|---|---|
| Watch-through | `watchProgress`: completed or 85% or more | Topic and author up, item up |
| Skip | `watchProgress`: less than 20% watched and not finished | Topic and author down, item down |
| Like | `likes` | Topic and author up, same item up |
| Save | `saves` | Topic and author up, same item up |
| Comment | own `comments` | Topic and author up, same item up |
| Follow | `follows` | Followed author gets a strong boost |
| Not interested | `notInterested` plus `feedback` reason | Hidden item goes to the end. "Not for me" lowers the author and the topic. "Too repetitive" lowers the topic. |
| Show fewer like this | `lessTopics` | Topic down in ranking |
| Recency | `createdAt` | Newer items get a small boost that fades over about 12 days |
| Topic match | Taste built from the actions above | Items in liked topics score higher |
| Muted topics and hidden words | Settings, Feed | Removed from the feed entirely |
| Popularity | Stable demo view count | Very small boost, so the demo still has a base order |

A small stable jitter from the session seed keeps the order fixed across a reload. A pull to refresh rotates the seed, so the order changes on purpose. Shorts For You uses the same function for short items only. Your own uploads still come first.

**"Why am I seeing this?"** is now at the top of the card menu on every post card and clip card. It opens a sheet with one plain line built from the strongest real reason, for example "Because you follow Maya." or "Because you liked, saved or watched other Food posts." Under the line is one button: **Show fewer like this**. It hides that item, records "Too repetitive" and moves the topic down in For You. The sheet says exactly what the button does.

---

## 4. Feed control

This was the biggest complaint in 2026, so it got the most room.

- **For You / Following switch:** the first two tabs on Home are now For You and Following (Posts and Videos stay as filters). The choice is saved and remembered on the next visit and after a reload. Following shows only people you follow, newest first, grouped by day.
- **Not interested asks why once:** the first time you hide an item, a sheet asks one question with four answers: Not for me, Too repetitive, Already seen, Wrong mood. Each answer changes the ranking in a different way and the toast says what will happen. The menu then shows "Undo not interested" for that item, so it never asks twice.
- **Topics and hidden words in Settings:** new Settings, Feed section. Seven topics that exist in the demo feed can be muted with one tap (muted topics are left out of all four Home feeds). Up to 30 hidden words, 24 characters each; a word hides any item where it appears in the caption, title, tags or topic. Each word can be removed with one tap.
- **Watch history page:** `/history` has the real list, Pause history (new positions are not saved while paused; playback and the time budget still work), and Clear with a confirm sheet. Clear keeps likes, saves, badges and screen-time totals.
- **Restart my recommendations:** one button in Settings, Feed and in the For You end card. It clears Not interested choices, Show fewer topics and recently seen marks, and reshuffles For You. Likes, saves, comments, follows and watch history stay. The screen says exactly that before you tap.

---

## 5. Privacy and security review

### Strong now (checked in the code)

- No `dangerouslySetInnerHTML` and no `innerHTML` anywhere in `src`. All user text (comments, captions, bio, chat, hidden words) goes through React text nodes, so it is escaped.
- No analytics, no trackers, no third-party scripts, and no network calls for user data. The app is fully local.
- Upload files are checked before they are accepted: video up to 50 MB, photos up to 10 MB each, up to 10 photos, type checked against video or image. Files stay in IndexedDB on this device.
- Uploaded video files are read into object URLs from IndexedDB, not from remote URLs. Seed media is served from the same site.
- Comment text is capped (`COMMENT_MAX`), chat text is capped, caption, bio, name and link are capped in the forms and again in the store.
- Export is a local JSON download built with a Blob. Nothing is uploaded. Links use `rel="noopener"` and the object URL is revoked.
- Deleting a draft, an upload or resetting demo data also deletes the stored files from IndexedDB.
- The store drops an old envelope version instead of trusting it, and filters every stored array and record by type on load.

### Was risky and is fixed in this piece

| Risk | Fix |
|---|---|
| Profile link went straight into `href`, so a stored `javascript:` or `data:` link would run when tapped. | New `safeExternalUrl()` in `src/lib/links.ts`. Only `http` and `https` are accepted; a bare domain gets `https://` in front; anything else returns null and is not shown or saved. Profile links now open with `rel="noopener noreferrer nofollow ugc"`. |
| A "reported" video toast with nothing behind it. | The report is saved locally and the toast tells the truth about where it went. |
| Feed tuning, history pause and quiet hours were lost on reload. | All are store fields, saved in the same local envelope as the rest. |
| Back from a card reset the scroll position. | `<ScrollRestoration />` in the shell. |

### Only a label, with no back end

- **Private account** adds a "Private account" label to your own profile. It does not stop anyone, because there are no other real accounts.
- **Who can comment / Who can message** are enforced by local rules in the demo (the comment box turns off, message requests are filtered). A real server would have to enforce them again.
- **Report video / Report comment** are saved on this device only. No moderator sees them.
- **Following, likes, saves, comments, chats** are local rows on seed data. No one else can see them.

### Needs the back end (not faked here)

1. Real accounts, sign-in, sessions and password reset.
2. Server-side enforcement of private account, comment and message audience, and blocked users.
3. A report queue with moderators, and a block and mute person control.
4. Push notifications, with quiet hours and per-type switches applied on the server before a push leaves.
5. Server-side rate limits on likes, follows, comments and uploads. Today the only limit is what a thumb can tap, and all writes are local.
6. Upload scanning: real virus and content checks, safe re-encoding of video and images, signed URLs and access control. Today any browser can read its own IndexedDB.
7. Signed and expiring media URLs, and a Content Security Policy served with the page.
8. Encryption in transit and at rest, backups, and a written retention policy.
9. Legal: privacy policy, terms, cookie notice if any, age rules, and a Data Subject request flow.

---

## 6. Retention and delight (honest)

All of this lives on the new `/history` page, plus quiet hours in Settings.

- **Streak with gentle freeze:** a day counts when you watch at least one minute. Two freeze days bridge missed days automatically, so one or two busy days do not erase the streak. Today never counts as missed until it ends. The card says "No pressure: a streak is just a record, not a score." There is no loss threat and no timed popup.
- **Daily recap:** today's real numbers: minutes watched, videos opened, finished, likes, comments, saves. It starts again at local midnight and says it is not shared.
- **On this day:** items you watched on the same month and day in an earlier year. With no earlier year yet it says so plainly instead of showing fake memories.
- **Progress badges:** eight badges from real actions only: First play, Full watch, First comment, Five saves, Ten hearts, Explorer (five topics), Three days, Seven days. No badge for opening the app and no badge for time spent.
- **Quiet hours:** in Settings, Notifications. A start and end time; inside the window no new Inbox activity rows are added. Nothing is queued and sent later. Messages and chats still work. The screen says whether quiet hours are on right now.
- **"You're all caught up" end state:** on all four Home feeds, with one real next step.
- **Micro-animations:** the streak flame gives one small gentle pop when the count changes, the sheet and toast animations are the existing ones, and all of them turn off with Reduce motion.

**Every notification toggle changes real behaviour** (checked in `withLocalNotification` and the Inbox counts):

| Toggle | Real effect |
|---|---|
| Likes | A row is added on like (and removed from counts when off) |
| Comments | A row is added on comment or reply |
| Follows | A row is added on follow |
| Messages | New requests and unread chats count in Inbox |
| Pause all | No new rows, and Inbox badges hide |
| Quiet hours | Same hold-back, only inside the chosen time window |

---

## 7. What Gen Z must do themselves

These cannot be done inside the code in this repo. Each one needs an account, a payment, a lawyer, or a decision from you.

1. **Store accounts:** Apple Developer (about $99 a year) and Google Play Console (about $25 once). Needed before a real phone app can be listed. The current app is an installable web app (PWA).
2. **Real back end:** choose the provider and pay for it (database, file storage, auth, push). Then the "needs the back end" list above can be built.
3. **Push keys:** Apple Push Notification key and Firebase / Google messaging keys for the phone apps. These are secrets and belong in the hosting secrets store, never in the repo.
4. **Legal and privacy policy:** privacy policy, terms of use, community rules, age rules and a contact for data requests. In the EU and UK, also check age-appropriate design rules.
5. **Content licences:** a licence for every sound, font, image and video that ships in the real app. The demo uses its own media; Grand Hotel is already under SIL OFL 1.1 with the licence text in `src/assets/fonts/`.

---

## 8. Checks and what is still open

- Checks: `tsc` 0 errors, `npm run lint` 0 errors (4 old fast-refresh warnings), `npm run build` and `VITE_BASE=/vela/ npm run build` pass. Screenshots of the new sheets, the Feed settings and the history page were viewed at 390 and 1440 in both themes. Details are in `docs/PLAN.md` under Piece 21.
- Needs a real phone: swipe and thumb feel of the new cards and sheets, the keyboard over the hidden-word input, quiet hours set with the native time picker, and Safari private mode (local storage can fail there; the app still runs for the session).
- Decisions for Gen Z: whether the streak should count a minute of watch or a visit; whether Following should show your own posts too; whether muted topics should also apply to search results (today they apply to Home feeds and Shorts For You only); and whether "Show fewer like this" should lower the topic only or the author as well.
