import { mkdir, writeFile } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'
import sharp from 'sharp'

const publicDir = fileURLToPath(new URL('../public', import.meta.url))
const iconsDir = `${publicDir}/icons`

/** Flat Vela icon: burgundy rounded square with the white flame, V and play triangle. */
const BURGUNDY = '#7E1F31'
const WHITE = '#FFFFFF'

function mark() {
  return [
    `<path d="M150 128 L256 400 C190 370 120 300 150 128 Z" fill="${WHITE}"/>`,
    `<path d="M256 400 L368 140" stroke="${WHITE}" stroke-width="22" stroke-linecap="round" fill="none"/>`,
    `<path d="M378 98 L424 123 L378 148 Z" fill="${WHITE}" stroke="${WHITE}" stroke-width="10" stroke-linejoin="round"/>`,
  ].join('')
}

function iconSvg({ scale, rounded }) {
  const shape = rounded ? `<rect width="512" height="512" rx="112" fill="${BURGUNDY}"/>` : `<rect width="512" height="512" fill="${BURGUNDY}"/>`
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512">${shape}<g transform="translate(256 256) scale(${scale}) translate(-287 -249)">${mark()}</g></svg>`
}

async function render(svg, file, size) {
  await sharp(Buffer.from(svg)).resize(size, size).png({ compressionLevel: 9, palette: true }).toFile(`${iconsDir}/${file}`)
  console.log(`wrote icons/${file} (${size}px)`)
}

await mkdir(iconsDir, { recursive: true })
await render(iconSvg({ scale: 0.92, rounded: true }), 'icon-192.png', 192)
await render(iconSvg({ scale: 0.92, rounded: true }), 'icon-512.png', 512)
// Maskable: full-bleed square, mark kept inside the central safe zone.
await render(iconSvg({ scale: 0.7, rounded: false }), 'maskable-512.png', 512)
// iOS applies its own mask, so apple-touch-icon stays full-bleed.
await render(iconSvg({ scale: 0.92, rounded: false }), 'apple-touch-icon.png', 180)
await writeFile(`${publicDir}/favicon.svg`, iconSvg({ scale: 0.92, rounded: true }))
console.log('wrote favicon.svg')
