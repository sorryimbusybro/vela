import { copyFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig, type Plugin } from 'vite'
import { VitePWA } from 'vite-plugin-pwa'

function copyIndexTo404(): Plugin {
  return {
    name: 'vela-copy-404',
    apply: 'build',
    closeBundle() {
      const dist = fileURLToPath(new URL('./dist', import.meta.url))
      copyFileSync(`${dist}/index.html`, `${dist}/404.html`)
    },
  }
}

/**
 * Adds <link rel="preload" as="font"> for the two self-hosted faces, with their hashed
 * build names. Runs after the bundle is known, so the href matches the emitted file.
 */
function preloadFonts(): Plugin {
  let base = '/'
  return {
    name: 'vela-preload-fonts',
    apply: 'build',
    configResolved(config) {
      base = config.base.endsWith('/') ? config.base : `${config.base}/`
    },
    transformIndexHtml(html, ctx) {
      const bundle = ctx?.bundle
      if (!bundle) return html
      const tags = Object.keys(bundle)
        .filter((file) => /\.(woff2|ttf)$/.test(file))
        .map((file) => ({
          tag: 'link',
          attrs: {
            rel: 'preload',
            as: 'font',
            type: file.endsWith('.woff2') ? 'font/woff2' : 'font/ttf',
            href: `${base}${file}`,
            crossorigin: '',
          },
          injectTo: 'head' as const,
        }))
      return { html, tags }
    },
  }
}

export default defineConfig(({ command }) => {
  const base = process.env.VITE_BASE ?? (command === 'build' ? '/vela/' : '/')

  return {
    base,
    plugins: [
      react(),
      tailwindcss(),
      VitePWA({
        registerType: 'prompt',
        injectRegister: null,
        includeAssets: ['favicon.svg', 'icons/apple-touch-icon.png', 'icons/icon-192.png', 'icons/icon-512.png', 'icons/maskable-512.png'],
        manifest: {
          name: 'Vela',
          short_name: 'Vela',
          description: 'One app for short video, photo posts and long video.',
          lang: 'en',
          display: 'standalone',
          orientation: 'any',
          start_url: '.',
          scope: '.',
          id: '.',
          theme_color: '#0B0B0C',
          background_color: '#0B0B0C',
          categories: ['social', 'video', 'photo'],
          icons: [
            { src: 'icons/icon-192.png', sizes: '192x192', type: 'image/png', purpose: 'any' },
            { src: 'icons/icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'any' },
            { src: 'icons/maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
          ],
        },
        workbox: {
          // Precache only the app shell: hashed code, the HTML shell, fonts and icons.
          // Media (JPG, PNG, MP4, MP3) is not downloaded at install time.
          globPatterns: ['**/*.{js,css,html,svg,ico,woff2,ttf}'],
          navigateFallback: 'index.html',
          navigateFallbackDenylist: [/\/404\.html$/],
          cleanupOutdatedCaches: true,
          runtimeCaching: [
            {
              // Viewed media images are kept for offline use. They are not code, so this cannot pin old code.
              urlPattern: /\/media\/.*\.(?:jpg|jpeg|png|webp)$/i,
              handler: 'CacheFirst',
              options: {
                cacheName: 'vela-media',
                expiration: { maxEntries: 80, maxAgeSeconds: 60 * 60 * 24 * 30 },
                cacheableResponse: { statuses: [0, 200] },
              },
            },
          ],
        },
        devOptions: { enabled: false },
      }),
      preloadFonts(),
      copyIndexTo404(),
    ],
  }
})
