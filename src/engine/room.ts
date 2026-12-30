/** Phòng nhìn chéo từ trên xuống, chiếu song song: hai tường gặp nhau ở góc, đồ xa gần đều to như nhau. */
const COS = Math.cos(Math.PI / 6), SIN = 0.5
export type P2 = [number, number]
/** legs: bàn có chân; bare: chỗ không để đồ lên được, như lưng ghế.
 * u: dọc tường phải, v: dọc tường trái, h: cao. x0/y0 là góc phòng trên màn hình. */
export interface Box { u: number; v: number; w: number; d: number; h: number; legs?: boolean; bare?: boolean
  /** hình tròn: gốc cây, tảng đá, thùng rượu; tent: lều có nóc nhọn */
  round?: boolean; tent?: boolean
  /** mũ nấm trên một thân: chui được xuống dưới */
  stem?: boolean
  /** cao độ của đáy, cho tấm kệ và thùng chồng lên thùng; h luôn là cao độ mặt trên */
  z?: number }
/** Hình căn phòng vẽ sẵn, khối đồ gỗ khớp đúng từng cạnh trong hình. */
export interface Room { x0: number; y0: number; boxes: Box[]; art: string; wall: string }

export const project = (r: Pick<Room, 'x0' | 'y0'>, u: number, v: number, z = 0): P2 => [r.x0 + (u - v) * COS, r.y0 + (u + v) * SIN - z]

export function inside(poly: P2[], x: number, y: number): boolean {
  let hit = false
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const [xi, yi] = poly[i], [xj, yj] = poly[j]
    if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) hit = !hit
  }
  return hit
}

/* ---------- khối ba chiều: đồ gỗ và đồ vật cùng một luật trước sau ---------- */

export interface Solid { u0: number; u1: number; v0: number; v1: number; z0: number; z1: number }
export const SLAB = 24, LEG = 22

/** Đồ gỗ tách thành từng khối: bàn có chân là bốn chân và một mặt, để đồ chui được xuống gầm. */
export function partsOf(b: Box): Solid[] {
  const s = (u: number, v: number, w: number, d: number, z0: number, z1: number): Solid => ({ u0: b.u + u, u1: b.u + u + w, v0: b.v + v, v1: b.v + v + d, z0, z1 })
  if (b.stem) { const k = 0.32, z = b.h - 34; return [s((b.w * (1 - k)) / 2, (b.d * (1 - k)) / 2, b.w * k, b.d * k, 0, z), s(0, 0, b.w, b.d, z, b.h)] }
  if (!b.legs) return [s(0, 0, b.w, b.d, b.z ?? 0, b.h)]
  const a = 4, w = b.w - LEG - a, d = b.d - LEG - a, z = b.h - SLAB
  return [s(a, a, LEG, LEG, 0, z), s(w, a, LEG, LEG, 0, z), s(a, d, LEG, LEG, 0, z), s(w, d, LEG, LEG, 0, z), s(0, 0, b.w, b.d, z, b.h)]
}

/** Khối tương ứng với một món đồ đứng tại (u, v) trên mặt cao z. */
export function solidOf(k: { rx: number; ry: number; flat: boolean }, u: number, v: number, z: number): Solid {
  const r = k.rx * 0.46
  return { u0: u - r, u1: u + r, v0: v - r, v1: v + r, z0: z, z1: z + (k.flat ? 8 : Math.max(10, 2 * k.ry - k.rx * 0.8)) }
}

/** Tâm hình vẽ của món đồ khi chân nó đứng tại (u, v, z). */
export const centre = (r: Room, k: { foot: number }, u: number, v: number, z: number): P2 => {
  const [x, y] = project(r, u, v, z)
  return [Math.round(x), Math.round(y - k.foot)]
}

const depth = (s: Solid) => s.u0 + s.u1 + s.v0 + s.v1 + s.z0 + s.z1
/** a có nằm trước b (gần người xem hơn) không. */
export function inFront(a: Solid, b: Solid): boolean {
  const near = a.u0 >= b.u1 || a.v0 >= b.v1, far = b.u0 >= a.u1 || b.v0 >= a.v1
  if (near !== far) return near
  if (!near) { if (a.z0 >= b.z1) return true; if (b.z0 >= a.z1) return false }
  return depth(a) > depth(b)
}

const meets = (a: Solid, b: Solid) => a.u0 < b.u1 && b.u0 < a.u1 && a.v0 < b.v1 && b.v0 < a.v1 && a.z0 < b.z1 && b.z0 < a.z1

