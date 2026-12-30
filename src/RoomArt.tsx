import { memo, type ReactNode } from 'react'
import { KINDS, type Kind } from './engine/kinds'
import { faces, partsOf, project, type Box, type Look, type P2, type Room } from './engine/room'
import { Shape } from './Shape'

const pts = (l: P2[]) => l.map((p) => p.map((n) => n.toFixed(1)).join(',')).join(' ')
/** mặt trên sáng nhất, mặt trái vừa, mặt phải tối: nguồn sáng luôn từ trên bên trái */
const LOOK: Record<Look, [top: string, left: string, right: string, deep: string]> = {
  wood: ['#eab87c', '#d4965a', '#b87741', '#8f5729'], dark: ['#c08a65', '#a36c4b', '#865338', '#643a25'], pale: ['#f8e9c8', '#e8d2a4', '#cdb482', '#a58a58'],
  coral: ['#fffaf2', '#f59a7c', '#df7c60', '#b4543d'], walnut: ['#b98562', '#966344', '#7a4c33', '#54301f'], mustard: ['#f6cd6d', '#e4b04a', '#c99134', '#9c6a20'],
  plum: ['#c08bb0', '#a36e95', '#87557b', '#643b5b'], brick: ['#e6b08a', '#cf7f62', '#b2644a', '#8a4632'], crate: ['#f0cf98', '#dcb274', '#c09355', '#8f6733'], leather: ['#c98760', '#b06c46', '#935434', '#643620'],
}
/** viền đồ gỗ mảnh, để biết là không nhặt được */
const RIM = { stroke: '#6b4032', strokeWidth: 1.8, strokeLinejoin: 'round' } as const
const SOFT: Look[] = ['mustard', 'plum']

