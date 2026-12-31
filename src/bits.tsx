import { pic, SPRITES } from './art'
import type { Kind } from './engine/kinds'
import type { Bag, Meta } from './engine/meta'
import { musicOn } from './engine/music'
import { motionOf } from './fx'

/** Những mẩu giao diện dùng ở nhiều màn hình. */
/** nút tròn và biểu tượng, hình ở src/art/nut-*.webp */
export const Face = ({ n }: { n: 'cai' | 'nghi' | 'dong' | 'dung' | 'den' | 'hut' | 'lui' | 'khoa' | 've' }) => <img className="face" src={pic(`nut-${n}`)} alt="" draggable={false} />
/** hình nhỏ ở đầu nút, nói nút làm gì trước khi kịp đọc chữ */
export const Sign = ({ n }: { n: 'choi' | 'nha' | 'lai' | 'phim' | 'lui' | 'tron' | 'qua' | 'may' }) => <img className="bt" src={pic(`bt-${n}`)} alt="" />
export const Flame = () => <img src={pic('lua')} alt="" />
export const Icon = ({ kind }: { kind: Kind }) => <img className="icon" src={SPRITES[kind]} alt="" draggable={false} />
/** Thanh tiến độ: ruột lấn 10px vào mỗi đầu viền, nên cộng dần tới 20px để 100% là đầy khít, 0% là trống. */
export const Fill = ({ p }: { p: number }) => { const v = Math.min(100, Math.max(0, p)); return <i style={{ width: `calc(${v}% + ${v / 5}px)`, opacity: v ? 1 : 0 }} /> }
export const Coin = ({ n }: { n?: number }) => <span className="coin"><i aria-hidden="true" />{n !== undefined && <b>{n.toLocaleString('vi-VN')}</b>}<span className="unseen"> xu</span></span>

/** phần thưởng: xu, gợi ý, rương, điểm mùa */
export const Bagful = ({ bag, xp, small }: { bag: Bag; xp?: number; small?: boolean }) => <span className={`bag ${small ? 'small' : ''}`}>
  {!!bag.coins && <span><i className="c" aria-hidden="true" /><b>{bag.coins.toLocaleString('vi-VN')}</b><span className="unseen"> xu</span></span>}
  {!!bag.hints && <span><Face n="den" /><b>{bag.hints}</b><span className="unseen"> gợi ý</span></span>}
  {!!bag.magnets && <span><Face n="hut" /><b>{bag.magnets}</b><span className="unseen"> nam châm</span></span>}
  {!!bag.chests && <span><img src={pic('ruong')} alt="rương" /><b>{bag.chests}</b></span>}
  {!!xp && <span><img src={pic('sao')} alt="điểm mùa" /><b>{xp}</b></span>}
</span>

export function Switches({ meta, setMeta }: { meta: Meta; setMeta(f: (m: Meta) => Meta): void }) {
  const full = motionOf(meta.calm) === 'full'
  return <div className="switches">
    <button role="switch" aria-checked={musicOn(meta)} onClick={() => setMeta((m) => ({ ...m, noMusic: musicOn(m) }))}><img src={SPRITES.radio} alt="" />Nhạc<i /></button>
    {/* ghi luôn noMusic để tắt tiếng động không kéo theo nhạc */}
    <button role="switch" aria-checked={!meta.mute} onClick={() => setMeta((m) => ({ ...m, noMusic: !musicOn(m), mute: !m.mute }))}><img src={SPRITES.phones} alt="" />Tiếng động<i /></button>
    <button role="switch" aria-checked={!meta.noHint} onClick={() => setMeta((m) => ({ ...m, noHint: !m.noHint }))}><Face n="den" />Tự gợi ý<i /></button>
    <button role="switch" aria-checked={full} onClick={() => setMeta((m) => ({ ...m, calm: full }))}><img src={pic('sao')} alt="" />Hiệu ứng<i /></button>
  </div>
}
