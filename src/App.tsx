import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react'
import { pic } from './art'
import { Bagful, Coin, Face, Sign, Switches } from './bits'
import { LEVELS } from './engine/levels'
import { buy, current, giftReady, HOME, inside, placed, PACKS, refresh, start, waiting, win, type Bag, type Meta } from './engine/meta'
import { met, news, opened, opensAt, veteran, type Feature } from './engine/unlock'
import { WORLDS } from './engine/worlds'
import { calm, motionOf, party, setMotion, sparkle } from './fx'
import { Install } from './Install'
import { GiftPage, HomePage, LandPage, MapPage, PassPage, ShopPage, TaskPage, TicketPage } from './Pages'
import { Badge, deals, dong, heroOf } from './Offer'
import { House } from './Miu'
import { Panel, useNext } from './Panel'
import { fresh, Play, RUN, type Run } from './Play'
import { musicOn, LOBBY, songOf } from './engine/music'
import { play, setAudio, setMusic } from './sound'
import { Hello, Story } from './Story'

const META = 'meo-don-nha'
const today = () => { const d = new Date(); return `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}` }
const loadMeta = (): Meta => { try { return veteran(refresh({ ...start(), ...JSON.parse(localStorage.getItem(META)!) }, today())) } catch { return refresh(start(), today()) } }
/** ván dở: chỉ giữ nếu đang chơi, và đúng số món của màn hiện tại */
const loadRun = (): Run | null => { try { const r = JSON.parse(localStorage.getItem(RUN)!) as Run; return r.game.status !== 'won' && r.game.taps > 0 && LEVELS[r.level].items === r.game.board.items.length ? r : null } catch { return null } }
type Tab = 'shop' | 'tasks' | 'home' | 'pass' | 'map'
/** màn con phủ kín màn hình, che cả thanh mục, có nút quay lại */
type Sub = 'gifts' | 'room' | 'ticket' | 'shop' | number
const TABS: { id: Tab; name: string; icon: string; need?: Feature }[] = [{ id: 'shop', name: 'Tiệm', icon: 'ic-tiem', need: 'shop' }, { id: 'tasks', name: 'Việc', icon: 'ic-viec', need: 'tasks' }, { id: 'home', name: 'Nhà', icon: 'ic-nha' }, { id: 'pass', name: 'Mùa', icon: 'ic-mua', need: 'pass' }, { id: 'map', name: 'Bản đồ', icon: 'ic-ban-do', need: 'map' }]
const ICONS: Record<Feature, string> = { hint: 'nut-den', gifts: 'ic-lich', room: 'ic-phong', shop: 'ic-tiem', map: 'ic-ban-do', magnet: 'nut-hut', tasks: 'ic-viec', pass: 'ic-mua', pig: 'hero-heo' }

function Got({ bag, onDone }: { bag: Bag; onDone(): void }) {
  return <div className={`got ${useNext()}`} role="dialog" aria-modal="true" aria-label="Phần thưởng" onClick={onDone}><i className="rays" /><div className="got-in"><b>Nhận được!</b>{Object.keys(bag).length ? <Bagful bag={bag} /> : <img src={pic('sao')} alt="" />}<button className="pill la big" autoFocus>Tuyệt quá</button></div></div>
}

