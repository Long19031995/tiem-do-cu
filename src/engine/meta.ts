import type { Kind } from './kinds'

/** Mọi thứ nằm ngoài một ván: xu, đồ trợ giúp, sao, nhiệm vụ ngày, vé mùa, gói mua. Chỉ có luật, không đụng tới trang. */
export interface Bag { coins?: number; hints?: number; chests?: number; magnets?: number }
export type Goal = 'win' | 'items' | 'stars' | 'bins' | 'clean'
export interface Task { id: string; have: number; claimed: boolean }
export interface Meta {
  coins: number; hints: number; chests: number; magnets: number
  /** số màn thắng liền; thua thì về 0 */
  streak: number
  /** số lần cứu bằng quảng cáo đã dùng hôm nay */
  ads: number
  /** sao cao nhất từng màn; màn chưa qua thì trống */
  stars: number[]
  xp: number; premium: boolean; free: number[]; paid: number[]
  day: string; tasks: Task[]
  noAds: boolean; bought: string[]; seen: string[]
  /** phòng của Miu: mỗi góc 0 là trống, n là kiểu thứ n */
  home: number[]; homeGifts: number; hats: string[]; hat: string
  /** heo đất: xu dành dụm qua từng màn */
  pig: number
  /** quà mỗi ngày: đã nhận mấy lần, lần cuối ngày nào */
  gifts: number; giftDay: string
  /** thua liên tiếp ở một màn */
  fails: { level: number; n: number }
  mute: boolean; noMusic?: boolean; noHint: boolean; calm?: boolean
}
export const LAST = 50
export const PRICE = { hint: 60, magnet: 120, streak: 150 }
/** cứu lần đầu trong ván 150 xu, lần hai 300, từ lần ba 600 */
export const chestPrice = (rescues: number) => [150, 300, 600][Math.min(2, rescues)]
export const AD_RESCUES = 1
export const start = (): Meta => ({ coins: 150, hints: 3, chests: 1, magnets: 1, streak: 0, ads: 0, stars: [], xp: 0, premium: false, free: [], paid: [], day: '', tasks: [], noAds: false, bought: [], seen: [], home: [], homeGifts: 0, hats: [], hat: '', pig: 0, gifts: 0, giftDay: '', fails: { level: -1, n: 0 }, mute: false, noHint: false })

export const give = (m: Meta, b: Bag): Meta => ({ ...m, coins: m.coins + (b.coins ?? 0), hints: m.hints + (b.hints ?? 0), chests: m.chests + (b.chests ?? 0), magnets: m.magnets + (b.magnets ?? 0) })

/* ---------- màn ---------- */
/** màn xa nhất chơi được: màn đầu tiên chưa có sao */
export const current = (m: Meta) => { for (let i = 0; i < LAST; i++) if (!m.stars[i]) return i; return LAST - 1 }
export const unlocked = (m: Meta, level: number) => level <= current(m)
export const starsFor = (rescues: number) => Math.max(1, 3 - rescues)

export interface Win { level: number; rescues: number; items: number; bins: number; hard: boolean }
/** thưởng thêm theo chuỗi đang có trước khi thắng màn này, tối đa ở chuỗi 5 */
export const streakBonus = (streak: number) => Math.min(5, streak) * 6
/** Thưởng khi qua màn: chơi lại chỉ được ít xu và không tính chuỗi, để không cày một màn dễ. */
export function reward(m: Meta, w: Win) {
  const stars = starsFor(w.rescues), first = !m.stars[w.level]
  return { stars, coins: first ? (15 + stars * 5) * (w.hard ? 2 : 1) + streakBonus(m.streak) : 5, streak: first ? m.streak + 1 : m.streak, xp: Math.max(0, stars - (m.stars[w.level] ?? 0)) * 10 }
}
export function win(m: Meta, w: Win): Meta {
  const r = reward(m, w), stars = Array.from({ length: Math.max(m.stars.length, w.level + 1) }, (_, i) => m.stars[i] ?? 0)
  stars[w.level] = Math.max(stars[w.level], r.stars)
  const done: Record<Goal, number> = { win: 1, items: w.items, stars: r.stars, bins: w.bins, clean: w.rescues ? 0 : 1 }
  return give({ ...m, stars, streak: r.streak, fails: { level: -1, n: 0 }, pig: m.stars[w.level] ? m.pig : Math.min(PIG.max, m.pig + (w.hard ? 2 : 1) * PIG.step), xp: m.xp + r.xp, tasks: m.tasks.map((t) => ({ ...t, have: Math.min(TASKS[t.id].need, t.have + done[TASKS[t.id].goal]) })) }, { coins: r.coins })
}

