import { describe, expect, it } from 'vitest'
import { LAST, start, win, type Meta } from '../src/engine/meta'
import { met, news, opened, opensAt, UNLOCKS, veteran } from '../src/engine/unlock'

const won = (n: number): Meta => { let m = start(); for (let i = 0; i < n; i++) m = win(m, { level: i, rescues: 0, items: 20, bins: 6, hard: false }); return m }
describe('mở khoá dần', () => {
  it('người mới chỉ thấy nút chơi; mỗi màn thêm nhiều nhất một thứ', () => {
    expect(UNLOCKS.filter((u) => opened(start(), u.id))).toEqual([])
    expect(new Set(UNLOCKS.map((u) => u.at)).size).toBe(UNLOCKS.length)
    for (const u of UNLOCKS) { expect(opened(won(u.at - 2), u.id)).toBe(false); expect(opened(won(u.at - 1), u.id)).toBe(true) }
    expect(opened(won(LAST), 'pig')).toBe(true); expect(opensAt('shop')).toBe(5)
  })
  it('giới thiệu mỗi thứ một lần, đồ trong ván tách riêng với đồ ở màn chính', () => {
    const m = won(2); expect(news(m, true)?.id).toBe('hint'); expect(news(m, false)?.id).toBe('gifts')
    expect(news(met(m, 'gifts'), false)).toBeUndefined(); expect(news(met(m, 'hint'), true)).toBeUndefined()
  })
  it('người chơi cũ không bị giới thiệu lại thứ đã dùng, nhưng thứ mở sau vẫn báo', () => {
    const m = veteran(won(4)); expect(news(m, false)).toBeUndefined(); expect(news(m, true)).toBeUndefined(); expect(veteran(m)).toBe(m)
    expect(veteran(start())).toEqual(start())
    expect(news({ ...m, stars: Array(5).fill(3) }, false)?.id).toBe('map')
  })
})