export function App() {
  const [meta, setMetaRaw] = useState(loadMeta)
  const [run, setRun] = useState<Run | null>(null)
  const [tab, setTab] = useState<Tab>('home')
  const [cart, setCart] = useState<string | null>(null)
  const [got, setGot] = useState<Bag | null>(null)
  const [ad, setAd] = useState<{ left: number; then(): void } | null>(null)
  const [set, setSet] = useState(false)
  const [sub, setSub] = useState<Sub | null>(null)
  const [toast, setToast] = useState<{ text: string; n: number } | null>(null)
  const [sure, setSure] = useState(false)
  const setMeta = useCallback((f: (m: Meta) => Meta) => setMetaRaw(f), [])
  useEffect(() => { try { localStorage.setItem(META, JSON.stringify(meta)) } catch { /* không lưu được thì vẫn chơi bình thường */ } }, [meta])
  useLayoutEffect(() => setMotion(motionOf(meta.calm)), [meta.calm])
  useLayoutEffect(() => setAudio(!meta.mute, musicOn(meta)), [meta.mute, meta.noMusic])
  useEffect(() => setMusic(run ? songOf(LEVELS[run.level].world, LEVELS[run.level].dark) : LOBBY), [run?.level])
  useEffect(() => { const f = () => { if (!document.hidden) setMeta((m) => refresh(m, today())) }; document.addEventListener('visibilitychange', f); const t = setInterval(f, 60000); return () => { document.removeEventListener('visibilitychange', f); clearInterval(t) } }, [])
  useEffect(() => { if (!ad) return; const t = setTimeout(() => { if (ad.left > 1) setAd({ ...ad, left: ad.left - 1 }); else { setAd(null); ad.then() } }, 1000); return () => clearTimeout(t) }, [ad])

  useEffect(() => { if (!toast) return; const t = setTimeout(() => setToast(null), 2200); return () => clearTimeout(t) }, [toast])
  // nút nảy khi nhả tay chứ không phải lúc vừa chạm, nên vuốt ngang qua nút thì nút đứng yên
  useEffect(() => {
    const f = (e: MouseEvent) => { const b = (e.target as Element).closest?.('button'); if (!b) return; play(/^(Quay lại|Đóng)/.test(b.getAttribute('aria-label') ?? '') ? 'back' : 'tap'); if (!calm()) b.animate([{ scale: 1 }, { scale: 0.9, offset: 0.3 }, { scale: 1.07, offset: 0.65 }, { scale: 1 }], { duration: 280, easing: 'ease-out' }) }
    document.addEventListener('click', f, true); return () => document.removeEventListener('click', f, true)
  }, [])

  const say = (text: string) => { play('blocked'); setToast((t) => ({ text, n: (t?.n ?? 0) + 1 })) }
  const saw = (id: string) => setMeta((m) => (m.seen.includes(id) ? m : { ...m, seen: [...m.seen, id] }))
  const gift = (b: Bag, bought = false) => { setGot(b); play(bought ? 'buy' : 'gift'); if (b.coins) play('coins', { wait: 350 }); setTimeout(() => sparkle(innerWidth / 2, innerHeight / 2, 16, 14, 0.4), 120) }
  const now = current(meta), saved = useRef<Run | null>(null)
  const enter = (level: number) => { const old = loadRun(); saved.current = old?.level === level ? old : fresh(level, 1); setRun(saved.current) }
  const home = () => { setRun(null); setTab('home'); setSub(null) }
  const next = () => { if (!run) return; const from = run.level; if (from >= LEVELS.length - 1 || news(meta, false)) { home(); return } // vừa mở thứ mới thì ghé nhà cho xem
    enter(from + 1) }
  const world = run ? LEVELS[run.level].world : LEVELS[now].world, hello = run && !meta.seen.includes(`w${world}`)
  const watch = (then: () => void) => (meta.noAds ? then() : setAd({ left: 3, then }))
  const pay = (id: string) => { const bag = inside(meta, id); setCart(null); setMeta((m) => buy(m, id)); gift(bag, true); if (PACKS[id].premium) party() }
  const red = waiting(meta), next2 = HOME.find((_, i) => !meta.home[i])
  const can = (f: Feature) => opened(meta, f), told = !!meta.seen.includes('story')
  const fresh2 = told && !hello && !got && !cart ? news(meta, !!run) : undefined, shown = fresh2 && (run || !sub) ? fresh2 : undefined
  /** đi tới một tính năng, dù nó là mục ở thanh dưới hay màn con */
  const go = (f: Feature) => { if (f === 'gifts' || f === 'room') { setTab('home'); setSub(f) } else if (f === 'pig') setTab('shop'); else if (f === 'shop' || f === 'map' || f === 'tasks' || f === 'pass') setTab(f) }
  const want = (id: string) => (id === 'pass' ? setSub('ticket') : setCart(id))
  const toShop = () => { if (!can('shop')) say('Hết xu mất rồi, thắng thêm màn nhé!'); else if (run || sub) setSub('shop'); else setTab('shop') }
  const purse = <div className="purse"><button disabled={!can('shop')} onClick={toShop} aria-label={`${meta.coins} xu${can('shop') ? ', mở cửa hàng' : ''}`}><Coin n={meta.coins} />{can('shop') && <em>+</em>}</button>
    <span><Bagful bag={{ magnets: can('magnet') ? meta.magnets : 0, chests: meta.chests }} small /></span></div>

  return <>
    {run ? <Play key={run.level} initial={run} meta={meta} setMeta={setMeta} busy={!!(hello || cart || got || ad || sub || shown)} onHome={home} onNext={next} onBuy={setCart} onShop={toShop} onAd={watch}
      onWon={(r) => setMeta((m) => win(m, { level: r.level, rescues: r.game.rescues, items: r.game.board.items.length, bins: r.game.done.length, hard: LEVELS[r.level].hard }))} />
    : <main className={`lobby on-${tab}`}>
      {tab === 'home' && <img className="garden" src={pic('vuon')} alt="" />}
      <div className="top">{purse}<button className="round" aria-label="Cài đặt" onClick={() => { setSure(false); setSet(true) }}><Face n="cai" /></button></div>
      {tab === 'home' && <div className="front">
        {/* hai cột tính năng: trái để bán, phải để dùng. Thêm tính năng mới thì chỉ cần thêm một dòng vào cột */}
        <div className="rail">
          {deals(meta).filter((id) => id === 'start' || id === 'pig').slice(0, 1).map((id) => <button key={id} className="side deal" onClick={() => setCart(id)}><img src={pic(heroOf(id))} alt="" /><b>{id === 'pig' ? 'Heo đầy' : 'Ưu đãi'}</b><Badge meta={meta} id={id} /></button>)}
          {!meta.premium && can('pass') && <button className="side vip" onClick={() => setSub('ticket')}><img src={pic('hero-ve')} alt="" /><b>Vé vàng</b></button>}
        </div>
        <div className="middle"><h1 className="logo"><img src={pic('logo')} alt="Mèo Dọn Nhà" /></h1><div className="plot"><House home={meta.home} hat={meta.hat} /></div></div>
        <div className="rail">
          {can('gifts') && <button className="side" onClick={() => setSub('gifts')} data-id="gifts"><img src={pic('ic-lich')} alt="" /><b>Quà ngày</b>{giftReady(meta) && <em aria-label="có quà" />}</button>}
          {can('room') && <button className="side" onClick={() => setSub('room')} data-id="room"><img src={pic('ic-phong')} alt="" /><b>Phòng {placed(meta)}/{HOME.length}</b>{next2 && meta.coins >= next2.price && <em aria-label="đủ xu bày thêm" />}</button>}
          {now > 0 && <button className="side" onClick={() => setMeta((m) => ({ ...m, seen: m.seen.filter((x) => x !== 'story') }))} data-id="story"><img src={pic('h-sach')} alt="" /><b>Chuyện</b></button>}
        </div>
        <button className={`go ${LEVELS[now].hard ? 'hard' : ''}`} onClick={() => enter(now)}><b>{loadRun()?.level === now ? 'Chơi tiếp' : `Màn ${now + 1}`}</b><span>{LEVELS[now].hard ? 'Màn khó · ' : ''}{LEVELS[now].name}</span>
          {meta.streak > 1 && <i className="streak" aria-label={`Chuỗi thắng ${meta.streak}`}><img src={pic('lua')} alt="" />{meta.streak}</i>}</button>
      </div>}
      {tab === 'map' && <MapPage meta={meta} onOpen={(w) => (current(meta) >= w * 5 ? setSub(w) : say(`Xong màn ${w * 5} là tới đây!`))} />}
      {tab === 'tasks' && <TaskPage meta={meta} set={setMeta} onGot={gift} />}
      {tab === 'pass' && <PassPage meta={meta} set={setMeta} onGot={gift} onBuy={want} />}
      {tab === 'shop' && <ShopPage meta={meta} set={setMeta} onGot={gift} onBuy={want} />}
      <nav className="tabs" aria-label="Các mục">{TABS.map(({ id, name, icon, need }) => { const shut = need && !can(need), n = shut ? 0 : id === 'tasks' ? red.tasks : id === 'pass' ? red.pass : 0
        return <button key={id} className={`${id} ${shut ? 'shut' : ''}`} aria-current={tab === id ? 'page' : undefined} onClick={() => (shut ? say(`${name} mở ở màn ${opensAt(need)}`) : setTab(id))}>
          <span><img src={pic(icon)} alt="" />{shut && <img className="lock" src={pic('o-khoa')} alt="" />}</span><b>{shut ? `Màn ${opensAt(need)}` : name}</b>{n > 0 && <em aria-label={`${n} quà chờ nhận`}>{n}</em>}</button> })}</nav>
    </main>}

    {sub !== null && <div className="full" key={sub}><div className="top"><button className="round" aria-label="Quay lại" onClick={() => setSub(null)}><Face n="ve" /></button>{purse}</div>
      {sub === 'gifts' ? <GiftPage meta={meta} set={setMeta} onGot={gift} />
        : sub === 'room' ? <HomePage meta={meta} set={setMeta} onGot={gift} onPoor={toShop} />
        : sub === 'ticket' ? <TicketPage meta={meta} onPay={() => { setSub(null); pay('pass') }} />
        : sub === 'shop' ? <ShopPage meta={meta} set={setMeta} onGot={gift} onBuy={want} />
        : <LandPage meta={meta} land={sub} onPlay={(l) => { setSub(null); enter(l) }} />}</div>}
    {hello && <Hello place={WORLDS[world].name} lines={WORLDS[world].hello} hat={meta.hat} onDone={() => saw(`w${world}`)} />}
    {set && <Panel tone="la" frame="so" band="vang" title="Cài đặt" onClose={() => setSet(false)} crown={<img className="cat tea" src={pic('meo-tra')} alt="" />}>
      <Switches meta={meta} setMeta={setMeta} /><button className="pill la big" onClick={() => setSet(false)}>Xong</button><div className="two"><Install /></div>
      <button className="text" onClick={() => { if (!sure) { setSure(true); return } localStorage.removeItem(RUN); setMeta(() => refresh(start(), today())); setSet(false); setSure(false); setTab('home') }}>{sure ? 'Xoá hết và chơi lại từ màn 1?' : 'Chơi lại từ đầu'}</button></Panel>}
    {cart && <Panel tone="vang" frame="qua" band="do" title={PACKS[cart].name} rays onClose={() => setCart(null)}>
      <div className="scene sale"><i className="rays" /><img className="cat jump" src={pic(heroOf(cart))} alt="" /><Badge meta={meta} id={cart} /></div>
      {PACKS[cart].noAds && <p>Mọi phần thưởng cần xem quảng cáo đều nhận ngay.</p>}<span className="loot"><Bagful bag={inside(meta, cart)} /></span>
      <button className="pill luc big" onClick={() => pay(cart)}>{dong(PACKS[cart].price)}</button><small>Bản thử: không trừ tiền thật.</small></Panel>}
    {shown && <Panel tone="vang" frame="hoa" band="vang" title="Mở khoá!" rays>
      <div className="scene sale new"><i className="rays" /><img className="cat jump" src={pic(ICONS[shown.id])} alt="" /><img className="key" src={pic('chia-khoa')} alt="" /></div>
      <p><b>{shown.name}</b>{shown.line}</p>
      <button className="pill la big" onClick={() => { setMeta((m) => met(m, shown.id)); go(shown.id) }}><Sign n="choi" />{run ? 'Thử luôn' : 'Xem ngay'}</button></Panel>}
    {toast && <div className="toast" key={toast.n} role="status">{toast.text}</div>}
    {got && <Got bag={got} onDone={() => setGot(null)} />}
    {ad && <div className="ad" role="dialog" aria-label="Quảng cáo giả"><small>Quảng cáo (giả lập)</small><b>{ad.left}</b><p>Bản thật sẽ chiếu video ở đây</p></div>}
    {!meta.seen.includes('story') && <Story again={now > 0} onDone={() => saw('story')} />}
  </>
}
