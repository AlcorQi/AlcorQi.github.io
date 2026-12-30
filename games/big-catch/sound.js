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
      // 水里的回声
      wet = ctx.createDelay(1); wet.delayTime.value = .29; const fb = ctx.createGain(), lp = ctx.createBiquadFilter(), v = ctx.createGain(); fb.gain.value = .34; lp.frequency.value = 1500; v.gain.value = .3; wet.connect(lp).connect(fb).connect(wet); lp.connect(v).connect(mus)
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
const SCALE = [523, 587, 659, 784, 880, 1047, 1175, 1319, 1568, 1760, 2093]
let last = 0, step = 0
export const play = {
  shot: g => { tone(330 - g * 24, 110 - g * 8, .1 + g * .012, .2, 'triangle'); hiss(1300 - g * 90, 400, .07 + g * .01, .16) },
  net: () => { hiss(2400, 900, .12, .09, 'bandpass', 1.6); tone(500, 240, .07, .07) },
  // 连着捕到，音一路往上走
  coin: v => { if (!ctx) return; const t = now(); step = t - last < .7 ? Math.min(step + 1, SCALE.length - 1) : 0; last = t; const f = SCALE[step]; tone(f, f, .16, .1, 'triangle'); tone(f * 1.5, f * 1.5, .2, .06, 'sine', .05); if (v > 60) [0, .07, .14, .21].forEach((w, i) => tone(SCALE[i * 2 + 1], SCALE[i * 2 + 1], .22, .08, 'triangle', .08 + w)) },
  big: () => { [0, 2, 4, 5, 7, 9].forEach((n, i) => { tone(SCALE[n], SCALE[n], .38, .13, 'triangle', i * .075); tone(SCALE[n] / 2, SCALE[n] / 2, .4, .08, 'square', i * .075) }); hiss(5000, 8000, .9, .05, 'highpass', 1, .1) },
  multi: n => { for (let i = 0; i < Math.min(n, 8); i++) tone(SCALE[i], SCALE[i] * 1.02, .16, .08, 'square', i * .045) },
  bounce: () => tone(700, 500, .05, .05, 'square'),
  empty: () => { tone(200, 150, .1, .12, 'square'); tone(150, 110, .14, .1, 'square', .09) },
  gun: () => { tone(420, 620, .06, .1, 'triangle'); hiss(2600, 2600, .03, .12) },
  unlock: () => { [0, 2, 4, 7, 9].forEach((n, i) => tone(SCALE[n], SCALE[n], .5, .13, 'triangle', i * .09)); hiss(700, 5000, .6, .1) },
  bomb: () => { tone(130, 28, .9, .65); hiss(900, 70, .9, .6, 'lowpass'); hiss(3000, 500, .25, .25) },
  bolt: () => { for (let i = 0; i < 7; i++) { hiss(3800 + Math.random() * 3000, 1800, .06, .24, 'bandpass', 2, i * .055); tone(1600 - i * 120, 200, .07, .09, 'sawtooth', i * .055) } },
  freeze: () => { [2637, 3136, 3520, 4186].forEach((f, i) => tone(f, f * .98, .7, .06, 'sine', i * .06)); hiss(7000, 2500, .9, .1, 'highpass') },
  ready: () => { tone(400, 1200, .3, .1, 'triangle'); tone(1200, 1200, .3, .08, 'triangle', .28) },
  laser: () => { tone(160, 90, 1.15, .24, 'sawtooth', 0, .06); tone(640, 330, 1.15, .1, 'sawtooth', 0, .06); hiss(2600, 1200, 1.15, .24, 'bandpass', .8, 0, .05) },
  wave: () => { hiss(260, 1500, 1.7, .5, 'lowpass', .7, 0, 1.2); hiss(1500, 300, 2.4, .4, 'lowpass', .7, 1.6, .1) },
  alarm: () => { for (let i = 0; i < 5; i++) { tone(420, 640, .28, .12, 'sawtooth', i * .62, .05); tone(640, 420, .28, .12, 'sawtooth', i * .62 + .29, .05) } },
  roar: () => { tone(90, 38, 1.7, .5, 'sawtooth', 0, .2); tone(64, 30, 1.9, .5, 'sine', 0, .2); hiss(300, 120, 1.6, .4, 'lowpass', 2, 0, .2) },
  ink: () => { hiss(500, 90, .8, .5, 'lowpass', 2); tone(210, 50, .5, .22) },
  star: () => [5, 7, 9, 10].forEach((n, i) => tone(SCALE[n], SCALE[n], .3, .08, 'triangle', i * .08)),
  tap: () => tone(620, 760, .05, .07, 'triangle'),
}

