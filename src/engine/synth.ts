/** Tự tạo mọi tiếng trong game bằng công thức, không cần tệp âm thanh. Hàm thuần: vào là tần số lấy mẫu, ra là dãy mẫu. */
export const RATE = 44100
export type Wave = Float32Array<ArrayBuffer>
const TAU = Math.PI * 2
/** số ngẫu nhiên cố định, để lần nào tạo cũng ra đúng một tiếng */
const seeded = (s: number) => () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 2147483648 - 1 }
export const hz = (midi: number) => 440 * 2 ** ((midi - 69) / 12)

const make = (sec: number, f: (t: number) => number): Wave => { const n = Math.round(sec * RATE), out = new Float32Array(n); for (let i = 0; i < n; i++) out[i] = f(i / RATE); return out }
/** vuốt hai đầu cho khỏi lách tách, rồi chỉnh về độ to mong muốn: đo đoạn 40ms to nhất sau khi bớt phần trầm (tai và loa điện thoại đều kém ở đó), và không để đỉnh vượt 0,9 */
export function fit(w: Wave, loud: number): Wave {
  const n = w.length, a = Math.min(n, 60), z = Math.min(n, Math.round(RATE * 0.012)), win = Math.min(n, Math.round(RATE * 0.04))
  for (let i = 0; i < a; i++) w[i] *= i / a
  for (let i = 0; i < z; i++) w[n - 1 - i] *= i / z
  let peak = 0, sum = 0, top = 0, low = 0
  const heard = new Float32Array(n)
  for (let i = 0; i < n; i++) { peak = Math.max(peak, Math.abs(w[i])); low += 0.07 * (w[i] - low); heard[i] = (w[i] - low) ** 2; sum += heard[i]; if (i >= win) sum -= heard[i - win]; top = Math.max(top, sum) }
  const k = Math.min(loud / Math.sqrt(top / win || 1), 0.9 / (peak || 1))
  for (let i = 0; i < n; i++) w[i] *= k
  return w
}
/** chồng nhiều tiếng lên nhau: [lúc bắt đầu, tiếng, to nhỏ, cao độ nhân thêm] */
export function mix(parts: [at: number, w: Wave, gain?: number, speed?: number][]): Wave {
  const out = new Float32Array(Math.ceil(Math.max(...parts.map(([at, w, , v = 1]) => at * RATE + w.length / v))))
  for (const [at, w, g = 1, v = 1] of parts) {
    const o = Math.round(at * RATE), n = Math.floor(w.length / v)
    for (let i = 0; i < n && o + i < out.length; i++) { const p = i * v, j = Math.floor(p), q = p - j; out[o + i] += g * (w[j] * (1 - q) + (w[j + 1] ?? 0) * q) }
  }
  return out
}
/** tiếng gõ: vài sóng sin, mỗi sóng tắt nhanh chậm khác nhau. Đó là khác biệt giữa gỗ, thuỷ tinh và kim loại. */
export function strike(f: number, sec: number, parts: [ratio: number, amp: number, decay: number][]): Wave {
  const n = Math.round(sec * RATE), out = new Float32Array(n)
  for (const [r, a, d] of parts) {
    if (f * r > RATE / 2.2) continue
    // xoay một véc-tơ thay cho gọi sin và exp từng mẫu: nhanh hơn nhiều lần
    const w = (TAU * f * r) / RATE, k = Math.exp(-d / RATE), c = Math.cos(w) * k, q = Math.sin(w) * k
    let x = a, y = 0
    for (let i = 0; i < n; i++) { out[i] += y; const z = x * c - y * q; y = x * q + y * c; x = z }
  }
  for (let i = 0; i < 88 && i < n; i++) out[i] *= i / 88
  return out
}
/** tiếng trượt cao độ: tiếng "bóc", "tóc" */
const glide = (f0: number, f1: number, sec: number, decay: number) => { let a = 0; return make(sec, (t) => { a += (TAU * f0 * (f1 / f0) ** Math.min(1, t / sec)) / RATE; return Math.sin(a) * Math.exp(-decay * t) }) }
/** tiếng gió, giấy, vải: tiếng ồn qua bộ lọc có tần số đổi theo thời gian */
function hiss(sec: number, freq: (q: number) => number, env: (q: number) => number, wide = 0.6, seed = 7): Wave {
  const r = seeded(seed); let low = 0, band = 0
  return make(sec, (t) => { const q = t / sec, f = 2 * Math.sin((Math.PI * Math.min(9000, freq(q))) / (RATE * 2)); for (let k = 0; k < 2; k++) { low += f * band; band += f * (r() - low - wide * band) } return band * env(q) })
}
const swell = (q: number) => Math.sin(Math.PI * q) ** 2

