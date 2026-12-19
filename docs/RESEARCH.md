# Vela Research

This file records what TikTok, Instagram and YouTube do today. It covers phone, tablet and desktop. It ends with what Vela should borrow and what it should avoid.

## How to read the numbers

The three apps do not publish full design specs. Meta and TikTok publish brand colors and some behavior rules. Google and YouTube publish brand colors and design essays. Most layout sizes below come from measured web pages or public UI reconstructions. Each number is marked as one of these:

- **Official**: from the company's own brand page, help page or blog.
- **Measured**: read from the live web page or an app teardown.
- **Reconstructed**: from a public design breakdown. It is close, not exact.

Apps also test new layouts on small groups. A tab order can differ between two phones. Treat these numbers as a base, not as a law.

---

## 1. TikTok

### Colors

| Role | Dark | Light (web shell) | Source type |
|---|---|---|---|
| Canvas | `#010101` (near pure black) | `#FFFFFF` | Reconstructed |
| Raised sheet | `#161823` | `#F1F1F2` | Reconstructed |
| Input fill | `#2F2F2F` | `#F1F1F2` | Reconstructed |
| Text primary | `#FFFFFF` | `#000000` | Measured |
| Text secondary | `#E5E5E5` or white at 60% | `#161823` at 75% | Reconstructed |
| Text on video | white at 88% and 100% | same | Measured |
| Brand rose | `#FE2C55` | `#FE2C55` | Official web token |
| Rose hover | `#EA284E` | `#EA284E` | Measured |
| Brand cyan | `#25F4EE` | `#25F4EE` | Official brand color |
| Follower pill fill | white at 15% | n/a | Reconstructed |
| New brand colors | Glint `#2DCCD3`, Blaze `#F1204A`, Thrive `#033624`, Shimmer `#BAF6F0`, Dawn `#EDBBE8`, Glow `#FBEB35` | same | Official brand hub |

TikTok is dark first. The phone feed is close to pure black so the video is the only color on screen. Rose is a verb color. It marks Like, Follow, the active tab, the progress bar and the Create badge. Cyan stays behind the wordmark and the Create button. The newer brand hub adds more colors, but the product still runs on rose and cyan.

### Navigation

- **Phone bottom bar:** 48px tall plus the safe area. Five slots: Home, Friends or Discover, Create, Inbox, Profile. The second slot changes by rollout and region. Labels are 10px, 600 weight. Active is white, inactive is white at 50%. Inbox gets an 8px rose dot for unread items. This is reconstructed from an iOS breakdown; the help pages confirm the slot variation.
- **Create button:** 44 by 30px, 8px radius. A white core with a cyan layer shifted left and a rose layer shifted right. A black plus sits on top. This is the chromatic glitch look from the wordmark.
- **Feed top tabs:** For You and Following, centered, white text with a short underline on the active tab. Search sits top right.
- **Desktop:** TikTok shipped a desktop build with a moved navigation bar, a refreshed For You feed, an Explore page, full-screen Live and a floating player. The layout is not documented in detail.

### The swipe feed

The video fills the whole screen, edge to edge. Video passes under the status bar and home indicator. The UI sits on top.

- **Right action rail:** creator avatar (48px circle with a follow badge), Like, Comment, Bookmark, Share, then a spinning sound disc (44px, one turn every 6s). Glyphs are about 32px with a 48px hit area. Items stack with a 24px gap. Counts sit under each icon at 13px, 700 weight. The rail is 12px from the right edge.
- **Bottom-left text block:** 16px from the left. `@username` is 16px, 700 weight. The caption is 15px, 400 weight, with hashtags in 700 weight. The caption clamps at two lines with "more". The sound line is 13px, 500 weight and scrolls like a ticker. The block is about 65% of the screen width so it clears the rail.
- **Legibility:** every label over video has a `rgba(0,0,0,0.4)` text shadow, 1px down and 4px blur. This is a hard rule in the breakdown.
- **Progress bar:** 2px tall at rest, 4px while scrubbing. Track is white at 30%, fill is rose.
- **Double tap:** a large rose heart appears where the finger landed. It grows from 0 to 1.4 to 1.0 in about 400ms, then fades in 200ms. The peak is about 120px.