/** Đường bao của khối trên màn hình. */
export const outline = (r: Room, s: Solid): P2[] => [
  project(r, s.u0, s.v0, s.z1), project(r, s.u1, s.v0, s.z1), project(r, s.u1, s.v0, s.z0), project(r, s.u1, s.v1, s.z0), project(r, s.u0, s.v1, s.z0), project(r, s.u0, s.v1, s.z1)]

/** Đường bao thật của một khối theo kiểu dáng, để mảnh che cắt đúng theo mép tròn hay mái lều. */
export function silhouette(r: Room, b: Box, s: Solid): P2[] {
  if (!b.round && !b.stem && !b.tent) return outline(r, s)
  const pts: P2[] = []
  if (b.tent) for (const v of [s.v0, s.v1]) pts.push(project(r, s.u0, v, s.z0), project(r, s.u1, v, s.z0), project(r, (s.u0 + s.u1) / 2, v, s.z1))
  else for (let i = 0; i < 24; i++) {
    const a = (i * Math.PI) / 12, e = 0.8, c = Math.cos(a), n = Math.sin(a), f = (q: number) => Math.sign(q) * Math.abs(q) ** e
    for (const z of [s.z0, s.z1]) pts.push(project(r, (s.u0 + s.u1) / 2 + (f(c) * (s.u1 - s.u0)) / 2, (s.v0 + s.v1) / 2 + (f(n) * (s.v1 - s.v0)) / 2, z))
  }
  // bao lồi
  pts.sort((a, b) => a[0] - b[0] || a[1] - b[1])
  const half = (list: P2[]) => { const o: P2[] = []; for (const p of list) { while (o.length > 1 && (o[o.length - 1][0] - o[o.length - 2][0]) * (p[1] - o[o.length - 2][1]) - (o[o.length - 1][1] - o[o.length - 2][1]) * (p[0] - o[o.length - 2][0]) <= 0) o.pop(); o.push(p) } return o.slice(0, -1) }
  return [...half(pts), ...half(pts.reverse())]
}

/** Mặt để được đồ: số thứ tự đồ gỗ, -1 là sàn. Trả về false nếu món thò ra mép, đâm vào đồ gỗ hoặc xuyên tường. */
export function fits(r: Room, s: Solid, on: number): boolean {
  if (s.u0 < 3 || s.v0 < 3) return false
  if (on >= 0) { const b = r.boxes[on]; if (b.bare || s.u0 < b.u || s.v0 < b.v || s.u1 > b.u + b.w || s.v1 > b.v + b.d) return false
    // mặt tròn thì chân món phải nằm trong hình tròn, không đứng ở góc trống
    if ((b.round || b.stem) && Math.hypot((s.u0 + s.u1 - 2 * b.u - b.w) / b.w, (s.v0 + s.v1 - 2 * b.v - b.d) / b.d) > 0.72) return false }
  return !r.boxes.some((b) => partsOf(b).some((p) => meets(s, p)))
}

const DOTS: P2[] = []
for (let i = -3; i <= 3; i++) for (let j = -3; j <= 3; j++) if (Math.hypot(i, j) <= 3.2) DOTS.push([i * 0.3, j * 0.3])
/** Phần món đồ bị đồ gỗ che, 0 đến 1. Đồ gỗ không dọn đi được nên phần này phải nhỏ. */
export function hiddenBy(r: Room, s: Solid, x: number, y: number, rx: number, ry: number): number {
  const front = r.boxes.flatMap(partsOf).filter((p) => inFront(p, s)).map((p) => outline(r, p))
  return front.length ? DOTS.filter(([a, b]) => front.some((o) => inside(o, x + a * rx, y + b * ry))).length / DOTS.length : 0
}

/** Xếp thứ tự vẽ từ xa đến gần cho mọi khối. frame là khung chữ nhật trên màn hình; hai khối không chạm khung thì không cần so. */
export function paintOrder(all: { solid: Solid; frame: [number, number, number, number] }[]): number[] {
  const back = all.map(() => new Set<number>())
  all.forEach((a, i) => { for (let j = 0; j < i; j++) {
    const b = all[j], [ax, ay, aX, aY] = a.frame, [bx, by, bX, bY] = b.frame
    if (ax >= bX || bx >= aX || ay >= bY || by >= aY) continue
    if (inFront(a.solid, b.solid)) back[i].add(j); else back[j].add(i)
  } })
  const left = new Set(all.map((_, i) => i)), out: number[] = []
  while (left.size) {
    const list = [...left], ready = list.filter((i) => !back[i].size)
    // khối nào hết thứ phía sau thì vẽ; lỡ vòng tròn thì lấy khối xa nhất
    const next = (ready.length ? ready : list).reduce((m, i) => (depth(all[i].solid) < depth(all[m].solid) ? i : m))
    out.push(next); left.delete(next); back.forEach((b) => b.delete(next))
  }
  return out
}
