import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react'
import { pic, ROOMS, SPRITES, THUMBS } from './art'
import { Bagful, Coin, Glyph, Icon } from './bits'
import { KINDS } from './engine/kinds'
import { LEVELS } from './engine/levels'
import { WORLDS } from './engine/worlds'
import { claimTask, claimTier, current, decorate, GIFTS, giftReady, HATS, HOME, HOME_GIFTS, onSale, PACKS, PIG, placed, saving, SWAPS, takeGift, wear, swap, taskReady, TASKS, TASK_XP, tier, tierReady, TIERS, TIER_XP, unlocked, type Bag, type Meta } from './engine/meta'

type Set = (f: (m: Meta) => Meta) => void
export const dong = (n: number) => `${n.toLocaleString('vi-VN')}đ`
const Lock = () => <Glyph d="M7 11V8a5 5 0 0 1 10 0v3M5.500 11h13v9h-13z" />
const Page = ({ title, tone, note, children }: { title: string; tone: string; note?: ReactNode; children: ReactNode }) => <section className={`page ${tone}`} aria-label={title}>
  <h2 className={`band ${tone === 'p-shop' ? 'do' : tone === 'p-pass' ? 'vang' : 'bien'}`}><img src={pic(`ui-bang-${tone === 'p-shop' ? 'do' : tone === 'p-pass' ? 'vang' : 'bien'}`)} alt="" /><span>{title}</span></h2>
  {note && <p className="note">{note}</p>}{children}</section>

/** Phòng khách nhà Miu với những món đã bày. Mèo đứng trên thảm, đội mũ đang chọn. */
export const MiuRoom = ({ meta, show, cat = true }: { meta: Meta; show?: number; cat?: boolean }) => <svg className="miu-room" viewBox="0 -520 756 1710" preserveAspectRatio="xMidYMax slice" aria-hidden="true">
  <image href={ROOMS('khach')} y={-520} width={756} height={1710} />
  {HOME.map((c, i) => { const n = meta.home[i], k = n ? KINDS[c.picks[n - 1]] : null
    return k ? <g key={i} className="decor"><ellipse cx={c.x} cy={c.y - 5} rx={k.w * 0.46} ry={k.w * 0.15} fill="#6b3a2a" opacity=".26" /><image href={SPRITES[c.picks[n - 1]]} x={c.x - k.w * 0.6} y={c.y - k.h * 1.2} width={k.w * 1.2} height={k.h * 1.2} /></g>
      : show === i ? <g key={i} className="spot"><ellipse cx={c.x} cy={c.y - 6} rx="46" ry="24" /></g> : null })}
  {cat && <g className="decor"><ellipse cx="392" cy="1090" rx="96" ry="26" fill="#6b3a2a" opacity=".26" /><image href={pic('meo-chao')} x="272" y="858" width="236" height="238" />{meta.hat && <image href={SPRITES[meta.hat as 'hat']} x="322" y="800" width="132" height="98" preserveAspectRatio="xMidYMax meet" />}</g>}
</svg>

export function HomePage({ meta, set, onGot, onPoor }: { meta: Meta; set: Set; onGot(b: Bag): void; onPoor(): void }) {
  const [at, setAt] = useState(() => Math.max(0, HOME.findIndex((_, i) => !meta.home[i]))), [hats, setHats] = useState(false), box = useRef<HTMLDivElement>(null)
  useEffect(() => { box.current?.querySelector('[aria-current]')?.scrollIntoView({ block: 'nearest', inline: 'center', behavior: 'smooth' }) }, [at, hats])
  const c = HOME[at], next = HOME_GIFTS[meta.homeGifts]
  const put = (n: number) => { const r = decorate(meta, at, n); if (!r) { onPoor(); return } set(() => r.meta); if (r.gift) onGot(r.gift) }
  return <section className="deco" aria-label="Phòng của Miu">
    <MiuRoom meta={meta} show={hats ? undefined : at} />
    <div className="drawer-up">
      <div className="switch-two"><button aria-pressed={!hats} onClick={() => setHats(false)}>Bày phòng {placed(meta)}/{HOME.length}</button><button aria-pressed={hats} onClick={() => setHats(true)}>Mũ cho Miu</button></div>
      {hats ? <div className="picks four">{HATS.map((h) => <button key={h.kind} aria-pressed={meta.hat === h.kind} onClick={() => { const m = wear(meta, h.kind); if (m) set(() => m); else onPoor() }}><Icon kind={h.kind} /><small>{h.name}</small>{meta.hats.includes(h.kind) ? <b>{meta.hat === h.kind ? 'Đang đội' : 'Đội'}</b> : <Coin n={h.price} />}</button>)}</div> : <>
        <div className="corners" ref={box}>{HOME.map((o, i) => <button key={o.name} aria-current={i === at ? 'true' : undefined} onClick={() => setAt(i)}>{meta.home[i] ? '✓ ' : ''}{o.name}</button>)}</div>
        <div className="picks">{c.picks.map((k, n) => <button key={k} aria-pressed={meta.home[at] === n + 1} onClick={() => put(n + 1)}><Icon kind={k} /><small>{KINDS[k].name}</small>{meta.home[at] ? <b>{meta.home[at] === n + 1 ? 'Đang bày' : 'Đổi'}</b> : <Coin n={c.price} />}</button>)}</div>
        <p>{next ? <>Bày đủ {next.at} góc nhận <Bagful bag={next.bag} small /></> : 'Phòng đẹp quá! Đổi kiểu lúc nào cũng được.'}</p></>}
    </div>
  </section>
}