### Comments

A sheet rises from the bottom. It takes about 75% of the screen and has a 12px top radius. The background is `#161823`. A grabber sits at the top. The header is 48px tall with a title like "Comments (1,234)" and a close button. Rows have a 36px avatar, a bold username and 14px comment text. The like icon is 18px on the right. The composer is pinned to the bottom, 44px tall, `#2F2F2F` fill, 4px radius.

### Type and shape

- **Font:** TikTok Sans, made with Grilli Type. It replaced Proxima Nova. It has open letterforms and a larger look at the same size.
- **Scale:** 11 to 24px. Weights are 400, 600 and 700. The feed never shows a headline above 17px, because the video is the headline.
- **Spacing:** 4px base. Steps: 4, 8, 12, 16, 20, 24, 32, 48, 64.
- **Radii:** 4px is the signature soft corner for buttons, inputs and chips. 8px for the Create button and preview cards. 12px for sheet tops. Circles for avatars and the sound disc. Full pills are rare.
- **Buttons:** Follow is 28px tall with a 4px radius. Rose fill with white text when not followed. White at 15% with white text when followed. Pressed state scales to 0.95. Main sheet buttons are 48px tall, full width, 4px radius.
- **Chips:** hashtag chips are transparent with a 1px border at white 20%. Text is 13px, 600 weight. Selected chips turn rose.

### Gestures and states

- Double tap to like. Press and hold for options like "Not interested". Tap comment to open the sheet.
- TikTok uses a deliberate "Refresh your For You feed" setting. Pull to refresh on the feed is not a core gesture.
- Loading and empty states: no public spec. Design them from the live app.

### Best and weak

**Best:** The feed is the app. One video, one thumb, one screen. The action rail puts every reaction under the thumb. Rose is used with discipline, so the main action is always clear. The 4px corner gives a soft but sharp look that is not a generic pill.

**Weak:** Overlay text fights with bright video. The right rail covers the footage. Tab names and positions change between users. Hashtag chips and buttons are low contrast.

---

## 2. Instagram

### Colors

| Role | Light | Dark | Source type |
|---|---|---|---|
| Canvas | `#FFFFFF` | `#000000` | Measured |
| Soft canvas | `#FAFAFA` | `#121212` | Reconstructed |
| Input / surface 2 | `#EFEFEF` | `#1A1A1A` | Reconstructed |
| Elevated surface | `#FFFFFF` | `#262626` | Reconstructed |
| Border | `#DBDBDB` | `#363636` | Measured |
| Text primary | `#262626` or `#000000` | `#FFFFFF` or `#F5F5F5` | Reconstructed |
| Text secondary | `#8E8E8E` | `#A8A8A8` | Reconstructed |
| Text soft | `#737373` | `#A8A8A8` | Reconstructed |
| Action blue | `#0095F6` | `#0095F6` | Reconstructed, widely seen |
| Landing button blue | `#4A5DF9` | n/a | Measured on the logged-out web page |
| Link | `#00376B` | `#E0F1FF` | Reconstructed |
| Like red | `#ED4956` | `#ED4956` | Reconstructed |
| Verified badge | `#0095F6` | `#0095F6` | Measured |

**Story ring gradient.** Meta lists five official brand colors: `#FFD600`, `#FF7A00`, `#FF0069`, `#D300C5`, `#7638FA`. It says the gradient is dynamic. A common classic ring is `#FEDA77`, `#F58529`, `#DD2A7B`, `#8134AF`, `#515BD4`. A seen story uses a plain gray ring.

Instagram is neutral first. The UI is black, white and gray. Color appears in five places: logo, story ring, like heart, verified badge and the main call-to-action.

### Navigation