function Furniture({ room, b, id }: { room: Room; b: Box; id: string }) {
  const f = faces(room, b), [top, left, right, deep] = LOOK[b.look], z0 = b.z ?? 0, tall = b.h - z0, art = b.art
  const T = (u: number, v: number) => project(room, b.u + u, b.v + v, b.h)
  const V = (a: number, z: number) => project(room, b.u + a, b.v + b.d, z0 + z), U = (a: number, z: number) => project(room, b.u + b.w, b.v + a, z0 + z)
  /** mặt quay ra phòng và chiều dài của nó */
  const F = b.front === 'v' ? V : U, len = b.front === 'v' ? b.w : b.d
  const pane = (P: typeof V, a0: number, a1: number, lo: number, hi: number, more: object, key?: string) => <polygon key={key} points={pts([P(a0, hi), P(a1, hi), P(a1, lo), P(a0, lo)])} {...more} />
  const panel = { fill: '#fff', fillOpacity: 0.16, stroke: deep, strokeWidth: 1.8 }
  const knob = (a: number, z: number) => { const [x, y] = F(a, z); return <g key={`n${a}-${z}`}><circle cx={x} cy={y + 1.5} r="4" fill={deep} opacity=".5" /><circle cx={x} cy={y} r="3.500" fill="#f5c85e" stroke="#7d4f38" strokeWidth="1.400" /></g> }
  const n = Math.max(1, Math.round(len / 84)), cells = Array.from({ length: n }, (_, i) => [(len / n) * i, (len / n) * (i + 1)] as const)

  let detail: ReactNode = null
  if (art === 'counter' || art === 'stove') detail = <>
    {pane(F, 0, len, 0, 9, { fill: deep })}
    {cells.map(([a, e], i) => art === 'stove' && i === 0 ? <g key={a}>
      {pane(F, a + 5, e - 5, 12, 106, { fill: '#e9eef0', stroke: '#6b7d84', strokeWidth: 1.8 })}{pane(F, a + 13, e - 13, 24, 76, { fill: '#33424a', stroke: '#6b7d84', strokeWidth: 1.8 })}{pane(F, a + 17, e - 17, 28, 44, { fill: '#ff9d3c', opacity: 0.55 })}
      <polyline points={pts([F(a + 13, 84), F(e - 13, 84)])} stroke="#6b7d84" strokeWidth="4.500" strokeLinecap="round" />{[0.25, 0.5, 0.75].map((t) => <circle key={t} cx={F(a + (e - a) * t, 96)[0]} cy={F(a + (e - a) * t, 96)[1]} r="3.200" fill="#e8654d" stroke="#6b7d84" strokeWidth="1.200" />)}</g>
      : <g key={a}>{pane(F, a + 6, e - 6, 84, 106, panel)}{pane(F, a + 6, e - 6, 14, 78, panel)}{pane(F, a + 14, e - 14, 22, 70, { ...panel, strokeWidth: 1.2 })}{knob((a + e) / 2, 95)}{knob(i % 2 ? a + 11 : e - 11, 60)}</g>)}
  </>
  else if (art === 'hearth') {
    const rows = Array.from({ length: Math.floor(tall / 15) }, (_, i) => i), c = len / 2
    detail = <>
      {rows.map((i) => <g key={i} stroke={deep} strokeWidth="1.300" opacity=".55"><polyline points={pts([V(0, i * 15), V(b.w, i * 15)])} /><polyline points={pts([U(0, i * 15), U(b.d, i * 15)])} />
        {Array.from({ length: Math.ceil(len / 26) }, (_, j) => j * 26 + (i % 2) * 13).filter((a) => a > 0 && a < len).map((a) => <polyline key={a} points={pts([F(a, i * 15), F(a, i * 15 + 15)])} />)}</g>)}
      <path d={`M${F(c - 44, 0).join(' ')}L${F(c - 44, 62).join(' ')}Q${F(c - 40, 96).join(' ')} ${F(c, 98).join(' ')}Q${F(c + 40, 96).join(' ')} ${F(c + 44, 62).join(' ')}L${F(c + 44, 0).join(' ')}Z`} fill="#3a1f1c" stroke="#f3d9b8" strokeWidth="6" />
      <path d={`M${F(c - 26, 8).join(' ')}Q${F(c - 34, 40).join(' ')} ${F(c - 10, 62).join(' ')}Q${F(c - 8, 44).join(' ')} ${F(c + 4, 74).join(' ')}Q${F(c + 10, 48).join(' ')} ${F(c + 20, 54).join(' ')}Q${F(c + 34, 30).join(' ')} ${F(c + 26, 8).join(' ')}Z`} fill="#ff8a2b" />
      <path d={`M${F(c - 13, 8).join(' ')}Q${F(c - 16, 30).join(' ')} ${F(c + 2, 48).join(' ')}Q${F(c + 18, 28).join(' ')} ${F(c + 13, 8).join(' ')}Z`} fill="#ffe27a" />
      <polyline points={pts([F(c - 30, 7), F(c + 30, 11)])} stroke="#7a4a2c" strokeWidth="10" strokeLinecap="round" /><polyline points={pts([F(c - 28, 12), F(c + 28, 5)])} stroke="#94603c" strokeWidth="8" strokeLinecap="round" /></>
  } else if (art === 'crate') {
    const slats = Array.from({ length: 4 }, (_, i) => (tall / 4) * i)
    detail = [[V, b.w], [U, b.d]].map(([P, L], k) => { const Q = P as typeof V, l = L as number; return <g key={k}>
      {slats.map((z) => pane(Q, 0, l, z + 1.5, z + tall / 4 - 1.5, { fill: '#fff', fillOpacity: 0.1, stroke: deep, strokeWidth: 1.4 }, `s${z}`))}
      <polygon points={pts([Q(6, 4), Q(18, 4), Q(l - 6, tall - 4), Q(l - 18, tall - 4)])} fill={k ? right : left} stroke={deep} strokeWidth="1.500" />
      {[0, l - 13].map((a) => pane(Q, a, a + 13, 0, tall, { fill: k ? right : left, stroke: deep, strokeWidth: 1.5 }, `c${a}`))}</g> })
  } else if (art === 'trunk') {
    const strap = (a: number) => <g key={a}><polygon points={pts([T(a, 0), T(a + 13, 0), T(a + 13, b.d), T(a, b.d)])} fill="#f0c063" stroke={deep} strokeWidth="1.400" />{pane(V, a, a + 13, 0, tall, { fill: '#d9a13f', stroke: deep, strokeWidth: 1.4 })}</g>
    detail = <>{pane(V, 0, b.w, tall * 0.62, tall * 0.68, { fill: deep })}{pane(U, 0, b.d, tall * 0.62, tall * 0.68, { fill: deep })}{pane(V, b.w / 2 - 10, b.w / 2 + 10, tall * 0.46, tall * 0.76, { fill: '#f5c85e', stroke: '#7d4f38', strokeWidth: 1.6 })}{[strap(24), strap(b.w - 37)]}</>
  } else if (art !== 'plain') {
    const rows = b.h > 120 ? [[0.52, 1], [0, 0.5]] : [[0, 1]]
    detail = rows.map(([lo, hi]) => <g key={lo}>{cells.map(([a, e]) => <g key={a}>{pane(F, a + 7, e - 7, tall * lo + 8, tall * hi - 8, panel)}{knob((a + e) / 2, (tall * (lo + hi)) / 2)}</g>)}</g>)
  } else if (SOFT.includes(b.look)) detail = Array.from({ length: Math.round(b.d / 88) - 1 }, (_, i) => (b.d / Math.round(b.d / 88)) * (i + 1)).map((a) => <polyline key={a} points={pts([T(0, a), T(b.w, a), U(a, 0)])} fill="none" stroke={deep} strokeWidth="2.600" opacity=".6" />)

  const veins = tall > 30 && b.w > 60 && !SOFT.includes(b.look) && art !== 'trunk'
  return <g strokeLinejoin="round">
    <defs><linearGradient id={id + 't'} x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#fff" stopOpacity=".36" /><stop offset="1" stopColor="#fff" stopOpacity="0" /></linearGradient>
      <linearGradient id={id + 's'} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor={deep} stopOpacity="0" /><stop offset="1" stopColor={deep} stopOpacity=".5" /></linearGradient></defs>
    <polygon points={pts(f.left)} fill={left} {...RIM} /><polygon points={pts(f.right)} fill={right} {...RIM} />
    {tall > 30 && <><polygon points={pts(f.left)} fill={`url(#${id}s)`} /><polygon points={pts(f.right)} fill={`url(#${id}s)`} /></>}
    {detail}
    <polygon points={pts(f.top)} fill={top} /><polygon points={pts(f.top)} fill={`url(#${id}t)`} {...RIM} />
    {art === 'trunk' && [24, b.w - 37].map((a) => <polygon key={a} points={pts([T(a, 0), T(a + 13, 0), T(a + 13, b.d), T(a, b.d)])} fill="#f0c063" stroke={deep} strokeWidth="1.400" />)}
    {art === 'crate' && [0.25, 0.5, 0.75].map((t) => <polyline key={t} points={pts([T(0, b.d * t), T(b.w, b.d * t)])} stroke={deep} strokeWidth="1.500" opacity=".7" />)}
    {art === 'stove' && [[26, 26], [62, 26], [26, 60], [62, 60]].map(([a, c]) => <g key={`${a}${c}`}><ellipse cx={T(a, c)[0]} cy={T(a, c)[1]} rx="16" ry="9" fill="#4a5960" stroke="#2f3c42" strokeWidth="1.500" /><ellipse cx={T(a, c)[0]} cy={T(a, c)[1]} rx="8" ry="4.500" fill="none" stroke="#9fb0b7" strokeWidth="1.500" /></g>)}
    {veins && art !== 'stove' && [0.22, 0.48, 0.74].map((t) => <path key={t} d={`M${T(b.w * t, 8).join(' ')}Q${T(b.w * (t + 0.09), b.d * 0.4).join(' ')} ${T(b.w * t, b.d * 0.62).join(' ')}T${T(b.w * (t + 0.03), b.d - 8).join(' ')}`} fill="none" stroke={art === 'counter' ? '#dccdb8' : left} strokeWidth="1.800" strokeLinecap="round" opacity=".75" />)}
    <polyline points={pts([T(2, b.d - 3), T(b.w - 3, b.d - 3), T(b.w - 3, 2)])} fill="none" stroke="#fff" strokeOpacity=".5" strokeWidth="2" />
  </g>
}

