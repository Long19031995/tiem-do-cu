import { autoplay, blockers, freeItems, startGame, type Board, type Game, type Item, type Order } from './game'
import { ALL_KINDS, KINDS, type Kind } from './kinds'
import { centre, fits, hiddenBy, outline, paintOrder, partsOf, solidOf, type Box, type Room, type Solid } from './room'

export interface Level { name: string; note: string; kinds: number; items: number; baskets: number; width: number; height: number
  /** 0–1: tỉ lệ ngăn kéo cố ý hỏi loại đang bị vùi thay vì loại đang lộ */
  bury: number
  /** phần đồ dồn thành đống, 0 đến 0.8; càng cao càng khó */
  pile: number
  /** các món cách nhau tối đa bao nhiêu trước khi thôi né nhau: 1 là vừa chạm, thấp hơn thì chồng nhiều hơn */
  loose: number
  room: Room }

const box = (u: number, v: number, w: number, d: number, h: number, look: Box['look'], more: Partial<Box> = {}): Box => ({ u, v, w, d, h, look, ...more })
const table = (u: number, v: number, w: number, d: number, h: number, look: Box['look']) => box(u, v, w, d, h, look, { legs: true })
/** ghế dài sát tường trái: lưng ghế rồi tới nệm */
const sofa = (v: number, d: number): Box[] => [box(0, v, 44, d, 158, 'cloth', { bare: true }), box(44, v, 112, d, 76, 'cloth')]
const teal = { wall: '#c3e3d8', wall2: '#a5cfc3' }, sand = { wall: '#fce6bb', wall2: '#f0d09b' }, rose = { wall: '#fad3c5', wall2: '#eeb8a9' }
const oak = { floor: '#dfb083', line: '#c69365' }, stone = { floor: '#d8d0d6', line: '#beb4bd' }