- **Phone bottom bar:** five icons, 24px, filled when active, outline when not. The order has changed over time. The older order was Home, Search, Reels, Shop, Profile. A newer order puts Home first, Reels second, and DMs in the center, with Search and Profile around them. The home tab holds both stories and the feed.
- **Home top area:** a Stories tray sits above the feed. Recent tests add feed choices like All, Friends and Latest. These are not the same for every user.
- **Profile:** 96px avatar with a gradient ring drawn at 111px, measured on the web profile page. The ring is drawn on a canvas, not with CSS. A 12px blue verified badge sits next to the name. A tab row for Posts, Reels and Tagged is about 44.5px tall. The grid is three columns. On a 375px screen, tiles measured 124 by 165px, so the new grid is tall, not square. The gutter is 1px.
- **Desktop:** a left sidebar replaces the bottom bar. The feed is a centered column with no right column at most widths. A redesign added a collapsible side panel and a wider layout.

### Feed, Stories, Reels and comments

- **Home post:** header (avatar, name, menu), then full-width media, then action row (Like, Comment, Send, Save on the right), then the likes line, caption and a comment preview. Icons are 24px. This is the classic pattern and it is still the base.
- **Stories viewer:** tap right to go forward, tap left to go back, hold to pause, swipe down to close. Swipe right from the feed also starts a Story. A fixed progress bar sits at the top.
- **Reels:** full-bleed vertical video. On a 375px phone the video was 375 by 767px, the full width and the full height minus the nav. The page pre-mounts about 8 videos ahead and behind, muted, with no native controls. The page drives play on scroll. The Follow button is 32px tall with an 8px radius and an outline. Action icons are 24px. Caption and counts sit bottom left.
- **Comments:** a sheet on phone, a side panel next to the Reel on iPad and desktop. A feed post opens a comment panel from the Comment icon.
- **Desktop reels:** comments can sit beside the video instead of below it.

### Type and shape

- **Font:** Instagram Sans for brand moments. Body text in app is a system-like sans. No public scale exists.
- **Common sizes:** about 14 to 16px for body, 12px for meta, 24px icons. Hit targets measured about 40px, under the 44px guideline.
- **Buttons:** filled blue is rare and saved for Follow, Log in and similar main actions. Most controls are icons. The landing page button is 44px tall with a 12px radius. The Reels follow button is 32px tall with an 8px radius.
- **Shapes:** near-square media, circles for avatars, soft rounded rectangles for buttons. Instagram does not use many pills in the core feed.
- **Stories tray:** circular avatars of about 64 to 66px with a ring, 16px gap, and a name under each.

### Gestures and states

- Double tap to like. A heart pops over the media.
- Pull to refresh the feed.
- Swipe between tabs on some versions.
- Long press reorders the profile grid.
- Meta's own research on Instagram Lite found that people missed the hidden Story controls and wanted arrows. Hidden gestures cost discoverability.
- Loading and empty states: no public spec. Empty feed happens when you follow no one or there are no new posts.

### Best and weak

**Best:** Calm, neutral chrome that lets photos lead. The post card pattern is easy to read. Stories are simple and fast once learned. The three-column profile grid is a strong index. Double tap to like feels personal.

**Weak:** Black and white UI with a bright gradient can look busy. Gestures are hidden. Navigation changes often. The follow button is small. Logged-out mobile web pushes you to the app with dead ends.

---

## 3. YouTube

### Colors

| Role | Light | Dark | Source type |
|---|---|---|---|
| Canvas | `#FFFFFF` | `#0F0F0F` | Measured (official redesign) |
| Surface 1 | `#F9F9F9` | `#1F1F1F` | Reconstructed |
| Chip fill | `#F2F2F2` | `#272727` | Reconstructed, CSS extraction |
| Chip hover | `#E5E5E5` | `#3F3F3F` | Reconstructed |
| Divider | `#E5E5E5` | `#303030` | Reconstructed |
| Search border | `#C6C6C6` | `#303030` | Reconstructed |
| Text primary | `#0F0F0F` | `#F1F1F1` | Measured |
| Text secondary | `#606060` | `#AAAAAA` | Measured |
| Text disabled | `#909090` | `#717171` | Reconstructed |
| Active chip | `#0F0F0F` fill, white text | `#F1F1F1` fill, black text | Reconstructed |
| Link blue | `#065FD4` | `#3EA6FF` | Measured |
| Brand red | `#FF0033` | `#FF0033` | Official brand site |
| Logo / player red | `#FF0000` | `#FF0000` | Brand / player |
| Duration badge | black at 75% | black at 75% | Reconstructed |

