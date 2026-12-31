import type { Kind } from './kinds'
import type { Sound, Tool } from './synth'

/** Bản nhạc viết bằng chữ, máy tự chơi. Mỗi ô nhịp: hợp âm và giai điệu ("nốt:số phách", r là lặng). */
export interface Theme { beats: number; bpm: number; bars: [chord: string, tune: string][] }
export interface Note { at: number; midi: number; gain: number; tool: Tool | 'lead' }
const NAMES: Record<string, number> = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 }
export const midi = (s: string) => NAMES[s[0]] + (s[1] === '#' ? 1 : 0) + 12 * (Number(s.at(-1)) + 1)
/** ba nốt của hợp âm, quanh quãng giữa đàn */
export const triad = (s: string) => { const r = 48 + NAMES[s[0]], m = s.endsWith('m'); return [r, r + (m ? 3 : 4), r + 7].map((n) => (n < 52 ? n + 12 : n)).sort((a, b) => a - b) }

export const THEMES = {
  /** điệu van ấm áp kiểu hộp nhạc */
  home: { beats: 3, bpm: 100, bars: [
    ['C', 'E5:2 G5:1'], ['Am', 'E5:2 C5:1'], ['F', 'A4:1 C5:1 F5:1'], ['G', 'D5:3'], ['C', 'E5:2 G5:1'], ['Am', 'C6:2 A5:1'], ['Dm', 'F5:1 A5:1 F5:1'], ['G', 'G5:3'],
    ['F', 'A5:2 F5:1'], ['G', 'B5:2 G5:1'], ['Em', 'G5:2 E5:1'], ['Am', 'C5:1 E5:1 A5:1'], ['Dm', 'F5:2 D5:1'], ['G', 'B4:1 D5:1 F5:1'], ['C', 'E5:3'], ['C', 'r:3']] },
  /** ban ngày, nhún nhảy */
  day: { beats: 4, bpm: 104, bars: [
    ['C', 'G5:.5 E5:.5 C5:1 E5:.5 G5:.5 r:1'], ['G', 'D5:.5 G5:.5 B5:1 G5:1 r:1'], ['Am', 'C6:1 B5:.5 A5:.5 E5:1 r:1'], ['F', 'F5:.5 A5:.5 G5:.5 F5:.5 C5:1 r:1'],
    ['C', 'G5:.5 E5:.5 C5:1 E5:.5 G5:.5 r:1'], ['G', 'B5:1 A5:.5 G5:.5 D5:1 r:1'], ['F', 'A5:.5 G5:.5 F5:.5 E5:.5 F5:1 r:1'], ['G', 'G5:2 r:2'],
    ['Am', 'E5:.5 A5:.5 C6:1 B5:.5 A5:.5 r:1'], ['Em', 'B5:1 G5:1 E5:1 r:1'], ['F', 'A5:.5 F5:.5 C5:1 F5:1 r:1'], ['C', 'G5:1 E5:1 C5:1 r:1'],
    ['Dm', 'D5:.5 F5:.5 A5:1 F5:1 r:1'], ['F', 'C6:1 A5:1 F5:1 r:1'], ['G', 'B5:.5 A5:.5 G5:1 D5:1 r:1'], ['G', 'G5:1 r:3']] },
  /** đêm, thong thả */
  night: { beats: 4, bpm: 76, bars: [
    ['Am', 'A5:2 E5:2'], ['F', 'C6:2 A5:2'], ['C', 'G5:3 E5:1'], ['G', 'D5:4'], ['Am', 'A5:2 C6:2'], ['F', 'F5:2 A5:2'], ['Dm', 'F5:1 E5:1 D5:2'], ['E', 'E5:2 G#5:2'],
    ['F', 'A5:2 C6:2'], ['G', 'B5:2 G5:2'], ['Em', 'E5:3 G5:1'], ['Am', 'A5:4'], ['Dm', 'F5:2 D5:2'], ['Am', 'E5:2 C5:2'], ['E', 'B4:2 D5:1 G#4:1'], ['Am', 'A4:4']] },
} satisfies Record<string, Theme>

