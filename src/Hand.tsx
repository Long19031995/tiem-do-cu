import { useEffect, useRef } from 'react'

/** Bàn tay chỉ dẫn, thay cho mọi dòng chữ hướng dẫn. Đầu ngón trỏ nằm ở gốc (0, 0). */
export type Gesture = 'tap' | 'pan' | 'pinch' | 'hold'
const FINGERS = 'M0 9V46M16 37V52M31 41V54M45 47V58M-9 68L-21 51', PALM = 'M-9 46H53V72Q53 90 38 92H8Q-4 90-9 76Z'
const Glove = () => <svg className="glove" viewBox="-40 -14 120 140" aria-hidden="true"><g transform="rotate(-20)">
  <g fill="#3b2a24" stroke="#3b2a24" strokeLinecap="round" strokeLinejoin="round"><path d={FINGERS} strokeWidth="23" fill="none" /><path d={PALM} strokeWidth="6" /><rect x="0" y="89" width="46" height="18" rx="6" strokeWidth="6" /></g>
  <rect x="0" y="89" width="46" height="18" rx="6" fill="#36998e" /><path d="M5 93H41" stroke="#a5ecdc" strokeWidth="3" strokeLinecap="round" />
  <path d={PALM} fill="#fffaf0" /><path d={FINGERS} fill="none" stroke="#fffaf0" strokeWidth="17" strokeLinecap="round" />
  <path d="M23.500 45V58M38 49V60M8 45V56" stroke="#d9c3a0" strokeWidth="2.600" strokeLinecap="round" /><path d="M40 86Q48 82 48 72" fill="none" stroke="#e6d3b3" strokeWidth="5" strokeLinecap="round" />
</g></svg>

/** at trả về chỗ cần chỉ, hỏi lại mỗi khung hình vì camera có thể đang bay; from là chỗ bàn tay bắt đầu (ngăn kéo có hình món đó). */
export function Hand({ gesture, at, from }: { gesture: Gesture; at(): { x: number; y: number } | null; from?(): { x: number; y: number } | null }) {
  const ref = useRef<HTMLDivElement>(null), ask = useRef({ at, from }); ask.current = { at, from }
  useEffect(() => {
    let raf = 0
    const loop = () => {
      if (!ref.current) return
      const p = ask.current.at(), s = ref.current.style, q = p && ask.current.from?.()
      s.visibility = p ? 'visible' : 'hidden'
      if (p) s.transform = `translate(${p.x}px,${p.y}px)`
      if (p && q) { s.setProperty('--dx', `${q.x - p.x}px`); s.setProperty('--dy', `${q.y - p.y}px`) }
      raf = requestAnimationFrame(loop)
    }
    loop()
    return () => cancelAnimationFrame(raf)
  }, [])
  return <div className={`hand ${gesture} ${from ? 'led' : ''}`} ref={ref} aria-hidden="true">
    {gesture !== 'pinch' && <i className="ripple" />}{gesture === 'pan' && <i className="track" />}{gesture === 'hold' && <i className="glass" />}
    <div className="paw"><Glove /></div>{gesture === 'pinch' && <div className="paw other"><Glove /></div>}
  </div>
}
