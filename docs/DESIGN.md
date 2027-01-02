# Vela Design

This is the spec for how Vela looks, moves and feels. Every screen follows it. If a rule here conflicts with a habit from TikTok, Instagram or YouTube, this file wins.

## 1. The idea

Vela is named after the sails of a ship. The name means "sails" in Latin. The look is a calm harbor at dusk: near-black neutrals, white text, and one deep burgundy accent like a lighthouse lamp.

Three rules keep Vela from looking like a template:

1. **No purple gradients.** No glass cards. No floating blur blobs. No big empty hero space.
2. **One action color.** Burgundy marks the verb: Like, Follow, Subscribe, Post. The dark theme uses a lighter burgundy for text and icons and a solid fill for buttons, so white text always passes contrast.
3. **The content is the color.** Chrome is neutral. Photos and video bring the life. The one place chrome gets loud is the Create button and the logo.

Vela borrows from the four apps like this:

- From TikTok: the full-screen swipe feed, the right action rail, the disciplined single accent, the overlay text recipe.
- From Instagram: the calm neutral feed, the story ring, the post card order, double tap to like, the short pill indicator under tabs.
- From YouTube: the thumbnail card, the active chip as a solid color flip, the mini player, real playlists, the comment thread with replies, the desktop top bar with a search field in the middle.
- From X: the 48px tab row, the quiet hairline dividers, and a left rail that keeps the active item on a tinted pill.

## 2. Logo and name

**Mark: the Sail V.** Two strokes make a V and a sail at once. The left stroke is a full sail in burgundy (`#B84A5E` on the dark icon tile, `#7E1F31` on light). The right stroke is a thin off-white mast line. A small non-orange gold dot in `#D9A441` sits near the top right of the mast.

- **App icon:** 512 by 512, `#0B0B0C` background, the Sail V centered at 62% of the tile, rounded corners added by the platform mask. It must still read at 48px.
- **Wordmark:** `vela` in lowercase, Instrument Sans, 20px, weight 600, tracking -2%. No gradient, no outline, no glitch effect.
- **Lockup:** mark at 24px on phone and 28px on desktop, 8px gap. Used in the phone top bar on Home and at the top of the side rail.
- **Favicon:** the Sail V on `#0B0B0C`, no wordmark.

## 3. Color

Vela has two themes: **Harbor** (dark) and **Daylight** (light). Dark is near-black, not blue. Light is a soft off-white with white surfaces. Burgundy replaces the old orange accent everywhere: chips, tabs, buttons, badges, rings, focus outlines and Create.

### 3.1 Dark theme (Harbor)

| Token | Hex | Use |
|---|---|---|
| `--bg` | `#0B0B0C` | App canvas, page background |
| `--surface` | `#161618` | Sheets, menus, cards on desktop |
| `--surface-2` | `#232326` | Inputs, chips, secondary buttons, skeleton base |
| `--surface-3` | `#2C2C31` | Pressed rows, hover on surface-2, tooltips |
| `--line` | `#2E2E33` | 1px dividers and card outlines |
| `--line-strong` | `#46464F` | Seen story ring, stronger borders |
| `--text` | `#F4F4F5` | Titles, body, active icons |
| `--text-2` | `#A1A1AB` | Meta, inactive icons, placeholders |
| `--text-3` | `#75757F` | Disabled, timestamps, tertiary labels |
| `--accent` | `#B84A5E` | Burgundy for text, icons, indicators, focus |
| `--accent-hover` | `#C75B6F` | Hover on accent text and icons |
| `--accent-press` | `#A33E52` | Pressed accent text and icons |
| `--accent-soft` | `#2A1418` | Tinted pill for the active rail item, chips, icon circles |
| `--accent-fill` | `#8A2436` | Solid button, selected chip, Create button |
| `--accent-fill-hover` | `#7B1F30` | Hover on solid fill |
| `--accent-fill-press` | `#6C1B2A` | Pressed solid fill |
| `--on-accent` | `#FFFFFF` | Text and icons on a burgundy fill |
| `--sea` | `#2BB3A0` | Save, added to library, "new" tags |
| `--sea-soft` | `#102A28` | Tinted save state |
| `--sun` | `#D9A441` | Streak, time budget warning, logo dot (never orange) |
| `--success` | `#2EB67D` | Confirmations |
| `--danger` | `#F05252` | Delete, errors, live badge |
| `--info` | `#6AA5FF` | Links, verified badge |
| `--overlay` | `#000000` at 62% | Scrim behind sheets and modals |
| `--video-scrim` | transparent to `#000000` at 72% | Bottom text protection over video |

### 3.2 Light theme (Daylight)

| Token | Hex | Use |
|---|---|---|
| `--bg` | `#FAFAFA` | App canvas |
| `--surface` | `#FFFFFF` | Sheets, menus, cards |
| `--surface-2` | `#F1F1F2` | Inputs, chips, secondary buttons, skeleton base |
| `--surface-3` | `#E8E8EA` | Pressed rows, hover on surface-2 |
| `--line` | `#E4E4E7` | 1px dividers and card outlines |
| `--line-strong` | `#C9C9CF` | Seen story ring, stronger borders |
| `--text` | `#0F0F11` | Titles, body, active icons |
| `--text-2` | `#61616B` | Meta, inactive icons, placeholders |
| `--text-3` | `#8E8E96` | Disabled, timestamps |
| `--accent` | `#7E1F31` | Burgundy for text, icons, indicators, focus |
| `--accent-hover` | `#6B1A29` | Hover |
| `--accent-press` | `#5C1622` | Pressed |
| `--accent-soft` | `#F6ECEE` | Tinted pill for the active rail item, icon circles |
| `--accent-fill` | `#7E1F31` | Solid button, selected chip, Create button |
| `--accent-fill-hover` | `#6B1A29` | Hover on solid fill |
| `--accent-fill-press` | `#5C1622` | Pressed solid fill |
| `--on-accent` | `#FFFFFF` | Text and icons on a burgundy fill |
| `--sea` | `#0E7C6B` | Save state |
| `--sea-soft` | `#E3F4F1` | Tinted save state |
| `--sun` | `#B8862B` | Time budget warning, logo dot (never orange) |
| `--success` | `#1E8E5A` | Confirmations |
| `--danger` | `#C93636` | Delete, errors, live badge |
| `--info` | `#1F5FBF` | Links, verified badge |
| `--overlay` | `#0B0B0C` at 45% | Scrim |
| `--video-scrim` | transparent to `#000000` at 72% | Same in both themes |

### 3.3 Fixed colors (both themes)

- **Story ring (unseen):** linear gradient at 45deg: `#7E1F31` 0%, `#B84A5E` 50%, `#D9A441` 100%. Ring stroke is 3px with a 2px `--bg` gap around the avatar.
- **Story ring (seen):** `--line-strong`.
- **Like heart burst:** `--accent`.
- **White on burgundy:** always use `--accent-fill` as the fill behind white text. `--accent` is for text and icons only, never a fill under white text.
- **Disabled:** 38% opacity on the whole control, never a separate gray that fails contrast.

### 3.4 How color is used

