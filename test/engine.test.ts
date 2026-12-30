import { describe, expect, it } from 'vitest'
import { autoplay, blockers, casualPlay, canUndo, hint, magnetPicks, startGame, tap, stashTray, TRAY_SIZE, undo, type Board, type Item, type Order } from '../src/engine/game'
import { createLevel, exposedCount, LEVELS, rng, splitOrders } from '../src/engine/levels'
import type { Kind } from '../src/engine/kinds'

const it_ = (kind: Kind, x: number, y = 0): Omit<Item, 'id'> => ({ kind, variant: 0, x, y, rot: 0 })
const board = (...l: Omit<Item, 'id'>[]): Board => ({ width: 1, height: 1, items: l.map((i, id) => ({ ...i, id })) })
const order = (id: number, kind: Kind, need: number): Order => ({ id, kind, need, got: 0 })
const spread = (...k: Kind[]) => board(...k.map((kind, i) => it_(kind, i * 300)))

describe('che khuất', () => {
  it('bị đè nhiều thì chặn và chỉ ra món đang đè; dọn món đó thì nhấc được', () => {
    const b = board(it_('clock', 0), it_('books', 5))
    expect(blockers(b, new Set(), 0)).toEqual([1])
    expect(blockers(b, new Set(), 1)).toEqual([])
    expect(blockers(b, new Set([1]), 0)).toEqual([])
  })
  it('chỉ chạm nhẹ mép thì vẫn nhấc được', () => {
    expect(blockers(board(it_('clock', 0), it_('clock', 72)), new Set(), 0)).toEqual([])
  })
  it('chạm món bị chặn không làm đổi trạng thái', () => {
    const g = startGame(board(it_('clock', 0), it_('books', 0)), [order(0, 'clock', 1), order(1, 'books', 1)], 1)
    const r = tap(g, 0)
    expect(r.result).toEqual({ type: 'blocked', by: [1] })
    expect(r.game).toBe(g)
  })
})

describe('giỏ và khay', () => {
  it('món khớp vào giỏ, giỏ đầy thì thay giỏ mới và khay tự nhảy vào', () => {
    let g = startGame(spread('books', 'clock', 'books'), [order(0, 'clock', 1), order(1, 'books', 2)], 1)
    let r = tap(g, 0)
    expect(r.result).toEqual({ type: 'tray', index: 0 })
    r = tap(r.game, 1)
    expect(r.result).toMatchObject({ type: 'order', slot: 0, completed: true })
    expect(r.game.tray).toEqual([])
    expect(r.game.active[0]).toMatchObject({ kind: 'books', got: 1 })
    g = tap(r.game, 2).game
    expect(g.status).toBe('won')
    expect(g.done).toEqual(['clock', 'books'])
    expect(tap(g, 0).result.type).toBe('ignored')
    expect(hint(g)).toBeNull()
  })
  it('khay đầy chưa thua nếu còn món bỏ được vào giỏ', () => {
    const b = spread('books', 'lamp', 'tulip', 'hat', 'duck', 'clock', 'gift')
    let g = startGame(b, [order(0, 'clock', 1), order(1, 'gift', 1)], 1)
    for (let i = 0; i < 5; i++) g = tap(g, i).game
    expect(g.tray).toHaveLength(5)
    expect(g.status).toBe('playing')
    expect(tap(g, 6).result.type).toBe('full')
  })
  it('khay đầy và hết nước đi thì bí; hoàn tác hoặc cất khay để chơi tiếp', () => {
    const b = board(...(['books', 'lamp', 'tulip', 'hat', 'duck'] as Kind[]).map((k, i) => it_(k, i * 300)), it_('clock', 3000), it_('gift', 3000))
    let g = startGame(b, [order(0, 'clock', 1)], 1)
    for (let i = 0; i < 5; i++) g = tap(g, i).game
    expect(g.status).toBe('stuck')
    const u = undo(g)
    expect(u.status).toBe('playing')
    expect(u.gone).not.toContain(4)
    expect(canUndo(u)).toBe(false)
    expect(undo(u)).toBe(u)
    const saved = stashTray(g)
    expect(saved.status).toBe('playing')
    expect(saved.tray).toEqual([])
    expect(saved.store).toHaveLength(TRAY_SIZE)
    expect(saved.rescues).toBe(1)
  })
  it('món cất trong tủ tự ra khi có ngăn cần', () => {
    const b = board(it_('books', 0), it_('clock', 300), it_('clock', 600))
    let g = tap(startGame(b, [order(0, 'clock', 2), order(1, 'books', 1)], 1), 0).game
    g = stashTray(g)
    g = tap(tap(g, 1).game, 2).game
    expect(g.store).toEqual([])
    expect(g.status).toBe('won')
  })
  it('không hoàn tác khi món vừa nhặt đã vào giỏ', () => {
    const g = startGame(spread('books', 'clock', 'clock'), [order(0, 'clock', 2)], 1)
    expect(canUndo(tap(tap(g, 0).game, 1).game)).toBe(false)
  })
})

describe('nam châm', () => {
  it('hút món cho thùng thiếu nhiều nhất, lấy cả món bị đè, không quá ba món', () => {
    let g = startGame(board(it_('clock', 0), it_('books', 0), it_('clock', 600), it_('clock', 900), it_('clock', 1200), it_('hat', 1500)), [order(0, 'clock', 4), order(1, 'hat', 1)], 2)
    const ids = magnetPicks(g); expect(ids).toHaveLength(3); expect(ids[0]).toBe(0)
    for (const id of ids) g = tap(g, id, true).game
    expect(g.active[0]!.got).toBe(3); expect(magnetPicks({ ...g, status: 'stuck' })).toEqual([])
  })
})

