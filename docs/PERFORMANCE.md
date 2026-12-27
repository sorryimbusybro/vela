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

## Changes

(After numbers and one line per change are added below once the work is measured.)

## After (same commands, changed build)

(pending)
