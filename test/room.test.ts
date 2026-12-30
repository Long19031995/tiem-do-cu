import { describe, expect, it } from 'vitest'
import { createLevel, LEVELS, MAX_HIDDEN } from '../src/engine/levels'
import { KINDS, touches, type Kind } from '../src/engine/kinds'
import { fits, hiddenBy, inFront, paintOrder, partsOf, project, solidOf, type Room } from '../src/engine/room'

/** phòng thử: một tủ đặc, một bàn có chân */
const room: Room = { ...LEVELS[0].room, boxes: [{ u: 0, v: 14, w: 96, d: 200, h: 128 }, { u: 170, v: 150, w: 210, d: 170, h: 120, legs: true }] }

describe('phối cảnh phòng', () => {
  it('chiếu song song: cùng một cạnh thì xa gần đều dài như nhau', () => {
    const len = (v: number) => { const a = project(room, 0, v), b = project(room, 100, v); return Math.hypot(b[0] - a[0], b[1] - a[1]) }
    expect(len(0)).toBeCloseTo(len(600))
  })
  it('món đứng được trên mặt tủ và chui được xuống gầm bàn, nhưng không thò mép, không đâm vào đồ gỗ', () => {
    const cup = KINDS.duck, [tu, ban] = room.boxes
    const at = (u: number, v: number, z: number, on: number) => fits(room, solidOf(cup, u, v, z), on)
    expect(at(tu.u + tu.w / 2, tu.v + tu.d / 2, tu.h, 0)).toBe(true)
    expect(at(tu.u + tu.w, tu.v + tu.d / 2, tu.h, 0)).toBe(false)
    expect(at(tu.u + tu.w / 2, tu.v + tu.d / 2, 0, -1)).toBe(false)
    expect(at(ban.u + ban.w / 2, ban.v + ban.d / 2, 0, -1)).toBe(true)
    expect(at(ban.u + 10, ban.v + 10, 0, -1)).toBe(false)
    expect(at(1, 1, 0, -1)).toBe(false)
    expect(fits({ ...room, boxes: [{ ...tu, bare: true }] }, solidOf(cup, 48, 100, tu.h), 0)).toBe(false)
  })
  it('trước sau đúng: món trước bàn che bàn, món sau bàn bị bàn che, món dưới gầm nằm sau mặt bàn', () => {
    const b = room.boxes[1], parts = partsOf(b), mat = parts[4], cup = KINDS.duck
    const mid = b.u + b.w / 2
    expect(inFront(solidOf(cup, mid, b.v + b.d + 40, 0), mat)).toBe(true)
    expect(inFront(solidOf(cup, mid, b.v - 40, 0), mat)).toBe(false)
    expect(inFront(solidOf(cup, mid, b.v + b.d / 2, 0), mat)).toBe(false)
    expect(inFront(solidOf(cup, mid, b.v + b.d / 2, b.h), mat)).toBe(true)
  })
  it('lỡ các khối chồng vòng tròn thì vẫn vẽ đủ, không treo', () => {
    const solid = { u0: 0, u1: 9, v0: 0, v1: 9, z0: 0, z1: 9 }, frame: [number, number, number, number] = [0, 0, 9, 9]
    expect(paintOrder([{ solid, frame }, { solid, frame }, { solid: { ...solid, z0: 9, z1: 20 }, frame }])).toHaveLength(3)
  })
  it.each(LEVELS.map((l, i) => [l.name, i] as const).filter(([, i]) => i < 5 || i % 5 < 2))('%s: món nào cũng đứng vững, và đồ gỗ không che quá 30%%', (_, i) => {
    const r = LEVELS[i].room
    for (let seed = 1; seed <= 5; seed++) for (const o of createLevel(i, seed).board.items) {
      const k = KINDS[o.kind], s = solidOf(k, o.spot!.u, o.spot!.v, o.spot!.z)
      expect(fits(r, s, o.spot!.on)).toBe(true)
      expect(hiddenBy(r, s, o.x, o.y, k.rx, k.ry)).toBeLessThanOrEqual(MAX_HIDDEN)
    }
  })
  it('mọi khối đồ gỗ đều được vẽ đúng một lần', () => {
    LEVELS.forEach((l, i) => expect(createLevel(i, 3).board.wood).toHaveLength(l.room.boxes.flatMap(partsOf).length))
  })
  it('kệ nhiều tầng: món nằm được ở tầng giữa, không chạm tầng trên; tấm trên vẽ sau món bên dưới', () => {
    const shelf = (h: number) => ({ u: 0, v: 0, w: 200, d: 90, h, z: h - 9 })
    const r: Room = { ...room, boxes: [shelf(12), shelf(192)] }, lamp = solidOf(KINDS.lamp, 100, 40, 12)
    expect(fits(r, lamp, 0)).toBe(true)
    expect(fits({ ...r, boxes: [shelf(12), shelf(60)] }, lamp, 0)).toBe(false)
    expect(inFront(partsOf(r.boxes[1])[0], lamp)).toBe(true)
  })
  it('50 màn, 10 vùng, mỗi vùng ít nhất hai bố cục; món nào trong vùng cũng có thật', () => {
    expect(LEVELS).toHaveLength(50)
    for (let w = 0; w < 10; w++) expect(new Set(LEVELS.filter((l) => l.world === w).map((l) => l.room.art)).size).toBeGreaterThan(1)
    LEVELS.forEach((l) => { expect(l.pool.length).toBeGreaterThanOrEqual(l.kinds); l.pool.forEach((k) => expect(KINDS[k]).toBeDefined()) })
    expect(new Set(LEVELS.map((l) => l.name)).size).toBe(50)
  })
  it('tỉ lệ món với món theo cỡ ngoài đời', () => {
    const long = (k: Kind) => Math.max(KINDS[k].w, KINDS[k].h)
    const order: Kind[] = ['guitar', 'pillow', 'bear', 'pot', 'kettle', 'banana', 'clock', 'cheese', 'duck']
    order.slice(1).forEach((k, i) => expect(long(k)).toBeLessThan(long(order[i])))
    expect(long('guitar') / long('duck')).toBeGreaterThan(2.5)
  })
  it('chạm vào khoảng trống quanh món thì không tính, kể cả khi món bị lật', () => {
    expect(touches('duck', 0, 0)).toBe(true); expect(touches('duck', 999, 0)).toBe(false)
    const k = KINDS.kettle, x = -k.rx * 0.9, y = k.ry * 0.9
    expect(touches('kettle', x, y)).toBe(false); expect(touches('kettle', x, -k.ry * 0.07)).toBe(true)
    expect(touches('kettle', -x, -k.ry * 0.07, true)).toBe(true)
  })
  it('đồ được bày cả trên mặt tủ lẫn dưới sàn; không món nào xoay nghiêng làm sai góc nhìn', () => {
    LEVELS.forEach((_, i) => { for (let seed = 1; seed <= 2; seed++) {
      const { items } = createLevel(i, seed).board
      const onTop = items.filter((o) => o.spot!.on >= 0).length
      expect(onTop).toBeGreaterThan(0)
      expect(onTop).toBeLessThan(items.length)
      expect(items.every((o) => o.rot === 0)).toBe(true)
    } })
  })
})