YouTube's official brand red is `#FF0033`. The product still uses `#FF0000` in the logo and the player progress bar. YouTube moved the Subscribe button off red in its redesign. On the web it now uses a high-contrast monochrome fill: dark fill in light mode, light fill in dark mode, then gray after you subscribe. Red stays for brand marks, the Live pill, the unread dot and the progress bar. Some older app breakdowns still show a red Subscribe button, so check the live app before you copy it.

YouTube also has **ambient mode**. In dark mode, the watch page background picks up a soft glow sampled from the video. It is a subtle color wash, not a glass card.

### Navigation

- **Desktop top bar:** 56px tall. Menu button, logo (about 120 by 28px), a centered search field up to 640px wide with a rounded left end, a search button, a mic button, then Create, Notifications and a 32px avatar.
- **Desktop sidebar:** 240px wide. Items are 40px tall with 12px gaps between groups. Icons and labels are dark on the active item with a light gray fill. Inactive items are `#606060`. It collapses to a narrow icon rail.
- **Home chips row:** 56px tall, sticky, scrolls sideways. Chips are 8px radius, 6px by 12px padding, 14px text, `#F2F2F2` fill. The active chip flips to a dark fill with white text.
- **Desktop grid:** cards fill columns of about 310px minimum. Gaps are 16px. Thumbnails are 16:9 with 12px radius. A duration tag sits bottom right: black at 75%, 11px, 4px radius. Below it: a 28 to 36px channel avatar, a 16px title in 500 weight with a two-line clamp, then channel name and views at 13px in `#606060`.
- **Phone top bar:** logo, then Cast, Notifications, Search and a 28px avatar.
- **Phone bottom bar:** 56px plus safe area. Five tabs: Home, Shorts, Create, Subscriptions, You. Icons are 24px. Labels are 10px, 500 weight. Active icons are filled, inactive are outline. A red dot appears on Subscriptions and You for new items.

### Shorts

Shorts is a full-screen vertical feed. The layout is close to TikTok. The video fills the screen. The action rail on the right has Like (a heart, not a thumbs up), Dislike is gone, then Comment, Share and Remix. Creator, title and sound sit bottom left with a text shadow. A comment bar sits at the bottom on some builds. Subscribe shows as a small plus on the avatar. The user swipes up and down to move between Shorts.

### Watch page

- **Phone:** the player is full width at 16:9. Below it: title (18px, 600 weight), views and age (13px, gray), then a channel row with a 40px avatar, channel name, subscriber count and a Subscribe button (36px tall, 18px radius). Next comes a row of action pills. Each pill is 36px tall, 18px radius, `#F2F2F2` in light and `#272727` in dark, with a 20px icon and a 13px count. Pills are Like with a count, Dislike, Share, Save and more. Then the description box, then comments.
- **Desktop:** the player sits left and recommendations sit right. Comments sit under the player. The page adapts to the width. The player is the focus. The 2022 redesign simplified Like, Share and Download into rounded pills and turned description links into buttons.
- **Comments:** a sort chip sits above the list. Each comment has an avatar, author, time, text, like and dislike, and Reply. Replies thread under the parent with an indent. A composer sits at the top on desktop and at the bottom on phone.
- **Mini player:** when you leave the watch page during playback, a floating mini player stays above the tab bar. You can drag it, resize it with a double tap or pinch, and dismiss it to the edge.
- **Playlists:** saved under You and Library. A playlist can be filtered by All, Shorts or Videos.

### Type and shape

