/** Hạt hiệu ứng vẽ trên một tấm canvas phủ màn hình. Hết hạt thì ngừng vẽ, không tốn pin. */
type Look = 'star' | 'dust' | 'paper' | 'ring'
interface Dot { look: Look; x: number; y: number; vx: number; vy: number; g: number; drag: number; r: number; spin: number; a: number; c: string; t: number; life: number }
export const calm = () => matchMedia('(prefers-reduced-motion:reduce)').matches

let cv: HTMLCanvasElement | null = null, cx: CanvasRenderingContext2D | null = null, dots: Dot[] = [], raf = 0, last = 0
const GOLD = ['#fff3b8', '#ffd34f', '#ffffff', '#ffb52e'], PARTY = ['#ff7d66', '#ffd34f', '#43c4b0', '#7aa2f2', '#ff9fb4', '#a6d65f']
const rnd = (a: number, b: number) => a + Math.random() * (b - a), pick = <T,>(l: T[]) => l[Math.floor(Math.random() * l.length)]

export function mount(el: HTMLCanvasElement | null) {
  cv = el; cx = el?.getContext('2d') ?? null
  if (!el) { cancelAnimationFrame(raf); raf = 0; dots = [] }
}
function size() {
  const d = Math.min(2, devicePixelRatio || 1), w = Math.round(innerWidth * d), h = Math.round(innerHeight * d)
  if (cv!.width !== w || cv!.height !== h) { cv!.width = w; cv!.height = h }
  cx!.setTransform(d, 0, 0, d, 0, 0)
}
function draw(p: Dot) {
  const c = cx!, q = p.t / p.life, fade = q < 0.6 ? 1 : (1 - q) / 0.4
  c.save(); c.translate(p.x, p.y); c.rotate(p.a); c.fillStyle = c.strokeStyle = p.c; c.globalAlpha = Math.max(0, fade)
  if (p.look === 'star') { // sao bốn cánh, nở ra rồi teo lại
    const r = p.r * Math.sin(Math.PI * Math.min(1, 0.15 + q * 0.85)), i = r * 0.28
    c.beginPath(); for (let n = 0; n < 8; n++) { const k = n % 2 ? i : r, a = (n * Math.PI) / 4; c.lineTo(k * Math.cos(a), k * Math.sin(a)) } c.fill()
  } else if (p.look === 'dust') { c.globalAlpha *= 0.55 * (1 - q); c.beginPath(); c.arc(0, 0, p.r * (0.5 + q * 0.9), 0, 7); c.fill() }
  else if (p.look === 'paper') { c.scale(1, Math.cos(p.t * 0.012 + p.r)); c.fillRect(-p.r / 2, -p.r * 0.35, p.r, p.r * 0.7) }
  else { c.globalAlpha = (1 - q) * 0.85; c.lineWidth = 5 * (1 - q) + 0.5; c.beginPath(); c.arc(0, 0, p.r * (0.25 + 0.75 * (1 - (1 - q) ** 3)), 0, 7); c.stroke() }
  c.restore()
}
function tick(now: number) {
  const dt = Math.min(34, now - last); last = now
  size(); cx!.clearRect(0, 0, innerWidth, innerHeight)
  dots = dots.filter((p) => (p.t += dt) < p.life)
  for (const p of dots) {
    if (p.t < 0) continue // hạt hẹn giờ
    const d = Math.exp(-p.drag * dt); p.vx *= d; p.vy = p.vy * d + p.g * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.a += p.spin * dt; draw(p)
  }
  raf = dots.length ? requestAnimationFrame(tick) : 0
}
function add(list: Dot[]) {
  if (!cx || calm()) return
  dots.push(...list); if (dots.length > 420) dots.splice(0, dots.length - 420)
  if (!raf) { last = performance.now(); raf = requestAnimationFrame(tick) }
}
const dot = (look: Look, x: number, y: number, o: Partial<Dot>): Dot => ({ look, x, y, vx: 0, vy: 0, g: 0, drag: 0.004, r: 8, spin: 0, a: rnd(0, 6), c: '#fff', t: 0, life: 500, ...o })
const spray = (n: number, f: (dx: number, dy: number, i: number) => Dot) => Array.from({ length: n }, (_, i) => { const a = (i / n) * Math.PI * 2 + rnd(-0.3, 0.3); return f(Math.cos(a), Math.sin(a), i) })