export const box = (f: number, sec = 1.5) => strike(f, sec, [[1, 1, 3], [2, 0.3, 4.5], [3.01, 0.1, 8], [5.4, 0.05, 16]])
export const marimba = (f: number, sec = 0.9) => strike(f, sec, [[1, 1, 6], [3.93, 0.16, 18], [9.2, 0.03, 45]])
const bass = (f: number) => strike(f, 1.3, [[1, 1, 3], [2, 0.35, 5], [3, 0.08, 9]])
/** dây đàn gảy (Karplus-Strong): vòng tiếng ồn ngắn tự làm mượt dần */
function guitar(f: number): Wave {
  const r = seeded(11), len = RATE / f - 0.5, n = Math.floor(len), frac = len - n, ring = Array.from({ length: n + 2 }, r)
  for (let k = 0; k < 3; k++) for (let i = 1; i < ring.length; i++) ring[i] = (ring[i] + ring[i - 1]) / 2 // gảy bằng ngón chứ không phải móng
  const past = [...ring]; let i = past.length
  return make(1.6, () => { const a = past[i - n - 1] * (1 - frac) + past[i - n - 2] * frac, b = past[i - n] * (1 - frac) + past[i - n - 1] * frac; const v = 0.9965 * 0.5 * (a + b); past.push(v); i++; return v })
}
/** nhạc cụ, lấy mẫu ở nốt đô các quãng rồi phát nhanh chậm để ra nốt khác */
export const TOOLS = { box: (m: number) => fit(box(hz(m)), 0.15), marimba: (m: number) => fit(marimba(hz(m)), 0.15), guitar: (m: number) => fit(guitar(hz(m)), 0.13), bass: (m: number) => fit(bass(hz(m)), 0.055), shaker: () => fit(hiss(0.07, () => 7500, (q) => Math.exp(-6 * q), 0.5, 3), 0.08) }
export type Tool = keyof typeof TOOLS

const chord = (notes: number[], gap: number, tool: (f: number) => Wave = box, at = 0) => notes.map((n, i): [number, Wave, number] => [at + i * gap, tool(hz(n)), 1])
const wood = (f = 340) => strike(f, 0.16, [[1, 1, 32], [2.6, 0.5, 55], [5.2, 0.2, 90]])
const dust = (at: number, n: number, seed: number): [number, Wave, number][] => { const r = seeded(seed); return Array.from({ length: n }, (_, i) => [at + i * 0.045, strike(2400 + 1700 * Math.abs(r()), 0.35, [[1, 1, 13]]), 0.16 * (1 - i / n)]) }

