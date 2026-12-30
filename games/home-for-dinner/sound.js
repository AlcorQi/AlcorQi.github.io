// 全部声音由代码合成。没有声音也能玩：该知道的都有字幕或画面。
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
const LOUD = 2.8
let ctx, out, noise, hum, radio, dread, water, rain, on = true
const now = () => ctx.currentTime

export function start() {
  try {
    if (!ctx) {
      ctx = new AudioContext()
      out = ctx.createGain(); out.gain.value = on ? LOUD : 0; out.connect(speaker(ctx))
      noise = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate)
      const d = noise.getChannelData(0)
      for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1
      hum = loop('lowpass', 170, .8, .075)
      radio = loop('bandpass', 1500, 1.4, 0)
      dread = loop('lowpass', 85, 2, 0)
      water = loop('bandpass', 2600, .5, 0)
      rain = loop('highpass', 3200, .4, 0)
      for (const f of [49, 73.6]) { const o = ctx.createOscillator(), g = ctx.createGain(); o.frequency.value = f; g.gain.value = .022; o.connect(g).connect(out); o.start() }
    }
    if (ctx.state === 'suspended') ctx.resume()
  } catch { ctx = null }
}
function loop(type, freq, q, vol) {
  const s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain()
  s.buffer = noise; s.loop = true; f.type = type; f.frequency.value = freq; f.Q.value = q; g.gain.value = vol
  s.connect(f).connect(g).connect(out); s.start()
  return { f, g }
}
export function mute(v) { on = !v; if (ctx) out.gain.setTargetAtTime(on ? LOUD : 0, now(), .05) }
export function pause(v) { try { if (ctx) v ? ctx.suspend() : ctx.resume() } catch { /* 忽略 */ } }

function burst(freq, len, vol, type = 'bandpass', q = 1, wait = 0) {
  if (!ctx) return
  const s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain(), t = now() + wait
  s.buffer = noise; f.type = type; f.frequency.value = freq; f.Q.value = q
  g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.0001, t + len)
  s.connect(f).connect(g).connect(out); s.start(t, Math.random() * 1.5, len + .05)
}
function tone(freq, to, len, vol, type = 'sine', wait = 0, attack = .005) {
  if (!ctx) return
  const o = ctx.createOscillator(), g = ctx.createGain(), t = now() + wait
  o.type = type; o.frequency.setValueAtTime(freq, t); o.frequency.exponentialRampToValueAtTime(to, t + len)
  g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + attack); g.gain.exponentialRampToValueAtTime(.0001, t + len)
  o.connect(g).connect(out); o.start(t); o.stop(t + len + .05)
}
const glass = () => { for (let i = 0; i < 4; i++) tone(2300 + Math.random() * 2600, 1800, .09, .035, 'triangle', i * .022) }