/** bụi bốc lên chỗ món đồ vừa rời đi */
export const puff = (x: number, y: number, w: number) => add(spray(8, (dx, dy) => dot('dust', x + dx * w * 0.3, y + dy * w * 0.12, { vx: dx * rnd(0.05, 0.11), vy: dy * 0.03 - 0.02, r: rnd(0.16, 0.28) * w + 3, c: '#fff4dc', life: rnd(380, 560) })))
/** sao lấp lánh: món vào ngăn, món vừa lộ ra */
export const sparkle = (x: number, y: number, n = 7, r = 9, wide = 0.16) => add(spray(n, (dx, dy) => dot('star', x + dx * 6, y + dy * 6, { vx: dx * rnd(0.4, 1) * wide, vy: dy * rnd(0.4, 1) * wide, r: rnd(0.6, 1.2) * r, spin: rnd(-0.004, 0.004), c: pick(GOLD), life: rnd(360, 620) })))
export const ring = (x: number, y: number, r: number, c = '#ffe08a') => add([dot('ring', x, y, { r, c, life: 420 })])
export const trail = (x: number, y: number) => add([dot('star', x + rnd(-7, 7), y + rnd(-7, 7), { vy: 0.02, g: 0.00015, r: rnd(3.5, 7), c: pick(GOLD), life: rnd(260, 420) })])
/** xong một ngăn: vòng sáng, sao và giấy màu */
export const cheer = (x: number, y: number) => { ring(x, y, 78); sparkle(x, y, 10, 13, 0.3); add(spray(22, (dx) => dot('paper', x, y, { vx: dx * rnd(0.08, 0.34), vy: rnd(-0.62, -0.2), g: 0.0013, drag: 0.0016, r: rnd(7, 11), spin: rnd(-0.01, 0.01), c: pick(PARTY), life: rnd(800, 1250) }))) }
/** thắng màn: hai ống giấy màu bắn chéo từ hai góc, rồi giấy rơi */
export const party = () => {
  const w = innerWidth, h = innerHeight
  for (const side of [0, 1]) add(Array.from({ length: 60 }, (_, i) => dot('paper', side ? w + 10 : -10, h * 0.72, { t: -i * 9, vx: (side ? -1 : 1) * rnd(0.15, 0.2 + w * 0.0011), vy: rnd(-1.35, -0.55), g: 0.0013, drag: 0.0011, r: rnd(8, 13), spin: rnd(-0.01, 0.01), c: pick(PARTY), life: rnd(1700, 2600) })))
  add(Array.from({ length: 50 }, (_, i) => dot('paper', rnd(0, w), -20, { t: -500 - i * 45, vx: rnd(-0.04, 0.04), vy: rnd(0.12, 0.24), drag: 0, r: rnd(7, 12), spin: rnd(-0.006, 0.006), c: pick(PARTY), life: h * 5.5 })))
}

/** nhún một phần tử trên trang */
export const wobble = (el: Element | null | undefined, frames: Keyframe[], ms: number, delay = 0) => { if (el && !calm()) el.animate(frames, { duration: ms, delay, easing: 'cubic-bezier(.3,.7,.3,1)' }) }
export const GULP: Keyframe[] = [{ transform: 'none' }, { transform: 'translateY(5px) scale(1.07,.91)', offset: 0.25 }, { transform: 'translateY(-4px) scale(.96,1.05)', offset: 0.55 }, { transform: 'none' }]
export const JOLT: Keyframe[] = [0, -7, 6, -4, 3, 0].map((x) => ({ transform: `translateX(${x}px)` }))
