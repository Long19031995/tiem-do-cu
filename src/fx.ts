/** Hạt hiệu ứng vẽ trên một tấm canvas phủ màn hình. Hết hạt thì ngừng vẽ, không tốn pin. */
import { start, stop, time, type System } from './loop'

type Look = 'star' | 'dust' | 'paper' | 'ring' | 'text'
/** dải sáng kéo sau món đang bay */
export interface Ribbon { c: string; w: number; pts: { x: number; y: number; t: number }[] }
interface Dot { look: Look; x: number; y: number; vx: number; vy: number; g: number; drag: number; r: number; spin: number; a: number; c: string; t: number; life: number; s?: string }
/** mức hiệu ứng: đủ; nhẹ (máy bật giảm chuyển động: bỏ rung và camera tự bay); tắt hẳn */
export type Motion = 'full' | 'soft' | 'off'
let level: Motion = 'full'
/** người chơi chưa chọn gì thì theo máy; đã bấm công tắc trong Cài đặt thì theo người chơi */
export const motionOf = (off?: boolean): Motion => (off === undefined ? (matchMedia('(prefers-reduced-motion:reduce)').matches ? 'soft' : 'full') : off ? 'off' : 'full')
export const setMotion = (v: Motion) => { level = v; const c = document.documentElement.classList; c.toggle('calm', v === 'off'); c.toggle('soft', v === 'soft') }
export const calm = () => level === 'off'
export const soft = () => level !== 'full'

let cv: HTMLCanvasElement | null = null, cx: CanvasRenderingContext2D | null = null, dots: Dot[] = [], ribbons: Ribbon[] = [], shown = false
const GOLD = ['#fff3b8', '#ffd34f', '#ffffff', '#ffb52e'], PARTY = ['#ff7d66', '#ffd34f', '#43c4b0', '#7aa2f2', '#ff9fb4', '#a6d65f']
const rnd = (a: number, b: number) => a + Math.random() * (b - a), pick = <T,>(l: T[]) => l[Math.floor(Math.random() * l.length)]

export function mount(el: HTMLCanvasElement | null) {
  cv = el; cx = el?.getContext('2d') ?? null
  if (!el) { stop(system); dots = []; ribbons = [] }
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
  else if (p.look === 'text') { // chữ chuỗi: bật to rồi trôi lên
    const k = q < 0.18 ? (q / 0.18) * 1.35 : q < 0.32 ? 1.35 - ((q - 0.18) / 0.14) * 0.35 : 1
    c.rotate(-p.a); c.scale(k, k); c.font = `800 ${p.r}px "Baloo 2",system-ui,sans-serif`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineJoin = 'round'
    c.lineWidth = p.r * 0.24; c.strokeStyle = '#7a2f12'; c.strokeText(p.s!, 0, 0); c.lineWidth = p.r * 0.1; c.strokeStyle = '#fff'; c.strokeText(p.s!, 0, 0); c.fillText(p.s!, 0, 0)
  } else { c.globalAlpha = (1 - q) * 0.85; c.lineWidth = 5 * (1 - q) + 0.5; c.beginPath(); c.arc(0, 0, p.r * (0.25 + 0.75 * (1 - (1 - q) ** 3)), 0, 7); c.stroke() }
  c.restore()
}
const TAIL = 300
/** Dải thuôn dần về đuôi: lớp ngoài màu của món, lõi trắng. */
function sash(r: Ribbon, now: number) {
  const c = cx!, l = r.pts
  if (l.length < 2) return
  for (const [w, color, a] of [[1, r.c, 0.75], [0.42, '#fffbe6', 0.95]] as const) {
    const up: [number, number][] = [], down: [number, number][] = []
    l.forEach((p, i) => {
      const q = l[Math.min(l.length - 1, i + 1)], o = l[Math.max(0, i - 1)], dx = q.x - o.x, dy = q.y - o.y, d = Math.hypot(dx, dy) || 1
      const h = r.w * w * 0.5 * Math.max(0, 1 - (now - p.t) / TAIL) ** 1.3
      up.push([p.x - (dy / d) * h, p.y + (dx / d) * h]); down.push([p.x + (dy / d) * h, p.y - (dx / d) * h])
    })
    const head = l[l.length - 1], tail = l[0], g = c.createLinearGradient(tail.x, tail.y, head.x + 0.1, head.y)
    g.addColorStop(0, color + '00'); g.addColorStop(1, color); c.globalAlpha = a; c.fillStyle = g
    c.beginPath(); up.concat(down.reverse()).forEach(([x, y]) => c.lineTo(x, y)); c.fill()
  }
  c.globalAlpha = 1
}
function move(dt: number) {
  dots = dots.filter((p) => (p.t += dt) < p.life)
  for (const p of dots) {
    if (p.t < 0) continue
    const d = Math.exp(-p.drag * dt); p.vx *= d; p.vy = p.vy * d + p.g * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.a += p.spin * dt
  }
}
function tick() {
  const now = time()
  size(); cx!.clearRect(0, 0, innerWidth, innerHeight)
  for (const r of ribbons) { while (r.pts.length && now - r.pts[0].t > TAIL) r.pts.shift(); sash(r, now) }
  ribbons = ribbons.filter((r) => r.pts.length)
  for (const p of dots) if (p.t >= 0) draw(p) // t âm là hạt hẹn giờ
  if (!dots.length && !ribbons.length) { if (shown) cx!.clearRect(0, 0, innerWidth, innerHeight); shown = false; stop(system) } else shown = true
}
function add(list: Dot[]) {
  if (!cx || calm()) return
  dots.push(...list); if (dots.length > 420) dots.splice(0, dots.length - 420)
  wake()
}
const system: System = { step: move, draw: tick }
const wake = () => start(system)
/** nối thêm một điểm vào dải sáng */
export function flow(r: Ribbon, x: number, y: number) {
  if (!cx || calm()) return
  r.pts.push({ x, y, t: time() })
  if (!ribbons.includes(r)) ribbons.push(r)
  wake()
}
const dot = (look: Look, x: number, y: number, o: Partial<Dot>): Dot => ({ look, x, y, vx: 0, vy: 0, g: 0, drag: 0.004, r: 8, spin: 0, a: rnd(0, 6), c: '#fff', t: 0, life: 500, ...o })
const spray = (n: number, f: (dx: number, dy: number, i: number) => Dot) => Array.from({ length: n }, (_, i) => { const a = (i / n) * Math.PI * 2 + rnd(-0.3, 0.3); return f(Math.cos(a), Math.sin(a), i) })

