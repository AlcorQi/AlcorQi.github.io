// 声音全部现场合成。音效和音乐各有开关。
// 总输出：音乐和音效都走这里。手机喇叭放不出低音，所以略收低音、提一点中音，最后限幅防破音
const speakers = new WeakMap()
function speaker(ctx) {
  let input = speakers.get(ctx); if (input) return input
  const low = ctx.createBiquadFilter(), mid = ctx.createBiquadFilter(), limit = ctx.createDynamicsCompressor(), soft = ctx.createWaveShaper()
  low.type = 'lowshelf'; low.frequency.value = 160; low.gain.value = -4
  mid.type = 'peaking'; mid.frequency.value = 2000; mid.Q.value = .5; mid.gain.value = 4
  limit.threshold.value = -8; limit.knee.value = 4; limit.ratio.value = 20; limit.attack.value = .002; limit.release.value = .15
  soft.curve = Float32Array.from({ length: 2049 }, (_, i) => { const x = i / 1024 - 1, a = Math.abs(x); return Math.sign(x) * (a < .7 ? a : .7 + .25 * Math.tanh((a - .7) / .25)) })
  low.connect(mid).connect(limit).connect(soft).connect(ctx.destination)
  speakers.set(ctx, low); return low
}
const SFX = 1.8, MUSIC = 2
let ctx, fx, mus, noise, wet, timer, sfxOn = true, musOn = true, mood = 'calm', bar = 0, nextAt = 0
const now = () => ctx.currentTime
export function start() {
  try {
    if (!ctx) {
      ctx = new AudioContext(); const lim = speaker(ctx)
      fx = ctx.createGain(); fx.gain.value = sfxOn ? SFX : 0; fx.connect(lim); mus = ctx.createGain(); mus.gain.value = musOn ? MUSIC : 0; mus.connect(lim)
      noise = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate); const d = noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1
      // 小店里的回声
      wet = ctx.createDelay(1); wet.delayTime.value = .21; const fb = ctx.createGain(), lp = ctx.createBiquadFilter(), v = ctx.createGain(); fb.gain.value = .34; lp.frequency.value = 1500; v.gain.value = .3; wet.connect(lp).connect(fb).connect(wet); lp.connect(v).connect(mus)
      nextAt = now() + .1; timer = setInterval(music, 120)
    }
    if (ctx.state === 'suspended') ctx.resume()
  } catch { ctx = null }
}
export const sfx = v => { sfxOn = v; if (ctx) fx.gain.setTargetAtTime(v ? SFX : 0, now(), .03) }
export const musicOn = v => { musOn = v; if (ctx) mus.gain.setTargetAtTime(v ? MUSIC : 0, now(), .1) }
export const setMood = m => { mood = m }
export const pause = v => { try { if (ctx) v ? ctx.suspend() : ctx.resume() } catch { /* 忽略 */ } }

