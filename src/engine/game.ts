import { KINDS, type Kind } from './kinds'

export const TRAY_SIZE = 5
/** Món chỉ bị chặn khi phần bị che vượt mức này; đồ vẽ to nên còn thấy hơn nửa là nhấc được. */
export const BLOCK_RATIO = 0.45

export interface Item { id: number; kind: Kind; variant: number; x: number; y: number; rot: number; flip?: boolean
  /** chỗ đứng trong phòng; on là số thứ tự đồ gỗ, -1 là sàn */
  spot?: { u: number; v: number; z: number; on: number } }
export interface Order { id: number; kind: Kind; need: number; got: number }
export type Status = 'playing' | 'won' | 'stuck'

/** Dữ liệu không đổi trong một màn. items xếp từ dưới lên trên. */
export interface Board { items: Item[]; width: number; height: number
  /** Đồ gỗ xen giữa các món: khối part của đồ gỗ box được vẽ ngay trước món thứ at. */
  wood?: { box: number; part: number; at: number }[] }

export interface Game {
  board: Board
  gone: number[]
  tray: number[]
  /** Món đã cất vào tủ khi được cứu; tự ra khi có ngăn cần. */
  store: number[]
  rescues: number
  active: (Order | null)[]
  queue: Order[]
  done: Kind[]
  taps: number
  undoLeft: number
  status: Status
}

export type TapResult =
  | { type: 'order'; slot: number; completed: boolean; order: number; then: Step[] }
  | { type: 'tray'; index: number }
  | { type: 'blocked'; by: number[] }
  | { type: 'full' }
  | { type: 'ignored' }

/** Những việc xảy ra tiếp sau một lần nhặt, đúng thứ tự, để phần hình diễn lại từng bước. */
export type Step =
  | { type: 'done'; slot: number; order: Order }
  | { type: 'next'; slot: number; order: Order | null }
  | { type: 'fill'; slot: number; order: number; id: number; from: 'tray' | 'store' }

/* ---------- che khuất ---------- */

const SAMPLES: [number, number][] = []
for (let i = -2; i <= 2; i++) for (let j = -2; j <= 2; j++) {
  const p: [number, number] = [i * 0.42, j * 0.42]
  if (Math.hypot(...p) <= 0.96) SAMPLES.push(p)
}

const toLocal = (item: Item, x: number, y: number): [number, number] => {
  const a = (-item.rot * Math.PI) / 180
  const dx = x - item.x, dy = y - item.y
  return [dx * Math.cos(a) - dy * Math.sin(a), dx * Math.sin(a) + dy * Math.cos(a)]
}

/** Mặt nạ bit: những điểm mẫu của under bị over đè lên. */
export function coverMask(under: Item, over: Item): number {
  const u = KINDS[under.kind], o = KINDS[over.kind]
  const a = (under.rot * Math.PI) / 180
  let mask = 0
  SAMPLES.forEach(([px, py], bit) => {
    const lx = px * u.rx, ly = py * u.ry
    const wx = under.x + lx * Math.cos(a) - ly * Math.sin(a)
    const wy = under.y + lx * Math.sin(a) + ly * Math.cos(a)
    const [ox, oy] = toLocal(over, wx, wy)
    if ((ox / o.rx) ** 2 + (oy / o.ry) ** 2 <= 1) mask |= 1 << bit
  })
  return mask
}

const bits = (n: number) => { let c = 0; while (n) { n &= n - 1; c++ } return c }

type Covers = { by: number; mask: number }[][]
const cache = new WeakMap<Board, Covers>()

function coversOf(board: Board): Covers {
  let c = cache.get(board)
  if (!c) {
    c = board.items.map((under, i) => {
      const list: { by: number; mask: number }[] = []
      for (let j = i + 1; j < board.items.length; j++) {
        const mask = coverMask(under, board.items[j])
        if (mask) list.push({ by: j, mask })
      }
      return list
    })
    cache.set(board, c)
  }
  return c
}

