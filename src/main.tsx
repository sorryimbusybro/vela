import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './styles/index.css'
import { App } from './App'
import { registerPwa } from './lib/pwa'
import { hydrateUploadMedia } from './store/appStore'

registerPwa()

// Paint first. Uploaded files live in IndexedDB; their object URLs swap in after the first paint.
createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
void hydrateUploadMedia()