function tone(f, to, len, vol, type = 'sine', wait = 0, att = .004, out = fx) {
  if (!ctx) return; const o = ctx.createOscillator(), g = ctx.createGain(), t = now() + wait
  o.type = type; o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(Math.max(20, to), t + len); g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + att); g.gain.exponentialRampToValueAtTime(.0001, t + len); o.connect(g).connect(out); o.start(t); o.stop(t + len + .03)
}
function hiss(f, to, len, vol, type = 'bandpass', q = 1, wait = 0, att = .004) {
  if (!ctx) return; const s = ctx.createBufferSource(), b = ctx.createBiquadFilter(), g = ctx.createGain(), t = now() + wait
  s.buffer = noise; s.loop = true; b.type = type; b.Q.value = q; b.frequency.setValueAtTime(f, t); b.frequency.exponentialRampToValueAtTime(to, t + len); g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + att); g.gain.exponentialRampToValueAtTime(.0001, t + len); s.connect(b).connect(g).connect(fx); s.start(t, Math.random()); s.stop(t + len + .03)
}
const SCALE = [523, 587, 659, 784, 880, 1047, 1175, 1319, 1568, 1760, 2093, 2349, 2637]
export const play = {
  tap: () => tone(620, 780, .05, .08, 'triangle'),
  swap: () => { tone(380, 560, .07, .09, 'sine'); hiss(2600, 1500, .05, .05) },
  miss: () => { tone(230, 170, .09, .13, 'square'); tone(180, 130, .1, .09, 'square', .07) },
  // 连击越多音越高
  match: n => { const f = SCALE[Math.min(n - 1, SCALE.length - 1)]; tone(f * .5, f * .78, .06, .2, 'sine'); tone(f, f, .2, .13, 'triangle', .02); tone(f * 1.5, f * 1.5, .22, .07, 'sine', .05) },
  land: () => tone(210, 120, .05, .09, 'sine'),
  make: s => { const b = [0, 2, 3, 5][s]; [0, 2, 4, 6].forEach((n, i) => tone(SCALE[b + n], SCALE[b + n], .2, .1, 'triangle', i * .05)) },
  puff: () => { tone(150, 42, .4, .45); hiss(1400, 200, .3, .32, 'lowpass'); tone(520, 900, .09, .1, 'sine') },
  hot: () => { hiss(500, 5200, .42, .32, 'bandpass', .8); tone(200, 70, .4, .3, 'sawtooth') },
  shift: () => { for (let i = 0; i < 12; i++) tone(SCALE[i], SCALE[i] * 1.03, .16, .08, 'triangle', i * .035); hiss(3000, 8000, .5, .08, 'highpass') },
  wind: () => { hiss(400, 2600, .7, .34, 'bandpass', 1.4, 0, .2) },
  roll: () => { for (let i = 0; i < 7; i++) tone(170 - i * 6, 90, .08, .24, 'triangle', i * .06); hiss(600, 300, .5, .22, 'lowpass') },
  boil: () => { hiss(300, 6000, .7, .24, 'bandpass', .7, 0, .1); [0, 2, 4, 5, 7, 9].forEach((n, i) => tone(SCALE[n], SCALE[n], .3, .12, 'square', i * .06)) },
  cool: () => { hiss(5000, 700, .6, .16, 'highpass'); tone(500, 220, .3, .09) },
  time: () => [4, 7].forEach((n, i) => tone(SCALE[n], SCALE[n], .2, .13, 'triangle', i * .08)),
  cast: () => { tone(400, 1200, .22, .12, 'triangle'); tone(800, 1800, .26, .08, 'sine', .08) },
  tick: () => tone(1100, 900, .04, .16, 'square'),
  ready: () => tone(523, 523, .18, .15, 'triangle'), go: () => { tone(1047, 1047, .35, .16, 'triangle'); tone(1568, 1568, .35, .1, 'triangle', .02) },
  end: () => { [784, 659, 523].forEach((f, i) => tone(f, f, .32, .15, 'triangle', i * .13)); hiss(2500, 300, .8, .12, 'lowpass') },
  win: () => { [0, 2, 4, 5, 4, 5, 7].forEach((n, i) => { tone(SCALE[n], SCALE[n], .32, .14, 'triangle', i * .1); tone(SCALE[n] / 2, SCALE[n] / 2, .3, .07, 'square', i * .1) }) },
  coin: () => { tone(1319, 1319, .07, .1, 'square'); tone(1760, 1760, .22, .1, 'square', .07) },
  crack: () => { hiss(1800, 600, .09, .3); tone(300, 140, .08, .2, 'square') },
  hatch: () => { hiss(1600, 700, .08, .26); hiss(1900, 700, .08, .26, 'bandpass', 1, .16); [0, 4, 7, 9, 12].forEach((n, i) => tone(SCALE[n], SCALE[n], .3, .11, 'triangle', .32 + i * .07)) },
}