/** Các món đang đè lên item đủ nhiều để chặn nó; rỗng nghĩa là nhấc được. */
export function blockers(board: Board, gone: ReadonlySet<number>, id: number): number[] {
  const live = coversOf(board)[id].filter((c) => !gone.has(c.by))
  const total = live.reduce((m, c) => m | c.mask, 0)
  return bits(total) / SAMPLES.length > BLOCK_RATIO ? live.map((c) => c.by) : []
}

export function freeItems(board: Board, gone: ReadonlySet<number>): number[] {
  return board.items.filter((i) => !gone.has(i.id) && !blockers(board, gone, i.id).length).map((i) => i.id)
}

/* ---------- luật chơi ---------- */

export function startGame(board: Board, orders: Order[], baskets: number): Game {
  return {
    board, gone: [], tray: [], store: [], rescues: 0,
    active: Array.from({ length: baskets }, (_, i) => orders[i] ?? null),
    queue: orders.slice(baskets),
    done: [], taps: 0, undoLeft: 1, status: 'playing',
  }
}

const kindOf = (g: Game, id: number) => g.board.items[id].kind
const slotFor = (g: Game, kind: Kind) => g.active.findIndex((o) => o?.kind === kind)

/** Giỏ đầy thì thay giỏ mới, rồi món trong khay tự nhảy vào nếu khớp. */
function settle(g: Game, log: Step[] = []): Game {
  const s: Game = { ...g, active: [...g.active], queue: [...g.queue], tray: [...g.tray], store: [...g.store], done: [...g.done] }
  for (let changed = true; changed;) {
    changed = false
    for (let i = 0; i < s.active.length; i++) {
      const o = s.active[i]
      if (o && o.got >= o.need) {
        s.done.push(o.kind)
        // tránh hai ngăn cùng loại một lúc nếu còn loại khác
        const other = s.queue.findIndex((q) => !s.active.some((a, j) => j !== i && a?.kind === q.kind))
        s.active[i] = s.queue.splice(Math.max(0, other), 1)[0] ?? null
        log.push({ type: 'done', slot: i, order: o }, { type: 'next', slot: i, order: s.active[i] })
        changed = true
      }
    }
    for (const id of [...s.tray, ...s.store]) {
      const slot = s.active.findIndex((o) => o && o.kind === kindOf(s, id) && o.got < o.need)
      if (slot < 0) continue
      const o = s.active[slot]!
      s.active[slot] = { ...o, got: o.got + 1 }
      log.push({ type: 'fill', slot, order: o.id, id, from: s.tray.includes(id) ? 'tray' : 'store' })
      s.tray = s.tray.filter((t) => t !== id)
      s.store = s.store.filter((t) => t !== id)
      changed = true
    }
  }
  return { ...s, status: statusOf(s) }
}

/** Chỉ bí khi khay đầy VÀ không còn món nào bỏ thẳng vào giỏ được. */
function statusOf(g: Game): Status {
  if (g.active.every((o) => !o)) return 'won'
  if (g.tray.length < TRAY_SIZE) return 'playing'
  return usefulItems(g).length ? 'playing' : 'stuck'
}

export function usefulItems(g: Game): number[] {
  return freeItems(g.board, new Set(g.gone)).filter((id) => slotFor(g, kindOf(g, id)) >= 0)
}

/** force: nam châm hút được cả món đang bị đè */
export function tap(g: Game, id: number, force = false): { game: Game; result: TapResult } {
  if (g.status !== 'playing' || g.gone.includes(id) || !g.board.items[id]) return { game: g, result: { type: 'ignored' } }
  const by = force ? [] : blockers(g.board, new Set(g.gone), id)
  if (by.length) return { game: g, result: { type: 'blocked', by } }

  const slot = slotFor(g, kindOf(g, id))
  const next = { ...g, gone: [...g.gone, id], taps: g.taps + 1 }
  if (slot >= 0) {
    const o = g.active[slot]!
    const active = [...g.active]
    active[slot] = { ...o, got: o.got + 1 }
    const then: Step[] = [], game = settle({ ...next, active }, then)
    return { game, result: { type: 'order', slot, completed: o.got + 1 === o.need, order: o.id, then } }
  }
  if (g.tray.length >= TRAY_SIZE) return { game: g, result: { type: 'full' } }
  return { game: settle({ ...next, tray: [...g.tray, id] }), result: { type: 'tray', index: g.tray.length } }
}