- A screen has one burgundy fill at most: the main button, the selected chip, or the Create button.
- Save is the only Sea fill. It turns Sea when saved, neutral otherwise.
- Red (`--danger`) is for errors, delete and the LIVE badge only. Vela does not use red for brand or likes.
- Links and mentions use `--info` in text only. Never as a button fill.
- Selected chips are a solid burgundy pill with white text. Unselected chips are a raised surface with a 1px border and muted text. There is one chip style only.
- Components use tokens only. Raw hex values live in `src/styles/tokens.css` and nowhere else.

## 4. Typography

**UI font:** Instrument Sans, variable. It is a tight, warm grotesque with real character. Load weights 400, 500, 600 and 700. Fallback: `ui-sans-serif, system-ui, -apple-system, "Segoe UI", Roboto, sans-serif`.

**Brand font:** Instrument Serif, 400 and 400 italic. Kept for editorial pull quotes on the Watch page only. The wordmark is Instrument Sans 600, as in section 2.

**Numbers:** all counts, durations and times use `font-variant-numeric: tabular-nums`.

### Type scale

| Token | Size / line height | Weight | Tracking | Use |
|---|---|---|---|---|
| `display` | 32 / 36 | 600 | -1% | Page titles on desktop, profile name on desktop |
| `title-1` | 24 / 30 | 600 | -0.5% | Profile name on phone, settings group titles, empty state titles |
| `title-2` | 20 / 26 | 600 | -0.3% | Sheet titles, watch page title on desktop, section headers |
| `title-3` | 17 / 24 | 600 | 0 | Watch page title on phone, card section titles |
| `body` | 15 / 22 | 400 | 0 | Post captions, comments, descriptions |
| `body-strong` | 15 / 22 | 600 | 0 | Usernames in feed, comment authors, button text at 15 |
| `body-sm` | 14 / 20 | 400 | 0 | Secondary captions, playlist rows, inbox rows |
| `meta` | 13 / 18 | 400 | 0 | Views, age, follower counts, chip labels at 13 |
| `micro` | 12 / 16 | 600 | +1% | Duration tag, LIVE, tag badges, "New" labels |
| `nav` | 11 / 14 | 600 | +2% | Bottom bar labels |

**Overlay scale (over video only):**

| Token | Size / line height | Weight | Use |
|---|---|---|---|
| `overlay-user` | 16 / 20 | 700 | `@handle` in the short feed |
| `overlay-text` | 14 / 20 | 400 | Caption in the short feed, hashtags 600 |
| `overlay-meta` | 12 / 16 | 600 | Like count and sound line |

Overlay text is always white and always sits on the video scrim plus `text-shadow: 0 1px 4px rgba(0,0,0,0.45)`.

### Type rules

- Phone body is 15px, not 14. Desktop body stays 15px but cards can show a title at 15/600.
- Titles clamp to 2 lines on cards and 3 lines on the watch page.
- Captions clamp to 2 lines in the feed with a "more" button. On the post detail the full text shows.
- Never use all caps for labels except `LIVE` and small badge text.
- No text below 11px.

## 5. Space, shape and icons

### Spacing

4px base. The only steps: 4, 8, 12, 16, 20, 24, 32, 48, 64.

| Where | Phone | Tablet | Desktop |
|---|---|---|---|
| Screen gutter | 16 | 24 | 32 |
| Feed column max width | full | 600 | 600 |
| Space between feed cards | 8 (plus 1px divider) | 16 | 16 |
| Card inner padding | 16 | 16 | 16 |
| List row vertical padding | 12 | 12 | 12 |
| Bottom bar height | 56 + safe area | rail instead | rail instead |
| Top bar height | 52 + safe area | 56 | 64 |

### Radii

| Token | Value | Use |
|---|---|---|
| `radius-xs` | 4px | Duration tags, LIVE badge, small count badges |
| `radius-sm` | 8px | Inputs inside sheets, small thumbnails, cover art |
| `radius-md` | 12px | Buttons, video thumbnails, short cards in grids, toast |
| `radius-lg` | 16px | Post cards on desktop, sheets (top corners only), modals, large media |
| `radius-xl` | 24px | Full-screen dialogs on phone, story viewer media |
| `radius-full` | 999px | Chips, avatars, story rings, progress bars, the create button |

A card and the buttons inside it step down one radius level. A 16px card holds 12px buttons. This is the YouTube corner rule.

### Icons

- Library: lucide-react. One family, no mixing.
- Stroke width: 1.75 at rest, 2.25 for active nav and important actions.
- Sizes: 16 (inline meta), 20 (buttons, inputs), 22 (nav on phone is 24), 24 (nav, action row, top bar), 26 (short feed action rail), 32 (player play button).
- Active state: heart, bookmark, bell, home and play icons use `fill: currentColor` with the same stroke. Others use a 2.25 stroke and `--text`.
- Every icon button gets a 44 by 44px hit area even when the glyph is 20px.
- Over video, icons get `filter: drop-shadow(0 1px 3px rgba(0,0,0,0.35))`.

## 6. Components

### Buttons

| Type | Height | Radius | Fill | Text | Notes |
|---|---|---|---|---|---|
| Primary | 44 phone / 40 desktop | 12 | `--accent` | `--on-accent`, 15/600 | One per view. Press: scale 0.97, 120ms |
| Secondary | 44 / 40 | 12 | `--surface-2` | `--text`, 15/600 | Hover: `--surface-3` |
| Ghost | 44 / 40 | 12 | transparent | `--text`, 15/600 | Hover: `--surface-2` |
| Danger | 44 / 40 | 12 | `--danger` | `#FFFFFF`, 15/600 | Delete and report only |
| Text link | auto | none | none | `--info`, 14/600 | "Show more", "Reply" |
| Follow / Subscribe | 36 | 12 | `--accent` then `--surface-2` | `--on-accent` then `--text` | Label swaps to "Following" or "Subscribed" with 180ms crossfade |
| Compact action pill | 36 | full | `--surface-2` | `--text`, 13/600 | Icon 20 + optional count. Gap 8. Used on watch page |

Pressed state for every button: `transform: scale(0.97)` and one shade darker, 120ms. Disabled: 38% opacity, no press.

Button widths: primary and secondary are content-sized with 20px side padding, or full width in sheets and forms. Follow and Subscribe are content-sized with 16px padding.

### Chips

| Type | Height | Radius | Rest | Active |
|---|---|---|---|---|
| Filter chip (topics, tabs) | 36 phone / 32 desktop | full | `--surface-2` fill, `--text` text, 13/500, padding 0 14 | `--text` fill, `--bg` text, 13/600 |
| Mood chip | 36 | full | `--surface-2` fill, `--text` text, with a 16px icon | `--accent-soft` fill, `--accent` text, 1px `--accent` border |
| Tag chip | 28 | full | transparent, 1px `--line` border, `--text-2` | not used |
| Count badge | 16 tall | 4 | Flare fill, `--on-accent` text, 11/700 | not used |

Chips never wrap. They scroll sideways in one row with 8px gap and 16px side padding. The row fades at the edges on desktop with a 24px mask.

### Avatars and story rings

- Sizes: 24, 32, 40, 48, 64, 96.
- Ring: 3px gradient stroke with a 2px `--bg` gap, total +10px to the avatar. Ring sits outside, never over the photo.
- Story tray item: 64px avatar, name at 12/500 clamped to one line, width 76px, gap 12px. Own story shows a small Flare plus badge with `--on-accent` plus.
- Live: 2px `--danger` ring plus a "LIVE" micro badge under the avatar.

### Cards

