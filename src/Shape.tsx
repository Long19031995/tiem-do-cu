import type { CSSProperties, ReactNode } from 'react'
import { ALL_KINDS, type Kind } from './engine/kinds'
import { ball, curve, face, hull, lathe, on, poly, ring, wing, wrap, type P } from './solid'

/* Mỗi món dựng từ khối thật (tròn xoay, cầu, trụ, hộp) chiếu theo góc của căn phòng, xem solid.ts.
 * Không có viền: chỉ một nét mảnh trong suốt để tách mảng màu. Ánh sáng luôn từ trên bên trái. */

const TONES = {
  red: ['#ffb29d', '#e8654d', '#a93725'], teal: ['#a4e4d9', '#3fa99c', '#1d6f68'], gold: ['#ffeaa6', '#eab344', '#b0741d'],
  blue: ['#b4cbf5', '#5b7fcc', '#33508f'], pink: ['#ffdbe0', '#ec95a5', '#b95a70'], wood: ['#f0c492', '#c88850', '#89532c'],
  moss: ['#d3e6a4', '#8caf55', '#567431'], paper: ['#fffdf6', '#f8ebcf', '#d9bf94'], steel: ['#fbfcfc', '#ccd3d6', '#8b969b'],
  ink: ['#6d5d62', '#3d3135', '#231b1e'], glass: ['#f4fdff', '#c4e4ec', '#8fbecb'], tea: ['#d99355', '#aa602b', '#7c3f17'],
  skin: ['#ffeed8', '#fbd7b2', '#e2ac80'],
} as const
type Tone = keyof typeof TONES

/** Màu và hình dùng chung; đặt một lần ở gốc trang, mỗi món trong phòng chỉ tham chiếu tới. */
export const Paints = () => <svg width="0" height="0" aria-hidden="true" style={{ position: 'absolute' }}><defs>
  {(Object.keys(TONES) as Tone[]).map((t) => { const [l, m, d] = TONES[t]; return [
    <linearGradient key={t} id={`m-${t}`} x1=".1" y1="0" x2=".75" y2="1"><stop offset="0" stopColor={l} /><stop offset=".45" stopColor={m} /><stop offset="1" stopColor={d} /></linearGradient>,
    <linearGradient key={t + 'l'} id={`l-${t}`} x1="0" y1="0" x2="1" y2=".7"><stop offset="0" stopColor={l} /><stop offset="1" stopColor={m} /></linearGradient>,
    <linearGradient key={t + 'd'} id={`d-${t}`} x1="0" y1="0" x2=".6" y2="1"><stop offset="0" stopColor={m} /><stop offset="1" stopColor={d} /></linearGradient>,
    <linearGradient key={t + 'r'} id={`r-${t}`}><stop offset="0" stopColor={m} /><stop offset=".24" stopColor={l} /><stop offset=".52" stopColor={m} /><stop offset="1" stopColor={d} /></linearGradient>] })}
  <radialGradient id="shine"><stop offset="0" stopColor="#fff" stopOpacity=".95" /><stop offset="1" stopColor="#fff" stopOpacity="0" /></radialGradient>
  <radialGradient id="orb" cx=".34" cy=".26" r=".8"><stop offset="0" stopColor="#fff" stopOpacity=".6" /><stop offset=".38" stopColor="#fff" stopOpacity="0" /><stop offset=".62" stopColor="#2b1020" stopOpacity="0" /><stop offset="1" stopColor="#2b1020" stopOpacity=".42" /></radialGradient>
  <radialGradient id="ground"><stop offset="0" stopColor="#3a1a10" stopOpacity=".62" /><stop offset=".6" stopColor="#3a1a10" stopOpacity=".4" /><stop offset="1" stopColor="#3a1a10" stopOpacity="0" /></radialGradient>
  {ALL_KINDS.flatMap((k) => PAL[k].map((c, v) => <g key={k + v} id={`mon-${k}-${v}`}>{DRAW[k](c)}</g>))}
  {(Object.keys(LYING) as Lying[]).flatMap((k) => PAL[k].map((c, v) => <g key={k + v} id={`nam-${k}-${v}`}>{LYING[k](c)}</g>))}
</defs></svg>