/** Bàn có chân, vẽ rời từng khối để món đồ xen được vào giữa: bốn chân rồi tới mặt bàn. */
function TablePart({ room, b, part, id }: { room: Room; b: Box; part: number; id: string }) {
  const [top, left, right] = LOOK[b.look], q = partsOf(b)[part]
  const p = (u: number, v: number, z: number) => project(room, b.u + u, b.v + v, z), P = (u: number, v: number, z: number) => project(room, u, v, z)
  const sides = <><polygon points={pts([P(q.u0, q.v1, q.z1), P(q.u1, q.v1, q.z1), P(q.u1, q.v1, q.z0), P(q.u0, q.v1, q.z0)])} fill={left} {...RIM} />
    <polygon points={pts([P(q.u1, q.v0, q.z1), P(q.u1, q.v1, q.z1), P(q.u1, q.v1, q.z0), P(q.u1, q.v0, q.z0)])} fill={right} {...RIM} /></>
  if (part < 4) return sides
  const face = pts([p(0, 0, b.h), p(b.w, 0, b.h), p(b.w, b.d, b.h), p(0, b.d, b.h)])
  return <g strokeLinejoin="round">
    <defs><linearGradient id={id + 't'} x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#fff" stopOpacity=".38" /><stop offset="1" stopColor="#fff" stopOpacity="0" /></linearGradient></defs>
    {sides}<polygon points={face} fill={top} /><polygon points={face} fill={`url(#${id}t)`} {...RIM} />
    {[0.22, 0.48, 0.74].map((t) => <path key={t} d={`M${p(b.w * t, 14, b.h).join(' ')}Q${p(b.w * (t + 0.09), b.d * 0.4, b.h).join(' ')} ${p(b.w * t, b.d * 0.62, b.h).join(' ')}T${p(b.w * (t + 0.03), b.d - 14, b.h).join(' ')}`} fill="none" stroke={left} strokeWidth="2" strokeLinecap="round" opacity=".75" />)}
    <polyline points={pts([p(3, b.d - 4, b.h), p(b.w - 4, b.d - 4, b.h), p(b.w - 4, 3, b.h)])} fill="none" stroke="#fff" strokeOpacity=".5" strokeWidth="2" />
  </g>
}