// —— 音乐：一直循环。平时木琴小跑，开锅时加快加鼓 ——
const CH = [[53, 57, 60, 65], [58, 62, 65, 70], [55, 58, 62, 67], [48, 52, 55, 60], [53, 57, 60, 65], [50, 53, 57, 62], [58, 62, 65, 70], [48, 52, 55, 58]]
const TUNE = [
  [12, 0, 12, 14, 16, 0, 12, 0, 9, 0, 12, 0, 7, 0, 0, 0], [5, 0, 5, 7, 9, 0, 12, 0, 14, 0, 12, 0, 9, 0, 0, 0], [7, 0, 10, 0, 14, 0, 12, 10, 9, 0, 7, 0, 5, 0, 7, 0], [4, 0, 7, 0, 12, 0, 0, 7, 9, 7, 4, 0, 2, 0, 0, 0],
  [12, 0, 12, 14, 16, 0, 19, 0, 21, 0, 19, 0, 16, 0, 12, 0], [14, 0, 12, 0, 9, 0, 5, 0, 9, 0, 12, 0, 14, 0, 0, 0], [17, 0, 14, 0, 12, 0, 9, 0, 12, 14, 12, 0, 9, 0, 7, 0], [4, 0, 7, 0, 10, 0, 12, 0, 5, 0, 0, 0, 0, 0, 0, 0]]
const hz = n => 440 * 2 ** ((n - 69) / 12)
function note(n, t, len, vol, type = 'sine', att = .006, echo = 0) {
  const o = ctx.createOscillator(), g = ctx.createGain(); o.type = type; o.frequency.value = hz(n); g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + att); g.gain.exponentialRampToValueAtTime(.0001, t + len); o.connect(g).connect(mus); if (echo) { const e = ctx.createGain(); e.gain.value = echo; g.connect(e).connect(wet) } o.start(t); o.stop(t + len + .02)
}
const mallet = (n, t, v) => { note(n, t, .34, v, 'triangle', .003, .4); note(n + 24, t, .07, v * .4, 'sine', .002) }
function drum(t, f, len, vol, type) { const s = ctx.createBufferSource(), b = ctx.createBiquadFilter(), g = ctx.createGain(); s.buffer = noise; b.type = type; b.frequency.value = f; g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.0001, t + len); s.connect(b).connect(g).connect(mus); s.start(t, Math.random(), len + .02) }
const kick = (t, v) => { const o = ctx.createOscillator(), g = ctx.createGain(); o.frequency.setValueAtTime(130, t); o.frequency.exponentialRampToValueAtTime(48, t + .1); g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(.0001, t + .17); o.connect(g).connect(mus); o.start(t); o.stop(t + .2) }
const wood = (t, v, f = 82) => note(f, t, .05, v, 'sine', .002)
function music() {
  if (!ctx || ctx.state !== 'running') return
  if (nextAt < now() - 1) nextAt = now() + .05
  while (nextAt < now() + .4) {   // 一次排半小节，开锅能很快跟上
    const boil = mood === 'boil', home = mood === 'calm', beat = 60 / (boil ? 152 : home ? 108 : 128) / 4, half = bar % 2, c = CH[(bar >> 1) % 8], line = TUNE[(bar >> 1) % 8], turn = (bar >> 4) % 3
    for (let i = 0; i < 8; i++) {
      const t = nextAt + i * beat + (i % 2 ? beat * .16 : 0), q = half * 8 + i, m = line[q]
      if (i === 0 || i === 6 || (boil && i === 3)) note(c[0] - 12 + (i === 6 ? 7 : 0), t, beat * 2.6, .24, 'triangle')
      if (i % 4 === 2) for (const n of c.slice(1)) note(n + 12, t, .09, .04, 'square', .003, .2)
      if (m && !(home && turn === 1)) mallet(65 + m, t, boil ? .16 : .13); if (m && boil) note(77 + m, t, .1, .04, 'square', .003)
      if (turn === 2 && !m && i % 2 === 0) mallet(c[(q / 2) % 4] + 24, t, .05)
      if (!home) { if (i === 0 || (boil && i === 4)) kick(t, .4); if (i === 4) drum(t, 1900, .09, .15, 'bandpass') }
      wood(t, [.05, 0, .03, .05, 0, .03, .05, 0][i] || .012, i % 4 ? 82 : 89); if (boil && i % 2) drum(t, 7000, .03, .05, 'highpass')
    }
    nextAt += beat * 8; bar++
  }
}
