import { describe, expect, it } from 'vitest'
import { Camera, type Frame } from '../src/engine/camera'

const frame: Frame = { w: 400, h: 800, top: 200, W: 800, H: 900, cut: 20, max: 3 }
const at = (k = 1, x = -100, y = 0) => { const c = new Camera(frame); c.jump({ k, x, y }); return c }
const run = (c: Camera, each: (c: Camera) => void = () => {}) => { let n = 0; while (c.step(16) && n++ < 400) each(c); return n }

describe('máy quay', () => {
  it('không cho ra khỏi phòng, và phóng trong giới hạn', () => {
    expect(at(1, 999, 999).view).toEqual({ k: 1, x: 0, y: 180 })
    expect(at(1, -9999, -9999).view).toEqual({ k: 1, x: -400, y: -100 })
    expect(at(99).view.k).toBe(3)
    const c = at(0.01); expect(c.view.k).toBeCloseTo(c.fit)
  })
  it('kéo thì đi sát ngón tay, buông ra còn trôi theo đà rồi dừng hẳn trong phòng', () => {
    const c = at(2, -500, -400)
    c.hold(); for (let i = 0; i < 6; i++) c.drag(-10, 0, 16)
    expect(c.view.x).toBe(-560)
    c.release(); expect(c.fast).toBe(true)
    let prev = c.view.x, step = 1e9
    run(c, () => { const d = Math.abs(c.view.x - prev); expect(d).toBeLessThanOrEqual(step + 0.01); step = d; prev = c.view.x })
    expect(c.view.x).toBeLessThan(-600)
    expect(c.moving).toBe(false)
  })
  it('đứng tay rồi mới nhấc thì không trôi', () => {
    const c = at(2, -500, -400); c.hold(); c.drag(-40, 0, 16); c.release(200); run(c)
    expect(c.view.x).toBe(-540)
  })
  it('kéo tới mép là dừng hẳn, không hở ra ngoài phòng, kéo ngược lại là đi ngay', () => {
    const c = at(1, 0, 0); c.hold(); for (let i = 0; i < 10; i++) { c.drag(30, 40, 16); expect(c.view.x).toBe(0); expect(c.view.y).toBeLessThanOrEqual(180) }
    c.drag(-10, 0, 16); expect(c.view.x).toBe(-10)
    c.drag(200, 0, 16); c.release(); run(c, () => expect(c.view.x).toBe(0)); expect(c.moving).toBe(false)
  })
  it('trôi theo đà cũng không vượt mép', () => {
    const c = at(2, -60, -400); c.hold(); for (let i = 0; i < 4; i++) c.drag(12, 0, 8)
    c.release(); run(c, () => expect(c.view.x).toBeLessThanOrEqual(0)); expect(c.view.x).toBe(0)
  })
  it('đang thấy trọn phòng thì kéo hay thu nhỏ đều đứng yên', () => {
    const c = at(0.01), v = c.view; c.hold(); c.drag(80, 90, 16); c.drag(0, 0, 16, 0.5, 200, 500); c.release(); run(c)
    expect(c.view).toEqual(v)
  })
  it('hai ngón phóng quanh điểm giữa và dừng ở mức gần nhất', () => {
    const c = at(1.5, -300, -100), wx = (200 - c.view.x) / c.view.k
    c.hold(); c.drag(0, 0, 16, 1.2, 200, 500)
    expect((200 - c.view.x) / c.view.k).toBeCloseTo(wx)
    for (let i = 0; i < 9; i++) c.drag(0, 0, 16, 1.4, 200, 500)
    expect(c.view.k).toBe(3)
    c.release(); run(c); expect(c.view.k).toBe(3)
  })
  it('lăn chuột: phóng êm dần, giữ yên điểm dưới con trỏ, lăn tiếp thì cộng dồn', () => {
    const c = at(1.2, -300, -100), wx = (150 - c.view.x) / c.view.k
    c.wheel(150, 500, 1.3); c.step(16); expect(c.view.k).toBeLessThan(1.3 * 1.2)
    c.wheel(150, 500, 1.3); run(c, () => expect((150 - c.view.x) / c.view.k).toBeCloseTo(wx, 1))
    expect(c.view.k).toBeCloseTo(1.2 * 1.69)
  })
  it('bay tới chỗ khác: tới đúng đích, không giật ở đầu và cuối, xa thì lâu hơn', () => {
    const near = at(1, -100, 0), far = at(1, -100, 0)
    near.flyTo({ k: 1, x: -120, y: 0 }); far.flyTo({ k: 2.5, x: -1200, y: -1000 })
    let last = far.view.x, first = -1
    const b = run(far, () => { if (first < 0) first = Math.abs(far.view.x - last); last = far.view.x }), a = run(near)
    expect(near.view.x).toBe(-120); expect(far.view.k).toBe(2.5)
    expect(first).toBeLessThan(2); expect(b).toBeGreaterThan(a)
    far.flyTo(far.view); expect(far.moving).toBe(false)
  })
  it('đổi cỡ màn hình giữa chừng thì vẫn nằm trong phòng', () => {
    const c = at(1, -400, 0); c.resize({ ...frame, w: 700 }); expect(c.view.x).toBe(-100)
    c.hold(); c.resize(frame); expect(c.view.x).toBe(-100)
    expect(c.step(16)).toBe(false)
  })
})