/** Bảy ô quà; hôm nay chưa nhận thì ô kế tiếp sáng lên. */
export const Gifts = ({ meta, set, onGot }: { meta: Meta; set: Set; onGot(b: Bag): void }) => { const now = meta.gifts % 7, ready = giftReady(meta)
  return <article className="week"><h3>Quà mỗi ngày<small>Bỏ lỡ hôm nào cũng không mất lượt</small></h3><div>{GIFTS.map((b, i) => { const took = i < now || (!ready && meta.gifts > 0 && now === 0)
    return <button key={i} className={took ? 'took' : i === now && ready ? 'ok' : ''} disabled={!(i === now && ready)} aria-label={`Quà thứ ${i + 1}${took ? ', đã nhận' : ''}`} onClick={() => { set(takeGift); onGot(b) }}><small>{i + 1}</small><Bagful bag={b} small /></button> })}</div></article> }

export function MapPage({ meta, onPlay }: { meta: Meta; onPlay(level: number): void }) {
  const here = useRef<HTMLButtonElement>(null), now = current(meta)
  useEffect(() => { here.current?.scrollIntoView({ block: 'center' }) }, [])
  return <Page title="Mười vùng đất" tone="p-map">{WORLDS.map((w, i) => {
    const open = unlocked(meta, i * 5), got = LEVELS.slice(i * 5, i * 5 + 5).reduce((s, _, n) => s + (meta.stars[i * 5 + n] ?? 0), 0)
    return <article key={w.name} className={`land ${open ? '' : 'shut'}`}>
      <img src={THUMBS(LEVELS[i * 5].room.art)} alt="" /><h3>{i + 1}. {w.name}<span><img src={pic('sao')} alt="" />{got}/15</span></h3>
      <div className="stops">{w.levels.map((l, n) => {
        const lv = i * 5 + n, can = unlocked(meta, lv), stars = meta.stars[lv] ?? 0
        return <button key={l.name} ref={lv === now ? here : undefined} className={`stop ${lv === now ? 'now' : ''} ${n === 4 ? 'boss' : ''}`} disabled={!can} aria-label={`Màn ${lv + 1}: ${l.name}${can ? `, ${stars} sao` : ', chưa mở'}`} onClick={() => onPlay(lv)}>
          <b>{can ? lv + 1 : <Lock />}</b>{stars > 0 && <span className="stars">{[1, 2, 3].map((k) => <img key={k} src={pic(k <= stars ? 'sao' : 'sao-mo')} alt="" />)}</span>}</button>
      })}</div>
    </article>
  })}</Page>
}

export const TaskPage = ({ meta, set, onGot }: { meta: Meta; set: Set; onGot(b: Bag): void }) => <Page title="Việc hôm nay" tone="p-task" note="Làm xong nhận quà và điểm mùa. Qua nửa đêm có việc mới.">
  <Gifts meta={meta} set={set} onGot={onGot} />
  {meta.tasks.map((t) => { const d = TASKS[t.id]; return <article key={t.id} className={`task ${t.claimed ? 'done' : ''}`}>
    <h3>{d.text}</h3><div className="bar wide"><i style={{ width: `${(100 * t.have) / d.need}%` }} /><span>{t.have}/{d.need}</span></div>
    <Bagful bag={d.bag} xp={TASK_XP} small />
    <button className={`pill ${taskReady(t) ? 'la' : 'xam'}`} disabled={!taskReady(t)} onClick={() => { set((m) => claimTask(m, t.id)); onGot(d.bag) }}>{t.claimed ? 'Đã nhận' : taskReady(t) ? 'Nhận' : 'Đang làm'}</button>
  </article> })}</Page>

