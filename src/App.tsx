import { useCallback, useEffect, useLayoutEffect, useRef, useState, type CSSProperties } from 'react'
import { canUndo, hint, stashTray, tap, TRAY_SIZE, undo, type Game } from './engine/game'
import { createLevel, LEVELS } from './engine/levels'
import { KINDS, type Kind } from './engine/kinds'
import { Crate, CratePaints } from './Crate'
import { Install } from './Install'
import { cheer, GULP, JOLT, mount, party, puff, ring, sparkle, trail, wobble, calm } from './fx'
import { Hand, type Gesture } from './Hand'
import { Icon, Paints } from './Shape'
import { play } from './sound'
import { Stage, type StageApi } from './Stage'

const KEY = 'tiem-do-cu-demo-v8'
interface Save { level: number; seed: number; game: Game; secs: number; mute: boolean; noHint?: boolean }
interface Hot { ready?(f: (d: { save?: Save }) => void): void; snapshot?(f: () => { save: Save }): void; data?: { save?: Save } }
const hot = () => (window as unknown as { claude?: { hot?: Hot } }).claude?.hot

const fresh = (level: number, seed: number, mute = false, noHint = false): Save => ({ level, seed, game: createLevel(level, seed), secs: 0, mute, noHint })
export function load(): Save {
  try { const s = JSON.parse(localStorage.getItem(KEY)!) as Save; if (s.game.board.items.length && LEVELS[s.level]) return s } catch { /* chưa có bản lưu */ }
  return fresh(0, 3)
}
const clock = (s: number) => `${Math.floor(s / 60)} phút ${s % 60} giây`
const Glyph = ({ d }: { d: string }) => <svg className="glyph" viewBox="0 0 24 24" aria-hidden="true"><path d={d} fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" /></svg>
interface Fly { key: number; kind: Kind; variant: number; from: DOMRect; to: DOMRect; back?: boolean; land?(x: number, y: number): void }
/** thời gian một món bay; style.css dùng cùng số này để ngăn và khay đợi món tới */
const FLIGHT = 430
const mid = (r: DOMRect) => ({ x: r.x + r.width / 2, y: r.y + r.height / 2 })

