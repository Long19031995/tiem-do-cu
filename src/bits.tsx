import { pic, SPRITES } from './art'
import type { Kind } from './engine/kinds'
import type { Bag, Meta } from './engine/meta'
import { motionOf } from './fx'

/** Những mẩu giao diện dùng ở nhiều màn hình. */
export const Glyph = ({ d }: { d: string }) => <svg className="glyph" viewBox="0 0 24 24" aria-hidden="true"><path d={d} fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" /></svg>
export const Icon = ({ kind }: { kind: Kind }) => <img className="icon" src={SPRITES[kind]} alt="" draggable={false} />
export const BULB = 'M9.500 18.500h5M10.500 21.500h3M8.600 14.800a6 6 0 1 1 6.800 0c-.6.5-.9 1-.9 1.700h-5c0-.7-.3-1.200-.9-1.700'
export const MAGNET = 'M5.500 4.500v8a6.500 6.500 0 0 0 13 0v-8h-4.500v8a2 2 0 0 1-4 0v-8zM5.500 8.500H10M14 8.500h4.500'
export const FLAME = 'M12 3c1 4 5.500 5.500 5.500 11a5.500 5.500 0 0 1-11 0c0-2.500 1.500-3.500 2-5.500 1.500 1 2 2 2 3 1.500-2 2-5 1.500-8.500z'
export const Coin = ({ n }: { n?: number }) => <span className="coin"><i aria-hidden="true" />{n !== undefined && <b>{n.toLocaleString('vi-VN')}</b>}<span className="unseen"> xu</span></span>

/** phần thưởng: xu, gợi ý, rương, điểm mùa */
export const Bagful = ({ bag, xp, small }: { bag: Bag; xp?: number; small?: boolean }) => <span className={`bag ${small ? 'small' : ''}`}>
  {!!bag.coins && <span><i className="c" aria-hidden="true" /><b>{bag.coins.toLocaleString('vi-VN')}</b><span className="unseen"> xu</span></span>}
  {!!bag.hints && <span><i className="h" aria-hidden="true"><Glyph d={BULB} /></i><b>{bag.hints}</b><span className="unseen"> gợi ý</span></span>}
  {!!bag.magnets && <span><i className="h m" aria-hidden="true"><Glyph d={MAGNET} /></i><b>{bag.magnets}</b><span className="unseen"> nam châm</span></span>}
  {!!bag.chests && <span><img src={pic('ruong')} alt="rương" /><b>{bag.chests}</b></span>}
  {!!xp && <span><img src={pic('sao')} alt="điểm mùa" /><b>{xp}</b></span>}
</span>

export function Switches({ meta, setMeta }: { meta: Meta; setMeta(f: (m: Meta) => Meta): void }) {
  const full = motionOf(meta.calm) === 'full'
  return <div className="switches">
    <button role="switch" aria-checked={!meta.mute} onClick={() => setMeta((m) => ({ ...m, mute: !m.mute }))}><Glyph d="M4 10v4h4l5 4V6L8 10zM16.500 9a4 4 0 0 1 0 6" />Âm thanh<i /></button>
    <button role="switch" aria-checked={!meta.noHint} onClick={() => setMeta((m) => ({ ...m, noHint: !m.noHint }))}><Glyph d={BULB} />Tự gợi ý khi để yên<i /></button>
    <button role="switch" aria-checked={full} onClick={() => setMeta((m) => ({ ...m, calm: full }))}><Glyph d="M12 3l2.200 6.300L21 12l-6.800 2.700L12 21l-2.200-6.300L3 12l6.800-2.700z" />Hiệu ứng<i /></button>
  </div>
}