/** mỗi tiếng: độ to và cách tạo. Tiếng gặp liên tục thì nhỏ, tiếng thưởng thì to. */
const RECIPES = {
  tap: [0.032, () => mix([[0, glide(560, 430, 0.07, 45)], [0, hiss(0.015, () => 3500, () => 1), 0.15]])],
  back: [0.032, () => glide(430, 300, 0.08, 38)],
  popup: [0.045, () => mix([[0, hiss(0.22, (q) => 500 + 1600 * q, swell), 0.35], [0.1, glide(300, 620, 0.12, 22), 1]])],
  pick: [0.08, () => glide(300, 820, 0.09, 24)],
  whoosh: [0.03, () => hiss(0.34, (q) => 500 + 2000 * q, (q) => q * swell(q), 0.7)],
  undo: [0.07, () => mix([[0, glide(760, 300, 0.12, 18)], [0.13, wood(200), 0.5]])],
  // món chạm đáy thùng: mỗi chất liệu một tiếng
  cloth: [0.056, () => mix([[0, hiss(0.13, () => 900, (q) => Math.exp(-5 * q), 1), 0.9], [0, glide(150, 90, 0.12, 25), 0.6]])],
  wood: [0.063, () => wood()],
  metal: [0.063, () => strike(760, 0.5, [[1, 1, 14], [1.58, 0.7, 17], [2.51, 0.5, 21], [3.6, 0.25, 30]])],
  glass: [0.063, () => strike(1750, 0.4, [[1, 1, 16], [1.51, 0.6, 20], [2.42, 0.3, 28]])],
  /** nốt thưởng khi món vào đúng thùng; nhặt liên tiếp thì leo dần lên */
  note: [0.105, () => mix([[0, marimba(hz(72), 0.6)], [0, box(hz(84), 0.7), 0.28]])],
  tray: [0.07, () => mix([[0, wood(290)], [0.01, glide(300, 200, 0.09, 30), 0.6]])],
  low: [0.08, () => mix(chord([76, 73], 0.13, (f) => marimba(f, 0.35)))],
  blocked: [0.08, () => mix([[0, wood(215)], [0.1, wood(180), 0.8]])],
  done: [0.16, () => mix([...chord([72, 76, 79, 84], 0.07), ...dust(0.25, 9, 5)])],
  shelf: [0.1, () => box(hz(91), 0.6)],
  bin: [0.045, () => mix([[0, hiss(0.2, (q) => 900 - 500 * q, swell), 0.4], [0.16, wood(200), 0.8]])],
  start: [0.09, () => mix(chord([67, 72, 76], 0.1, marimba))],
  win: [0.2, () => mix([...chord([67, 72, 76, 79], 0.1), ...chord([69, 77, 81, 84], 0.018, box, 0.5), ...chord([71, 79, 83, 86], 0.018, box, 0.78), ...chord([60, 72, 79, 84, 88], 0.022, (f) => box(f, 2.2), 1.08), ...dust(1.15, 16, 9)])],
  popper: [0.12, () => mix([[0, hiss(0.16, (q) => 2600 - 1900 * q, (q) => Math.exp(-9 * q), 1), 1], [0, glide(260, 80, 0.12, 24), 0.8], ...dust(0.08, 7, 21)])],
  star: [0.15, () => mix([[0, box(hz(84), 1.1)], [0, box(hz(91), 0.9), 0.35], ...dust(0.05, 6, 13)])],
  stuck: [0.1, () => mix([[0, marimba(hz(67))], [0.17, marimba(hz(65))], [0.36, marimba(hz(63))], [0.6, marimba(hz(59), 1.2)]])],
  lose: [0.1, () => mix([...chord([57, 60, 64], 0.02), ...chord([53, 57, 60], 0.02, box, 0.62), [1.25, box(hz(55), 1.8), 1], [1.27, box(hz(64), 1.8), 0.8]])],
  hint: [0.11, () => mix([...chord([79, 86], 0.1), ...dust(0.16, 6, 3)])],
  magnet: [0.08, () => { let a = 0; return make(0.6, (t) => { a += (TAU * (190 + 900 * (t / 0.6) ** 2 + 22 * Math.sin(TAU * 17 * t))) / RATE; return (Math.sin(a) + 0.3 * Math.sin(2 * a)) * Math.sin(Math.PI * Math.min(1, t / 0.6)) }) }],
  chest: [0.14, () => mix([[0, wood(150)], [0.12, wood(190), 0.8], ...chord([72, 77, 81, 84, 89], 0.06, box, 0.24), ...dust(0.5, 10, 17)])],
  coins: [0.14, () => mix([0, 0.08, 0.15, 0.24, 0.31].flatMap((at, i): [number, Wave, number][] => [[at, strike(hz(83 + (i % 2)), 0.1, [[1, 1, 14]]), 0.7], [at + 0.05, strike(hz(88 + (i % 3)), 0.5, [[1, 1, 9], [2.01, 0.25, 14]]), 0.8]]))],
  gift: [0.16, () => mix([...chord([74, 78, 81, 86], 0.075), ...dust(0.3, 10, 23)])],
  buy: [0.18, () => mix([...chord([67, 71, 74, 79], 0.05), ...chord([72, 76, 79, 84, 88], 0.02, (f) => box(f, 1.9), 0.3), ...dust(0.4, 16, 31)])],
  unlock: [0.16, () => mix([...chord([65, 69, 72, 77, 81, 84], 0.07), ...dust(0.45, 12, 37)])],
  place: [0.13, () => mix([[0, wood(210)], [0.09, box(hz(79), 0.8), 0.6], [0.17, box(hz(84), 0.9), 0.6]])],
  page: [0.056, () => mix([[0, hiss(0.2, (q) => 1800 + 3200 * q, swell, 0.9)], [0.15, hiss(0.09, () => 1500, (q) => Math.exp(-5 * q), 1), 0.7]])],
  wind: [0.08, () => hiss(4, (q) => 380 + 520 * swell(q) + 170 * Math.sin(q * 21), (q) => swell(q) * (0.75 + 0.25 * Math.sin(q * 34)), 0.35)],
  talk: [0.063, () => mix([72, 76, 74, 79].map((n, i): [number, Wave, number] => [i * 0.085, glide(hz(n), hz(n + 2), 0.07, 26), 1]))],
} satisfies Record<string, [number, () => Wave]>
export type Sound = keyof typeof RECIPES
export const SOUNDS = Object.keys(RECIPES) as Sound[]
export const render = (n: Sound): Wave => { const [loud, f] = RECIPES[n]; return fit(f(), loud) }

/** đuôi vang nhỏ như trong phòng */
export const echo = (rate = RATE): Wave => { const r = seeded(99), out = new Float32Array(Math.round(1.3 * rate)); let v = 0; for (let i = 0; i < out.length; i++) { v += 0.35 * (r() - v); out[i] = v * Math.exp((-4.5 * i) / rate) } return out }