- **Post card:** header 52px (36px avatar, name 14/600 plus time 12 `--text-2`, overflow icon), media full width, action row 48px (heart, comment, share-left group; bookmark right; icons 24), likes line 13/600, caption 14/400 with username bold, comment preview 14 `--text-2`. Phone: no outer card, edge to edge, 1px `--line` divider. Desktop: `--surface` background, `radius-lg`, 1px `--line`, 16px bottom margin.
- **Video card (long):** 16:9 thumbnail with `radius-md`, duration tag bottom right (`radius-xs`, black at 78%, white 12/600), then row with 32px avatar and text stack: title 15/600 clamped to 2 lines, channel 13 `--text-2`, views and age 13 `--text-2`. No card background. Hover on desktop: thumbnail scales 1.02 inside its frame and a play icon overlay fades in.
- **Short card (in grids and shelves):** 9:16 thumbnail, `radius-md`, views count bottom left with a small play glyph, title 13/600 below, 1 line.
- **Channel card:** 64px avatar, name, handle, follower count, Follow button. On desktop it is a horizontal row card; on phone it is a list row.
- **Playlist card:** cover made of the first item's thumbnail with a stacked-card back edge and a count badge, title 15/600, "N videos" 13 `--text-2`.
- **Skeleton:** `--surface-2` blocks that match the final element shape and size. Pulse between opacity 0.55 and 1 over 1.4s ease-in-out. No sweeping shine. Nothing jumps when the real content arrives.

### Sheets and modals

- **Phone:** bottom sheet, top radius 16, `--surface` background, grabber 36 by 4px in `--line-strong` at top center, header 52px with title 17/600 and close icon. Comments sheet opens at 75% height and can drag to full height. Scrim `--overlay`.
- **Desktop:** comments open as a 400px right panel on the watch page and the short viewer. Share and options open as a 320px popover menu with `radius-lg` and a 1px `--line`.
- Open motion: 260ms, `cubic-bezier(0.2, 0.8, 0.2, 1)`, translateY from 24px and fade. Close: 180ms.
- Escape closes. Tapping the scrim closes. Focus is trapped inside while open.

### Inputs

- Search field: 44px tall phone, 48px desktop, `--surface-2` fill, `radius-sm` on phone inside a row and `radius-full` on desktop, 20px search icon left, 15/400 text, placeholder `--text-2`.
- Comment composer: 44px tall, `--surface-2` fill, `radius-sm`, placeholder 14 `--text-2`, send arrow turns `--accent` when the field has text.
- Focus: 2px `--accent` ring with 2px offset on all controls. Never remove focus styles.

### Comments

One component for every format. Header: title "Comments" plus count, sort chip (Top, Newest). Row: 36px avatar, name 14/600, time 12 `--text-2`, text 14/400, actions 12 `--text-2` (Like, Reply). Like heart turns Flare and fills. Replies indent 44px with a 2px `--line` thread line. Top-level comments cap at 3 visible lines with "more". Composer pinned at the bottom.

### Video player chrome

- Bottom scrim, controls 20px icons white, 44px hit area. Play/pause center, time 12/600, progress bar 3px with a 10px thumb on hover or drag, fullscreen and captions on the right.
- On desktop, progress bar is 4px and turns Flare as it fills.
- Playing inline in feed: tap pauses and shows a large 44px play glyph center with a soft scrim.

## 7. Motion

| Motion | Time | Curve |
|---|---|---|
| Hover and color changes | 120ms | ease-out |
| Press scale | 120ms | ease-out |
| Tab underline slide | 180ms | ease-out |
| Follow label swap | 180ms | ease-out |
| Sheet open | 260ms | cubic-bezier(0.2, 0.8, 0.2, 1) |
| Sheet close | 180ms | ease-in |
| Double-tap heart burst | 400ms grow, 200ms fade | spring-like scale 0 to 1.3 to 1 |
| Like icon bounce | 220ms | scale 1 to 1.2 to 1 |
| Route change | 160ms fade | ease-out |
| Skeleton pulse | 1400ms loop | ease-in-out |

Short feed snapping uses CSS scroll snap with `scroll-snap-type: y mandatory` and `scroll-snap-stop: always`. Nothing animates the whole page on scroll.

With `prefers-reduced-motion: reduce`: no scale springs, no heart burst animation (the like still registers), no route fade, sheet opens with a 100ms fade only.

## 8. Layout and navigation

### Breakpoints

| Name | Width | Shell |
|---|---|---|
| Phone | below 768 | Top bar plus bottom bar |
| Tablet | 768 to 1199 | Collapsed 76px left rail plus top bar |
| Desktop | 1200 and up | Full 232px left rail plus 64px top bar |

Vela uses the same shell on every screen. The shell never changes between feed types.

### Phone

**Top bar (52px plus safe area):** left side is the context. Home shows the Sail V mark plus the `vela` wordmark. Other root tabs show their title at 20/600. Back-level screens show a back arrow, then title. Right side: search icon on Home, Shorts and You. Keep it to two icons at most.

**Bottom bar (56px plus safe area):** five slots.

| Slot | Icon | Label | Action |
|---|---|---|---|
| 1 | Home | Home | Opens Home at the last top tab |
| 2 | Clapperboard (play in a tall frame) | Shorts | Opens the full-screen swipe feed |
| 3 | Plus | Create | Opens the upload sheet |
| 4 | Bell | Inbox | Opens activity and catch-up |
| 5 | Avatar (own user) | You | Opens own profile, with a gear for settings |

- Icons are 24px, labels 11/600. Active: filled glyph (or 2.25 stroke) in `--text` plus a 4px Flare dot under the label. Inactive: `--text-2`.
- The Create slot is a 44 by 32px Flare pill with a 22px plus in `--on-accent`. It is the only filled item in the bar.
- The Inbox slot shows a count badge when there is unread activity. Max shown is "9+".
- Shorts hides the bottom bar. The video runs to the bottom edge. The bar returns when you leave.

**Home top area:** sticky header below the top bar with two rows.

1. Text tabs: **Mix**, **Posts**, **Videos**, **Subscribed**. 16/600, 8px gap between, active tab has a 3px Flare underline that slides. They scroll sideways if the screen is narrow.
2. On the Mix tab only: a row of mood chips (For you, Chill, Hype, Learn, Funny, Late night). "For you" is active by default.

Scroll behavior: the mood row collapses on scroll down; the text tabs stay.

**Shorts top area:** over the video, tabs **For You** and **Following** centered at the top, search icon top right. No top bar background.

**Other top-level pages:**

- **Search:** full-screen page. Search field at top, back arrow left. Then recent searches, trending chips, and results when you type. Result tabs: All, Shorts, Videos, Posts, People, Playlists.
- **Inbox:** tabs Activity and Catch-up. Activity lists likes, comments, follows and mentions with the item thumb. Catch-up lists missed uploads from subscribed channels as one recap queue.
- **You:** own profile page. Header with 96px avatar, name, handle, stats (Following, Followers, Likes), bio, primary button "Edit profile" (Secondary), and a gear icon. Tabs: Posts, Shorts, Videos, Playlists. A menu icon opens Library, Time budget, History and Settings.
- **Upload:** full-screen sheet from the bottom. Steps: 1) Pick a file or photo. 2) Choose shapes: Short, Video, Photo post. You can pick more than one (cross-post). 3) Details: caption, title (video only), tags, mood, cover, visibility. 4) Publish. One upload, one thread across all shapes.
- **Profile (other user):** same header with Follow button and a share icon. Tabs: Posts, Shorts, Videos, Playlists.

