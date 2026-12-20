# Vela

Vela is one app for short video, photo posts and long video.

It takes the best parts of TikTok, Instagram, YouTube and X and puts them in one place. It works on phone, tablet and desktop. You can install it like a normal app.

Vela is a demo first. The data is bundled and your actions are saved on your device. An optional Supabase backend comes later.

## Status

The app shell is rebuilt with the burgundy palette: 56px top bar, 48px tabs with a short pill indicator, one chip style, a 56px bottom bar, a tinted active side rail, compact empty states and an inline install bar.

Piece 3 is in place as text: all data types, a versioned localStorage store, the UI kit and a dev-only kit page at `/dev/kit`. The encoded media files are not stored in this repo yet, so the seed content lists are empty on main and avatars show initials. The 16 short clips, 8 long clips, 34 photos, 12 avatars and their credits exist in the local worktree only. Feeds and stories come next.

## Docs

- [Research](docs/RESEARCH.md): what TikTok, Instagram and YouTube do, with numbers and sources.
- [Shell notes](docs/SHELL.md): concrete shell values from the big apps and what Vela uses.
- [Design](docs/DESIGN.md): Vela's colors, type, layout, components, navigation and gestures.
- [Plan](docs/PLAN.md): features, routes, data model, build order and what done means.

## Screenshots

![Vela home on a phone in dark theme](docs/screenshots/shell-phone-dark.png)

![Vela home on a desktop in dark theme](docs/screenshots/shell-desktop-dark.png)

## Live app

https://sorryimbusybro.github.io/vela/
