import { describe, expect, it } from 'vitest'
import { KINDS, type Kind } from '../src/engine/kinds'
import { bar, climb, LANDS, LOBBY, midi, musicOn, same, songOf, THEMES, thud, triad } from '../src/engine/music'
import { echo, fit, mix, RATE, render, SOUNDS, TOOLS, type Tool } from '../src/engine/synth'
import { WORLDS } from '../src/engine/worlds'

const peak = (w: Float32Array) => w.reduce((m, v) => Math.max(m, Math.abs(v)), 0)
describe('tiếng động', () => {
  it('mọi tiếng đều nghe được, không vỡ, bắt đầu và kết thúc êm', () => {
    for (const s of SOUNDS) {
      const w = render(s)
      expect(w.every(Number.isFinite), s).toBe(true)
      expect(peak(w), s).toBeGreaterThan(0.03); expect(peak(w), s).toBeLessThanOrEqual(0.901)
      expect(Math.abs(w[0]), s).toBeLessThan(0.001); expect(Math.abs(w[w.length - 1]), s).toBeLessThan(0.001)
      expect(w.length / RATE, s).toBeLessThan(4.1)
    }
  })
  it('lần nào tạo cũng ra đúng một tiếng', () => expect(render('page')).toEqual(render('page')))
  it('tiếng lặp nhiều nhỏ hơn tiếng thưởng', () => { const rms = (w: Float32Array) => { let m = 0; for (let i = 0; i + 1764 < w.length; i += 400) m = Math.max(m, Math.sqrt(w.slice(i, i + 1764).reduce((s, v) => s + v * v, 0) / 1764)); return m }
    expect(rms(render('tap'))).toBeLessThan(rms(render('done'))); expect(rms(render('done'))).toBeLessThan(rms(render('win'))) })
  it('trộn: đúng chỗ, đúng to nhỏ; phát nhanh thì ngắn lại', () => {
    const w = new Float32Array([1, 1, 1, 1])
    expect([...mix([[0, w, 0.5], [2 / RATE, w]])]).toEqual([0.5, 0.5, 1.5, 1.5, 1, 1])
    expect(mix([[0, w, 1, 2]]).length).toBe(2)
  })
  it('im lặng thì vẫn im lặng', () => expect(peak(fit(new Float32Array(100), 0.2))).toBe(0))
  it('đuôi vang tắt dần', () => { const w = echo(); expect(peak(w.slice(-2000))).toBeLessThan(peak(w) * 0.05) })
  it('đuôi vang dài như nhau ở mọi tần số loa', () => { for (const r of [24000, 44100, 48000]) expect(echo(r).length / r).toBeCloseTo(1.3, 2) })
  it('nhạc cụ đúng cao độ', () => {
    for (const t of ['box', 'marimba', 'guitar'] as Tool[]) { // so khớp với chính nó lệch một chu kỳ
      const w = TOOLS[t](60), n = 8000, score = (lag: number) => { let s = 0; for (let i = 2000; i < n; i++) s += w[i] * w[i + lag]; return s }
      let best = 100; for (let lag = 100; lag < 260; lag++) if (score(lag) > score(best)) best = lag
      expect(Math.abs(best - RATE / 261.63), t).toBeLessThan(2)
    }
    expect(peak(TOOLS.shaker())).toBeGreaterThan(0)
  })
})
describe('nhạc nền', () => {
  it('đọc nốt và hợp âm', () => { expect(midi('A4')).toBe(69); expect(midi('G#5')).toBe(80); expect(triad('C').map((n) => n % 12).sort((a, b) => a - b)).toEqual([0, 4, 7]); expect(triad('Am').map((n) => n % 12).sort((a, b) => a - b)).toEqual([0, 4, 9]) })
  it('mỗi ô nhịp viết đủ số phách', () => { for (const [n, t] of Object.entries(THEMES)) for (const [c, tune] of t.bars) expect(tune.split(' ').reduce((s, w) => s + Number(w.split(':')[1]), 0), `${n} ${c} ${tune}`).toBe(t.beats) })
  it('phách mạnh của giai điệu không chỏi hợp âm', () => { for (const [n, t] of Object.entries(THEMES)) for (const [c, tune] of t.bars) { const m = tune.split(':')[0]; if (m === 'r') continue; const p = midi(m) % 12; for (const k of triad(c)) expect((p - (k % 12) + 12) % 12, `${n} ${c} ${m}`).not.toBe(1) } })
  it('mọi bài: nốt nằm trong ô nhịp và trong tầm nghe được, vòng nào cũng khác vòng trước', () => {
    for (const s of [LOBBY, ...LANDS]) for (let n = 0; n < 70; n++) { const b = bar(s, n); expect(b.notes.length).toBeGreaterThan(2); for (const o of b.notes) { expect(o.at).toBeGreaterThanOrEqual(0); expect(o.at).toBeLessThan(b.secs); expect(o.midi).toBeGreaterThan(28); expect(o.midi).toBeLessThan(97) } }
    expect(bar(LOBBY, 0).notes.some((o) => o.tool === 'lead')).toBe(false); expect(bar(LOBBY, 16).notes.some((o) => o.tool === 'lead')).toBe(true); expect(bar(LANDS[0], 34).notes.length).toBeGreaterThan(bar(LANDS[0], 32).notes.length)
  })
  it('vùng nào cũng có bản riêng; màn mất điện thì chuyển nhạc đêm', () => { expect(LANDS.length).toBe(WORLDS.length); expect(new Set(LANDS.map((s) => JSON.stringify(s))).size).toBe(LANDS.length); expect(songOf(3).theme).toBe('day'); expect(songOf(3, true).theme).toBe('night'); expect(same(songOf(1), songOf(1))).toBe(true); expect(same(songOf(1), null)).toBe(false) })
})
it('nhặt liên tiếp thì nốt leo dần, có trần', () => { for (let i = 1; i < 9; i++) expect(climb(i)).toBeGreaterThan(climb(i - 1)); expect(climb(50)).toBe(climb(8)); expect(climb(-2)).toBe(1) })
it('món nào cũng có tiếng rơi', () => { for (const k of Object.keys(KINDS) as Kind[]) expect(SOUNDS).toContain(thud(k)); expect([thud('pillow'), thud('pot'), thud('jewel'), thud('books')]).toEqual(['cloth', 'metal', 'glass', 'wood']) })
it('công tắc nhạc: chưa chọn thì theo công tắc tiếng cũ', () => { expect(musicOn({ mute: true })).toBe(false); expect(musicOn({ mute: false })).toBe(true); expect(musicOn({ mute: true, noMusic: false })).toBe(true) })
