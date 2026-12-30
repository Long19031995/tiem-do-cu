import { describe, expect, it } from 'vitest'
import { Camera } from '../src/engine/camera'
import { Clock } from '../src/engine/clock'

const frame = { w: 400, h: 800, top: 200, W: 1600, H: 1800, cut: 20, max: 3 }
/** chạy ms mili giây trên màn hình fps, có thể kèm lag ngẫu nhiên */
const play = (fps: number, ms: number, c: Clock, each: (dt: number) => void, jitter = 0) => { let t = 0, i = 0; while (t < ms - 1e-6) { const d = Math.min(ms - t, (1000 / fps) * (1 + jitter * Math.sin(i++ * 2.3))); c.advance(d, each); t += d } }

describe('đồng hồ bước cố định', () => {
  it('30, 60, 144 hình/giây và máy lag đều cho camera ở cùng một chỗ', () => {
    const at = (fps: number, jitter = 0) => {
      const cam = new Camera(frame), c = new Clock()
      cam.jump({ k: 1.5, x: -900, y: -900 }); cam.hold(); for (let i = 0; i < 5; i++) cam.drag(14, 9, 16); cam.release()
      play(fps, 400, c, (dt) => cam.step(dt), jitter)
      return cam.view.x
    }
    const base = at(60)
    for (const [fps, j] of [[24, 0], [30, 0], [90, 0], [144, 0], [60, 0.6], [30, 0.5]]) expect(Math.abs(at(fps, j) - base)).toBeLessThan(4)
    expect(base).toBeGreaterThan(-830)
  })
  it('hẹn giờ nổ đúng lúc và đúng thứ tự, kể cả hẹn lồng nhau', () => {
    const c = new Clock(), log: string[] = []
    c.after(100, () => { log.push(`b${Math.round(c.now)}`); c.after(50, () => log.push(`d${Math.round(c.now)}`)) })
    c.after(20, () => log.push('a')); c.after(100, () => log.push('c'))
    play(30, 400, c, () => {})
    expect(log).toEqual(['a', 'b100', 'c', 'd150']); expect(c.pending).toBe(0)
  })
  it('chuyển tab rồi quay lại thì không tua vèo; phần lẻ luôn dưới một bước', () => {
    const c = new Clock(); c.advance(60000); expect(c.now).toBeLessThanOrEqual(250.1)
    c.advance(-5); c.advance(3); expect(c.alpha).toBeGreaterThanOrEqual(0); expect(c.alpha).toBeLessThan(1)
  })
})
