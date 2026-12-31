import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react'
import { pic, SPRITES } from './art'
import { Bagful, Coin, Face, Flame, Switches } from './bits'
import { LEVELS } from './engine/levels'
import { buy, current, giftReady, HOME, inside, onSale, placed, PACKS, PASS_BAG, refresh, start, tier, TIERS, waiting, win, type Bag, type Meta } from './engine/meta'
import { WORLDS } from './engine/worlds'
import { motionOf, party, setMotion, sparkle } from './fx'
import { Install } from './Install'
import { HomePage, MapPage, MiuRoom, PassPage, ShopPage, TaskPage } from './Pages'
import { Badge, deals, dong, heroOf } from './Offer'
import { Panel } from './Panel'
import { fresh, Play, RUN, type Run } from './Play'
import { play } from './sound'
import { Hello, Story } from './Story'

const META = 'meo-don-nha'
const today = () => { const d = new Date(); return `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}` }
const loadMeta = (): Meta => { try { return refresh({ ...start(), ...JSON.parse(localStorage.getItem(META)!) }, today()) } catch { return refresh(start(), today()) } }
/** ván dở: chỉ giữ nếu đang chơi, và đúng số món của màn hiện tại */
const loadRun = (): Run | null => { try { const r = JSON.parse(localStorage.getItem(RUN)!) as Run; return r.game.status !== 'won' && r.game.taps > 0 && LEVELS[r.level].items === r.game.board.items.length ? r : null } catch { return null } }
type Tab = 'shop' | 'tasks' | 'home' | 'pass' | 'map' | 'deco'

