import { useCallback, useEffect, useRef, useState } from 'react'
import { addTraySlots, canUndo, hint, tap, TRAY_MAX, undo, type Game } from './engine/game'
import { createLevel, LEVELS } from './engine/levels'
import { KINDS, type Kind } from './engine/kinds'
import { Install } from './Install'
import { Icon } from './Shape'
import { play } from './sound'
import { Stage, type StageApi } from './Stage'

const KEY = 'tiem-do-cu-demo-v1'
interface Save { level: number; seed: number; game: Game; secs: number; mute: boolean }
interface Hot { ready?(f: (d: { save?: Save }) => void): void; snapshot?(f: () => { save: Save }): void; data?: { save?: Save } }
const hot = () => (window as unknown as { claude?: { hot?: Hot } }).claude?.hot

const fresh = (level: number, seed: number, mute = false): Save => ({ level, seed, game: createLevel(level, seed), secs: 0, mute })
export function load(): Save {
  try { const s = JSON.parse(localStorage.getItem(KEY)!) as Save; if (s.game.board.items.length && LEVELS[s.level]) return s } catch { /* chưa có bản lưu */ }
  return fresh(0, 3)
}
const clock = (s: number) => `${Math.floor(s / 60)} phút ${s % 60} giây`
interface Fly { key: number; kind: Kind; variant: number; from: DOMRect; to: DOMRect }

function Flyer({ f, end }: { f: Fly; end(): void }) {
  const ref = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const { from: a, to: b } = f
    const s = Math.max(a.width, a.height), cx = a.x + a.width / 2, cy = a.y + a.height / 2, tx = b.x + b.width / 2, ty = b.y + b.height / 2
    const at = (x: number, y: number, k: number) => `translate(${x - s / 2}px,${y - s / 2}px) scale(${k})`
    ref.current!.style.width = ref.current!.style.height = `${s}px`
    const an = ref.current!.animate([{ transform: at(cx, cy, 1) }, { transform: at((cx + tx) / 2, Math.min(cy, ty) + Math.abs(cy - ty) * 0.35, 1.15) }, { transform: at(tx, ty, 0.5) }], { duration: matchMedia('(prefers-reduced-motion:reduce)').matches ? 1 : 340, easing: 'ease-in', fill: 'forwards' })
    an.onfinish = end
  }, [])
  return <div className="flyer" ref={ref}><Icon kind={f.kind} variant={f.variant} /></div>
}

