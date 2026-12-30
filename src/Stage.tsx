import { Fragment, memo, useCallback, useEffect, useImperativeHandle, useLayoutEffect, useRef, useState, type CSSProperties, type Ref } from 'react'
import { Camera, type View } from './engine/camera'
import { KINDS } from './engine/kinds'
import type { Room } from './engine/room'
import { Shelf, RoomArt, Wood } from './RoomArt'
import { freeItems, type Game, type Item } from './engine/game'
import { calm } from './fx'
import { Shape } from './Shape'

export interface StageApi {
  focus(id: number): void; overview(): void; back(): void; sees(id: number): boolean; rect(id: number): DOMRect | undefined
  /** tâm món đồ trên màn hình, tính từ camera nên không phải đo lại trang */
  spot(id: number): { x: number; y: number }
  /** giữa phần phòng không bị ngăn kéo che */
  middle(): { x: number; y: number }
}

const Piece = memo(({ item, state }: { item: Item; state: string }) =>
  <g data-id={item.id} className={`piece ${state}`} transform={`translate(${item.x} ${item.y}) rotate(${item.rot}) scale(${KINDS[item.kind].size})`} style={{ '--n': Math.round(item.y * 0.52) } as CSSProperties}>
    <g className="body"><Shape kind={item.kind} variant={item.variant} flip={item.flip} lie /></g>
  </g>)

/** Phần tường trên cùng của phòng được phép nằm khuất sau ngăn kéo và khay. */
const CUT = 20
/** Đồ vẽ đúng cỡ thật nên món bé khá nhỏ; cho phóng sâu để tìm. */
const MAX_ZOOM = 3.2

/** Chạm hụt sát mép vẫn tính vào món gần nhất, vì món mảnh như chìa khoá rất khó chạm trúng. */
function near(target: Element, x: number, y: number) {
  const direct = target.closest('[data-id]')
  if (direct) return direct
  for (const r of [8, 16]) for (let a = 0; a < 8; a++) {
    const el = document.elementFromPoint(x + r * Math.cos((a * Math.PI) / 4), y + r * Math.sin((a * Math.PI) / 4))?.closest('[data-id]')
    if (el) return el
  }
  return null
}

