import { memo, useCallback, useEffect, useImperativeHandle, useLayoutEffect, useRef, useState, type Ref } from 'react'
import { WALL } from './engine/levels'
import type { Game, Item } from './engine/game'
import { Shape } from './Shape'

type View = { x: number; y: number; k: number }
export interface StageApi { focus(id: number): void; zoom(f: number): void; overview(): void; rect(id: number): DOMRect | undefined }

const Piece = memo(({ item, state }: { item: Item; state: string }) =>
  <g data-id={item.id} className={`piece ${state}`} transform={`translate(${item.x} ${item.y}) rotate(${item.rot})`}>
    <g className="body"><Shape kind={item.kind} variant={item.variant} /></g>
  </g>)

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

export function Stage({ game, glow, shake, blockers, onTap, api, orders }: {
  game: Game; glow: number | null; shake: number | null; blockers: number[]; orders: number
  onTap(id: number): void; api: Ref<StageApi>
}) {
  const el = useRef<SVGSVGElement>(null)
  const [view, setView] = useState<View>({ x: 0, y: 0, k: 0.5 })
  const [smooth, setSmooth] = useState(false)
  const { width: W, height: H, items } = game.board

  const clamp = useCallback((v: View): View => {
    const r = el.current!.getBoundingClientRect()
    const min = Math.min(r.width / W, r.height / H)
    const k = Math.min(1.8, Math.max(min, v.k))
    const lim = (p: number, view: number, size: number) => size <= view ? (view - size) / 2 : Math.min(0, Math.max(view - size, p))
    // chừa thêm mép dưới để món ở góc không bị nút phóng to che
    return { k, x: lim(v.x, r.width, W * k), y: lim(v.y, r.height, H * k + (H * k > r.height ? 64 : 0)) }
  }, [W, H])

  const about = useCallback((v: View, cx: number, cy: number, f: number): View => {
    const r = el.current!.getBoundingClientRect()
    const k = Math.min(1.8, Math.max(Math.min(r.width / W, r.height / H), v.k * f))
    return clamp({ k, x: cx - ((cx - v.x) * k) / v.k, y: cy - ((cy - v.y) * k) / v.k })
  }, [clamp, W, H])

  const home = useCallback((full: boolean) => {
    const r = el.current!.getBoundingClientRect()
    const k = Math.max(Math.min(r.width / W, r.height / H), full ? 0 : 0.56)
    setView(clamp({ k, x: (r.width - W * k) / 2, y: r.height - H * k }))
  }, [clamp, W, H])

  useLayoutEffect(() => { setSmooth(false); home(false) }, [home, game.board])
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
      const r = el.current!.getBoundingClientRect(), it = items[id]
      setSmooth(true)
      setView((v) => { const k = Math.max(v.k, 0.8); return clamp({ k, x: r.width / 2 - it.x * k, y: r.height / 2 - it.y * k }) })
    },
    zoom: (f) => { const r = el.current!.getBoundingClientRect(); setSmooth(true); setView((v) => about(v, r.width / 2, r.height / 2, f)) },
    overview: () => { setSmooth(true); home(true) },
    rect: (id) => el.current?.querySelector(`[data-id="${id}"]`)?.getBoundingClientRect(),
  }), [items, clamp, about, home])

  // một ngón: chạm hoặc kéo; hai ngón: phóng
  const pts = useRef(new Map<number, { x: number; y: number }>())
  const press = useRef<{ id: number | null; moved: number }>({ id: null, moved: 0 })
  const down = (e: React.PointerEvent) => {
    el.current!.setPointerCapture(e.pointerId)
    pts.current.set(e.pointerId, { x: e.clientX, y: e.clientY })
    const hit = near(e.target as Element, e.clientX, e.clientY)
    press.current = pts.current.size > 1 ? { id: null, moved: 99 } : { id: hit ? Number(hit.getAttribute('data-id')) : null, moved: 0 }
    setSmooth(false)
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
    press.current.moved += Math.hypot(now.x - old.x, now.y - old.y)
    if (press.current.moved > 8) setView((v) => clamp({ ...v, x: v.x + now.x - old.x, y: v.y + now.y - old.y }))
  }
  const up = (e: React.PointerEvent) => {
    pts.current.delete(e.pointerId)
    const { id, moved } = press.current
    if (e.type === 'pointerup' && id !== null && moved <= 8) onTap(id)
    press.current = { id: null, moved: 99 }
  }

  const gone = new Set(game.gone)
  const perRow = Math.max(4, Math.ceil(orders / 2)), step = (W - 60) / perRow
  return (
    <svg ref={el} className="stage" role="group" aria-label="Căn phòng đang bừa" onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up}>
      <g className={smooth ? 'cam smooth' : 'cam'} style={{ transform: `translate(${view.x}px,${view.y}px) scale(${view.k})` }}>
        <rect x="-3000" y="-3000" width="7000" height={3000 + WALL} fill="#24605f" />
        {Array.from({ length: 60 }, (_, i) => <rect key={i} x={-3000 + i * 120} y="-3000" width="60" height={3000 + WALL} fill="#296a68" />)}
        <rect x="-3000" y={WALL - 14} width="7000" height="24" fill="#123c3d" />
        <rect x="-3000" y={WALL + 10} width="7000" height="4000" fill="#6b3b34" />
        {Array.from({ length: 14 }, (_, i) => <rect key={i} x="-3000" y={WALL + 90 + i * 88} width="7000" height="4" fill="#542b27" />)}
        <rect x="26" y={WALL + 40} width={W - 52} height={H - WALL - 66} rx="26" fill="#8f3f3c" />
        <rect x="42" y={WALL + 56} width={W - 84} height={H - WALL - 98} rx="16" fill="none" stroke="#e3b15b" strokeWidth="6" />
        {[104, 212].map((y) => <g key={y}><rect x="16" y={y} width={W - 32} height="13" rx="3" fill="#c98a4b" /><rect x="16" y={y + 13} width={W - 32} height="9" fill="#123c3d" opacity=".55" /></g>)}
        {game.done.map((kind, i) => <g key={i} transform={`translate(${30 + step * ((i % perRow) + 0.5)} ${(i < perRow ? 104 : 212) - 37}) scale(.64)`}><g className="shelved"><Shape kind={kind} /></g></g>)}
        {items.map((it) => gone.has(it.id) ? null :
          <Piece key={it.id} item={it} state={(it.id === glow ? 'glow ' : '') + (it.id === shake ? 'shake ' : '') + (blockers.includes(it.id) ? 'over' : '')} />)}
      </g>
    </svg>
  )
}