export function App({ initial }: { initial: Save }) {
  const [s, setS] = useState(initial)
  const [glow, setGlow] = useState<number | null>(null)
  const [blocked, setBlocked] = useState<{ id: number; by: number[]; n: number } | null>(null)
  const [msg, setMsg] = useState('')
  const [fly, setFly] = useState<Fly[]>([])
  const stage = useRef<StageApi>(null), slots = useRef<(HTMLElement | null)[]>([]), tray = useRef<HTMLDivElement>(null)
  const count = useRef(0)
  const { game, level } = s
  const total = game.done.length + game.queue.length + game.active.filter(Boolean).length
  const left = game.traySize - game.tray.length
  const sound = (n: Parameters<typeof play>[0]) => { if (!s.mute) play(n) }

  const live = useRef(s); live.current = s
  useEffect(() => {
    hot()?.snapshot?.(() => ({ save: live.current }))
    const t = setInterval(() => { if (!document.hidden) setS((v) => (v.game.status === 'playing' ? { ...v, secs: v.secs + 1 } : v)) }, 1000)
    return () => clearInterval(t)
  }, [])
  useEffect(() => { try { localStorage.setItem(KEY, JSON.stringify(s)) } catch { /* không lưu được thì vẫn chơi bình thường */ } }, [s])
  useEffect(() => { if (blocked) { const t = setTimeout(() => setBlocked(null), 1100); return () => clearTimeout(t) } }, [blocked])

  useEffect(() => { if (game.status === 'won') stage.current?.overview() }, [game.status])

  // hướng dẫn: ba món đầu của màn 1 tự sáng lên
  const guide = level === 0 && game.taps < 3 ? hint(game) : null
  const text = msg || (level === 0 && game.taps < 3 ? 'Chạm món đồ khớp với hình trên ngăn kéo' : level === 0 && game.taps < 6 ? 'Món chưa cần sẽ nằm chờ ở khay' : left === 1 ? 'Khay còn 1 ô trống' : '')

  const begin = (lv: number, seed: number) => { setS(fresh(lv, seed, s.mute)); setGlow(null); setBlocked(null); setMsg('') }
  const act = (g: Game) => { setS((v) => ({ ...v, game: g })); setGlow(null); setMsg('') }

  const onTap = useCallback((id: number) => {
    const { game: g, mute } = live.current
    const from = stage.current?.rect(id)
    const { game: next, result } = tap(g, id)
    const snd = (n: Parameters<typeof play>[0]) => { if (!mute) play(n) }
    if (result.type === 'ignored') return
    if (result.type === 'blocked') { snd('blocked'); setBlocked({ id, by: result.by, n: count.current++ }); setMsg('Món này đang bị đè. Dọn món viền vàng trước nhé'); return }
    if (result.type === 'full') { snd('blocked'); setBlocked({ id, by: [], n: count.current++ }); setMsg('Khay đầy. Vẫn còn món bỏ được vào ngăn kéo'); return }
    const to = (result.type === 'order' ? slots.current[result.slot] : tray.current?.children[result.index])?.getBoundingClientRect()
    const it = g.board.items[id]
    if (from && to) setFly((f) => [...f, { key: count.current++, kind: it.kind, variant: it.variant, from, to }])
    snd(next.status === 'won' ? 'win' : next.status === 'stuck' ? 'stuck' : result.type === 'tray' ? 'tray' : result.completed ? 'done' : 'order')
    setS((v) => ({ ...v, game: next })); setGlow(null); setMsg('')
  }, [])

  const showHint = () => {
    const id = hint(game)
    if (id === null) return
    setGlow(id); stage.current?.focus(id)
    const fits = game.active.some((o) => o?.kind === game.board.items[id].kind)
    setMsg(fits ? `Nhặt ${KINDS[game.board.items[id].kind].name.toLowerCase()} này` : 'Dời món này để lộ món đang cần')
  }

  return <main>
    <header>
      <h1>Tiệm đồ cũ của bà</h1>
      <nav aria-label="Chọn màn">{LEVELS.map((l, i) => <button key={l.name} aria-current={i === level} aria-label={`Màn ${i + 1}: ${l.name}`} onClick={() => begin(i, 1 + Math.floor(Math.random() * 9999))}>{i + 1}</button>)}</nav>
      <p><b>{LEVELS[level].name}</b> {game.done.length}/{total} ngăn</p>
      <Install />
      <button className="link" aria-pressed={!s.mute} onClick={() => setS({ ...s, mute: !s.mute })}>{s.mute ? 'Bật tiếng' : 'Tắt tiếng'}</button>
    </header>

    <section className="drawers" aria-label="Ngăn kéo đang cần đồ">
      {game.active.map((o, i) => <div key={i} className="drawer" ref={(e) => { slots.current[i] = e }}>
        {o ? <div className="label" key={o.id}><Icon kind={o.kind} /><div><strong>{KINDS[o.kind].name}</strong><span className="pips" aria-label={`${o.got} trên ${o.need}`}>{Array.from({ length: o.need }, (_, n) => <i key={n} className={n < o.got ? 'on' : ''} />)}</span></div></div> : <em>Đã xong</em>}
      </div>)}
    </section>
    <div className={`tray ${left <= 1 ? 'low' : ''}`} ref={tray} aria-label={`Khay chờ, còn ${left} ô`}>
      {Array.from({ length: game.traySize }, (_, i) => { const id = game.tray[i]; const it = game.board.items[id]; return <div key={i} className="cell">{it && <div key={id} className="pop"><Icon kind={it.kind} variant={it.variant} /></div>}</div> })}
    </div>

    <div className="room">
      <Stage api={stage} game={game} orders={total} glow={glow ?? guide} shake={blocked?.id ?? null} blockers={blocked?.by ?? []} onTap={onTap} />
      <p className="toast" role="status" hidden={!text}>{text}</p>
      <div className="zoom"><button aria-label="Phóng to" onClick={() => stage.current?.zoom(1.4)}>+</button><button aria-label="Thu nhỏ" onClick={() => stage.current?.zoom(1 / 1.4)}>−</button></div>
      {game.status !== 'playing' && <div className={`veil ${game.status}`}><div className="card" role="dialog" aria-modal="true" aria-labelledby="t">
        {game.status === 'won' ? <>
          <h2 id="t">{LEVELS[level].name} gọn rồi!</h2><p>{game.board.items.length} món trong {clock(s.secs)}{game.traySize > 5 ? '' : ', không cần thêm ô khay'}.</p>
          <div className="row">{level < LEVELS.length - 1 ? <button onClick={() => begin(level + 1, 3)}>Sang màn {level + 2}</button> : <button onClick={() => begin(0, 3)}>Chơi lại từ đầu</button>}<button onClick={() => begin(level, s.seed + 1)}>Chơi lại màn này</button></div>
        </> : <>
          <h2 id="t">Khay đầy mất rồi</h2><p>Không còn món nào bỏ được vào ngăn kéo. Bạn đã xong {game.done.length}/{total} ngăn.</p>
          <div className="row">{canUndo(game) && <button onClick={() => act(undo(game))}>Hoàn tác</button>}{game.traySize < TRAY_MAX && <button onClick={() => act(addTraySlots(game))}>Thêm 2 ô</button>}<button onClick={() => begin(level, s.seed + 1)}>Xáo lại màn</button></div>
          {game.traySize < TRAY_MAX && <small>Bản thật: thêm ô bằng quảng cáo hoặc xu.</small>}
        </>}
      </div></div>}
    </div>

    <footer>
      <button onClick={showHint} disabled={game.status !== 'playing'}>Gợi ý</button>
      <button onClick={() => { act(undo(game)); sound('tray') }} disabled={!canUndo(game)}>Hoàn tác {game.undoLeft}</button>
      <button onClick={() => stage.current?.overview()}>Toàn cảnh</button>
      <button onClick={() => begin(level, s.seed + 1)}>Xáo lại</button>
    </footer>
    {fly.map((f) => <Flyer key={f.key} f={f} end={() => setFly((l) => l.filter((x) => x.key !== f.key))} />)}
  </main>
}