**Home layout for each tab:**

- **Mix:** one column. Content cards in a mixed order. A short appears as a tall card pinned to 9:16 at max 420px wide, centered, with a play badge and "Short" micro tag. A post appears as a post card. A long video appears as a 16:9 video card. A "Stories" row sits at the top of Mix as story rings. Format label sits on the media, not on the chrome.
- **Posts:** stories tray at the top, then post cards in one column. Pull to refresh.
- **Videos:** filter chips (All, Channels, Playlists, Live later), then video cards. On tablet and up, a grid: 2 columns at 768, 3 at 1200 with a 232px rail. A horizontal "From your subscriptions" shelf shows the newest 10 uploads.
- **Subscribed:** one chronological list of uploads from channels you follow, grouped by day (Today, Yesterday, Earlier). One row per video or short.

### Tablet (768 to 1199)

- Left rail 76px wide, icon plus 10px label under it, 24px icons, 8px vertical padding per item, 4px gap. Rail background `--surface` with a 1px right border `--line`.
- Top bar 56px: page title left, search field centered (max 480px), upload icon and avatar right.
- Content: Home feed centered at 600px, or two-column grids for Videos and profiles.
- Shorts: video column centered at 480px wide, with a 360px comments panel open beside it on wide tablets or when you tap comments.

### Desktop (1200 and up)

- **Left rail (232px, sticky, full height).** Groups with 8px gaps and 12px group spacing:
  1. Lockup (Sail V plus `vela`), then primary items: Home, Shorts, Inbox (with badge), You.
  2. "Library": Library (One Shelf), Playlists, Watch later, Liked, History.
  3. "Moods": Chill, Hype, Learn, Funny, Late night.
  4. "Following": up to 8 channel avatars with names, then "Show all".
- Rail items: 40px tall, 10px radius, 20px icon, 14/500 text. Active: `--surface-2` fill and `--text`. Inactive: `--text-2`. Hover: `--surface` fill.
- **Top bar (64px, sticky):** search field centered, max 560px, with a 48px search button. Right side: a Secondary "Upload" button, bell icon with badge, 32px avatar menu. On non-Home pages the left of the top bar shows the page title.
- **Home:** three columns at 1200 and up.
  - Center feed 600px.
  - Right column 300px, sticky, starting 24px to the right of the feed. It holds a Time budget card (ring plus minutes left, no shadow, `--surface` card with 1px `--line`), a Catch-up card (missed uploads from subscriptions), and Suggested channels. No ads, no fake stats.
  - Right column hides below 1320. Feed centers when it is hidden.
- **Watch page:** two columns. Left: player up to 960px wide, 16:9 with 12px radius, then title, channel row, action pills, description box, comments. Right: 360px recommendations column that scrolls with the page. Top bar stays. Comments live under the description on the left, not in the right column.
- **Shorts on desktop:** a centered 420px wide by 100vh video column on `--bg` with `radius-lg` and 24px margin, tabs above, 400px comments panel on the right when opened. Keyboard shortcuts apply.
- **Mini player:** 360 by 202px, fixed bottom right, 16px from the corners, `radius-md`, `--surface` frame with 1px `--line`, drop shadow `0 8px 24px rgba(0,0,0,0.35)`. Drag to move, X to close, click to return to the watch page. Shows above the bottom safe area on phone at 180px wide.

### Page routes and shell map

See `PLAN.md` for the route list. Rules:

- Feed pages: Home, Shorts, Mix, moods, Subscribed, Search results, Profile, Library, Playlists, Inbox. Bottom bar (phone) or rail (desktop) stays visible.
- Immersive pages: Shorts viewer on phone, Story viewer, full-screen player, Upload. Bar hides. A close or back control is always visible.
- The Watch page keeps the shell but hides the bottom bar on phone and replaces it with the mini player when you leave.

## 9. Gestures

### Shorts feed

| Gesture | Result |
|---|---|
| Swipe up / down | Next / previous short. Snaps one screen at a time |
| Tap video | Pause or play |
| Double tap | Like with heart burst at the tap point |
| Press and hold | Play at 2x while held, show a small "2x" chip top center |
| Tap comment icon | Open comments sheet |
| Tap avatar / name | Open profile |
| Tap music disc | Open the sound page (later piece) |
| Swipe down in comments sheet | Close the sheet |
| Desktop: wheel or arrow keys | Next / previous. Space pauses. M mutes. L likes. C opens comments. Esc goes back |

### Home and posts

| Gesture | Result |
|---|---|
| Pull down at top | Refresh. A 48px Flare spinner draws under the top bar, then settles. Works on phone and tablet |
| Double tap media | Like with heart burst |
| Tap heart | Like or unlike with bounce |
| Tap bookmark | Save to Library. Quick menu offers collection choice. Saved state turns Sea |
| Long press media or post | Options sheet: Save, Share, Not interested, Copy link, Report |
| Swipe left / right on carousel | Change photo, dots show position |
| Tap story | Open story viewer. Tap right half for next, left half for back, hold to pause, swipe down to close |
| Tap caption "more" | Expand caption in place |

### Watch page

| Gesture | Result |
|---|---|
| Tap video | Show or hide controls |
| Double tap left or right side | Skip back or forward 10s with a ripple and label |
| Swipe down from full player on phone | Shrink to mini player |
| Pinch in full screen | Zoom video |
| Tap "down" chevron on phone | Shrink to mini player |
| Desktop keyboard | Space play/pause, Left/Right seek 5s, J/L seek 10s, M mute, F fullscreen, Up/Down volume, C captions |

### Rules

- Touch targets are at least 44 by 44px. Small visuals get larger invisible hit areas.
- Every gesture has a visible button twin. No action needs a hidden gesture only.
- No horizontal swipe on the main feed. It clashes with browser back.
- Haptics are not available on the web. Use scale and color feedback instead.

## 10. States: loading, empty, error, offline

**Loading.** Use skeletons that match the final layout. A feed shows: a 36px circle plus two text bars for post header, a 4:5 media block, a 48px action row, two text lines. Shorts shows a solid `--bg` with a centered small Sail V mark, then the first video. No full-screen spinner. For actions (like, save, follow), update the UI first, then persist; revert with a toast if it fails.

**Empty states.** Centered in the content area, max 320px wide. A 48px icon in `--text-3` inside a 72px `--surface-2` circle, title 17/600, one line of help 14 `--text-2`, one button. No fake art, no jokes.

| Screen | Title | Help | Button |
|---|---|---|---|
| Library | Nothing saved yet | Tap the bookmark on any post, short or video. It lands here. | Browse Home |
| Playlists | No playlists yet | Make a playlist from any video or from the Library. | Open Library |
| Inbox | No activity yet | Likes, comments and new followers will show up here. | Find people |
| Catch-up | You are all caught up | New uploads from your channels will collect here. | Go to Home |
| Subscribed | No subscriptions yet | Follow channels to see their new videos here. | Find channels |
| Search start | Search Vela | Try a name, a tag or a topic. | - |
| Search no results | Nothing for "{query}" | Check the spelling or try a shorter word. | Clear search |
| Profile posts | No posts yet | Share a photo, a short or a video. | Create |
| Comments | No comments yet | Be the first to say something. | - (focus composer) |
| Moods | This mood is quiet | Not enough items for {mood} yet. Try another mood. | For you |

