/** Mọi thứ nằm ngoài một ván: xu, đồ trợ giúp, sao, nhiệm vụ ngày, vé mùa, gói mua. Chỉ có luật, không đụng tới trang. */
export interface Bag { coins?: number; hints?: number; chests?: number }
export type Goal = 'win' | 'items' | 'stars' | 'bins' | 'clean'
export interface Task { id: string; have: number; claimed: boolean }
export interface Meta {
  coins: number; hints: number; chests: number
  /** sao cao nhất từng màn; màn chưa qua thì trống */
  stars: number[]
  xp: number; premium: boolean; free: number[]; paid: number[]
  day: string; tasks: Task[]
  noAds: boolean; bought: string[]; seen: string[]
  mute: boolean; noHint: boolean; calm?: boolean
}
export const LAST = 50
export const PRICE = { chest: 120, hint: 40 }
export const start = (): Meta => ({ coins: 200, hints: 5, chests: 1, stars: [], xp: 0, premium: false, free: [], paid: [], day: '', tasks: [], noAds: false, bought: [], seen: [], mute: false, noHint: false })

export const give = (m: Meta, b: Bag): Meta => ({ ...m, coins: m.coins + (b.coins ?? 0), hints: m.hints + (b.hints ?? 0), chests: m.chests + (b.chests ?? 0) })

/* ---------- màn ---------- */
/** màn xa nhất chơi được: màn đầu tiên chưa có sao */
export const current = (m: Meta) => { for (let i = 0; i < LAST; i++) if (!m.stars[i]) return i; return LAST - 1 }
export const unlocked = (m: Meta, level: number) => level <= current(m)
export const starsFor = (rescues: number) => Math.max(1, 3 - rescues)

export interface Win { level: number; rescues: number; items: number; bins: number; hard: boolean }
/** Thưởng khi qua màn: chơi lại vẫn có xu nhưng ít, để không cày một màn dễ. */
export function reward(m: Meta, w: Win) {
  const stars = starsFor(w.rescues), first = !m.stars[w.level]
  return { stars, coins: first ? (30 + stars * 10) * (w.hard ? 2 : 1) : 10, xp: Math.max(0, stars - (m.stars[w.level] ?? 0)) * 10 }
}
export function win(m: Meta, w: Win): Meta {
  const r = reward(m, w), stars = Array.from({ length: Math.max(m.stars.length, w.level + 1) }, (_, i) => m.stars[i] ?? 0)
  stars[w.level] = Math.max(stars[w.level], r.stars)
  const done: Record<Goal, number> = { win: 1, items: w.items, stars: r.stars, bins: w.bins, clean: w.rescues ? 0 : 1 }
  return give({ ...m, stars, xp: m.xp + r.xp, tasks: m.tasks.map((t) => ({ ...t, have: Math.min(TASKS[t.id].need, t.have + done[TASKS[t.id].goal]) })) }, { coins: r.coins })
}

/* ---------- tiêu ---------- */
/** dùng một cái; hết thì đổi bằng xu; không đủ xu thì trả về null */
export function use(m: Meta, what: 'hint' | 'chest'): Meta | null {
  const key = what === 'hint' ? 'hints' : 'chests'
  if (m[key] > 0) return { ...m, [key]: m[key] - 1 }
  return m.coins >= PRICE[what] ? { ...m, coins: m.coins - PRICE[what] } : null
}

