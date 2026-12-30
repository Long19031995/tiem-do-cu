import { useCallback, useEffect, useLayoutEffect, useRef, useState, type CSSProperties } from 'react'
import { canUndo, hint, stashTray, tap, TRAY_SIZE, undo, type Game, type Order } from './engine/game'
import { createLevel, LEVELS } from './engine/levels'
import { KINDS, type Kind } from './engine/kinds'
import { Crate, CratePaints } from './Crate'
import { Install } from './Install'
import { calm, cheer, flow, GULP, HOORAY, JOLT, mount, party, PRESENT, puff, ring, setMotion, motionOf, shout, sparkle, trail, wobble, type Ribbon } from './fx'
import { Hand, type Gesture } from './Hand'
import { colorOf, Icon, Paints } from './Shape'
import { after as later, start, stop, time, type System } from './loop'
import { play } from './sound'
import { Stage, type StageApi } from './Stage'

const KEY = 'tiem-do-cu-demo-v9'
interface Save { level: number; seed: number; game: Game; secs: number; mute: boolean; noHint?: boolean; calm?: boolean }
interface Hot { ready?(f: (d: { save?: Save }) => void): void; snapshot?(f: () => { save: Save }): void; data?: { save?: Save } }
const hot = () => (window as unknown as { claude?: { hot?: Hot } }).claude?.hot

const fresh = (level: number, seed: number, mute = false, noHint = false, still?: boolean): Save => ({ level, seed, game: createLevel(level, seed), secs: 0, mute, noHint, calm: still })
export function load(): Save {
  try { const s = JSON.parse(localStorage.getItem(KEY)!) as Save; if (s.game.board.items.length && LEVELS[s.level]) return s } catch { /* chưa có bản lưu */ }
  return fresh(0, 3)
}
const clock = (s: number) => `${Math.floor(s / 60)} phút ${s % 60} giây`
const Glyph = ({ d }: { d: string }) => <svg className="glyph" viewBox="0 0 24 24" aria-hidden="true"><path d={d} fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" /></svg>
interface Fly { key: number; kind: Kind; variant: number; from: DOMRect; to: DOMRect; end: number; ms: number; land?(x: number, y: number): void }
/** thời gian một món bay; style.css dùng cùng số này để khay đợi món tới */
const FLIGHT = 580
const mid = (r: DOMRect) => ({ x: r.x + r.width / 2, y: r.y + r.height / 2 })
const square = (x: number, y: number, s: number) => new DOMRect(x - s / 2, y - s / 2, s, s)

