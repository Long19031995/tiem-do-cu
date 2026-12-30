let ctx: AudioContext | null = null
const NOTES = { order: [523, 784], tray: [330], blocked: [165, 147], done: [523, 659, 784, 1047], win: [523, 659, 784, 1047, 1319], stuck: [330, 262] }

export function play(name: keyof typeof NOTES) {
  try {
    ctx ??= new AudioContext()
    void ctx.resume()
    NOTES[name].forEach((f, i) => {
      const t = ctx!.currentTime + i * 0.075
      const o = ctx!.createOscillator(), g = ctx!.createGain()
      o.type = 'triangle'; o.frequency.value = f
      g.gain.setValueAtTime(0.12, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.22)
      o.connect(g).connect(ctx!.destination); o.start(t); o.stop(t + 0.24)
    })
  } catch { /* trình duyệt không cho phát tiếng thì bỏ qua */ }
}
