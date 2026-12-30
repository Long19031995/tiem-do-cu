import { autoplay, blockers, freeItems, startGame, type Board, type Game, type Item, type Order } from './game'
import { ALL_KINDS, type Kind } from './kinds'
import { canRest, type Box, type Room } from './room'

export interface Level { name: string; note: string; kinds: number; items: number; baskets: number; width: number; height: number
  /** 0–1: tỉ lệ ngăn kéo cố ý hỏi loại đang bị vùi thay vì loại đang lộ */
  bury: number
  room: Room }

const box = (u: number, v: number, w: number, d: number, h: number, look: Box['look']): Box => ({ u, v, w, d, h, look })
const teal = { wall: '#5d8f8a', wall2: '#4b7a77' }, sand = { wall: '#c9a779', wall2: '#b08e63' }, rose = { wall: '#b98479', wall2: '#a16f66' }
const oak = { floor: '#6b4c40', line: '#5a3e34' }, stone = { floor: '#59565c', line: '#4a474d' }

/** Độ xê dịch (px) khi xếp lớp đồ; 0 là đúng tuyệt đối theo phối cảnh. */
export const JITTER = 60

export const LEVELS: Level[] = [
  { name: 'Góc cửa sổ', note: 'Làm quen với ngăn kéo và khay', kinds: 5, items: 18, baskets: 2, width: 720, height: 840, bury: 0,
    room: { x0: 330, y0: 235, ...teal, ...oak, rug: '#7d6f86', window: true, boxes: [box(0, 40, 110, 300, 95, 'wood'), box(250, 210, 230, 150, 62, 'pale')] } },
  { name: 'Quầy thu ngân', note: 'Đồ bắt đầu chồng lên nhau', kinds: 7, items: 30, baskets: 2, width: 740, height: 880, bury: 0,
    room: { x0: 350, y0: 235, ...sand, ...oak, rug: '#5f7a78', window: false, boxes: [box(0, 60, 120, 380, 105, 'dark'), box(270, 250, 260, 140, 80, 'wood')] } },
  { name: 'Kệ sách cũ', note: 'Cần tính trước vài bước', kinds: 9, items: 42, baskets: 2, width: 780, height: 920, bury: 0,
    room: { x0: 370, y0: 235, ...rose, ...oak, rug: '#6c7f86', window: true, boxes: [box(0, 40, 120, 180, 120, 'wood'), box(0, 260, 130, 200, 70, 'cloth'), box(290, 260, 220, 190, 60, 'dark')] } },
  { name: 'Bàn trà', note: 'Mở ngăn thứ ba', kinds: 11, items: 56, baskets: 3, width: 860, height: 960, bury: 0.12,
    room: { x0: 400, y0: 240, ...teal, ...stone, rug: '#8a6d62', window: true, boxes: [box(0, 60, 130, 330, 85, 'cloth'), box(290, 250, 300, 220, 70, 'wood')] } },
  { name: 'Gác xép', note: 'Đồ bị vùi nhiều hơn', kinds: 12, items: 70, baskets: 3, width: 940, height: 990, bury: 0.13,
    room: { x0: 430, y0: 240, ...sand, ...oak, rug: '#6d6680', window: true, boxes: [box(0, 40, 130, 190, 130, 'dark'), box(0, 270, 130, 230, 80, 'wood'), box(300, 200, 180, 160, 85, 'pale'), box(330, 480, 220, 150, 60, 'cloth')] } },
  { name: 'Kho sau nhà', note: 'Căn phòng chật nhất', kinds: 14, items: 84, baskets: 3, width: 1000, height: 1030, bury: 0.04,
    room: { x0: 460, y0: 240, ...rose, ...stone, rug: '#5d6f6a', window: false, boxes: [box(0, 50, 130, 420, 110, 'wood'), box(300, 180, 230, 180, 90, 'dark'), box(290, 470, 260, 170, 65, 'pale')] } },
]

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
    let spot = { x: level.room.x0, y: level.height - 200 }, far = -1, tried = 0
    for (let t = 0; t < 40 && tried < 7; t++) {
      const x = Math.round(pad + rand() * (level.width - pad * 2))
      const y = Math.round(150 + rand() * (level.height - 150 - pad))
      if (!canRest(level.room, x, y + 24)) continue
      tried++
      const near = items.slice(-Math.ceil(level.items / 2)).reduce((m, i) => Math.min(m, Math.hypot(i.x - x, i.y - y)), 1e9)
      if (near > far) { far = near; spot = { x, y } }
    }
    items.push({ id: items.length, kind, variant: Math.floor(rand() * 3), ...spot, rot: Math.round(rand() * 44 - 22) })
  }
  // lớp trên dưới theo phối cảnh: món ở gần người xem nằm trên; xê dịch một chút để đống đồ vẫn lộn xộn
  const depth = new Map(items.map((i) => [i, i.y + (rand() - 0.5) * JITTER]))
  items.sort((a, b) => depth.get(a)! - depth.get(b)!).forEach((i, n) => { i.id = n })
  return { items, width: level.width, height: level.height }
}

/** Độ xê dịch (px) khi xếp lớp; 0 là đúng tuyệt đối theo phối cảnh. */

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