export const LEVELS: Level[] = [
  { name: 'Góc cửa sổ', note: 'Làm quen với ngăn kéo và khay', kinds: 4, items: 12, baskets: 2, width: 470, height: 640, bury: 0, pile: 0.1, loose: 0.95,
    room: { x0: 205, y0: 225, ...teal, ...oak, rug: '#b9a8d3', window: true, boxes: [box(0, 14, 96, 200, 128, 'wood'), table(170, 150, 170, 130, 84, 'pale')] } },
  { name: 'Quầy thu ngân', note: 'Đồ bắt đầu chồng lên nhau', kinds: 7, items: 30, baskets: 2, width: 640, height: 760, bury: 0.3, pile: 0.45, loose: 0.6,
    room: { x0: 290, y0: 240, ...sand, ...oak, rug: '#9cc7c2', window: false, boxes: [box(0, 24, 104, 280, 150, 'dark'), table(230, 180, 240, 150, 92, 'wood')] } },
  { name: 'Kệ sách cũ', note: 'Cần tính trước vài bước', kinds: 9, items: 44, baskets: 2, width: 700, height: 800, bury: 0.1, pile: 0.45, loose: 0.6,
    room: { x0: 330, y0: 250, ...rose, ...oak, rug: '#a5bfd6', window: true, boxes: [box(0, 12, 100, 140, 170, 'wood'), ...sofa(168, 200), table(250, 200, 220, 150, 88, 'dark')] } },
  { name: 'Bàn trà', note: 'Mở ngăn thứ ba', kinds: 11, items: 60, baskets: 3, width: 770, height: 850, bury: 0.28, pile: 0.45, loose: 0.6,
    room: { x0: 360, y0: 245, ...teal, ...stone, rug: '#e8baa4', window: true, boxes: [...sofa(20, 290), box(0, 326, 100, 76, 110, 'dark'), table(270, 180, 260, 170, 90, 'wood')] } },
  { name: 'Gác xép', note: 'Đồ bị vùi nhiều hơn', kinds: 12, items: 76, baskets: 3, width: 830, height: 890, bury: 0.08, pile: 0.45, loose: 0.6,
    room: { x0: 390, y0: 256, ...sand, ...oak, rug: '#bcb0da', window: true, boxes: [box(0, 12, 110, 170, 178, 'dark'), box(0, 214, 114, 215, 104, 'wood'), table(270, 150, 210, 160, 92, 'pale'), box(310, 420, 190, 100, 60, 'cloth')] } },
  { name: 'Kho sau nhà', note: 'Căn phòng chật nhất', kinds: 14, items: 84, baskets: 3, width: 890, height: 930, bury: 0.08, pile: 0.45, loose: 0.6,
    room: { x0: 420, y0: 250, ...rose, ...stone, rug: '#a9cbb8', window: false, boxes: [box(0, 16, 112, 420, 156, 'wood'), table(290, 140, 250, 170, 96, 'dark'), box(300, 420, 230, 130, 70, 'pale')] } },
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

/* ---------- cách bày đồ ---------- */

interface Spot { u: number; v: number; on: number }
interface Placed { x: number; y: number; kind: Kind }
const PAD = 16
/** phần đồ bày trên mặt tủ, bàn; phần nằm dưới gầm bàn; bán kính một đống */
const ON_TOP = 0.38, UNDER = 0.08, PILE_R = 95
/** đồ gỗ không dọn đi được, nên chỉ được che một món tối đa chừng này */
export const MAX_HIDDEN = 0.3
/** đồ đổ nghiêng được mà vẫn tự nhiên */
const TIPPY: Kind[] = ['doll', 'bell']
const FLIP: Kind[] = ['key', 'teapot', 'cup']

const gap = (p: { x: number; y: number }, all: { x: number; y: number }[]) => all.reduce((m, i) => Math.min(m, Math.hypot(i.x - p.x, i.y - p.y)), 1e9)
/** khoảng cách tính theo cỡ hai món: 1 là vừa chạm nhau, dưới 1 là chồng lên nhau */
const room4 = (p: Placed, all: Placed[]) => all.reduce((m, i) => {
  const a = KINDS[p.kind], b = KINDS[i.kind]
  return Math.min(m, Math.hypot((i.x - p.x) / (a.rx + b.rx), (i.y - p.y) / (a.ry + b.ry)))
}, 9)

export function tilt(kind: Kind, rand: () => number): number {
  if (TIPPY.includes(kind) && rand() < 0.14) return Math.round((rand() < 0.5 ? -1 : 1) * (74 + rand() * 14))
  return Math.round(rand() * 8 - 4)
}

function onTop(room: Room, rand: () => number): Spot {
  const tops = room.boxes.filter((b) => !b.bare)
  let r = rand() * tops.reduce((s, b) => s + b.w * b.d, 0)
  const b = tops.find((o) => (r -= o.w * o.d) <= 0) ?? tops[0]
  return { u: b.u + b.w * rand(), v: b.v + b.d * rand(), on: room.boxes.indexOf(b) }
}

function makeBoard(level: Level, kinds: Kind[], rand: () => number): Board {
  const { room, width, height } = level
  // mỗi loại ít nhất 3 món, phần còn lại chia ngẫu nhiên để số lượng mỗi ngăn khác nhau
  const rest = Array.from({ length: level.items - kinds.length * 3 }, () => kinds[Math.floor(rand() * kinds.length)])
  const bag = shuffle([...kinds, ...kinds, ...kinds, ...rest], rand)
  const items: Item[] = [], solids: Solid[] = []
  /** một điểm bất kỳ trên sàn, trong phần phòng nhìn thấy được */
  const anywhere = (): Spot => {
    const a = (rand() * width - room.x0) / Math.cos(Math.PI / 6), b = (rand() * (height - room.y0)) * 2
    return { u: (b + a) / 2, v: (b - a) / 2, on: -1 }
  }
  const see = (kind: Kind, p: Spot) => {
    const k = KINDS[kind], z = p.on < 0 ? 0 : room.boxes[p.on].h, solid = solidOf(k, p.u, p.v, z), [x, y] = centre(room, k, p.u, p.v, z)
    const ok = x - k.rx >= PAD && x + k.rx <= width - PAD && y + k.ry <= height - PAD && fits(room, solid, p.on) && hiddenBy(room, solid, x, y, k.rx, k.ry) <= MAX_HIDDEN
    return ok ? { x, y, z, solid, kind } : null
  }
  // tâm các đống đồ trên sàn: cách xa nhau để phòng có chỗ dày, chỗ thưa
  const piles: (Spot & { x: number; y: number })[] = []
  for (let n = 0; n < Math.max(2, Math.round(level.items / 12)); n++) {
    const c = Array.from({ length: 60 }, anywhere).flatMap((p) => { const s = see('hat', p); return s ? [{ ...p, x: s.x, y: s.y }] : [] })
    if (c.length) piles.push(c.reduce((m, p) => (gap(p, piles) > gap(m, piles) ? p : m)))
  }
  const desk = room.boxes.find((b) => b.legs)!
  for (const [n, kind] of bag.entries()) {
    // ba món đầu luôn nằm trên đồ gỗ, ba món sau luôn ở sàn, để phòng nào cũng có cả hai
    const roll = n < 3 ? 0 : n < 6 ? 1 : rand()
    const pile = piles[Math.floor(rand() * piles.length)]
    const place = roll < ON_TOP ? () => onTop(room, rand)
      : roll < ON_TOP + UNDER ? (): Spot => ({ u: desk.u + desk.w * rand(), v: desk.v + desk.d * rand(), on: -1 })
      : roll < ON_TOP + UNDER + level.pile ? (): Spot => { const a = rand() * Math.PI * 2, d = Math.sqrt(rand()) * PILE_R; return { u: pile.u + Math.cos(a) * d, v: pile.v + Math.sin(a) * d, on: -1 } }
      : anywhere
    let best = -1e9, pick: { p: Spot; s: NonNullable<ReturnType<typeof see>> } | null = null, tried = 0
    for (let t = 0; t < 400 && tried < 14; t++) {
      const p = (t < 200 ? place : anywhere)(), s = see(kind, p)
      if (!s) continue
      tried++
      // chồng thì chồng một phần chứ không trùm kín; cùng loại thì nằm tản ra để phải đi tìm
      const score = Math.min(room4(s, items), level.loose) * 100 + Math.min(gap(s, items.filter((i) => i.kind === kind)), 180) * 0.2
      if (score > best) { best = score; pick = { p, s } }
    }
    const { p, s } = pick!
    solids.push(s.solid)
    items.push({ id: items.length, kind, variant: Math.floor(rand() * 3), x: s.x, y: s.y, rot: tilt(kind, rand), spot: { u: p.u, v: p.v, z: s.z, on: p.on }, ...(FLIP.includes(kind) && rand() < 0.5 ? { flip: true } : {}) })
  }
  // đồ gỗ và đồ vật xếp chung một hàng từ xa đến gần: món sau bàn bị bàn che, món dưới gầm nằm sau mặt bàn
  const parts = room.boxes.flatMap((b, box) => partsOf(b).map((solid, part) => ({ box, part, solid })))
  const all = [...items.map((i, n) => ({ solid: solids[n], frame: [i.x - KINDS[i.kind].rx, i.y - KINDS[i.kind].ry, i.x + KINDS[i.kind].rx, i.y + KINDS[i.kind].ry] as [number, number, number, number] })),
    ...parts.map(({ solid }) => { const o = outline(room, solid), xs = o.map((p) => p[0]), ys = o.map((p) => p[1]); return { solid, frame: [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)] as [number, number, number, number] } })]
  const sorted: Item[] = [], wood: NonNullable<Board['wood']> = []
  for (const n of paintOrder(all)) {
    if (n < items.length) sorted.push({ ...items[n], id: sorted.length })
    else wood.push({ box: parts[n - items.length].box, part: parts[n - items.length].part, at: sorted.length })
  }
  return { items: sorted, width, height, wood }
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
