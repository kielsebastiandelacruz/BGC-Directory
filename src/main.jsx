import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter } from 'react-router'
import '@fontsource-variable/onest/index.css'
import '@fontsource-variable/saira/wdth.css'
import './index.css'
import App from './App.jsx'

// After an update goes online, a tab that was already open may ask for a file
// that no longer exists. Refresh once to get the new version.
window.addEventListener('vite:preloadError', () => {
  const last = Number(sessionStorage.getItem('refreshedAt'))
  if (Date.now() - last < 10000) return
  sessionStorage.setItem('refreshedAt', Date.now())
  window.location.reload()
})

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <BrowserRouter>
      <App />
    </BrowserRouter>
  </StrictMode>,
)