const m = (t: Tone) => `url(#m-${t})`, l = (t: Tone) => `url(#l-${t})`, d = (t: Tone) => `url(#d-${t})`, r = (t: Tone) => `url(#r-${t})`
const LINE = '#5a3324'
/** nét tách mảng: nâu trong suốt nên ăn theo màu của món, nhìn không ra viền */
const SOFT = '#4a201480'
const O = { stroke: SOFT, strokeWidth: 1.8, strokeLinejoin: 'round', strokeLinecap: 'round' } as const
const T = { ...O, strokeWidth: 1.2 } as const
const W = { fill: 'none', stroke: '#fff', strokeLinecap: 'round' } as const
/** quai, vòi: nét dày có viền */
const Tube = ({ path, w, c, hi }: { path: string; w: number; c: string; hi: string }) => <>
  <path d={path} fill="none" stroke="#6b3524" strokeWidth={w + 1.8} strokeLinecap="round" /><path d={path} fill="none" stroke={c} strokeWidth={w} strokeLinecap="round" />
  <path d={path} fill="none" stroke={hi} strokeWidth={w * 0.32} strokeLinecap="round" transform="translate(-.8 -1)" /></>
/** hoa vẽ trên mặt cong: k bóp ngang khi hoa quay sang bên, s bóp dọc vì nhìn từ trên xuống */
const Bloom = ({ at: [x, y], r, c = '#fff6e6', k = 1, s = 0.86 }: { at: P; r: number; c?: string; k?: number; s?: number }) => <g transform={`translate(${x} ${y}) scale(${k} ${s})`}>
  {[0, 72, 144, 216, 288].map((a) => <ellipse key={a} cy={-r * 0.62} rx={r * 0.42} ry={r * 0.52} transform={`rotate(${a})`} fill={c} stroke={SOFT} strokeWidth="1" />)}<circle r={r * 0.34} fill="#f0b53f" stroke={SOFT} strokeWidth="1" /></g>
/** mặt trước và mặt bên của hộp nhìn chéo */
const FRONT = 'matrix(.87 .5 0 1', SIDE = 'matrix(.87 -.5 0 1'

const PAL: Record<Kind, [Tone, Tone, Tone]> = {
  teapot: ['teal', 'red', 'blue'], clock: ['red', 'teal', 'gold'], radio: ['red', 'teal', 'wood'], camera: ['wood', 'blue', 'red'],
  book: ['blue', 'red', 'moss'], lamp: ['gold', 'teal', 'red'], vase: ['blue', 'pink', 'teal'], hat: ['wood', 'moss', 'blue'],
  record: ['red', 'gold', 'teal'], yarn: ['pink', 'gold', 'moss'], key: ['red', 'teal', 'blue'], bell: ['wood', 'red', 'teal'],
  cup: ['pink', 'blue', 'moss'], doll: ['red', 'blue', 'pink'],
}

/* ---------- khối của từng món: [bán kính, chiều cao] từ đáy lên ---------- */
const POT = curve([[20, 0], [31, 6], [39, 20], [38, 32], [30, 44], [21, 50]]), LID = curve([[23, 49], [23, 49], [20, 55], [10, 61], [4, 63]])
const wl = (q: number, z: number) => wing(q, z, true).map((k) => k.toFixed(1)).join(' ')
const SPOUT = `M${wl(30, 8)}C${wl(56, 8)} ${wl(58, 34)} ${wl(76, 48)}L${wl(65, 55)}C${wl(52, 46)} ${wl(48, 34)} ${wl(28, 34)}Z`
const POT_H = `M${wing(30, 42, false)}C${wing(52, 56, false)} ${wing(74, 34, false)} ${wing(35, 12, false)}`
const VASE = curve([[16, 0], [16, 0], [25, 8], [30, 24], [26, 40], [14, 54], [12, 58], [12, 58], [16, 63]])
const BELL = curve([[39, 0], [39, 0], [39, 4], [39, 4], [31, 10], [26, 24], [22, 36], [9, 45]]), GRIP = curve([[6, 44], [5, 50], [7, 60], [8, 67], [4, 73]])
const TANK = curve([[30, 0], [30, 0], [31, 5], [31, 5], [27, 11], [22, 24], [17, 32]]), GLASS = curve([[15, 40], [20, 51], [19, 64], [13, 80]]), CAP: P[] = [[18, 79], [18, 84], [11, 93], [10, 97], [7, 99]]
const LAMP_H = 'M-17-84C-22-122 22-122 17-84'
const CUP = curve([[14, 4], [14, 4], [15, 7], [25, 15], [31, 34]]), DISH: P[] = [[20, 0], [24, 2], [45, 8]], CUP_H = `M${on(52, 28, 27)}C${on(62, 56, 34)} ${on(62, 52, 6)} ${on(52, 23, 12)}`
const BRIM: P[] = [[52, 0], [56, 3], [54, 5]], CROWN = curve([[34, 4], [34, 4], [34, 16], [32, 28], [27, 35], [22, 37]])
const ROBE = curve([[21, 0], [21, 0], [26, 10], [27, 26], [22, 40], [13, 47]]), HEAD = -64
const YARN = 37, YARN_Y = -30, TAIL = 'M14-2C24 22 46 20 48 8S34-2 30 6'
const DISC: P[] = [[47, 0], [47, 4]]
/** đồng hồ: trụ nằm ngang, mặt số quay về phía trước bên trái */
const circle = (R: number, t: number, z = 40): P[] => Array.from({ length: 36 }, (_, i) => face(R * Math.cos((i * Math.PI) / 18), z + R * Math.sin((i * Math.PI) / 18), t))
const DIAL = 34, CLOCK = hull([...circle(DIAL, -11), ...circle(DIAL, 11)]), dome = (a: number) => { const [x, y] = face(a, 71); return lathe(curve([[13, 0], [13, 0], [12, 5], [7, 11], [1, 13]]), -99, 99, x, y) }
const leg = (a: number, t: number) => poly([face(a * 0.7, 14, t), face(a * 0.86, 3, t)], false), LEGS = [leg(-27, 9), leg(27, 9), leg(-27, -9), leg(27, -9)].join('')