export function App() {
  const [meta, setMetaRaw] = useState(loadMeta)
  const [run, setRun] = useState<Run | null>(null)
  const [tab, setTab] = useState<Tab>('home')
  const [cart, setCart] = useState<string | null>(null)
  const [got, setGot] = useState<Bag | null>(null)
  const [ad, setAd] = useState<{ left: number; then(): void } | null>(null)
  const [set, setSet] = useState(false)
  const [shop, setShop] = useState(false)
  const setMeta = useCallback((f: (m: Meta) => Meta) => setMetaRaw(f), [])
  useEffect(() => { try { localStorage.setItem(META, JSON.stringify(meta)) } catch { /* không lưu được thì vẫn chơi bình thường */ } }, [meta])
  useLayoutEffect(() => setMotion(motionOf(meta.calm)), [meta.calm])
  useEffect(() => { const f = () => { if (!document.hidden) setMeta((m) => refresh(m, today())) }; document.addEventListener('visibilitychange', f); const t = setInterval(f, 60000); return () => { document.removeEventListener('visibilitychange', f); clearInterval(t) } }, [])
  useEffect(() => { if (!ad) return; const t = setTimeout(() => { if (ad.left > 1) setAd({ ...ad, left: ad.left - 1 }); else { setAd(null); ad.then() } }, 1000); return () => clearTimeout(t) }, [ad])

  const saw = (id: string) => setMeta((m) => (m.seen.includes(id) ? m : { ...m, seen: [...m.seen, id] }))
  const gift = (b: Bag) => { setGot(b); if (!meta.mute) play('done'); setTimeout(() => sparkle(innerWidth / 2, innerHeight / 2, 16, 14, 0.4), 120) }
  const now = current(meta), saved = useRef<Run | null>(null)
  const enter = (level: number) => { const old = loadRun(); saved.current = old?.level === level ? old : fresh(level, 1); setRun(saved.current) }
  const home = () => { setRun(null); setTab('home'); setShop(false) }
  const next = () => { if (!run) return; const from = run.level; if (from >= LEVELS.length - 1) { home(); return } enter(from + 1) }
  const world = run ? LEVELS[run.level].world : LEVELS[now].world, hello = run && !meta.seen.includes(`w${world}`)
  const watch = (then: () => void) => (meta.noAds ? then() : setAd({ left: 3, then }))
  const pay = () => { const id = cart!, bag = inside(meta, id); setCart(null); setMeta((m) => buy(m, id)); gift(bag); if (PACKS[id].premium) party() }
  const red = waiting(meta), next2 = HOME.find((_, i) => !meta.home[i])
  const purse = <div className="purse"><button onClick={() => (run ? setShop(true) : setTab('shop'))} aria-label={`${meta.coins} xu, mở cửa hàng`}><Coin n={meta.coins} /><em>+</em></button>
    <span><Bagful bag={{ magnets: meta.magnets, chests: meta.chests }} small /></span></div>

  return <>
    {run ? <Play key={run.level} initial={run} meta={meta} setMeta={setMeta} busy={!!(hello || cart || got || ad || shop)} onHome={home} onNext={next} onBuy={setCart} onShop={() => setShop(true)} onAd={watch}
      onWon={(r) => setMeta((m) => win(m, { level: r.level, rescues: r.game.rescues, items: r.game.board.items.length, bins: r.game.done.length, hard: LEVELS[r.level].hard }))} />
    : <main className={`lobby on-${tab}`}>
      {tab !== 'deco' && <div className="view"><MiuRoom meta={meta} /></div>}
      <div className="top">{purse}<button className="round" aria-label="Cài đặt" onClick={() => setSet(true)}><Face n="cai" /></button></div>
      {tab === 'home' && <div className="front">
        <h1 className="logo"><img src={pic('logo')} alt="Mèo Dọn Nhà" /></h1>
        {deals(meta).filter((id) => id === 'start' || id === 'pig').slice(0, 1).map((id) => <button key={id} className="side left low deal" onClick={() => setCart(id)}><img src={pic(heroOf(id))} alt="" />{id === 'pig' ? 'Heo đầy' : 'Khởi hành'}<Badge meta={meta} id={id} /></button>)}
        {!meta.premium && <button className={`side left vip ${onSale(meta, 'start') || onSale(meta, 'pig') ? '' : 'low'}`} onClick={() => setCart('pass')}><img src={pic('hero-ve')} alt="" />Vé vàng</button>}
        <button className="side right low" onClick={() => setTab('deco')}><img src={SPRITES.tulip} alt="" />Phòng {placed(meta)}/{HOME.length}{next2 && meta.coins >= next2.price && <em>!</em>}</button>
        <button className="side right mini" onClick={() => setMeta((m) => ({ ...m, seen: m.seen.filter((x) => x !== 'story') }))}><img src={pic('h-sach')} alt="" />Chuyện kể</button>
        {meta.streak > 1 && <div className="flame"><Flame />Chuỗi thắng {meta.streak}</div>}
        <button className={`go ${LEVELS[now].hard ? 'hard' : ''}`} onClick={() => enter(now)}><small>{WORLDS[LEVELS[now].world].name}{LEVELS[now].hard ? ' · Màn khó' : ''}</small><b>{loadRun()?.level === now ? 'Chơi tiếp' : `Màn ${now + 1}`}</b><span>{LEVELS[now].name}</span></button>
      </div>}
      {tab === 'deco' && <HomePage meta={meta} set={setMeta} onGot={gift} onPoor={() => setTab('shop')} />}
      {tab === 'map' && <MapPage meta={meta} onPlay={enter} />}
      {tab === 'tasks' && <TaskPage meta={meta} set={setMeta} onGot={gift} />}
      {tab === 'pass' && <PassPage meta={meta} set={setMeta} onGot={gift} onBuy={setCart} />}
      {tab === 'shop' && <ShopPage meta={meta} set={setMeta} onGot={gift} onBuy={setCart} />}
      <nav className="tabs" aria-label="Các mục">{([['shop', 'Tiệm', pic('ic-tiem'), 0], ['tasks', 'Việc', pic('ic-viec'), red.tasks + +giftReady(meta)], ['home', 'Nhà', pic('ic-nha'), 0], ['pass', 'Mùa', pic('ic-mua'), red.pass], ['map', 'Bản đồ', pic('ic-ban-do'), 0]] as [Tab, string, string, number][]).map(([id, name, img, n]) =>
        <button key={id} className={id} aria-current={tab === id ? 'page' : undefined} onClick={() => setTab(id)}><span><img src={img} alt="" /></span>{name}{n > 0 && <em aria-label={`${n} quà chờ nhận`}>{n}</em>}</button>)}</nav>
    </main>}

    {shop && <div className="over"><div className="top">{purse}<button className="round close-page" aria-label="Đóng cửa hàng" onClick={() => setShop(false)}><Face n="dong" /></button></div><ShopPage meta={meta} set={setMeta} onGot={gift} onBuy={setCart} /></div>}
    {hello && <Hello place={WORLDS[world].name} lines={WORLDS[world].hello} onDone={() => saw(`w${world}`)} />}
    {set && <Panel tone="la" frame="so" band="vang" title="Cài đặt" onClose={() => setSet(false)} crown={<img className="cat tea" src={pic('meo-tra')} alt="" />}>
      <Switches meta={meta} setMeta={setMeta} /><button className="pill la big" onClick={() => setSet(false)}>Xong</button><div className="two"><Install /></div></Panel>}
    {cart && <Panel tone={PACKS[cart].premium ? 'tim' : 'vang'} frame={PACKS[cart].premium ? 'vua' : 'qua'} band={PACKS[cart].premium ? 'vang' : 'do'} title={PACKS[cart].name} rays onClose={() => setCart(null)}>
      <div className={`scene sale ${PACKS[cart].premium ? 'vip' : ''}`}><i className="rays" /><img className="cat jump" src={pic(heroOf(cart))} alt="" /><Badge meta={meta} id={cart} /></div>
      {PACKS[cart].premium ? <><p>Mở {TIERS.length} phần quà vàng của mùa này{tier(meta) > 0 ? `, nhận bù luôn ${tier(meta)} bậc đã qua` : ''}.</p><span className="loot"><Bagful bag={PASS_BAG} /></span></> : <>{PACKS[cart].noAds && <p>Mọi phần thưởng cần xem quảng cáo đều nhận ngay.</p>}<span className="loot"><Bagful bag={inside(meta, cart)} /></span></>}
      <button className={`pill ${PACKS[cart].premium ? 'vang' : 'luc'} big`} onClick={pay}>{dong(PACKS[cart].price)}</button><small>Bản thử: không trừ tiền thật.</small></Panel>}
    {got && <div className="got" role="dialog" aria-modal="true" aria-label="Phần thưởng" onClick={() => setGot(null)}><i className="rays" /><b>Nhận được!</b>{Object.keys(got).length ? <Bagful bag={got} /> : <img src={pic('sao')} alt="" />}<button className="pill la big" autoFocus>Tuyệt quá</button></div>}
    {ad && <div className="ad" role="dialog" aria-label="Quảng cáo giả"><small>Quảng cáo (giả lập)</small><b>{ad.left}</b><p>Bản thật sẽ chiếu video ở đây</p></div>}
    {!meta.seen.includes('story') && <Story onDone={() => saw('story')} />}
  </>
}