/* ---------- nhiệm vụ ngày ---------- */
export const TASK_XP = 50
export const TASKS: Record<string, { text: string; goal: Goal; need: number; bag: Bag }> = {
  w2: { text: 'Dọn xong 2 nơi', goal: 'win', need: 2, bag: { coins: 60 } },
  w4: { text: 'Dọn xong 4 nơi', goal: 'win', need: 4, bag: { chests: 1 } },
  i60: { text: 'Cất 60 món đồ', goal: 'items', need: 60, bag: { coins: 80 } },
  i120: { text: 'Cất 120 món đồ', goal: 'items', need: 120, bag: { hints: 3 } },
  s6: { text: 'Gom 6 ngôi sao', goal: 'stars', need: 6, bag: { hints: 2 } },
  b15: { text: 'Làm đầy 15 thùng', goal: 'bins', need: 15, bag: { coins: 70 } },
  b30: { text: 'Làm đầy 30 thùng', goal: 'bins', need: 30, bag: { chests: 1 } },
  c2: { text: 'Thắng 2 lần không mở rương', goal: 'clean', need: 2, bag: { coins: 90 } },
}
/** Mỗi ngày bốn việc, mỗi loại mục tiêu nhiều nhất một. Cùng ngày thì cùng việc. */
export function dayTasks(day: string): Task[] {
  let h = 7; for (const c of day) h = (h * 31 + c.charCodeAt(0)) >>> 0
  const ids = Object.keys(TASKS), out: string[] = []
  for (let i = 0; out.length < 4; i++) { const id = ids[(h + i * 3) % ids.length]; if (!out.some((o) => o === id || TASKS[o].goal === TASKS[id].goal)) out.push(id) }
  return out.map((id) => ({ id, have: 0, claimed: false }))
}
export const refresh = (m: Meta, day: string): Meta => (m.day === day ? m : { ...m, day, tasks: dayTasks(day) })
export const taskReady = (t: Task) => !t.claimed && t.have >= TASKS[t.id].need
export function claimTask(m: Meta, id: string): Meta {
  const t = m.tasks.find((x) => x.id === id)
  if (!t || !taskReady(t)) return m
  return give({ ...m, xp: m.xp + TASK_XP, tasks: m.tasks.map((x) => (x === t ? { ...x, claimed: true } : x)) }, TASKS[id].bag)
}

/* ---------- vé mùa ---------- */
export const TIER_XP = 60
export const TIERS: { free: Bag; paid: Bag }[] = Array.from({ length: 20 }, (_, i) => {
  const n = i + 1
  return { free: n % 5 === 0 ? { chests: 1 } : n % 2 ? { coins: 30 + n * 5 } : { hints: 1 }, paid: n === 20 ? { coins: 1500, chests: 5, hints: 10 } : n % 5 === 0 ? { chests: 2, coins: 200 } : n % 2 ? { hints: 3 } : { coins: 100 + n * 10 } }
})
export const tier = (m: Meta) => Math.min(TIERS.length, Math.floor(m.xp / TIER_XP))
export const tierReady = (m: Meta, n: number, side: 'free' | 'paid') => n < tier(m) && !m[side].includes(n) && (side === 'free' || m.premium)
export const claimTier = (m: Meta, n: number, side: 'free' | 'paid'): Meta => (tierReady(m, n, side) ? give({ ...m, [side]: [...m[side], n] }, TIERS[n][side]) : m)
/** số chấm đỏ ở nút vé mùa và nhiệm vụ */
export const waiting = (m: Meta) => ({ pass: TIERS.reduce((s, _, n) => s + +tierReady(m, n, 'free') + +tierReady(m, n, 'paid'), 0), tasks: m.tasks.filter(taskReady).length })

/* ---------- cửa hàng (bản thử, không thu tiền) ---------- */
export interface Pack { name: string; price: number; bag: Bag; once?: boolean; premium?: boolean; noAds?: boolean }
export const PACKS: Record<string, Pack> = {
  start: { name: 'Gói khởi hành', price: 49000, bag: { coins: 1000, hints: 10, chests: 3 }, once: true },
  save: { name: 'Gói gỡ rối', price: 29000, bag: { coins: 300, hints: 5, chests: 3 } },
  pass: { name: 'Vé vàng mùa Gió Lốc', price: 99000, bag: {}, once: true, premium: true },
  noads: { name: 'Bỏ quảng cáo', price: 69000, bag: { coins: 300 }, once: true, noAds: true },
  c1: { name: 'Túi xu', price: 25000, bag: { coins: 600 } },
  c2: { name: 'Hũ xu', price: 69000, bag: { coins: 2000 } },
  c3: { name: 'Rương xu', price: 169000, bag: { coins: 6000 } },
}
export const onSale = (m: Meta, id: string) => !(PACKS[id].once && m.bought.includes(id))
export function buy(m: Meta, id: string): Meta {
  if (!onSale(m, id)) return m
  const p = PACKS[id]
  return give({ ...m, bought: [...m.bought, id], premium: m.premium || !!p.premium, noAds: m.noAds || !!p.noAds }, p.bag)
}
/** đổi xu lấy đồ trợ giúp */
export const SWAPS = [{ bag: { hints: 5 } as Bag, coins: 160 }, { bag: { chests: 3 } as Bag, coins: 300 }]
export const swap = (m: Meta, n: number): Meta | null => (m.coins >= SWAPS[n].coins ? give({ ...m, coins: m.coins - SWAPS[n].coins }, SWAPS[n].bag) : null)
