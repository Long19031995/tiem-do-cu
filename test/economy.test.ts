import { expect, it } from 'vitest'
import { casualPlay, openChest, stashTray, startGame, type Game } from '../src/engine/game'
import { createLevel, LEVELS, rng } from '../src/engine/levels'
import { AD_RESCUES, chestPrice, claimTask, claimTier, decorate, fail, HOME, lose, placed, refresh, start, takeGift, taskReady, TIERS, use, win, type Meta } from '../src/engine/meta'

/** Một người chơi thường: 7 màn một ngày, bí thì mở rương, hết rương thì trả xu một lần, rồi mới xem quảng cáo; dư xu thì bày phòng. */
function live(seed: number) {
  const rand = rng(seed); let m: Meta = start(), tries = 0, short = 0, stuck = 0, spent = 0, wins = 0, day = 0; const at: number[] = [], days: number[] = []
  for (let i = 0; i < LEVELS.length; i++) for (let n = 1; ; n++) {
    if (tries++ % 9 === 0) { m = takeGift(refresh(m, `d${day++}`)) }
    let g: Game = casualPlay(createLevel(i, (n % 6) + 1), rand), paid = 0
    while (g.status === 'stuck') {
      stuck++
      const ready = m.chests > 0 || paid < 1 ? use(m, 'chest', g.rescues) : null
      if (ready) { if (m.chests === 0) { paid++; spent += chestPrice(g.rescues) } m = ready; g = casualPlay(openChest(g), rand) }
      else { if (m.chests === 0 && m.coins < chestPrice(0)) short++; if (m.ads < AD_RESCUES && g.rescues < 2) { m = { ...m, ads: m.ads + 1 }; g = casualPlay(stashTray(g), rand) } else break }
    }
    if (g.status !== 'won') { m = m.streak ? lose(m, i) : fail(m, i); continue }
    m = win(m, { level: i, rescues: g.rescues, items: g.board.items.length, bins: g.done.length, hard: LEVELS[i].hard }); wins++
    for (const t of m.tasks) if (taskReady(t)) m = claimTask(m, t.id)
    TIERS.forEach((_, k) => { m = claimTier(m, k, 'free') })
    const c = HOME.findIndex((_, k) => !m.home[k]); if (c >= 0 && m.coins >= HOME[c].price + 60) m = decorate(m, c, 1)!.meta
    at.push(m.coins); days.push(day); break
  }
  return { tries, short, stuck, spent, at, room: placed(m), day }
}
it('kinh tế: người không nạp vẫn đi hết 50 màn, nhưng có lúc thiếu xu; xu không chất đống', () => {
  const p = Array.from({ length: 6 }, (_, i) => live(i + 1)), avg = (f: (x: ReturnType<typeof live>) => number) => p.reduce((a, x) => a + f(x), 0) / p.length
  console.log(`50 màn: ${avg((x) => x.tries).toFixed(0)} lượt, ${avg((x) => x.day).toFixed(1)} ngày, bí ${avg((x) => x.stuck).toFixed(0)} lần, thiếu xu ${avg((x) => x.short).toFixed(0)} lần, bày ${avg((x) => x.room).toFixed(1)}/10 góc, xu cứu ${avg((x) => x.spent).toFixed(0)}; xu còn ở màn 10/20/30/40/50: ${[9, 19, 29, 39, 49].map((i) => avg((x) => x.at[i]).toFixed(0)).join('/')}`)
  expect(avg((x) => x.short)).toBeGreaterThan(4); expect(avg((x) => x.tries)).toBeLessThan(110)
  expect(Math.max(...p.flatMap((x) => x.at.slice(0, 45)))).toBeLessThan(1200)
  expect(avg((x) => x.room)).toBeGreaterThan(3)
}, 300000)
it('rương đã trả xu thì đáng: cứu được nhiều hơn hẳn so với chỉ cất khay', () => {
  let plain = 0, big = 0, all = 0
  for (let i = 14; i < 50; i += 5) for (let s = 1; s <= 4; s++) for (let k = 0; k < 6; k++) { const r = () => rng(s * 100 + k), g = casualPlay(createLevel(i, s), r()); if (g.status !== 'stuck') continue; all++; if (casualPlay(stashTray(g), r()).status === 'won') plain++; if (casualPlay(openChest(g), r()).status === 'won') big++ }
  console.log(`cứu được: quảng cáo ${((100 * plain) / all).toFixed(0)}%, rương ${((100 * big) / all).toFixed(0)}%`)
  expect(big).toBeGreaterThan(plain * 1.15); expect(startGame({ items: [], width: 1, height: 1 }, [], 1).rescues).toBe(0)
}, 120000)
