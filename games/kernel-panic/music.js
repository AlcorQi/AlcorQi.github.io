// 背景音乐《准点下班》：32 小节循环，全部由 Web Audio 合成，没有音频文件。
// 旋律每行一小节，八个记号是八个八分音符：音名、- 延长、. 休止。
export const BPM = 112, LOOP = 32, VOLUME = .34
const STEP = 30 / BPM

const chords = {
  C: 'C E G B', Am: 'A C E G', Dm: 'D F A C', G: 'G B D F',
  Em: 'E G B D', F: 'F A C E', A7: 'A C# E G', Fm: 'F G# C D',
}
const A = [
  ['C', 'E5 - G5 - - E5 D5 C5'], ['Am', 'C5 - E5 - A4 - - .'],
  ['Dm', 'F5 - A5 - - F5 E5 D5'], ['G', 'D5 - F5 - B4 - - .'],
  ['Em', 'G5 - B5 - - G5 F5 E5'], ['Am', 'E5 - C5 - A4 - C5 -'],
  ['Dm', 'D5 - F5 E5 D5 - C5 -'], ['G', 'B4 - D5 - G5 - - .'],
]
const A2 = [...A.slice(0, 6), ['Dm', 'A5 - F5 - D5 - F5 -'], ['G', 'G5 - F5 - D5 - B4 -']]
const B = [
  ['F', 'A5 - - G5 F5 - E5 -'], ['G', 'G5 - - F5 D5 - - .'],
  ['Em', 'G5 - - F5 E5 - D5 -'], ['A7', 'C#5 - E5 - G5 - - .'],
  ['Dm', 'F5 - - E5 D5 - C5 -'], ['Fm', 'G#5 - F5 - D5 - - .'],
  ['C', 'E5 - G5 - C6 - B5 -'], ['G', 'B5 - G5 - D5 - F5 -'],
]
export const score = [...A, ...A2, ...B, ...A2]

const NAMES = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B']
export const pitches = name => chords[name].split(' ').map(n => NAMES.indexOf(n))
export const midi = note => NAMES.indexOf(note.slice(0, -1)) + 12 * (Number(note.at(-1)) + 1)

// 一小节里的全部声音：voice、起点和长度（八分音符）、音高、力度
export function bar(index) {
  const n = index % LOOP, [name, line] = score[n], tones = pitches(name), out = []
  const add = (voice, at, len, note, gain) => out.push({ voice, at, len, note, gain })
  const cells = line.split(' ')
  cells.forEach((cell, i) => {
    if (cell === '-' || cell === '.') return
    let len = 1
    while (cells[i + len] === '-') len++
    add(n >= 24 ? 'vibe' : 'lead', i, len, midi(cell), i % 4 ? .8 : 1)
  })
  // 和弦收拢在中央 C 附近，避免上下乱跳
  const voicing = tones.map(t => t + (t < 4 ? 60 : 48))
  voicing.forEach(v => add('pad', 0, 8, v, 1))   // 很轻的长音垫底，乐句之间不留空
  for (const at of n % 2 ? [1, 4, 6] : [0, 3, 6]) voicing.forEach(v => add('keys', at, 1.4, v, at ? .7 : .9))
  const root = tones[0] + (tones[0] > 7 ? 24 : 36), fifth = tones[2] + (tones[2] > 7 ? 24 : 36)
  add('bass', 0, 2.6, root, 1); add('bass', 3, .8, fifth, .7)
  add('bass', 4, 2.6, fifth, .85); add('bass', 7, .8, root, .7)
  for (let i = 0; i < 8; i++) add('hat', i, .3, 0, i % 2 ? .45 : .8)
  add('kick', 0, 1, 0, 1); add('kick', 4, 1, 0, .8)
  for (const at of n % 2 ? [2, 5] : [3, 6]) add('rim', at, .3, 0, .8)
  return out
}