/** Một khối đồ gỗ; Stage chèn nó vào giữa các món đồ theo đúng thứ tự xa gần. */
export const Wood = memo(({ room, box, part }: { room: Room; box: number; part: number }) => {
  const b = room.boxes[box], id = `dg${box}`
  return <g className="wood">{b.legs ? <TablePart room={room} b={b} part={part} id={id} /> : <Furniture room={room} b={b} id={id} />}</g>
})

/** Bóng đồ gỗ đổ trên sàn. */
const Shadow = ({ room, b }: { room: Room; b: Box }) => {
  const g = (u: number, v: number) => project(room, b.u + u, b.v + v), e = 18
  return <polygon points={pts(b.legs ? [g(4, 4), g(b.w + 12, 4), g(b.w + 12, b.d + 12), g(4, b.d + 12)] : [g(0, 0), g(b.w + e, 0), g(b.w + e, b.d + e), g(0, b.d + e)])} fill="#4a2418" opacity={b.h > 180 ? 0.3 : 0.2} />
}

type Put = (u: number, v: number, z?: number) => P2
const seq = (n: number) => Array.from({ length: n }, (_, i) => i)
const path = (l: P2[], close = true) => `M${l.map((p) => p.map((n) => n.toFixed(1)).join(' ')).join('L')}${close ? 'Z' : ''}`
/** hình trong mặt sàn: thảm bầu dục */
const FLOOR = (c: P2) => `matrix(.866 .5 -.866 .5 ${c[0]} ${c[1]})`
/** ô cửa sổ trên tường trái */
const Window = ({ p, v, w, z, h, sky, hill }: { p: Put; v: number; w: number; z: number; h: number; sky: string; hill: [string, string] }) => {
  const q = (a: number, b: number) => p(0, v + a, z + b)
  return <><polygon points={pts([q(-11, h + 11), q(w + 11, h + 11), q(w + 11, -11), q(-11, -11)])} fill="#fffaf0" {...RIM} /><polygon points={pts([q(0, h), q(w, h), q(w, 0), q(0, 0)])} fill={sky} {...RIM} />
    <polygon points={pts([q(1, h * 0.36), q(w * 0.2, h * 0.5), q(w * 0.42, h * 0.4), q(w * 0.6, h * 0.34), q(w * 0.8, h * 0.48), q(w - 1, h * 0.4), q(w - 1, 1), q(1, 1)])} fill={hill[0]} /><polygon points={pts([q(1, h * 0.16), q(w * 0.45, h * 0.28), q(w - 1, h * 0.14), q(w - 1, 1), q(1, 1)])} fill={hill[1]} />
    <polyline points={pts([q(w / 2, h), q(w / 2, 0)])} stroke="#6b4032" strokeWidth="9" /><polyline points={pts([q(w / 2, h), q(w / 2, 0)])} stroke="#fffaf0" strokeWidth="6" />
    <polygon points={pts([p(12, v - 18, z - 11), p(12, v + w + 18, z - 11), p(0, v + w + 18, z - 11), p(0, v - 18, z - 11)])} fill="#fff" {...RIM} /></>
}
const Skirt = ({ p, a, b }: { p: Put; a: string; b: string }) => <><polygon points={pts([p(0, 0), p(0, 2000), p(0, 2000, 22), p(0, 0, 22)])} fill={a} {...RIM} /><polygon points={pts([p(0, 0), p(2000, 0), p(2000, 0, 22), p(0, 0, 22)])} fill={b} {...RIM} /></>