export function PassPage({ meta, set, onGot, onBuy }: { meta: Meta; set: Set; onGot(b: Bag): void; onBuy(id: string): void }) {
  const t = tier(meta), box = useRef<HTMLDivElement>(null)
  useEffect(() => { box.current?.children[Math.max(0, t - 2)]?.scrollIntoView({ block: 'center' }) }, [])
  const cell = (n: number, side: 'free' | 'paid') => { const got = meta[side].includes(n), ok = tierReady(meta, n, side), bag = TIERS[n][side]
    return <button className={`gift ${side} ${got ? 'took' : ok ? 'ok' : ''}`} disabled={!ok} aria-label={`Bậc ${n + 1}, ${side === 'free' ? 'hàng thường' : 'hàng vàng'}${got ? ', đã nhận' : ok ? ', nhận được' : ''}`} onClick={() => { set((m) => claimTier(m, n, side)); onGot(bag) }}>
      <Bagful bag={bag} small />{got ? <Glyph d="M5 13l4.500 4.500L19 7" /> : side === 'paid' && !meta.premium ? <Lock /> : null}</button> }
  return <Page title="Mùa Gió Lốc" tone="p-pass">
    <div className="season"><img src={pic('meo-vui')} alt="" /><div><b>Bậc {t}/{TIERS.length}</b><div className="bar wide"><i style={{ width: `${t === TIERS.length ? 100 : (100 * (meta.xp % TIER_XP)) / TIER_XP}%` }} /><span>{t === TIERS.length ? 'Đủ bậc' : `${meta.xp % TIER_XP}/${TIER_XP}`}</span></div><small>Gom sao và làm việc hằng ngày để lên bậc</small></div></div>
    {!meta.premium && <button className="pill cam big" onClick={() => onBuy('pass')}>Mở vé vàng {dong(PACKS.pass.price)}</button>}
    <div className="heads"><span>Thường</span><span>Vàng</span></div>
    <div className="tiers" ref={box}>{TIERS.map((_, n) => <div key={n} className={`tier ${n < t ? 'in' : ''}`}>{cell(n, 'free')}<b>{n + 1}</b>{cell(n, 'paid')}</div>)}</div>
  </Page>
}

export const ShopPage = ({ meta, set, onGot, onBuy }: { meta: Meta; set: Set; onGot(b: Bag): void; onBuy(id: string): void }) => <Page title="Tiệm nhỏ" tone="p-shop" note="Bản thử: bấm mua sẽ nhận đồ ngay, không trừ tiền thật.">
  <article className="pig"><span className="jar" style={{ '--full': `${(100 * meta.pig) / PIG.max}%` } as CSSProperties}><i /><Coin /></span><div><b>Heo đất <Coin n={meta.pig} /></b><small>{meta.pig >= PIG.max ? 'Heo no rồi, không bỏ thêm được nữa.' : meta.pig >= PIG.min ? 'Mỗi màn thắng bỏ thêm xu vào heo.' : `Đủ ${PIG.min} xu là đập được.`}</small></div><button className={`tag ${onSale(meta, 'pig') ? '' : 'off'}`} disabled={!onSale(meta, 'pig')} onClick={() => onBuy('pig')}>{dong(PACKS.pig.price)}</button></article>
  {(['start', 'save', 'noads'] as const).filter((id) => onSale(meta, id)).map((id) => <button key={id} className={`offer ${id}`} onClick={() => onBuy(id)}>
    <img src={pic(id === 'noads' ? 'meo-tra' : id === 'start' ? 'meo-vui' : 'ruong')} alt="" /><span><b>{PACKS[id].name}</b>{id === 'noads' && <small>Nhận thưởng luôn, không phải xem</small>}<Bagful bag={PACKS[id].bag} small />{id !== 'noads' && <small>Rẻ hơn mua lẻ {saving(meta, id)}%</small>}</span><i className="tag">{dong(PACKS[id].price)}</i></button>)}
  <h3 className="sub">Mua xu</h3>
  <div className="goods">{(['c1', 'c2', 'c3'] as const).map((id, n) => <button key={id} onClick={() => onBuy(id)}><span className={`pile n${n}`}>{Array.from({ length: [1, 3, 6][n] }, (_, i) => <Coin key={i} />)}</span><b>{PACKS[id].bag.coins!.toLocaleString('vi-VN')}</b><small>{saving(meta, id) ? `Lợi ${saving(meta, id)}%` : 'Thử một ít'}</small><i className="tag">{dong(PACKS[id].price)}</i></button>)}</div>
  <h3 className="sub">Đổi xu lấy đồ giúp sức</h3>
  <div className="goods">{SWAPS.map((w, n) => <button key={n} disabled={meta.coins < w.coins} aria-label={`Đổi ${w.coins} xu`} onClick={() => { set((m) => swap(m, n) ?? m); onGot(w.bag) }}><Bagful bag={w.bag} /><i className="tag"><Coin n={w.coins} /></i></button>)}</div>
</Page>
