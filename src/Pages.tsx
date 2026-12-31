import { useEffect, useRef, useState, type ReactNode } from 'react'
import { pic, ROOMS, SPRITES, THUMBS } from './art'
import { Bagful, Coin, Face, Icon } from './bits'
import { Badge, Cta, deals, Offer } from './Offer'
import { KINDS } from './engine/kinds'
import { LEVELS } from './engine/levels'
import { WORLDS } from './engine/worlds'
import { claimTask, claimTier, current, decorate, GIFTS, giftReady, HATS, HOME, HOME_GIFTS, bestCoins, onSale, PACKS, PIG, placed, SWAPS, takeGift, wear, swap, taskReady, TASKS, TASK_XP, tier, tierReady, TIERS, TIER_XP, unlocked, type Bag, type Meta } from './engine/meta'

type Set = (f: (m: Meta) => Meta) => void
/** mỗi trang một cảnh đầu trang và một màu nền riêng */
const LOOK = { 'p-shop': ['do', 'canh-tiem'], 'p-pass': ['vang', 'canh-mua'], 'p-task': ['bien', 'canh-viec'], 'p-map': ['bien', ''] } as const
const Page = ({ title, tone, onScroll, children }: { title: string; tone: keyof typeof LOOK; onScroll?(top: number): void; children: ReactNode }) => { const [band, view] = LOOK[tone]
  return <section className={`page ${tone}`} aria-label={title} onScroll={onScroll && ((e) => onScroll(e.currentTarget.scrollTop))}>
    {view && <img className="canh" src={pic(view)} alt="" />}
    <h2 className={`band ${band}`}><img src={pic(`ui-bang-${band}`)} alt="" /><span>{title}</span></h2>{children}</section> }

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
      {hats ? <div className="picks four">{HATS.map((h) => <button key={h.kind} className={h.price >= 500 ? 'quy' : ''} aria-pressed={meta.hat === h.kind} onClick={() => { const m = wear(meta, h.kind); if (m) set(() => m); else onPoor() }}><Icon kind={h.kind} /><small>{h.name}</small>{meta.hats.includes(h.kind) ? <b>{meta.hat === h.kind ? 'Đang đội' : 'Đội'}</b> : <Coin n={h.price} />}</button>)}</div> : <>
        <div className="corners" ref={box}>{HOME.map((o, i) => <button key={o.name} aria-current={i === at ? 'true' : undefined} onClick={() => setAt(i)}>{meta.home[i] ? '✓ ' : ''}{o.name}</button>)}</div>
        <div className="picks">{c.picks.map((k, n) => <button key={k} className={c.price >= 450 ? 'quy' : ''} aria-pressed={meta.home[at] === n + 1} onClick={() => put(n + 1)}><Icon kind={k} /><small>{KINDS[k].name}</small>{meta.home[at] ? <b>{meta.home[at] === n + 1 ? 'Đang bày' : 'Đổi'}</b> : <Coin n={c.price} />}</button>)}</div>
        <p>{next ? <>Bày đủ {next.at} góc nhận <Bagful bag={next.bag} small /></> : 'Phòng đẹp quá! Đổi kiểu lúc nào cũng được.'}</p></>}
    </div>
  </section>
}

/** Bảy ô quà; hôm nay chưa nhận thì ô kế tiếp sáng lên. */
export const Gifts = ({ meta, set, onGot }: { meta: Meta; set: Set; onGot(b: Bag): void }) => { const now = meta.gifts % 7, ready = giftReady(meta)
  return <article className="week"><h3><img src={pic('ic-qua')} alt="" />Quà mỗi ngày<small>Bỏ lỡ hôm nào cũng không mất lượt</small></h3><div>{GIFTS.map((b, i) => { const took = i < now || (!ready && meta.gifts > 0 && now === 0)
    return <button key={i} className={took ? 'took' : i === now && ready ? 'ok' : ''} disabled={!(i === now && ready)} aria-label={`Quà thứ ${i + 1}${took ? ', đã nhận' : ''}`} onClick={() => { set(takeGift); onGot(b) }}><small>{i + 1}</small><Bagful bag={b} small /></button> })}</div></article> }

export function MapPage({ meta, onPlay }: { meta: Meta; onPlay(level: number): void }) {
  const here = useRef<HTMLButtonElement>(null), now = current(meta)
  useEffect(() => { here.current?.scrollIntoView({ block: 'center' }) }, [])
  return <Page title="Mười vùng đất" tone="p-map">{WORLDS.map((w, i) => {
    const open = unlocked(meta, i * 5), got = LEVELS.slice(i * 5, i * 5 + 5).reduce((s, _, n) => s + (meta.stars[i * 5 + n] ?? 0), 0)
    return <article key={w.name} className={`land ${open ? '' : 'shut'}`}>
      <img src={THUMBS(LEVELS[i * 5].room.art)} alt="" /><h3><i>{i + 1}. {w.name}</i><span><img src={pic('sao')} alt="" />{got}/15</span></h3>
      <div className="stops">{w.levels.map((l, n) => {
        const lv = i * 5 + n, can = unlocked(meta, lv), stars = meta.stars[lv] ?? 0
        return <button key={l.name} ref={lv === now ? here : undefined} className={`stop ${lv === now ? 'now' : ''} ${n === 4 ? 'boss' : ''}`} disabled={!can} aria-label={`Màn ${lv + 1}: ${l.name}${can ? `, ${stars} sao` : ', chưa mở'}`} onClick={() => onPlay(lv)}>
          <b>{can ? lv + 1 : <Face n="khoa" />}</b>{stars > 0 && <span className="stars">{[1, 2, 3].map((k) => <img key={k} src={pic(k <= stars ? 'sao' : 'sao-mo')} alt="" />)}</span>}</button>
      })}</div>
    </article>
  })}</Page>
}