/** Món bay: nhún xuống lấy đà, bật ngược một chút rồi vút theo đường cong, dãn dài theo hướng bay, tăng tốc lao vào chỗ. */
function Flyer({ f, end }: { f: Fly; end(): void }) {
  const ref = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const el = ref.current!, a = mid(f.from), b = mid(f.to), s = Math.max(f.from.width, f.from.height) * 1.1, small = f.end / s
    const dx = b.x - a.x, dy = b.y - a.y, far = Math.hypot(dx, dy), side = (dx >= 0 ? -1 : 1) * Math.min(120, 46 + far * 0.16)
    // điểm kéo thứ nhất ở phía ngược lại, điểm thứ hai ngay trên chỗ đáp: đường bay vồng ra rồi rơi vào
    const p1 = { x: a.x + side, y: a.y + dy * 0.22 - 46 }, p2 = { x: b.x + side * 0.35, y: b.y + (dy < 0 ? -Math.min(74, far * 0.2) : -far * 0.3) }
    const at = (t: number) => { const u = 1 - t, k = [u * u * u, 3 * u * u * t, 3 * u * t * t, t * t * t]; return { x: k[0] * a.x + k[1] * p1.x + k[2] * p2.x + k[3] * b.x, y: k[0] * a.y + k[1] * p1.y + k[2] * p2.y + k[3] * b.y } }
    el.style.width = el.style.height = `${s}px`
    const tail: Ribbon = { c: colorOf(f.kind, f.variant), w: Math.max(13, Math.min(30, s * 0.42)), pts: [] }
    const t0 = time(), ms = calm() ? 1 : f.ms, WIND = 0.2
    // món nhỏ thì phồng lên giữa đường; món đang được phóng to sẵn thì không phồng thêm
    const swell = Math.max(0, Math.min(0.42, 96 / s - 0.75))
    let seen = 0, old = a, then = t0
    const draw = () => {
      const now = time(), gone = Math.max(1, now - then) / 16.7; then = now
      const t = Math.max(0, Math.min(1, (now - t0) / ms)), w = Math.min(1, t / WIND), go = Math.max(0, (t - WIND) / (1 - WIND))
      const e = go * go * (2.3 - 1.3 * go), p = at(e), vx = p.x - old.x, vy = p.y - old.y, v = Math.hypot(vx, vy) / gone
      const dip = go ? 0 : Math.sin(w * Math.PI), stretch = go ? Math.min(0.34, v * 0.016) : 0, turn = go ? Math.atan2(vy, vx) : 0
      const k = (1 + (small - 1) * e ** (s > 90 ? 0.7 : 1.4)) * (1 + swell * Math.sin(Math.PI * Math.min(1, e * 1.15)))
      el.style.transform = `translate(${p.x - s / 2}px,${p.y - s / 2 + dip * 9}px) scale(${k}) rotate(${turn}rad) scale(${1 + stretch},${1 - stretch * 0.62}) rotate(${-turn}rad) rotate(${Math.sin(e * Math.PI) * (side > 0 ? 20 : -20)}deg) scale(${1 + dip * 0.2},${1 - dip * 0.24})`
      if (go > 0) { flow(tail, p.x, p.y); if (t < 1 && now - seen > 20) { seen = now; trail(p.x, p.y) } }
      old = p
      if (t === 1) { stop(system); f.land?.(b.x, b.y); end() }
    }
    const system: System = { draw }
    draw(); start(system)
    return () => stop(system)
  }, [])
  return <div className="flyer" ref={ref}><Icon kind={f.kind} variant={f.variant} /></div>
}

/** Người chơi đã tự làm được động tác nào thì bàn tay thôi chỉ động tác đó. */
const KNOWN = 'tiem-do-cu-tay'
const known = (): Partial<Record<Gesture, boolean>> => { try { return JSON.parse(localStorage.getItem(KNOWN)!) ?? {} } catch { return {} } }