/** bụi bốc lên chỗ món đồ vừa rời đi */
export const puff = (x: number, y: number, w: number) => add(spray(8, (dx, dy) => dot('dust', x + dx * w * 0.3, y + dy * w * 0.12, { vx: dx * rnd(0.05, 0.11), vy: dy * 0.03 - 0.02, r: rnd(0.16, 0.28) * w + 3, c: '#fff4dc', life: rnd(380, 560) })))
/** sao lấp lánh: món vào ngăn, món vừa lộ ra */
export const sparkle = (x: number, y: number, n = 7, r = 9, wide = 0.16) => add(spray(n, (dx, dy) => dot('star', x + dx * 6, y + dy * 6, { vx: dx * rnd(0.4, 1) * wide, vy: dy * rnd(0.4, 1) * wide, r: rnd(0.6, 1.2) * r, spin: rnd(-0.004, 0.004), c: pick(GOLD), life: rnd(360, 620) })))
export const ring = (x: number, y: number, r: number, c = '#ffe08a') => add([dot('ring', x, y, { r, c, life: 420 })])
export const trail = (x: number, y: number) => add([0, 1].map(() => dot('star', x + rnd(-13, 13), y + rnd(-13, 13), { vx: rnd(-0.03, 0.03), vy: rnd(-0.01, 0.05), g: 0.00022, r: rnd(4, 9), c: pick(GOLD), life: rnd(340, 640) })))
/** chuỗi nhặt đúng liên tiếp */
export const shout = (x: number, y: number, s: string, r = 34) => add([dot('text', x, y, { s, r, a: 0, vy: -0.05, drag: 0.002, c: '#ff8a2b', life: 820 })])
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
export const GULP: Keyframe[] = [{ transform: 'none' }, { transform: 'translateY(9px) scale(1.13,.84)', offset: 0.2 }, { transform: 'translateY(-8px) scale(.93,1.1)', offset: 0.45 }, { transform: 'translateY(2px) scale(1.03,.97)', offset: 0.72 }, { transform: 'none' }]
/** ngăn đầy: bật nảy mạnh hơn, lắc hai bên */
export const HOORAY: Keyframe[] = [{ transform: 'none' }, { transform: 'translateY(10px) scale(1.16,.8)', offset: 0.14 }, { transform: 'translateY(-20px) scale(.94,1.12) rotate(-5deg)', offset: 0.36 }, { transform: 'translateY(-10px) rotate(5deg)', offset: 0.52 }, { transform: 'translateY(3px) scale(1.06,.94)', offset: 0.74 }, { transform: 'none' }]
export const PRESENT: Keyframe[] = [{ transform: 'translateY(12px) scale(.86)' }, { transform: 'translateY(-7px) scale(1.07)', offset: 0.5 }, { transform: 'none' }]
export const JOLT: Keyframe[] = [0, -7, 6, -4, 3, 0].map((x) => ({ transform: `translateX(${x}px)` }))
