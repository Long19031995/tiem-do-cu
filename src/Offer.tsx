import { pic } from './art'
import { Bagful } from './bits'
import { lockedGifts, onSale, PACKS, PASS_BAG, saving, TIERS, worth, type Meta } from './engine/meta'
import { opened } from './engine/unlock'

export const dong = (n: number) => `${n.toLocaleString('vi-VN')}đ`
/** nút trả tiền thật luôn màu xanh lá đậm; vé vàng màu vàng; đổi bằng xu màu xanh dương. Nhìn màu là biết tiêu gì. */
export const Cta = ({ id }: { id: string }) => <i className={`cta ${PACKS[id].premium ? 'vang' : ''}`}>{dong(PACKS[id].price)}</i>
export const Badge = ({ meta, id }: { meta: Meta; id: string }) => { const n = saving(meta, id); return n > 0 ? <em className="huy" aria-label={`rẻ hơn mua lẻ ${n}%`}>-{n}%</em> : null }

/** Ba mức: xin (vé vàng) > tiec (gói ưu đãi) > nhe (tiện ích). Hàng thường không dùng thẻ này. */
const LOOK: Record<string, { look: 'xin' | 'tiec' | 'nhe'; hero: string; note: string }> = {
  pass: { look: 'xin', hero: 'hero-ve', note: `${TIERS.length} phần quà vàng` },
  start: { look: 'tiec', hero: 'hero-chao', note: 'Chỉ bán một lần' },
  save: { look: 'tiec', hero: 'hero-cuu', note: 'Đủ cho 3 lần kẹt khay' },
  noads: { look: 'nhe', hero: 'hero-tv', note: 'Nhận thưởng luôn, khỏi xem' },
  pig: { look: 'tiec', hero: 'hero-heo', note: 'Xu bạn đã dành dụm' },
}
export const heroOf = (id: string) => LOOK[id]?.hero ?? `ic-xu${id[1]}`

export function Offer({ id, meta, onBuy }: { id: string; meta: Meta; onBuy(id: string): void }) {
  const { look, hero, note } = LOOK[id], wait = lockedGifts(meta), held = id === 'pass' && worth(wait) > 0
  return <button className={`offer ${look} o-${id}`} onClick={() => onBuy(id)}>
    {look !== 'nhe' && <i className="rays" aria-hidden="true" />}
    <img className="hero" src={pic(hero)} alt="" />
    <span className="what"><b>{PACKS[id].name}</b>{held && <small>Đang chờ bạn mở:</small>}<span className="loot"><Bagful bag={id === 'pass' ? (held ? wait : PASS_BAG) : id === 'pig' ? { coins: meta.pig } : PACKS[id].bag} /></span></span>
    <Badge meta={meta} id={id} />
    <span className="foot"><small>{note}</small><Cta id={id} /></span>
  </button>
}
/** gói đang mở bán, quan trọng xếp trước */
export const deals = (meta: Meta) => !opened(meta, 'shop') ? [] : ['start', 'pig', 'pass', 'save', 'noads'].filter((id) => onSale(meta, id) && ((id !== 'pig' && id !== 'pass') || opened(meta, id)))
