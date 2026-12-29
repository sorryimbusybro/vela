# Vela performance pass (piece 22)

Measured on 26–27 December 2026. Baseline is the live site at main `62e2ae1` (piece 21). The "after" numbers come from the same commands on the changed build and live site.

## How the numbers were taken

- **Build sizes:** `VITE_BASE=/vela/ npm run build`, then file sizes from `dist/assets` (raw bytes) and `gzip -c` for the transfer size of the entry files.
- **Lighthouse mobile:** Lighthouse 12, performance category only, `--form-factor=mobile --screenEmulation.mobile --throttling-method=simulate`, headless Chrome for Testing 159, run against `https://sorryimbusybro.github.io/vela/`. LCP = largest contentful paint, TBT = total blocking time, CLS = cumulative layout shift.

## Baseline (before any change, main `62e2ae1`)

| Measure | Baseline |
|---|---|
| JS in production build (all files) | 844,142 B raw (app 815,127 B, workbox-window 5,653 B, service worker 23,362 B) |
| CSS in production build | 80,302 B raw |
| First chunk the Home route loads | **one** JS file: 815,127 B raw, 232,199 B gzip transfer; CSS 80,302 B raw, 14,531 B transfer |
| Code-split chunks | 0 |
| Fonts in the build | 11 files, 231,364 B: Grand Hotel TTF 65,012 B, Instrument Sans latin 30,092 B + latin-ext 11,144 B, Instrument Serif 400 normal + italic in woff2 and woff for latin and latin-ext (8 files, 125,116 B) |
| Fonts the Home page fetches | 2: Instrument Sans latin woff2 (30,092 B) and Grand Hotel TTF (65,012 B). Instrument Serif is never used by any screen. |
| Media in `public/media` | 20 MB, 111 files: 70 JPG (3.8 MB photos, 47 KB avatars), 24 MP4 (13.8 MB: 6.8 MB shorts + 7.0 MB videos), 8 MP3 (1.9 MB), 8 SVG sound covers, 1 credits file |
| Lighthouse performance score | **65** |
| Largest contentful paint | **3.0 s** (hero photo `p01.jpg`, eager, 104,261 B transfer) |
| First contentful paint | 2.5 s |
| Total blocking time | **1,390 ms** |
| Cumulative layout shift | 0 |
| Speed index | 3.6 s |
| Total bytes on first Home load | 929 KiB (29 requests) |
| Main thread work | 4.7 s |

What the baseline shows:

1. Home downloads and parses the whole app before it can paint: Watch, the player, the upload studio, settings, chat, profiles, every sheet.
2. First paint waits on IndexedDB. `src/main.tsx` calls `hydrateUploadMedia().finally(...)` and only then renders the app, so the first paint is held until the upload files are read.
3. Unused font family. Instrument Serif is imported in `main.tsx` (normal and italic, latin and latin-ext, woff2 and woff) but no screen uses it. Grand Hotel carries a Reserved Font Name in its OFL licence, so it must not be subset or renamed; it stays one 65 KB TTF file.
4. The service worker precaches every JPG and PNG in the build (100 entries, 5,316 KiB) on first visit.
5. Home images below the fold load with `loading="lazy"`, but the first card image has no `fetchpriority`, the first clip card image is always lazy, and many small `<img>` tags (thumbnails, covers, story frames) have no width or height and no `decoding="async"`.
6. A like or a view changes `state`, and Home's `items` memo depends on the whole state, so the feed ranking is rebuilt on every state change.

## After (same commands, main `0c54b28`)

