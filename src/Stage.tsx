import { Fragment, memo, useCallback, useEffect, useImperativeHandle, useLayoutEffect, useMemo, useRef, useState, type CSSProperties, type Ref } from 'react'
import { Camera, type View } from './engine/camera'
import { KINDS, touches } from './engine/kinds'
import { partsOf, silhouette, type Room } from './engine/room'
import { freeItems, type Board, type Game, type Item } from './engine/game'
import { ROOMS, SPRITES } from './art'
import { soft, wobble } from './fx'
import { start, stop, type System } from './loop'

export interface StageApi {
  focus(id: number): void; overview(): void; back(): void; sees(id: number): boolean; rect(id: number): DOMRect | undefined
  /** tâm món đồ trên màn hình, tính từ camera nên không phải đo lại trang */
  spot(id: number): { x: number; y: number }
  /** giữa phần phòng không bị ngăn kéo che */
  middle(): { x: number; y: number }
  /** đồ xung quanh giật mình khi một món bị nhấc đi */
  nudge(id: number): void
  /** cả phòng nảy nhẹ khi xong một ngăn */
  punch(): void
}

const Piece = memo(({ item, state }: { item: Item; state: string }) => {
  const k = KINDS[item.kind]
  return <g data-id={item.id} className={`piece ${state}`} transform={`translate(${item.x} ${item.y})`} style={{ '--n': Math.round(item.y * 0.42) } as CSSProperties}>
    <ellipse className="ground" cx={k.rx * 0.05} cy={k.flat ? k.ry * 0.62 : k.ry * 0.86} rx={k.rx * (k.flat ? 1.02 : 0.92)} ry={k.rx * 0.36} fill="url(#bong)" />
    <g className="body"><image href={SPRITES[item.kind]} x={-k.rx} y={-k.ry} width={k.w} height={k.h} transform={item.flip ? 'scale(-1 1)' : undefined} /></g>
  </g>
})

/** Hình phòng được nối thêm tường phía trên chừng này, để sau thanh trên luôn là tường chứ không hở nền. */
const SKY = 520
/** Phần tường trên cùng của phòng được phép nằm khuất sau thùng và khay. */
const CUT = 250
const MAX_ZOOM = 2.6

/** Đồ gỗ cần vẽ lại đè lên đồ vật: chỉ những khối thật sự có món nằm phía sau. Mỗi khối là một mảnh cắt từ chính hình căn phòng. */
function covers(board: Board, room: Room) {
  return (board.wood ?? []).flatMap((w) => {
    const pts = silhouette(room, room.boxes[w.box], partsOf(room.boxes[w.box])[w.part]), xs = pts.map((p) => p[0]), ys = pts.map((p) => p[1])
    const [x0, x1, y0, y1] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)]
    const behind = board.items.slice(0, w.at).some((i) => { const k = KINDS[i.kind]; return i.x + k.rx > x0 && i.x - k.rx < x1 && i.y + k.ry > y0 && i.y - k.ry < y1 })
    return behind ? [{ at: w.at, id: `go${w.box}-${w.part}`, d: pts.map((p) => p.map((n) => n.toFixed(1)).join(',')).join(' ') }] : []
  })
}