/* ---------- thua và chuỗi ---------- */
/** cứ hai lần thua ở cùng một màn thì bà gửi một nam châm */
export const pity = (m: Meta, level: number) => m.fails.level === level && m.fails.n % 2 === 1
export const fail = (m: Meta, level: number): Meta => give({ ...m, fails: { level, n: m.fails.level === level ? m.fails.n + 1 : 1 } }, pity(m, level) ? { magnets: 1 } : {})
export const lose = (m: Meta, level: number): Meta => ({ ...fail(m, level), streak: 0 })
/** trả xu để thua mà không mất chuỗi */
export const keepStreak = (m: Meta, level: number): Meta | null => (m.coins >= PRICE.streak ? fail({ ...m, coins: m.coins - PRICE.streak }, level) : null)
export const adLeft = (m: Meta) => Math.max(0, AD_RESCUES - m.ads)

/* ---------- tiêu ---------- */
/** dùng một cái; hết thì đổi bằng xu; không đủ xu thì trả về null */
export function use(m: Meta, what: 'hint' | 'chest' | 'magnet', rescues = 0): Meta | null {
  const key = `${what}s` as const, price = what === 'chest' ? chestPrice(rescues) : PRICE[what]
  if (m[key] > 0) return { ...m, [key]: m[key] - 1 }
  return m.coins >= price ? { ...m, coins: m.coins - price } : null
}

/* ---------- nhiệm vụ ngày ---------- */
export const TASK_XP = 50
export const TASKS: Record<string, { text: string; goal: Goal; need: number; bag: Bag }> = {
  w2: { text: 'Dọn xong 2 nơi', goal: 'win', need: 2, bag: { coins: 30 } },
  w4: { text: 'Dọn xong 4 nơi', goal: 'win', need: 4, bag: { magnets: 1 } },
  i60: { text: 'Cất 60 món đồ', goal: 'items', need: 60, bag: { coins: 40 } },
  i120: { text: 'Cất 120 món đồ', goal: 'items', need: 120, bag: { hints: 2 } },
  s6: { text: 'Gom 6 ngôi sao', goal: 'stars', need: 6, bag: { hints: 2 } },
  b15: { text: 'Làm đầy 15 thùng', goal: 'bins', need: 15, bag: { coins: 40 } },
  b30: { text: 'Làm đầy 30 thùng', goal: 'bins', need: 30, bag: { chests: 1 } },
  c2: { text: 'Thắng 2 lần không mở rương', goal: 'clean', need: 2, bag: { coins: 50 } },
}
/** Mỗi ngày bốn việc, mỗi loại mục tiêu nhiều nhất một. Cùng ngày thì cùng việc. */
export function dayTasks(day: string): Task[] {
  let h = 7; for (const c of day) h = (h * 31 + c.charCodeAt(0)) >>> 0
  const ids = Object.keys(TASKS), out: string[] = []
  for (let i = 0; out.length < 4; i++) { const id = ids[(h + i * 3) % ids.length]; if (!out.some((o) => o === id || TASKS[o].goal === TASKS[id].goal)) out.push(id) }
  return out.map((id) => ({ id, have: 0, claimed: false }))
}
export const refresh = (m: Meta, day: string): Meta => (m.day === day ? m : { ...m, day, ads: 0, tasks: dayTasks(day) })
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
  return { free: n % 10 === 0 ? { chests: 1 } : n % 5 === 0 ? { magnets: 1 } : n % 2 ? { coins: 15 + n * 2 } : { hints: 1 }, paid: n === 20 ? { coins: 1500, chests: 5, magnets: 5 } : n % 5 === 0 ? { chests: 2, magnets: 2 } : n % 2 ? { hints: 3 } : { coins: 100 + n * 10 } }
})
export const tier = (m: Meta) => Math.min(TIERS.length, Math.floor(m.xp / TIER_XP))
export const tierReady = (m: Meta, n: number, side: 'free' | 'paid') => n < tier(m) && !m[side].includes(n) && (side === 'free' || m.premium)
export const claimTier = (m: Meta, n: number, side: 'free' | 'paid'): Meta => (tierReady(m, n, side) ? give({ ...m, [side]: [...m[side], n] }, TIERS[n][side]) : m)
/** số chấm đỏ ở nút vé mùa và nhiệm vụ */
export const waiting = (m: Meta) => ({ pass: TIERS.reduce((s, _, n) => s + +tierReady(m, n, 'free') + +tierReady(m, n, 'paid'), 0), tasks: m.tasks.filter(taskReady).length })

