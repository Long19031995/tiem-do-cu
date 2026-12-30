/* Dựng hình khối rồi chiếu theo đúng góc nhìn của căn phòng (nhìn xuống khoảng 35 độ).
 * Gốc toạ độ là tâm đáy món đồ. r tính theo bề ngang trên màn hình, z là chiều cao trên màn hình. */
export type P = [x: number, y: number]
/** vòng tròn nằm ngang nhìn từ góc này thành elip dẹt chừng này */
export const FLAT = 0.577
const UP = 0.816, RAD = Math.PI / 180
const n = (v: number) => String(Math.round(v * 10) / 10)
export const poly = (l: P[], close = true) => l.map(([x, y], i) => `${i ? 'L' : 'M'}${n(x)} ${n(y)}`).join('') + (close ? 'Z' : '')

/** Đường cong mượt qua các điểm [r, z]; điểm lặp lại hai lần là góc gãy. */
export function curve(pts: P[]): P[] {
  const out: P[] = []
  for (let i = 0; i < pts.length - 1; i++) {
    const p1 = pts[i], p2 = pts[i + 1], p0 = pts[i - 1] ?? p1, p3 = pts[i + 2] ?? p2
    if (p1[0] === p2[0] && p1[1] === p2[1]) continue
    for (let k = 0; k < 8; k++) {
      const t = k / 8, f = (a: number, b: number, c: number, d: number) => 0.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t ** 3)
      out.push([Math.max(0, f(p0[0], p1[0], p2[0], p3[0])), f(p0[1], p1[1], p2[1], p3[1])])
    }
  }
  return [...out, pts[pts.length - 1]]
}

/** Bóng dáng của khối tròn xoay: bao ngoài của mọi vòng tròn từ đáy lên đỉnh. from, to cắt lấy một khoang theo chiều cao. */
export function lathe(profile: P[], from = -1e9, to = 1e9, cx = 0, cy = 0): string {
  const rings: P[] = []
  for (let i = 0; i < profile.length; i++) {
    const [r, z] = profile[i], next = profile[i + 1]
    const cut = (at: number) => { if (next && (z - at) * (next[1] - at) < 0) rings.push([r + ((next[0] - r) * (at - z)) / (next[1] - z), at]) }
    if (z >= from && z <= to) rings.push([r, z])
    cut(from); cut(to)
  }
  // chèn thêm vòng cho mép ngoài khỏi gợn
  const dense = rings.flatMap(([r, z], i): P[] => { const q = rings[i + 1]; return q ? [0, 0.25, 0.5, 0.75].map((t) => [r + (q[0] - r) * t, z + (q[1] - z) * t]) : [[r, z]] })
  const top = Math.min(...dense.map(([r, z]) => -z - r * FLAT)), bottom = Math.max(...dense.map(([r, z]) => -z + r * FLAT))
  const right: P[] = [], steps = Math.max(18, Math.ceil((bottom - top) / 2))
  for (let i = 0; i <= steps; i++) {
    const y = (top + bottom) / 2 - ((bottom - top) / 2) * Math.cos((Math.PI * i) / steps)
    const x = Math.max(0, ...dense.map(([r, z]) => { const k = r ? (y + z) / (r * FLAT) : 2; return Math.abs(k) <= 1 ? r * Math.sqrt(1 - k * k) : 0 }))
    right.push([x + cx, y + cy])
  }
  return poly([...right, ...right.slice(1, -1).reverse().map(([x, y]): P => [2 * cx - x, y])])
}

/** Vòng elip nằm ngang ở cao z. */
export const ring = (r: number, z: number) => ({ cx: 0, cy: -z, rx: r, ry: r * FLAT })
/** Điểm trên thân tròn: góc quay a (0 là phía người xem), bán kính r, cao z. */
export const on = (a: number, r: number, z: number): P => [r * Math.sin(a * RAD), r * FLAT * Math.cos(a * RAD) - z]
/** Điểm trong mặt phẳng đứng đi qua trục; dir 1 là về phía trước bên phải, -1 là ra sau bên trái, đổi dấu y khi lật trục. */
export const wing = (s: number, z: number, left: boolean): P => (left ? [-0.707 * s, 0.408 * s - z] : [0.707 * s, -0.408 * s - z])

/** Điểm trên mặt cầu tâm (0, cy), bán kính R: a là góc quay, e là góc ngẩng. */
export const ball = (R: number, cy: number, a: number, e: number): P => {
  const c = Math.cos(e * RAD)
  return [R * c * Math.sin(a * RAD), cy + R * (c * Math.cos(a * RAD) * FLAT - Math.sin(e * RAD) * UP)]
}
/** Vòng len quấn quanh quả cầu: mặt cắt vuông góc với trục (a, e), lệch khỏi tâm một đoạn off; chỉ lấy nửa nhìn thấy. */
export function wrap(R: number, cy: number, a: number, e: number, off: number): string {
  const ax = [Math.cos(e * RAD) * Math.sin(a * RAD), Math.cos(e * RAD) * Math.cos(a * RAD), Math.sin(e * RAD)]
  const h = Math.abs(ax[2]) < 0.9 ? [0, 0, 1] : [1, 0, 0]
  const x = (p: number[], q: number[]) => [p[1] * q[2] - p[2] * q[1], p[2] * q[0] - p[0] * q[2], p[0] * q[1] - p[1] * q[0]]
  const u0 = x(ax, h), len = Math.hypot(...u0), u = u0.map((k) => k / len), v = x(ax, u), r = Math.sqrt(1 - off * off)
  let run: P[] = [], best: P[] = []
  for (let i = 0; i <= 144; i++) {
    const t = i * 5 * RAD, p = [0, 1, 2].map((k) => ax[k] * off + r * (Math.cos(t) * u[k] + Math.sin(t) * v[k]))
    if (p[1] * UP + p[2] * FLAT > 0.04) run.push([R * p[0], cy + R * (p[1] * FLAT - p[2] * UP)])
    else { if (run.length > best.length) best = run; run = [] }
  }
  if (run.length > best.length) best = run
  return poly(best.slice(0, 73), false)
}

/** Bao lồi của một nhóm điểm. */
export function hull(pts: P[]): string {
  const s = [...pts].sort((a, b) => a[0] - b[0] || a[1] - b[1])
  const half = (l: P[]) => { const o: P[] = []; for (const p of l) { while (o.length > 1 && (o[o.length - 1][0] - o[o.length - 2][0]) * (p[1] - o[o.length - 2][1]) - (o[o.length - 1][1] - o[o.length - 2][1]) * (p[0] - o[o.length - 2][0]) <= 0) o.pop(); o.push(p) } return o.slice(0, -1) }
  return poly([...half(s), ...half(s.reverse())])
}
/** Điểm trên mặt đứng quay về phía trước bên trái: a dọc theo mặt, z cao, t lùi về phía sau. */
export const face = (a: number, z: number, t = 0): P => [0.866 * (a + t), 0.5 * (a - t) - z]
