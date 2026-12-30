import type { CSSProperties, ReactNode } from 'react'
import type { Kind } from './engine/kinds'

/* Nét vẽ: viền nâu, màu chuyển sáng tối, ánh sáng luôn từ trên bên trái. Đồ hộp dựng theo hai trục nghiêng 30 độ. */

const TONES = {
  red: ['#ffb29d', '#e8654d', '#a93725'], teal: ['#a4e4d9', '#3fa99c', '#1d6f68'], gold: ['#ffeaa6', '#eab344', '#b0741d'],
  blue: ['#b4cbf5', '#5b7fcc', '#33508f'], pink: ['#ffdbe0', '#ec95a5', '#b95a70'], wood: ['#f0c492', '#c88850', '#89532c'],
  moss: ['#d3e6a4', '#8caf55', '#567431'], paper: ['#fffdf6', '#f8ebcf', '#d9bf94'], steel: ['#fbfcfc', '#ccd3d6', '#8b969b'],
  ink: ['#6d5d62', '#3d3135', '#231b1e'], glass: ['#f4fdff', '#c4e4ec', '#8fbecb'], tea: ['#d99355', '#aa602b', '#7c3f17'],
  skin: ['#ffeed8', '#fbd7b2', '#e2ac80'],
} as const
type Tone = keyof typeof TONES

/** Màu dùng chung cho mọi hình; chỉ cần đặt một lần ở gốc trang. */
export const Paints = () => <svg width="0" height="0" aria-hidden="true" style={{ position: 'absolute' }}><defs>
  {(Object.keys(TONES) as Tone[]).map((t) => { const [l, m, d] = TONES[t]; return [
    <linearGradient key={t} id={`m-${t}`} x1=".1" y1="0" x2=".75" y2="1"><stop offset="0" stopColor={l} /><stop offset=".45" stopColor={m} /><stop offset="1" stopColor={d} /></linearGradient>,
    <linearGradient key={t + 'l'} id={`l-${t}`} x1="0" y1="0" x2="1" y2=".7"><stop offset="0" stopColor={l} /><stop offset="1" stopColor={m} /></linearGradient>,
    <linearGradient key={t + 'd'} id={`d-${t}`} x1="0" y1="0" x2=".6" y2="1"><stop offset="0" stopColor={m} /><stop offset="1" stopColor={d} /></linearGradient>] })}
  <radialGradient id="shine"><stop offset="0" stopColor="#fff" stopOpacity=".95" /><stop offset="1" stopColor="#fff" stopOpacity="0" /></radialGradient>
</defs></svg>

const m = (t: Tone) => `url(#m-${t})`, l = (t: Tone) => `url(#l-${t})`, d = (t: Tone) => `url(#d-${t})`
const LINE = '#5a3324'
const O = { stroke: LINE, strokeWidth: 3.2, strokeLinejoin: 'round', strokeLinecap: 'round' } as const
const T = { ...O, strokeWidth: 1.9 } as const
const W = { fill: 'none', stroke: '#fff', strokeLinecap: 'round' } as const
/** quai, vòi: nét dày có viền */
const Tube = ({ path, w, c, hi }: { path: string; w: number; c: string; hi: string }) => <>
  <path d={path} fill="none" stroke={LINE} strokeWidth={w + 6} strokeLinecap="round" /><path d={path} fill="none" stroke={c} strokeWidth={w} strokeLinecap="round" />
  <path d={path} fill="none" stroke={hi} strokeWidth={w * 0.3} strokeLinecap="round" transform="translate(-1 -1.200)" /></>
const Bloom = ({ x, y, r, c = '#fff6e6' }: { x: number; y: number; r: number; c?: string }) => <g transform={`translate(${x} ${y})`}>
  {[0, 72, 144, 216, 288].map((a) => <ellipse key={a} cy={-r * 0.62} rx={r * 0.42} ry={r * 0.52} transform={`rotate(${a})`} fill={c} stroke={LINE} strokeWidth="1.200" />)}<circle r={r * 0.34} fill="#f0b53f" stroke={LINE} strokeWidth="1.200" /></g>
