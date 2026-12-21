# Design comparison: Vela vs the big apps

Measured on December 20, 2026 in Chromium at 390×844 and 1440×900, logged out.
YouTube, X, Reddit, TikTok and Kuaishou open logged-out or with a login wall, so only
the public surfaces could be read from live computed styles. Values marked with *
were measured from the live page DOM; the rest are from each app's public web UI
that was visible in the same session.

## Element by element

| Element | Vela | YouTube | X | Reddit | TikTok | Kuaishou |
| --- | --- | --- | --- | --- | --- | --- |
| Filter chips | 32px tall, 8px corners, 13px/500 label, 1px hairline, off = surface, on = solid text colour with page colour label, 8px gap, horizontal snap row, no shadow | 32px tall, 8px corners, 14px label, 1px border, off = transparent with hairline, on = black fill with white label (light) | No chip row on logged-out home; topic links are plain 15px text | Flair pills: 999px, 14px/600, 8px tall padding | Text tabs with 2px indicator; region filter pill 32px, 14px/600 | Sidebar buttons 48px, 8px corners, 16px, transparent; active is white text |
| Primary / secondary buttons | sm 32px, md 44px phone / 40px desktop, 12px corners, 14–15px/600, flat fill or 1px border | 40px pill (20px corners), 14px/500, 1px border on outlined, 16px side padding* | 44–46px pill (9999px), 15px/700 primary, 15px/500 outline with 1px rgba border* | 40px pill (999px), 14px/600, 14px side padding, flat blue or grey fill* | 40px pill (999px) search field, 16px/500, 5% black fill* | Flat 16px text nav and 50px pill buttons with 1px white/20 border* |
| Top tabs | 48px row, 15px/500–600 labels, 3px short pill indicator centred under the active label | 40px chip row + 56px top bar, 14px/500 | 53px sticky tab row, 15px/700 active with 4px underline | 40px pill buttons, 14px/600 | 21px/700 sidebar headings; 2px underline on feed tabs | 48px sidebar rows, 16px |
| Cards / surfaces | Flat bg, hairline border, square media cards, 8–12px radius on small controls, no shadow | White page, 0px page radii; video cards 12px radius, no border | White page, 1px `#eff3f4`-style dividers, square corners on posts | White / `#eaedef` surfaces, cards 16px radius, no shadow | Surfaces 12px radius*, light grey fill `rgba(22,24,35,.06)` | Dark `#171820` surface*, 8px corners on nav, flat |
| Avatars | Circle, 24–96px, photo, fallback initials on tinted circle | Circle, 24–40px, no ring on feed | Circle, 40–48px | Circle, 20–32px | Circle, 24–48px | Circle, 32–48px |
| Comment rows | 32px avatar top-aligned to first line, name 14/600, handle + time 13px muted on the same line, text 14px under, small Like / Reply row under, 16px between rows, hairline dividers between header, list and composer | Avatar 40px left, author line, text, then like/dislike/reply row with counts; replies indented 24px | Avatar 40px left, name + handle + time on one line, text under, small reply / like / view row indented under text | Avatar 20px left, author, time, text, then vote / reply / share row | Comments sheet 80% height, avatar 32px, name + time on one line, like heart at right | Comments drawer with avatar 32px, text, small like/reply line |
| Comment sheet | Phone bottom sheet 85dvh, rounded top 12px, flat surface; desktop 560px centred panel, 12px corners; header row with count and close, divider, list, divider, fixed input bar with 12px above | Watch page comments sit inline on desktop; mobile is a full-height sheet | Modal 600×650px, header with close, divider, list, composer at bottom | Bottom sheet on phone, modal 560px on desktop | Sheet about 80dvh from the bottom, rounded top corners | Overlay drawer from the bottom on phone |
| Type scale | Body 15/22, body-sm 14/20, meta 13/18, micro 12/16, nav 11/14, title 17/24, title-1 24/30 | Roboto 14/20 body, 16/22 titles, 12/16 meta | 15/20 body, 13/16 meta, 11/14 footer* | 14/21 body, 12/16 meta* | 14/21 body, 16/24 headings* | 16/18.4 body*, 13px secondary |
| Corner radii | 4px chips-inside, 8px chips/inputs-inside, 12px cards/buttons/sheets/thumbnails, full circles only for avatars and icon buttons | 8px chips, 12px video cards, 18px buttons (pill at 40px) | 9999px buttons, 16px cards | 8px chips, 16px cards, 999px buttons | 6px menu rows, 12px cards*, 999px search | 8px nav*, 12px cards |
| Icon stroke | lucide 1.75 default, 2 for active/selected | Material 1.5–2 | X icons 1.75–2 | 1.75–2 | 1.75–2 | 1.5–2 |
| Spacing rhythm | 4/8/12/16/20/24; cards 16px side padding, 16px between comment rows, 8px chip gaps, 12px between control groups | 12–16px gaps, 56px top bar, 72px row pitch | 12–16px padding, 8–12px action gaps, 16px post padding | 8–12px gaps, 40–48px row height | 12–16px padding, 6–10px card gaps | 8–12px padding, 48px nav rows |
| Borders and hover | 1px hairline `--line`, hover = `--surface-2`, active = `--surface-3`; no shadows, no blur | 1px rgba(0,0,0,.1) dividers, hover = grey 5% fill | 1px light divider, hover = 5% grey | 1px grey divider, hover = light grey fill | Hover/active fill 5% black | Hover = white 13% fill on dark |