/** Món bay theo đường cong: nhún lấy đà, vút lên, thu nhỏ dần rồi rơi vào chỗ, kéo theo vệt sao. */
function Flyer({ f, end }: { f: Fly; end(): void }) {
  const ref = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const a = mid(f.from), b = mid(f.to), s = Math.max(f.from.width, f.from.height) * 1.1, small = (Math.max(f.to.width, f.to.height) * (f.back ? 1.1 : 0.9)) / s
    const el = ref.current!, lift = Math.min(90, 34 + Math.abs(a.y - b.y) * 0.16), side = (b.x - a.x) * 0.12
    el.style.width = el.style.height = `${s}px`
    const t0 = performance.now(), ms = calm() ? 1 : FLIGHT
    let raf = 0, seen = 0
    const loop = (now: number) => {
      const t = Math.max(0, Math.min(1, (now - t0) / ms)), go = Math.max(0, (t - 0.12) / 0.88), e = go < 0.5 ? 2 * go * go : 1 - (2 - 2 * go) ** 2 / 2
      const hop = Math.sin(Math.PI * e), x = a.x + (b.x - a.x) * e - side * hop, y = a.y + (b.y - a.y) * e - lift * hop
      const k = (1 + (small - 1) * e) * (1 + 0.16 * hop), squash = t < 0.12 ? Math.sin((t / 0.12) * Math.PI) * 0.14 : 0
      el.style.transform = `translate(${x - s / 2}px,${y - s / 2}px) scale(${k * (1 + squash)},${k * (1 - squash)}) rotate(${hop * (b.x > a.x ? 9 : -9)}deg)`
      if (go > 0.05 && t < 1 && now - seen > 26) { seen = now; trail(x, y) }
      if (t < 1) raf = requestAnimationFrame(loop); else { f.land?.(b.x, b.y); end() }
    }
    loop(t0)
    raf = requestAnimationFrame(loop)
    return () => cancelAnimationFrame(raf)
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
  const count = useRef(0), hinted = useRef<number | null>(null)
  const [sure, setSure] = useState<string | null>(null)
  const { game, level } = s
  const total = game.done.length + game.queue.length + game.active.filter(Boolean).length
  const left = TRAY_SIZE - game.tray.length
  const sound = (n: Parameters<typeof play>[0]) => { if (!s.mute) play(n) }

  const live = useRef(s); live.current = s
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
    if (game.status === 'won') stage.current?.overview()
    const t = setTimeout(() => (game.status === 'won' ? party() : wobble(tray.current, JOLT, 500)), FLIGHT + 250)
    return () => clearTimeout(t)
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

  const begin = (lv: number, seed: number) => { setS(fresh(lv, seed, s.mute, s.noHint)); setGlow(null); setBlocked(null); setMsg(''); setMenu(false); setStamp(null); setName(null); touched.current = Date.now() }
  // đang chơi dở mà đổi màn hoặc xáo lại thì hỏi lại một lần
  const risky = (key: string, run: () => void) => { if (game.taps < 5 || game.status !== 'playing' || sure === key) { setSure(null); run() } else setSure(key) }
  const act = (g: Game) => { setS((v) => ({ ...v, game: g })); setGlow(null); setMsg('') }

  const onTap = useCallback((id: number) => {
    const { game: g, mute } = live.current
    const from = stage.current?.rect(id)
    const { game: next, result } = tap(g, id)
    const snd = (n: Parameters<typeof play>[0]) => { if (!mute) play(n) }
    if (result.type === 'ignored') return
    if (result.type === 'blocked') { snd('blocked'); setBlocked({ id, by: result.by, n: count.current++ }); setMsg('Món này đang bị đè, dọn món viền cam trước'); for (const b of result.by) { const p = stage.current!.spot(b); ring(p.x, p.y, 34, '#ff8a3d') } return }
    if (result.type === 'full') { snd('blocked'); setBlocked({ id, by: [], n: count.current++ }); setMsg('Khay đầy, tìm món cho ngăn kéo'); wobble(tray.current, JOLT, 420); return }
    const to = (result.type === 'order' ? slots.current[result.slot] : tray.current?.children[result.index])?.getBoundingClientRect()
    const it = g.board.items[id]
    if (from && to) {
      const p = mid(from); puff(p.x, from.bottom - from.height * 0.12, from.width)
      const box = result.type === 'order' ? slots.current[result.slot] : tray.current
      setFly((f) => [...f, { key: count.current++, kind: it.kind, variant: it.variant, from, to, land: (x, y) => {
        wobble(box, result.type === 'order' ? GULP : [{ transform: 'none' }, { transform: 'translateY(3px)', offset: 0.35 }, { transform: 'none' }], result.type === 'order' ? 380 : 220)
        if (result.type !== 'order') return
        if (result.completed) cheer(x, y); else sparkle(x, y - 18)
      } }])
    }
    snd(next.status === 'won' ? 'win' : next.status === 'stuck' ? 'stuck' : result.type === 'tray' ? 'tray' : result.completed ? 'done' : 'order')
    setName(result.type === 'tray' ? { id, n: count.current++ } : null)
    if (result.type === 'order' && result.completed) setStamp({ slot: result.slot, n: count.current++ })
    setS((v) => ({ ...v, game: next })); setGlow(null); setMsg('')
    if (id === hinted.current) stage.current?.back()
    hinted.current = null
  }, [])

  // trả món từ khay về phòng: món bay ngược lại, tới nơi mới hiện
  const giveBack = () => {
    const id = game.tray[game.tray.length - 1], it = game.board.items[id], from = tray.current?.children[game.tray.length - 1]?.getBoundingClientRect()
    act(undo(game)); setName(null); sound('tray')
    if (!from || calm()) return
    setArrive(id)
    requestAnimationFrame(() => {
      const to = stage.current?.rect(id)
      if (!to) { setArrive(null); return }
      setFly((f) => [...f, { key: count.current++, kind: it.kind, variant: it.variant, from, to, back: true, land: (x, y) => { setArrive(null); puff(x, y + to.height * 0.4, to.width) } }])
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

  const soon = game.active.length < 3 ? game.queue[0] : undefined

  return <main style={{ '--wall': LEVELS[level].room.wall } as CSSProperties} onPointerDownCapture={() => { touched.current = Date.now() }}>
    <Paints /><CratePaints />
    <div className="hud" ref={hud}>
      <header>
        <div className="where"><h1 aria-label={`Màn ${level + 1}: ${LEVELS[level].name}`}>Màn {level + 1}</h1><div className="bar" role="progressbar" aria-valuemin={0} aria-valuemax={total} aria-valuenow={game.done.length} aria-label="Số ngăn đã xong"><i style={{ width: `${(100 * game.done.length) / total}%` }} /></div></div>
        <button className="round" aria-label="Gợi ý" disabled={game.status !== 'playing'} onClick={() => showHint()}><Glyph d="M9 18h6M10 21.500h4M8 14.500a6.5 6.5 0 1 1 8 0c-.7.6-1 1.2-1 2H9c0-.8-.3-1.4-1-2" /></button>
        <button className="round" aria-label="Cài đặt" onClick={() => { setSure(null); setMenu(true) }}><Glyph d="M4 7h9M19 7h1M4 17h1M11 17h9M16 4.500v5M8 14.500v5" /></button>
      </header>

      <section className="drawers" aria-label="Ngăn kéo đang cần đồ">
        {game.active.map((o, i) => <div key={i} className={`drawer ${o ? '' : 'empty'}`} ref={(e) => { slots.current[i] = e }}>
          <Crate icon={o && <div key={o.id} className="rise"><Icon kind={o.kind} /></div>} tab={o ? <span className="count" key={`${o.id}-${o.got}`} data-got={o.got || undefined} aria-label={`${o.got} trên ${o.need}`}>{o.got}/{o.need}</span> : null}>
            <strong>{o ? KINDS[o.kind].name : 'Xong'}</strong></Crate>
          {stamp?.slot === i && <div className="stamp" key={stamp.n}><Glyph d="M5 13l4.500 4.500L19 7" /></div>}
        </div>)}
        {game.active.length < 3 && <div className="drawer soon" aria-label={soon ? `Sắp tới: ${KINDS[soon.kind].name}` : 'Không còn ngăn nào nữa'}>
          <Crate icon={soon && <div key={soon.id} className="rise"><Icon kind={soon.kind} /></div>}><strong>{soon ? 'Sắp tới' : 'Hết rồi'}</strong></Crate></div>}
      </section>

      <div className={`tray ${left <= 1 && game.status === 'playing' ? 'low' : ''}`} ref={tray} aria-label={`Khay chờ, còn ${left} ô`}>
        {Array.from({ length: TRAY_SIZE }, (_, i) => {
          const id = game.tray[i], it = game.board.items[id], back = it && i === game.tray.length - 1 && canUndo(game)
          return <div key={i} className="cell">
            {it && <div key={`mon-${id}`} className="pop"><Icon kind={it.kind} variant={it.variant} /></div>}
            {back && <button className="undo" aria-label={`Trả ${KINDS[it.kind].name.toLowerCase()} về chỗ cũ`} onClick={giveBack}><Glyph d="M9 7L4 12l5 5M4.500 12H20" /></button>}
            {name?.id === id && it && <span className="name" key={`ten-${name.n}`}>{KINDS[it.kind].name}</span>}
          </div>
        })}
      </div>
      {/* không hiện chữ trên màn hình; câu này chỉ để trình đọc màn hình đọc lên */}
      <p className="unseen" role="status">{msg || (left === 1 && game.status === 'playing' ? 'Khay còn 1 ô' : '')}</p>
    </div>

    <div className="room" ref={room}>
      <Stage api={stage} top={top} room={LEVELS[level].room} game={game} orders={total} glow={glow ?? guide} shake={blocked?.id ?? null} blockers={blocked?.by ?? []} onTap={onTap} onPeek={peeked} onView={setFull} onMove={learn} arrive={arrive} />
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
