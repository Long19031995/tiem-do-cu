import { useEffect, useState, type ReactNode } from 'react'
import { pic, SPRITES, THUMBS } from './art'
import { Face, Sign } from './bits'
import { Miu } from './Miu'
import type { Kind } from './engine/kinds'
import { play } from './sound'

const Thing = ({ k, x, y, s, r = 0, d = 0 }: { k: Kind; x: number; y: number; s: number; r?: number; d?: number }) => <img src={SPRITES[k]} alt="" style={{ left: `${x}%`, top: `${y}%`, width: `${s}%`, rotate: `${r}deg`, animationDelay: `${-d}s` }} />
const PAGES: { look: string; art: ReactNode; text: string }[] = [
  { look: 'home', art: <><img className="back" src={THUMBS('khach')} alt="" /><img className="hero gran" src={pic('ba-thu')} alt="" /><img className="hero small" src={pic('meo-tra')} alt="" /></>, text: 'Miu sống cùng bà trong một căn nhà nhỏ. Chiều nào hai bà cháu cũng pha một ấm trà.' },
  { look: 'letter', art: <><img className="back" src={pic('thu-ban')} alt="" /><div className="sheet"><p>Miu ơi,<br />bà đi ngắm thế giới một chuyến.<br />Trông nhà giúp bà nhé!</p></div></>, text: 'Một sáng thức dậy, Miu thấy lá thư bà để trên bàn.' },
  { look: 'storm', art: <><i className="wind" /><div className="fling">{(['teapot', 'books', 'pillow', 'duck', 'clock', 'umbrella', 'bear', 'boots'] as Kind[]).map((k, i) => <Thing key={k} k={k} x={[8, 62, 34, 76, 4, 52, 28, 70][i]} y={[10, 8, 28, 34, 44, 54, 66, 72][i]} s={[24, 22, 26, 15, 18, 25, 24, 20][i]} r={[-20, 25, 12, -30, 18, -14, 22, -18][i]} d={i * 0.4} />)}</div></>, text: 'Đêm đó, một cơn gió lốc ùa qua cửa sổ, cuốn đồ đạc bay khắp mười vùng đất!' },
  { look: 'go', art: <><img className="back" src={pic('phong-vuon-a')} alt="" /><img className="hero" src={pic('meo-chao')} alt="" /></>, text: 'Miu cầm chổi lên: dọn gọn từng nơi, nhặt lại từng món, rồi đi tìm bà.' },
]

/** Truyện mở đầu, bốn trang, chạm để lật. */
export function Story({ onDone, again }: { onDone(): void; /** xem lại từ màn chính thì có nút quay lại */ again?: boolean }) {
  const [n, setN] = useState(0), p = PAGES[n], next = () => (n < PAGES.length - 1 ? setN(n + 1) : onDone())
  useEffect(() => { if (n) play('page'); if (p.look === 'storm') play('wind', { wait: 150 }) }, [n])
  return <div className="story" role="dialog" aria-modal="true" aria-label="Câu chuyện của Miu" onClick={next}>
    {again && <button className="round back-to" aria-label="Quay lại" onClick={(e) => { e.stopPropagation(); onDone() }}><Face n="ve" /></button>}
    <div className={`frame ${p.look}`} key={n}>{p.art}</div>
    <p key={`t${n}`} aria-live="polite">{p.text}</p>
    <div className="dots" aria-hidden="true">{PAGES.map((_, i) => <i key={i} className={i === n ? 'on' : ''} />)}</div>
    <button className="pill la big" onClick={(e) => { e.stopPropagation(); next() }}><Sign n="choi" />{n < PAGES.length - 1 ? 'Tiếp' : 'Bắt đầu dọn!'}</button>
    {!again && n < PAGES.length - 1 && <button className="text light" onClick={(e) => { e.stopPropagation(); onDone() }}>Bỏ qua</button>}
  </div>
}

/** Lời dẫn khi đặt chân tới một vùng mới. */
export function Hello({ place, lines, hat, onDone }: { place: string; hat: string; lines: [who: 'miu' | 'ba', line: string][]; onDone(): void }) {
  const [n, setN] = useState(0), [who, line] = lines[n], next = () => (n < lines.length - 1 ? setN(n + 1) : onDone())
  // giọng Miu cao, giọng bà trầm hơn
  useEffect(() => play('talk', { step: who === 'miu' ? 3 : 0, wait: 200 }), [n])
  return <div className="talk" role="dialog" aria-modal="true" aria-label={place} onClick={next}>
    {who === 'miu' ? <svg className="who miu" key={`h${n}`} viewBox="0 -120 776 904" aria-hidden="true"><Miu hat={hat} /></svg> : <img className="who ba" key={`h${n}`} src={pic(place === 'Thành phố trên mây' ? 'ba-chao' : 'ba-thu')} alt="" />}
    <button className="bubble" key={n} autoFocus><b>{who === 'miu' ? 'Miu' : place === 'Thành phố trên mây' ? 'Bà' : 'Thư của bà'}</b>{line}<small>Chạm để tiếp</small></button>
  </div>
}