| Measure | Baseline | After | Change |
|---|---|---|---|
| JS in production build (all files) | 844,142 B raw (2 app files + service worker) | 847,410 B raw across 51 app files + service worker (entry 503,228 B, 48 lazy chunks 333,272 B, rolldown runtime 528 B, workbox-window 5,653 B, service worker 5,257 B) | +3 KB raw in total, now split so a screen loads only what it needs |
| CSS in production build | 80,302 B raw | 78,285 B raw (13,999 B gzip) | −2,017 B raw |
| First chunk the Home route loads | 1 JS file: 815,127 B raw, 232,199 B gzip + CSS 14,531 B gzip | 1 JS file: 503,228 B raw, 153,519 B gzip (+528 B runtime chunk) + CSS 13,999 B gzip | **−311,899 B raw, −78,680 B gzip** |
| Code-split chunks | 0 | 48 lazy chunks (Watch 20.1 KB, VideoPlayer 19.8 KB, Shorts 18.6 KB, CommentsSheet 24.8 KB, Settings 39.1 KB, Upload 33.6 KB, Chat 33.3 KB, Inbox 21.7 KB, StoryViewer 9.7 KB, ChatAttachSheet 2.2 KB, …) | Watch, player, upload studio, settings and chat are no longer in the Home download |
| Fonts in the build | 11 files, 231,364 B | **2 files, 95,104 B**: Grand Hotel TTF 65,012 B + Instrument Sans latin wght woff2 30,092 B, both preloaded in `index.html` | −9 files, −136,260 B |
| Fonts the Home page fetches | 2 (loaded late through CSS) | 2, preloaded (≈61 KiB traced in the first load) | both fonts arrive with the shell; no swap flash on repeat visits |
| Media in `public/media` | 20 MB, 111 files | unchanged (20 MB, 111 files) | none (not touched in this pass) |
| Service worker precache | 100 entries, 5,316 KiB | 70 entries, 1,000.5 KiB (shell, CSS, JS, HTML, SVG, ICO, woff2, TTF) | **−4,315 KiB installed on first visit** |
| Lighthouse performance score | 65 | 66 / 70 / 66 (median **66**) | +1 median |
| Largest contentful paint | 3.0 s | 3.1 / 2.5 / 2.9 s (median **2.9 s**) | −0.1 s median; noise range overlaps |
| First contentful paint | 2.5 s | 2.1 / 2.1 / 2.0 s (median **2.1 s**) | −0.4 s |
| Total blocking time | 1,390 ms | 1,510 / 1,360 / 1,650 ms (median **1,510 ms**) | **no gain** (run noise; see below) |
| Cumulative layout shift | 0 | 0 / 0 / 0 | none needed, stayed 0 |
| Speed index | 3.6 s | 2.9 / 2.8 / 3.1 s (median **2.9 s**) | −0.7 s |
| Time to interactive | 4.2 s | 4.0 / 3.7 / 4.2 s (median **4.0 s**) | −0.2 s |
| Total bytes on first Home load | 929 KiB, 29 requests | 804 / 827 / 685 KiB, 31 / 30 / 28 requests (median 804 KiB) | **−125 KiB** |
| JS transfer on first Home load | 232,199 B | 155,070 B | −77,129 B |
| Main thread work | 4.7 s | 4.8 / 4.6 / 5.4 s | no gain |

Baseline is one Lighthouse mobile run; after is three runs on the same live URL with the same command, because one run moves by about ±10% on TBT and LCP. The LCP element is the first feed card's media (photo `p11.jpg`, short `s01.jpg` or photo `p32.jpg` depending on which card the session ranks first).

## What each change gave

