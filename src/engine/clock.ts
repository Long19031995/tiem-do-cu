/** Đồng hồ của game, chạy theo bước cố định 1/120 giây. Màn hình 30, 60 hay 144 hình/giây đều ra cùng một chuyển động,
 * chỉ khác số lần vẽ; hẹn giờ cũng đi theo đồng hồ này nên không lệch với món đang bay. */
export const STEP = 1000 / 120
/** máy đứng hình lâu hơn mức này thì coi như tạm dừng, không tua bù */
const MAX = 250

export class Clock {
  now = 0
  private rest = 0
  private queue: { at: number; n: number; f: () => void }[] = []
  private n = 0

  get pending() { return this.queue.length }
  /** phần lẻ của bước kế tiếp, để vẽ xen giữa hai bước cho mượt */
  get alpha() { return this.rest / STEP }
  after(ms: number, f: () => void) {
    this.queue.push({ at: this.now + Math.max(0, ms), n: this.n++, f })
    this.queue.sort((a, b) => a.at - b.at || a.n - b.n)
  }
  /** real là thời gian thật đã trôi qua từ lần vẽ trước */
  advance(real: number, each: (dt: number) => void = () => {}) {
    this.rest += Math.min(MAX, Math.max(0, real))
    while (this.rest >= STEP - 1e-9) {
      this.rest = Math.max(0, this.rest - STEP); this.now += STEP
      while (this.queue.length && this.queue[0].at <= this.now + 1e-6) this.queue.shift()!.f()
      each(STEP)
    }
  }
}