/** mặt trước và mặt bên của hộp nhìn chéo */
const FRONT = 'matrix(.87 .5 0 1', SIDE = 'matrix(.87 -.5 0 1'

const PAL: Record<Kind, [Tone, Tone, Tone]> = {
  teapot: ['teal', 'red', 'blue'], clock: ['red', 'teal', 'gold'], radio: ['red', 'teal', 'wood'], camera: ['wood', 'blue', 'red'],
  book: ['blue', 'red', 'moss'], lamp: ['gold', 'teal', 'red'], vase: ['blue', 'pink', 'teal'], hat: ['wood', 'moss', 'blue'],
  record: ['red', 'gold', 'teal'], yarn: ['pink', 'gold', 'moss'], key: ['red', 'teal', 'blue'], bell: ['wood', 'red', 'teal'],
  cup: ['pink', 'blue', 'moss'], doll: ['red', 'blue', 'pink'],
}

const POT = 'M-38 4C-38-18-22-26 0-26S40-18 40 4C40 26 26 41 1 41S-38 26-38 4Z', SPOUT = 'M-27 18C-46 12-44-8-58-18L-48-23C-34-18-35-2-23 0Z', POT_H = 'M35-2C60-20 60 30 29 22'
const VASE = 'M-14-13Q0-9 14-13L12-1Q34 10 28 34Q23 53 0 53T-28 34Q-34 10-12-1Z', BELL = 'M0-26C22-26 23-4 27 14Q30 25 40 31Q41 39 0 40Q-41 39-40 31Q-30 25-27 14C-23-4-22-26 0-26Z'
const CROWN = 'M-33 8Q-36-35-12-33Q0-26 12-33Q36-35 33 8Q0 23-33 8Z', CUP = 'M-32-23C-31 4-22 20 0 20S31 4 32-23Z', CUP_H = 'M28-17C52-24 50 10 22 6'
const KIMONO = 'M-19-6H19Q31 16 28 44Q26 54 0 54T-28 44Q-31 16-19-6Z', LAMP_B = 'M-18 20Q0 26 18 20L30 45Q31 55 0 56Q-31 55-30 45Z', GLASS = 'M-13-37Q0-33 13-37Q30-14 17 12Q0 17-17 12Q-30-14-13-37Z'
const RADIO = 'M-52-20L-20-39Q-17-41-14-39L48-3Q51-1 51 3V27Q51 31 48 33L22 48Q18 50 15 48L-48 12Q-52 10-52 6Z', CAM = 'M-47-22L-18-39L46-3V31L16 48L-47 12Z'
const BOOK = 'M-54-8L-3-37Q0-39 3-37L54-8Q57-6 56 8V16L3 47Q0 49-3 47L-56 16V8Q-57-6-54-8Z'