function play(ctx, out, noise, { voice, note, gain }, t, len) {
  const f = 440 * 2 ** ((note - 69) / 12), env = ctx.createGain()
  env.connect(out)
  const fade = (peak, attack, time) => {
    env.gain.setValueAtTime(.0001, t)
    env.gain.linearRampToValueAtTime(peak * gain, t + attack)
    env.gain.exponentialRampToValueAtTime(.0001, t + time)
    return t + time
  }
  const filter = (type, freq) => {
    const node = ctx.createBiquadFilter()
    node.type = type; node.frequency.value = freq; node.connect(env)
    return node
  }
  const osc = (type, freq, to, end) => {
    const node = ctx.createOscillator()
    node.type = type; node.frequency.setValueAtTime(freq, t)
    node.connect(to); node.start(t); node.stop(end)
    return node
  }
  if (voice === 'lead') {
    const end = t + len + .05
    env.gain.setValueAtTime(.0001, t)
    env.gain.linearRampToValueAtTime(.2 * gain, t + .012)
    env.gain.linearRampToValueAtTime(.13 * gain, t + len * .85)
    env.gain.linearRampToValueAtTime(.0001, end)
    osc('square', f, filter('lowpass', 2100), end)
  } else if (voice === 'vibe') {
    const end = fade(.6, .005, Math.max(.9, len + .6))
    osc('sine', f, env, end)
    const over = ctx.createGain()
    over.gain.setValueAtTime(.25, t); over.gain.exponentialRampToValueAtTime(.001, t + .25); over.connect(env)
    osc('sine', f * 4, over, t + .26)
  } else if (voice === 'pad') {
    const end = t + len + .3
    env.gain.setValueAtTime(.0001, t)
    env.gain.linearRampToValueAtTime(.05, t + .3)
    env.gain.setValueAtTime(.05, t + len)
    env.gain.linearRampToValueAtTime(.0001, end)
    osc('triangle', f, env, end)
  } else if (voice === 'keys') {
    // 简单 FM 电钢琴
    const end = fade(.12, .006, .55), carrier = osc('sine', f, env, end), depth = ctx.createGain()
    depth.gain.setValueAtTime(f * 1.4, t); depth.gain.exponentialRampToValueAtTime(f * .1, t + .3)
    depth.connect(carrier.frequency)
    osc('sine', f * 2, depth, end)
  } else if (voice === 'bass') osc('triangle', f, env, fade(.42, .01, Math.max(.18, len)))
  else if (voice === 'kick') osc('sine', 120, env, fade(.4, .003, .16)).frequency.exponentialRampToValueAtTime(48, t + .1)
  else if (voice === 'rim') osc('triangle', 1650, env, fade(.12, .002, .035))
  else {
    const end = fade(.12, .002, .045), node = ctx.createBufferSource()
    node.buffer = noise; node.connect(filter('highpass', 6500)); node.start(t, (t * 7.3) % .8); node.stop(end)
  }
}

// 总输出：音乐和音效都走这里。手机喇叭放不出低音，所以略收低音、提一点中音，最后限幅防破音
const speakers = new WeakMap()
export function speaker(ctx) {
  let input = speakers.get(ctx); if (input) return input
  const low = ctx.createBiquadFilter(), mid = ctx.createBiquadFilter(), limit = ctx.createDynamicsCompressor(), soft = ctx.createWaveShaper()
  low.type = 'lowshelf'; low.frequency.value = 160; low.gain.value = -4
  mid.type = 'peaking'; mid.frequency.value = 2000; mid.Q.value = .5; mid.gain.value = 4
  limit.threshold.value = -8; limit.knee.value = 4; limit.ratio.value = 20; limit.attack.value = .002; limit.release.value = .15
  soft.curve = Float32Array.from({ length: 2049 }, (_, i) => { const x = i / 1024 - 1, a = Math.abs(x); return Math.sign(x) * (a < .7 ? a : .7 + .25 * Math.tanh((a - .7) / .25)) })
  low.connect(mid).connect(limit).connect(soft).connect(ctx.destination)
  speakers.set(ctx, low); return low
}

export function player(ctx, out = speaker(ctx)) {
  const master = ctx.createGain()
  master.gain.value = 0
  master.connect(out)
  const noise = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate), data = noise.getChannelData(0)
  for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1
  let index = 0, next = 0, level = -1
  return {
    // 用定时器调用，不跟画面刷新走：窗口被挡住时画面会停，音乐不能停。
    // gain 为 0 表示关掉，曲子停在当前小节，再打开时接着放。
    update(gain) {
      const t = ctx.currentTime
      if (gain !== level) { level = gain; master.gain.setTargetAtTime(VOLUME * gain, t, .12) }
      if (!gain) return
      if (next < t) next = t + .05
      while (next < t + 1.6) this.bar(next)
    },
    bar(t) {
      for (const e of bar(index)) play(ctx, master, noise, e, t + e.at * STEP, e.len * STEP)
      index = (index + 1) % LOOP
      next = t + 8 * STEP
    },
    master,
  }
}
