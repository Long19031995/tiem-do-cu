import { Sign } from './bits'
import { Panel } from './Panel'
import { useEffect, useState } from 'react'

interface PromptEvent extends Event { prompt(): Promise<unknown> }
const embedded = () => { try { return window.top !== window.self } catch { return true } }
const installed = () => matchMedia('(display-mode: standalone)').matches || (navigator as { standalone?: boolean }).standalone === true
const isIOS = () => /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1)

/** Nút đưa game ra màn hình chính. iPhone không cho web tự cài nên chỉ hướng dẫn được. */
export function Install() {
  const [ask, setAsk] = useState<PromptEvent | null>(null)
  const [open, setOpen] = useState(false)
  const [hide, setHide] = useState(() => embedded() || installed())
  useEffect(() => {
    const before = (e: Event) => { e.preventDefault(); setAsk(e as PromptEvent) }
    const done = () => setHide(true)
    addEventListener('beforeinstallprompt', before); addEventListener('appinstalled', done)
    return () => { removeEventListener('beforeinstallprompt', before); removeEventListener('appinstalled', done) }
  }, [])
  if (hide || (!ask && !isIOS())) return null
  return <>
    <button className="pill bien" onClick={() => { if (ask) { void ask.prompt(); setAsk(null) } else setOpen(true) }}><Sign n="may" />Cài ra máy</button>
    {open && <Panel tone="la" frame="so" band="bien" title="Cài ra màn hình chính" onClose={() => setOpen(false)}>
      <ol>
        <li>Mở trang này bằng <b>Safari</b></li>
        <li>Bấm nút <b>Chia sẻ</b> <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 9H5v12h14V9h-3M12 15V3M8 6.5l4-4 4 4" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" /></svg>, không thấy thì bấm dấu ba chấm trước</li>
        <li>Kéo xuống, chọn <b>Thêm vào MH chính</b></li>
      </ol>
      <button className="pill la big" onClick={() => setOpen(false)}>Đã hiểu</button>
    </Panel>}
  </>
}
