import { useCallback, useEffect, useRef, useState } from 'react'
import { canUndo, hint, stashTray, tap, TRAY_SIZE, undo, type Game, type Order } from './engine/game'
import { createLevel, LEVELS } from './engine/levels'
import { KINDS, type Kind } from './engine/kinds'
import { Install } from './Install'
import { Icon, Paints } from './Shape'
import { play } from './sound'
import { Stage, type StageApi } from './Stage'

const KEY = 'tiem-do-cu-demo-v4'
interface Save { level: number; seed: number; game: Game; secs: number; mute: boolean }
interface Hot { ready?(f: (d: { save?: Save }) => void): void; snapshot?(f: () => { save: Save }): void; data?: { save?: Save } }
const hot = () => (window as unknown as { claude?: { hot?: Hot } }).claude?.hot

const fresh = (level: number, seed: number, mute = false): Save => ({ level, seed, game: createLevel(level, seed), secs: 0, mute })
export function load(): Save {
  try { const s = JSON.parse(localStorage.getItem(KEY)!) as Save; if (s.game.board.items.length && LEVELS[s.level]) return s } catch { /* chưa có bản lưu */ }
  return fresh(0, 3)
}
const clock = (s: number) => `${Math.floor(s / 60)} phút ${s % 60} giây`
const Glyph = ({ d }: { d: string }) => <svg className="glyph" viewBox="0 0 24 24" aria-hidden="true"><path d={d} fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" /></svg>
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
  const [menu, setMenu] = useState(false)
  const [full, setFull] = useState(false)
  const [stamp, setStamp] = useState<{ slot: number; n: number } | null>(null)
  const [knowsPeek, setKnowsPeek] = useState(false)
  const peeked = useCallback(() => { setKnowsPeek(true); setMsg('') }, [])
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

  useEffect(() => { if (game.status === 'won') stage.current?.overview() }, [game.status])

  // hướng dẫn: ba món đầu của màn 1 tự sáng lên
  const guide = level === 0 && game.taps < 3 ? hint(game) : null
  const text = msg || (level === 0 && game.taps < 3 ? 'Chạm món đồ khớp với hình trên ngăn kéo' : level === 0 && game.taps < 6 ? 'Món chưa cần sẽ nằm chờ ở khay' : left === 1 ? 'Khay còn 1 ô trống' : level === 1 && game.taps < 4 && !knowsPeek ? 'Giữ ngón tay trên một món để soi bên dưới' : '')

  const begin = (lv: number, seed: number) => { setS(fresh(lv, seed, s.mute)); setGlow(null); setBlocked(null); setMsg(''); setMenu(false); setStamp(null) }
  // đang chơi dở mà đổi màn hoặc xáo lại thì hỏi lại một lần
  const risky = (key: string, run: () => void) => { if (game.taps < 5 || game.status !== 'playing' || sure === key) { setSure(null); run() } else setSure(key) }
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
    if (result.type === 'order' && result.completed) setStamp({ slot: result.slot, n: count.current++ })
    setS((v) => ({ ...v, game: next })); setGlow(null); setMsg('')
    if (id === hinted.current) stage.current?.back()
    hinted.current = null
  }, [])

  const showHint = () => {
    const id = hint(game)
    if (id === null) return
    setGlow(id); hinted.current = id; stage.current?.focus(id)
    const fits = game.active.some((o) => o?.kind === game.board.items[id].kind)
    setMsg(fits ? `Nhặt ${KINDS[game.board.items[id].kind].name.toLowerCase()} này` : 'Dời món này để lộ món đang cần')
  }

  const upcoming = game.queue.slice(0, 2)
  const label = (o: Order) => <><Icon kind={o.kind} /><div><strong>{KINDS[o.kind].name}</strong><span className="pips" aria-label={`${o.got} trên ${o.need}`}>{Array.from({ length: o.need }, (_, n) => <i key={n} className={n < o.got ? 'on' : ''} />)}</span></div></>

  return <main>
    <Paints />
    <header>
      <button className="round" aria-label="Cài đặt" onClick={() => { setSure(null); setMenu(true) }}><Glyph d="M4 7h9M19 7h1M4 17h1M11 17h9M16 4.500v5M8 14.500v5" /></button>
      <div className="where"><h1>{LEVELS[level].name}</h1><div className="bar" role="progressbar" aria-valuemin={0} aria-valuemax={total} aria-valuenow={game.done.length} aria-label="Số ngăn đã xong"><i style={{ width: `${(100 * game.done.length) / total}%` }} /></div></div>
      <div className="next" aria-label={upcoming.length ? `Sắp cần: ${upcoming.map((o) => KINDS[o.kind].name).join(', ')}` : 'Không còn ngăn nào nữa'}>
        <span>{upcoming.length ? 'Sắp cần' : 'Ngăn cuối'}</span>{upcoming.map((o) => <Icon key={o.id} kind={o.kind} />)}
      </div>
    </header>

    <section className="drawers" aria-label="Ngăn kéo đang cần đồ">
      {game.active.map((o, i) => <div key={i} className="drawer" ref={(e) => { slots.current[i] = e }}>
        {o ? <div className="label" key={o.id}>{label(o)}</div> : <em>Đã xong</em>}
        {stamp?.slot === i && <div className="stamp" key={stamp.n}><Glyph d="M4 13l5 5L20 6" /><b>Đủ rồi!</b></div>}
      </div>)}
    </section>
    <div className={`tray ${left <= 1 ? 'low' : ''}`} ref={tray} aria-label={`Khay chờ, còn ${left} ô`}>
      {Array.from({ length: TRAY_SIZE }, (_, i) => { const id = game.tray[i]; const it = game.board.items[id]; return <div key={i} className="cell">{it && <div key={id} className="pop"><Icon kind={it.kind} variant={it.variant} /></div>}</div> })}
    </div>

    <div className="room">
      <Stage api={stage} room={LEVELS[level].room} game={game} orders={total} glow={glow ?? guide} shake={blocked?.id ?? null} blockers={blocked?.by ?? []} onTap={onTap} onPeek={peeked} onView={setFull} />
      <p className="toast" role="status" hidden={!text}>{text}</p>
      {game.status === 'playing' && <div className="tools">
        <button onClick={() => { act(undo(game)); sound('tray') }} disabled={!canUndo(game)}><Glyph d="M9 7L4 12l5 5M4.5 12H15a5 5 0 0 1 0 10h-2" /><span>Hoàn tác</span></button>
        {!full && <button onClick={() => stage.current?.overview()}><Glyph d="M9 4H4v5M15 4h5v5M9 20H4v-5M15 20h5v-5" /><span>Toàn cảnh</span></button>}
        <button className="main" onClick={showHint}><Glyph d="M9 18h6M10 21.500h4M8 14.500a6.5 6.5 0 1 1 8 0c-.7.6-1 1.2-1 2H9c0-.8-.3-1.4-1-2" /><span>Gợi ý</span></button>
      </div>}
      {game.status !== 'playing' && <div className={`veil ${game.status}`}><div className="card" role="dialog" aria-modal="true" aria-labelledby="t">
        {game.status === 'won' ? <>
          <h2 id="t">{LEVELS[level].name} gọn rồi!</h2><p>{game.board.items.length} món trong {clock(s.secs)}{game.rescues ? '' : ', không cần cất khay lần nào'}.</p>
          <div className="row">{level < LEVELS.length - 1 ? <button onClick={() => begin(level + 1, 3)}>Sang màn {level + 2}</button> : <button onClick={() => begin(0, 3)}>Chơi lại từ đầu</button>}<button onClick={() => begin(level, s.seed + 1)}>Chơi lại màn này</button></div>
        </> : <>
          <h2 id="t">Khay đầy mất rồi</h2><p>Không còn món nào bỏ được vào ngăn kéo. Bạn đã xong {game.done.length}/{total} ngăn.</p>
          <div className="row"><button onClick={() => act(stashTray(game))}>Cất khay để chơi tiếp</button><button onClick={() => begin(level, s.seed + 1)}>Xáo lại màn</button></div>
          {canUndo(game) && <button className="plain" onClick={() => act(undo(game))}>Hoàn tác món vừa nhặt</button>}
          <small>5 món được cất vào tủ, tự ra khi có ngăn cần. Bản thật: lần đầu mỗi màn miễn phí, sau đó xem quảng cáo hoặc dùng xu.</small>
        </>}
      </div></div>}
    </div>

    {menu && <div className="veil over-all" onClick={(e) => e.target === e.currentTarget && setMenu(false)}><div className="card" role="dialog" aria-modal="true" aria-labelledby="m">
      <h2 id="m">Tiệm đồ cũ của bà</h2>
      <nav aria-label="Chọn màn">{LEVELS.map((l, i) => <button key={l.name} aria-current={i === level} onClick={() => (i === level ? setMenu(false) : risky(`m${i}`, () => begin(i, 1 + Math.floor(Math.random() * 9999))))}><b>{i + 1}</b> {sure === `m${i}` ? 'Bỏ ván này? Bấm lần nữa' : l.name}<small>{i === level ? 'đang chơi' : `${l.items} món`}</small></button>)}</nav>
      <div className="menu">
        <button role="switch" aria-checked={!s.mute} onClick={() => setS({ ...s, mute: !s.mute })}>Âm thanh<i /></button>
        <button onClick={() => risky('xao', () => begin(level, s.seed + 1))}>{sure === 'xao' ? 'Bỏ ván này? Bấm lần nữa' : 'Xáo lại màn này'}</button>
        <Install />
      </div>
      <div className="row"><button onClick={() => setMenu(false)}>Chơi tiếp</button></div>
    </div></div>}
    {fly.map((f) => <Flyer key={f.key} f={f} end={() => setFly((l) => l.filter((x) => x.key !== f.key))} />)}
  </main>
}
