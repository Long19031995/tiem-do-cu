import { pic, SPRITES } from './art'

/** Chỗ đặt từng chiếc mũ, đo trên hình mèo phóng đôi (776x784): giữa vành, mép dưới, bề rộng, độ nghiêng theo đầu. cut: phần hình được giữ lại. */
const FIT: Record<string, { x: number; y: number; w: number; turn: number; size: [number, number]; cut?: string }> = {
  hat: { x: 452, y: 132, w: 500, turn: 7, size: [246, 156] },
  // nón lá: bỏ quai lụa, vì quai vẽ lơ lửng chứ không ôm cằm mèo
  nonla: { x: 452, y: 262, w: 560, turn: 17, size: [261, 219], cut: '-6,-6 268,-6 268,84 258,88 215,113 170,132 110,148 60,150 -6,158' },
  witchhat: { x: 452, y: 140, w: 520, turn: 2, size: [262, 210] },
  pot: { x: 452, y: 84, w: 350, turn: 6, size: [248, 180] },
}
/** Miu vẫy tay, đội mũ đang chọn. Mũ trùm lên khăn, rồi vẽ lại đôi tai đè lên vành mũ nên trông như đội thật. */
export function Miu({ hat, id }: { hat: string; id: string }) {
  const f = FIT[hat], s = f && f.w / f.size[0], cat = <image href={pic('meo-chao')} width={776} height={784} />
  return <>{cat}{f && <><defs>
    <clipPath id={`${id}-tai`}><polygon points="258,-10 330,-10 372,46 338,62 318,78 306,96 262,130" /><polygon points="516,78 548,44 604,20 645,30 645,190 622,172 592,136 566,112 545,96 526,86" /></clipPath>
    {f.cut && <clipPath id={`${id}-mu`}><polygon points={f.cut} /></clipPath>}</defs>
    <g transform={`rotate(${f.turn} ${f.x} ${f.y}) translate(${f.x - f.w / 2} ${f.y - f.size[1] * s}) scale(${s})`}><image href={SPRITES[hat as 'hat']} width={f.size[0]} height={f.size[1]} clipPath={f.cut && `url(#${id}-mu)`} /></g>
    <g clipPath={`url(#${id}-tai)`}>{cat}</g></>}</>
}