/** Nam châm: ba món cho thùng còn thiếu nhiều nhất, ưu tiên món bị vùi sâu vì đó là món khó tự lấy. */
export function magnetPicks(g: Game): number[] {
  const slots = g.active.filter((o): o is Order => !!o).sort((a, b) => b.need - b.got - (a.need - a.got))
  if (g.status !== 'playing' || !slots.length) return []
  const gone = new Set(g.gone), o = slots[0]
  return g.board.items.filter((i) => i.kind === o.kind && !gone.has(i.id)).map((i) => ({ id: i.id, n: blockers(g.board, gone, i.id).length })).sort((a, b) => b.n - a.n).slice(0, Math.min(3, o.need - o.got)).map((x) => x.id)
}

/** Rương mua bằng xu hay lấy từ túi: cất khay rồi hút thêm ba món, để đã trả thì thật sự thoát được. Quảng cáo chỉ cất khay. */
export function openChest(g: Game): Game {
  let s = stashTray(g)
  for (const id of magnetPicks(s)) s = tap(s, id, true).game
  return s
}

/** Trả món vừa bỏ vào khay về chỗ cũ. */
export function undo(g: Game): Game {
  const id = g.tray[g.tray.length - 1]
  if (!canUndo(g)) return g
  return { ...g, tray: g.tray.slice(0, -1), gone: g.gone.filter((x) => x !== id), undoLeft: g.undoLeft - 1, status: 'playing' }
}
export const canUndo = (g: Game) => g.undoLeft > 0 && g.status !== 'won' && g.tray.length > 0 && g.gone[g.gone.length - 1] === g.tray[g.tray.length - 1]

/** Cứu khi bí: cất cả khay vào tủ. Thêm ô khay chỉ cứu được khoảng 10% số lần thua ở màn khó nên không dùng. */
export function stashTray(g: Game): Game {
  const s = { ...g, store: [...g.store, ...g.tray], tray: [], rescues: g.rescues + 1 }
  return { ...s, status: statusOf(s) }
}

/** Món nên nhặt tiếp: khớp giỏ trước; nếu không có thì món đang đè lên món cần tìm. */
export function hint(g: Game): number | null {
  if (g.status !== 'playing') return null
  const useful = usefulItems(g)
  if (useful.length) {
    const left = (id: number) => { const o = g.active[slotFor(g, kindOf(g, id))]!; return o.need - o.got }
    return useful.reduce((a, b) => (left(b) < left(a) ? b : a))
  }
  const gone = new Set(g.gone)
  const free = freeItems(g.board, gone)
  const score = new Map(free.map((id) => [id, 0]))
  let best: number | null = null, bestCost = Infinity
  for (const it of g.board.items) {
    if (gone.has(it.id) || slotFor(g, it.kind) < 0) continue
    const by = blockers(g.board, gone, it.id)
    for (const b of by) if (score.has(b) && by.length < bestCost) { best = b; bestCost = by.length }
  }
  return best ?? free[free.length - 1]
}

/** Người chơi vội: món khớp thì nhặt, không thấy thì nhặt đại một món. Dùng để đo độ khó. */
export function casualPlay(g: Game, rand: () => number): Game {
  let s = g
  while (s.status === 'playing') {
    const useful = usefulItems(s)
    const pool = useful.length ? useful : freeItems(s.board, new Set(s.gone))
    s = tap(s, pool[Math.floor(rand() * pool.length)]).game
  }
  return s
}

/** Máy chơi theo gợi ý; dùng để kiểm tra một màn có qua được với khay 5 ô không. */
export function autoplay(g: Game): Game {
  let s = g
  while (s.status === 'playing') {
    const id = hint(s)
    const step = tap(s, id!)
    if (step.game === s) return { ...s, status: 'stuck' }
    s = step.game
  }
  return s
}
