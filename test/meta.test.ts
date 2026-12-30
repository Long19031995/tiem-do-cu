import { describe, expect, it } from 'vitest'
import { buy, claimTask, claimTier, current, dayTasks, give, LAST, onSale, PACKS, PRICE, refresh, reward, start, starsFor, SWAPS, swap, taskReady, TASKS, TASK_XP, tier, tierReady, TIERS, TIER_XP, unlocked, use, waiting, win } from '../src/engine/meta'

const w = (level: number, rescues = 0, hard = false) => ({ level, rescues, items: 20, bins: 6, hard })
describe('ngoài ván', () => {
  it('qua màn nào mở màn kế; chơi lại không tụt sao, chỉ được ít xu và không cày được điểm mùa', () => {
    let m = win(start(), w(0)); expect(current(m)).toBe(1); expect(unlocked(m, 2)).toBe(false); expect(m.coins).toBe(260); expect(m.xp).toBe(30)
    m = win(m, w(0, 2)); expect(m.stars[0]).toBe(3); expect(m.coins).toBe(270); expect(m.xp).toBe(30)
    expect(reward(m, w(4, 0, true)).coins).toBe(120); expect(starsFor(9)).toBe(1)
    expect(win(m, w(3)).stars).toEqual([3, 0, 0, 3])
    expect(current({ ...m, stars: Array(LAST).fill(3) })).toBe(LAST - 1)
  })
  it('trợ giúp: dùng đồ có sẵn trước, hết thì trừ xu, không đủ xu thì thôi', () => {
    let m = { ...start(), chests: 1, coins: PRICE.chest }
    m = use(m, 'chest')!; expect([m.chests, m.coins]).toEqual([0, PRICE.chest])
    m = use(m, 'chest')!; expect(m.coins).toBe(0)
    expect(use(m, 'chest')).toBeNull(); expect(use({ ...m, hints: 1 }, 'hint')!.hints).toBe(0)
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
