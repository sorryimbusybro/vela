import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import '@fontsource-variable/instrument-sans'
import '@fontsource/instrument-serif/400.css'
import '@fontsource/instrument-serif/400-italic.css'
import './styles/index.css'
import { App } from './App'
import { registerPwa } from './lib/pwa'
import { hydrateUploadMedia } from './store/appStore'

registerPwa()

// Uploaded files live in IndexedDB. Swap in fresh object URLs before the first paint.
hydrateUploadMedia().finally(() => {
  createRoot(document.getElementById('root')!).render(
    <StrictMode>
      <App />
    </StrictMode>,
  )
})