export interface Song { theme: keyof typeof THEMES; shift: number; pace: number; lead: Tool; back: Tool }
const song = (theme: Song['theme'], shift: number, pace: number, lead: Tool, back: Tool): Song => ({ theme, shift, pace, lead, back })
export const LOBBY = song('home', 0, 1, 'box', 'guitar')
/** mỗi vùng đất một bản phối: cùng ba giai điệu, khác giọng, nhịp và nhạc cụ */
export const LANDS: Song[] = [
  song('day', 0, 0.94, 'marimba', 'guitar'), song('day', 5, 1, 'box', 'marimba'), song('night', 0, 1, 'guitar', 'guitar'), song('day', -2, 1.06, 'guitar', 'marimba'), song('home', -3, 1.12, 'marimba', 'guitar'),
  song('home', -5, 1.3, 'guitar', 'marimba'), song('night', 3, 0.95, 'box', 'marimba'), song('night', -2, 1.35, 'marimba', 'marimba'), song('night', 5, 1.1, 'box', 'box'), song('home', 4, 0.92, 'box', 'marimba')]
/** màn mất điện thì chuyển sang nhạc đêm của vùng đó */
export const songOf = (world: number, dark?: boolean): Song => (dark ? { ...LANDS[world], theme: 'night', pace: 0.95 } : LANDS[world])
export const same = (a: Song | null, b: Song | null) => JSON.stringify(a) === JSON.stringify(b)

/** Một ô nhịp thứ n (đếm mãi không dừng). Bốn lượt một vòng: đệm không, có giai điệu, giai điệu nghỉ xen kẽ, đủ cả; nghe lâu đỡ chán. */
export function bar(s: Song, n: number): { notes: Note[]; secs: number } {
  const t: Theme = THEMES[s.theme], [name, tune] = t.bars[n % t.bars.length], round = Math.floor(n / t.bars.length) % 4, beat = 60 / (t.bpm * s.pace)
  const [a, b, c] = triad(name), root = 36 + ((NAMES[name[0]] + 5) % 12) - 5, notes: Note[] = []
  const put = (at: number, m: number, gain: number, tool: Note['tool']) => notes.push({ at: at * beat, midi: m + s.shift, gain, tool })
  put(0, root < 36 ? root + 12 : root, 0.75, 'bass')
  if (t.beats === 3) { for (const at of [1, 2]) { put(at, b, 0.3, s.back); put(at + 0.015, c, 0.26, s.back) } } // chùm-cha-cha
  else if (s.theme === 'day') { put(2, (root < 36 ? root + 12 : root) + 7, 0.5, 'bass'); [a, c, b, c, a, c, b].forEach((m, i) => put(0.5 + i * 0.5, m, i % 2 ? 0.24 : 0.32, s.back)) }
  else [a, b, c, b + 12, c, b].forEach((m, i) => put(0.5 + i * 0.5, m, 0.24, s.back))
  if (s.theme === 'day' && round > 0) for (let i = 1; i < 4; i += 2) put(i, 60, 0.35, 'shaker')
  if (round === 1 || round === 3 || (round === 2 && n % 4 > 1)) {
    let at = 0
    for (const w of tune.split(' ')) { const [m, len] = w.split(':'); if (m !== 'r') put(at, midi(m), at % 1 ? 0.5 : 0.62, 'lead'); at += Number(len) }
  }
  return { notes, secs: t.beats * beat }
}

/** nhặt đúng liên tiếp: leo thang năm nốt nên nhanh chậm thế nào nghe cũng thuận */
const CLIMB = [0, 2, 4, 7, 9, 12, 14, 16, 19]
export const climb = (step: number) => 2 ** (CLIMB[Math.max(0, Math.min(CLIMB.length - 1, step))] / 12)

const STUFF: Partial<Record<Sound, Kind[]>> = {
  cloth: ['bear', 'pillow', 'slipper', 'bag', 'blanket', 'sweater', 'hat', 'yarn', 'boots', 'umbrella', 'witchhat', 'kite', 'balloon', 'bread', 'nonla', 'hamper', 'tulip', 'seedling'],
  metal: ['pot', 'kettle', 'toaster', 'pan', 'radio', 'camera', 'clock', 'lantern', 'watercan', 'anchor', 'compass', 'helmet', 'rocket', 'robot', 'dryer', 'phones'],
  glass: ['teapot', 'lamp', 'jewel', 'potion', 'crystal', 'candle', 'globe', 'shell', 'eggs', 'cactus'],
}
/** món làm bằng gì thì rơi vào thùng kêu như thế; còn lại kêu như gỗ */
export const thud = (k: Kind): Sound => (Object.keys(STUFF) as Sound[]).find((s) => STUFF[s]!.includes(k)) ?? 'wood'
/** chưa chọn riêng cho nhạc thì theo công tắc tiếng cũ */
export const musicOn = (m: { mute: boolean; noMusic?: boolean }) => !(m.noMusic ?? m.mute)