export function Stage({ game, glow, shake, blockers, arrive, onTap, onView, onMove, api, room, top }: {
  game: Game; glow: number | null; shake: number | null; blockers: number[]; room: Room
  /** món đang bay từ khay về chỗ cũ, chưa hiện vội */
  arrive: number | null
  /** chiều cao phần ngăn kéo và khay đang nổi trên phòng */
  top: number
  onTap(id: number): void; onView(full: boolean): void; onMove(how: 'pan' | 'pinch'): void; api: Ref<StageApi>
}) {
  const el = useRef<HTMLDivElement>(null), world = useRef<HTMLDivElement>(null)
  const [enter, setEnter] = useState(true)
  const before = useRef<View | null>(null)
  const { width: W, height: H, items } = game.board

  /* ---------- camera: tính trong engine/camera, vẽ thẳng vào style nên không phải dựng lại trang mỗi khung hình ---------- */
  const cam = useRef<Camera>(null as never), box = useRef({ left: 0, top: 0, w: 1, h: 1 })
  const frame = () => ({ w: box.current.w, h: box.current.h, top, W, H, cut: CUT, max: MAX_ZOOM })
  cam.current ??= new Camera(frame())
  const paint = (v = cam.current.view) => { world.current!.style.transform = `translate(${v.x}px,${v.y}px) scale(${v.k})` }
  const rest = () => { world.current?.classList.remove('moving'); onView(cam.current.view.k <= cam.current.fit * 1.05) }
  const drive = useRef<System>(null as never), past = useRef<View>(cam.current.view)
  drive.current ??= {
    step: (dt) => { past.current = cam.current.view; cam.current.step(soft() ? 1e4 : dt) },
    // vẽ xen giữa hai bước tính, nên màn 90 hay 144 hình/giây cũng mượt
    draw: (q) => {
      const a = past.current, b = cam.current.view
      if (!cam.current.moving) { stop(drive.current); past.current = b; paint(); rest(); return }
      paint({ x: a.x + (b.x - a.x) * q, y: a.y + (b.y - a.y) * q, k: a.k + (b.k - a.k) * q })
    },
  }
  const run = useCallback(() => { world.current!.classList.add('moving'); past.current = cam.current.view; start(drive.current) }, [])
  const fly = (v: View, ms?: number) => { cam.current.flyTo(v, false, ms); run() }
  /** thấy cả phòng; máy thấp thì tiến gần hơn một chút cho dễ bấm */
  const home = (full: boolean): View => { const k = full ? cam.current.fit : Math.max(cam.current.fit, Math.min((box.current.h - top) / (H - CUT - 90), (box.current.w / W) * 1.18)); return { k, x: (box.current.w - W * k) / 2, y: box.current.h - H * k } }
  const measure = () => { const r = el.current!.getBoundingClientRect(); box.current = { left: r.left, top: r.top, w: r.width, h: r.height }; cam.current.resize(frame()) }

  // vào màn: thấy cả phòng, đồ rơi xuống chỗ, rồi camera tiến lại gần
  const shown = useRef<unknown>(null)
  useLayoutEffect(() => {
    measure()
    if (top === 0 && !matchMedia('(max-height:520px) and (min-width:561px)').matches) return // chưa đo xong ngăn kéo
    if (shown.current === game.board) { paint(); return }
    shown.current = game.board; before.current = null
    cam.current.jump(home(true)); paint(); setEnter(true)
    const t = setTimeout(() => { if (!pts.current.size && !cam.current.moving) fly(home(false), 900) }, soft() ? 0 : 980)
    const u = setTimeout(() => setEnter(false), 1100)
    timers.current = [t, u]
  }, [game.board, top])
  const timers = useRef<number[]>([])
  useEffect(() => () => { stop(drive.current); timers.current.forEach(clearTimeout) }, [])

  const latest = useRef({ measure }); latest.current = { measure }
  useEffect(() => {
    const s = el.current!, ro = new ResizeObserver(() => { latest.current.measure(); past.current = cam.current.view; paint() })
    ro.observe(s)
    const wheel = (e: WheelEvent) => {
      e.preventDefault(); before.current = null
      cam.current.wheel(e.clientX - box.current.left, e.clientY - box.current.top, Math.exp(-Math.max(-160, Math.min(160, e.deltaY)) * (e.ctrlKey ? 0.008 : 0.002)))
      run(); moved.current('pinch')
    }
    s.addEventListener('wheel', wheel, { passive: false })
    // chạm trong phòng chỉ dùng pointer; chặn cú click giả theo sau để nó không rơi trúng nút vừa hiện ra
    const quiet = (e: TouchEvent) => { if (e.cancelable) e.preventDefault() }
    s.addEventListener('touchend', quiet, { passive: false })
    return () => { ro.disconnect(); s.removeEventListener('wheel', wheel); s.removeEventListener('touchend', quiet) }
  }, [run])
  const moved = useRef(onMove); moved.current = onMove

  const spot = (id: number) => { const v = cam.current.view, it = items[id]; return { x: box.current.left + v.x + it.x * v.k, y: box.current.top + v.y + it.y * v.k } }
  useImperativeHandle(api, () => ({
    focus: (id) => {
      before.current ??= cam.current.view
      const { w, h } = box.current, it = items[id], k = Math.max(cam.current.view.k, 0.8)
      fly({ k, x: w / 2 - it.x * k, y: (h + top) / 2 - it.y * k })
    },
    // nhặt xong món được gợi ý thì trả khung hình về chỗ người chơi đang xem
    back: () => { const v = before.current; before.current = null; if (v) fly(v) },
    overview: () => { before.current = null; fly(home(true)) },
    // món nằm khuất ngoài màn hình hoặc sau ngăn kéo thì mới cần đưa khung hình tới
    sees: (id) => { const p = spot(id), x = p.x - box.current.left, y = p.y - box.current.top; return x > 24 && x < box.current.w - 24 && y > top + 10 && y < box.current.h - 20 },
    rect: (id) => { const p = spot(id), k = KINDS[items[id].kind], v = cam.current.view.k; return new DOMRect(p.x - k.rx * v, p.y - k.ry * v, k.w * v, k.h * v) },
    spot,
    nudge: (id) => {
      const a = items[id]
      items.map((b) => ({ b, d: Math.hypot(b.x - a.x, b.y - a.y) })).filter(({ b, d }) => b.id !== id && d < 150).sort((p, q) => p.d - q.d).slice(0, 9).forEach(({ b, d }) => {
        const s = 1 - d / 165, dx = ((b.x - a.x) / (d || 1)) * 12 * s
        wobble(el.current!.querySelector(`[data-id="${b.id}"] .body`), [{ transform: 'none' }, { transform: `translate(${dx}px,${-20 * s}px) rotate(${dx * 0.9}deg)`, offset: 0.3 }, { transform: `translate(0,0) scale(${1 + 0.1 * s},${1 - 0.12 * s})`, offset: 0.62 }, { transform: `translate(0,${-5 * s}px)`, offset: 0.8 }, { transform: 'none' }], 430, d * 0.8)
      })
    },
    punch: () => { if (!soft()) wobble(el.current, [{ transform: 'none' }, { transform: 'scale(1.022)', offset: 0.25 }, { transform: 'scale(.995)', offset: 0.6 }, { transform: 'none' }], 340) },
    middle: () => ({ x: box.current.left + box.current.w / 2, y: box.current.top + (box.current.h + top) / 2 }),
  }), [items, top, W, H, room])

  /** Món trên cùng ngay dưới ngón tay. Chạm hụt sát mép thì tính cho món gần nhất. */
  const under = (x: number, y: number) => {
    const v = cam.current.view, gone = new Set(game.gone), wx = (x - box.current.left - v.x) / v.k, wy = (y - box.current.top - v.y) / v.k
    const at = (px: number, py: number) => { for (let i = items.length - 1; i >= 0; i--) { const it = items[i]; if (!gone.has(i) && touches(it.kind, px - it.x, py - it.y, it.flip)) return i } return null }
    let hit = at(wx, wy)
    for (const r of [7, 14]) for (let a = 0; a < 8 && hit === null; a++) hit = at(wx + (r / v.k) * Math.cos((a * Math.PI) / 4), wy + (r / v.k) * Math.sin((a * Math.PI) / 4))
    return hit
  }
  // một ngón: chạm hoặc kéo; hai ngón: vừa kéo vừa phóng
  const pts = useRef(new Map<number, { x: number; y: number }>())
  const press = useRef<{ id: number | null; moved: number; at: number }>({ id: null, moved: 0, at: 0 })
  const down = (e: React.PointerEvent) => {
    el.current!.setPointerCapture(e.pointerId)
    pts.current.set(e.pointerId, { x: e.clientX, y: e.clientY })
    const caught = cam.current.fast, hit = under(e.clientX, e.clientY)
    cam.current.hold()
    press.current = pts.current.size > 1 || caught ? { id: null, moved: 99, at: e.timeStamp } : { id: hit, moved: 0, at: e.timeStamp }
    if (pts.current.size > 1) before.current = null
  }
  const move = (e: React.PointerEvent) => {
    const old = pts.current.get(e.pointerId)
    if (!old) return
    const now = { x: e.clientX, y: e.clientY }, dx = now.x - old.x, dy = now.y - old.y, dt = e.timeStamp - press.current.at
    const other = [...pts.current].find(([id]) => id !== e.pointerId)?.[1]
    pts.current.set(e.pointerId, now)
    if (other) {
      const f = Math.hypot(now.x - other.x, now.y - other.y) / Math.max(1, Math.hypot(old.x - other.x, old.y - other.y))
      cam.current.drag(dx / 2, dy / 2, dt, f, (now.x + other.x) / 2 - box.current.left, (now.y + other.y) / 2 - box.current.top)
      onMove('pinch')
    } else {
      press.current.moved += Math.hypot(dx, dy)
      if (press.current.moved <= 8) return
      before.current = null
      cam.current.drag(dx, dy, dt)
      if (press.current.moved > 40) onMove('pan')
    }
    press.current.at = e.timeStamp
    world.current!.classList.add('moving'); paint()
  }
  const up = (e: React.PointerEvent) => {
    if (!pts.current.delete(e.pointerId)) return
    const { id, moved: far, at } = press.current
    if (pts.current.size) { cam.current.hold(); press.current = { id: null, moved: 99, at: e.timeStamp }; return } // còn một ngón thì kéo tiếp
    cam.current.release(far > 8 ? e.timeStamp - at : 999); run()
    if (e.type === 'pointerup' && id !== null && far <= 8) onTap(id)
    press.current = { id: null, moved: 99, at: 0 }
  }

  const gone = new Set(game.gone)
  const free = new Set(freeItems(game.board, gone))
  // món vừa hết bị đè thì nảy lên một cái cho thấy là lấy được rồi
  const was = useRef<{ board: unknown; free: Set<number> }>({ board: null, free })
  const [fresh, setFresh] = useState<number[]>([])
  useEffect(() => {
    const old = was.current; was.current = { board: game.board, free }
    if (old.board === game.board) setFresh([...free].filter((id) => !old.free.has(id) && id !== arrive))
    else setFresh([])
  }, [game.gone, game.board])

  const wood = useMemo(() => covers(game.board, room), [game.board, room])
  const planks = (at: number) => wood.filter((w) => w.at === at).map((w) => <image key={w.id} href={ROOMS(room.art)} y={-SKY} width={W} height={H + SKY} clipPath={`url(#${w.id})`} />)
  return <div ref={el} className="stage" role="group" aria-label="Căn phòng đang bừa" onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up}>
    <img className="far" src={ROOMS(room.art)} alt="" />
    <div className="world" ref={world}><svg width={W} height={H} viewBox={`0 0 ${W} ${H}`}>
      <defs><radialGradient id="bong"><stop offset=".35" stopColor="#6b3a2a" stopOpacity=".42" /><stop offset="1" stopColor="#6b3a2a" stopOpacity="0" /></radialGradient>
        {wood.map((w) => <clipPath key={w.id} id={w.id}><polygon points={w.d} /></clipPath>)}</defs>
      <image href={ROOMS(room.art)} y={-SKY} width={W} height={H + SKY} />
      <g className={enter ? 'enter' : ''}>{items.map((it, n) => <Fragment key={it.id}>{planks(n)}{gone.has(it.id) ? null :
        <Piece item={it} state={(free.has(it.id) ? '' : 'under ') + (it.id === glow ? 'glow ' : '') + (it.id === shake ? 'shake ' : '') + (blockers.includes(it.id) ? 'over ' : '') + (fresh.includes(it.id) ? 'fresh ' : '') + (it.id === arrive ? 'arrive ' : '')} />}</Fragment>)}{planks(items.length)}</g>
    </svg></div>
  </div>
}