function Kitchen({ room, p }: { room: Room; p: Put }) {
  const t = room.boxes.find((b) => b.legs)!, s = 56, rug = (k: number) => pts([p(t.u - 34 + k, t.v - 34 + k), p(t.u + t.w + 62 - k, t.v - 34 + k), p(t.u + t.w + 62 - k, t.v + t.d + 62 - k), p(t.u - 34 + k, t.v + t.d + 62 - k)])
  const check = seq(22).flatMap((i) => seq(22).filter((j) => (i + j) % 2).map((j) => path([p(i * s, j * s), p(i * s + s, j * s), p(i * s + s, j * s + s), p(i * s, j * s + s)]))).join('')
  const grid = [...seq(5).flatMap((i) => { const z = 118 + i * 18; return [path([p(0, 0, z), p(0, 900, z)], false), path([p(0, 0, z), p(900, 0, z)], false)] }), ...seq(34).flatMap((i) => { const a = i * 26; return [path([p(0, a, 118), p(0, a, 190)], false), path([p(a, 0, 118), p(a, 0, 190)], false)] })].join('')
  return <>
    <path d={check} fill={room.line} />
    <polygon points={pts([p(0, 0), p(0, 900), p(0, 900, 190), p(0, 0, 190)])} fill="#bfe6da" /><polygon points={pts([p(0, 0), p(900, 0), p(900, 0, 190), p(0, 0, 190)])} fill="#a6d6c8" />
    <path d={grid} fill="none" stroke="#fff" strokeWidth="2" opacity=".75" /><polyline points={pts([p(0, 900, 190), p(0, 0, 190), p(900, 0, 190)])} fill="none" stroke="#f59a7c" strokeWidth="6" />
    <Skirt p={p} a="#fffaf0" b="#f1e6d6" />
    <Window p={p} v={92} w={110} z={204} h={112} sky="#bfe8f5" hill={['#9ccf7e', '#7bb566']} />
    {/* rèm ngắn kẻ sọc trên cửa sổ */}
    <path d={path([p(8, 80, 330), p(8, 214, 330), p(8, 214, 296), ...seq(7).flatMap((i): P2[] => [p(8, 204 - i * 19, 284), p(8, 195 - i * 19, 296)]), p(8, 80, 296)])} fill="#f59a7c" {...RIM} />
    <polygon points={pts([p(40, 90), p(40, 210), p(420, 330), p(420, 160)])} fill="#fff" opacity=".28" />
    <polygon points={rug(0)} fill={room.rug} {...RIM} />{[10, 20].map((k) => <polygon key={k} points={rug(k)} fill="none" stroke="#fffaf0" strokeWidth={k === 10 ? 4 : 2} opacity=".85" />)}
  </>
}

