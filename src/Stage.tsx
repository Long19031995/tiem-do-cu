import { Fragment, memo, useCallback, useEffect, useImperativeHandle, useLayoutEffect, useRef, useState, type Ref } from 'react'
import { KINDS } from './engine/kinds'
import type { Room } from './engine/room'
import { Shelf, RoomArt, Wood } from './RoomArt'
import { freeItems, type Game, type Item } from './engine/game'
import { Shape } from './Shape'

type View = { x: number; y: number; k: number }
export interface StageApi { focus(id: number): void; overview(): void; back(): void; sees(id: number): boolean; rect(id: number): DOMRect | undefined }

const Piece = memo(({ item, state }: { item: Item; state: string }) =>
  <g data-id={item.id} className={`piece ${state}`} transform={`translate(${item.x} ${item.y}) rotate(${item.rot}) scale(${KINDS[item.kind].size})`}>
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

export function Stage({ game, glow, shake, blockers, onTap, onPeek, onView, api, orders, room, top }: {
  game: Game; glow: number | null; shake: number | null; blockers: number[]; orders: number; room: Room
  /** chiều cao phần ngăn kéo và khay đang nổi trên phòng */
  top: number
  onTap(id: number): void; onPeek(): void; onView(full: boolean): void; api: Ref<StageApi>
}) {
  const el = useRef<SVGSVGElement>(null)
  const [view, setView] = useState<View>({ x: 0, y: 0, k: 0.5 })
  const [smooth, setSmooth] = useState(false)
  const [peek, setPeek] = useState<{ id: number | null; x: number; y: number } | null>(null)
  const before = useRef<View | null>(null)
  const { width: W, height: H, items, wood = [] } = game.board

  /** mức phóng vừa đủ thấy trọn phòng */
  const fit = (r: DOMRect) => Math.min(r.width / W, (r.height - top) / (H - CUT))

  const clamp = useCallback((v: View): View => {
    const r = el.current!.getBoundingClientRect()
    const k = Math.min(MAX_ZOOM, Math.max(fit(r), v.k))
    const lim = (p: number, view: number, size: number) => size <= view ? (view - size) / 2 : Math.min(0, Math.max(view - size, p))
    return { k, x: lim(v.x, r.width, W * k), y: top - CUT * k + lim(v.y - top + CUT * k, r.height - top, (H - CUT) * k) }
  }, [W, H, top])

  const about = useCallback((v: View, cx: number, cy: number, f: number): View => {
    const r = el.current!.getBoundingClientRect()
    const k = Math.min(MAX_ZOOM, Math.max(fit(r), v.k * f))
    return clamp({ k, x: cx - ((cx - v.x) * k) / v.k, y: cy - ((cy - v.y) * k) / v.k })
  }, [clamp, W, H, items])

  const home = useCallback((full: boolean) => {
    const r = el.current!.getBoundingClientRect()
    // vào màn ở cỡ nhìn rõ món nhỏ, bắt đầu từ mép trên của phòng; muốn xem hết thì chụm lại
    const k = full ? fit(r) : Math.max(fit(r), 0.92)
    setView(clamp({ k, x: r.width / 2 - W * 0.48 * k, y: top - CUT * k }))
  }, [clamp, W, H, top])

  useLayoutEffect(() => { before.current = null; setSmooth(false); home(false) }, [home, game.board])
  useEffect(() => {
    const ro = new ResizeObserver(() => setView((v) => clamp(v)))
    ro.observe(el.current!)
    const s = el.current!
    const wheel = (e: WheelEvent) => {
      e.preventDefault(); setSmooth(false)
      const r = s.getBoundingClientRect()
      setView((v) => about(v, e.clientX - r.left, e.clientY - r.top, Math.exp(-e.deltaY * 0.0015)))
    }
    s.addEventListener('wheel', wheel, { passive: false })
    return () => { ro.disconnect(); s.removeEventListener('wheel', wheel) }
  }, [clamp, about])

  useImperativeHandle(api, () => ({
    focus: (id) => {
      before.current ??= view
      const r = el.current!.getBoundingClientRect(), it = items[id]
      setSmooth(true)
      setView((v) => { const k = Math.max(v.k, Math.min(2, 34 / KINDS[it.kind].rx), 1.1); return clamp({ k, x: r.width / 2 - it.x * k, y: (r.height + top) / 2 - it.y * k }) })
    },
    // nhặt xong món được gợi ý thì trả khung hình về chỗ người chơi đang xem
    back: () => { const v = before.current; before.current = null; if (v) { setSmooth(true); setView(clamp(v)) } },
    overview: () => { before.current = null; setSmooth(true); home(true) },
    // món nằm khuất ngoài màn hình hoặc sau ngăn kéo thì mới cần đưa khung hình tới
    sees: (id) => { const r = el.current!.getBoundingClientRect(), it = items[id], x = view.x + it.x * view.k, y = view.y + it.y * view.k; return x > 24 && x < r.width - 24 && y > top + 10 && y < r.height - 20 },
    rect: (id) => el.current?.querySelector(`[data-id="${id}"]`)?.getBoundingClientRect(),
  }), [items, clamp, home, view, top])

  useEffect(() => {
    const r = el.current!.getBoundingClientRect()
    onView(view.k <= fit(r) * 1.05)
  }, [view.k, W, H, top, onView])

  // một ngón: chạm, kéo hoặc giữ để soi; hai ngón: phóng
  const hold = useRef(0)
  const pts = useRef(new Map<number, { x: number; y: number }>())
  const press = useRef<{ id: number | null; moved: number }>({ id: null, moved: 0 })
  const lensAt = (x: number, y: number, hit: Element | null) => {
    const r = el.current!.getBoundingClientRect()
    setPeek({ id: hit ? Number(hit.getAttribute('data-id')) : null, x: x - r.left, y: y - r.top })
  }
  const down = (e: React.PointerEvent) => {
    el.current!.setPointerCapture(e.pointerId)
    pts.current.set(e.pointerId, { x: e.clientX, y: e.clientY })
    const hit = near(e.target as Element, e.clientX, e.clientY)
    press.current = pts.current.size > 1 ? { id: null, moved: 99 } : { id: hit ? Number(hit.getAttribute('data-id')) : null, moved: 0 }
    setSmooth(false)
    if (pts.current.size > 1) before.current = null
    clearTimeout(hold.current)
    const x = e.clientX, y = e.clientY
    // giữ ở đâu cũng mở được kính lúp, rồi rê ngón tay thì kính đi theo
    if (pts.current.size === 1) hold.current = window.setTimeout(() => {
      if (press.current.moved > 8 || pts.current.size !== 1) return
      press.current = { id: null, moved: 0 }
      lensAt(x, y, hit); onPeek()
    }, 380)
    else setPeek(null)
  }
  const move = (e: React.PointerEvent) => {
    const old = pts.current.get(e.pointerId)
    if (!old) return
    const now = { x: e.clientX, y: e.clientY }
    const other = [...pts.current].find(([id]) => id !== e.pointerId)?.[1]
    pts.current.set(e.pointerId, now)
    const r = el.current!.getBoundingClientRect()
    if (other) {
      const f = Math.hypot(now.x - other.x, now.y - other.y) / Math.max(1, Math.hypot(old.x - other.x, old.y - other.y))
      setView((v) => about(v, (now.x + other.x) / 2 - r.left, (now.y + other.y) / 2 - r.top, f))
      return
    }
    if (peek) { lensAt(now.x, now.y, document.elementFromPoint(now.x, now.y)?.closest('[data-id]') ?? null); return }
    press.current.moved += Math.hypot(now.x - old.x, now.y - old.y)
    if (press.current.moved > 8) clearTimeout(hold.current)
    if (press.current.moved > 8) before.current = null
    if (press.current.moved > 8) setView((v) => clamp({ ...v, x: v.x + now.x - old.x, y: v.y + now.y - old.y }))
  }
  const up = (e: React.PointerEvent) => {
    pts.current.delete(e.pointerId)
    clearTimeout(hold.current); setPeek(null)
    const { id, moved } = press.current
    if (e.type === 'pointerup' && id !== null && moved <= 8) onTap(id)
    press.current = { id: null, moved: 99 }
  }

  const gone = new Set(game.gone)
  const free = new Set(freeItems(game.board, gone))
  const planks = (at: number) => wood.filter((w) => w.at === at).map((w) => <Wood key={`g${w.box}-${w.part}`} room={room} box={w.box} part={w.part} />)
  const lens = peek && { wx: (peek.x - view.x) / view.k, wy: (peek.y - view.y) / view.k,
    // luôn to gấp 2,2 lần so với hình đang thấy, dù đang phóng cỡ nào
    r: 88 / (view.k * 2.2) }
  return (<>
    <svg ref={el} className="stage" role="group" aria-label="Căn phòng đang bừa" onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up}>
      <g className={smooth ? 'cam smooth' : 'cam'} style={{ transform: `translate(${view.x}px,${view.y}px) scale(${view.k})` }}>
        <g id="phong"><RoomArt room={room} width={W} />
        <Shelf room={room} width={W} done={game.done} total={orders} />
        <g>{items.map((it, n) => <Fragment key={it.id}>{planks(n)}{gone.has(it.id) ? null :
          <Piece item={it} state={(free.has(it.id) ? '' : 'under ') + (it.id === glow ? 'glow ' : '') + (it.id === shake ? 'shake ' : '') + (blockers.includes(it.id) ? 'over ' : '') + (it.id === peek?.id ? 'thin' : '')} />}</Fragment>)}{planks(items.length)}</g></g>
      </g>
    </svg>
    {peek && lens && <div className="lens" style={{ left: Math.min(Math.max(peek.x, 92), (el.current?.clientWidth ?? 400) - 92), top: peek.y < top + 150 ? peek.y + 130 : peek.y - 130 }} aria-hidden="true">
      <svg viewBox={`${lens.wx - lens.r} ${lens.wy - lens.r} ${lens.r * 2} ${lens.r * 2}`}><use href="#phong" /></svg>
    </div>}
  </>)
}