const RADIO = 'M-52-20L-20-39Q-17-41-14-39L48-3Q51-1 51 3V27Q51 31 48 33L22 48Q18 50 15 48L-48 12Q-52 10-52 6Z', CAM = 'M-47-22L-18-39L46-3V31L16 48L-47 12Z'
const BOOK = 'M-54-8L-3-37Q0-39 3-37L54-8Q57-6 56 8V16L3 47Q0 49-3 47L-56 16V8Q-57-6-54-8Z'
/** quầng sáng tối phủ lên khối cong */
const Orb = ({ path }: { path: string }) => <path d={path} fill="url(#orb)" />
/** hình xoay mặt sang trái một chút cho khỏi nhìn thẳng */
const TURN = -15
const look = (a: number, e: number) => ball(25, HEAD, a + TURN, e + 15)

const DRAW: Record<Kind, (c: Tone) => ReactNode> = {
  teapot: (c) => <>
    <Tube path={POT_H} w={7} c={TONES[c][1]} hi={TONES[c][0]} />
    <path d={lathe(POT)} fill={r(c)} {...O} /><Orb path={lathe(POT)} />
    <path d={SPOUT} fill={r(c)} {...O} strokeWidth="1.400" /><ellipse cx={wing(70.5, 51.500, true)[0]} cy={wing(70.5, 51.500, true)[1]} rx="5.500" ry="3.200" transform={`rotate(18 ${wl(70.5, 51.5)})`} fill={TONES[c][2]} {...T} />
    <ellipse {...ring(24, 49)} fill={TONES[c][2]} opacity=".55" /><path d={lathe(LID)} fill={r(c)} {...O} /><Orb path={lathe(LID)} />
    <circle cy="-67" r="6" fill={m('gold')} {...T} /><circle cx="-2" cy="-69" r="1.800" fill="#fff" opacity=".85" />
    <path d={`M${on(-8, 39, 14)}q-9-5-13 3q8 5 13-3ZM${on(44, 39, 15)}q7-7 11-1q-4 7-11 1Z`} fill="#c3e59b" {...T} /><Bloom at={on(17, 39.5, 21)} r={12} k={0.94} /></>,
  clock: (c) => <>
    <path d={LEGS} stroke="#6b3524" strokeWidth="8" strokeLinecap="round" /><path d={LEGS} stroke={TONES[c][1]} strokeWidth="6" strokeLinecap="round" />
    <path d={dome(20)} fill={r('gold')} {...O} /><path d={poly([face(0, 72), face(0, 84)], false)} stroke="#6b3524" strokeWidth="4" strokeLinecap="round" /><ellipse cx={face(0, 85)[0]} cy={face(0, 85)[1]} rx="8" ry="4.500" fill={m('steel')} {...T} /><path d={dome(-20)} fill={r('gold')} {...O} />
    <path d={CLOCK} fill={d(c)} {...O} /><path d={CLOCK} fill="url(#orb)" opacity=".5" />
    <path d={poly(circle(DIAL, -11))} fill={m(c)} {...O} /><path d={poly(circle(26.5, -11))} fill={l('paper')} {...T} />
    <g transform={`${FRONT} ${face(0, 40, -11).join(' ')})`}><path d="M0-22V-18M0 18V22M-22 0H-18M18 0H22" stroke={LINE} strokeWidth="3.200" strokeLinecap="round" />
      <path d="M0-14V0L10 6" fill="none" stroke={LINE} strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" /><path d="M0 0L-10 9" stroke="#d9402c" strokeWidth="2" strokeLinecap="round" /><circle r="3.200" fill="#d9402c" />
      <path d="M-29-10A31 31 0 0 1-12-28" {...W} strokeWidth="3" opacity=".75" /></g></>,
  radio: (c) => <g transform="translate(0 -12)">
    <Tube path="M-26-24C-20-50 22-36 32-4" w={4.4} c="#c98d50" hi="#f0c492" />
    <path d="M-50-9L-22-25Q-19-27-16-25L50 12L20 31Z" fill={l(c)} {...O} />
    <g transform={`${FRONT} -51 -11)`}><rect width="82" height="38" rx="5" fill={m(c)} {...O} /><rect x="6" y="6" width="37" height="26" rx="3" fill={d('wood')} {...T} />
      <path d="M11 12H38M11 17H38M11 22H38M11 27H38" stroke="#6d3f1f" strokeWidth="2.200" strokeLinecap="round" /><rect x="48" y="6" width="28" height="11" rx="2" fill={l('paper')} {...T} /><path d="M65 6.500V16" stroke="#d9402c" strokeWidth="2.400" />
      <path d="M53 13V16M58 13V16M71 13V16" stroke="#8a6a45" strokeWidth="1.300" /><circle cx="55" cy="26" r="5.500" fill={m('gold')} {...T} /><circle cx="69" cy="26" r="5.500" fill={m('gold')} {...T} /><path d="M6 2.500H74" {...W} strokeWidth="2" opacity=".6" /></g>
    <g transform={`${SIDE} 20.300 30)`}><rect width="35" height="38" rx="4" fill={d(c)} {...O} /><path d="M9 11H26M9 17H26M9 23H26" stroke={LINE} strokeWidth="1.800" strokeLinecap="round" opacity=".6" /></g></g>,
  camera: (c) => <g transform="translate(0 -8)">
    <path d="M-47-14L-17.500-31L45.500 5L15.500 22Z" fill={l('steel')} {...O} /><path d="M-19-15L-7-22L14-10L2-3Z" fill={l('steel')} {...T} /><ellipse cx="29" cy="7" rx="6.500" ry="4" fill={m('gold')} {...T} />
    <g transform={`${SIDE} 15.600 22)`}><rect width="34" height="34" rx="3" fill={d('steel')} {...O} /><rect y="9" width="34" height="19" fill={d(c)} {...T} /></g>
    <g transform={`${FRONT} -47 -14)`}><rect x="30" y="-9" width="26" height="12" rx="2" fill={m('steel')} {...T} /><rect width="72" height="34" rx="4" fill={m('steel')} {...O} /><rect y="9" width="72" height="19" fill={m(c)} {...T} /><rect x="57" y="2" width="11" height="5" rx="1.500" fill="#ffe9a8" stroke={LINE} strokeWidth="1.300" /><circle cx="31" cy="19" r="15.500" fill={d('ink')} {...O} /></g>
    <g transform={`${FRONT} -54 -10)`}><circle cx="31" cy="19" r="15" fill={m('steel')} {...O} /><circle cx="31" cy="19" r="11" fill={d('ink')} {...T} /><circle cx="31" cy="19" r="7" fill="#5f88a8" /><circle cx="28" cy="16" r="3" fill="#eefaff" /></g></g>,
  book: (c) => <g transform="translate(0 -8)">
    <path d="M-52 7L0 37L52 7V20L0 50L-52 20Z" fill={m('paper')} {...O} /><path d="M-49 12L0 40.500L49 12M-49 16.500L0 45L49 16.500" fill="none" stroke="#c4a878" strokeWidth="1.300" />
    <path d="M-55 19L0 50.500L55 19V24L3 54.500Q0 56-3 54.500L-55 24Z" fill={d(c)} {...O} />
    <path d="M-54-1L-3-30Q0-32 3-30L54-1Q56 0 56 3T54 8L3 37Q0 39-3 37L-54 8Q-56 7-56 3T-54-1Z" fill={d(c)} {...O} /><path d="M-54-1L-3-30Q0-32 3-30L54-1Q55 0 54 1L3 30Q0 32-3 30L-54 1Q-55 0-54-1Z" fill={l(c)} {...T} />
    <path d="M-40 0L0-22.500L40 0L0 22.500Z" fill="none" stroke="#f3cc62" strokeWidth="3" strokeLinejoin="round" /><path d="M-21 0L0-12L21 0L0 12Z" fill={l('paper')} {...T} /><path d="M-10-1L3-8.500M-4 3.500L9-4" stroke="#8a6a45" strokeWidth="2.200" strokeLinecap="round" />
    <path d="M17 28V48L23 42L29 41V21Z" fill={m(c === 'red' ? 'gold' : 'red')} {...T} /></g>,
  lamp: (c) => <>
    <path d={lathe(TANK)} fill={r(c)} {...O} /><Orb path={lathe(TANK)} /><path d={lathe(TANK, 0, 5)} fill={r(c)} {...T} />
    <circle cx={on(62, 24, 24)[0]} cy={on(62, 24, 24)[1]} r="4.500" fill={m('gold')} {...T} />
    <path d={lathe([[19, 31], [21, 34], [21, 39], [17, 41]])} fill={r('gold')} {...O} /><ellipse {...ring(17, 41)} fill={TONES.gold[2]} />
    <path d={lathe(GLASS)} fill={l('glass')} fillOpacity=".92" {...O} /><ellipse {...ring(13, 43)} fill="#8a5a24" opacity=".5" /><ellipse cy="-58" rx="18" ry="20" fill="#ffe9a0" opacity=".55" />
    <path d="M0-76Q11-60 7-49Q0-43-7-49Q-11-60 0-76Z" fill="#f6962c" /><path d="M0-63Q5-54 0-47Q-5-54 0-63Z" fill="#fff3b0" /><path d="M-13-70Q-17-58-13-46" {...W} strokeWidth="3.200" opacity=".9" />
    <path d={LAMP_H} fill="none" stroke="#6b3524" strokeWidth="2.800" />
    <path d={lathe(CAP)} fill={r(c)} {...O} /><ellipse {...ring(7, 99)} fill={TONES[c][0]} {...T} /></>,
  vase: (c) => <>
    <path d={lathe(VASE)} fill={r(c)} {...O} /><path d={lathe(VASE, 18, 31)} fill={r('paper')} {...T} /><path d={lathe(VASE, 31, 99)} fill={r(c)} />
    {[-58, -30, -4, 22, 48].map((a) => <circle key={a} cx={on(a, 29.5, 24)[0]} cy={on(a, 29.5, 24)[1]} r="3.200" fill={TONES[c][1]} />)}<Orb path={lathe(VASE)} />
    <ellipse {...ring(16, 63)} fill={TONES[c][0]} {...T} /><ellipse {...ring(12, 62)} fill={TONES[c][2]} />
    <path d="M0-61Q-6-72-18-76M0-61Q0-74 3-88M0-61Q9-70 20-72M0-61Q-2-66-6-64" fill="none" stroke="#6f9a45" strokeWidth="3.200" strokeLinecap="round" />
    <path d="M8-64Q22-64 25-53Q13-50 8-64ZM-7-64Q-23-64-24-55Q-12-50-7-64Z" fill={l('moss')} {...T} /><Bloom at={[3, -89]} r={13} c="#ffe08a" s={0.78} /><Bloom at={[-19, -78]} r={13} c="#ffb29d" s={0.8} /><Bloom at={[20, -75]} r={12} s={0.8} /></>,
  hat: (c) => <>
    <path d={lathe(BRIM)} fill={d(c)} {...O} /><ellipse {...ring(54, 5)} fill={m(c)} /><ellipse cx="5" cy="-2" rx="38" ry="21" fill={TONES[c][2]} opacity=".45" />
    <path d={lathe(CROWN)} fill={r(c)} {...O} /><path d={lathe(CROWN, 4, 15)} fill={r(c === 'wood' ? 'red' : 'paper')} {...T} /><path d={lathe(CROWN, 15, 99)} fill={r(c)} /><Orb path={lathe(CROWN)} />
    <ellipse {...ring(25, 36)} fill={l(c)} opacity=".8" /><g transform="matrix(.707 .408 -.707 .408 0 -35)"><ellipse rx="20" ry="7" fill={TONES[c][2]} opacity=".6" /></g>
    <path d={poly([on(28, 34.5, 14), on(46, 34.5, 14), on(46, 34.5, 5), on(28, 34.5, 5)])} fill={l('gold')} {...T} /></>,
  record: (c) => <>
    <circle cx="3" cy="3" r="47" fill={TONES.ink[2]} {...O} /><circle r="47" fill={m('ink')} {...O} /><path d="M0 0L-27-37A46 46 0 0 1-9-45ZM0 0L27 37A46 46 0 0 1 9 45Z" fill="#fff" opacity=".22" />
    <circle r="39" fill="none" stroke="#7b6a70" strokeWidth="1.500" /><circle r="32.500" fill="none" stroke="#7b6a70" strokeWidth="1.500" /><circle r="26" fill="none" stroke="#7b6a70" strokeWidth="1.500" />
    <circle r="19.500" fill={m(c)} {...T} /><path d="M-10-8H10M-7-13H7M-8 10H8" stroke="#fff6e2" strokeWidth="2.800" strokeLinecap="round" /><circle r="4" fill={l('paper')} {...T} /></>,
  yarn: (c) => <>
    <path d={TAIL} fill="none" stroke="#6b3524" strokeWidth="6" strokeLinecap="round" /><path d={TAIL} fill="none" stroke={TONES[c][1]} strokeWidth="4.500" strokeLinecap="round" />
    <circle cy={YARN_Y} r={YARN} fill={TONES[c][1]} {...O} />
    {[[70, 20], [-10, 62], [-60, 15]].map(([a, e], g) => [-0.72, -0.5, -0.27, 0, 0.27, 0.5, 0.72].filter((_, i) => g !== 2 || i > 3).map((o) => <path key={`${g}${o}`} d={wrap(YARN - 1, YARN_Y, a, e, o)} fill="none" stroke={TONES[c][g === 1 ? 0 : 2]} strokeWidth={g === 1 ? 3 : 2.4} strokeLinecap="round" opacity={g === 1 ? 0.85 : 0.6} />))}
    <circle cy={YARN_Y} r={YARN} fill="url(#orb)" /></>,
  key: (c) => <>
    <path d="M-5.500-10H5.500V49Q0 54-5.500 49Z" fill={m('gold')} {...O} /><path d="M5.500 24H20V35H14V31H5.500ZM5.500 40H18V51H12V47H5.500Z" fill={d('gold')} {...O} />
    <path fillRule="evenodd" d="M0-55A23 21 0 1 1 0-13A23 21 0 1 1 0-55ZM0-45A12 11 0 1 0 0-23A12 11 0 1 0 0-45Z" fill={m('gold')} {...O} /><path d="M-10-14H10V-5H-10Z" fill={m('gold')} {...T} /><path d="M-9 2H9V8H-9Z" fill={d('gold')} {...T} />
    <path d="M-17-37Q-13-48-4-50M-2 12V42" {...W} strokeWidth="2.800" opacity=".8" /><path d="M-8-26Q-18-12-15-2" fill="none" stroke={LINE} strokeWidth="2" /><path d="M-24-3L-12-5L-9 17L-21 19Z" fill={m(c)} {...T} /><path d="M-19 4L-14 3M-18 9L-13 8" stroke="#fff6e2" strokeWidth="2" strokeLinecap="round" /></>,
  bell: (c) => <>
    <path d={lathe(BELL)} fill={r('gold')} {...O} /><path d={lathe(BELL, 0, 4)} fill={r('gold')} {...T} /><path d={lathe(BELL, 12, 15)} fill={TONES.gold[2]} opacity=".55" /><path d={lathe(BELL, 15, 17)} fill="#fff0b8" opacity=".8" /><path d={lathe(BELL, 17, 99)} fill={r('gold')} /><Orb path={lathe(BELL)} />
    <path d="M-14-36Q-19-22-20-12" {...W} strokeWidth="4.500" opacity=".7" /><path d={lathe(GRIP)} fill={r(c)} {...O} /><path d={lathe([[10, 42], [10, 46], [7, 48]])} fill={r('gold')} {...T} /><ellipse cx="-2" cy="-72" rx="3" ry="2" fill="#fff" opacity=".6" /></>,
  cup: (c) => <>
    <path d={lathe(DISH)} fill={d('paper')} {...O} /><ellipse {...ring(45, 8)} fill={l('paper')} {...T} /><ellipse {...ring(38, 7.5)} fill="none" stroke={TONES[c][1]} strokeWidth="2.800" /><ellipse cx="4" cy="-4" rx="25" ry="14" fill="#b8956c" opacity=".55" />
    <path d={lathe(CUP)} fill={r('paper')} {...O} /><path d={lathe(CUP, 19, 28)} fill={r(c)} {...T} /><path d={lathe(CUP, 28, 99)} fill={r('paper')} /><Orb path={lathe(CUP)} />
    <ellipse {...ring(31, 34)} fill={l('paper')} {...O} /><ellipse {...ring(27, 31.5)} fill={d('tea')} {...T} /><path d="M-17-34Q-8-42 7-41" fill="none" stroke="#f6c897" strokeWidth="2.200" strokeLinecap="round" opacity=".9" />
    <Tube path={CUP_H} w={5} c="#f6e8cf" hi="#fff" /></>,
  doll: (c) => <>
    <path d={lathe(ROBE)} fill={r(c)} {...O} /><path d={lathe(ROBE, 17, 29)} fill={r('gold')} {...T} /><path d={lathe(ROBE, 29, 99)} fill={r(c)} />
    <path d={poly([on(-58, 16, 45), on(TURN, 25.5, 30), on(14, 16, 45)])} fill={l('paper')} {...T} /><path d={poly([on(TURN - 14, 27.5, 28), on(TURN + 14, 27.5, 28), on(TURN + 14, 27.5, 17), on(TURN - 14, 27.5, 17)])} fill={d(c)} {...T} />
    <Bloom at={on(30, 24.5, 7)} r={7} k={0.88} /><Bloom at={on(-46, 24.5, 6)} r={6} k={0.75} /><Bloom at={on(44, 24, 36)} r={6} k={0.75} /><Orb path={lathe(ROBE)} />
    <circle cy={HEAD} r="25" fill={m('ink')} {...O} />
    <path d={poly([...[-58, -52, -40, -25, -8].map((a) => look(a, 24 - Math.abs(a) * 0.2)), look(0, 32), ...[8, 25, 40, 52, 58].map((a) => look(a, 24 - a * 0.2)), ...[58, 52, 40, 20, 0, -20, -40, -52, -58].map((a, i) => look(a, [-14, -32, -46, -54, -56, -54, -46, -32, -14][i]))])} fill={l('skin')} {...T} />
    {[-20, 20].map((a) => <ellipse key={a} cx={look(a, -8)[0]} cy={look(a, -8)[1]} rx="2.300" ry="2.700" fill={LINE} />)}{[-37, 37].map((a) => <ellipse key={a} cx={look(a, -22)[0]} cy={look(a, -22)[1]} rx="3.200" ry="2" fill="#f59a8c" />)}<path d={`M${look(-8, -24)}Q${look(0, -34)} ${look(8, -24)}`} fill="none" stroke="#a93725" strokeWidth="1.900" strokeLinecap="round" />
    <circle cy={HEAD} r="25" fill="url(#orb)" opacity=".8" /><Bloom at={ball(25, HEAD, 48, 38)} r={9} c="#ffdbe0" /></>,
}

