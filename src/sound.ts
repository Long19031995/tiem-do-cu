import { bar, climb, same, type Note, type Song } from './engine/music'
import { echo, RATE, render, SOUNDS, TOOLS, type Sound, type Tool, type Wave } from './engine/synth'

/** Phát tiếng. Trình duyệt chỉ cho kêu sau lần chạm đầu tiên, nên mọi thứ đợi ở đây tới lúc đó. */
let ctx: AudioContext | null = null, fx: GainNode, tune: GainNode, room: GainNode
let sfx = true, wanted: Song | null = null, music = true
const cache = new Map<string, AudioBuffer>(), last = new Map<Sound, number>()
const buffer = (key: string, f: () => Wave) => { let b = cache.get(key); if (!b) { const w = f(); b = ctx!.createBuffer(1, w.length, RATE); b.copyToChannel(w, 0); cache.set(key, b) } return b }
const gain = (v: number, to: AudioNode) => { const g = ctx!.createGain(); g.gain.value = v; g.connect(to); return g }
const LOUD = 0.5

function setup() {
  // để nhạc hay podcast người chơi đang mở vẫn chạy, và theo nút gạt im lặng của iPhone
  const n = navigator as Navigator & { audioSession?: { type: string } }; if (n.audioSession) n.audioSession.type = 'ambient'
  ctx = new AudioContext()
  const out = ctx.createDynamicsCompressor(); out.threshold.value = -10; out.ratio.value = 6; out.connect(ctx.destination)
  const hall = ctx.createConvolver(); hall.buffer = buffer('hall', echo); hall.connect(out)
  room = gain(0.22, hall); fx = gain(1, out); fx.connect(gain(0.35, room)); tune = gain(LOUD, out); tune.connect(room)
  // tạo sẵn từng tiếng lúc rảnh, khỏi khựng khi cần tới
  const list = [...SOUNDS]; const warm = () => { const s = list.shift(); if (s) { buffer(s, () => render(s)); setTimeout(warm, 25) } }; setTimeout(warm, 60)
}
function wake() {
  try { if (!ctx) setup(); if (ctx!.state !== 'running' && !document.hidden) void ctx!.resume().catch(() => {}); tend() } catch { /* máy không cho phát tiếng thì chơi im lặng */ }
}
for (const e of ['pointerup', 'touchend', 'click', 'keydown']) addEventListener(e, wake, { capture: true, passive: true })
document.addEventListener('visibilitychange', () => { if (ctx) void (document.hidden ? ctx.suspend() : ctx.resume()).catch(() => {}) })

/** step: leo cao độ theo chuỗi; wait: đợi bao nhiêu ms */
export function play(name: Sound, { step = 0, wait = 0 } = {}) {
  if (!sfx || !ctx || document.hidden) return
  const now = ctx.currentTime + wait / 1000
  if (Math.abs(now - (last.get(name) ?? -1)) < 0.035) return // hai tiếng giống hệt chồng nhau thì chỉ kêu một
  last.set(name, now)
  const s = ctx.createBufferSource(); s.buffer = buffer(name, () => render(name)); s.playbackRate.value = climb(step); s.connect(fx); s.start(now)
}
/** nhạc lùi xuống nhường chỗ cho tiếng thắng, thua */
export function duck(ms: number) {
  if (!ctx) return
  const g = tune.gain, t = ctx.currentTime
  g.cancelScheduledValues(t); g.setTargetAtTime(LOUD * 0.18, t, 0.12); g.setTargetAtTime(LOUD, t + ms / 1000, 0.7)
}

let on: { song: Song; out: GainNode; n: number; at: number } | null = null, timer: ReturnType<typeof setInterval> | undefined
function note(o: Note, at: number) {
  const tool: Tool = o.tool === 'lead' ? on!.song.lead : o.tool, base = tool === 'shaker' ? 60 : Math.round(o.midi / 12) * 12
  const s = ctx!.createBufferSource(); s.buffer = buffer(tool + base, () => TOOLS[tool](base)); s.playbackRate.value = 2 ** ((tool === 'shaker' ? 0 : o.midi - base) / 12)
  s.connect(gain(o.gain, on!.out)); s.start(Math.max(ctx!.currentTime, at))
}
/** giữ nhạc đúng bài đang cần, và xếp trước vài ô nhịp */
function tend() {
  if (!ctx) return
  const want = music ? wanted : null
  if (on && !same(on.song, want)) { const { out } = on; out.gain.setTargetAtTime(0, ctx.currentTime, 0.18); setTimeout(() => out.disconnect(), 1200); on = null }
  if (want && !on) on = { song: want, out: gain(1, tune), n: 0, at: ctx.currentTime + 0.35 }
  if (on && !timer) timer = setInterval(tend, 300)
  if (!on) { clearInterval(timer); timer = undefined; return }
  if (on.at < ctx.currentTime) on.at = ctx.currentTime + 0.05
  while (on.at < ctx.currentTime + 1) { const b = bar(on.song, on.n++), at = on.at; b.notes.forEach((o) => note(o, at + o.at)); on.at += b.secs }
}
export const setMusic = (s: Song | null) => { wanted = s; tend() }
export const setAudio = (sounds: boolean, tunes: boolean) => { sfx = sounds; music = tunes; tend() }