**Error.** Inline, not a full page. A row with an alert icon, one sentence, and a Retry text button. Example: "Could not load more items." Toast for action errors: 3.5s, bottom center above the bar, `--surface-3`, 14/500.

**Offline.** A 32px bar under the top bar: "You are offline. Saved items still open." Offline pages come from the PWA cache. Actions queue in local storage and show a small clock icon until synced (demo mode never needs sync).

**Not found.** One card in the content area: Sail V mark, "This page drifted away", a Secondary "Go home" button.

## 11. Accessibility

- Text contrast: 4.5:1 minimum for body, 3:1 for large text and icons. The Flare button with `--on-accent` text passes on both themes.
- Focus ring: 2px `--accent` outline with 2px offset. Visible on keyboard only (`:focus-visible`).
- Every icon button has an `aria-label`. Sheets and modals have a label and trap focus.
- Video controls are real buttons with labels. Captions toggle is always in the player. Muted autoplay by default.
- Keyboard: all controls reachable by Tab. Shorts and video shortcuts do not fire while typing in an input.
- Motion: respect `prefers-reduced-motion`. No flashing above 3 times per second.
- Alt text: every image has alt. Decorative images use empty alt.
- Text zoom: layout holds at 200% browser zoom. Type uses rem.

## 12. Voice and content

- Labels are short and plain: Save, Not interested, Add to playlist, Copy link.
- Buttons say what they do: "Save to Library", not "Done".
- Numbers: 1.2K, 34.5K, 1.2M under 10 million, 12M above. Shorts show likes and comments; long videos show views and age.
- Demo content is real: real free-license photos and clips, real names for fictional creators, real captions. No grey boxes, no lorem ipsum, no "User 1".
- Tone has no hype. No exclamation marks in system text.

## 13. Do and do not

**Do:**

1. Keep the shell neutral and let media carry color.
2. Use Flare for one verb per view, with `--on-accent` text on fills.
3. Use the inverted chip for the active filter.
4. Show format with card shape and a small label on the media.
5. Snap only in the Shorts tab. Every other feed scrolls normally.
6. Use one comment component and one library for all formats.

**Do not:**

1. Do not use purple gradients, glass cards, blur blobs or big empty heroes.
2. Do not use white text on a Flare fill.
3. Do not invent a third font or a second icon family.
4. Do not show both a rail and a bottom bar.
5. Do not add a gesture without a visible button twin.
6. Do not fill space with fake data or lorem ipsum.
## 14. Compact pass (piece 27)

Source: research sheet `vela-research-compact-ui.md` (2026-12-30) plus the Gen Z add-on of the same day. The numbers from Instagram, YouTube, X and TikTok below are estimates from screenshots and teardowns. Treat them as targets, not facts.

### 14.1 Research numbers and Vela values

| Item | Instagram | YouTube | X | TikTok | Vela (piece 27) |
|---|---|---|---|---|---|
| Top bar | ~48 | ~56 | 52-56 | 48-56 | 48 + 1px line (49 measured) |
| Tabs / mood row | ~44 | ~48 | ~44 | 44-48 | 44 home tabs, 32 mood chips |
| Bottom bar | ~49 | ~56 | 49-52 | 49-56 | 48 + 1px line (49 measured) |
| Body text | 14 | 14-16 | 15 | 14-16 | 14 |
| Secondary text | 12-13 | 12-13 | 13 | 12-13 | 12 (meta), 13 (body-sm) |
| Caption | 13-14 | 12 | 13 | 14 | 14 (posts), 13 (cards) |
| Chips | 28-32 | 32 | 30-32 | 28-32 | 32 (trending chips 32, sort pills 30) |
| Buttons | 32-36 | 36-40 | 32-36 | 40-44 | 32 small, 36 medium (primary), 40 large |
| Radius (controls) | 8 | 8-12 | 8 | 4-8 | 8 (rows, fields, chips, buttons), 10 (sheets, media) |
| Icons | 20-24 | 24 | 18-20 | 24-28 | 20 (nav 22), 1.8 stroke |
| Avatar (feed) | 32 | 32-40 | 40-48 | 48-56 | 32 |
| Gutter | 12-16 | 12-16 | 12-16 | 12-16 | 16 (14 at 320) |
| Row padding | 10-14 | 8-12 | ~12 | 8-12 | 10-12 |
| Page title | - | - | - | - | 16 phone, 20 at 768+ |
| Section heading | - | - | - | - | 16 |

### 14.2 Rules from this pass

- **One accent.** Burgundy `#7E1F31` in light and dark (dark text accent `#B84A5E`). No second accent colour.
- **No capsule buttons.** Controls use 6 to 10px corners. Avatars stay round. Pills as long rounded rows are gone.
- **Type.** Body 14, secondary 12 to 13, page titles 16 on phone and 20 at 768px, section headings 16, card titles 13 to 14. No 18px body.
- **Lines, not boxes.** 1px neutral lines, no card shadows, no gradients, no glass. Home cards and list rows sit on the page.
- **Inputs never glow.** A text field never shows a ring on tap or focus. The 2px accent ring shows for keyboard focus only (`:focus-visible`).
- **Top bar is fixed in place.** It stays at the top at every scroll position, no hide, no animation. It has the Grand Hotel "Vela" wordmark, search and messages, and no app icon.
- **Gutter.** One 16px page gutter on every screen, 14px on 320 wide phones. Every card, heading and divider starts on that line.
- **Tap targets.** Every icon button keeps a 44px invisible tap area even when the glyph is 20 to 22px.
- **Motion.** 160 to 300ms. Every animation turns off under reduced motion. No tap sounds.

### 14.3 Gen Z's five choices

1. Hashtags stay inline inside the 2-line caption clamp.
2. The sound disc shows on phones only and is hidden at 768px and up.
3. Following is the last mood chip and filters Home to accounts you follow (Home still opens on For you).
4. The search field has 6px corners.
5. Explore and Trending headings are 16px on phones and 20px on desktop.

### 14.4 Home "You might like" (add-on)

The grey 3-column card is gone. After the 12th Mix card a plain row shows three 3:4 thumbs in a tight grid, one 13px title line each, a 13px "You might like" heading and the quiet "Not for me" action. No card box, no "Because" line per item, no cut off column. Measured height dropped from 443px to 330px at 390 wide.

### 14.5 Comments (add-on)

- Background is pure white (`#FFFFFF`) in light and pure black (`#000000`) in dark, like X and YouTube. The sheet uses the same surface as the comment list, with one 1px top line and no rounded grey box.
- Row: 32px avatar, 13px bold name, 14px comment under the name, 12px time and Reply inline, 18px heart on the right with a 12px count. Long press or right click opens the actions menu. Tap does nothing loud.
- Sort: plain "Top" and "Newest" pills, 30px high, 6px corners, no track.
- Composer: 40px field, 14px text, 1px line, transparent fill, no glow. Send 36px.
- Replies indent 36px with a thin left thread line.
- Watch preview and the Post inline comments use the same surface and row.

### 14.6 Quiet dopamine