/** đồ dẹt: trong phòng thì nằm trên mặt phẳng, còn trên ngăn và khay thì dựng thẳng cho dễ nhận */
type Lying = 'record' | 'key'
const FLOOR = 'matrix(.707 .408 -.707 .408 0 0)'
const LYING: Record<Lying, (c: Tone) => ReactNode> = {
  record: (c) => <>
    <path d={lathe(DISC)} fill={TONES.ink[2]} {...O} /><ellipse {...ring(47, 4)} fill={m('ink')} /><path d={`M0-4L${on(-150, 46, 4)}L${on(-122, 46, 4)}ZM0-4L${on(30, 46, 4)}L${on(58, 46, 4)}Z`} fill="#fff" opacity=".2" />
    {[40, 33.5, 27].map((q) => <ellipse key={q} {...ring(q, 4)} fill="none" stroke="#7b6a70" strokeWidth="1.300" />)}
    <ellipse {...ring(19, 4)} fill={m(c)} {...T} /><path d="M-9-8H9M-8 1H8" stroke="#fff6e2" strokeWidth="2.200" strokeLinecap="round" /><ellipse {...ring(3.6, 4)} fill={l('paper')} {...T} /></>,
  key: (c) => <><g transform={FLOOR}><path d={KEY} fill={TONES.gold[2]} fillRule="evenodd" /></g><g transform="translate(0 -4.500)"><g transform={FLOOR}>{DRAW.key(c)}</g></g></>,
}