- **Fonts:** Roboto for body and titles. YouTube Sans for display moments. Sizes run 11 to 20px. Weights are 400, 500 and 700.
- **Spacing:** 8px base. 16px screen margin on text. Thumbnails bleed to the edges on phone.
- **Radii:** thumbnails 12px, chips 8px on desktop and full pills 34px tall on phone, action pills 18px, sheets 12px on top. YouTube says radius should scale with the size and placement of the element.
- **Chips:** 34px tall on phone. Default is gray fill with dark text. Active is a full color flip, not a tinted outline.
- **Buttons:** Subscribe is 36px tall with an 18px radius. It is a rounded rectangle, not a full pill. After you subscribe it turns gray.

### Gestures and states

- Vertical swipe in Shorts. Swipe down from the full player to shrink it into the mini player.
- Double tap on the left or right side of the player to skip. Long press for 2x speed. Pinch to zoom in full screen.
- Ambient mode is on by default in dark mode on the web and app. It is documented by YouTube.
- Skeleton loading uses gray blocks that match the thumbnail and text lines. There is no public spec, but the shape is easy to see in the app. Empty states appear on an empty playlist or a new account home.

### Best and weak

**Best:** Thumbnails and titles make scanning fast. The chip row is the clearest topic control of the three. The mini player is the best pattern for leaving a video without losing your place. Playlists are a real library, not a pile of saves. The watch page is built around one big player.

**Weak:** The watch page is dense with controls. Home is recommendation-led, so it is hard to see only channels you chose. Shorts feels like a separate app bolted on. The phone header is crowded. There is no photo format at all.

---

## 4. What the three share, and where they clash

**Shared:**

1. Dark mode is dark, light mode is light. All three keep chrome quiet and let media carry color.
2. One accent color for the main verb: rose for TikTok, blue for Instagram follow, red for YouTube brand. Red is also the like color in two of them, and like is the most common tap.
3. The bottom bar on phone has five slots with the create button in the middle. Icons are about 24px, labels about 10 to 11px.
4. Icons over video need a shadow or a gradient. Text over video needs a bottom gradient or shadow.
5. Counts are abbreviated (1.2M, 34.5K). Cards use two-line clamps. Avatars are circles.
6. Double tap to like. Sheets rise from the bottom for comments on phone.
7. All three use skeleton blocks that match the final layout instead of spinners.

**Clash:**

| Area | TikTok | Instagram | YouTube |
|---|---|---|---|
| Corner language | 4px soft corners, few pills | circles and near-square media | rounded rects and pills |
| Screen background | true black | pure black or pure white | `#0F0F0F` charcoal or white |
| Main action | rose fill | blue fill, rarely used | monochrome subscribe, red brand |
| Feed unit | full-screen video | photo card | thumbnail card |
| Density | very high on video, calm in sheets | calm | dense |
| Top area | two text tabs | stories tray | logo, search, chips |
| Create button | loud chromatic button | plain icon | plain plus icon |

**How one shell can hold all three without a mess:**

1. **One chrome, three content shapes.** Keep one background scale, one text scale, one accent and one navigation. Let the content card change shape, not the app around it.
2. **Format is shown by the card, not by a new tab bar.** A short is tall and full-bleed. A post is a media card with an action row. A long video is a 16:9 thumbnail card with a duration tag. The top tabs choose a mix, not a different app.
3. **One accent for verbs.** Vela picks one action color and keeps it for Like, Follow, Subscribe and the main button. Saved gets a second, quieter color. Everything else is neutral.
4. **One comment system.** Same sheet on phone, same panel on desktop, for all three formats. Threading follows YouTube's reply model.
5. **Bottom bar holds destinations only.** Home, Shorts, Create, Inbox, You. Feed filters and moods live in chips and top tabs. This stops the bar from growing.
6. **Desktop has one rail.** A 232px left rail replaces the bottom bar. The top bar holds search and two actions. Never show both the rail and the bottom bar.
7. **Video overlays use one recipe.** A bottom gradient from transparent to black at 70%, plus a soft text shadow. Same for all formats.
8. **One library.** Saves, watch progress, playlists and history live in one place. This is something none of the three does across formats.

---

## 5. Sources

TikTok:

