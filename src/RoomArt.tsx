import { memo } from 'react'
import type { Kind } from './engine/kinds'
import { faces, project, type Box, type P2, type Room } from './engine/room'
import { Shape } from './Shape'

const pts = (l: P2[]) => l.map((p) => p.map((n) => n.toFixed(1)).join(',')).join(' ')
/** mặt trên sáng nhất, mặt trái vừa, mặt phải tối: nguồn sáng luôn từ trên bên trái */
const LOOK: Record<Box['look'], [string, string, string]> = {
  wood: ['#b98656', '#9a6b41', '#7c5433'], dark: ['#8d6552', '#6f4c3d', '#59392e'],
  cloth: ['#7f93a8', '#677b91', '#526579'], pale: ['#d3bd98', '#b59d78', '#97805e'],
}

function Furniture({ room, b }: { room: Room; b: Box }) {
  const f = faces(room, b), [top, left, right] = LOOK[b.look]
  const on = (u: number, z: number) => project(room, b.u + u, b.v + b.d, z), side = (v: number, z: number) => project(room, b.u + b.w, b.v + v, z)
  const shadow = [project(room, b.u, b.v + b.d + 26), project(room, b.u + b.w + 26, b.v + b.d + 26), project(room, b.u + b.w + 26, b.v), project(room, b.u + b.w, b.v)]
  const n = Math.max(1, Math.round(b.d / 130))
  return <g>
    <polygon points={pts([project(room, b.u, b.v + b.d), ...shadow])} fill="#2a1a18" opacity=".28" />
    <polygon points={pts(f.left)} fill={left} /><polygon points={pts(f.right)} fill={right} />
    {b.look === 'cloth'
      ? Array.from({ length: n - 1 }, (_, i) => { const v = (b.d / n) * (i + 1); return <polyline key={i} points={pts([project(room, b.u, b.v + v, b.h), side(v, b.h), side(v, 0)])} fill="none" stroke={right} strokeWidth="5" /> })
      : <>{Array.from({ length: n }, (_, i) => { const a = (b.d / n) * i + 9, e = (b.d / n) * (i + 1) - 9; return <g key={i}><polygon points={pts([side(a, b.h - 12), side(e, b.h - 12), side(e, 10), side(a, 10)])} fill={left} opacity=".55" /><circle cx={side((a + e) / 2, b.h - 28)[0]} cy={side((a + e) / 2, b.h - 28)[1]} r="5" fill="#e7c06f" /></g> })}
        <polygon points={pts([on(9, b.h - 12), on(b.w - 9, b.h - 12), on(b.w - 9, 10), on(9, 10)])} fill={right} opacity=".3" /></>}
    <polygon points={pts(f.top)} fill={top} /><polyline points={pts([f.top[3], f.top[2], f.top[1]])} fill="none" stroke="#fff" strokeOpacity=".28" strokeWidth="4" />
  </g>
}

export const RoomArt = memo(({ room, width: W }: { room: Room; width: number }) => {
  const far = 4000, p = (u: number, v: number, z = 0) => project(room, u, v, z)
  const boards = Array.from({ length: 40 }, (_, i) => i * 74)
  const cu = 330 + W * 0.12, cv = 330 + W * 0.12, ru = W * 0.36, rv = W * 0.34
  return <g>
    <polygon points={pts([p(0, 0), p(0, far), p(0, far, far), p(0, 0, far)])} fill={room.wall} />
    <polygon points={pts([p(0, 0), p(far, 0), p(far, 0, far), p(0, 0, far)])} fill={room.wall2} />
    <polygon points={pts([p(0, 0), p(far, 0), p(far, far), p(0, far)])} fill={room.floor} />
    {boards.map((u) => <line key={u} x1={p(u, 0)[0]} y1={p(u, 0)[1]} x2={p(u, 3000)[0]} y2={p(u, 3000)[1]} stroke={room.line} strokeWidth="3" />)}
    <polygon points={pts([p(0, 0), p(0, far), p(0, far, 20), p(0, 0, 20)])} fill="#fff" opacity=".3" /><polygon points={pts([p(0, 0), p(far, 0), p(far, 0, 20), p(0, 0, 20)])} fill="#fff" opacity=".18" />
    {room.window && <>
      <polygon points={pts([p(0, 70, 330), p(0, 250, 330), p(0, 250, 170), p(0, 70, 170)])} fill="#f3e6cc" />
      <polygon points={pts([p(0, 82, 318), p(0, 238, 318), p(0, 238, 182), p(0, 82, 182)])} fill="#bfe0e4" />
      <polygon points={pts([p(0, 82, 230), p(0, 130, 246), p(0, 180, 222), p(0, 238, 240), p(0, 238, 182), p(0, 82, 182)])} fill="#8fb48a" />
      <polyline points={pts([p(0, 160, 318), p(0, 160, 182)])} stroke="#f3e6cc" strokeWidth="9" />
      <polygon points={pts([p(60, 70), p(60, 250), p(430, 330), p(430, 110)])} fill="#ffe7ad" opacity=".13" />
    </>}
    <polygon points={pts([p(cu - ru / 2, cv - rv / 2), p(cu + ru, cv - rv / 2), p(cu + ru, cv + rv), p(cu - ru / 2, cv + rv)])} fill={room.rug} />
    <polygon points={pts([p(cu - ru / 2 + 22, cv - rv / 2 + 22), p(cu + ru - 22, cv - rv / 2 + 22), p(cu + ru - 22, cv + rv - 22), p(cu - ru / 2 + 22, cv + rv - 22)])} fill="none" stroke="#fff" strokeOpacity=".22" strokeWidth="6" />
    {room.boxes.map((b, i) => <Furniture key={i} room={room} b={b} />)}
  </g>
})

/** Kệ chạy theo tường phải; mỗi ngăn xong thì món đồ hiện lên kệ. */
export function Shelf({ room, width: W, done, total }: { room: Room; width: number; done: Kind[]; total: number }) {
  const perRow = Math.max(4, Math.ceil(total / 2)), len = (W - room.x0) / Math.cos(Math.PI / 6) - 50, step = len / perRow
  const k = Math.min(0.6, step / 92)
  return <g>
    {[180, 85].map((z) => <g key={z}>
      <polygon points={pts([project(room, 24, 0, z), project(room, 24 + len, 0, z), project(room, 24 + len, 34, z), project(room, 24, 34, z)])} fill="#d3a76f" />
      <polygon points={pts([project(room, 24, 34, z), project(room, 24 + len, 34, z), project(room, 24 + len, 34, z - 12), project(room, 24, 34, z - 12)])} fill="#8f6238" />
    </g>)}
    {done.map((kind, i) => { const [x, y] = project(room, 24 + step * ((i % perRow) + 0.5), 17, i < perRow ? 180 : 85); return <g key={i} transform={`translate(${x} ${y - 50 * k}) scale(${k})`}><g className="shelved"><Shape kind={kind} /></g></g> })}
  </g>
}
