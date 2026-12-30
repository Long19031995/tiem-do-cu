import { createRoot } from 'react-dom/client'
import '@fontsource/baloo-2/vietnamese-600.css'
import '@fontsource/baloo-2/latin-600.css'
import '@fontsource/baloo-2/vietnamese-800.css'
import '@fontsource/baloo-2/latin-800.css'
import './style.css'
import { App, load } from './App'

type Data = { save?: Parameters<typeof App>[0]['initial'] }
const start = (d?: Data) => createRoot(document.getElementById('root')!).render(<App initial={d?.save ?? load()} />)
const hot = (window as unknown as { claude?: { hot?: { ready?(f: (d: Data) => void): void; data?: Data } } }).claude?.hot
if (hot?.ready) hot.ready(start); else start(hot?.data)

if (import.meta.env.PROD && location.protocol === 'https:' && window.top === window.self && 'serviceWorker' in navigator)
  navigator.serviceWorker.register('./sw.js').catch(() => { /* không có bản offline thì vẫn chơi được */ })