export function Stage({ game, glow, shake, blockers, arrive, onTap, onPeek, onView, onMove, api, orders, room, top }: {
  game: Game; glow: number | null; shake: number | null; blockers: number[]; orders: number; room: Room
  /** món đang bay từ khay về chỗ cũ, chưa hiện vội */
  arrive: number | null
  /** chiều cao phần ngăn kéo và khay đang nổi trên phòng */
  top: number
  onTap(id: number): void; onPeek(): void; onView(full: boolean): void; onMove(how: 'pan' | 'pinch'): void; api: Ref<StageApi>
}) {
  const el = useRef<HTMLDivElement>(null), world = useRef<HTMLDivElement>(null)
  const [peek, setPeek] = useState<{ id: number | null; x: number; y: number; wx: number; wy: number; k: number } | null>(null)
  const [enter, setEnter] = useState(true)
  const before = useRef<View | null>(null)
  const { width: W, height: H, items, wood = [] } = game.board

  /* ---------- camera: tính trong engine/camera, vẽ thẳng vào style nên không phải dựng lại trang mỗi khung hình ---------- */
  const cam = useRef<Camera>(null as never), raf = useRef(0), box = useRef({ left: 0, top: 0, w: 1, h: 1 })
  const frame = () => ({ w: box.current.w, h: box.current.h, top, W, H, cut: CUT, max: MAX_ZOOM })
  cam.current ??= new Camera(frame())
  const paint = () => { const v = cam.current.view; world.current!.style.transform = `translate(${v.x}px,${v.y}px) scale(${v.k})` }
  const rest = () => { world.current?.classList.remove('moving'); onView(cam.current.view.k <= cam.current.fit * 1.05) }
  const run = useCallback(() => {
    world.current!.classList.add('moving')
    if (raf.current) return
    let last = performance.now()
    const loop = (now: number) => {
      const on = cam.current.step(calm() ? 1e4 : Math.min(34, Math.max(1, now - last))); last = now
      paint()
      raf.current = on ? requestAnimationFrame(loop) : 0
      if (!on) rest()
    }
    raf.current = requestAnimationFrame(loop)
  }, [])
  const fly = (v: View, ms?: number) => { cam.current.flyTo(v, false, ms); run() }
  /** cỡ nhìn rõ món nhỏ, bắt đầu từ mép trên của phòng; muốn xem hết thì chụm lại */
  const home = (full: boolean): View => { const k = full ? cam.current.fit : Math.max(cam.current.fit, 0.92); return { k, x: box.current.w / 2 - W * 0.48 * k, y: top - CUT * k } }
  const measure = () => { const r = el.current!.getBoundingClientRect(); box.current = { left: r.left, top: r.top, w: r.width, h: r.height }; cam.current.resize(frame()) }

  // vào màn: thấy cả phòng, đồ rơi xuống chỗ, rồi camera tiến lại gần
  const shown = useRef<unknown>(null)
  useLayoutEffect(() => {
    measure()
    if (top === 0 && box.current.w < box.current.h) return // chưa đo xong ngăn kéo
    if (shown.current === game.board) { paint(); return }
    shown.current = game.board; before.current = null; setPeek(null)
    cam.current.jump(home(true)); paint(); setEnter(true)
    const t = setTimeout(() => { if (!pts.current.size && !cam.current.moving) fly(home(false), 900) }, calm() ? 0 : 980)
    const u = setTimeout(() => setEnter(false), 1100)
    timers.current = [t, u]
  }, [game.board, top])
  const timers = useRef<number[]>([])
  useEffect(() => () => { cancelAnimationFrame(raf.current); raf.current = 0; timers.current.forEach(clearTimeout) }, [])

  const latest = useRef({ measure }); latest.current = { measure }
  useEffect(() => {
    const s = el.current!, ro = new ResizeObserver(() => { latest.current.measure(); paint() })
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
      const { w, h } = box.current, it = items[id], k = Math.max(cam.current.view.k, Math.min(2, 34 / KINDS[it.kind].rx), 1.1)
      fly({ k, x: w / 2 - it.x * k, y: (h + top) / 2 - it.y * k })
    },
    // nhặt xong món được gợi ý thì trả khung hình về chỗ người chơi đang xem
    back: () => { const v = before.current; before.current = null; if (v) fly(v) },
    overview: () => { before.current = null; fly(home(true)) },
    // món nằm khuất ngoài màn hình hoặc sau ngăn kéo thì mới cần đưa khung hình tới
    sees: (id) => { const p = spot(id), x = p.x - box.current.left, y = p.y - box.current.top; return x > 24 && x < box.current.w - 24 && y > top + 10 && y < box.current.h - 20 },
    rect: (id) => el.current?.querySelector(`[data-id="${id}"] use`)?.getBoundingClientRect(),
    spot, middle: () => ({ x: box.current.left + box.current.w / 2, y: box.current.top + (box.current.h + top) / 2 }),
  }), [items, top, W, H])

  // một ngón: chạm, kéo hoặc giữ để soi; hai ngón: vừa kéo vừa phóng
  const hold = useRef(0)
  const pts = useRef(new Map<number, { x: number; y: number }>())
  const press = useRef<{ id: number | null; moved: number; at: number }>({ id: null, moved: 0, at: 0 })
  const lensAt = (x: number, y: number, hit: Element | null) => {
    const v = cam.current.view, px = x - box.current.left, py = y - box.current.top
    setPeek({ id: hit ? Number(hit.getAttribute('data-id')) : null, x: px, y: py, wx: (px - v.x) / v.k, wy: (py - v.y) / v.k, k: v.k })
  }
  const down = (e: React.PointerEvent) => {
    el.current!.setPointerCapture(e.pointerId)
    pts.current.set(e.pointerId, { x: e.clientX, y: e.clientY })
    const caught = cam.current.fast, hit = near(e.target as Element, e.clientX, e.clientY)
    cam.current.hold()
    press.current = pts.current.size > 1 || caught ? { id: null, moved: 99, at: e.timeStamp } : { id: hit ? Number(hit.getAttribute('data-id')) : null, moved: 0, at: e.timeStamp }
    if (pts.current.size > 1) before.current = null
    clearTimeout(hold.current)
    const x = e.clientX, y = e.clientY
    // giữ ở đâu cũng mở được kính lúp, rồi rê ngón tay thì kính đi theo
    if (pts.current.size === 1) hold.current = window.setTimeout(() => {
      if (press.current.moved > 8 || pts.current.size !== 1) return
      press.current = { id: null, moved: 0, at: 0 }
      lensAt(x, y, hit); onPeek()
    }, 380)
    else setPeek(null)
  }
  const move = (e: React.PointerEvent) => {
    const old = pts.current.get(e.pointerId)
    if (!old) return
    const now = { x: e.clientX, y: e.clientY }, dx = now.x - old.x, dy = now.y - old.y, dt = e.timeStamp - press.current.at
    const other = [...pts.current].find(([id]) => id !== e.pointerId)?.[1]
    pts.current.set(e.pointerId, now)
    if (peek && !other) { lensAt(now.x, now.y, document.elementFromPoint(now.x, now.y)?.closest('[data-id]') ?? null); return }
    if (other) {
      const f = Math.hypot(now.x - other.x, now.y - other.y) / Math.max(1, Math.hypot(old.x - other.x, old.y - other.y))
      cam.current.drag(dx / 2, dy / 2, dt, f, (now.x + other.x) / 2 - box.current.left, (now.y + other.y) / 2 - box.current.top)
      onMove('pinch')
    } else {
      press.current.moved += Math.hypot(dx, dy)
      if (press.current.moved <= 8) return
      clearTimeout(hold.current); before.current = null
      cam.current.drag(dx, dy, dt)
      if (press.current.moved > 40) onMove('pan')
    }
    press.current.at = e.timeStamp
    world.current!.classList.add('moving'); paint()
  }
  const up = (e: React.PointerEvent) => {
    if (!pts.current.delete(e.pointerId)) return
    clearTimeout(hold.current); setPeek(null)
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

  const planks = (at: number) => wood.filter((w) => w.at === at).map((w) => <Wood key={`g${w.box}-${w.part}`} room={room} box={w.box} part={w.part} />)
  // kính luôn to gấp 2,2 lần so với hình đang thấy, dù đang phóng cỡ nào
  const lens = peek && 88 / (peek.k * 2.2)
  return (<>
    <div ref={el} className="stage" role="group" aria-label="Căn phòng đang bừa" onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up}>
      <div className="cam" ref={world}><svg width={W} height={H} viewBox={`0 0 ${W} ${H}`}>
        <g id="phong"><RoomArt room={room} width={W} />
        <Shelf room={room} width={W} done={game.done} total={orders} />
        <g className={enter ? 'enter' : ''}>{items.map((it, n) => <Fragment key={it.id}>{planks(n)}{gone.has(it.id) ? null :
          <Piece item={it} state={(free.has(it.id) ? '' : 'under ') + (it.id === glow ? 'glow ' : '') + (it.id === shake ? 'shake ' : '') + (blockers.includes(it.id) ? 'over ' : '') + (fresh.includes(it.id) ? 'fresh ' : '') + (it.id === arrive ? 'arrive ' : '') + (it.id === peek?.id ? 'thin' : '')} />}</Fragment>)}{planks(items.length)}</g></g>
      </svg></div>
    </div>
    {peek && lens && <div className="lens" style={{ left: Math.min(Math.max(peek.x, 92), box.current.w - 92), top: peek.y < top + 150 ? peek.y + 130 : peek.y - 130 }} aria-hidden="true">
      <svg viewBox={`${peek.wx - lens} ${peek.wy - lens} ${lens * 2} ${lens * 2}`}><use href="#phong" /></svg>
    </div>}
  </>)
}
