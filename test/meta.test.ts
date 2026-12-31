import { describe, expect, it } from 'vitest'
import { bestCoins, lockedGifts, PASS_BAG, decorate, fail, GIFTS, giftReady, HATS, HOME, HOME_GIFTS, inside, PIG, pity, placed, saving, takeGift, wear, worth, adLeft, chestPrice, keepStreak, lose, buy, claimTask, claimTier, current, dayTasks, give, LAST, onSale, PACKS, PRICE, refresh, reward, start, starsFor, SWAPS, swap, taskReady, TASKS, TASK_XP, tier, tierReady, TIERS, TIER_XP, unlocked, use, waiting, win } from '../src/engine/meta'

const w = (level: number, rescues = 0, hard = false) => ({ level, rescues, items: 20, bins: 6, hard })
describe('ngoài ván', () => {
  it('qua màn nào mở màn kế; chơi lại không tụt sao, chỉ được ít xu và không cày được điểm mùa', () => {
    let m = win(start(), w(0)); expect(current(m)).toBe(1); expect(unlocked(m, 2)).toBe(false); expect(m.coins).toBe(180); expect(m.streak).toBe(1); expect(m.xp).toBe(30)
    m = win(m, w(0, 2)); expect(m.stars[0]).toBe(3); expect(m.coins).toBe(185); expect(m.streak).toBe(1); expect(m.xp).toBe(30)
    expect(reward(m, w(4, 0, true)).coins).toBe(66); expect(reward({ ...m, streak: 99 }, w(4)).coins).toBe(60); expect(starsFor(9)).toBe(1)
    expect(win(m, w(3)).stars).toEqual([3, 0, 0, 3])
    expect(current({ ...m, stars: Array(LAST).fill(3) })).toBe(LAST - 1)
  })
  it('trợ giúp: dùng đồ có sẵn trước, hết thì trừ xu, không đủ xu thì thôi', () => {
    let m = { ...start(), chests: 1, coins: chestPrice(0) }
    m = use(m, 'chest')!; expect([m.chests, m.coins]).toEqual([0, chestPrice(0)])
    m = use(m, 'chest')!; expect(m.coins).toBe(0)
    expect(use(m, 'chest')).toBeNull(); expect(use({ ...m, hints: 1 }, 'hint')!.hints).toBe(0)
  })
  it('cứu nhiều lần trong một ván thì đắt dần; thua mất chuỗi trừ khi trả xu; quảng cáo cứu có hạn mỗi ngày', () => {
    expect([0, 1, 2, 9].map(chestPrice)).toEqual([150, 300, 600, 600]); expect(use({ ...start(), chests: 0, coins: 200 }, 'chest', 1)).toBeNull()
    const m = { ...start(), streak: 4, coins: PRICE.streak }; expect(lose(m, 3).streak).toBe(0); expect(keepStreak(m, 3)).toMatchObject({ streak: 4, coins: 0 }); expect(keepStreak({ ...m, coins: 0 }, 3)).toBeNull()
    expect(use(m, 'magnet')!.magnets).toBe(0); expect(adLeft({ ...m, ads: 5 })).toBe(0); expect(refresh({ ...m, ads: 2, day: 'x' }, 'y').ads).toBe(0)
  })
  it('thua hai lần liền ở một màn thì bà gửi nam châm; đổi màn hoặc thắng thì đếm lại', () => {
    let m = lose(start(), 6); expect(pity(m, 6)).toBe(true); expect(pity(m, 7)).toBe(false)
    const n = m.magnets; m = fail(m, 6); expect(m.magnets).toBe(n + 1); expect(pity(m, 6)).toBe(false)
    expect(win(m, w(6)).fails.n).toBe(0)
  })
  it('phòng của Miu: tốn xu lần đầu, đổi kiểu miễn phí, đủ mốc có quà', () => {
    expect(decorate({ ...start(), coins: 0 }, 0, 1)).toBeNull()
    let m = { ...start(), coins: 9999 }, got = 0
    HOME.forEach((_, i) => { const r = decorate(m, i, 1)!; m = r.meta; if (r.gift) got++ })
    expect(placed(m)).toBe(HOME.length); expect(got).toBe(HOME_GIFTS.length)
    const r = decorate(m, 0, 3)!; expect(r.meta.coins).toBe(m.coins); expect(r.gift).toBeNull(); expect(r.meta.home[0]).toBe(3)
  })
  it('mũ: mua rồi đội luôn, bấm lại thì bỏ ra, đã có thì không trả xu nữa', () => {
    const k = HATS[0].kind; expect(wear({ ...start(), coins: 0 }, k)).toBeNull(); expect(wear(start(), 'x')).toBeNull()
    let m = wear({ ...start(), coins: HATS[0].price }, k)!; expect([m.hat, m.coins]).toEqual([k, 0]); m = wear(m, k)!; expect(m.hat).toBe(''); expect(wear(m, k)!.hat).toBe(k)
  })
  it('quà ngày: mỗi ngày một ô, bỏ lỡ vẫn nhận tiếp đúng ô', () => {
    let m = refresh(start(), 'a'); expect(giftReady(m)).toBe(true); m = takeGift(m); expect(takeGift(m)).toBe(m); expect(m.coins).toBe(start().coins + GIFTS[0].coins!)
    m = takeGift(refresh(m, 'ngày rất lâu sau')); expect(m.gifts).toBe(2); expect(giftReady(start())).toBe(false)
  })
  it('heo đất: đầy dần theo màn mới, có trần, mua là lấy hết; mức lợi ghi trên gói là số thật', () => {
    let m = start(); for (let i = 0; i < 49; i++) m = win(m, w(i, 0, i % 5 === 4)); expect(m.pig).toBeLessThanOrEqual(PIG.max); expect(win(m, w(0)).pig).toBe(m.pig)
    expect(onSale(start(), 'pig')).toBe(false); expect(inside(m, 'pig')).toEqual({ coins: m.pig }); const b = buy(m, 'pig'); expect([b.coins, b.pig]).toEqual([m.coins + m.pig, 0])
    expect(saving(m, 'c1')).toBe(0); for (const id of ['start', 'save', 'c2', 'c3', 'pig']) expect(saving(m, id)).toBeGreaterThan(10); expect(worth({ hints: 1, chests: 1 })).toBe(PRICE.hint + chestPrice(0))
  })
  it('nhiệm vụ đổi theo ngày, bốn việc khác loại, nhận thưởng đúng một lần', () => {
    for (let d = 1; d < 29; d++) { const t = dayTasks(`2027-01-${d}`); expect(new Set(t.map((x) => TASKS[x.id].goal)).size).toBe(4) }
    let m = refresh(start(), 'a'); expect(refresh(m, 'a')).toBe(m); expect(refresh(m, 'b').day).toBe('b')
    const id = m.tasks[0].id; expect(claimTask(m, id)).toBe(m); expect(claimTask(m, 'x')).toBe(m)
    for (let i = 0; i < 8; i++) m = win(m, w(i)); expect(m.tasks.every(taskReady)).toBe(true); expect(waiting(m).tasks).toBe(4)
    const n = claimTask(m, id); expect(n.xp).toBe(m.xp + TASK_XP); expect(claimTask(n, id)).toBe(n)
  })
  it('vé mùa: tới bậc mới nhận, hàng vàng phải có vé, vé mua sau vẫn nhận bù', () => {
    let m = { ...start(), xp: TIER_XP * 2 }; expect(tier(m)).toBe(2)
    expect(tierReady(m, 0, 'free')).toBe(true); expect(tierReady(m, 2, 'free')).toBe(false); expect(claimTier(m, 0, 'paid')).toBe(m)
    m = claimTier(m, 0, 'free'); expect(claimTier(m, 0, 'free')).toBe(m); expect(waiting(m).pass).toBe(1)
    m = buy(m, 'pass'); expect(waiting(m).pass).toBe(3); expect(claimTier(m, 0, 'paid').hints).toBe(m.hints + 3)
    expect(tier({ ...m, xp: 1e6 })).toBe(TIERS.length)
  })
  it('cửa hàng: gói mua một lần thì không mua lại được; đổi xu cần đủ xu', () => {
    let m = buy(start(), 'start'); expect(m.chests).toBe(1 + PACKS.start.bag.chests!); expect(onSale(m, 'start')).toBe(false); expect(buy(m, 'start')).toBe(m)
    m = buy(m, 'noads'); expect(m.noAds).toBe(true); expect(buy(buy(m, 'c1'), 'c1').coins).toBe(m.coins + 1200)
    expect(swap({ ...m, coins: 0 }, 0)).toBeNull(); expect(swap(m, 1)!.coins).toBe(m.coins - SWAPS[1].coins); expect(give(m, {})).toEqual(m)
  })
})

describe('nhãn ở cửa hàng', () => {
  it('nhãn lợi nhất và phần trăm đều tính từ hàng thật', () => {
    const m = start(); expect(bestCoins(m)).toBe('c3'); expect(saving(m, 'pass')).toBeGreaterThan(saving(m, 'start'))
    expect(PASS_BAG.coins).toBe(TIERS.reduce((s, t) => s + (t.paid.coins ?? 0), 0))
  })
  it('quà vàng đang chờ chỉ gồm các bậc đã đạt, có vé rồi thì hết chờ', () => {
    const m = start(); expect(lockedGifts(m)).toEqual({})
    expect(lockedGifts({ ...m, xp: 2 * TIER_XP })).toEqual({ hints: 3, coins: TIERS[1].paid.coins })
    expect(lockedGifts({ ...m, xp: 2 * TIER_XP, premium: true })).toEqual({})
  })
})