- Double tap heart pops at the tap point for about 220ms (small burst 700ms, no confetti, no sound).
- Counts roll 200ms when they change. K and M numbers.
- Like, save and follow icons spring 1 to 1.18 to 1 in 220ms, burgundy.
- `navigator.vibrate(8)` on Android for like, save and follow (silent where unsupported).
- Follow flips to Followed with a check. A 3.5s toast says "You will see more from @handle" with Undo.
- Red dot badges are 16px and still, with a 1s bounce only when the count goes up.
- New items get a small burgundy "New" dot; a "New posts" chip slides in (200ms) and scrolls back to the top.
- Posting shows the success check and "Posted", then opens the new post. Saving to a shelf keeps the Saved state.
- Empty states are one small icon, a 14px title, one 13px line and a 32px button. Skeletons keep the card shape.

### 14.7 Security items

- `index.html` carries a Content Security Policy meta tag (`default-src 'self'`, self scripts and styles with inline styles allowed for the theme script, images and media from self, data and blob, `object-src 'none'`, `base-uri 'self'`, `form-action 'self'`).
- Every `target="_blank"` link has `rel="noopener noreferrer"` (and `nofollow ugc` on the profile link).
- Every text field has a `maxLength` cap: shared `Input` defaults to 200, display name 40, handle 25, bio 150, link 200, search 100, sound search 60, quote 500, comment 500, chat and captions keep their own limits.
- Saved state reads (`vela:v2` in `src/lib/storage.ts` and the inline theme script) are wrapped in try/catch and validate the envelope version and shape, so corrupt data falls back to the seed instead of blanking the app.

### 14.8 Measured values (dev build, 2026-12-31)

- Top bar 49px on Home, Watch, Explore, Inbox, Profile and Settings at 390 and 1440. Bottom bar 49px where shown.
- Page titles: 16px on phones, 20px at 768px and up (Watch, Explore, Trending, Profile, Mood, Tag). Home tabs 44px, mood chips 32px, trend chips 32px, sort pills 30px.
- Primary and follow buttons 36px, small chips 32px, search field 40px with 6px corners, comment composer 40px.
- Body 14px, secondary 12 to 13px, meta 11 to 12px on every screen.
- Gutter 16px at 390, 768 and 1440, 14px at 320. Horizontal overflow 0 at 320, 390, 768 and 1440 on Home, Watch, Shorts, Explore, Inbox, Profile and Settings.
- Console errors 0 in all screenshot and measurement runs.
## 15. Communities and groups (piece 28)

Small spaces people join, each with its own feed, rules and moderators. Same compact kit as piece 27: 14px body, 49px bars, 32px chips, 6 to 10px radii, 16px gutter, 1px lines, no shadows or gradients, burgundy `#7E1F31` as the only accent. Local data only.

### 15.1 Routes and layout

- `/communities`: page title 16 phone / 20 desktop, New community button on the right of the header, a 44px search field, then Your communities and Suggested for you. Each row is a 56px cover thumb, name 14px semibold, topic and member count 12px, description 14px in one line on the list, and a 44px Join pill on the right. Search replaces the two lists with one results list.
- `/c/:slug`: cover banner 96px phone / 160px desktop (rounded 6px card edge with a 1px line at 768 and up). Name 16px phone / 20px desktop, topic and member count 12px, Join pill 44px right of the name. Action row of 44px controls: bell (members only), Invite, About, and Settings in accent for the owner and moderators. Composer row "Post in <name>" with a pencil glyph and "Write" in accent. Rules card, then a New / Top tab row (44px, 2px accent underline) with the post count, then PostCard list.
- `/c/:slug/about`: Back link, cover 96 / 160, name and meta, description at 14px with 1.35 line height, one meta line (started date, privacy, approval, who can post), bell and Settings, then the rules card, Moderators card, Members card (other members) and the invite card.
- `/c/:slug/settings`: 44px Back link, Settings title, meta line with owner name, then card sections: Details (name 40, topic, description 500, cover tiles), Rules (up to 10 inputs of 200, add and remove), Posting and privacy (approval switch row, who can post, privacy), Moderators (list with Owner tag, Remove buttons, Make moderator list from current members). Everyone else gets one empty state "Moderators only" with a button back.
- `/c/new`: step dots and "Step 1 of 3" line, one question per step, a fixed bottom bar with Cancel or Back and Next, then Create community on the last step. Step 2 rules start with one row and Add rule stops at 10. Step 3 cover tiles are 4 across (Plain plus 8 photos) and privacy is two radio rows.

### 15.2 PostCard additions

- Community tag: 12px accent text with a 12px people glyph, placed between the author header and the caption, 44px tall tap area through negative margin so the card keeps its height. Shown on every post with a community id (community feeds, Home, Explore, Search, post page).
- Pinned label: 12px "Pinned by a moderator" line with a pin glyph above the header, only in the community feed for pinned posts.
- Post options sheet adds Pin or Unpin and Remove post for moderators of that community, and Report post for any community post.
- Removed community posts are filtered out of every selector, so they leave Home, Explore, Search and `/p/:id`.

### 15.3 Sheets and states

- Remove sheet: radio rows built from the community rules plus "Other reason" with a 200 character textarea, a danger Remove post button (disabled until a reason is picked).
- Report sheet: rule reasons ("Breaks rule N" plus the rule text) and three generic reasons. One tap saves the report and shows a toast.
- Invite card: read-only link field, 44px Copy and 44px Share to a chat, plus one plain sentence that the local demo link works on this device only. Share opens a 44px people list and sends the link as a text chat message.
- Empty states keep the piece 27 compact form: small accent icon, 14px title, one 13px line, one 44px button (community not found, moderators only, no posts yet, no search match).

### 15.4 Numbers measured (dev build, 2026-12-31)

- Overflow 0 at 320, 390, 768 and 1440, light and dark, on `/communities`, `/c/slow-coffee`, `/c/slow-coffee/about`, `/c/slow-coffee/settings`, `/c/new`, plus the invite banner, the non-moderator settings guard, Explore and Search suggestions at 390 and 1440.
- New controls are 44px tall: Join pill (92px min width), bell, Invite, About, Settings links, composer row, New and Top tabs, rule accept button, Copy, Share to a chat, Save buttons, cover tiles, create-step buttons, list rows in sheets. The community tag is 12px text in a 44px tap area. PostCard keeps its piece 27 action sizes (36px buttons and 36px icon buttons).
- Cover 96 phone / 160 at 768 and up; name 16 phone / 20 at 768 and up; tag, topic and member count 12px; description and rules 14px at 1.35 line height.
- 56 `piece28-*` screenshots in `docs/screenshots`; 0 console errors in every run.

### 15.5 Data

- `vela:v3` holds the main state. `vela:v2` is accepted once on read and removed on the first write. `vela:communities:v1` holds `{version: 1, communities, memberships, posts, removals, reports}` separately, so a damaged communities value cannot take the rest of the app down. Every list is shape-checked on read; a bad shape returns null and the store falls back to the 8 seed communities and default state.
- Seed: Slow Coffee Club (Coffee, owner Maya, 3 moderators including the local user), Small Kitchen Suppers, Film Grain, Morning Miles, Weekend Campers, The Reading Chair, String and Vinyl, Window Sill Plants (request to join). Each has 4 rules and 3 posts from real seed people, using bundled photos. Member counts are the real member list lengths (6 to 8).
- Suggested communities order: topics from followed tags, likes, saves and watch history first, then other public communities not joined; joined communities never appear; each appears once.

