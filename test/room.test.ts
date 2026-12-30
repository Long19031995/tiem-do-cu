import { describe, expect, it } from 'vitest'
import { createLevel, LEVELS } from '../src/engine/levels'
import { blockers } from '../src/engine/game'
import { canRest, faces, inside, project } from '../src/engine/room'

const room = LEVELS[0].room
const middle = (poly: [number, number][]) => [poly.reduce((s, p) => s + p[0], 0) / 4, poly.reduce((s, p) => s + p[1], 0) / 4] as const

describe('phối cảnh phòng', () => {
  it('chiếu song song: cùng một cạnh thì xa gần đều dài như nhau', () => {
    const len = (v: number) => { const a = project(room, 0, v), b = project(room, 100, v); return Math.hypot(b[0] - a[0], b[1] - a[1]) }
    expect(len(0)).toBeCloseTo(len(600))
  })
  it('đồ nằm được trên mặt tủ, không nằm trước mặt đứng của tủ hay trên tường', () => {
    const f = faces(room, room.boxes[1])
    expect(canRest(room, ...middle(f.top))).toBe(true)
    expect(canRest(room, ...middle(f.left))).toBe(false)
    expect(canRest(room, ...middle(f.right))).toBe(false)
    expect(canRest(room, room.x0 + 150, room.y0 - 40)).toBe(false)
  })
  it.each(LEVELS.map((l, i) => [l.name, i] as const))('%s: mọi món đều nằm trên sàn hoặc mặt đồ gỗ', (_, i) => {
    for (let seed = 1; seed <= 20; seed++) {
      const bad = createLevel(i, seed).board.items.filter((o) => !canRest(LEVELS[i].room, o.x, o.y + 24))
      expect(bad.length).toBe(0)
    }
  })
  it('món ở gần người xem nằm lớp trên, không bị món phía sau đè', () => {
    let wrong = 0, all = 0
    LEVELS.forEach((_, i) => { for (let seed = 1; seed <= 20; seed++) {
      const b = createLevel(i, seed).board
      for (const it of b.items) for (const x of blockers(b, new Set(), it.id)) { all++; if (b.items[x].y < it.y - 40) wrong++ }
    } })
    expect(all).toBeGreaterThan(0)
    expect(wrong / all).toBeLessThan(0.05)
  })
  it('đồ được bày cả trên mặt tủ lẫn dưới sàn; đồ đứng thì không nghiêng lưng chừng', () => {
    LEVELS.forEach((l, i) => { for (let seed = 1; seed <= 10; seed++) {
      const { items } = createLevel(i, seed).board
      const onTop = items.filter((o) => l.room.boxes.some((b) => inside(faces(l.room, b).top, o.x, o.y + 24))).length
      expect(onTop).toBeGreaterThan(0)
      expect(onTop).toBeLessThan(items.length)
      const upright = items.filter((o) => !['book', 'record', 'yarn', 'key'].includes(o.kind))
      expect(upright.every((o) => Math.abs(o.rot) <= 6 || Math.abs(o.rot) >= 68)).toBe(true)
    } })
  })
})
