# Shell notes

What the big apps do in their chrome, and the values Vela uses. Numbers marked **measured** were read from the live site in a browser on 20 Dec 2026. Numbers marked **sourced** come from the platform UI kits, help pages and teardown write-ups listed in `docs/RESEARCH.md`.

Live access on that day: YouTube loaded logged out, so its masthead and guide were measured directly. Instagram showed its login wall, X redirected to its login onboarding, and TikTok covered the page with a login modal. Their numbers below are sourced, not measured.

## Top bar

| App | Height | Side padding | Logo | Icons | Tap area | Divider | Source |
| --- | --- | --- | --- | --- | --- | --- | --- |
| YouTube | 56px | 16px | 120x28 wordmark on desktop | 24px line icons | 40x40 round buttons | none at rest; hairline on scroll or open search | measured (`ytd-masthead`, `ytd-topbar-menu-button-renderer`) |
| Instagram | 60px phone, 72px web | 16px | 103x29 wordmark | 24px outline icons | 44px | none or 1px `#DBDBDB` | sourced |
| TikTok | 60px phone, 56px web | 12 to 16px | 118x42 logo, 26px mark | 24px, solid stroke | 40 to 44px | none | sourced |
| X | 53px phone, 56px column header | 16px | 26px bird, none on app | 20px, 1.75 stroke | 34 to 44px | 1px `#EFF3F4` / `#2F3336`, always on the column | sourced |

Vela: 56px on phone and tablet, 64px at xl. Side padding 16px, 24px at md, 32px at xl. Wordmark `vela` 20px semibold next to the 24px sail mark. Icons 24px at 1.75 stroke in 44px round buttons. Search is a 24px icon on the right of the phone bar and a 44px pill field in the middle of the desktop bar. The bottom hairline is transparent until the page scrolls 4px.

## Tabs and chips

| App | Tab row | Tab label | Indicator | Chip height | Chip radius | Chip gap | Chip padding | Selected | Unselected |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| YouTube | 48px | 16px, 500 | 2px bar under the active tab | 32px | 8px | 8px | 12px sides | black fill, white text; dark theme flips to white fill | `#F2F2F2` fill, no border |
| Instagram | 44px | 16px, 600 active | 1px line full width | 34px | full pill | 8px | 16px sides | solid `#0095F6` or black, white text | `#EFEFEF` fill |
| TikTok | 44px | 16px, 600 active | 2px bar, 32px wide | 36px | 4px | 8px | 12px | rose fill, white text | `#F1F1F2` fill |
| X | 53px | 15px, 500; 700 active | 4px bar, full tab width | n/a | n/a | n/a | n/a | text turns black plus bar | grey text, no fill |

Vela takes Instagram's short centered pill with YouTube's 48px row and 15px label. Home tabs: 48px row, 15px medium, active semibold with a 3px burgundy pill 24px wide centered under the label, inactive muted, equal widths. Chips: 32px, full radius, 13px medium, 8px gap, 12px start padding, every chip has a 15px icon. Selected is `--accent-fill` with white text. Unselected is `--surface` with a 1px `--line` border and muted text. Phone rows scroll with snap, no scrollbar, and a 28px fade on the right edge.

## Bottom bar

| App | Height | Icons | Label | Active | Inactive | Center action | Safe area |
| --- | --- | --- | --- | --- | --- | --- | --- |
| YouTube | 56px | 24px, filled active, outline others | 10px, 500 | filled icon and label | grey | 44px circle, white plus | yes, padding added below |
| Instagram | 48px | 24px | 10px, 600 | black, filled | grey | 44x30 rounded rect | yes |
| TikTok | 48px | 24px | 10px, 600 | white, filled | white at 50% | 44x30 chromatic button | yes |
| X | 53px | 24px, filled active | none on phone bar | black | grey | none | yes |

Vela: 56px plus `env(safe-area-inset-bottom)`, 5 equal slots. 24px icons, filled on the active slot only, 11px labels (semibold active), burgundy active, neutral inactive. Create is a 44px burgundy circle with a white plus and no orange dot.

## Side rail

| App | Width | Item | Label | Active | Section labels |
| --- | --- | --- | --- | --- | --- |
| YouTube | 240px open, 72px collapsed | 40px tall, 10px radius | 14px, 500 | `#F2F2F2` pill, dark text | 16px, 500, muted |
| Instagram | 244px | 48px tall, 8px radius | 16px | bold text, filled icon | none |
| X | 275px | 52px tall, full pill | 20px, 400 | `rgba(15,20,25,0.1)` pill, 700 text | none |
| TikTok | 240px | 48px tall, 8px radius | 16px, 600 | `rgba(22,24,35,0.06)` pill | none |

Vela: 76px icon rail at md, 232px at xl. 8px gap between items. Active item is a 10px-radius `--accent-soft` pill with a burgundy icon and semibold label. Hover is `--surface-2`. Section labels (Library, Moods, Following) are 12px medium in `--text-3`, never uppercase.

## Empty states

TikTok uses a 72px grey mark, Instagram a 62px grey icon, YouTube a 96px grey illustration. All three are large and pale. Vela goes tighter: 64px `--accent-soft` circle, 28px burgundy icon at 1.75 stroke, 16px semibold title, 14px muted body capped at 280px, one or two small buttons.

## Install bar and sheets

The install bar is one inline row, 44px tall, full width, 1px `--line` border: 28px sail mark, one line of 13px text, a small primary button, a 36px close button. On phone it sits directly above the bottom bar; on desktop it sits under the top bar as a normal flow row. It is not a floating toast.

Sheets rise from the bottom on phone (16px top radius, grabber, 88dvh max) and center as a 440px dialog on md and up. Scrim 45% light, 62% dark. Escape, scrim tap and the close button all dismiss.

## What gives the big apps their finish

- One accent, used with discipline. Every app keeps the chrome neutral and spends color on one verb at a time.
- Small type in the chrome. Bar labels are 10 to 11px; tab labels are 15 to 16px. Nothing in the chrome shouts.
- Short, centered indicators, not full-width underlines.
- Solid color flips for selected chips and filled icons for active tabs, so state reads at a glance without extra weight.
- Hairlines only where they separate. Top bars stay borderless until content scrolls under them.
- 44px touch areas around 24px glyphs, with an 8px spacing rhythm everywhere.
- Motion is short (120 to 260ms) and only on transform, opacity and color.