## 16. Type scale and phone feedback (piece 29)

Source: the piece 29 feedback brief and context pack of 31 Dec 2026, plus the owner screenshot from Brave on Android (Search, Suggested communities). This section replaces the type numbers and the community row numbers from sections 14 and 15.1. Layout stays compact: bars 49px, chips 32px, gutter 16px, radii 6 to 10px.

### 16.1 Type scale (rem, 16px root)

All type tokens are rem, so 200% text resize (WCAG 1.4.4) scales every screen. At the default 16px root the sizes are:

| Token | rem / line height | px at 16 root | Use |
|---|---|---|---|
| display | 1.5rem / 1.875rem | 24 / 30 | Desktop page titles (768 and up) |
| title-1 | 1.25rem / 1.625rem | 20 / 26 | Phone page titles |
| title-2 | 1.125rem / 1.5rem, 1.25rem / 1.5rem at 768 and up | 18 / 24 phone, 20 / 24 desktop | Section headings |
| title-3 | 1rem / 1.375rem | 16 / 22 | Card headings, large numbers |
| body | 0.9375rem / 1.375rem | 15 / 22 | Post captions, comments, rows |
| body-sm | 0.875rem / 1.25rem | 14 / 20 | Names, chip labels, shelf titles |
| meta | 0.8125rem / 1.125rem | 13 / 18 | Time, handles, counts, hints |
| micro | 0.75rem / 1rem | 12 / 16 | Tags, badges, floor (never 11px) |
| nav | 0.75rem / 1rem | 12 / 16 | Bottom bar labels |
| overlay-user / overlay-text / overlay-meta | 0.9375rem, 0.875rem, 0.75rem | 15 / 14 / 12 | Shorts and story overlays |

- Measured in dev at 390 and 1440: page title 20px/26px phone and 24px/30px desktop (Explore, Watch, Trending, Profile); section headings 18px/24px phone and 20px/24px desktop (Search, Communities, Explore communities, Trending boards); comments 15px body, 14px semibold name, 13px handle, time and Reply; zero text under 12px on all 12 checked screens at 320, 390, 768 and 1440.
- Chip labels are 14px. Chips stay 32px tall; the tap area is 44px through a pseudo-element that adds 6px above and below, so rows keep their height. Mood row items are 44px tall with 14px labels.
- Tap targets fixed in this pass: comment sort pills (now 44px), Settings segmented options (32px look, 44px hit), inbox "Mark all read" (44px), plain sound credit links, short clip Follow button, post photo dots (44px hit area).
- Section headings moved to `text-title-2`: Search (Recent searches, Suggested communities, Trending searches, each result group), Communities (Your communities, Suggested for you, search results), Explore ("Communities for you"), Trending (Hashtags, Sounds, Creators, Posts), Watch (Comments). Card headings use `text-title-3` (rules, invite, about and settings cards).

### 16.2 Community rows

- One row: 48px cover thumb, community name at 15px semibold with two lines allowed (no cut-off "Small Kitchen Su..."), topic and member count in one 13px secondary line, and a compact 36px Join / Joined button (76px minimum width, 14px label). Row is 68px minimum height.
- No description paragraph on the card. The description lives in the About tab, which is linked from the community header. Rows are divided by 1px lines, no card box.
- Applies to Suggested communities (Search start and Explore), /communities (Your communities, Suggested for you, results) and community search results.

### 16.3 Search, Explore, Trending and community search

- Search header: 44px search field with a 44px round filter icon button on the right when there is a query. The compass link and the "Sort" header row are gone.
- Result types are one sideways row of 32px chips (All, Videos, Posts, Shorts, People, Sounds, Hashtags) with counts inside each chip. The active chip is solid and scrolled into the middle of the row on change.
- The filter icon opens a small sheet with real controls: Sort by (Relevance, Newest, Most liked, Most viewed), Type (All, Videos, Photos, Shorts), People (Anyone, People you follow), Watched (Any, Watched, Not watched), Length (Any length, Under 1 min, 1-3 min, Over 3 min), When (Any time, This week). Footer has Reset and Show results. A small accent dot on the icon shows when sort or filters are active; the active filter line stays, with Clear filters.
- Explore: same round icon button in the header opens a sheet with Sort by (For you, Most viewed, Newest) and Type (All posts and clips, Videos, Shorts, Posts), applied to the existing feed.
- Trending: same icon opens a sheet with Sort boards by (Trending default order, Most views, Most posts), applied to every board.
- /communities: icon right of the community search field opens a sheet with Sort by (Most members, Newest, A to Z), applied to suggestions and results.
- No row whose only job is the word "Sort" or "All" remains.

### 16.4 Home "You might like" and phone polish

- Rebuilt as a quiet shelf after the 12th Mix card: 15px semibold heading with a small "See all" link to /explore, a horizontal scroll row of 116px wide 2:3 covers with an 8px gap, one 14px title clamped to two lines. No grey panel, no bordered box, no dividers.
- Per-item three-dot button (44px hit area, 28px circle glyph) top right of each cover opens a sheet with "Not interested in this post" (saves notInterested, removes the cover, toast) and "Hide this shelf for a week" (existing action, toast). The shelf now asks for up to 8 items instead of 3.
- Trending strip: 14px semibold heading, 32px tag chips in a 44px tall row with 16px start padding, 44px dismiss button.
- Mood chips are 44px tall with 14px labels. Post captions are 15px. Post photo dots are inside 44px tap areas.
- Community composer: when the person has joined, has rules and has not accepted them yet, one 13px line sits under the composer: "Read the community rules once before your first post." linking to the About tab. The rules card before the first post and the accept-once button stay.

### 16.5 Measured values (dev build, 2026-01-01)

- Overflow 0 at 320, 390, 768 and 1440 on Home, Explore, Trending, Search start, Search results, Communities, Community, Inbox, Profile, Settings, Watch and Shorts, plus the Home shelf. Zero text under 12px, 0 console errors.
- Overflow 8 found at 768 on Search results from the filter status action margin and fixed; overflow 16 found on the phone Home shelf row from a negative margin and fixed.
- 34 `piece29-*` screenshots in `docs/screenshots` (12 screens at 390 light and 1440 dark, plus shelf, shelf menu, search results, hashtag chip scroll, search filter sheet and comments at both sizes).
- Local build `index-D5-M7i8w.js` 575.47 kB (173.40 kB gzip), precache 88 entries (1251.79 KiB). tsc 0 errors, eslint 0 errors (7 old fast-refresh warnings).

### 17. Studio: creator dashboard (piece 30)

**17.1 Routes.** `/studio` is the creator dashboard in the normal shell (back top bar, title "Studio", bottom bar stays). The CapCut style editor moved to `/studio/edit` with its fullscreen shell; `/studio?draft=...` redirects there, and Upload and Activity links point to the editor path. Studio opens from a chart icon on the own profile header (next to Saved library) and from a Studio row in the own profile account menu.

**17.2 Range pills.** Sticky under the top bar at `top: 49px`. 7 days, 28 days, 90 days, default 28. Lifetime is added only when the local profile is 30 or more days old. Pills are 32px tall with 44px hit areas, 8px radius, active pill solid text color on background, inactive surface with a line border. The selected range is kept in `?range=`. The time zone label sits on the right at 768 and up, and under the pills on phones.

