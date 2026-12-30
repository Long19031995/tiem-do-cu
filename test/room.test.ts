import { describe, expect, it } from 'vitest'
import { createLevel, LEVELS, MAX_HIDDEN } from '../src/engine/levels'
import { KINDS } from '../src/engine/kinds'
import { fits, hiddenBy, inFront, paintOrder, partsOf, project, solidOf, type Room } from '../src/engine/room'

/** phòng thử: một tủ đặc, một bàn có chân */
const room: Room = { ...LEVELS[0].room, boxes: [{ u: 0, v: 14, w: 96, d: 200, h: 128, look: 'wood' }, { u: 170, v: 150, w: 170, d: 130, h: 84, look: 'pale', legs: true }] }

describe('phối cảnh phòng', () => {
  it('chiếu song song: cùng một cạnh thì xa gần đều dài như nhau', () => {
    const len = (v: number) => { const a = project(room, 0, v), b = project(room, 100, v); return Math.hypot(b[0] - a[0], b[1] - a[1]) }
    expect(len(0)).toBeCloseTo(len(600))
  })
  it('món đứng được trên mặt tủ và chui được xuống gầm bàn, nhưng không thò mép, không đâm vào đồ gỗ', () => {
    const cup = KINDS.cup, [tu, ban] = room.boxes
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
    const b = room.boxes[1], parts = partsOf(b), mat = parts[4], cup = KINDS.cup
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
  it.each(LEVELS.map((l, i) => [l.name, i] as const))('%s: món nào cũng đứng vững, và đồ gỗ không che quá 30%%', (_, i) => {
    const r = LEVELS[i].room
    for (let seed = 1; seed <= 20; seed++) for (const o of createLevel(i, seed).board.items) {
      const k = KINDS[o.kind], s = solidOf(k, o.spot!.u, o.spot!.v, o.spot!.z)
      expect(fits(r, s, o.spot!.on)).toBe(true)
      expect(hiddenBy(r, s, o.x, o.y, k.rx, k.ry)).toBeLessThanOrEqual(MAX_HIDDEN)
    }
  })
  it('mọi khối đồ gỗ đều được vẽ đúng một lần', () => {
    LEVELS.forEach((l, i) => expect(createLevel(i, 3).board.wood).toHaveLength(l.room.boxes.flatMap(partsOf).length))
  })
  it('kệ nhiều tầng: món nằm được ở tầng giữa, không chạm tầng trên; tấm trên vẽ sau món bên dưới', () => {
    const shelf = (h: number) => ({ u: 0, v: 0, w: 200, d: 60, h, z: h - 9, look: 'wood' as const })
    const r: Room = { ...room, boxes: [shelf(12), shelf(92)] }, lamp = solidOf(KINDS.lamp, 100, 30, 12)
    expect(fits(r, lamp, 0)).toBe(true)
    expect(fits({ ...r, boxes: [shelf(12), shelf(60)] }, lamp, 0)).toBe(false)
    expect(inFront(partsOf(r.boxes[1])[0], lamp)).toBe(true)
  })
  it('ba màn khác nhau về bố cục: tỉ lệ khung, số tầng, chủ đề', () => {
    const shape = LEVELS.map((l) => l.width / l.height)
    expect(shape[1]).toBeGreaterThan(1.1); expect(shape[2]).toBeLessThan(0.7)
    expect(new Set(LEVELS.map((l) => l.room.theme)).size).toBe(LEVELS.length)
    LEVELS.slice(1).forEach((l) => expect(new Set(l.room.boxes.filter((b) => !b.bare).map((b) => b.h)).size).toBeGreaterThan(4))
  })
  it('món to món nhỏ đúng tỉ lệ ngoài đời, và đồ gỗ lúc nào cũng to hơn đồ vật', () => {
    const big = (k: keyof typeof KINDS) => KINDS[k].rx * KINDS[k].ry
    expect(big('radio')).toBeGreaterThan(big('clock'))
    expect(big('clock')).toBeGreaterThan(big('cup'))
    expect(big('cup')).toBeGreaterThan(big('key'))
    // bàn nào cũng dài hơn bốn cái tách trà xếp hàng
    LEVELS.forEach((l) => l.room.boxes.filter((b) => b.legs).forEach((b) => expect(b.w).toBeGreaterThan(KINDS.cup.rx * 2 * 4)))
  })
  it('đồ được bày cả trên mặt tủ lẫn dưới sàn; không món nào xoay nghiêng làm sai góc nhìn', () => {
    LEVELS.forEach((_, i) => { for (let seed = 1; seed <= 10; seed++) {
      const { items } = createLevel(i, seed).board
      const onTop = items.filter((o) => o.spot!.on >= 0).length
      expect(onTop).toBeGreaterThan(0)
      expect(onTop).toBeLessThan(items.length)
      expect(items.every((o) => o.rot === 0)).toBe(true)
    } })
  })
})