/* ---------- phòng của Miu: chỗ tiêu xu nhìn thấy được, mua một lần, đổi kiểu bao nhiêu lần cũng được ---------- */
export interface Corner { name: string; price: number; picks: [Kind, Kind, Kind]; x: number; y: number }
/** x, y: chân món trong hình phòng khách; xếp từ xa đến gần để món trước che món sau */
export const HOME: Corner[] = [
  { name: 'Đầu kệ', price: 80, picks: ['radio', 'globe', 'cactus'], x: 536, y: 716 },
  { name: 'Cuối kệ', price: 120, picks: ['lamp', 'crystal', 'planet'], x: 655, y: 786 },
  { name: 'Góc sofa', price: 160, picks: ['pillow', 'bear', 'frog'], x: 318, y: 742 },
  { name: 'Tay sofa', price: 220, picks: ['blanket', 'sweater', 'yarn'], x: 216, y: 800 },
  { name: 'Bàn trà', price: 280, picks: ['teapot', 'tulip', 'candle'], x: 400, y: 896 },
  { name: 'Cạnh kệ', price: 360, picks: ['robot', 'suitcase', 'balloon'], x: 676, y: 962 },
  { name: 'Trên thảm', price: 450, picks: ['gift', 'duck', 'slipper'], x: 508, y: 1030 },
  { name: 'Cửa ra vào', price: 560, picks: ['umbrella', 'hamper', 'boots'], x: 96, y: 1010 },
  { name: 'Góc nhạc', price: 700, picks: ['guitar', 'kite', 'rocket'], x: 236, y: 1110 },
  { name: 'Góc xanh', price: 900, picks: ['seedling', 'pumpkin', 'watercan'], x: 640, y: 1130 },
]
export const HOME_GIFTS: { at: number; bag: Bag }[] = [{ at: 3, bag: { hints: 2 } }, { at: 6, bag: { magnets: 2 } }, { at: 10, bag: { chests: 1, magnets: 3 } }]
export const placed = (m: Meta) => HOME.filter((_, i) => m.home[i]).length
/** bày hoặc đổi kiểu một góc; lần đầu mới tốn xu. Đủ mốc thì kèm quà. */
export function decorate(m: Meta, i: number, pick: number): { meta: Meta; gift: Bag | null } | null {
  const cost = m.home[i] ? 0 : HOME[i].price
  if (m.coins < cost) return null
  const home = HOME.map((_, k) => (k === i ? pick : m.home[k] ?? 0)), next = { ...m, home, coins: m.coins - cost }, g = HOME_GIFTS[m.homeGifts]
  return g && placed(next) >= g.at ? { meta: give({ ...next, homeGifts: m.homeGifts + 1 }, g.bag), gift: g.bag } : { meta: next, gift: null }
}
export const HATS: { kind: Kind; name: string; price: number }[] = [{ kind: 'hat', name: 'Mũ cói', price: 250 }, { kind: 'nonla', name: 'Nón lá', price: 350 }, { kind: 'witchhat', name: 'Mũ phép', price: 500 }, { kind: 'pot', name: 'Cái nồi', price: 700 }]
/** đội, bỏ ra, hoặc mua rồi đội luôn */
export function wear(m: Meta, kind: string): Meta | null {
  if (m.hat === kind) return { ...m, hat: '' }
  if (m.hats.includes(kind)) return { ...m, hat: kind }
  const h = HATS.find((x) => x.kind === kind)
  return h && m.coins >= h.price ? { ...m, coins: m.coins - h.price, hats: [...m.hats, kind], hat: kind } : null
}

