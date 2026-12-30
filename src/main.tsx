import { createRoot } from 'react-dom/client'
import '@fontsource/baloo-2/vietnamese-600.css'
import '@fontsource/baloo-2/latin-600.css'
import '@fontsource/baloo-2/vietnamese-800.css'
import '@fontsource/baloo-2/latin-800.css'
import './style.css'
import { App } from './App'

createRoot(document.getElementById('root')!).render(<App />)

if (import.meta.env.PROD && location.protocol === 'https:' && window.top === window.self && 'serviceWorker' in navigator)
  navigator.serviceWorker.register('./sw.js').catch(() => { /* không có bản offline thì vẫn chơi được */ })