export const TaskPage = ({ meta, set, onGot }: { meta: Meta; set: Set; onGot(b: Bag): void }) => <Page title="Việc hôm nay" tone="p-task">
  <Gifts meta={meta} set={set} onGot={onGot} />
  {meta.tasks.map((t) => { const d = TASKS[t.id]; return <article key={t.id} className={`task ${t.claimed ? 'done' : taskReady(t) ? 'ready' : ''}`}>
    <h3>{d.text}</h3><div className="bar wide"><i style={{ width: `${(100 * t.have) / d.need}%` }} /><span>{t.have}/{d.need}</span></div>
    <Bagful bag={d.bag} xp={TASK_XP} small />
    <button className={`pill ${taskReady(t) ? 'la' : 'xam'}`} disabled={!taskReady(t)} onClick={() => { set((m) => claimTask(m, t.id)); onGot(d.bag) }}>{t.claimed ? 'Đã nhận' : taskReady(t) ? 'Nhận' : 'Đang làm'}</button>
  </article> })}</Page>

export function PassPage({ meta, set, onGot, onBuy }: { meta: Meta; set: Set; onGot(b: Bag): void; onBuy(id: string): void }) {
  const t = tier(meta), box = useRef<HTMLDivElement>(null), [deep, setDeep] = useState(false)
  useEffect(() => { box.current?.children[Math.max(0, t - 2)]?.scrollIntoView({ block: 'center' }) }, [])
  const cell = (n: number, side: 'free' | 'paid') => { const got = meta[side].includes(n), ok = tierReady(meta, n, side), bag = TIERS[n][side]
    return <button className={`gift ${side} ${got ? 'took' : ok ? 'ok' : ''}`} disabled={!ok} aria-label={`Bậc ${n + 1}, ${side === 'free' ? 'hàng thường' : 'hàng vàng'}${got ? ', đã nhận' : ok ? ', nhận được' : ''}`} onClick={() => { set((m) => claimTier(m, n, side)); onGot(bag) }}>
      <Bagful bag={bag} small />{got ? <Face n="dung" /> : side === 'paid' && !meta.premium ? <Face n="khoa" /> : null}</button> }
  return <><Page title="Mùa Gió Lốc" tone="p-pass" onScroll={(y) => setDeep(y > 320)}>
    <div className="season"><b className="level">{t}</b><div><b>Bậc {t}/{TIERS.length}</b><div className="bar wide"><i style={{ width: `${t === TIERS.length ? 100 : (100 * (meta.xp % TIER_XP)) / TIER_XP}%` }} /><span>{t === TIERS.length ? 'Đủ bậc' : `${meta.xp % TIER_XP}/${TIER_XP}`}</span></div></div><img src={pic('sao')} alt="" /></div>
    {!meta.premium && <Offer id="pass" meta={meta} onBuy={onBuy} />}
    <div className="heads"><span>Thường</span><span><img src={pic('ic-mua')} alt="" />Vé vàng</span></div>
    <div className="tiers" ref={box}>{TIERS.map((_, n) => <div key={n} className={`tier ${n < t ? 'in' : ''} ${n % 5 === 4 ? 'big' : ''} ${n === TIERS.length - 1 ? 'last' : ''}`}>{cell(n, 'free')}<b>{n + 1}</b>{cell(n, 'paid')}</div>)}</div>
  </Page>{!meta.premium && deep && <button className="pill vang big stick" onClick={() => onBuy('pass')}>Mở vé vàng<Cta id="pass" /></button>}</>
}

/** Trên cùng là gói đáng mua, dưới là hàng thường. Túi xu lợi nhất to hơn hẳn hai túi kia. */
export const ShopPage = ({ meta, set, onGot, onBuy }: { meta: Meta; set: Set; onGot(b: Bag): void; onBuy(id: string): void }) => { const best = bestCoins(meta)
  return <Page title="Tiệm nhỏ" tone="p-shop">
    {deals(meta).map((id) => <Offer key={id} id={id} meta={meta} onBuy={onBuy} />)}
    <h3 className="sub">Mua xu</h3>
    {[best, ...['c3', 'c2', 'c1'].filter((id) => id !== best)].map((id) => <button key={id} className={`row ${id === best ? 'best' : ''}`} onClick={() => onBuy(id)}>
      <img src={pic(`ic-xu${id[1]}`)} alt="" /><b>{PACKS[id].bag.coins!.toLocaleString('vi-VN')}{id === best && <small>Lợi nhất</small>}</b><Badge meta={meta} id={id} /><Cta id={id} /></button>)}
    <h3 className="sub">Đổi xu lấy đồ giúp sức</h3>
    <div className="goods">{SWAPS.map((w, n) => <button key={n} disabled={meta.coins < w.coins} aria-label={`Đổi ${w.coins} xu`} onClick={() => { set((m) => swap(m, n) ?? m); onGot(w.bag) }}><span className="loot"><Bagful bag={w.bag} /></span><i className="tag"><Coin n={w.coins} /></i></button>)}</div>
    {!onSale(meta, 'pig') && <article className="row pig"><img src={pic('ic-heo')} alt="" /><div><b>Heo đất</b><div className="bar wide"><i style={{ width: `${(100 * meta.pig) / PIG.min}%` }} /><span>{meta.pig}/{PIG.min}</span></div></div><small>Thắng màn là heo thêm xu</small></article>}
    <p className="note">Bản thử: bấm mua sẽ nhận đồ ngay, không trừ tiền thật.</p>
  </Page> }