// —— 音乐：一直循环。平时木琴慢悠悠，鱼潮加鼓，Boss 换小调 ——
const CALM = [[60, 64, 67, 71], [57, 60, 64, 67], [65, 69, 72, 76], [55, 59, 62, 65], [60, 64, 67, 74], [64, 67, 71, 74], [65, 69, 72, 74], [67, 71, 74, 77]]
const DARK = [[57, 60, 64, 68], [57, 60, 64, 67], [53, 57, 60, 63], [52, 56, 59, 62]]
const TUNE = [[7, 0, 9, 7, 0, 4, 0, 2], [4, 0, 0, 7, 4, 0, 2, 0], [9, 0, 12, 0, 9, 7, 0, 4], [2, 0, 5, 0, 7, 0, 0, 0], [7, 0, 9, 12, 0, 14, 0, 12], [11, 0, 7, 0, 4, 0, 7, 0], [9, 12, 0, 9, 7, 0, 4, 0], [2, 4, 0, 7, 0, 0, 0, 0]]
const hz = n => 440 * 2 ** ((n - 69) / 12)
function note(n, t, len, vol, type = 'sine', att = .006, echo = 0) {
  const o = ctx.createOscillator(), g = ctx.createGain(); o.type = type; o.frequency.value = hz(n); g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + att); g.gain.exponentialRampToValueAtTime(.0001, t + len); o.connect(g).connect(mus); if (echo) { const e = ctx.createGain(); e.gain.value = echo; g.connect(e).connect(wet) } o.start(t); o.stop(t + len + .02)
}
const mallet = (n, t, v) => { note(n, t, .42, v, 'sine', .003, .6); note(n + 24, t, .09, v * .32, 'sine', .002) }
function drum(t, f, len, vol, type) { const s = ctx.createBufferSource(), b = ctx.createBiquadFilter(), g = ctx.createGain(); s.buffer = noise; b.type = type; b.frequency.value = f; g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.0001, t + len); s.connect(b).connect(g).connect(mus); s.start(t, Math.random(), len + .02) }
const kick = (t, v) => { const o = ctx.createOscillator(), g = ctx.createGain(); o.frequency.setValueAtTime(125, t); o.frequency.exponentialRampToValueAtTime(42, t + .12); g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(.0001, t + .2); o.connect(g).connect(mus); o.start(t); o.stop(t + .22) }
function music() {
  if (!ctx || ctx.state !== 'running') return
  if (nextAt < now() - 1) nextAt = now() + .05
  while (nextAt < now() + .45) {
    const boss = mood === 'boss', fast = mood === 'tide', beat = 60 / (boss ? 138 : fast ? 126 : 104) / 2, C = boss ? DARK : CALM, c = C[bar % C.length], line = TUNE[bar % 8], verse = (bar >> 3) % 3
    for (let i = 0; i < 8; i++) {
      const t = nextAt + i * beat + (i % 2 && !boss ? beat * .12 : 0)
      if (boss) { note(c[0] - 24, t, beat * .9, i % 2 ? .08 : .12, 'sawtooth'); if (i % 2 === 0) kick(t, .34); if (i === 2 || i === 6) drum(t, 1700, .13, .22, 'bandpass'); drum(t, 7000, .03, .05, 'highpass'); if ([0, 3, 6].includes(i)) for (const n of c.slice(1)) note(n, t, .22, .085, 'square', .004, .3); if (bar % 4 > 1) note(c[[3, 2, 1, 2, 3, 2, 1, 0][i]] + 12, t, .16, .1, 'square', .004, .4); continue }
      if (i === 0 || i === 3 || i === 6) note(c[0] - 24 + (i === 6 ? 7 : 0), t, beat * 2.2, .22, 'triangle')
      mallet(c[[0, 2, 1, 3, 2, 1, 3, 2][i]], t, .075)
      if (line[i] && (verse || fast)) mallet(72 + line[i], t, verse === 2 || fast ? .15 : .12)
      if (fast) { if (i % 4 === 0) kick(t, .42); if (i % 4 === 2) drum(t, 1900, .1, .16, 'bandpass') }
      if (verse || fast) drum(t, 6500, .035, i % 2 ? .035 : .055, 'highpass')
    }
    if (!boss) for (const n of c) note(n, nextAt, beat * 8, .022, 'triangle', beat * 2)
    nextAt += beat * 8; bar++
  }
}
