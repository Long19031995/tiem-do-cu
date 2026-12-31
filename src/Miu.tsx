import { pic, ROOMS, SPRITES } from './art'
import { HOME } from './engine/meta'
import { KINDS } from './engine/kinds'

/** cỡ từng hình Miu đội mũ (rộng, cao); cùng tư thế và cùng bề ngang với hình không mũ, chỉ cao thêm phần mũ */
const SIZE: Record<string, [number, number]> = { hat: [420, 435], nonla: [420, 439], witchhat: [420, 477], pot: [420, 455] }
/** Miu vẫy tay trong khung 776x784, chân ở đáy; mũ nhô lên trên khung. */
export function Miu({ hat }: { hat: string }) {
  const f = SIZE[hat], h = f ? (776 * f[1]) / f[0] : 784
  return <image href={pic(f ? `miu-${hat}` : 'meo-chao')} y={784 - h} width={776} height={h} />
}

/** Những món đã bày trong phòng khách, xếp từ xa tới gần. */
export const Decor = ({ home }: { home: number[] }) => <>{HOME.map((c, i) => { const n = home[i], k = n ? KINDS[c.picks[n - 1]] : null
  return k && <g key={i} className="decor"><ellipse cx={c.x} cy={c.y - 5} rx={k.w * 0.46} ry={k.w * 0.15} fill="#6b3a2a" opacity=".26" /><image href={SPRITES[c.picks[n - 1]]} x={c.x - k.w * 0.6} y={c.y - k.h * 1.2} width={k.w * 1.2} height={k.h * 1.2} /></g> })}</>

/** Ngôi nhà ở màn chính: mái tai mèo, mặt trước mở để thấy căn phòng đang bày, Miu đứng ngoài sân. Một hình SVG nên co theo chỗ trống giữa hai cột tính năng. */
export const House = ({ home, hat }: { home: number[]; hat: string }) => <svg className="house" viewBox="0 0 920 1500" preserveAspectRatio="xMidYMax meet" aria-hidden="true">
  <ellipse cx="460" cy="1296" rx="452" ry="46" fill="#5d8a45" opacity=".28" />
  <rect x="58" y="300" width="804" height="990" rx="14" fill="#f6e3bd" stroke="#8a5a34" strokeWidth="7" />
  <svg x="88" y="326" width="744" height="930" viewBox="0 245 756 945" preserveAspectRatio="xMidYMax slice"><image href={ROOMS('khach')} y={-520} width={756} height={1710} /><Decor home={home} /></svg>
  <rect x="88" y="326" width="744" height="930" fill="none" stroke="#8a5a34" strokeWidth="6" />
  <image href={pic('nha-mai')} x="0" y="0" width="920" height="374" />
  <ellipse cx="470" cy="1470" rx="170" ry="26" fill="#4f7a3c" opacity=".3" /><g transform="translate(180 928) scale(.7)"><Miu hat={hat} /></g>
</svg>