export const play = {
  soft: () => burst(300, .06, .03, 'lowpass'),
  step: () => { burst(420, .08, .14, 'lowpass'); burst(1500, .035, .1, 'bandpass', 1.5) },
  run: () => { burst(520, .09, .24, 'lowpass'); burst(1700, .04, .16, 'bandpass', 1.5) },
  land: () => burst(260, .14, .32, 'lowpass'),
  drag: () => burst(620, .34, .1, 'bandpass', 2),
  glass: () => { burst(4200, .1, .13, 'highpass'); glass() },
  jump: () => burst(900, .09, .035),
  climb: () => burst(520, .16, .08),
  slide: () => burst(800, .42, .1),
  thud: near => { tone(66, 32, .34, .5 * near); burst(140, .2, .5 * near, 'lowpass') },
  key: () => { for (let i = 0; i < 6; i++) tone(2100 + i % 3 * 520, 1900, .13, .05, 'triangle', i * .05); tone(130, 30, 1.6, .3, 'sawtooth', .4); burst(90, 1.6, .5, 'lowpass', 1, .4) },
  locked: () => { burst(1700, .07, .16); burst(1300, .09, .16, 'bandpass', 2, .1) },
  unlock: () => { burst(2300, .06, .25); tone(210, 95, 1.1, .1, 'sawtooth', .18); tone(48, 27, 3.4, .5, 'sine', .8) },
  tap: () => { tone(720, 1250, .22, .05, 'sawtooth'); tone(900, 640, .2, .04, 'sawtooth', .22) },
  dry: () => { for (let i = 0; i < 5; i++) burst(500 - i * 40, .09, .2, 'bandpass', 3, i * .13) },
  wind: () => { for (let i = 0; i < 9; i++) burst(3100, .03, .13, 'bandpass', 4, i * .1) },
  hop: () => { burst(2400, .04, .17, 'bandpass', 3); tone(1500, 900, .07, .05, 'square') },
  caughtFrog: () => { burst(300, .2, .35, 'lowpass'); tone(1300, 500, .16, .05, 'square') },
  hand: () => play.guard(),
  cord: () => burst(1500, .06, .1),
  crash: () => { for (let i = 0; i < 7; i++) tone(610 + i % 3 * 270, 540, .6 - i * .05, .13, 'triangle', i * i * .018); burst(2600, .25, .2) },
  guard: () => { burst(190, .5, .55, 'lowpass'); tone(150, 48, .7, .22, 'sawtooth') },
  dark: () => { tone(80, 22, 1.6, .5); burst(200, 1.2, .4, 'lowpass') },
  fall: () => tone(320, 60, .9, .09),
  taken: () => { tone(220, 36, 2.6, .15, 'sawtooth'); burst(500, 1.8, .12, 'bandpass', 3) },
  beat: v => { tone(58, 38, .13, .55 * v); tone(52, 34, .13, .4 * v, 'sine', .19) },
  chalk: () => { for (let i = 0; i < 5; i++) burst(2700 + i * 160, .07 + Math.random() * .1, .06, 'bandpass', 5, i * .19) },
  // —— 二楼 ——
  scratch: n => { if (n > .02) { burst(2500 + Math.random() * 900, .06 + Math.random() * .09, .11 * n, 'bandpass', 6); burst(700, .03, .07 * n) } },
  // 粉笔停了：短短一声，然后什么都没有
  tell: n => { if (n > .02) tone(2900, 3500, .13, .035 * n, 'triangle') },
  look: n => { tone(92, 70, .6, .2 * n + .001, 'sawtooth'); burst(260, .3, .16 * n + .001, 'bandpass', 3) },
  pose: () => burst(1100, .16, .13, 'bandpass', 1.5),
  halt: () => { tone(2350, 2250, .34, .05, 'square'); burst(420, .1, .22, 'lowpass', 1, .3) },
  march: () => { tone(2250, 2400, .12, .045, 'square'); tone(2250, 2400, .12, .045, 'square', .18) },
  bell: () => { for (let i = 0; i < 16; i++) { tone(1240, 1210, .22, .09, 'triangle', i * .085); tone(1870, 1840, .16, .04, 'sine', i * .085) } },
  wheel: () => { tone(860 + Math.random() * 160, 700, .11, .022, 'sawtooth'); burst(340, .1, .09, 'lowpass') },
  gift: () => { [523, 659, 784].forEach((f, i) => tone(f, f, .9, .05, 'triangle', i * .16)); tone(48, 27, 3.4, .45, 'sine', .9) },
  erased: () => { tone(320, 34, 2.8, .13, 'sawtooth'); burst(2600, 1.6, .1, 'bandpass', 4) },
  gate: () => { burst(300, .4, .4, 'lowpass'); tone(180, 90, .5, .12, 'sawtooth') },
  float: () => burst(700, .22, .16, 'bandpass', 1),
  seen: () => { tone(1650, 1560, .5, .05, 'sawtooth'); tone(110, 40, .9, .26, 'sawtooth'); burst(190, .5, .4, 'lowpass', 1, .2) },
  murmur: () => { for (let i = 0; i < 4; i++) tone(176 + Math.random() * 40, 150, .17, .06, 'sawtooth', i * .2, .03) },
  // —— 三楼 ——
  fill: () => { for (let i = 0; i < 7; i++) tone(500 + i * 70, 620 + i * 80, .1, .028, 'sine', i * .13) },
  cheers: () => { for (let i = 0; i < 6; i++) { tone(1500 + Math.random() * 1700, 1450, .5, .05, 'triangle', i * .035); burst(5200, .03, .08, 'highpass', 1, i * .035) } for (let i = 0; i < 4; i++) tone(140 + i * 34, 118 + i * 20, .6, .05, 'sawtooth', .02 * i, .06) },
  sit: () => { burst(300, .22, .2, 'lowpass'); tone(300, 200, .12, .03, 'square', .1) },
  rustle: n => { if (n > .02) burst(1500, .34, .12 * n, 'bandpass', 1.2) },
  eat: n => { for (let i = 0; i < 4; i++) burst(420 + i % 2 * 200, .09, .22 * n + .001, 'lowpass', 1, i * .26) },
  pick: () => { burst(900, .08, .1); tone(420, 520, .09, .04) },
  throw: () => burst(1200, .16, .1, 'bandpass', 1.5),
  plop: () => burst(240, .09, .2, 'lowpass'),
  aim: () => { tone(1900, 1900, .05, .05, 'square'); tone(1900, 1900, .05, .05, 'square', .13) },
  chop: () => { burst(1800, .06, .4, 'bandpass', 3); tone(760, 420, .1, .12, 'square'); burst(200, .16, .4, 'lowpass') },
  lift: () => burst(1300, .8, .12, 'bandpass', .7),
  tread: n => { tone(58, 34, .24, .34 * n + .001); burst(170, .14, .3 * n + .001, 'lowpass') },
  sip: n => { tone(260, 420, .4, .03 * n + .001, 'sawtooth'); tone(180, 110, .3, .06 * n + .001, 'sawtooth', .5) },
  grab: () => { burst(190, .5, .55, 'lowpass'); tone(150, 48, .7, .2, 'sawtooth'); play.eat(1) },
  spill: () => { for (let i = 0; i < 14; i++) { tone(1200 + Math.random() * 3000, 1100, .3, .05, 'triangle', i * .05); burst(3400, .08, .16, 'highpass', 1, i * .05) } burst(260, .6, .5, 'lowpass') },
  voice: (n, soft) => { for (let i = 0; i < n; i++) tone((soft ? 118 : 190) + Math.random() * 40, soft ? 100 : 160, .19, soft ? .075 : .05, 'sawtooth', i * .19, .04) },
  watch: () => { for (let i = 0; i < 8; i++) burst(5200, .02, .1, 'bandpass', 8, i * .5); tone(48, 27, 3.4, .45, 'sine', 1.2) },
  // —— 四楼 ——
  latch: () => { burst(2100, .05, .22, 'bandpass', 3); tone(190, 110, .5, .06, 'sawtooth', .1); burst(260, .2, .22, 'lowpass', 1, .5) },
  pull: v => { burst(3200, .025, .2, 'bandpass', 5); burst(2100, .03, .14, 'bandpass', 5, .07); if (v) tone(120, 120, .3, .02, 'square', .08) },
  zap: v => { tone(v ? 900 : 1500, v ? 1500 : 60, .22, .06); burst(v ? 4200 : 1500, .3, .13, 'highpass') },
  tvdie: () => { tone(1600, 40, .5, .09); burst(3000, .25, .2, 'highpass') },
  rise: () => { burst(240, .5, .3, 'lowpass'); tone(210, 130, .5, .035, 'sawtooth', .1, .1) },
  slap: () => { burst(300, .12, .5, 'lowpass'); burst(300, .12, .5, 'lowpass', 1, .26); burst(4200, .3, .1, 'highpass', 1, .3) },
  man: () => { burst(170, .6, .5, 'lowpass'); tone(130, 44, .8, .2, 'sawtooth') },
  closet: () => { burst(700, .3, .14); burst(260, .12, .28, 'lowpass', 1, .28) },
  smash: () => { for (let i = 0; i < 9; i++) tone(1400 + Math.random() * 2600, 1200, .35, .045, 'triangle', i * .035); burst(2800, .3, .24, 'highpass'); burst(200, .3, .3, 'lowpass') },
  count: () => tone(300 + Math.random() * 30, 270, .1, .022, 'triangle', 0, .02),
  hers: n => { for (let i = 0; i < n; i++) tone(330 + Math.random() * 50, 290, .17, .035, 'triangle', i * .17, .04) },
  found: () => [440, 523].forEach((f, i) => tone(f, f, .5, .05, 'triangle', i * .14)),
  gotkey: () => { for (let i = 0; i < 5; i++) tone(2100 + i % 3 * 520, 1900, .13, .05, 'triangle', i * .05); tone(130, 30, 1.8, .3, 'sawtooth', .5); burst(90, 1.6, .5, 'lowpass', 1, .5) },
  // —— 顶楼 ——
  shard: () => [1568, 2093].forEach((f, i) => tone(f, f * .99, .5, .035, 'triangle', i * .09)),
  placed: () => { burst(420, .1, .2, 'lowpass'); [262, 330, 392, 523].forEach((f, i) => tone(f, f, 1.6, .04, 'triangle', .12 + i * .13, .03)) },
  sitdown: () => { burst(300, .2, .2, 'lowpass'); tone(2100, 2050, .25, .025, 'triangle', .5) },
  ticking: () => { for (let i = 0; i < 24; i++) burst(i % 2 ? 3600 : 4300, .025, .08, 'bandpass', 8, i) },
  // 一路上喊你回家的那几个音，慢下来，成了一段曲子
  tune: () => {
    const line = [[392, 0], [440, 1], [415, 1.9], [330, 3], [392, 3.8], [262, 4.8], [330, 6.6], [392, 7.4], [440, 8.4], [523, 9.4], [494, 10.4], [392, 11.2], [330, 12.6], [294, 13.4], [262, 14.6]]
    for (const [f, t] of line) { tone(f, f, 1.9, .06, 'triangle', t, .03); tone(f * 2, f * 2, 1.1, .012, 'sine', t, .03) }
    for (const [f, t] of [[131, 0], [110, 1.9], [131, 3.8], [87, 6.6], [98, 9.4], [131, 11.2], [98, 13.4], [65, 14.6]]) tone(f, f, 3.2, .06, 'sine', t, .12)
  },
  // 远远的一声喊，只有语调，没有字
  call: near => { [[392, 440, .5], [440, 415, .75], [330, 392, .34], [392, 262, 1.15]].forEach(([a, b, l], i) => { const w = [0, .5, 1.45, 1.8][i]; tone(a, b, l, .06 * near, 'triangle', w, .08); tone(a * 2.01, b * 2, l, .014 * near, 'sine', w, .1) }) },
}
let nextNote = 0, nextChat = 0
/** 每帧调整持续的声音 */
export function mood({ playing, near, dark, clock, wet = 0, storm = 0, feast = 0, tv = 0 }) {
  if (!ctx) return
  rain.g.gain.setTargetAtTime(storm * .035, now(), .5)
  water.g.gain.setTargetAtTime(wet * .16, now(), .12)
  radio.g.gain.setTargetAtTime(tv ? .05 * tv : playing ? .02 + .075 * near : 0, now(), .08)
  if (feast > 0 && clock > nextChat) { const n = Math.random(); n < .45 ? tone(130 + Math.random() * 110, 110 + Math.random() * 80, .22, .022 * feast, 'sawtooth', 0, .05) : n < .8 ? tone(2300 + Math.random() * 1500, 2200, .09, .016 * feast, 'triangle') : burst(420, .09, .06 * feast, 'lowpass'); nextChat = clock + .05 + Math.random() * .16 }
  if (clock < nextChat - 2) nextChat = 0
  if (tv > .1 && clock > nextNote) { tone(150 + Math.random() * 130, 130 + Math.random() * 90, .16, .014 * tv, 'square', 0, .03); nextNote = clock + .1 + Math.random() * .3 }
  dread.g.gain.setTargetAtTime(dark * .75, now(), .2)
  hum.g.gain.setTargetAtTime(.075 - dark * .03, now(), .4)
  if (playing && clock > nextNote) {
    const scale = [262, 294, 330, 392, 440]
    tone(scale[Math.floor(clock * 7.3) % 5], scale[Math.floor(clock * 7.3) % 5], .3, .008 + .03 * near, 'square')
    nextNote = clock + [.24, .36, .5][Math.floor(clock * 3) % 3]
  }
  if (clock < nextNote - 2) nextNote = 0
}
