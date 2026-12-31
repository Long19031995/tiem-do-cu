import { useEffect, useState, type CSSProperties, type ReactNode } from 'react'
import { pic } from './art'
import { Face } from './bits'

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
  /** khung riêng từng việc: ảnh cài hoa (thắng), mây mưa (kẹt), bìa dán băng keo (thua), sổ lò xo (cài đặt), hộp quà (mua gói), vương miện (vé vàng) */
  frame: 'hoa' | 'may' | 'bia' | 'so' | 'qua' | 'vua'
  band: 'do' | 'bien' | 'vang'; title: string; crown?: ReactNode; rays?: boolean
  /** đợi hiệu ứng trong phòng diễn xong rồi mới hiện */
  wait?: number
  onClose?(): void; children: ReactNode
}) {
  const next = useNext()
  return <div className={`veil ${tone} ${next}`} style={{ '--wait': `${wait}ms` } as CSSProperties} onClick={(e) => { if (onClose && e.target === e.currentTarget) onClose() }}>
    {rays && <i className="rays" aria-hidden="true" />}
    <div className={`panel k-${frame} ${crown ? 'crowned' : ''}`} role="dialog" aria-modal="true" aria-labelledby="ten">
      {crown}
      <h2 id="ten" className={`band ${band}`}><img src={pic(`ui-bang-${band}`)} alt="" /><span>{title}</span></h2>
      {onClose && <button className="round close" aria-label="Đóng" onClick={onClose}><Face n="dong" /></button>}
      <div className="inside">{children}</div>
    </div>
  </div>
}