/* ---------- quà mỗi ngày: bỏ lỡ một ngày thì hôm sau nhận tiếp, không quay lại từ đầu ---------- */
export const GIFTS: Bag[] = [{ coins: 30 }, { hints: 2 }, { coins: 50 }, { magnets: 1 }, { coins: 70 }, { hints: 3 }, { chests: 1, coins: 100 }]
export const giftReady = (m: Meta) => m.day !== '' && m.giftDay !== m.day
export const takeGift = (m: Meta): Meta => (giftReady(m) ? give({ ...m, gifts: m.gifts + 1, giftDay: m.day }, GIFTS[m.gifts % 7]) : m)

/* ---------- cửa hàng (bản thử, không thu tiền) ---------- */
export interface Pack { name: string; price: number; bag: Bag; once?: boolean; premium?: boolean; noAds?: boolean; pig?: boolean }
export const PIG = { step: 25, min: 400, max: 1200 }
export const PACKS: Record<string, Pack> = {
  start: { name: 'Gói khởi hành', price: 49000, bag: { coins: 1000, magnets: 4, chests: 3 }, once: true },
  save: { name: 'Gói gỡ rối', price: 29000, bag: { coins: 300, magnets: 2, chests: 3 } },
  pass: { name: 'Vé vàng mùa Gió Lốc', price: 99000, bag: {}, once: true, premium: true },
  noads: { name: 'Bỏ quảng cáo', price: 69000, bag: { coins: 300 }, once: true, noAds: true },
  pig: { name: 'Đập heo đất', price: 39000, bag: {}, pig: true },
  c1: { name: 'Túi xu', price: 25000, bag: { coins: 600 } },
  c2: { name: 'Hũ xu', price: 69000, bag: { coins: 2000 } },
  c3: { name: 'Rương xu', price: 169000, bag: { coins: 6000 } },
}
export const onSale = (m: Meta, id: string) => (PACKS[id].pig ? m.pig >= PIG.min : !(PACKS[id].once && m.bought.includes(id)))
/** những gì thật sự nhận được khi mua ngay lúc này */
export const inside = (m: Meta, id: string): Bag => (PACKS[id].pig ? { coins: m.pig } : PACKS[id].bag)
const add = (a: Bag, b: Bag): Bag => { const r: Bag = { ...a }; for (const k of Object.keys(b) as (keyof Bag)[]) r[k] = (r[k] ?? 0) + b[k]!; return r }
/** quy cả gói ra xu theo giá mua lẻ trong game */
export const worth = (b: Bag) => (b.coins ?? 0) + (b.hints ?? 0) * PRICE.hint + (b.magnets ?? 0) * PRICE.magnet + (b.chests ?? 0) * chestPrice(0)
/** rẻ hơn bao nhiêu % so với mua đúng từng ấy bằng túi xu nhỏ nhất; số thật, không phải giá gạch cho có */
export const saving = (m: Meta, id: string) => Math.max(0, Math.round(100 - (100 * PACKS[id].price) / ((worth(PACKS[id].premium ? PASS_BAG : inside(m, id)) * PACKS.c1.price) / PACKS.c1.bag.coins!)))
/** toàn bộ hàng vàng của vé mùa gộp lại */
export const PASS_BAG: Bag = TIERS.reduce<Bag>((s, t) => add(s, t.paid), {})
/** quà vàng đã đủ điểm nhưng chưa có vé để nhận */
export const lockedGifts = (m: Meta): Bag => (m.premium ? {} : TIERS.slice(0, tier(m)).reduce<Bag>((s, t) => add(s, t.paid), {}))
/** túi xu lợi nhất, để gắn nhãn đúng món */
export const bestCoins = (m: Meta) => ['c1', 'c2', 'c3'].reduce((a, b) => (saving(m, b) > saving(m, a) ? b : a))
export function buy(m: Meta, id: string): Meta {
  if (!onSale(m, id)) return m
  const p = PACKS[id]
  return give({ ...m, bought: [...m.bought, id], premium: m.premium || !!p.premium, noAds: m.noAds || !!p.noAds, pig: p.pig ? 0 : m.pig }, inside(m, id))
}
/** đổi xu lấy đồ trợ giúp */
export const SWAPS = [{ bag: { hints: 5 } as Bag, coins: 240 }, { bag: { magnets: 3 } as Bag, coins: 300 }, { bag: { chests: 3 } as Bag, coins: 390 }]
export const swap = (m: Meta, n: number): Meta | null => (m.coins >= SWAPS[n].coins ? give({ ...m, coins: m.coins - SWAPS[n].coins }, SWAPS[n].bag) : null)