- Brand colors and TikTok Sans: https://www.tiktokbrandhub.com/
- TikTok Sans launch: https://newsroom.tiktok.com/introducing-tiktok-sans
- Dark mode help: https://support.tiktok.com/en/account-and-privacy/account-privacy-settings/dark-mode
- Discovery and search: https://support.tiktok.com/en/using-tiktok/exploring-videos/discover-and-search
- For You feed and controls: https://support.tiktok.com/en/using-tiktok/exploring-videos/for-you
- Recommendation signals: https://support.tiktok.com/en/using-tiktok/exploring-videos/how-tiktok-recommends-content
- Liking, double tap, not interested: https://support.tiktok.com/en/using-tiktok/exploring-videos/liking
- Refresh the For You feed: https://support.tiktok.com/en/account-and-privacy/account-privacy-settings/refresh-your-for-you-feed
- Desktop update: https://newsroom.tiktok.com/new-features-bring-tiktok-magic-to-desktop
- Web UI breakdown: https://github.com/plugin87/ux-ui-agent-skills/blob/main/design-systems/library/tiktok/DESIGN.md
- iOS UI breakdown: https://github.com/Meliwat/awesome-ios-design-md/blob/main/design-md/social/tiktok/DESIGN.md

Instagram:

- Brand gradient: https://about.instagram.com/brand/gradient
- Brand type: https://about.instagram.com/brand/type
- Brand layout: https://about.instagram.com/brand/layout
- Visual refresh blog: https://about.instagram.com/blog/announcements/instagram-visual-refresh
- Stories help: https://help.instagram.com/899271546851408/
- Reels help: https://help.instagram.com/666412317561393/
- Double tap to like: https://help.instagram.com/500150933343536/
- Feed accessibility: https://about.instagram.com/blog/engineering/crafting-an-accessible-instagram-feed
- Instagram for iPad: https://about.instagram.com/blog/announcements/instagram-for-ipad
- Navigation changes: https://about.fb.com/news/2025/09/in-india-instagram-debuts-a-reels-first-experience-for-its-mobile-app/
- CSS analysis: https://www.projectwallace.com/blog/analyzing-instagram-css
- Measured web teardown: https://github.com/elchrysaki/social-app-teardown/blob/main/instagram/ux-ui-catalog.md
- Instagram Lite research: https://www.meta.com/design-at-meta/blog/instagram-lite-a-global-collaboration-between-research-and-design
- iOS UI breakdown: https://github.com/Meliwat/awesome-ios-design-md/blob/main/design-md/social/instagram/DESIGN.md

YouTube:

- Brand colors: https://brand.youtube/color
- New red story: https://design.google/library/youtube-new-red-color
- Redesign blog: https://blog.youtube/news-and-events/an-updated-look-and-feel-for-youtube
- Design language and corners: https://blog.youtube/inside-youtube/youtube-ambient-color-mode-visual-language-redesign
- Ambient mode help: https://support.google.com/youtube/answer/12827017
- Desktop navigation help: https://support.google.com/youtube/answer/2398242?hl=en&co=GENIE.Platform%3DDesktop
- Phone and tablet navigation help: https://support.google.com/youtube/answer/2398242?hl=en&co=GENIE.Platform%3DAndroid
- Home feeds: https://support.google.com/youtube/answer/18323430
- Shorts help: https://support.google.com/youtube/answer/12319243
- Shorts safe areas: https://support.google.com/youtube/answer/16215842
- Comments: https://support.google.com/youtube/answer/6000976
- Mini player: https://support.google.com/youtube/answer/9162927
- Playlists: https://support.google.com/youtube/answer/57792
- YouTube Sans: https://design.google/library/youtube-sans-font
- CSS extraction: https://wtools.io/paste-code/bJ9Y
- iOS UI breakdown: https://github.com/Meliwat/awesome-ios-design-md/blob/main/design-md/video/youtube/DESIGN.md

Platform:

- PWA install rules: https://developer.mozilla.org/en-US/docs/Web/Progressive_web_apps/Guides/Making_PWAs_installable
- Vite on GitHub Pages: https://vite.dev/guide/static-deploy