function Study({ room, p }: { room: Room; p: Put }) {
  const s = 78, t = room.boxes.find((b) => b.legs)!, c = p(t.u + t.w / 2 + 14, t.v + t.d / 2 + 14)
  // sàn gỗ ghép ô: mỗi ô bốn thanh, ô cạnh nhau quay khác chiều
  const wood = seq(18).flatMap((i) => seq(18).map((j) => { const a = i * s, b = j * s, k = [1, 2, 3].map((n) => ((i + j) % 2 ? path([p(a + (n * s) / 4, b), p(a + (n * s) / 4, b + s)], false) : path([p(a, b + (n * s) / 4), p(a + s, b + (n * s) / 4)], false))).join(''); return path([p(a, b), p(a + s, b), p(a + s, b + s), p(a, b + s)]) + k })).join('')
  const alt = seq(18).flatMap((i) => seq(18).filter((j) => (i + j) % 2).map((j) => path([p(i * s, j * s), p(i * s + s, j * s), p(i * s + s, j * s + s), p(i * s, j * s + s)]))).join('')
  const picture = (u: number, w: number, z: number, h: number, sky: string, land: string) => <g key={u}><polygon points={pts([p(u, 0, z + h), p(u + w, 0, z + h), p(u + w, 0, z), p(u, 0, z)])} fill="#f0c063" {...RIM} /><polygon points={pts([p(u + 7, 0, z + h - 7), p(u + w - 7, 0, z + h - 7), p(u + w - 7, 0, z + 7), p(u + 7, 0, z + 7)])} fill={sky} {...RIM} strokeWidth="1.200" />
    <polygon points={pts([p(u + 8, 0, z + h * 0.42), p(u + w * 0.35, 0, z + h * 0.68), p(u + w * 0.6, 0, z + h * 0.4), p(u + w * 0.78, 0, z + h * 0.56), p(u + w - 8, 0, z + h * 0.38), p(u + w - 8, 0, z + 8), p(u + 8, 0, z + 8)])} fill={land} /></g>
  return <>
    <path d={alt} fill="#b9794a" /><path d={wood} fill="none" stroke={room.line} strokeWidth="1.500" opacity=".8" />
    {seq(24).map((i) => <g key={i} fill="#fff" opacity=".1"><polygon points={pts([p(0, i * 48), p(0, i * 48 + 20), p(0, i * 48 + 20, 700), p(0, i * 48, 700)])} /><polygon points={pts([p(i * 48, 0), p(i * 48 + 20, 0), p(i * 48 + 20, 0, 700), p(i * 48, 0, 700)])} /></g>)}
    {/* chân tường ốp gỗ */}
    <polygon points={pts([p(0, 0), p(0, 1200), p(0, 1200, 92), p(0, 0, 92)])} fill="#9c6a48" {...RIM} /><polygon points={pts([p(0, 0), p(1200, 0), p(1200, 0, 92), p(0, 0, 92)])} fill="#83553a" {...RIM} />
    {seq(18).map((i) => <g key={i} fill="none" stroke="#5e3a27" strokeWidth="1.600" opacity=".7"><polygon points={pts([p(0, 10 + i * 66, 80), p(0, 66 + i * 66, 80), p(0, 66 + i * 66, 30), p(0, 10 + i * 66, 30)])} /><polygon points={pts([p(10 + i * 66, 0, 80), p(66 + i * 66, 0, 80), p(66 + i * 66, 0, 30), p(10 + i * 66, 0, 30)])} /></g>)}
    <Skirt p={p} a="#8a5a3c" b="#744830" />
    <Window p={p} v={190} w={150} z={182} h={140} sky="#ffd9a0" hill={['#e8a267', '#b9785a']} />
    {[[166, 196], [336, 366]].map(([a, b]) => <path key={a} d={path([p(10, a, 346), p(10, b, 346), p(10, b - 4, 170), p(10, a + 2, 166)])} fill="#a8443f" {...RIM} />)}<polyline points={pts([p(12, 152, 348), p(12, 380, 348)])} stroke="#f0c063" strokeWidth="6" strokeLinecap="round" />
    {picture(326, 92, 186, 74, '#f8d9a8', '#7fa58a')}{picture(40, 60, 290, 46, '#bfe0e8', '#6f8fb5')}{picture(130, 80, 284, 56, '#f7c9b0', '#a36e95')}
    <g transform={FLOOR(c)}><ellipse rx="232" ry="186" fill={room.rug} stroke="#6b2a28" strokeWidth="3" /><ellipse rx="214" ry="168" fill="none" stroke="#f0c063" strokeWidth="6" /><ellipse rx="196" ry="150" fill="none" stroke="#f0c063" strokeWidth="2" strokeDasharray="2 12" strokeLinecap="round" /></g>
    <defs><radialGradient id="lua"><stop offset="0" stopColor="#ffb650" stopOpacity=".5" /><stop offset="1" stopColor="#ffb650" stopOpacity="0" /></radialGradient></defs><g transform={FLOOR(p(370, 92))}><ellipse rx="190" ry="120" fill="url(#lua)" /></g>
  </>
}

