/** Máy quay của căn phòng. Chỉ có phép tính, không đụng tới trang: mỗi khung hình Stage gọi step(dt) rồi vẽ theo view. */
export interface View { x: number; y: number; k: number }
export interface Frame {
  /** cỡ khung nhìn; top là phần bị ngăn kéo và khay che */
  w: number; h: number; top: number
  /** cỡ căn phòng; cut là dải tường trên cùng được khuất sau ngăn kéo */
  W: number; H: number; cut: number; max: number
}
type Motion =
  | { type: 'rest' }
  | { type: 'glide'; vx: number; vy: number }
  | { type: 'zoom'; k: number; cx: number; cy: number }
  | { type: 'fly'; from: View; to: View; t: number; ms: number; out: boolean }

const mix = (a: number, b: number, t: number) => a + (b - a) * t
const between = (p: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, p))

export class Camera {
  view: View = { x: 0, y: 0, k: 1 }
  private motion: Motion = { type: 'rest' }
  private speed = { x: 0, y: 0 }

  constructor(public frame: Frame) {}

  /** mức phóng vừa đủ thấy trọn phòng */
  get fit() { const f = this.frame; return Math.min(f.w / f.W, (f.h - f.top) / (f.H - f.cut)) }
  get moving() { return this.motion.type !== 'rest' }
  /** đang trôi nhanh: chạm vào lúc này là để hãm lại chứ không phải nhặt đồ */
  get fast() { return this.motion.type === 'glide' && Math.hypot(this.motion.vx, this.motion.vy) > 0.12 }

  private range(k: number) {
    const f = this.frame, lim = (view: number, size: number): [number, number] => (size <= view ? [(view - size) / 2, (view - size) / 2] : [view - size, 0])
    const [x0, x1] = lim(f.w, f.W * k), room = (f.H - f.cut) * k, seen = f.h - f.top, shift = f.top - f.cut * k
    // phòng thấp hơn khung nhìn thì bám đáy, phần dư phía trên là tường
    const [y0, y1] = room <= seen ? [seen - room, seen - room] : [seen - room, 0]
    return { x0, x1, y0: y0 + shift, y1: y1 + shift }
  }
  clamp(v: View): View {
    const k = between(v.k, this.fit, this.frame.max), r = this.range(k)
    return { k, x: between(v.x, r.x0, r.x1), y: between(v.y, r.y0, r.y1) }
  }
  private about(v: View, cx: number, cy: number, k: number): View {
    return { k, x: cx - ((cx - v.x) * k) / v.k, y: cy - ((cy - v.y) * k) / v.k }
  }

  jump(v: View) { this.view = this.clamp(v); this.motion = { type: 'rest' } }
  /** khung hình đổi cỡ thì giữ nguyên chỗ đang xem */
  resize(frame: Frame) { this.frame = frame; if (this.motion.type !== 'fly') this.view = this.clamp(this.view) }

  /** Bay tới một khung hình. Quãng xa thì bay lâu hơn, nhưng không quá 0,85 giây. */
  flyTo(to: View, out = false, ms?: number) {
    const a = this.view, b = this.clamp(to), f = this.frame
    const far = Math.hypot((f.w / 2 - a.x) / a.k - (f.w / 2 - b.x) / b.k, (f.h / 2 - a.y) / a.k - (f.h / 2 - b.y) / b.k) * Math.min(a.k, b.k)
    if (far < 0.5 && Math.abs(a.k - b.k) < 0.001) { this.view = b; this.motion = { type: 'rest' }; return }
    this.motion = { type: 'fly', from: a, to: b, t: 0, out, ms: ms ?? between(320 + far * 0.55 + Math.abs(Math.log(b.k / a.k)) * 260, 320, 850) }
  }

  /** ngón tay đặt xuống: dừng mọi chuyển động */
  hold() { this.speed = { x: 0, y: 0 }; this.motion = { type: 'rest' } }
  /** kéo một đoạn, và phóng f lần quanh điểm (cx, cy) khi có hai ngón; dt là thời gian từ lần trước. Tới mép là dừng hẳn, không bao giờ hở ra ngoài phòng */
  drag(dx: number, dy: number, dt: number, f = 1, cx = 0, cy = 0) {
    const v = f === 1 ? this.view : this.about(this.view, cx, cy, between(this.view.k * f, this.fit, this.frame.max))
    this.view = this.clamp({ k: v.k, x: v.x + dx, y: v.y + dy })
    const s = 1 - Math.exp(-Math.max(1, dt) / 40)
    this.speed = f === 1 ? { x: mix(this.speed.x, dx / Math.max(1, dt), s), y: mix(this.speed.y, dy / Math.max(1, dt), s) } : { x: 0, y: 0 }
  }
  /** nhấc tay: trôi tiếp theo đà. idle là thời gian ngón tay đứng yên trước khi nhấc */
  release(idle = 0) {
    const go = idle > 70 ? 0 : 1, cap = (p: number) => between(p * go, -3.2, 3.2)
    this.motion = { type: 'glide', vx: cap(this.speed.x), vy: cap(this.speed.y) }
  }
  /** lăn chuột: phóng dần quanh con trỏ, lăn dồn dập thì cộng dồn */
  wheel(cx: number, cy: number, f: number) {
    const from = this.motion.type === 'zoom' ? this.motion.k : this.view.k
    this.motion = { type: 'zoom', k: between(from * f, this.fit, this.frame.max), cx, cy }
  }

  /** Tiến một khung hình. Trả về true nếu còn đang chuyển động. */
  step(dt: number): boolean {
    const m = this.motion
    if (m.type === 'fly') {
      m.t = Math.min(1, m.t + dt / m.ms)
      const e = m.out ? 1 - (1 - m.t) ** 3 : m.t < 0.5 ? 4 * m.t ** 3 : 1 - (2 - 2 * m.t) ** 3 / 2
      const { from: a, to: b } = m, k = a.k * (b.k / a.k) ** e
      // đi theo đúng tỉ lệ phóng thì khung hình không bị vòng vèo
      const s = Math.abs(b.k - a.k) < 0.001 ? e : (k - a.k) / (b.k - a.k)
      this.view = m.t === 1 ? b : { k, x: mix(a.x, b.x, s), y: mix(a.y, b.y, s) }
      if (m.t === 1) this.motion = { type: 'rest' }
    } else if (m.type === 'zoom') {
      const near = Math.abs(Math.log(m.k / this.view.k)) < 0.002
      this.view = this.clamp(this.about(this.view, m.cx, m.cy, near ? m.k : this.view.k * (m.k / this.view.k) ** (1 - Math.exp(-dt / 75))))
      if (near) this.motion = { type: 'rest' }
    } else if (m.type === 'glide') {
      const next = this.clamp({ k: this.view.k, x: this.view.x + m.vx * dt, y: this.view.y + m.vy * dt }), slow = Math.exp(-dt / 330)
      // chạm mép nào thì hết đà theo hướng đó
      const vx = Math.abs(next.x - this.view.x) < 0.01 ? 0 : m.vx * slow, vy = Math.abs(next.y - this.view.y) < 0.01 ? 0 : m.vy * slow
      this.view = next
      this.motion = Math.hypot(vx, vy) < 0.012 ? { type: 'rest' } : { type: 'glide', vx, vy }
    }
    return this.moving
  }
}
