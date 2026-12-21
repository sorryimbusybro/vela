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

## Live app

https://sorryimbusybro.github.io/vela/

The site is built and deployed from `main` by GitHub Pages. Shorts and Watch run on the bundled demo media.
