# Vela

Vela is one app for short video, photo posts and long video.

It takes the best parts of TikTok, Instagram, YouTube and X and puts them in one place. It works on phone, tablet and desktop. You can install it like a normal app.

Vela is a demo first. The data is bundled and your actions are saved on your device. An optional Supabase backend comes later.

## Status

The app shell is rebuilt with the burgundy palette: 56px top bar, 48px tabs with a short pill indicator, one chip style, a 56px bottom bar, a tinted active side rail, compact empty states and an inline install bar.

Piece 3 is in place: all data types, a versioned localStorage store, the UI kit, seed data for posts, shorts, videos, stories, comments, notifications, playlists and users, and a dev-only kit page at `/dev/kit`. The encoded demo media lives in `public/media` (see `public/media/CREDITS.md` for sources and licenses).

Piece 5 is in place for posts: the Home feed shows post cards with real photos, a story tray with a story viewer, mood chips that filter the feed, loading skeletons and pull to refresh on touch. Likes, saves and comments are saved on your device. The Shorts player and the long video pages come next.

## Docs

- [Research](docs/RESEARCH.md): what TikTok, Instagram and YouTube do, with numbers and sources.
- [Shell notes](docs/SHELL.md): concrete shell values from the big apps and what Vela uses.
- [Design](docs/DESIGN.md): Vela's colors, type, layout, components, navigation and gestures.
- [Plan](docs/PLAN.md): features, routes, data model, build order and what done means.

## Screenshots

![Vela home feed on a phone in dark theme](docs/screenshots/shell-phone-dark.png)

![Vela home feed on a desktop in dark theme](docs/screenshots/shell-desktop-dark.png)

## Live app

https://sorryimbusybro.github.io/vela/

The site is built and deployed from `main` by GitHub Pages.