**17.3 Cards.** KPI cards: radius 12 (`rounded-xl`), padding 16, label 13px with a 15px icon, value 24px bold, delta 13px. Grid is 4 across at 1024 and up (each card min 220px), 2 at 480 to 1023, 1 below 480. Chart and engagement card sit in a 2 to 1 desktop row, engagement below the chart at 768 and down. Best time and Top content are full width cards. All cards use the same surface and line tokens as piece 29.

**17.4 Line chart.** Plain SVG at measured container width. 200px tall at 768 and up, 160px on phones. Three y grid lines with 12px labels, accent 2px line, 2.5px dots when the range has 31 days or less, first, middle and last date on the x axis at 12px. The wrapper has `role="img"` and a text summary; a `.sr-only` wrapper holds the daily table. The table sits inside a `div.sr-only` because a table box with `.sr-only` directly on it can widen the page.

**17.5 Sparklines.** 60 by 24 SVG in each KPI header when the range covers 7 or more days. Line only, accent color, 1.5px stroke, baseline in the line color, `role="img"` with a peak summary. Followers sparkline is the running net total clamped at 0.

**17.6 Engagement card.** Shows the rate at 24px bold and the formula, then four rows with icon, label and count for likes, comments, saves and shares. Below 100 views it shows "Not enough views to show this rate yet." with the current views and the formula.

**17.7 Best time heatmap.** 7 rows (Mon first) by 24 columns, 2px gaps, 28px day label, cells 14px tall on phones and 16px at 768 and up. Fill is the accent color mixed into the surface color at 16% to 100% by count relative to the busiest hour. Zero cells use the surface 2 color. Hour labels 00, 06, 12, 18, 23 below at 12px and a Fewer to More legend. The wrapper has `role="img"` with a summary; a hidden table lists non-zero cells. The card shows one sentence with the best weekday and 2 hour window and the sample size.

**17.8 Top content.** Desktop: a real table, header buttons 44px tall with an arrow glyph and `aria-sort` on the active column, rows 14px, title link with a 32px hit height. Phone: sort chips 32px tall with 44px hit areas and `aria-pressed` whose label says to tap again to reverse; rows are stacked with title, date and kind, and one counts line. Shows 5 rows then "See all (n)" / "Show fewer". Export CSV button is 44px tall and disabled when there are no rows.

**17.9 Settings.** Data gets "Clear analytics data" with the same two step Sheet confirm as the other data actions; its row description shows the live event count. Account gets a "Studio time zone" select (h-11) with Asia/Kathmandu first and the common zones plus UTC; changes save at once.

**17.10 Measured values (dev build, 2 Jan 2027).** Overflow 0 at 320, 390, 768 and 1440 in light and dark on the loaded dashboard (heatmap visible). No text under 12px. Interactive controls 32px or taller (range pills and sort chips carry a 44px pseudo hit area; table header buttons 44px). 0 console errors. 90 browser checks pass, 0 fail. 18 `piece30-*` screenshots. Local build `index-CZWAy_ns.js` 579.81 kB (174.81 kB gzip), precache 91 entries (1289.74 KiB).

### 18. Broadcast channels (piece 31)

**18.1 Routes and entry points.** `/channels` and `/channel/:handle` in the normal shell with a back top bar ("Channels", "Channel"). Entry points: the Channels row at the top of Inbox, Messages; a "Channel" button on any profile that has a channel (own profile too); Studio ("Start a channel" with 100 or more followers, "Your channel" once it exists, an honest reason below 100); and the About this channel item in the channel overflow menu. The composer is owner only and sits under the creator panel; no editor, no drafts, no schedule.

**18.2 Look and rows.**
- Channel rows in `/channels`: 64px tall rows, avatar 40, name 15px semibold, last post preview 13px with time, unread dot 8px and count badge 18px high, micro 12px "Demo" tag, "Muted" micro tag when muted. Invites use the same row with 32px Accept and Dismiss buttons. "From people you follow" rows use the same size with a 32px Join button. A row menu button (32px) opens alerts All / Some / None, Mute or Unmute, and Leave.
- Channel header: avatar 48, name 15px semibold with Demo / Your channel tag, handle link as a 32px tall tap target, member count 13px, description 14px. Controls are 32px tall outlined buttons: bell showing the current level, Mute or Muted, Leave, and the 32px overflow button. Join channel is a primary 32px button.
- Post card: meta line 13px with relative time, kind and Demo tag, then optional 15px text, media at full column width with 10px radius, voice player with a 40px play button and a 12px time row, poll rows 44px tall with filled bars and percent plus a 13px footer (votes, closes in N hours or Closed, Close poll for the owner), link card with host 13px, title 15px semibold and 2 line note 13px, and a reaction row of 32px tall emoji count buttons with a 32px add button that opens a six emoji picker of 40px buttons. No reply or comment box.
- Creator panel: four 2-column (4-column from 640px) stat cells with 16px semibold values and 12px labels, the top post cell, and the Invite button. Composer: 64px minimum textarea 15px, 32px mode buttons, 36px builder inputs, 12px counter and hint text, 32px Send.
- Inbox Channels row: 56px, 40px radio icon in an accent-soft circle, "Channels" 15px semibold with an 18px badge, preview 13px, chevron. It sits above Requests and the search field, never inside the DM list.
- No capsules, no big cards, no shadows, one burgundy accent. Every control has an aria label; the bell level is announced through a live region and a toast; Escape closes menus and sheets.

**18.3 Unread and alerts.** Unread for a channel is the count of posts newer than `lastReadAt ?? joinedAt`, only for joined members, zero when muted. Opening the channel page sets `lastReadAt` to now. Unread feeds the row badge and dot, the Inbox Channels row, the Messages tab count, the TopBar messages badge, BottomBar and SideRail totals (sum of tabs). Activity rows appear only for joined, unmuted channels with bell All or Some, one per post created after the join; the text adds the distinct people who reacted. Bell None or mute removes them. "Mark all read" and the channel page clear them.

**18.4 Data.** `src/lib/channels.ts`, key `vela:channels:v1`. Missing key: seed data in memory until the first write. Corrupt or wrong-shape: empty data, a one-line hint on `/channels`, the channel page and Studio, and Reset channel data in Settings, Data. Invites are capped at 50 records and one per channel on load and write. Media is stored as data URLs with caps (photo resized, video 2 MB file, voice 60 s). Polls close 24 hours after posting or when the owner closes one. Reactions are fixed at six. Percentages are guarded at zero votes and the 7 day join rate shows "No base yet" at zero base. No numbers are faked.

**18.5 Numbers measured (dev build, 2 Jan 2027).** Playwright headless shell at 320x720, 390x844, 768x1024 and 1440x900, light and dark, 7 pages (`/channels`, Maya channel as member, own channel as owner, Inbox Messages, Inbox Activity, Studio, own profile): 56 runs, max horizontal overflow 0px, smallest rendered text 12px, 0 text under 12px, 0 console errors, all new tap targets 32px or more. One pre-existing 239x18 profile link remains on the profile page. 18 `piece31-*` screenshots in `docs/screenshots`.

**18.6 Checks and open questions.** See `docs/PLAN.md` piece 31 for the 84 flow checks and the list still needing Gen Z: meaning of Some, owner reacting and voting, one invite per channel ever, 24 hour polls, 30 day history, voice and 2 MB video limits on a real phone.
