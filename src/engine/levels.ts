import { autoplay, blockers, freeItems, startGame, type Board, type Game, type Item, type Order } from './game'
import { ALL_KINDS, KINDS, type Kind } from './kinds'
import { canStand, FOOT, project, surfaceAt, type Box, type Room } from './room'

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

/** Độ xê dịch (px) khi xếp lớp đồ; 0 là đúng tuyệt đối theo phối cảnh. */
export const JITTER = 36

export const LEVELS: Level[] = [
  { name: 'Góc cửa sổ', note: 'Làm quen với ngăn kéo và khay', kinds: 4, items: 12, baskets: 2, width: 580, height: 800, bury: 0, pile: 0.1, loose: 0.95,
    room: { x0: 255, y0: 262, ...teal, ...oak, rug: '#b9a8d3', window: true, boxes: [box(0, 16, 112, 240, 138, 'wood'), table(196, 176, 180, 150, 92, 'pale')] } },
  { name: 'Quầy thu ngân', note: 'Đồ bắt đầu chồng lên nhau', kinds: 7, items: 28, baskets: 2, width: 820, height: 900, bury: 0, pile: 0.35, loose: 0.88,
    room: { x0: 370, y0: 268, ...sand, ...oak, rug: '#9cc7c2', window: false, boxes: [box(0, 30, 136, 330, 160, 'dark'), table(280, 220, 280, 180, 108, 'wood')] } },
  { name: 'Kệ sách cũ', note: 'Cần tính trước vài bước', kinds: 9, items: 40, baskets: 2, width: 900, height: 940, bury: 0, pile: 0.35, loose: 0.86,
    room: { x0: 420, y0: 272, ...rose, ...oak, rug: '#a5bfd6', window: true, boxes: [box(0, 14, 118, 170, 182, 'wood'), ...sofa(214, 250), table(300, 230, 250, 190, 100, 'dark')] } },
  { name: 'Bàn trà', note: 'Mở ngăn thứ ba', kinds: 11, items: 52, baskets: 3, width: 1000, height: 980, bury: 0, pile: 0.4, loose: 0.86,
    room: { x0: 460, y0: 272, ...teal, ...stone, rug: '#e8baa4', window: true, boxes: [...sofa(24, 330), box(0, 400, 126, 116, 124, 'dark'), table(310, 200, 320, 220, 104, 'wood')] } },
  { name: 'Gác xép', note: 'Đồ bị vùi nhiều hơn', kinds: 12, items: 66, baskets: 3, width: 1080, height: 1010, bury: 0, pile: 0.4, loose: 0.86,
    room: { x0: 500, y0: 276, ...sand, ...oak, rug: '#bcb0da', window: true, boxes: [box(0, 14, 128, 210, 186, 'dark'), box(0, 262, 134, 250, 112, 'wood'), table(300, 180, 240, 190, 106, 'pale'), box(350, 480, 240, 130, 70, 'cloth')] } },
  { name: 'Kho sau nhà', note: 'Căn phòng chật nhất', kinds: 14, items: 80, baskets: 3, width: 1160, height: 1050, bury: 0, pile: 0.4, loose: 0.86,
    room: { x0: 540, y0: 276, ...rose, ...stone, rug: '#a9cbb8', window: false, boxes: [box(0, 20, 136, 440, 164, 'wood'), table(310, 150, 290, 200, 112, 'dark'), box(320, 470, 280, 170, 84, 'pale')] } },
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

interface Spot { x: number; y: number }
interface Placed extends Spot { kind: Kind }
const PAD = 34
/** phần đồ bày trên mặt tủ, bàn; bán kính một đống */
const ON_TOP = 0.3, PILE_R = 190
/** đồ đổ nghiêng được mà vẫn tự nhiên */
const TIPPY: Kind[] = ['doll', 'bell']
const FLIP: Kind[] = ['key', 'teapot', 'cup']

const foot = (k: Kind) => KINDS[k].ry * FOOT
const gap = (p: Spot, all: Spot[]) => all.reduce((m, i) => Math.min(m, Math.hypot(i.x - p.x, i.y - p.y)), 1e9)
/** khoảng cách tính theo cỡ hai món: 1 là vừa chạm nhau, dưới 1 là chồng lên nhau */
const room4 = (p: Placed, all: Placed[]) => all.reduce((m, i) => {
  const a = KINDS[p.kind], b = KINDS[i.kind]
  return Math.min(m, Math.hypot((i.x - p.x) / (a.rx + b.rx), (i.y - p.y) / (a.ry + b.ry)))
}, 9)

export function tilt(kind: Kind, rand: () => number): number {
  if (TIPPY.includes(kind) && rand() < 0.14) return Math.round((rand() < 0.5 ? -1 : 1) * (74 + rand() * 14))
  return Math.round(rand() * 8 - 4)
}

function onTop(room: Room, kind: Kind, rand: () => number): Spot {
  const tops = room.boxes.filter((b) => !b.bare)
  let r = rand() * tops.reduce((s, b) => s + b.w * b.d, 0)
  const b = tops.find((o) => (r -= o.w * o.d) <= 0) ?? tops[0]
  const [x, y] = project(room, b.u + b.w * (0.1 + rand() * 0.85), b.v + b.d * (0.05 + rand() * 0.9), b.h)
  return { x, y: y - foot(kind) }
}

function makeBoard(level: Level, kinds: Kind[], rand: () => number): Board {
  // mỗi loại ít nhất 3 món, phần còn lại chia ngẫu nhiên để số lượng mỗi ngăn khác nhau
  const rest = Array.from({ length: level.items - kinds.length * 3 }, () => kinds[Math.floor(rand() * kinds.length)])
  const bag = shuffle([...kinds, ...kinds, ...kinds, ...rest], rand)
  const items: Item[] = []
  const free = (k: Kind, p: Spot) => p.x >= PAD + KINDS[k].rx * 0.6 && p.x <= level.width - PAD - KINDS[k].rx * 0.6 && p.y + KINDS[k].ry <= level.height - 14 && canStand(level.room, p.x, p.y, KINDS[k].rx, KINDS[k].ry)
  const anywhere = (): Spot => ({ x: PAD + rand() * (level.width - PAD * 2), y: 150 + rand() * (level.height - 180) })
  // tâm các đống đồ trên sàn: cách xa nhau để phòng có chỗ dày, chỗ thưa
  const piles: Spot[] = []
  for (let n = 0; n < Math.max(2, Math.round(level.items / 14)); n++) {
    const c = Array.from({ length: 40 }, anywhere).filter((p) => surfaceAt(level.room, p.x, p.y) === -1)
    piles.push(c.reduce((m, p) => (gap(p, piles) > gap(m, piles) ? p : m), c[0] ?? { x: level.room.x0, y: level.height - 200 }))
  }
  for (const kind of bag) {
    const roll = rand()
    const pile = piles[Math.floor(rand() * piles.length)]
    const place = roll < ON_TOP ? () => onTop(level.room, kind, rand)
      : roll < ON_TOP + level.pile ? () => { const a = rand() * Math.PI * 2, d = Math.sqrt(rand()) * PILE_R; return { x: pile.x + Math.cos(a) * d, y: pile.y + Math.sin(a) * d * 0.6 } }
      : anywhere
    let spot: Spot | null = null, best = -1e9, tried = 0
    for (let t = 0; t < 260 && tried < 16; t++) {
      const p = (t < 160 ? place : anywhere)(), q = { x: Math.round(p.x), y: Math.round(p.y), kind }
      if (!free(kind, q)) continue
      tried++
      // chồng thì chồng một phần chứ không trùm kín; cùng loại thì nằm tản ra để phải đi tìm
      const score = Math.min(room4(q, items), level.loose) * 100 + Math.min(gap(q, items.filter((i) => i.kind === kind)), 220) * 0.2
      if (score > best) { best = score; spot = { x: q.x, y: q.y } }
    }
    spot ??= { x: Math.round(level.room.x0), y: level.height - 90 }
    items.push({ id: items.length, kind, variant: Math.floor(rand() * 3), ...spot, rot: tilt(kind, rand), ...(FLIP.includes(kind) && rand() < 0.5 ? { flip: true } : {}) })
  }
  // lớp trên dưới theo phối cảnh: chân món nào gần người xem hơn thì món đó nằm trên; món nhỏ hay nằm trên món to
  const depth = new Map(items.map((i) => [i, i.y + foot(i.kind) + (rand() - 0.5) * JITTER - (KINDS[i.kind].rx * KINDS[i.kind].ry - 1800) / 60]))
  items.sort((a, b) => depth.get(a)! - depth.get(b)!).forEach((i, n) => { i.id = n })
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