/* ---------- bóng dáng, dùng cho viền báo hiệu và lớp phủ tối ---------- */
const DOT = (x: number, y: number, q: number) => `M${x - q} ${y}a${q} ${q} 0 1 1 ${2 * q} 0a${q} ${q} 0 1 1 ${-2 * q} 0Z`
const LOOP = 'M-26-36C-20-62 22-48 32-16'
const KEY = 'M0-55A23 21 0 0 1 0-13A23 21 0 0 1 0-55ZM0-45A12 11 0 1 0 0-23A12 11 0 1 0 0-45ZM-10-14H10V-5L5.500-3V24H20V35H14V31H5.500V40H18V51H-5.500V-5H-10ZM-24-3L-12-5L-9 17L-21 19Z'
type Sil = [fill: string, tube?: string, width?: number]
const SIL: Record<Kind, Sil> = {
  teapot: [lathe(POT) + SPOUT + lathe(LID) + DOT(0, -67, 6), POT_H, 8], clock: [CLOCK + dome(-20) + dome(20) + DOT(0, -85, 5), LEGS, 7],
  radio: [RADIO, LOOP, 6], camera: [CAM + DOT(-29, 5, 15)], book: [BOOK],
  lamp: [lathe(TANK) + lathe([[21, 31], [21, 40]]) + lathe(GLASS) + lathe(CAP), LAMP_H, 3],
  vase: [`${lathe(VASE)}${DOT(-19, -78, 12)}${DOT(20, -75, 11)}${DOT(3, -89, 12)}M-24-55L-9-68H10L25-53L12-50H-12Z`], hat: [lathe(BRIM) + lathe(CROWN)],
  record: [`${DOT(0, 0, 47)}${DOT(3, 3, 47)}`], yarn: [DOT(0, YARN_Y, YARN), TAIL, 5], key: [KEY],
  bell: [lathe(BELL) + lathe(GRIP)], cup: [lathe(DISH) + lathe(CUP), CUP_H, 6], doll: [lathe(ROBE) + DOT(0, HEAD, 25) + DOT(...ball(25, HEAD, 48, 38), 8)],
}
const Sil = ({ sil: [fill, tube, w] }: { sil: Sil }) => <><path d={fill} />{tube && <path d={tube} className="tube" style={{ '--w': w } as CSSProperties} />}</>