function Attic({ room, p }: { room: Room; p: Put }) {
  const t = room.boxes.filter((b) => b.legs)[1], c = p(t.u + t.w / 2, t.v + t.d / 2), moon = (r: number) => pts(seq(28).map((i) => p(110 + r * Math.cos((i * Math.PI) / 14), 0, 352 + r * Math.sin((i * Math.PI) / 14))))
  const lamp = (i: number): P2 => { const u = 196 + i * 30, q = (i % 4) / 4; return p(u, 6, 396 - 26 * Math.sin(Math.PI * q) - 4) }
  return <>
    {seq(30).map((i) => <polyline key={i} points={pts([p(i * 64, 0), p(i * 64, 2400)])} stroke={room.line} strokeWidth="2.600" />)}{seq(30).flatMap((i) => seq(6).map((j) => { const v = 90 + ((i * 151) % 300) + j * 330; return <polyline key={`${i}-${j}`} points={pts([p(i * 64, v), p(i * 64 + 64, v)])} stroke={room.line} strokeWidth="2" /> }))}
    {seq(26).map((i) => <g key={i} stroke="#4c3f66" strokeWidth="1.800" opacity=".55"><polyline points={pts([p(0, i * 38), p(0, i * 38, 900)])} /><polyline points={pts([p(i * 38, 0), p(i * 38, 0, 900)])} /></g>)}
    <Skirt p={p} a="#5a4a78" b="#4c3f66" />
    {/* mái dốc bên trái, xà ngang bên phải */}
    <polygon points={pts([p(0, 0, 420), p(0, 1200, 55), p(0, 1200, 2000), p(0, 0, 2000)])} fill="#3f3357" /><polygon points={pts([p(0, 0, 420), p(900, 0, 420), p(900, 0, 2000), p(0, 0, 2000)])} fill="#372c4d" />
    {seq(14).map((i) => <polygon key={i} points={pts([p(0, 40 + i * 84, 420 - (40 + i * 84) * 0.304), p(0, 56 + i * 84, 420 - (56 + i * 84) * 0.304), p(0, 56 + i * 84, 900), p(0, 40 + i * 84, 900)])} fill="#8a6148" {...RIM} />)}
    <polygon points={pts([p(0, 0, 432), p(0, 1200, 67), p(0, 1200, 49), p(0, 0, 414)])} fill="#a3745a" {...RIM} /><polygon points={pts([p(0, 0, 432), p(900, 0, 432), p(900, 0, 412), p(0, 0, 412)])} fill="#8a6148" {...RIM} />
    <polygon points={moon(46)} fill="#a3745a" {...RIM} /><polygon points={moon(37)} fill="#2c3f78" {...RIM} /><polygon points={pts(seq(20).map((i) => p(118 + 17 * Math.cos((i * Math.PI) / 10), 0, 360 + 17 * Math.sin((i * Math.PI) / 10))))} fill="#fff3c4" />
    {[[92, 372], [90, 340], [128, 332], [104, 326]].map(([u, z]) => <circle key={`${u}${z}`} cx={p(u, 0, z)[0]} cy={p(u, 0, z)[1]} r="1.700" fill="#fff" />)}<polyline points={pts([p(110, 0, 389), p(110, 0, 315)])} stroke="#a3745a" strokeWidth="4" /><polyline points={pts([p(73, 0, 352), p(147, 0, 352)])} stroke="#a3745a" strokeWidth="4" />
    <polyline points={pts(seq(8).map(lamp))} fill="none" stroke="#2b2140" strokeWidth="2" />{seq(8).map((i) => { const [x, y] = lamp(i); return <g key={i}><circle cx={x} cy={y + 7} r="17" fill="#ffd877" opacity=".2" /><circle cx={x} cy={y + 7} r="5.500" fill="#ffe9a0" stroke="#c98a3a" strokeWidth="1.200" /></g> })}
    <g transform={FLOOR(c)}><circle r="150" fill={room.rug} stroke="#24545a" strokeWidth="3" />{[132, 104, 76].map((r, i) => <circle key={r} r={r} fill="none" stroke={i % 2 ? '#f0c063' : '#8fd0c8'} strokeWidth={i ? 4 : 7} />)}</g>
    <polygon points={pts([p(190, 170), p(300, 150), p(470, 560), p(250, 600)])} fill="#cfd8ff" opacity=".16" />
  </>
}

