import { useCallback, useEffect, useLayoutEffect, useRef, useState, type CSSProperties } from 'react'
import { canUndo, hint, magnetPicks, stashTray, tap, TRAY_SIZE, undo, type Game, type Order } from './engine/game'
import { createLevel, LEVELS } from './engine/levels'
import { KINDS, type Kind } from './engine/kinds'
import { pic } from './art'
import { Bagful, Coin, Face, Fill, Flame, Icon, Sign, Switches } from './bits'
import { adLeft, chestPrice, pity, keepStreak, lose, onSale, PRICE, reward, use, type Meta } from './engine/meta'
import { opened } from './engine/unlock'
import { Offer } from './Offer'
import { End, Panel } from './Panel'
import { calm, cheer, flow, GULP, HOORAY, JOLT, mount, party, PRESENT, puff, ring, setMotion, motionOf, shout, sparkle, trail, wobble, type Ribbon } from './fx'
import { Hand, type Gesture } from './Hand'
import { after as later, start, stop, time, type System } from './loop'
import { thud } from './engine/music'
import { duck, play } from './sound'
import { Stage, type StageApi } from './Stage'

export interface Run { level: number; seed: number; game: Game; secs: number; ad?: boolean }
export const fresh = (level: number, seed: number): Run => ({ level, seed, game: createLevel(level, seed), secs: 0 })
const time2 = (s: number) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`
const COLORS = ['xanh', 'hong', 'vang']
/** ván đang chơi dở */
export const RUN = 'meo-don-nha-van'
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
    const tail: Ribbon = { c: KINDS[f.kind].color, w: Math.max(13, Math.min(30, s * 0.42)), pts: [] }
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
  return <div className="flyer" ref={ref}><Icon kind={f.kind} /></div>
}

/** Người chơi đã tự làm được động tác nào thì bàn tay thôi chỉ động tác đó. */
const KNOWN = 'tiem-do-cu-tay'
const known = (): Partial<Record<Gesture, boolean>> => { try { return JSON.parse(localStorage.getItem(KNOWN)!) ?? {} } catch { return {} } }

export interface PlayProps { initial: Run; meta: Meta; setMeta(f: (m: Meta) => Meta): void; onWon(r: Run): void; onHome(): void; onNext(): void
  /** mở hộp mua; mở cửa hàng; xem quảng cáo rồi làm tiếp */
  onBuy(id: string): void; onShop(): void; onAd(then: () => void): void
  /** đang có lớp khác đè lên thì ngừng gợi ý */
  busy: boolean }
export function Play({ initial, meta, setMeta, onWon, onHome, onNext, onBuy, onShop, onAd, busy }: PlayProps) {
  const [s, setS] = useState(initial)
  const [quit, setQuit] = useState(false)
  const pulling = useRef(false)
  const [prize, setPrize] = useState<ReturnType<typeof reward> | null>(null)
  const [glow, setGlow] = useState<number | null>(null)
  const [blocked, setBlocked] = useState<{ id: number; by: number[]; n: number } | null>(null)
  const [msg, setMsg] = useState('')
  const [fly, setFly] = useState<Fly[]>([])
  const [menu, setMenu] = useState(false)
  const [full, setFull] = useState(true)
  const [title, setTitle] = useState(true)
  const [name, setName] = useState<{ id: number; n: number } | null>(null)
  const [top, setTop] = useState(0)
  const hud = useRef<HTMLDivElement>(null), room = useRef<HTMLDivElement>(null), touched = useRef(Date.now())
  const [stamp, setStamp] = useState<{ slot: number; n: number } | null>(null)
  const [knows, setKnows] = useState(known)
  const learn = useCallback((g: Gesture) => setKnows((k) => { if (k[g]) return k; const n = { ...k, [g]: true }; try { localStorage.setItem(KNOWN, JSON.stringify(n)) } catch { /* không lưu được thì lần sau chỉ lại */ } return n }), [])
  const [arrive, setArrive] = useState<number | null>(null)
  const [ready, setReady] = useState(false)
  const trayBox = () => tray.current?.getBoundingClientRect()
  const stage = useRef<StageApi>(null), slots = useRef<(HTMLElement | null)[]>([]), tray = useRef<HTMLDivElement>(null)
  const soonBox = useRef<HTMLDivElement>(null), bar = useRef<HTMLDivElement>(null)
  const count = useRef(0), hinted = useRef<number | null>(null)
  const [sure, setSure] = useState<string | null>(null)
  const { game, level } = s
  /* Luật chơi đổi ngay khi chạm; phần hình diễn lại từng bước: món đáp xuống, ngăn đầy, bay lên kệ, ngăn mới, đồ trong khay nhảy vào.
   * shown là những gì đang hiện; diễn xong thì khớp lại với game. */
  const [shown, setShown] = useState<{ active: (Order | null)[]; soon?: Order; done: number; held: number[] }>({ active: game.active, soon: game.queue[0], done: game.done.length, held: [] })
  const stageplay = useRef({ run: 0, waiting: 0, landed: new Map<number, number>(), clock: [0, 0, 0], combo: 0, last: 0 })
  const settle = (g: Game) => { stageplay.current.landed.clear(); setShown({ active: g.active, soon: g.queue[0], done: g.done.length, held: [] }) }
  const after = (ms: number, f: () => void) => {
    const p = stageplay.current, run = p.run
    p.waiting++
    later(calm() ? 0 : ms, () => { if (p.run !== run) return; f(); if (--p.waiting === 0) settle(live.current.game) })
  }
  const total = game.done.length + game.queue.length + game.active.filter(Boolean).length
  const left = TRAY_SIZE - game.tray.length

  const live = useRef({ ...s, meta }); live.current = { ...s, meta }
  useLayoutEffect(() => setMotion(motionOf(meta.calm)), [meta.calm])
  useEffect(() => {
    const t = setInterval(() => { if (!document.hidden) setS((v) => (v.game.status === 'playing' ? { ...v, secs: v.secs + 1 } : v)) }, 1000)
    return () => clearInterval(t)
  }, [])
  useEffect(() => { try { localStorage.setItem(RUN, JSON.stringify(s)) } catch { /* không lưu được thì vẫn chơi bình thường */ } }, [s])
  useEffect(() => { if (stamp) { const t = setTimeout(() => setStamp(null), 1100); return () => clearTimeout(t) } }, [stamp])
  useEffect(() => { if (blocked) { const t = setTimeout(() => setBlocked(null), 1100); return () => clearTimeout(t) } }, [blocked])

  useEffect(() => {
    if (game.status === 'playing') return
    if (game.status === 'won') { duck(4800); play('win', { wait: 1650 }); play('popper', { wait: 1700 }); [0, 1, 2].slice(0, prize?.stars ?? 3).forEach((i) => play('star', { step: i * 2, wait: 3150 + i * 300 })) } // khớp lúc từng sao đáp xuống, xem .crown trong style.css
    else { duck(2600); play('stuck', { wait: FLIGHT + 250 }) }
    const o = setTimeout(() => { if (game.status === 'won') stage.current?.overview() }, 1900)
    const t = setTimeout(() => (game.status === 'won' ? party() : wobble(tray.current, JOLT, 500)), game.status === 'won' ? 1700 : FLIGHT + 250)
    const u = setTimeout(() => { if (game.status === 'won') party() }, 3300) // pháo giấy lần nữa khi ba sao vừa đủ
    return () => { clearTimeout(t); clearTimeout(o); clearTimeout(u) }
  }, [game.status])
  // đợi đồ rơi xong và camera vào chỗ rồi bàn tay mới hiện
  useEffect(() => { setReady(false); setTitle(true); play('start', { wait: 250 }); const t = setTimeout(() => setReady(true), 2000), u = setTimeout(() => setTitle(false), 1900); return () => { clearTimeout(t); clearTimeout(u) } }, [game.board])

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
  const lesson: Gesture | null = !ready || menu || busy || game.status !== 'playing' ? null
    : glow !== null || guide !== null ? 'tap'
    : level !== 1 ? null
    : game.taps < 3 && !knows.pinch && touch ? 'pinch' : null
  const aim = glow ?? guide
  /** ngăn kéo đang cần món được chỉ: bàn tay đi từ đó xuống để thấy hai hình giống nhau */
  const source = level === 0 && glow === null && aim !== null ? game.active.findIndex((o) => o?.kind === game.board.items[aim].kind) : -1

  const begin = (lv: number, seed: number) => { const f = fresh(lv, seed), p = stageplay.current; p.run++; p.waiting = 0; p.clock = [0, 0, 0]; p.combo = 0; settle(f.game); setFly([]); setS(f); setGlow(null); setBlocked(null); setMsg(''); setMenu(false); setQuit(false); setPrize(null); setStamp(null); setName(null); touched.current = Date.now() }
  // đang chơi dở mà đổi màn hoặc xáo lại thì hỏi lại một lần
  const risky = (key: string, run: () => void) => { if (game.taps < 5 || game.status !== 'playing' || sure === key) { setSure(null); run() } else setSure(key) }
  const act = (g: Game) => { setS((v) => ({ ...v, game: g })); setGlow(null); setMsg('') }

  const onTap = useCallback((id: number, force = false) => {
    const { game: g } = live.current, total = g.done.length + g.queue.length + g.active.filter(Boolean).length
    const from = stage.current?.rect(id)
    const { game: next, result } = tap(g, id, force)
    if (result.type === 'ignored') return
    if (result.type === 'blocked') { play('blocked'); setBlocked({ id, by: result.by, n: count.current++ }); setMsg('Món này đang bị đè, dọn món viền cam trước'); for (const b of result.by) { const p = stage.current!.spot(b); ring(p.x, p.y, 34, '#ff8a3d') } return }
    if (result.type === 'full') { play('blocked'); setBlocked({ id, by: [], n: count.current++ }); setMsg('Khay đầy, tìm món cho ngăn kéo'); wobble(tray.current, JOLT, 420); return }
    const it = g.board.items[id], p = stageplay.current, now = time()
    const launch = (o: Omit<Fly, 'key' | 'ms' | 'variant'> & { ms?: number; variant?: number }) => setFly((f) => [...f, { variant: 0, ms: FLIGHT, ...o, key: count.current++ }])
    if (from) { const c = mid(from); puff(c.x, from.bottom - from.height * 0.12, from.width); stage.current?.nudge(id) }
    navigator.vibrate?.(8); play('pick'); play('whoosh', { wait: 110 })
    if (result.type === 'tray') {
      p.combo = 0
      play('tray', { wait: calm() ? 0 : FLIGHT }); if (next.status === 'playing' && next.tray.length === TRAY_SIZE - 1) play('low', { wait: FLIGHT + 160 })
      const cell = tray.current?.children[Math.min(TRAY_SIZE - 1, cells.current.length)]?.getBoundingClientRect()
      if (from && cell) launch({ kind: it.kind, variant: it.variant, from, to: cell, end: cell.width, land: (x, y) => { wobble(tray.current, [{ transform: 'none' }, { transform: 'translateY(6px) scale(1.02,.94)', offset: 0.3 }, { transform: 'translateY(-3px)', offset: 0.62 }, { transform: 'none' }], 300); puff(x, y + 16, 34) } })
      setName({ id, n: count.current++ })
    } else {
      setName(null)
      p.combo = now - p.last < 2800 ? p.combo + 1 : 1; p.last = now
      const combo = p.combo, slotBox = (i: number) => slots.current[i]?.getBoundingClientRect()
      const mouth = (i: number) => { const b = slotBox(i); return b && square(b.x + b.width / 2, b.y + b.height * 0.52, 40) }
      /** một món chạm miệng ngăn: ngăn nhún, số nhảy, sao bắn */
      const arrive = (slot: number, order: number, kind: Kind, step: number) => {
        play(thud(kind)); play('note', { step })
        p.landed.set(order, (p.landed.get(order) ?? 0) + 1)
        setShown((v) => ({ ...v, active: v.active.map((o) => (o?.id === order ? { ...o, got: Math.min(o.need, o.got + 1) } : o)) }))
        const m = mouth(slot); wobble(slots.current[slot], GULP, 440)
        if (m) sparkle(m.x + 20, m.y + 12, 9, 11, 0.24)
      }
      const to = mouth(result.slot)
      if (from && to) launch({ kind: it.kind, variant: it.variant, from, to, end: 40 })
      after(FLIGHT, () => { arrive(result.slot, result.order, it.kind, combo - 1); if (combo >= 3 && to) shout(to.x + 58, to.y + 8, `x${combo}`, Math.min(40, 26 + combo * 2)) })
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
            play('done', { wait: 90 })
          })
          after(at + 640, () => {
            const m = mouth(e.slot), r = bar.current?.getBoundingClientRect(), put = () => setShown((v) => (v.done > n ? v : { ...v, done: n + 1 }))
            if (m && r) { launch({ kind: e.order.kind, from: m, to: square(r.x + (r.width * (n + 1)) / total, r.y + r.height / 2, 30), end: 20, land: (x, y) => { put(); play('shelf'); ring(x, y, 30); sparkle(x, y, 7, 9); wobble(bar.current, [{ transform: 'none' }, { transform: 'scale(1.07,1.3)', offset: 0.3 }, { transform: 'none' }], 320) } }); after(FLIGHT + 60, put) } else put()
          })
          clock[e.slot] = at + 700
        } else if (e.type === 'next') {
          after(clock[e.slot], () => {
            const show = () => { setShown((v) => ({ ...v, active: v.active.map((o, i) => (i === e.slot ? e.order && { ...e.order, got: p.landed.get(e.order.id) ?? 0 } : o)) })); wobble(slots.current[e.slot], PRESENT, 420); if (e.order) play('bin') }
            const box = soonBox.current?.getBoundingClientRect()
            setShown((v) => ({ ...v, active: v.active.map((o, i) => (i === e.slot ? null : o)), soon: live.current.game.queue[0] }))
            const m = mouth(e.slot)
            if (e.order && box && m) launch({ kind: e.order.kind, from: square(box.x + box.width / 2, box.y + box.height * 0.4, 38), to: m, end: 46, ms: 380 }); after(e.order && box && m ? 380 : 0, show)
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
          after(at + FLIGHT, () => { arrive(e.slot, e.order, thing.kind, 4) })
          clock[e.slot] = at + 130; wait[e.slot] = at + FLIGHT
        }
      }
      p.clock = clock.map((c) => now + c)
    }
    setS((v) => ({ ...v, game: next })); setGlow(null)
    if (next.status === 'won') { const r = { ...live.current, game: next }; setPrize(reward(r.meta, { level: r.level, rescues: next.rescues, items: next.board.items.length, bins: next.done.length, hard: LEVELS[r.level].hard })); onWon(r) }; setMsg('')
    if (id === hinted.current) stage.current?.back()
    hinted.current = null
  }, [])

  // trả món từ khay về phòng: món bay ngược lại, tới nơi mới hiện
  const giveBack = () => {
    const id = game.tray[game.tray.length - 1], it = game.board.items[id], from = tray.current?.children[cells.current.indexOf(id)]?.getBoundingClientRect()
    act(undo(game)); setName(null); play('undo')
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
    setGlow(id); play('hint')
    if (!stage.current?.sees(id)) { hinted.current = id; stage.current?.focus(id) }
    const fits = game.active.some((o) => o?.kind === game.board.items[id].kind)
    if (say || !fits) setMsg(fits ? `Nhặt ${KINDS[game.board.items[id].kind].name.toLowerCase()} này` : 'Dời món này để lộ món đang cần')
  }
  // để yên một lúc thì tự gợi ý, khỏi phải tìm nút
  const idle = useRef(() => {}); idle.current = () => {
    if (meta.noHint || busy || menu || glow !== null || game.status !== 'playing' || document.hidden || Date.now() - touched.current < 12000) return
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
    all.forEach((id, i) => { const was = places.current.get(id), box = tray.current?.children[i]; if (was !== undefined && was !== i && box) wobble(box.querySelector('.pop'), [{ transform: `translateX(${(was - i) * box.clientWidth * 1.198}px)` }, { transform: 'translateX(-4px)', offset: 0.7 }, { transform: 'none' }], 320) })
    places.current = new Map(all.map((id, i) => [id, i]))
  })
  cells.current = all

  /** bóng đèn: tốn một gợi ý, hết thì đổi xu, hết cả xu thì mở cửa hàng */
  const askHint = () => { if (glow !== null) return; const m = use(meta, 'hint'); if (!m) { onShop(); return } setMeta(() => m); showHint() }
  const openChest = () => { const m = use(meta, 'chest', game.rescues); if (!m) { onShop(); return } setMeta(() => m); play('chest'); rescue(); later(520, () => { const ids = magnetPicks(live.current.game); ids.forEach((id, i) => later(calm() ? i * 30 : i * 190, () => { const p = stage.current?.spot(id); if (p) ring(p.x, p.y, 46, '#ff6d8a'); onTap(id, true) })) }) }
  /** hút ba món cho thùng thiếu nhiều nhất, lần lượt từng món để nhìn kịp */
  const pull = () => {
    const ids = magnetPicks(game), m = use(meta, 'magnet')
    if (!ids.length || pulling.current) return
    if (!m) { onShop(); return }
    setMeta(() => m); play('magnet'); pulling.current = true
    ids.forEach((id, i) => later(calm() ? i * 30 : i * 190, () => { const p = stage.current?.spot(id); if (p) ring(p.x, p.y, 46, '#ff6d8a'); onTap(id, true); if (i === ids.length - 1) pulling.current = false }))
  }
  /** thua hẳn: mất chuỗi, trừ khi trả xu giữ lại */
  const giveUp = (then: () => void, keep = false) => { if (keep) { const m = keepStreak(meta, level); if (!m) { onShop(); return } setMeta(() => m) } else setMeta((m) => lose(m, level)); then() }
  // mất điện: quầng sáng đi theo ngón tay, và tự tìm tới món đang được chỉ
  const lamp = useRef<HTMLDivElement>(null), shine = (x: number, y: number) => { if (lamp.current) lamp.current.style.transform = `translate(${x}px,${y}px)` }
  useEffect(() => { if (LEVELS[level].dark) { const m = stage.current?.middle(); if (m) shine(m.x, m.y) } }, [level, game.board, top])
  useEffect(() => { if (LEVELS[level].dark && aim !== null) { const t = setTimeout(() => { const p = stage.current?.spot(aim); if (p) shine(p.x, p.y) }, 700); return () => clearTimeout(t) } }, [aim])
  const { room: place, name: where, hard, dark } = LEVELS[level], chests = meta.chests > 0, close = () => setMenu(false)
  return <main style={{ '--wall': place.wall } as CSSProperties} onPointerDownCapture={() => { touched.current = Date.now() }}>
    <div className="hud" ref={hud}>
      <header>
        <h1 aria-label={`Màn ${level + 1}: ${where}`}>{level + 1}</h1>
        <div className="bar" ref={bar} role="progressbar" aria-valuemin={0} aria-valuemax={total} aria-valuenow={game.done.length} aria-label="Số thùng đã xong"><Fill p={(100 * shown.done) / total} /><span>{shown.done}/{total}</span></div>
        {opened(meta, 'hint') && <button className="round hint" aria-label="Gợi ý" disabled={game.status !== 'playing'} onClick={askHint}><Face n="den" /><em>{meta.hints || <Coin n={PRICE.hint} />}</em></button>}
        {opened(meta, 'magnet') && <button className="round mag" aria-label="Nam châm" disabled={game.status !== 'playing'} onClick={pull}><Face n="hut" /><em>{meta.magnets || <Coin n={PRICE.magnet} />}</em></button>}
        <button className="round" aria-label="Tạm nghỉ và cài đặt" onClick={() => { setSure(null); setMenu(true) }}><Face n="nghi" /></button>
      </header>

      <section className="bins" aria-label="Thùng đang cần đồ">
        {shown.active.map((o, i) => <div key={i} className={`bin ${o ? '' : 'empty'}`} ref={(e) => { slots.current[i] = e }}>
          <img src={pic(`ui-thung-${COLORS[i]}`)} alt="" />
          {o && <div key={o.id} className="peek"><Icon kind={o.kind} /></div>}
          <img className="lip" src={pic(`ui-thung-${COLORS[i]}`)} alt="" />
          {o ? <b className="count" key={`${o.id}-${o.got}`} data-got={o.got || undefined} aria-label={`${KINDS[o.kind].name}: ${o.got} trên ${o.need}`}>{o.got}/{o.need}</b> : <b className="count"><Face n="dung" /></b>}
          {stamp?.slot === i && <div className="stamp" key={stamp.n}><Face n="dung" /></div>}
        </div>)}
        {game.active.length < 3 && <div ref={soonBox} className={`bin soon ${soon ? '' : 'empty'}`} aria-label={soon ? `Sắp tới: ${KINDS[soon.kind].name}` : 'Không còn thùng nào nữa'}>
          <img src={pic('ui-thung-vang')} alt="" />{soon && <div key={soon.id} className="peek"><Icon kind={soon.kind} /></div>}<img className="lip" src={pic('ui-thung-vang')} alt="" /><b className="count">{soon ? 'Sắp tới' : 'Hết'}</b></div>}
      </section>

      <div className={`tray ${left <= 1 && game.status === 'playing' ? 'low' : ''}`} ref={tray} aria-label={`Khay chờ, còn ${left} ô`}>
        {Array.from({ length: TRAY_SIZE }, (_, i) => {
          const id = all[i], it = game.board.items[id], back = it && id === game.tray[game.tray.length - 1] && !shown.held.length && canUndo(game)
          return <div key={i} className="cell" style={{ '--i': i } as CSSProperties}>
            {it && <div key={`mon-${id}`} className={`pop ${places.current.has(id) ? '' : 'new'}`}><Icon kind={it.kind} /></div>}
            {back && <button className="undo" aria-label={`Trả ${KINDS[it.kind].name.toLowerCase()} về chỗ cũ`} onClick={giveBack}><Face n="lui" /></button>}
            {name?.id === id && it && <span className="name" key={`ten-${name.n}`}>{KINDS[it.kind].name}</span>}
          </div>
        })}
      </div>
      {/* không hiện chữ trên màn hình; câu này chỉ để trình đọc màn hình đọc lên */}
      <p className="unseen" role="status">{msg || (left === 1 && game.status === 'playing' ? 'Khay còn 1 ô' : '')}</p>
    </div>

    <div className={`room ${dark ? 'night-room' : ''}`} ref={room} onPointerMove={dark ? (e) => shine(e.clientX, e.clientY) : undefined} onPointerDown={dark ? (e) => shine(e.clientX, e.clientY) : undefined}>
      <Stage api={stage} top={top} room={place} game={game} glow={glow ?? guide} shake={blocked?.id ?? null} blockers={blocked?.by ?? []} onTap={onTap} onView={setFull} onMove={learn} arrive={arrive} />
      {dark && game.status === 'playing' && <div className="dark" ref={lamp} aria-hidden="true" />}
      {title && !busy && !menu && game.status === 'playing' && <div className={`intro ${hard ? 'hard' : ''}`} key={`${level}-${s.seed}`} aria-hidden="true"><small>{dark ? 'Mất điện! ' : ''}{hard ? 'Màn khó' : 'Màn'} {level + 1}</small><b>{where}</b></div>}
    </div>

    {game.status === 'won' && <End kind="win" art={place.art} title={level === LEVELS.length - 1 ? 'Về tới nhà rồi!' : 'Gọn gàng rồi!'} wait={2400}
      crown={<div className="crown">{[2, 1, 3].map((i) => <span key={i} className={`s${i}`}><img src={pic('sao-mo')} alt="" />{i <= (prize?.stars ?? 3) && <img className="on" src={pic('sao')} alt="" />}</span>)}</div>}>
      <ul className="facts"><li><b>{game.board.items.length}</b>món đồ</li><li><b>{time2(s.secs)}</b>thời gian</li><li><b>{total}</b>thùng đầy</li></ul>
      {meta.streak > 1 && <div className="flame"><Flame />Chuỗi thắng {meta.streak}</div>}
      {prize && <Bagful bag={{ coins: prize.coins }} xp={prize.xp} />}
      {!s.ad && prize && <button className="pill vang big" onClick={() => onAd(() => { setS((v) => ({ ...v, ad: true })); setMeta((m) => ({ ...m, coins: m.coins + prize.coins })); play('coins'); setPrize({ ...prize, coins: prize.coins * 2 }) })}>{!meta.noAds && <Sign n="phim" />}<span className="twice">Nhân đôi xu{!meta.noAds && <small>Xem một quảng cáo</small>}</span><Coin n={prize.coins * 2} /></button>}
      <button className={`pill la ${s.ad || !prize ? 'big' : ''}`} onClick={onNext}><Sign n="choi" />{level === LEVELS.length - 1 ? 'Về nhà' : 'Đi tiếp'}</button>
      <button className="text" onClick={onHome}>Màn chính</button>
    </End>}

    {game.status === 'stuck' && !quit && <Panel tone="tim" frame="may" band="bien" title="Khay đầy mất rồi!" wait={1000} onClose={() => { setQuit(true); duck(2500); play('lose') }}>
      <div className="scene night"><img className="cat sway" src={pic('meo-buon')} alt="" /></div>
      <div className="near"><b>{total - game.done.length <= 3 ? `Chỉ còn ${total - game.done.length} thùng nữa thôi!` : `Đã xong ${game.done.length}/${total} thùng`}</b><div className="bar wide"><Fill p={(100 * game.done.length) / total} /></div></div>
      {(() => { const rich = chests || meta.coins >= chestPrice(game.rescues), chest = <button key="r" className={`pill ${rich ? 'la big' : 'bien'} rescue`} onClick={openChest}><img src={pic('ruong')} alt="" /><span>Mở rương cứu<small>Cất 5 món, hút 3 món</small></span>{chests ? <em>còn {meta.chests}</em> : <Coin n={chestPrice(game.rescues)} />}</button>
        const pack = <Offer key="g" id={onSale(meta, 'start') ? 'start' : 'save'} meta={meta} onBuy={onBuy} />
        // còn xu hay rương thì mời dùng trước; hết sạch thì gói cứu lên đầu
        if (!opened(meta, 'shop')) return chest
        return rich ? [chest, pack] : [pack, chest] })()}
      {((!s.ad && adLeft(meta) > 0) || canUndo(game)) && <div className="two">{!s.ad && adLeft(meta) > 0 && <button className="pill bien" onClick={() => onAd(() => { setS((v) => ({ ...v, ad: true })); setMeta((m) => ({ ...m, ads: m.ads + 1 })); rescue() })}><Sign n="phim" />Xem ({adLeft(meta)})</button>}{canUndo(game) && <button className="pill moc" onClick={giveBack}><Sign n="lui" />Hoàn tác</button>}</div>}
    </Panel>}

    {game.status === 'stuck' && quit && <End kind="lose" art={place.art} title="Chưa dọn xong">
      <div className="bar wide"><Fill p={(100 * game.done.length) / total} /><span>{game.done.length}/{total} thùng</span></div>
      {meta.streak > 0 ? <><div className="flame"><Flame />Sắp mất chuỗi thắng {meta.streak}</div><button className="pill cam" onClick={() => giveUp(() => begin(level, s.seed + 1), true)}><Sign n="lai" />Giữ chuỗi <Coin n={PRICE.streak} /></button></> : <p>Thử lại nhé, đồ sẽ được xếp kiểu khác.</p>}
      {pity(meta, level) && <div className="note-gift"><img src={pic('ba-chao')} alt="" /><span>Bà gửi Miu một nam châm cho lần thử tới!</span></div>}
      <button className="pill la big" onClick={() => giveUp(() => begin(level, s.seed + 1))}><Sign n="lai" />Thử lại</button>
      <div className="two"><button className="pill moc" onClick={() => setQuit(false)}><Sign n="lui" />Quay lại</button><button className="pill bien" onClick={() => giveUp(() => { localStorage.removeItem(RUN); onHome() })}><Sign n="nha" />Màn chính</button></div>
    </End>}

    {menu && <Panel tone="la" frame="so" band="vang" title="Nghỉ một chút" onClose={close} crown={<img className="cat tea" src={pic('meo-tra')} alt="" />}>
      <Switches meta={meta} setMeta={setMeta} />
      <button className="pill la big" onClick={close}><Sign n="choi" />Chơi tiếp</button>
      <div className="two"><button className="pill cam" onClick={() => risky('xao', () => (game.taps ? giveUp : (f: () => void) => f())(() => begin(level, s.seed + 1)))}><Sign n="tron" />{sure === 'xao' ? (meta.streak ? 'Mất chuỗi?' : 'Chắc chưa?') : 'Xếp lại'}</button><button className="pill bien" onClick={onHome}><Sign n="nha" />Màn chính</button></div>
      {!full && game.status === 'playing' && <button className="text" onClick={() => { close(); stage.current?.overview() }}>Xem toàn cảnh</button>}
    </Panel>}
    {lesson && <Hand key={lesson === 'tap' ? `tap${aim}` : lesson} gesture={lesson}
      at={() => (lesson === 'tap' ? (aim !== null && stage.current ? stage.current.spot(aim) : null) : stage.current?.middle() ?? null)}
      from={source >= 0 ? () => { const r = slots.current[source]?.getBoundingClientRect(); return r ? { x: r.x + r.width / 2, y: r.y + r.height * 0.3 } : null } : undefined} />}
    <canvas className="fx" ref={mount} aria-hidden="true" />
    {fly.map((f) => <Flyer key={f.key} f={f} end={() => setFly((l) => l.filter((x) => x.key !== f.key))} />)}
  </main>
}