- **Route-level code splitting** (`React.lazy` + `Suspense` in `src/router.tsx`, `RouteSkeleton` fallback in `AppShell`): Home first JS went from 815 KB raw / 232 KB gzip to 503 KB raw / 154 KB gzip. Lighthouse JS transfer 232,199 → 155,070 B, total bytes 929 → 804 KiB (median), FCP 2.5 → 2.1 s, speed index 3.6 → 2.9 s, score 65 → 66. Every other route (Watch, Upload, Settings, Chat, Inbox, Profile, Search, History, Playlist, Shorts…) is a separate chunk loaded on navigation. The shell, top bar, tabs and bottom bar stay in the entry and are instant.
- **Heavy leaves split inside routes:** `VideoPlayer` (19.8 KB) lazy on Watch with an `aspect-video` box as fallback, `StoryViewer` (9.7 KB) lazy on Home and only mounted when open, `CommentsSheet` (24.8 KB) lazy and only mounted when open (Post card, Short, Watch), and the media picker moved out of the chat composer into `ChatAttachSheet` (2.2 KB, lazy). No visible change; no measurable Home Lighthouse gain (those bytes were never on Home's critical path after the route split), but Watch, Shorts and Chat start with less JS.
- **Fonts:** removed Instrument Serif (8 files, 125,116 B) because no screen uses it, dropped the unused latin-ext range, kept Instrument Sans latin as one variable woff2, and inject the preload links for both fonts at build time. Build fonts 11 files / 231,364 B → 2 files / 95,104 B. Grand Hotel is not subset or renamed because its OFL licence has a Reserved Font Name.
- **Paint before IndexedDB:** `src/main.tsx` renders the app at once and runs `hydrateUploadMedia()` after render instead of before. First paint no longer waits on the IndexedDB read. Small part of the FCP drop; the rest comes from the smaller entry.
- **Media attributes:** the first card image (post photo, clip poster, short poster) is `loading="eager"` with `fetchpriority="high"`; below-fold images stay `loading="lazy" decoding="async"`; small thumbnails and covers got width/height; `Avatar` carries width/height; the Watch end-screen poster decodes async. Image transfer on the Home run was 697 KB → 583 KB. CLS was already 0 and stays 0; no Lighthouse score movement from this alone.
- **Preload only what is next:** Shorts sets `preload="auto"` only on the active video and the next one (the other 14 video tags stay `preload="none"` with no `src`), and Watch adds `<link rel="preload" as="image">` for the next video's poster only when autoplay is on. No effect on the Home Lighthouse run (it has no video); it stops Shorts and Watch from pulling the whole queue.
- **Home memo deps:** the For You ranking memo now depends on `state.uploads` (not the whole state) and the story and signal memos on the fields they read, so a like, follow or view no longer rebuilds the feed. Not visible in the Lighthouse numbers; kept because it costs nothing.
- **Service worker:** precache trimmed to the shell and code (JS, CSS, HTML, SVG, ICO, woff2, TTF); JPG, PNG, MP4 and MP3 are no longer precached, so first install drops from 100 entries / 5,316 KiB to 70 entries / 1,000.5 KiB. Added a runtime CacheFirst cache `vela-media` for `/media/*.{jpg,jpeg,png,webp}` (max 80 entries) so repeat visits do not refetch photos and posters. HTML is not runtime-cached and `navigateFallback` still serves `index.html`; updates still wait for the user via `registerType: 'prompt'` as before. The media cache only holds image files, not code, so it cannot pin an old build; it can show an old image if a file with the same name is replaced.

## What gave nothing

- **Total blocking time did not go down:** 1,390 ms before, 1,510 ms median after (1,360–1,650 ms across runs). Script evaluation dropped (1.9 s → 1.6 s bootup), but Home still renders all 51 feed cards in one commit, which is the long task around 2.9–3.0 s, and style/layout and "other" main-thread time stayed the same. No change was kept on the claim of a TBT gain. Cutting TBT needs the feed to render fewer cards up front, which changes how the feed appears, so it was not done in this pass.
- **LCP did not clearly move:** 3.0 s before, 2.9 s median after. The hero was already eager and small (about 105 KB), and the first card differs between runs.
- The image decode/lazy attributes and the Home memo change showed no Lighthouse movement. They are kept because item 4 of the brief asks for them and they cost no bytes; no other change was removed for showing nothing.

## What still needs a real phone

- First-load feel on a mid-range Android over 4G: Lighthouse simulates throttling but does not show real scroll smoothness with 51 cards and lazy images decoding.
- Repeat-visit behaviour of the new `vela-media` image cache in Safari and Chrome on a phone, and whether iOS evicts it.
- Autoplay and next-video preload on Shorts and Watch on cellular data, and the data cost of one `preload="auto"` video ahead.
- The service worker "new version ready" prompt after a deploy: that a phone user sees the prompt and gets the new build after accepting.
- IndexedDB hydration after first paint with many uploads saved: that Create post and Drafts fill in smoothly while the feed is already on screen.

## For Gen Z to decide

- Keep the `vela-media` image cache in the service worker? It makes repeat visits lighter but can show an old image if a JPG is replaced at the same path (clear the cache name when media changes).
- Keep the "prompt" update model, where a new build waits for the user to tap Update, or switch to auto-update so phones move to the new build without asking (auto-update can reload the page under someone).
- Whether the feed may show fewer cards on first paint (for example 12, then the rest as you scroll) to cut the ~1.5 s blocking time. This is the only clear remaining TBT win, and it changes how the feed appears for a moment.
- Whether `public/media` should be compressed further (photos are 1,080 px JPGs of 70–117 KB; shorts are 6.8 MB, videos 7.0 MB in total). This pass did not touch media files.


## Piece 24: creation studio bundle change

The editor is a lazy route, so Home does not download it. Numbers are from `npm run build` before (piece 23) and after (piece 24), raw / gzip:

| Item | Piece 23 | Piece 24 | Change |
|---|---|---|---|
| Entry JS (`index-*.js`) | 503,228 B / 153,519 B | 517,260 B / 157,950 B | +14,032 B raw, +4,431 B gzip |
| Entry CSS (`index-*.css`) | 81.4 KB | 81.61 KB | +0.2 KB |
| Lazy `StudioPage` chunk (editor, filters, encode) | none | 31,630 B / 9,920 B | new, loaded only on `/studio` |
| Lazy `UploadPage` chunk (post options, hand-off, encode on Post) | 39.06 kB / 11.50 kB (piece 22 build) | 44.71 kB / 13.47 kB | +5.7 kB raw, +2.0 kB gzip |
| Lazy `WatchPage` chunk (duet/stitch stage) | 27.16 kB | 27.5 kB | +0.3 kB |
| Service worker precache | 70 entries / 1,000.5 KiB | 77 entries / 1,104.4 KiB | +7 entries, +103.9 KiB (code only, no new media) |

- **What grew the entry:** post-option state and the studio hand-off live in `UploadPage` (lazy) but the shared types, store actions (`updateUpload`, poll votes, story poll votes, reminders, prompt replies, `addComment` question flag), the scheduled filter in the selectors, and the small story/duet badges on feed cards are in the entry. That is the +4.4 KB gzip on the file Home loads first.
- **What stayed lazy:** the whole editor (`StudioPage` 31.6 kB, which carries `filters.ts` and `encode.ts`; `StoryStudio` and `ScheduledPage` are their own small chunks), `DuetStage` inside the lazy `WatchPage`, `PostExtras` (poll, Q&A, reply quote, duet link) inside `HomePage` only when a post has extras, and `encode.ts` is only pulled in through `UploadPage` and `StudioPage`. Home's critical path adds no new chunk; the studio code was never on it.
- **Service worker:** the new JS chunks are precached like the other code chunks (no media added), so first install grows by 7 files / 104 KiB. The `/media/` image cache and the prompt update model are unchanged.
- **Not re-measured:** Lighthouse was not re-run for this piece (the mobile baseline was not re-measured after the restart of the build environment). The +4.4 KiB gzip entry delta is far below one Lighthouse run's noise on TBT and LCP (about ±10%), so no earlier Lighthouse number is claimed to have changed. The next Lighthouse run should confirm the score stays at 66 median.

## Piece 25: search and discovery bundle change

Search, Explore and Trending are lazy routes; Home's discovery helpers are a separate small module (`src/lib/homeDiscovery.ts`) that does not import `src/lib/discovery.ts`, so none of the search, trending or typo code is in the entry chunk. Numbers are from `npm run build` and `VITE_BASE=/vela/ npm run build` (identical output), before (piece 24) and after (piece 25):

| Item | Piece 24 | Piece 25 | Change |
|---|---|---|---|
| Entry JS (`index-*.js`) | 520.44 kB / 159.07 kB gzip | 527.50 kB / 160.84 kB gzip | +7.06 kB raw, +1.77 kB gzip |
| Entry CSS (`index-*.css`) | 81.66 kB | 82.86 kB / 14.89 kB gzip | +1.20 kB raw, +0.2 kB gzip |
| Lazy shared `discovery-*.js` (ranking, typo, trending, Explore order) | none | 15,555 B | new; loaded only by Search, Explore and Trending |
| Lazy `SearchPage` chunk | old page, ~11 kB (piece 22 build) | 30.16 kB / 7.68 kB gzip | includes the typeahead, sort and filter UI |
| Lazy `ExplorePage` chunk | none | 5.18 kB / 2.40 kB gzip | new, loaded only on `/explore` |
| Lazy `TrendingPage` chunk | none | 5.80 kB / 2.40 kB gzip | new, loaded only on `/trending` |
| Lazy `StudioPage` / `UploadPage` chunks | 31.63 kB / 45.42 kB | 31.28 kB / 45.41 kB | unchanged |
| Service worker precache | 77 entries / 1,108.15 KiB | 82 entries / 1,155.07 KiB | +5 entries, +46.92 KiB (code only, no new media) |

- **What grew the entry (+1.77 kB gzip):** two new local state fields and their actions (`trendingStripDismissed`, `youMightLikeHiddenUntil` in the store, merge and types), `followedTags` in `FeedSignals` plus the For You boost in `rankForYou`, the Home strip and "You might like" block, the `compact` option in `MissingMedia`, and the compact missing panel in `ShelfPage` and `ProfileGrid` (already in the entry). Home's first paint adds no new chunk and no new request.
- **What stayed lazy:** the whole discovery library (ranking, typo distance, trending boards), the rebuilt Search page, Explore and Trending. Opening `/search`, `/explore` or `/trending` fetches `discovery-*.js` plus that route's chunk; opening only Home never does. Verified in the built output: `index-*.js` has no reference to `discovery-*.js`.
- **Sound and image loading:** Explore keeps the existing `loading="lazy"` image rule (first 3 eager, the rest lazy) and the existing `vela-media` runtime cache; no new network calls, no new cache.
- **Offline check of the built PWA** (`vite preview`, base `/vela/`, Playwright service worker ready + cache cleared + offline): precache held 81 entries; Home reloaded offline, the top-bar search icon opened Search, "coffee" returned results, the first result opened Watch, the Explore button opened Explore (12 tiles) and its Trending chip opened Trending, and a cold offline deep link to `/vela/explore` rendered 12 tiles. The only console errors offline were `net::ERR_FAILED` for media images that had not yet been cached at runtime.
- **Not re-measured:** Lighthouse was not re-run for this piece. The +1.77 kB gzip entry delta is far below one run's noise on TBT and LCP, so no earlier score is claimed to have changed.
