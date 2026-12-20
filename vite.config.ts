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
        includeAssets: ['favicon.svg', 'icons/apple-touch-icon.png'],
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
          globPatterns: ['**/*.{js,css,html,svg,png,jpg,ico,woff2}'],
          navigateFallback: 'index.html',
          navigateFallbackDenylist: [/\/404\.html$/],
          cleanupOutdatedCaches: true,
        },
        devOptions: { enabled: false },
      }),
      copyIndexTo404(),
    ],
  }
})
