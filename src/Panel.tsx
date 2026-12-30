import type { CSSProperties, ReactNode } from 'react'
import { pic } from './art'

/** Khung popup dùng chung: khung bóng, ruy băng tên, và phần đội lên trên (sao, mèo). Mỗi popup tự chọn màu và cảnh bên trong. */
export function Panel({ tone, band, title, crown, rays, wait = 0, onClose, children }: {
  tone: 'vang' | 'tim' | 'la'; band: 'do' | 'bien' | 'vang'; title: string; crown?: ReactNode; rays?: boolean
  /** đợi hiệu ứng trong phòng diễn xong rồi mới hiện */
  wait?: number
  onClose?(): void; children: ReactNode
}) {
  return <div className={`veil ${tone}`} style={{ '--wait': `${wait}ms` } as CSSProperties} onClick={(e) => { if (onClose && e.target === e.currentTarget) onClose() }}>
    {rays && <i className="rays" aria-hidden="true" />}
    <div className={`panel ${crown ? 'crowned' : ''}`} role="dialog" aria-modal="true" aria-labelledby="ten">
      {crown}
      <h2 id="ten" className={`band ${band}`}><img src={pic(`ui-bang-${band}`)} alt="" /><span>{title}</span></h2>
      {onClose && <button className="round close" aria-label="Đóng" onClick={onClose}><svg className="glyph" viewBox="0 0 24 24" aria-hidden="true"><path d="M7 7l10 10M17 7L7 17" fill="none" stroke="currentColor" strokeWidth="3.4" strokeLinecap="round" /></svg></button>}
      <div className="inside">{children}</div>
    </div>
  </div>
}
