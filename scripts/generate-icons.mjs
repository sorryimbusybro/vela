import { mkdir, writeFile } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'
import sharp from 'sharp'

const publicDir = fileURLToPath(new URL('../public', import.meta.url))
const iconsDir = `${publicDir}/icons`

const INK = '#0B0B0C'
const TEXT = '#F3F5F8'

function mark() {
  return [
    '<path d="M150 128 L256 400 C190 370 120 300 150 128 Z" fill="#B84A5E"/>',
    `<path d="M256 400 L368 140" stroke="${TEXT}" stroke-width="18" stroke-linecap="round" fill="none"/>`,
    '<circle cx="392" cy="122" r="22" fill="#D9A441"/>',
  ].join('')
}

function iconSvg(scale) {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512"><rect width="512" height="512" fill="${INK}"/><g transform="translate(256 250) scale(${scale}) translate(-259 -250)">${mark()}</g></svg>`
}

function faviconSvg() {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512"><rect width="512" height="512" rx="112" fill="${INK}"/><g transform="translate(256 250) scale(0.92) translate(-259 -250)">${mark()}</g></svg>`
}

async function render(svg, file, size) {
  await sharp(Buffer.from(svg)).resize(size, size).png({ compressionLevel: 9, palette: true }).toFile(`${iconsDir}/${file}`)
  console.log(`wrote icons/${file} (${size}px)`)
}

await mkdir(iconsDir, { recursive: true })
await render(iconSvg(1), 'icon-192.png', 192)
await render(iconSvg(1), 'icon-512.png', 512)
await render(iconSvg(0.72), 'maskable-512.png', 512)
await render(iconSvg(1), 'apple-touch-icon.png', 180)
await writeFile(`${publicDir}/favicon.svg`, faviconSvg())
console.log('wrote favicon.svg')
