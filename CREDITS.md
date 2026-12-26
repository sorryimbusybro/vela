# Credits and licences

Vela is a demo built with open-source tools, open-licence fonts and free stock media. This file lists them. Media files are listed one by one in [public/media/CREDITS.md](public/media/CREDITS.md).

## Fonts

### Grand Hotel (header wordmark)

- **Use:** the script "Vela" wordmark in the top bar and the desktop side rail.
- **File:** `src/assets/fonts/GrandHotel-Regular.ttf`, self-hosted. No request goes to Google Fonts or any other font service.
- **Designer:** Brian J. Bonislawsky and Jim Lyles for Astigmatic (AOETI).
- **Licence:** SIL Open Font License, Version 1.1. The full licence text is in `src/assets/fonts/OFL-GrandHotel.txt` next to the font file.
- **Source:** https://github.com/google/fonts/tree/main/ofl/grandhotel (also on Google Fonts as Grand Hotel).
- **Copyright:** Copyright (c) 2012 by Brian J. Bonislawsky and Jim Lyles DBA Astigmatic (AOETI) (astigma@astigmatic.com), with Reserved Font Name "Grand Hotel".
- **Changes:** none. The font file is unmodified.

The OFL allows the font to be bundled, embedded and redistributed with software as long as the copyright notice and licence travel with it, and the font is not sold on its own. Both conditions are met here.

### Instrument Sans and Instrument Serif

The body text and serif display text use Instrument Sans Variable and Instrument Serif, installed from `@fontsource-variable/instrument-sans` and `@fontsource/instrument-serif` and bundled at build time. Both are under the SIL Open Font License 1.1. Licence text is in their npm packages under `node_modules/@fontsource*`.

## Media

Photos, video clips, sound clips and covers under `public/media` are listed with their source and licence in [public/media/CREDITS.md](public/media/CREDITS.md). Most are from Mixkit under the Mixkit Free License.

## Open-source software

| Package | Licence | Use |
| --- | --- | --- |
| React and React DOM | MIT | UI |
| React Router | MIT | Routing |
| lucide-react | ISC | Icons |
| Tailwind CSS | MIT | Styles |
| Vite and @vitejs/plugin-react | MIT | Build and dev server |
| vite-plugin-pwa | MIT | Service worker and web app manifest |
| TypeScript | Apache 2.0 | Types |
| sharp | Apache 2.0 | App icon generation script |
