import { autoplay, blockers, freeItems, startGame, type Board, type Game, type Item, type Order } from './game'
import { KINDS, type Kind } from './kinds'
import { centre, fits, hiddenBy, outline, paintOrder, partsOf, solidOf, type Box, type Room, type Solid } from './room'

export interface Level { name: string; note: string; kinds: number; items: number; baskets: number; width: number; height: number
  /** 0–1: tỉ lệ ngăn kéo cố ý hỏi loại đang bị vùi thay vì loại đang lộ */
  bury: number
  /** phần đồ dồn thành đống, 0 đến 0.8; càng cao càng khó */
  pile: number
  /** các món cách nhau tối đa bao nhiêu trước khi thôi né nhau: 1 là vừa chạm, thấp hơn thì chồng nhiều hơn */
  loose: number
  /** phần đồ nằm trên đồ gỗ */
  top: number
  /** những loại hợp với căn phòng */
  pool: Kind[]
  room: Room }

const box = (u: number, v: number, w: number, d: number, h: number, more: Partial<Box> = {}): Box => ({ u, v, w, d, h, ...more })
const table = (u: number, v: number, w: number, d: number, h: number) => box(u, v, w, d, h, { legs: true })
const W = 756, H = 1190

/** Ba màn, ba bố cục: bếp có quầy dài và bàn cao chui được xuống gầm; phòng khách quây quanh sofa; phòng ngủ bị chiếc giường lớn chắn giữa. */
export const LEVELS: Level[] = [
  { name: 'Căn bếp', note: 'Quầy dài, gầm bàn giấu được đồ', kinds: 5, items: 18, baskets: 2, width: W, height: H, bury: 0, pile: 0.15, loose: 0.95, top: 0.55,
    pool: ['pot', 'kettle', 'toaster', 'bread', 'pumpkin', 'banana', 'eggs', 'cheese', 'teapot', 'melon'],
    room: { x0: 250, y0: 600, art: 'bep', wall: '#ffe7c0', floor: '#fbdcbd', boxes: [
      box(0, 140, 105, 120, 235), box(20, 0, 140, 105, 130), box(160, 0, 120, 105, 130), box(280, 0, 160, 105, 130), box(300, 0, 220, 42, 262, { z: 248 }),
      table(215, 265, 280, 150, 112), table(395, 480, 88, 88, 72), box(585, 215, 112, 112, 72)] } },
  { name: 'Phòng khách', note: 'Đồ vương trên sofa, bàn trà, kệ', kinds: 7, items: 30, baskets: 2, width: W, height: H, bury: 0.05, pile: 0.4, loose: 0.75, top: 0.5,
    pool: ['cactus', 'radio', 'camera', 'lamp', 'guitar', 'yarn', 'gift', 'globe', 'tulip', 'books', 'hat', 'phones', 'sweater', 'pineapple'],
    room: { x0: 378, y0: 632, art: 'khach', wall: '#c8e8d8', floor: '#e5986a', boxes: [
      box(8, 165, 52, 180, 170, { bare: true }), box(8, 125, 142, 40, 105, { bare: true }), box(8, 345, 142, 52, 105, { bare: true }), box(60, 165, 90, 180, 66),
      box(170, 8, 232, 74, 90), table(259, 234, 156, 156, 80)] } },
  { name: 'Phòng ngủ', note: 'Giường lớn đầy đồ, nhiều món đè nhau', kinds: 12, items: 46, baskets: 3, width: W, height: H, bury: 0.1, pile: 0.4, loose: 0.65, top: 0.5,
    pool: ['bear', 'clock', 'pillow', 'slipper', 'bag', 'dryer', 'duck', 'jewel', 'blanket', 'frog', 'boots', 'hamper', 'sweater', 'hat', 'books', 'phones'],
    room: { x0: 520, y0: 600, art: 'ngu', wall: '#e3d6ee', floor: '#e6aa78', boxes: [
      box(0, 56, 92, 92, 108), box(0, 168, 26, 236, 185, { bare: true }), box(26, 172, 320, 228, 96), box(110, 0, 150, 84, 165),
      table(110, 475, 250, 104, 74), box(405, 360, 112, 112, 62)] } },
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
const PAD = 8
/** phần đồ nằm dưới gầm bàn, gầm gác; bán kính một đống */
const UNDER = 0.1, PILE_R = 120
/** đồ gỗ không dọn đi được, nên chỉ được che một món tối đa chừng này */
export const MAX_HIDDEN = 0.3

const gap = (p: { x: number; y: number }, all: { x: number; y: number }[]) => all.reduce((m, i) => Math.min(m, Math.hypot(i.x - p.x, i.y - p.y)), 1e9)
/** khoảng cách tính theo cỡ hai món: 1 là vừa chạm nhau, dưới 1 là chồng lên nhau */
const room4 = (p: Placed, all: Placed[]) => all.reduce((m, i) => {
  const a = KINDS[p.kind], b = KINDS[i.kind]
  return Math.min(m, Math.hypot((i.x - p.x) / (a.rx + b.rx), (i.y - p.y) / (a.ry + b.ry)))
}, 9)

/** mặt hẹp như tầng tủ, bậc thang vẫn phải có đồ chứ không chỉ mặt bàn to */
const weight = (b: Box) => b.w * b.d + 5000
function onTop(room: Room, rand: () => number): Spot {
  const tops = room.boxes.filter((b) => !b.bare)
  let r = rand() * tops.reduce((s, b) => s + weight(b), 0)
  const b = tops.find((o) => (r -= weight(o)) <= 0) ?? tops[0]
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
    const c = Array.from({ length: 60 }, anywhere).flatMap((p) => { const s = see('gift', p); return s ? [{ ...p, x: s.x, y: s.y }] : [] })
    if (c.length) piles.push(c.reduce((m, p) => (gap(p, piles) > gap(m, piles) ? p : m)))
  }
  const ON_TOP = level.top, desks = room.boxes.filter((b) => b.legs)
  for (const [n, kind] of bag.entries()) {
    // ba món đầu luôn nằm trên đồ gỗ, ba món sau luôn ở sàn, để phòng nào cũng có cả hai
    const roll = n < 3 ? 0 : n < 6 ? 1 : rand()
    const pile = piles[Math.floor(rand() * piles.length)]
    const place = roll < ON_TOP ? () => onTop(room, rand)
      : roll < ON_TOP + UNDER ? (): Spot => { const desk = desks[Math.floor(rand() * desks.length)]; return { u: desk.u + desk.w * rand(), v: desk.v + desk.d * rand(), on: -1 } }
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
    items.push({ id: items.length, kind, variant: 0, x: s.x, y: s.y, rot: 0, spot: { u: p.u, v: p.v, z: s.z, on: p.on }, ...(rand() < 0.5 ? { flip: true } : {}) })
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
    const kinds = shuffle(level.pool, rand).slice(0, level.kinds)
    const board = makeBoard(level, kinds, rand)
    const game = startGame(board, makeOrders(board, level, rand), level.baskets)
    if (autoplay(game).status === 'won') return game
  }
  throw new Error(`Không tạo được màn ${index + 1} với seed ${seed}`)
}

export const exposedCount = (g: Game) => freeItems(g.board, new Set(g.gone)).length