const DRAW: Record<Kind, (c: Tone) => ReactNode> = {
  teapot: (c) => <>
    <Tube path={POT_H} w={6.5} c={TONES[c][1]} hi={TONES[c][0]} />
    <path d={SPOUT} fill={m(c)} {...O} /><ellipse cx="-53" cy="-20.500" rx="5.500" ry="2.800" transform="rotate(-27 -53 -20.500)" fill={TONES[c][2]} {...T} />
    <path d="M-22 35Q1 47 25 35L24 42Q1 50-21 42Z" fill={d(c)} {...T} /><path d={POT} fill={m(c)} {...O} />
    <ellipse cx="1" cy="-21" rx="25" ry="8" fill={d(c)} {...T} /><path d="M-21-22C-18-37 20-37 23-22Q1-13-21-22Z" fill={m(c)} {...O} />
    <circle cx="1" cy="-37" r="6" fill={m('gold')} {...T} /><circle cx="-1" cy="-39" r="1.800" fill="#fff" opacity=".85" />
    <ellipse cx="-20" cy="-2" rx="8" ry="13" transform="rotate(20 -20 -2)" fill="url(#shine)" opacity=".8" />
    <path d="M-10 22Q-18 16-22 24Q-14 28-10 22ZM25 21Q32 14 36 20Q31 27 25 21Z" fill="#c3e59b" stroke={LINE} strokeWidth="1.200" /><Bloom x={8} y={10} r={13} /></>,
  clock: (c) => <>
    <path d="M-24 34L-32 47M27 34L35 47" stroke={LINE} strokeWidth="12" strokeLinecap="round" /><path d="M-24 34L-32 47M27 34L35 47" stroke={TONES[c][1]} strokeWidth="6" strokeLinecap="round" />
    <path d="M0-34V-47" {...O} strokeWidth="6" /><path d="M-9-50H10V-43H-9Z" fill={m('steel')} {...T} />
    <path d="M-39-23A16 16 0 0 1-10-39Z" fill={m('gold')} {...O} /><path d="M39-25A16 16 0 0 0 11-39Z" fill={m('gold')} {...O} />
    <circle cx="7" cy="3" r="38" fill={d(c)} {...O} /><circle cy="4" r="38" fill={m(c)} {...O} /><circle cy="4" r="28.500" fill={l('paper')} {...T} />
    <path d="M0-19V-15M0 23V27M-23 4H-19M19 4H23" stroke={LINE} strokeWidth="3.500" strokeLinecap="round" />
    <path d="M0-11V4L12 11" fill="none" stroke={LINE} strokeWidth="4.500" strokeLinecap="round" strokeLinejoin="round" /><path d="M0 4L-12 14" stroke="#d9402c" strokeWidth="2" strokeLinecap="round" /><circle cy="4" r="3.500" fill="#d9402c" />
    <path d="M-32-6A34 34 0 0 1-15-26" {...W} strokeWidth="4" opacity=".8" /></>,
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
    <path d="M-16-42C-22-68 22-68 16-42" fill="none" {...O} strokeWidth="4" /><path d="M-9-56H9L13-46H-13Z" fill={m(c)} {...T} /><ellipse cy="-43" rx="16" ry="5" fill={d(c)} {...O} />
    <path d={GLASS} fill={l('glass')} {...O} /><ellipse cy="-8" rx="18" ry="20" fill="url(#shine)" opacity=".7" /><path d="M0-28Q13-10 8 3Q0 11-8 3Q-13-8 0-28Z" fill="#f6962c" stroke="#c9601a" strokeWidth="1.500" /><path d="M0-12Q6-3 0 5Q-6-3 0-12Z" fill="#fff3b0" />
    <path d="M-15-28Q-23-12-16 3" {...W} strokeWidth="3.500" opacity=".9" /><path d="M-21 11Q0 18 21 11V20Q0 27-21 20Z" fill={m('gold')} {...O} />
    <path d={LAMP_B} fill={m(c)} {...O} /><path d="M-26 39Q0 47 27 39" fill="none" stroke={TONES[c][0]} strokeWidth="3" strokeLinecap="round" opacity=".75" /><circle cx="25" cy="24" r="4.500" fill={m('gold')} {...T} /></>,
  vase: (c) => <>
    <path d="M0-10Q-5-28-16-34M0-10V-40M0-10Q8-26 18-30" fill="none" stroke={LINE} strokeWidth="6.500" strokeLinecap="round" /><path d="M0-10Q-5-28-16-34M0-10V-40M0-10Q8-26 18-30" fill="none" stroke="#7fa653" strokeWidth="3" strokeLinecap="round" />
    <path d="M10-20Q24-22 25-12Q14-9 10-20ZM-9-20Q-24-20-25-11Q-13-8-9-20Z" fill={l('moss')} {...T} /><Bloom x={-18} y={-34} r={13} c="#ffb29d" /><Bloom x={20} y={-32} r={12} /><Bloom x={1} y={-42} r={13} c="#ffe08a" />
    <path d={VASE} fill={m(c)} {...O} /><ellipse cy="-13" rx="14" ry="4.500" fill={d(c)} {...T} />
    <path d="M-30 17Q0 30 30 17L30 27Q0 40-30 27Z" fill={l('paper')} {...T} /><path d="M-22 25.500L-15 27.500M-7 29.500H0M9 29L16 27M22 25L25 23.500" stroke={TONES[c][1]} strokeWidth="4" strokeLinecap="round" /><ellipse cx="-14" cy="11" rx="6" ry="9" transform="rotate(25 -14 11)" fill="url(#shine)" opacity=".85" /></>,
  hat: (c) => <>
    <path d="M-56 13Q-54 34 0 34T56 13Z" fill={d(c)} {...O} /><ellipse cy="11" rx="56" ry="18" fill={m(c)} {...O} /><ellipse cy="10" rx="36" ry="10" fill={TONES[c][2]} opacity=".45" />
    <path d={CROWN} fill={m(c)} {...O} /><path d="M-34-7Q0 9 34-7L33 8Q0 23-33 8Z" fill={m(c === 'wood' ? 'red' : 'paper')} {...T} /><path d="M18-1L31-5V9L18 13Z" fill={l('gold')} {...T} />
    <path d="M-12-33Q0-26 12-33Q6-13 0-10Q-6-13-12-33Z" fill={TONES[c][2]} opacity=".5" /><path d="M-26-10Q-26-25-18-29" {...W} strokeWidth="4" opacity=".55" /><path d="M-47 8Q-40 0-34-1" {...W} strokeWidth="3" opacity=".5" /></>,
  record: (c) => <>
    <circle cx="3" cy="3" r="47" fill={TONES.ink[2]} {...O} /><circle r="47" fill={m('ink')} {...O} /><path d="M0 0L-27-37A46 46 0 0 1-9-45ZM0 0L27 37A46 46 0 0 1 9 45Z" fill="#fff" opacity=".22" />
    <circle r="39" fill="none" stroke="#7b6a70" strokeWidth="1.500" /><circle r="32.500" fill="none" stroke="#7b6a70" strokeWidth="1.500" /><circle r="26" fill="none" stroke="#7b6a70" strokeWidth="1.500" />
    <circle r="19.500" fill={m(c)} {...T} /><path d="M-10-8H10M-7-13H7M-8 10H8" stroke="#fff6e2" strokeWidth="2.800" strokeLinecap="round" /><circle r="4" fill={l('paper')} {...T} /></>,
  yarn: (c) => <>
    <path d="M18 30Q30 46 44 34T38 20" fill="none" stroke={LINE} strokeWidth="9" strokeLinecap="round" /><path d="M18 30Q30 46 44 34T38 20" fill="none" stroke={TONES[c][1]} strokeWidth="4.500" strokeLinecap="round" />
    <circle cy="-1" r="38" fill={m(c)} {...O} />
    <path d="M-34-12Q-10-38 18-34M-36 0Q-8-32 28-24M-34 12Q-6-22 34-12M-28 22Q0-10 36 2" fill="none" stroke={TONES[c][2]} strokeWidth="2.800" strokeLinecap="round" opacity=".75" />
    <path d="M-16 32Q-10 6 14-8M-4 35Q2 14 26 0M9 34Q14 20 33 10" fill="none" stroke={TONES[c][2]} strokeWidth="2.800" strokeLinecap="round" opacity=".75" /><path d="M-32-6Q-10-32 22-30M-31 17Q-4-16 35-5M-10 34Q-4 10 20-4" fill="none" stroke={TONES[c][0]} strokeWidth="2.600" strokeLinecap="round" /><ellipse cx="-16" cy="-18" rx="10" ry="8" fill="url(#shine)" opacity=".65" /></>,
  key: (c) => <>
    <path d="M-5.500-10H5.500V49Q0 54-5.500 49Z" fill={m('gold')} {...O} /><path d="M5.500 24H20V35H14V31H5.500ZM5.500 40H18V51H12V47H5.500Z" fill={d('gold')} {...O} />
    <path fillRule="evenodd" d="M0-55A23 21 0 1 1 0-13A23 21 0 1 1 0-55ZM0-45A12 11 0 1 0 0-23A12 11 0 1 0 0-45Z" fill={m('gold')} {...O} /><path d="M-10-14H10V-5H-10Z" fill={m('gold')} {...T} /><path d="M-9 2H9V8H-9Z" fill={d('gold')} {...T} />
    <path d="M-17-37Q-13-48-4-50M-2 12V42" {...W} strokeWidth="2.800" opacity=".8" /><path d="M-8-26Q-18-12-15-2" fill="none" stroke={LINE} strokeWidth="2" /><path d="M-24-3L-12-5L-9 17L-21 19Z" fill={m(c)} {...T} /><path d="M-19 4L-14 3M-18 9L-13 8" stroke="#fff6e2" strokeWidth="2" strokeLinecap="round" /></>,
  bell: (c) => <>
    <circle cy="39" r="8.500" fill={d('gold')} {...O} /><path d="M-7-26V-46Q-7-54 0-54T7-46V-26Z" fill={m(c)} {...O} /><path d="M-9-31H9V-23H-9Z" fill={m('gold')} {...T} /><path d={BELL} fill={m('gold')} {...O} />
    <path d="M-39 31Q0 41 39 31Q40 40 0 41T-39 31Z" fill={d('gold')} {...T} /><path d="M-26 13Q0 21 26 13" fill="none" stroke={TONES.gold[2]} strokeWidth="3" /><path d="M-24 6Q0 14 24 6" fill="none" stroke="#fff0b8" strokeWidth="2" /><path d="M-13-16Q-17-6-18 4" {...W} strokeWidth="5.500" opacity=".85" /><path d="M-3-48V-36" {...W} strokeWidth="2" opacity=".6" /></>,
  cup: (c) => <>
    <ellipse cy="21" rx="46" ry="16" fill={m('paper')} {...O} /><ellipse cy="19.500" rx="38" ry="12" fill="none" stroke={TONES[c][1]} strokeWidth="2.800" /><ellipse cy="18" rx="25" ry="7" fill="#c2a27c" opacity=".7" />
    <Tube path={CUP_H} w={5} c="#f6e8cf" hi="#fff" /><path d={CUP} fill={m('paper')} {...O} /><path d="M-31.500-13Q0 2 31.500-13L28.500-1Q0 13-28.500-1Z" fill={m(c)} {...T} /><path d="M-24-4Q0 6 24-4" fill="none" stroke="#fff6e2" strokeWidth="2.400" strokeDasharray=".1 6" strokeLinecap="round" />
    <ellipse cy="-23" rx="32" ry="10.500" fill={l('paper')} {...O} /><ellipse cy="-21.500" rx="26" ry="7.500" fill={m('tea')} {...T} /><path d="M-17-22.500Q-8-27 5-26" fill="none" stroke="#f6c897" strokeWidth="2.200" strokeLinecap="round" /><path d="M-23 4Q-20 11-14 15" {...W} strokeWidth="3.500" opacity=".9" /></>,
  doll: (c) => <>
    <path d={KIMONO} fill={m(c)} {...O} /><path d="M-10-6L0 14L10-6Z" fill={l('paper')} {...T} /><path d="M-30 21Q0 29 30 21V34Q0 42-30 34Z" fill={m('gold')} {...T} /><path d="M-7 24.500H7V37H-7Z" fill={d(c)} {...T} /><Bloom x={-17} y={44} r={7} /><Bloom x={16} y={10} r={7} />
    <path d="M0-55C28-55 30-30 27-12Q26-2 17-4Q0 2-17-4Q-26-2-27-12C-30-30-28-55 0-55Z" fill={m('ink')} {...O} /><path d="M-19-27Q-8-27-4-36Q4-27 19-27Q21-4 0-4T-19-27Z" fill={l('skin')} {...T} />
    <circle cx="-7.500" cy="-18" r="2.600" fill={LINE} /><circle cx="7.500" cy="-18" r="2.600" fill={LINE} /><ellipse cx="-12" cy="-12.500" rx="3.500" ry="2.200" fill="#f59a8c" /><ellipse cx="12" cy="-12.500" rx="3.500" ry="2.200" fill="#f59a8c" /><path d="M-3-11Q0-8 3-11" fill="none" stroke="#a93725" strokeWidth="2" strokeLinecap="round" />
    <path d="M-17-41Q-11-49-3-50" {...W} strokeWidth="3.500" opacity=".35" /><Bloom x={18} y={-42} r={9} c="#ffdbe0" /></>,
}