export const RoomArt = memo(({ room }: { room: Room }) => {
  const far = 4000, p: Put = (u, v, z = 0) => project(room, u, v, z), Theme = { kitchen: Kitchen, study: Study, attic: Attic }[room.theme]
  return <g>
    <polygon points={pts([p(0, 0), p(0, far), p(0, far, far), p(0, 0, far)])} fill={room.wall} /><polygon points={pts([p(0, 0), p(far, 0), p(far, 0, far), p(0, 0, far)])} fill={room.wall2} />
    <polygon points={pts([p(0, 0), p(far, 0), p(far, far), p(0, far)])} fill={room.floor} />
    <Theme room={room} p={p} />
    <polygon points={pts([p(0, 0), p(0, far), p(26, far), p(26, 26), p(far, 26), p(far, 0)])} fill="#4a2418" opacity=".13" />
    {room.boxes.map((b, i) => !b.z && <Shadow key={i} room={room} b={b} />)}
  </g>
})

/** chỗ của ngăn đã xong thứ i trên kệ tường */
export function rackSpot(room: Room, i: number, total: number) {
  const { from, to, z } = room.rack, perRow = Math.max(3, Math.ceil(total / z.length)), step = (to - from) / perRow
  const [x, y] = project(room, from + step * ((i % perRow) + 0.5), 17, z[Math.min(z.length - 1, Math.floor(i / perRow))])
  return { x, y, k: Math.min(1, step / 58) }
}
/** Kệ trên tường phải; mỗi ngăn xong thì món đồ hiện lên kệ. */
export function Shelf({ room, done, total }: { room: Room; done: Kind[]; total: number }) {
  const { from, to, z: tiers } = room.rack, at = (u: number, v: number, z: number) => project(room, u, v, z), [top, left, right] = LOOK[room.theme === 'kitchen' ? 'pale' : room.theme === 'study' ? 'walnut' : 'wood']
  return <g>
    {tiers.map((z) => <g key={z}>
      <polygon points={pts([at(from + 6, 0, z - 12), at(to, 0, z - 12), at(to, 0, z - 32), at(from + 6, 0, z - 32)])} fill="#4a2418" opacity=".16" />
      <polygon points={pts([at(from, 0, z), at(to, 0, z), at(to, 32, z), at(from, 32, z)])} fill={top} {...RIM} /><polygon points={pts([at(from, 32, z), at(to, 32, z), at(to, 32, z - 11), at(from, 32, z - 11)])} fill={left} {...RIM} /><polygon points={pts([at(to, 0, z), at(to, 32, z), at(to, 32, z - 11), at(to, 0, z - 11)])} fill={right} {...RIM} />
    </g>)}
    {done.map((kind, i) => { const { x, y, k } = rackSpot(room, i, total); return <g key={i} transform={`translate(${x} ${y - KINDS[kind].foot * k}) scale(${k * KINDS[kind].size})`}><g className="shelved"><Shape kind={kind} /></g></g> })}
  </g>
}