/** Bóng đổ dưới chân, viền báo hiệu (chỉ hiện khi gợi ý hoặc bị kẹt), hình màu, rồi lớp phủ tối cho món đang bị đè.
 * Gốc hình là tâm đáy; dời để tâm khung hình về (0, 0). */
export function Shape({ kind, variant = 0, lie = false, flip = false }: { kind: Kind; variant?: number; lie?: boolean; flip?: boolean }) {
  const down = lie && (kind === 'key' || kind === 'record'), sil = down && kind === 'record' ? ([lathe(DISC)] as Sil) : SIL[kind], [x, y] = down ? [0, 0] : ORIGIN[kind]
  const wrapSil = (cls: string) => <g className={cls}>{down && kind === 'key' ? <g transform={FLOOR}><Sil sil={sil} /></g> : <Sil sil={sil} />}</g>
  const [sw, sx, sy] = SHADE[kind]
  return <>
    {lie && <ellipse className="cast" cx={sx} cy={y + sy} rx={sw} ry={sw * 0.577} fill="url(#ground)" />}
    <g transform={`scale(${flip ? -1 : 1} 1) translate(${x} ${y})`}>{wrapSil('edge')}<use href={`#${down ? 'nam' : 'mon'}-${kind}-${variant}`} />{wrapSil('shade')}</g></>
}

