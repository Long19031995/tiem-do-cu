import { memo } from 'react'
import { KINDS, type Kind } from './engine/kinds'
import { faces, partsOf, project,  type Box, type P2, type Room } from './engine/room'
import { Shape } from './Shape'

const pts = (l: P2[]) => l.map((p) => p.map((n) => n.toFixed(1)).join(',')).join(' ')
/** mặt trên sáng nhất, mặt trái vừa, mặt phải tối: nguồn sáng luôn từ trên bên trái */
const LOOK: Record<Box['look'], [top: string, left: string, right: string, deep: string]> = {
  wood: ['#eab87c', '#d4965a', '#b87741', '#8f5729'], dark: ['#c08a65', '#a36c4b', '#865338', '#643a25'],
  cloth: ['#b3cbe4', '#93b1d2', '#7796ba', '#5a789c'], pale: ['#f8e9c8', '#e8d2a4', '#cdb482', '#a58a58'],
}
/** viền đồ gỗ mảnh và nhạt hơn viền món đồ, để biết là không nhặt được */
const RIM = { stroke: '#7d4f38', strokeWidth: 2, strokeLinejoin: 'round' } as const

function Furniture({ room, b, id }: { room: Room; b: Box; id: string }) {
  const f = faces(room, b), [top, left, right, deep] = LOOK[b.look], soft = b.look === 'cloth'
  const T = (u: number, v: number) => project(room, b.u + u, b.v + v, b.h), L = (u: number, z: number) => project(room, b.u + u, b.v + b.d, z), R = (v: number, z: number) => project(room, b.u + b.w, b.v + v, z)
  const rows = b.h > 120 ? [[0.52, 1], [0, 0.5]] : [[0, 1]]
  const n = Math.max(1, Math.round(b.d / 100)), cells = Array.from({ length: n }, (_, i) => [(b.d / n) * i, (b.d / n) * (i + 1)] as const)
  return <g strokeLinejoin="round">
    <defs><linearGradient id={id + 't'} x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#fff" stopOpacity=".38" /><stop offset="1" stopColor="#fff" stopOpacity="0" /></linearGradient>
      <linearGradient id={id + 's'} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor={deep} stopOpacity="0" /><stop offset="1" stopColor={deep} stopOpacity=".55" /></linearGradient></defs>
    <polygon points={pts(f.left)} fill={left} /><polygon points={pts(f.left)} fill={`url(#${id}s)`} {...RIM} />
    <polygon points={pts(f.right)} fill={right} /><polygon points={pts(f.right)} fill={`url(#${id}s)`} {...RIM} />
    {soft ? cells.slice(1).map(([a]) => <polyline key={a} points={pts([T(0, a), T(b.w, a), R(a, 0)])} fill="none" stroke={deep} strokeWidth="3" opacity=".7" />)
      : <>{rows.map(([lo, hi]) => { const z0 = b.h * lo + (lo ? 5 : 12), z1 = b.h * hi - (hi === 1 ? 13 : 5); return <g key={lo}>
        {cells.map(([a, e]) => { const [x, y] = R((a + e) / 2, (z0 + z1) / 2 + 4); return <g key={a}><polygon points={pts([R(a + 7, z1), R(e - 7, z1), R(e - 7, z0), R(a + 7, z0)])} fill="#fff" fillOpacity=".13" stroke={deep} strokeWidth="2.200" /><circle cx={x} cy={y + 2} r="4.500" fill="#7d4f38" opacity=".5" /><circle cx={x} cy={y} r="4" fill="#f5c85e" stroke="#7d4f38" strokeWidth="1.800" /></g> })}
        <polygon points={pts([L(7, z1), L(b.w - 7, z1), L(b.w - 7, z0), L(7, z0)])} fill="#fff" fillOpacity=".1" stroke={deep} strokeWidth="2" /></g> })}</>}
    <polygon points={pts(f.top)} fill={top} /><polygon points={pts(f.top)} fill={`url(#${id}t)`} {...RIM} />
    {!soft && [0.22, 0.48, 0.74].map((t) => <path key={t} d={`M${T(b.w * t, 14).join(' ')}Q${T(b.w * (t + 0.09), b.d * 0.4).join(' ')} ${T(b.w * t, b.d * 0.62).join(' ')}T${T(b.w * (t + 0.03), b.d - 14).join(' ')}`} fill="none" stroke={left} strokeWidth="2" strokeLinecap="round" opacity=".75" />)}
    <polyline points={pts([T(3, b.d - 4), T(b.w - 4, b.d - 4), T(b.w - 4, 3)])} fill="none" stroke="#fff" strokeOpacity=".5" strokeWidth="2.500" />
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
  return <polygon points={pts(b.legs ? [g(4, 4), g(b.w + 12, 4), g(b.w + 12, b.d + 12), g(4, b.d + 12)] : [g(0, 0), g(b.w + e, 0), g(b.w + e, b.d + e), g(0, b.d + e)])} fill="#6b3a26" opacity=".2" />
}