export function App({ initial }: { initial: Save }) {
  const [s, setS] = useState(initial)
  const [glow, setGlow] = useState<number | null>(null)
  const [blocked, setBlocked] = useState<{ id: number; by: number[]; n: number } | null>(null)
  const [msg, setMsg] = useState('')
  const [fly, setFly] = useState<Fly[]>([])
  const [menu, setMenu] = useState(false)
  const [full, setFull] = useState(true)
  const [name, setName] = useState<{ id: number; n: number } | null>(null)
  const [top, setTop] = useState(0)
  const hud = useRef<HTMLDivElement>(null), room = useRef<HTMLDivElement>(null), touched = useRef(Date.now())
  const [stamp, setStamp] = useState<{ slot: number; n: number } | null>(null)
  const [knows, setKnows] = useState(known)
  const learn = useCallback((g: Gesture) => setKnows((k) => { if (k[g]) return k; const n = { ...k, [g]: true }; try { localStorage.setItem(KNOWN, JSON.stringify(n)) } catch { /* không lưu được thì lần sau chỉ lại */ } return n }), [])
  const peeked = useCallback(() => learn('hold'), [learn])
  const [arrive, setArrive] = useState<number | null>(null)
  const [ready, setReady] = useState(false)
  const trayBox = () => tray.current?.getBoundingClientRect()
  const stage = useRef<StageApi>(null), slots = useRef<(HTMLElement | null)[]>([]), tray = useRef<HTMLDivElement>(null)
  const soonBox = useRef<HTMLDivElement>(null)
  const count = useRef(0), hinted = useRef<number | null>(null)
  const [sure, setSure] = useState<string | null>(null)
  const { game, level } = s
  /* Luật chơi đổi ngay khi chạm; phần hình diễn lại từng bước: món đáp xuống, ngăn đầy, bay lên kệ, ngăn mới, đồ trong khay nhảy vào.
   * shown là những gì đang hiện; diễn xong thì khớp lại với game. */
  const [shown, setShown] = useState<{ active: (Order | null)[]; soon?: Order; done: Kind[]; held: number[] }>({ active: game.active, soon: game.queue[0], done: game.done, held: [] })
  const stageplay = useRef({ run: 0, waiting: 0, landed: new Map<number, number>(), clock: [0, 0, 0], combo: 0, last: 0 })
  const settle = (g: Game) => { stageplay.current.landed.clear(); setShown({ active: g.active, soon: g.queue[0], done: g.done, held: [] }) }
  const after = (ms: number, f: () => void) => {
    const p = stageplay.current, run = p.run
    p.waiting++
    later(calm() ? 0 : ms, () => { if (p.run !== run) return; f(); if (--p.waiting === 0) settle(live.current.game) })
  }
  const total = game.done.length + game.queue.length + game.active.filter(Boolean).length
  const left = TRAY_SIZE - game.tray.length
  const sound = (n: Parameters<typeof play>[0]) => { if (!s.mute) play(n) }

  const live = useRef(s); live.current = s
  useLayoutEffect(() => setMotion(motionOf(s.calm)), [s.calm])
  useEffect(() => {
    hot()?.snapshot?.(() => ({ save: live.current }))
    const t = setInterval(() => { if (!document.hidden) setS((v) => (v.game.status === 'playing' ? { ...v, secs: v.secs + 1 } : v)) }, 1000)
    return () => clearInterval(t)
  }, [])
  useEffect(() => { try { localStorage.setItem(KEY, JSON.stringify(s)) } catch { /* không lưu được thì vẫn chơi bình thường */ } }, [s])
  useEffect(() => { if (stamp) { const t = setTimeout(() => setStamp(null), 1100); return () => clearTimeout(t) } }, [stamp])
  useEffect(() => { if (blocked) { const t = setTimeout(() => setBlocked(null), 1100); return () => clearTimeout(t) } }, [blocked])

  useEffect(() => {
    if (game.status === 'playing') return
    const o = setTimeout(() => { if (game.status === 'won') stage.current?.overview() }, 1900)
    const t = setTimeout(() => (game.status === 'won' ? party() : wobble(tray.current, JOLT, 500)), game.status === 'won' ? 1700 : FLIGHT + 250)
    return () => { clearTimeout(t); clearTimeout(o) }
  }, [game.status])
  // đợi đồ rơi xong và camera vào chỗ rồi bàn tay mới hiện
  useEffect(() => { setReady(false); const t = setTimeout(() => setReady(true), 1500); return () => clearTimeout(t) }, [game.board])

  useEffect(() => { if (name) { const t = setTimeout(() => setName(null), 1700); return () => clearTimeout(t) } }, [name])

  // ngăn kéo và khay nổi trên tường; đo chiều cao để phòng tự chừa chỗ. Xoay ngang thì chúng nằm cạnh phòng nên không cần chừa.
  useLayoutEffect(() => {
    const measure = () => {
      const h = hud.current!.getBoundingClientRect(), r = room.current!.getBoundingClientRect()
      setTop(h.right <= r.left + 1 ? 0 : Math.round(h.bottom - r.top))
    }
    measure()
    const ro = new ResizeObserver(measure)
    ro.observe(hud.current!); ro.observe(room.current!)
    return () => ro.disconnect()
  }, [])

  // hướng dẫn: ba món đầu của màn 1 tự sáng lên
  const guide = level === 0 && game.taps < 3 ? hint(game) : null
  const touch = useRef(matchMedia('(pointer:coarse)').matches).current
  const lesson: Gesture | null = !ready || menu || game.status !== 'playing' ? null
    : glow !== null || guide !== null ? 'tap'
    : level !== 1 ? null
    : game.taps < 3 ? (!knows.pan ? 'pan' : touch && !knows.pinch ? 'pinch' : null)
    : game.taps < 7 && !knows.hold ? 'hold' : null
  const aim = glow ?? guide
  /** ngăn kéo đang cần món được chỉ: bàn tay đi từ đó xuống để thấy hai hình giống nhau */
  const source = level === 0 && glow === null && aim !== null ? game.active.findIndex((o) => o?.kind === game.board.items[aim].kind) : -1

  const begin = (lv: number, seed: number) => { const f = fresh(lv, seed, s.mute, s.noHint, s.calm), p = stageplay.current; p.run++; p.waiting = 0; p.clock = [0, 0, 0]; p.combo = 0; settle(f.game); setFly([]); setS(f); setGlow(null); setBlocked(null); setMsg(''); setMenu(false); setStamp(null); setName(null); touched.current = Date.now() }
  // đang chơi dở mà đổi màn hoặc xáo lại thì hỏi lại một lần
  const risky = (key: string, run: () => void) => { if (game.taps < 5 || game.status !== 'playing' || sure === key) { setSure(null); run() } else setSure(key) }
  const act = (g: Game) => { setS((v) => ({ ...v, game: g })); setGlow(null); setMsg('') }

  const onTap = useCallback((id: number) => {
    const { game: g, mute } = live.current
    const from = stage.current?.rect(id)
    const { game: next, result } = tap(g, id)
    const snd = (n: Parameters<typeof play>[0], step = 0) => { if (!mute) play(n, step) }
    if (result.type === 'ignored') return
    if (result.type === 'blocked') { snd('blocked'); setBlocked({ id, by: result.by, n: count.current++ }); setMsg('Món này đang bị đè, dọn món viền cam trước'); for (const b of result.by) { const p = stage.current!.spot(b); ring(p.x, p.y, 34, '#ff8a3d') } return }
    if (result.type === 'full') { snd('blocked'); setBlocked({ id, by: [], n: count.current++ }); setMsg('Khay đầy, tìm món cho ngăn kéo'); wobble(tray.current, JOLT, 420); return }
    const it = g.board.items[id], p = stageplay.current, now = time()
    const launch = (o: Omit<Fly, 'key' | 'ms' | 'variant'> & { ms?: number; variant?: number }) => setFly((f) => [...f, { variant: 0, ms: FLIGHT, ...o, key: count.current++ }])
    if (from) { const c = mid(from); puff(c.x, from.bottom - from.height * 0.12, from.width); stage.current?.nudge(id) }
    navigator.vibrate?.(8)
    if (result.type === 'tray') {
      p.combo = 0
      snd(next.status === 'stuck' ? 'stuck' : 'tray')
      const cell = tray.current?.children[Math.min(TRAY_SIZE - 1, cells.current.length)]?.getBoundingClientRect()
      if (from && cell) launch({ kind: it.kind, variant: it.variant, from, to: cell, end: cell.width, land: (x, y) => { wobble(tray.current, [{ transform: 'none' }, { transform: 'translateY(6px) scale(1.02,.94)', offset: 0.3 }, { transform: 'translateY(-3px)', offset: 0.62 }, { transform: 'none' }], 300); puff(x, y + 16, 34) } })
      setName({ id, n: count.current++ })
    } else {
      setName(null)
      p.combo = now - p.last < 2800 ? p.combo + 1 : 1; p.last = now
      const combo = p.combo, slotBox = (i: number) => slots.current[i]?.getBoundingClientRect()
      const mouth = (i: number) => { const b = slotBox(i); return b && square(b.x + b.width / 2, b.y + 30, 40) }
      /** một món chạm miệng ngăn: ngăn nhún, số nhảy, sao bắn */
      const arrive = (slot: number, order: number) => {
        p.landed.set(order, (p.landed.get(order) ?? 0) + 1)
        setShown((v) => ({ ...v, active: v.active.map((o) => (o?.id === order ? { ...o, got: Math.min(o.need, o.got + 1) } : o)) }))
        const m = mouth(slot); wobble(slots.current[slot], GULP, 440)
        if (m) sparkle(m.x + 20, m.y + 12, 9, 11, 0.24)
      }
      snd('order', combo - 1)
      const to = mouth(result.slot)
      if (from && to) launch({ kind: it.kind, variant: it.variant, from, to, end: 40 })
      after(FLIGHT, () => { arrive(result.slot, result.order); if (combo >= 3 && to) shout(to.x + 58, to.y + 8, `x${combo}`, Math.min(40, 26 + combo * 2)) })
      // các bước tiếp theo nối đuôi nhau theo từng ngăn
      const clock = p.clock.map((c) => Math.max(0, c - now)); clock[result.slot] = Math.max(clock[result.slot], FLIGHT)
      let shelf = g.done.length
      const wait = [0, 0, 0]
      for (const e of result.then) {
        if (e.type === 'done') {
          const n = shelf++, at = Math.max(clock[e.slot], wait[e.slot]) + 40
          after(at, () => {
            const m = mouth(e.slot)
            setStamp({ slot: e.slot, n: count.current++ }); wobble(slots.current[e.slot], HOORAY, 620); stage.current?.punch(); navigator.vibrate?.([12, 40, 18])
            if (m) cheer(m.x + 20, m.y + 14)
            snd(next.status === 'won' ? 'win' : 'done')
          })
          after(at + 640, () => {
            const m = mouth(e.slot), spot = stage.current?.rack(n), put = () => setShown((v) => (v.done.length > n ? v : { ...v, done: [...v.done, e.order.kind] }))
            if (m && spot) { launch({ kind: e.order.kind, from: m, to: square(spot.x, spot.y - 14 * spot.k, 30), end: Math.max(16, 74 * spot.k * KINDS[e.order.kind].size), land: (x, y) => { put(); ring(x, y, 34); sparkle(x, y, 6, 8) } }); after(FLIGHT + 60, put) } else put()
          })
          clock[e.slot] = at + 700
        } else if (e.type === 'next') {
          after(clock[e.slot], () => {
            const show = () => { setShown((v) => ({ ...v, active: v.active.map((o, i) => (i === e.slot ? e.order && { ...e.order, got: p.landed.get(e.order.id) ?? 0 } : o)) })); wobble(slots.current[e.slot], PRESENT, 420) }
            const box = soonBox.current?.getBoundingClientRect()
            setShown((v) => ({ ...v, active: v.active.map((o, i) => (i === e.slot ? null : o)), soon: live.current.game.queue[0] }))
            const m = mouth(e.slot)
            if (e.order && box && m) launch({ kind: e.order.kind, from: square(box.x + box.width / 2, box.y + 20, 38), to: m, end: 46, ms: 380 }); after(e.order && box && m ? 380 : 0, show)
          })
          clock[e.slot] += 460; wait[e.slot] = clock[e.slot]
        } else {
          const at = clock[e.slot], thing = g.board.items[e.id]
          if (e.from === 'tray') setShown((v) => ({ ...v, held: [...v.held, e.id] }))
          after(at, () => {
            const i = cells.current.indexOf(e.id), src = (i >= 0 ? tray.current?.children[i] : tray.current)?.getBoundingClientRect(), m = mouth(e.slot)
            setShown((v) => ({ ...v, held: v.held.filter((h) => h !== e.id) }))
            if (src && m) { const c = mid(src); launch({ kind: thing.kind, variant: thing.variant, from: square(c.x, c.y, 45), to: m, end: 40 }) }
          })
          after(at + FLIGHT, () => { arrive(e.slot, e.order); snd('order', 4) })
          clock[e.slot] = at + 130; wait[e.slot] = at + FLIGHT
        }
      }
      p.clock = clock.map((c) => now + c)
    }
    setS((v) => ({ ...v, game: next })); setGlow(null); setMsg('')
    if (id === hinted.current) stage.current?.back()
    hinted.current = null
  }, [])

  // trả món từ khay về phòng: món bay ngược lại, tới nơi mới hiện
  const giveBack = () => {
    const id = game.tray[game.tray.length - 1], it = game.board.items[id], from = tray.current?.children[cells.current.indexOf(id)]?.getBoundingClientRect()
    act(undo(game)); setName(null); sound('tray')
    if (!from || calm()) return
    setArrive(id)
    requestAnimationFrame(() => {
      const to = stage.current?.rect(id)
      if (!to) { setArrive(null); return }
      setFly((f) => [...f, { key: count.current++, kind: it.kind, variant: it.variant, from, to, end: Math.max(to.width, to.height) * 1.1, ms: 480, land: (x, y) => { setArrive(null); puff(x, y + to.height * 0.4, to.width) } }])
    })
  }
  const rescue = () => {
    const r = trayBox()
    act(stashTray(game))
    if (r) { const p = mid(r); for (const k of [-0.36, -0.18, 0, 0.18, 0.36]) sparkle(p.x + r.width * k, p.y, 5, 9) }
  }

  const showHint = (say = true) => {
    const id = hint(game)
    if (id === null) return
    setGlow(id)
    if (!stage.current?.sees(id)) { hinted.current = id; stage.current?.focus(id) }
    const fits = game.active.some((o) => o?.kind === game.board.items[id].kind)
    if (say || !fits) setMsg(fits ? `Nhặt ${KINDS[game.board.items[id].kind].name.toLowerCase()} này` : 'Dời món này để lộ món đang cần')
  }
  // để yên một lúc thì tự gợi ý, khỏi phải tìm nút
  const idle = useRef(() => {}); idle.current = () => {
    if (s.noHint || menu || glow !== null || game.status !== 'playing' || document.hidden || Date.now() - touched.current < 12000) return
    touched.current = Date.now(); showHint(false)
  }
  useEffect(() => { const t = setInterval(() => idle.current(), 1000); return () => clearInterval(t) }, [])

  const soon = game.active.length < 3 ? shown.soon : undefined
  // khay đang hiện: đồ thật trong khay cộng với món sắp nhảy vào ngăn, giữ nguyên thứ tự
  const cells = useRef<number[]>(game.tray)
  const kept = cells.current.filter((id) => game.tray.includes(id) || shown.held.includes(id)), all = [...kept, ...game.tray.filter((id) => !kept.includes(id))]
  for (let over = all.length - TRAY_SIZE; over > 0; over--) all.splice(all.findIndex((id) => !game.tray.includes(id)), 1)
  const places = useRef(new Map<number, number>())
  useLayoutEffect(() => {
    // món bên trái đi rồi thì các món còn lại trượt sang lấp chỗ
    all.forEach((id, i) => { const was = places.current.get(id), box = tray.current?.children[i]; if (was !== undefined && was !== i && box) wobble(box.querySelector('.pop'), [{ transform: `translateX(${(was - i) * (box.clientWidth + 4)}px)` }, { transform: 'translateX(-4px)', offset: 0.7 }, { transform: 'none' }], 320) })
    places.current = new Map(all.map((id, i) => [id, i]))
  })
  cells.current = all

  return <main style={{ '--wall': LEVELS[level].room.wall } as CSSProperties} onPointerDownCapture={() => { touched.current = Date.now() }}>
    <Paints /><CratePaints />
    <div className="hud" ref={hud}>
      <header>
        <div className="where"><h1 aria-label={`Màn ${level + 1}: ${LEVELS[level].name}`}>Màn {level + 1}</h1><div className="bar" role="progressbar" aria-valuemin={0} aria-valuemax={total} aria-valuenow={game.done.length} aria-label="Số ngăn đã xong"><i style={{ width: `${(100 * game.done.length) / total}%` }} /></div></div>
        <button className="round" aria-label="Gợi ý" disabled={game.status !== 'playing'} onClick={() => showHint()}><Glyph d="M9 18h6M10 21.500h4M8 14.500a6.5 6.5 0 1 1 8 0c-.7.6-1 1.2-1 2H9c0-.8-.3-1.4-1-2" /></button>
        <button className="round" aria-label="Cài đặt" onClick={() => { setSure(null); setMenu(true) }}><Glyph d="M4 7h9M19 7h1M4 17h1M11 17h9M16 4.500v5M8 14.500v5" /></button>
      </header>

      <section className="drawers" aria-label="Ngăn kéo đang cần đồ">
        {shown.active.map((o, i) => <div key={i} className={`drawer ${o ? '' : 'empty'}`} ref={(e) => { slots.current[i] = e }}>
          <Crate icon={o && <div key={o.id} className="rise"><Icon kind={o.kind} /></div>} tab={o ? <span className="count" key={`${o.id}-${o.got}`} data-got={o.got || undefined} aria-label={`${o.got} trên ${o.need}`}>{o.got}/{o.need}</span> : null}>
            <strong>{o ? KINDS[o.kind].name : 'Xong'}</strong></Crate>
          {stamp?.slot === i && <div className="stamp" key={stamp.n}><Glyph d="M5 13l4.500 4.500L19 7" /></div>}
        </div>)}
        {game.active.length < 3 && <div ref={soonBox} className="drawer soon" aria-label={soon ? `Sắp tới: ${KINDS[soon.kind].name}` : 'Không còn ngăn nào nữa'}>
          <Crate icon={soon && <div key={soon.id} className="rise"><Icon kind={soon.kind} /></div>}><strong>{soon ? 'Sắp tới' : 'Hết rồi'}</strong></Crate></div>}
      </section>

      <div className={`tray ${left <= 1 && game.status === 'playing' ? 'low' : ''}`} ref={tray} aria-label={`Khay chờ, còn ${left} ô`}>
        {Array.from({ length: TRAY_SIZE }, (_, i) => {
          const id = all[i], it = game.board.items[id], back = it && id === game.tray[game.tray.length - 1] && !shown.held.length && canUndo(game)
          return <div key={i} className="cell">
            {it && <div key={`mon-${id}`} className={`pop ${places.current.has(id) ? '' : 'new'}`}><Icon kind={it.kind} variant={it.variant} /></div>}
            {back && <button className="undo" aria-label={`Trả ${KINDS[it.kind].name.toLowerCase()} về chỗ cũ`} onClick={giveBack}><Glyph d="M9 7L4 12l5 5M4.500 12H20" /></button>}
            {name?.id === id && it && <span className="name" key={`ten-${name.n}`}>{KINDS[it.kind].name}</span>}
          </div>
        })}
      </div>
      {/* không hiện chữ trên màn hình; câu này chỉ để trình đọc màn hình đọc lên */}
      <p className="unseen" role="status">{msg || (left === 1 && game.status === 'playing' ? 'Khay còn 1 ô' : '')}</p>
    </div>

    <div className="room" ref={room}>
      <Stage api={stage} top={top} room={LEVELS[level].room} game={game} orders={total} glow={glow ?? guide} shake={blocked?.id ?? null} blockers={blocked?.by ?? []} onTap={onTap} onPeek={peeked} done={shown.done} onView={setFull} onMove={learn} arrive={arrive} />
      {game.status !== 'playing' && <div className={`veil ${game.status}`}><div className="card" role="dialog" aria-modal="true" aria-labelledby="t">
        {game.status === 'won' ? <>
          <h2 id="t">{LEVELS[level].name} gọn rồi!</h2><p>{game.board.items.length} món trong {clock(s.secs)}{game.rescues ? '' : ', không cần cất khay lần nào'}.</p>
          <div className="row">{level < LEVELS.length - 1 ? <button onClick={() => begin(level + 1, 3)}>Sang màn {level + 2}</button> : <button onClick={() => begin(0, 3)}>Chơi lại từ đầu</button>}<button onClick={() => begin(level, s.seed + 1)}>Chơi lại màn này</button></div>
        </> : <>
          <h2 id="t">Khay đầy mất rồi</h2><p>Không còn món nào bỏ được vào ngăn kéo. Bạn đã xong {game.done.length}/{total} ngăn.</p>
          <div className="row"><button onClick={rescue}>Cất khay để chơi tiếp</button><button onClick={() => begin(level, s.seed + 1)}>Xáo lại màn</button></div>
          {canUndo(game) && <button className="plain" onClick={giveBack}>Hoàn tác món vừa nhặt</button>}
          <small>5 món được cất vào tủ, tự ra khi có ngăn cần. Bản thật: lần đầu mỗi màn miễn phí, sau đó xem quảng cáo hoặc dùng xu.</small>
        </>}
      </div></div>}
    </div>

    {menu && <div className="veil over-all" onClick={(e) => e.target === e.currentTarget && setMenu(false)}><div className="card" role="dialog" aria-modal="true" aria-labelledby="m">
      <h2 id="m">Tiệm đồ cũ của bà</h2>
      <nav aria-label="Chọn màn">{LEVELS.map((l, i) => <button key={l.name} aria-current={i === level} onClick={() => (i === level ? setMenu(false) : risky(`m${i}`, () => begin(i, 1 + Math.floor(Math.random() * 9999))))}><b>{i + 1}</b> {sure === `m${i}` ? 'Bỏ ván này? Bấm lần nữa' : l.name}<small>{i === level ? 'đang chơi' : `${l.items} món`}</small></button>)}</nav>
      <div className="menu">
        <button role="switch" aria-checked={!s.mute} onClick={() => setS({ ...s, mute: !s.mute })}>Âm thanh<i /></button>
        <button role="switch" aria-checked={!s.noHint} onClick={() => setS({ ...s, noHint: !s.noHint })}>Tự gợi ý khi để yên<i /></button>
        <button role="switch" aria-checked={motionOf(s.calm) === 'full'} onClick={() => setS({ ...s, calm: motionOf(s.calm) === 'full' })}>Hiệu ứng chuyển động<i /></button>
        <button onClick={() => risky('xao', () => begin(level, s.seed + 1))}>{sure === 'xao' ? 'Bỏ ván này? Bấm lần nữa' : 'Xáo lại màn này'}</button>
        {!full && game.status === 'playing' && <button onClick={() => { setMenu(false); stage.current?.overview() }}>Xem toàn cảnh căn phòng</button>}
        <Install />
      </div>
      <div className="row"><button onClick={() => setMenu(false)}>Chơi tiếp</button></div>
    </div></div>}
    {lesson && <Hand key={lesson === 'tap' ? `tap${aim}` : lesson} gesture={lesson}
      at={() => (lesson === 'tap' ? (aim !== null && stage.current ? stage.current.spot(aim) : null) : stage.current?.middle() ?? null)}
      from={source >= 0 ? () => { const r = slots.current[source]?.getBoundingClientRect(); return r ? { x: r.x + r.width / 2, y: r.y + 30 } : null } : undefined} />}
    <canvas className="fx" ref={mount} aria-hidden="true" />
    {fly.map((f) => <Flyer key={f.key} f={f} end={() => setFly((l) => l.filter((x) => x.key !== f.key))} />)}
  </main>
}
