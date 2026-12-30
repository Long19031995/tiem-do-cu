import { Clock } from './engine/clock'

/** Một vòng lặp duy nhất cho camera, món đang bay và hạt sáng. Không còn gì chuyển động thì ngừng hẳn. */
export interface System { step?(dt: number): void; draw(alpha: number): void }
export const clock = new Clock()
/** thời điểm đang vẽ, tính cả phần lẻ giữa hai bước */
export const time = () => clock.now + clock.alpha * (1000 / 120)

const systems = new Set<System>()
let raf = 0, last = 0
function frame(now: number) {
  clock.advance(now - last, (dt) => systems.forEach((s) => s.step?.(dt))); last = now
  systems.forEach((s) => s.draw(clock.alpha))
  raf = systems.size || clock.pending ? requestAnimationFrame(frame) : 0
}
const wake = () => { if (!raf) { last = performance.now(); raf = requestAnimationFrame(frame) } }
export const start = (s: System) => { systems.add(s); wake() }
export const stop = (s: System) => { systems.delete(s) }
export const after = (ms: number, f: () => void) => { clock.after(ms, f); wake() }