export const RoomArt = memo(({ room, width: W }: { room: Room; width: number }) => {
  const far = 4000, p = (u: number, v: number, z = 0) => project(room, u, v, z)
  const planks = Array.from({ length: 44 }, (_, i) => i * 50), stripes = Array.from({ length: 30 }, (_, i) => 30 + i * 64)
  const line = (a: P2, b: P2, k: string | number, w: number, c = room.line, o = 1) => <line key={k} x1={a[0]} y1={a[1]} x2={b[0]} y2={b[1]} stroke={c} strokeWidth={w} opacity={o} />
  // thảm trải dưới bàn, chìa ra phía trước
  const t = room.boxes.find((b) => b.legs)!, rug = (k: number) => pts([p(t.u - 40 + k, t.v - 40 + k), p(t.u + t.w + 90 - k, t.v - 40 + k), p(t.u + t.w + 90 - k, t.v + t.d + 90 - k), p(t.u - 40 + k, t.v + t.d + 90 - k)])
  return <g>
    <polygon points={pts([p(0, 0), p(0, far), p(0, far, far), p(0, 0, far)])} fill={room.wall} /><polygon points={pts([p(0, 0), p(far, 0), p(far, 0, far), p(0, 0, far)])} fill={room.wall2} />
    {stripes.map((v) => <polygon key={v} points={pts([p(0, v), p(0, v + 24), p(0, v + 24, 900), p(0, v, 900)])} fill="#fff" opacity=".2" />)}
    {stripes.map((u) => <polygon key={-u} points={pts([p(u, 0), p(u + 24, 0), p(u + 24, 0, 900), p(u, 0, 900)])} fill="#fff" opacity=".12" />)}
    <polygon points={pts([p(0, 0), p(far, 0), p(far, far), p(0, far)])} fill={room.floor} />
    {planks.map((u) => line(p(u, 0), p(u, 3000), u, 2.4))}
    {planks.flatMap((u, i) => [0, 1, 2, 3, 4].map((j) => { const v = 120 + ((i * 137) % 260) + j * 300; return line(p(u, v), p(u + 50, v), `${u}-${j}`, 2.2) }))}
    <polygon points={pts([p(0, 0), p(0, far), p(30, far), p(30, 30), p(far, 30), p(far, 0)])} fill="#7a4226" opacity=".13" />
    <polygon points={pts([p(0, 0), p(0, far), p(0, far, 24), p(0, 0, 24)])} fill="#fffaf0" {...RIM} strokeWidth="1.800" /><polygon points={pts([p(0, 0), p(far, 0), p(far, 0, 24), p(0, 0, 24)])} fill="#f1e6d6" {...RIM} strokeWidth="1.800" />
    {line(p(0, 0, 24), p(0, 0, far), 'goc', 2, '#7d4f38', 0.35)}
    {room.window && <>
      <polygon points={pts([p(0, 66, 334), p(0, 254, 334), p(0, 254, 166), p(0, 66, 166)])} fill="#fffaf0" {...RIM} /><polygon points={pts([p(0, 82, 318), p(0, 238, 318), p(0, 238, 182), p(0, 82, 182)])} fill="#bfe8f5" {...RIM} strokeWidth="1.800" />
      <polygon points={pts([p(0, 83, 234), p(0, 112, 252), p(0, 140, 240), p(0, 176, 226), p(0, 206, 246), p(0, 237, 236), p(0, 237, 183), p(0, 83, 183)])} fill="#9ccf7e" /><polygon points={pts([p(0, 83, 206), p(0, 150, 218), p(0, 237, 200), p(0, 237, 183), p(0, 83, 183)])} fill="#7bb566" />
      <polyline points={pts([p(0, 160, 318), p(0, 160, 182)])} stroke="#7d4f38" strokeWidth="11" /><polyline points={pts([p(0, 160, 318), p(0, 160, 182)])} stroke="#fffaf0" strokeWidth="7.500" />
      <polygon points={pts([p(14, 58, 166), p(14, 262, 166), p(0, 262, 166), p(0, 58, 166)])} fill="#fff" {...RIM} strokeWidth="1.800" /><polygon points={pts([p(60, 70), p(60, 250), p(430, 330), p(430, 110)])} fill="#fff6cf" opacity=".34" />
    </>}
    <polygon points={rug(0)} fill={room.rug} {...RIM} strokeWidth="2" /><polygon points={rug(11)} fill="none" stroke="#fffaf0" strokeWidth="5" opacity=".75" /><polygon points={rug(24)} fill="none" stroke="#fffaf0" strokeWidth="2.500" strokeDasharray="3 11" strokeLinecap="round" />
    {room.boxes.map((b, i) => <Shadow key={i} room={room} b={b} />)}
  </g>
})

/** Kệ chạy theo tường phải; mỗi ngăn xong thì món đồ hiện lên kệ. */
export function Shelf({ room, width: W, done, total }: { room: Room; width: number; done: Kind[]; total: number }) {
  const perRow = Math.max(4, Math.ceil(total / 2)), from = room.boxes.reduce((m, b) => b.v < 40 ? Math.max(m, b.u + b.w + 26) : m, 24) // kệ bắt đầu sau món đồ gỗ ở góc
  const len = (W - room.x0) / Math.cos(Math.PI / 6) - 26 - from, step = len / perRow
  const k = Math.min(1, step / 62), at = (u: number, v: number, z: number) => project(room, from + u, v, z)
  return <g>
    {[180, 85].map((z) => <g key={z}>
      <polygon points={pts([at(6, 0, z - 14), at(len, 0, z - 14), at(len, 0, z - 34), at(6, 0, z - 34)])} fill="#7a4226" opacity=".15" />
      <polygon points={pts([at(0, 0, z), at(len, 0, z), at(len, 32, z), at(0, 32, z)])} fill="#efc18a" {...RIM} /><polygon points={pts([at(0, 34, z), at(len, 34, z), at(len, 34, z - 13), at(0, 34, z - 13)])} fill="#c98a50" {...RIM} />
    </g>)}
    {done.map((kind, i) => { const [x, y] = project(room, from + step * ((i % perRow) + 0.5), 17, i < perRow ? 180 : 85); return <g key={i} transform={`translate(${x} ${y + 6 - KINDS[kind].ry * k}) scale(${k * KINDS[kind].size})`}><g className="shelved"><Shape kind={kind} /></g></g> })}
  </g>
}
