/** Phòng nhìn chéo từ trên xuống, chiếu song song: hai tường gặp nhau ở góc, đồ xa gần đều to như nhau. */
const COS = Math.cos(Math.PI / 6), SIN = 0.5
export type P2 = [number, number]
/** legs: bàn có chân; bare: chỗ không để đồ lên được, như lưng ghế.
 * u: dọc tường phải, v: dọc tường trái, h: cao. x0/y0 là góc phòng trên màn hình. */
export interface Box { u: number; v: number; w: number; d: number; h: number; look: 'wood' | 'dark' | 'cloth' | 'pale'; legs?: boolean; bare?: boolean }
export interface Room { x0: number; y0: number; boxes: Box[]; wall: string; wall2: string; floor: string; line: string; rug: string; window: boolean }

export const project = (r: Pick<Room, 'x0' | 'y0'>, u: number, v: number, z = 0): P2 => [r.x0 + (u - v) * COS, r.y0 + (u + v) * SIN - z]

export function faces(r: Room, b: Box) {
  const p = (u: number, v: number, z: number) => project(r, u, v, z)
  const { u, v, w, d, h } = b
  return {
    top: [p(u, v, h), p(u + w, v, h), p(u + w, v + d, h), p(u, v + d, h)],
    left: [p(u, v + d, h), p(u + w, v + d, h), p(u + w, v + d, 0), p(u, v + d, 0)],
    right: [p(u + w, v, h), p(u + w, v + d, h), p(u + w, v + d, 0), p(u + w, v, 0)],
  }
}

export function inside(poly: P2[], x: number, y: number): boolean {
  let hit = false
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const [xi, yi] = poly[i], [xj, yj] = poly[j]
    if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) hit = !hit
  }
  return hit
}

/** Chân tường tại hoành độ x. */
export const wallBase = (r: Room, x: number) => r.y0 + (Math.abs(x - r.x0) / COS) * SIN

/** Mặt phẳng tại một điểm trên màn hình: số thứ tự đồ gỗ, -1 là sàn, null là tường hoặc mặt đứng. */
export function surfaceAt(r: Room, x: number, y: number): number | null {
  for (let i = r.boxes.length - 1; i >= 0; i--) {
    const f = faces(r, r.boxes[i])
    if (inside(f.top, x, y)) return r.boxes[i].bare ? null : i
    if (inside(f.left, x, y) || inside(f.right, x, y)) return null
  }
  return y > wallBase(r, x) + 14 ? -1 : null
}

/** Chân món đồ nằm ở đâu so với tâm hình. */
export const FOOT = 0.8
/** Cả chân món đồ phải nằm gọn trên một mặt phẳng: không lửng lơ trước tường, không thò ra khỏi mép bàn. */
export function canStand(r: Room, x: number, y: number, rx: number, ry: number): boolean {
  const b = y + ry * FOOT, s = surfaceAt(r, x, b)
  // đứng dưới sàn mà sát ngay sau cái bàn thì trông như lơ lửng trên mép bàn, nên phải chừa ra
  if (s === -1 && ![-0.6, 0, 0.6].every((k) => surfaceAt(r, x + rx * k, b + 26) === -1)) return false
  return s !== null && [-0.6, 0.6].every((k) => surfaceAt(r, x + rx * k, b - ry * 0.12) === s) && surfaceAt(r, x, b - ry * 0.3) === s
}