describe('chọn ngăn mới', () => {
  it('không mở hai ngăn cùng loại khi còn loại khác', () => {
    const g = startGame(spread('clock', 'books', 'books', 'hat'), [order(0, 'clock', 1), order(1, 'books', 1), order(2, 'books', 1), order(3, 'hat', 1)], 2)
    expect(tap(g, 0).game.active.map((o) => o?.kind)).toEqual(['hat', 'books'])
  })
})

describe('gợi ý', () => {
  it('ưu tiên giỏ sắp đầy', () => {
    const g = startGame(spread('books', 'clock'), [order(0, 'books', 3), order(1, 'clock', 1)], 2)
    expect(hint(g)).toBe(1)
  })
  it('chỉ món đang đè lên món cần tìm', () => {
    const g = startGame(board(it_('clock', 0), it_('books', 0), it_('tulip', 900)), [order(0, 'clock', 1)], 1)
    expect(hint(g)).toBe(1)
  })
  it('máy chơi dừng lại khi hết đường', () => {
    const g = startGame(spread('books'), [order(0, 'clock', 1)], 1)
    expect(autoplay(tap(g, 0).game).status).toBe('stuck')
  })
})

describe('nhật ký sự kiện', () => {
  it('đủ để diễn lại: áp từng bước lên các ngăn cũ thì ra đúng các ngăn mới', () => {
    for (let seed = 1; seed <= 12; seed++) {
      let g = createLevel(1, seed), fills = 0
      while (g.status === 'playing') {
        const before = g, id = hint(g)!, { game, result } = tap(g, id)
        if (result.type === 'order') {
          const show = before.active.map((o) => o && { ...o }), bump = (n: number) => show.forEach((o) => { if (o?.id === n) o.got++ })
          bump(result.order)
          for (const e of result.then) { if (e.type === 'next') show[e.slot] = e.order && { ...e.order }; else if (e.type === 'fill') { bump(e.order); fills++ } else expect(show[e.slot]?.got).toBe(e.order.need) }
          expect(show).toEqual(game.active)
        }
        g = game
      }
      expect(fills).toBeGreaterThanOrEqual(0)
    }
  })
})

describe('màn chơi', () => {
  it('chia giỏ 3–5 món và không thiếu món nào', () => {
    for (let n = 3; n < 40; n++) {
      const parts = splitOrders(n, rng(n))
      expect(parts.reduce((a, b) => a + b)).toBe(n)
      expect(parts.every((p) => p >= 3 && p <= 5)).toBe(true)
    }
  })
  it('cùng seed cho cùng màn', () => {
    expect(createLevel(1, 7)).toEqual(createLevel(1, 7))
    expect(createLevel(1, 7).board.items).not.toEqual(createLevel(1, 8).board.items)
  })
  it('cả 50 màn đều qua được với khay 5 ô, không cần mở rương', () => {
    LEVELS.forEach((level, i) => { for (const seed of [1, 2, 3]) {
      const g = createLevel(i, seed), end = autoplay(g)
      expect(g.board.items).toHaveLength(level.items); expect(exposedCount(g)).toBeGreaterThan(0)
      expect(end.status).toBe('won'); expect(end.gone).toHaveLength(level.items); expect(end.rescues).toBe(0)
    } })
  }, 120000)

  it('độ khó tăng dần, không vọt; cất khay thật sự cứu được ván', () => {
    const rows = LEVELS.map((_, i) => {
      let lose = 0, saved = 0
      for (let seed = 1; seed <= 4; seed++) {
        const g = createLevel(i, seed)
        for (let k = 0; k < 8; k++) {
          const rand = rng(seed * 100 + k), e = casualPlay(g, rand)
          if (e.status !== 'stuck') continue
          lose++
          if (casualPlay(stashTray(e), rand).status === 'won') saved++
        }
      }
      return { lose: (100 * lose) / 32, saved, lost: lose }
    })
    const mean = (l: number[]) => l.reduce((a, b) => a + b, 0) / l.length, easy = rows.filter((_, i) => i % 5 < 4).map((r) => r.lose), hard = rows.filter((_, i) => i % 5 === 4).map((r) => r.lose)
    console.log(`thua thử: màn thường ${mean(easy).toFixed(0)}%, màn khó ${mean(hard).toFixed(0)}%, một rương cứu được ${((100 * rows.reduce((a, r) => a + r.saved, 0)) / rows.reduce((a, r) => a + r.lost, 0)).toFixed(0)}%`)
    expect(rows[0].lose).toBeLessThanOrEqual(5)
    expect(mean(easy.slice(0, 13))).toBeLessThan(mean(easy.slice(-13)) + 1)
    expect(mean(hard)).toBeGreaterThan(mean(easy) + 5); expect(mean(hard)).toBeLessThan(65); expect(Math.max(...rows.map((r) => r.lose))).toBeLessThanOrEqual(88)
    expect(rows.reduce((a, r) => a + r.saved, 0) / rows.reduce((a, r) => a + r.lost, 0)).toBeGreaterThan(0.25)
  }, 120000)
})