/** dời gốc (tâm đáy) để hình nằm giữa khung */
const ORIGIN: Record<Kind, [number, number]> = {
  teapot: [5, 30], clock: [0, 41], radio: [0, 0], camera: [0, 0], book: [0, 0], lamp: [0, 48], vase: [0, 46], hat: [0, 11], record: [0, 0], yarn: [-4, 25], key: [0, 0], bell: [0, 26], cup: [0, 17], doll: [0, 39],
}
/** bóng dưới chân: bề rộng, lệch ngang, lệch dọc; đồ gỗ đổ bóng về phía nào thì đồ vật đổ về phía đó */
const SHADE: Record<Kind, [number, number, number]> = {
  teapot: [44, 8, 3], clock: [42, 6, 2], radio: [66, 8, 18], camera: [60, 8, 16], book: [68, 5, 16], lamp: [42, 8, 3], vase: [36, 9, 3], hat: [66, 5, 4], record: [56, 4, 3], yarn: [42, 8, 2], key: [40, 3, 3], bell: [50, 6, 3], cup: [40, 7, 4], doll: [36, 8, 3],
}

export const Icon = ({ kind, variant }: { kind: Kind; variant?: number }) =>
  <svg viewBox="-68 -68 136 136" aria-hidden="true"><Shape kind={kind} variant={variant} /></svg>

/** màu chính của món, để vệt bay cùng màu với nó */
export const colorOf = (kind: Kind, variant: number) => TONES[PAL[kind][variant] === 'ink' ? 'gold' : PAL[kind][variant]][1]
