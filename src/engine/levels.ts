import { autoplay, blockers, freeItems, startGame, type Board, type Game, type Item, type Order } from './game'
import { ALL_KINDS, type Kind } from './kinds'

export interface Level { name: string; note: string; kinds: number; items: number; baskets: number; width: number; height: number
  /** 0–1: tỉ lệ ngăn kéo cố ý hỏi loại đang bị vùi thay vì loại đang lộ */
  bury: number }

export const LEVELS: Level[] = [
  { name: 'Góc cửa sổ', note: 'Làm quen với ngăn kéo và khay', kinds: 5, items: 18, baskets: 2, width: 720, height: 760, bury: 0 },
  { name: 'Quầy thu ngân', note: 'Đồ bắt đầu chồng lên nhau', kinds: 7, items: 30, baskets: 2, width: 740, height: 860, bury: 0 },
  { name: 'Kệ sách cũ', note: 'Cần tính trước vài bước', kinds: 9, items: 42, baskets: 2, width: 760, height: 940, bury: 0 },
  { name: 'Bàn trà', note: 'Mở ngăn thứ ba', kinds: 11, items: 56, baskets: 3, width: 840, height: 960, bury: 0.12 },
  { name: 'Gác xép', note: 'Đồ bị vùi nhiều hơn', kinds: 12, items: 70, baskets: 3, width: 920, height: 980, bury: 0.13 },
  { name: 'Kho sau nhà', note: 'Căn phòng chật nhất', kinds: 14, items: 84, baskets: 3, width: 1000, height: 1000, bury: 0.08 },
]
/** Phần tường và kệ phía trên, không đặt đồ. */
export const WALL = 250

export function rng(seed: number) {
  let a = seed >>> 0
  return () => {
    a = (a + 0x6d2b79f5) >>> 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

const shuffle = <T,>(list: T[], rand: () => number) => {
  const a = [...list]
  for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rand() * (i + 1)); [a[i], a[j]] = [a[j], a[i]] }
  return a
}

/** Chia tổng số món thành các giỏ 3–5 món. */
export function splitOrders(total: number, rand: () => number): number[] {
  const out: number[] = []
  let left = total
  while (left > 5) {
    const n = Math.min(3 + Math.floor(rand() * 3), left - 3)
    out.push(n); left -= n
  }
  out.push(left)
  return out
}

function makeBoard(level: Level, kinds: Kind[], rand: () => number): Board {
  // mỗi loại ít nhất 3 món, phần còn lại chia ngẫu nhiên để số lượng mỗi ngăn khác nhau
  const rest = Array.from({ length: level.items - kinds.length * 3 }, () => kinds[Math.floor(rand() * kinds.length)])
  const bag = shuffle([...kinds, ...kinds, ...kinds, ...rest], rand)
  const pad = 62
  const items: Item[] = []
  for (const kind of bag) {
    // chọn chỗ thưa nhất trong vài chỗ thử, để đồ trải đều mà vẫn chồng tự nhiên
    let spot = { x: 0, y: 0 }, far = -1
    for (let t = 0; t < 7; t++) {
      const x = pad + rand() * (level.width - pad * 2)
      const y = WALL + pad + rand() * (level.height - WALL - pad * 2)
      const near = items.slice(-Math.ceil(level.items / 2)).reduce((m, i) => Math.min(m, Math.hypot(i.x - x, i.y - y)), 1e9)
      if (near > far) { far = near; spot = { x, y } }
    }
    items.push({ id: items.length, kind, variant: Math.floor(rand() * 3), x: Math.round(spot.x), y: Math.round(spot.y), rot: Math.round(rand() * 44 - 22) })
  }
  return { items, width: level.width, height: level.height }
}

/** Xếp thứ tự giỏ bằng cách dọn thử căn phòng, ưu tiên loại đang lộ ra. */
function makeOrders(board: Board, level: Level, rand: () => number): Order[] {
  const totals = new Map<Kind, number>()
  board.items.forEach((i) => totals.set(i.kind, (totals.get(i.kind) ?? 0) + 1))
  const pool = [...totals].flatMap(([kind, n]) => splitOrders(n, rand).map((need) => ({ kind, need })))
  const gone = new Set<number>()
  const out: Order[] = []
  while (pool.length) {
    const recent = out.slice(-(level.baskets - 1)).map((o) => o.kind)
    const cost = (p: { kind: Kind; need: number }) => {
      const live = board.items.filter((i) => i.kind === p.kind && !gone.has(i.id))
      const c = live.map((i) => blockers(board, gone, i.id).length).sort((a, b) => a - b).slice(0, p.need)
      return c.reduce((a, b) => a + b, 0) + (recent.includes(p.kind) ? 50 : 0) + rand() * 3
    }
    const ranked = pool.map((p) => ({ p, c: cost(p) })).sort((a, b) => a.c - b.c)
    const fresh = ranked.filter((r) => r.c < 50)
    const pick = (rand() < level.bury && fresh.length ? fresh[fresh.length - 1] : ranked[0]).p
    pool.splice(pool.indexOf(pick), 1)
    for (let k = 0; k < pick.need; k++) {
      const live = board.items.filter((i) => i.kind === pick.kind && !gone.has(i.id))
      const best = live.reduce((a, b) => (blockers(board, gone, b.id).length < blockers(board, gone, a.id).length ? b : a))
      gone.add(best.id)
    }
    out.push({ id: out.length, kind: pick.kind, need: pick.need, got: 0 })
  }
  return out
}

/** Tạo màn từ seed; bỏ qua những cách xếp mà máy chơi không qua được với khay 5 ô. */
export function createLevel(index: number, seed: number): Game {
  const level = LEVELS[index]
  for (let n = 0; n < 400; n++) {
    const rand = rng(seed * 1009 + n * 7919 + index)
    const kinds = shuffle(ALL_KINDS, rand).slice(0, level.kinds)
    const board = makeBoard(level, kinds, rand)
    const game = startGame(board, makeOrders(board, level, rand), level.baskets)
    if (autoplay(game).status === 'won') return game
  }
  throw new Error(`Không tạo được màn ${index + 1} với seed ${seed}`)
}

export const exposedCount = (g: Game) => freeItems(g.board, new Set(g.gone)).length
