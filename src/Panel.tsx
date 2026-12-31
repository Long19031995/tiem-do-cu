import { useEffect, useState, type CSSProperties, type ReactNode } from 'react'
import { pic, ROOMS } from './art'
import { Face } from './bits'
import { calm } from './fx'
import { play } from './sound'

let open = 0
/** Popup này thay chỗ một popup đang mở thì nền tối giữ nguyên, khỏi nháy sáng rồi tối lại. */
export function useNext() {
  const [next] = useState(() => open > 0)
  useEffect(() => { open++; return () => { open-- } }, [])
  return next ? 'next' : ''
}

/** Khung popup dùng chung: khung bóng, ruy băng tên, và phần đội lên trên (sao, mèo). Mỗi popup tự chọn màu và cảnh bên trong. */
export function Panel({ tone, frame, band, title, crown, rays, wait = 0, onClose, children }: {
  tone: 'vang' | 'tim' | 'la'
  /** khung riêng từng việc: ảnh cài hoa (mở khoá), mây mưa (kẹt), sổ lò xo (cài đặt), hộp quà (mua gói), vương miện (vé vàng) */
  frame: 'hoa' | 'may' | 'so' | 'qua' | 'vua'
  band: 'do' | 'bien' | 'vang'; title: string; crown?: ReactNode; rays?: boolean
  /** đợi hiệu ứng trong phòng diễn xong rồi mới hiện */
  wait?: number
  onClose?(): void; children: ReactNode
}) {
  const next = useNext(), [out, setOut] = useState(false)
  // popup mở khoá có tiếng mừng riêng; popup kẹt khay thì Play lo
  useEffect(() => { if (frame === 'hoa') play('unlock'); else if (frame !== 'may') play('popup') }, [])
  const shut = () => { if (out) return; setOut(true); setTimeout(() => { setOut(false); onClose!() }, calm() ? 0 : 160) }
  return <div className={`veil ${tone} ${next} ${out ? 'out' : ''}`} style={{ '--wait': `${wait}ms` } as CSSProperties} onClick={(e) => { if (onClose && e.target === e.currentTarget) shut() }}>
    {rays && <i className="rays" aria-hidden="true" />}
    <div className={`panel k-${frame} ${crown ? 'crowned' : ''}`} role="dialog" aria-modal="true" aria-labelledby="ten">
      {crown}
      <h2 id="ten" className={`band ${band}`}><img src={pic(`ui-bang-${band}`)} alt="" /><span>{title}</span></h2>
      {onClose && <button className="round close" aria-label="Đóng" onClick={shut}><Face n="dong" /></button>}
      <div className="inside">{children}</div>
    </div>
  </div>
}

/** Kết thúc ván: cả màn hình là căn phòng vừa chơi. Thắng thì phòng sáng sủa, Miu mừng; thua thì trời tối, Miu buồn. Hiện lên một lượt, không có món nào nhảy riêng. */
export function End({ kind, title, art, crown, wait = 0, children }: { kind: 'win' | 'lose'; title: string; art: string; crown?: ReactNode; wait?: number; children: ReactNode }) {
  const next = useNext(), band = kind === 'win' ? 'do' : 'bien'
  return <div className={`end ${kind} ${next}`} role="dialog" aria-modal="true" aria-labelledby="ket" style={{ '--wait': `${wait}ms` } as CSSProperties}>
    <img className="ground" src={ROOMS(art)} alt="" />{kind === 'win' && <i className="rays" aria-hidden="true" />}
    <div className="head">{crown}<h2 id="ket" className={`band ${band}`}><img src={pic(`ui-bang-${band}`)} alt="" /><span>{title}</span></h2></div>
    {/* hình nằm tuyệt đối trong ô trống giữa màn: Safari không thu hình theo height:100% của ô co giãn */}
    <div className="star-cat"><img src={pic(kind === 'win' ? 'meo-vui' : 'meo-buon')} alt="" /></div>
    <div className="inside">{children}</div>
  </div>
}