/** Bóng dáng đơn giản của từng món: dùng cho bóng đổ, viền báo hiệu và lớp phủ tối, khỏi vẽ lại cả hình. */
const DOT = (x: number, y: number, r: number) => `M${x - r} ${y}a${r} ${r} 0 1 1 ${2 * r} 0a${r} ${r} 0 1 1 ${-2 * r} 0Z`
const LOOP = 'M-26-36C-20-62 22-48 32-16'
const SIL: Record<Kind, [fill: string, tube?: string, width?: number]> = {
  teapot: [`${POT}${SPOUT}M-21-20C-18-37 20-37 23-20Z${DOT(1, -37, 6)}M-22 35Q1 47 25 35L24 42Q1 50-21 42Z`, POT_H, 9], clock: [`${DOT(0, 4, 39)}${DOT(7, 3, 38)}M-39-23A16 16 0 0 1-10-39ZM39-25A16 16 0 0 0 11-39ZM-9-50H10V-34H-9Z`, 'M-24 34L-32 47M27 34L35 47', 9],
  radio: [RADIO, LOOP, 8], camera: [CAM + DOT(-29, 5, 15)], book: [BOOK],
  lamp: [`${GLASS}${LAMP_B}M-21 11Q0 18 21 11V20Q0 27-21 20ZM-16-43L-9-56H9L16-43Q0-36-16-43Z`, 'M-16-42C-22-68 22-68 16-42', 4], vase: [`${VASE}${DOT(-18, -34, 13)}${DOT(20, -32, 12)}${DOT(1, -42, 13)}M-25-11L-9-20H10L25-12L12-9H-12Z`],
  hat: [`${CROWN}M-56 11A56 18 0 0 1 56 11Q54 34 0 34T-56 11Z`], record: [`${DOT(0, 0, 47)}${DOT(3, 3, 47)}`], yarn: [DOT(0, -1, 38), 'M18 30Q30 46 44 34T38 20', 7],
  key: ['M0-55A23 21 0 0 1 0-13A23 21 0 0 1 0-55ZM-10-14H10V-5L5.500-3V24H20V35H14V31H5.500V40H18V51H-5.500V-5H-10ZM-24-3L-12-5L-9 17L-21 19Z'], bell: [`${BELL}${DOT(0, 39, 8.5)}M-9-24V-46Q-7-54 0-54T9-46V-24Z`],
  cup: [`${CUP}M-46 21a46 16 0 1 0 92 0a46 16 0 1 0-92 0ZM-32-23a32 10.500 0 1 0 64 0a32 10.500 0 1 0-64 0Z`, CUP_H, 8], doll: [`${KIMONO}M0-55C28-55 30-30 27-12Q26-2 17-4Q0 2-17-4Q-26-2-27-12C-30-30-28-55 0-55Z${DOT(18, -42, 9)}`],
}
const Sil = ({ kind }: { kind: Kind }) => { const [fill, tube, w] = SIL[kind]; return <><path d={fill} />{tube && <path d={tube} className="tube" style={{ '--w': w } as CSSProperties} />}</> }

/** Bóng đổ, viền báo hiệu (chỉ hiện khi cần), hình màu, rồi lớp phủ tối cho món đang bị đè. */
/** đồ dẹt để trong phòng thì nằm trên mặt phẳng, còn trên ngăn và khay thì dựng thẳng cho dễ nhận */
const LIE: Partial<Record<Kind, string>> = { record: 'scale(1 .6)', key: 'scale(1 .68) rotate(-58)' }

export function Shape({ kind, variant = 0, lie = false }: { kind: Kind; variant?: number; lie?: boolean }) {
  const art = <><g className="cast" transform="translate(4 6)"><Sil kind={kind} /></g><g className="edge"><Sil kind={kind} /></g>{DRAW[kind](PAL[kind][variant])}<g className="shade"><Sil kind={kind} /></g></>
  return lie && LIE[kind] ? <g transform={LIE[kind]}>{art}</g> : art
}

export const Icon = ({ kind, variant }: { kind: Kind; variant?: number }) =>
  <svg viewBox="-64 -64 128 128" aria-hidden="true"><Shape kind={kind} variant={variant} /></svg>