`*` measured from computed styles on the live page in this session.
Kuaishou served its dark recommendation page (`#171820` surface) in both viewports.

## What this pass changed in Vela

1. **Chips**: dropped the full pill and the burgundy fill. Now 32px tall, 8px corners, 13px/500, 1px hairline border, flat surface when off, solid text colour with the page colour label when on (near-black in light, light chip with dark text in dark). No shadow, no gradient. Same component everywhere, including the shell.
2. **Story ring**: solid burgundy accent ring instead of a burgundy-gold gradient. Seen is the neutral line colour.
3. **Surfaces**: removed `backdrop-blur` from the top bar, Home header and DevKit header; removed `shadow-float` from toasts, notices, carousel arrows and sheets; removed `shadow-sheet`. Everything is flat with a hairline border.
4. **Radii**: sheets, story viewer and video player moved from 16–24px down to 12px. Cards and media stay square, like YouTube video cards and X posts.
5. **Comment sheet**: rebuilt in X / YouTube style. 85dvh bottom sheet on phone with 12px top corners, 560px centred panel on desktop, header row with count and close, hairline dividers, 32px avatar aligned to the first line, name + handle + time on one line, text under, small Like / Reply row under the text, 16px between rows, fixed composer with 12px padding above. Reply now opens the composer with "Replying to @handle" and adds a nested reply.
6. **Muted text contrast**: `--text-3` moved from `#8e8e96` to `#6f6f79` in light and from `#75757f` to `#8a8a94` in dark so 12–13px labels pass 4.5:1 on the page colour.
7. **Buttons and controls**: filter chips, tabs, buttons and icon buttons keep their measured sizes (32px chips, 40/44px buttons, 44px hit areas on icon buttons, 48px tabs). Watch action pills use 14px/500 with a 1px hairline and flat surface, close to Reddit's 14px/600 40px pills.

## Kept on purpose

- **Burgundy accent** for focus rings, active rail row, primary buttons, likes and the logo. The reference apps use their own brand colours here.
- **Pill shape for avatars, icon buttons and primary text buttons.** Those are real pill controls in YouTube, X and Reddit; only filter chips were turned into rectangles.
- **Single feed column at 600px** on desktop with the side rail. YouTube and X use multi-column layouts, but Vela keeps one column so the same cards work at every width.
