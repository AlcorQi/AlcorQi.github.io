// 四楼「客厅」。他只看亮的地方：电视亮着就看电视；电视一灭，他就站起来，去把亮着的灯关掉。暗处他看不见你。
import { Roamer } from './roam.js'

// 俯看的一整套屋子：x 向右，z 向前（靠近镜头），y 沿用前几层的习惯，往上是负的
export const DEEP = 280
export const WALLS = [0, 420, 1480, 2240, 3020]
const DOORS = [{ z: 0, w: 52 }, { z: 190, w: 58 }, { z: -200, w: 58 }, { z: 150, w: 56 }, { z: 0, w: 52 }]
const solid = (look, x0, x1, z0, z1, t, b = 0) => ({ look, x0, x1, z0, z1, b, t })
export const map = {
  solids: [
    ...WALLS.flatMap((x, i) => [solid('wall', x - 8, x + 8, -DEEP, DOORS[i].z - DOORS[i].w, 270), solid('wall', x - 8, x + 8, DOORS[i].z + DOORS[i].w, DEEP, 270)]),
    solid('shoes', 90, 310, -DEEP, -226, 88),
    solid('seat', 484, 604, -112, 112, 62), solid('back', 428, 484, -138, 138, 136), solid('arm', 484, 604, -138, -112, 98), solid('arm', 484, 604, 112, 138, 98),
    solid('tea', 800, 1010, -150, 150, 96, 84),
    ...[[806, -144], [1004, -144], [806, 144], [1004, 144]].map(([x, z]) => solid('leg', x - 5, x + 5, z - 5, z + 5, 84)),
    solid('cabinet', 1340, 1472, -118, 118, 78), solid('tv', 1352, 1462, -76, 76, 196, 78),
    solid('shelf', 880, 1240, -DEEP, -252, 150),
    solid('fallen', 1120, 1216, 196, 262, 44),
    solid('bed', 1530, 1790, 96, DEEP, 72), solid('stand', 1806, 1862, 226, DEEP, 82),
    solid('wardrobe', 1950, 2110, -DEEP, -206, 320),
    solid('table', 2370, 2600, -226, -56, 150, 140),
    ...[[2378, -218], [2592, -218], [2378, -64], [2592, -64]].map(([x, z]) => solid('leg', x - 6, x + 6, z - 6, z + 6, 140)),
    solid('stool', 2632, 2680, -166, -118, 84),
    solid('stove', 2716, 3012, -DEEP, -212, 150),
  ],
  doors: [0, 3, 4].map(i => solid('door', WALLS[i] - 7, WALLS[i] + 7, DOORS[i].z - DOORS[i].w, DOORS[i].z + DOORS[i].w, 270)),
  // 走到底下就照不到、也碰不到
  under: [[800, 1010, -150, 150], [2370, 2600, -226, -56]],
  lamps: [{ x: 205, z: 20 }, { x: 1860, z: -20 }, { x: 2740, z: 60 }],
  pool: 225, // 灯照亮的半径
  tv: { x: 1346, z: 0, half: 48, slope: .115, end: 604 },
  ward: { x: 2030, z: -178 },
  // 他走的路，从门厅的灯一直到厨房的灯
  track: [[205, 62], [330, 190], [420, 190], [690, 190], [712, 0], [742, -205], [1480, -200], [1650, -200], [1860, -62], [2090, 130], [2240, 150], [2400, 150], [2700, 90]],
  darkFrom: -520,
  darkStop: 3250,
  start: -330,
  end: 3330,
}
{ let s = 0; map.track = map.track.map(([x, z], i, a) => ({ x, z, s: s += i ? Math.hypot(x - a[i - 1][0], z - a[i - 1][1]) : 0 })) }
const T = map.track
export const SPOT = { sofa: T[4].s, lamps: [T[0].s, T[8].s, T[12].s], out: T[6].s, kitchen: T[11].s }
/** 他走在这条线上的哪儿 */
export function along(s) {
  let i = 1; while (i < T.length - 1 && T[i].s < s) i++
  const a = T[i - 1], b = T[i], t = Math.max(0, Math.min(1, (s - a.s) / (b.s - a.s)))
  return { x: a.x + (b.x - a.x) * t, z: a.z + (b.z - a.z) * t, dx: (b.x - a.x) / (b.s - a.s), dz: (b.z - a.z) / (b.s - a.s) }
}
export const roomOf = x => WALLS.filter(w => x > w).length // 0 楼道 1 门厅 2 客厅 3 卧室 4 厨房 5 楼梯

export const STAGE = { landing: 0, living: 1, bedroom: 2, remote: 3, key: 4 }
export const checkpoints = [
  { x: map.start, z: 20 }, { x: 390, z: 190 }, { x: 1530, z: -200 }, { x: 2030, z: -172 }, { x: 690, z: -170, chase: true },
]
export const PACE = { rise: 1.3, walk: 88, pull: .9, turn: 1.5, grope: 2.6, see: .42, spot: .5, touch: 42 }
export const LINES = [
  { her: 1, text: '「柜子里。快。」' }, { text: '「人呢？」' }, { her: 1, text: '「睡了。」' }, { text: '「饭呢。」' },
  { her: 1, text: '「没事了。」' }, { her: 1, text: '「去吃饭。」' }, { text: '「遥控器呢。」' }, { text: '「谁开的灯。」' }, { text: '「谁关的电视。」' },
]
export const notes = [
  { x: 250, h: 150, text: '电视 别关' }, { x: 112, h: 190, text: '鞋 摆好' },
  { x: 700, h: 170, text: '小声点' }, { x: 1330, h: 160, text: '酒 倒掉' },
  { x: 1690, h: 160, text: '他睡着的时候 挺好的' }, { x: 1905, h: 140, text: '数到一百' },
  { x: 2352, h: 178, text: '车票 两张' }, { x: 2496, h: 200, text: '你先吃' }, { x: 2792, h: 196, text: '第几次了' }, { x: 2934, h: 184, text: '钥匙 他拿着' },
]
const DIGIT = '零一二三四五六七八九'
export const numeral = n => n >= 100 ? '一百' : (n >= 20 ? DIGIT[n / 10 | 0] : '') + (n >= 10 ? '十' : '') + (n % 10 || !n ? DIGIT[n % 10] : '')

export class House extends Roamer {
  constructor(at = 0) {
    const c = checkpoints[at] ?? checkpoints[0]
    super(c)
    this.at = checkpoints[at] ? at : 0
    this.floor = 4
    const past = this.at >= STAGE.remote
    this.open = [this.at > 0, past, false]
    this.lamps = [false, !past, false]
    this.tv = { on: true, t: 0 }
    this.remote = past
    this.key = this.chase = !!c.chase
    this.man = { state: 'tv', s: SPOT.sofa, t: 0, to: 0, face: 1, stride: 0 }
    this.scene = { state: past ? 'done' : 'wait', t: 0, count: 0, gap: 0, said: 0 }
    this.doubt = 0
    this.tried = false // 试过后门，知道要钥匙
    this.dark = -Infinity
    if (c.chase) { this.dark = map.darkFrom; this.tv.on = false; Object.assign(this.man, { state: 'home', s: SPOT.lamps[2] }) }
  }
  say(n) { this.emit('line', { n }) }
  wide(x) { return x < -8 || x > 3028 ? 118 : DEEP }
  get west() { return map.start - 30 }
  get solids() { return [...map.solids, ...map.doors.filter((_, i) => !this.open[i])] }
  get manAt() { const m = this.man; return m.off ?? along(m.s) }
  get seated() { return ['tv', 'grope'].includes(this.man.state) }
  get sheltered() { const k = this.kid; return k.y > -60 && map.under.some(([a, b, c, d]) => k.x > a && k.x < b && k.z > c && k.z < d) }
  /** 站在哪种光里 */
  get inBeam() { const k = this.kid, t = map.tv; return this.tv.on && !this.sheltered && k.x > t.end && k.x < t.x && Math.abs(k.z) < t.half + (t.x - k.x) * t.slope }
  get inPool() { const k = this.kid; return !this.sheltered && map.lamps.some((l, i) => this.lamps[i] && roomOf(l.x) === roomOf(k.x) && Math.hypot(k.x - l.x, k.z - l.z) < map.pool) }

  // —— 能做什么 ——
  close(x, z, r) { const k = this.kid; return k.ground && !k.hide && Math.hypot(k.x - x, k.z - z) < r }
  get canEnter() { return !this.open[0] && this.close(-20, 0, 62) }
  get canCord() { const s = this.scene.state; return map.lamps.findIndex((l, i) => this.close(l.x, l.z, 44) && !(i === 1 && s !== 'done') && !this.chase) }
  get canHide() { return this.scene.state === 'warn' && this.close(map.ward.x, map.ward.z, 74) }
  get canTake() { return this.scene.state === 'open' && this.scene.t > 3.4 }
  get canKey() { return !this.key && !this.seated && this.man.state !== 'rise' && this.kid.ground && !this.kid.hide && this.kid.x > 420 && this.kid.x < 664 && Math.abs(this.kid.z) < 112 }
  get canLeave() { return !this.open[2] && this.close(3000, 0, 66) }
  get canZap() { return this.remote && !this.chase && !this.kid.hide && roomOf(this.kid.x) === 2 }
  act() {
    const c = this.canCord
    if (this.canEnter) { this.open[0] = true; this.emit('latch') }
    else if (this.canHide) { Object.assign(this.kid, { hide: true, x: map.ward.x, z: -230, y: 0, vx: 0, vz: 0, low: false }); this.emit('closet') }
    else if (this.canTake) {
      this.remote = true; this.scene = { ...this.scene, state: 'done', t: 0 }
      Object.assign(this.kid, { hide: false, x: map.ward.x, z: map.ward.z + 6 })
      this.at = STAGE.remote; this.emit('found'); this.emit('save')
    } else if (c >= 0) { this.lamps[c] = !this.lamps[c]; this.emit('cord', { on: this.lamps[c] }) }
    else if (this.canKey) {
      this.key = this.chase = true; this.at = STAGE.key; this.tv.on = false; this.dark = map.darkFrom
      Object.assign(this.man, { state: 'home', t: 0 }); this.emit('gotkey'); this.say(8); this.emit('save')
    } else if (this.canLeave) { if (this.key) { this.open[2] = true; this.emit('latch') } else { this.tried = true; this.emit('locked') } }
    else if (this.canZap) { this.tv.on = !this.tv.on; this.tv.t = 0; this.emit('zap', { on: this.tv.on }) }
  }

  step(dt, input) {
    if (this.lost || this.done) return
    this.clock += dt; this.tv.t += dt
    const jump = input.jump && !this.held.jump, grab = input.grab && !this.held.grab
    this.held = { jump: !!input.jump, grab: !!input.grab }
    if (grab) this.act()
    if (!this.kid.hide) this.move(dt, input, jump)
    this.play(dt, input)
    this.living(dt)
    this.looking(dt)
    if (this.chase && !this.lost) {
      const gap = this.kid.x - this.dark
      this.dark = Math.min(map.darkStop, this.dark + (gap > 900 ? 260 : gap > 520 ? 165 : gap > 240 ? 118 : 84) * dt)
      if (this.dark > this.kid.x - 6) this.lose('dark')
      if (!this.man.gone && this.dark > this.manAt.x + 10) { this.man.gone = true; this.emit('erased') }
    }
    this.progress()
  }

  // —— 他 ——
  get lit() { let best = -1; this.lamps.forEach((on, i) => { if (on && (best < 0 || Math.abs(SPOT.lamps[i] - this.man.s) < Math.abs(SPOT.lamps[best] - this.man.s))) best = i }); return best }
  pace(to, dt, v = PACE.walk) {
    const m = this.man, d = Math.min(Math.abs(to - m.s), v * dt), was = m.stride
    m.face = Math.sign(to - m.s) || m.face; m.s += m.face * d; m.stride += d
    if (Math.floor(m.stride / 58) !== Math.floor(was / 58)) this.emit('tread', { x: this.manAt.x })
    return Math.abs(to - m.s) < .5
  }
  living(dt) {
    const m = this.man, go = state => { m.state = state; m.t = 0 }
    if (m.state === 'scene' || m.gone) return
    m.t += dt
    if (m.state === 'tv') { if (!this.tv.on) { go('rise'); this.emit('rise') } }
    else if (m.state === 'rise') { if (this.tv.on) go('tv'); else if (m.t > PACE.rise) { m.to = this.lit; if (m.to < 0) { go('grope'); this.say(6) } else { go('walk'); this.say(7) } } }
    else if (m.state === 'grope') { if (this.tv.on) go('tv'); else if (m.t > PACE.grope) { this.tv.on = true; this.tv.t = 0; this.emit('slap'); go('tv') } }
    else if (m.state === 'walk') {
      if (this.tv.on) return go('home')
      if (!this.lamps[m.to]) { m.to = this.lit; if (m.to < 0) return go('home') }
      if (this.pace(SPOT.lamps[m.to], dt, this.scene.state === 'warn' ? 122 : PACE.walk)) {
        if (this.scene.state === 'warn' && this.kid.hide) { this.scene = { ...this.scene, state: 'hold', t: 0, said: 0 }; m.state = 'scene'; return }
        go('pull')
      }
    } else if (m.state === 'pull') {
      if (m.t > PACE.pull && this.lamps[m.to]) { this.lamps[m.to] = false; this.emit('cord', { on: false }) }
      if (m.t > PACE.turn) { m.to = this.lit; go(!this.tv.on && m.to >= 0 ? 'walk' : 'home') }
    } else if (m.state === 'home') {
      if (!this.chase && !this.tv.on && !this.scene.after && this.lit >= 0) { m.to = this.lit; return go('walk') }
      if (this.pace(SPOT.sofa, dt)) { this.scene.after = false; go(this.tv.on ? 'tv' : 'grope'); if (m.state === 'grope') m.t = PACE.grope - .7; if (this.scene.state === 'warn' && !this.kid.hide) { this.scene.state = 'wait'; this.lamps[1] = true } }
    }
  }
  /** 他能看见的只有亮处；暗处要碰到才知道 */
  looking(dt) {
    const m = this.man, k = this.kid
    this.fear = 0
    if (k.hide) { this.doubt = this.scene.state === 'hold' ? .25 + this.scene.gap * .7 : 0; return }
    if (this.chase || m.gone) { this.doubt = 0; return }
    const p = this.manAt, d = Math.hypot(k.x - p.x, k.z - p.z), awake = !this.seated && m.state !== 'rise'
    const seen = this.seated ? this.inBeam && k.y > -210 : awake && roomOf(p.x) === roomOf(k.x) && (this.inPool || this.inBeam)
    this.doubt = seen ? this.doubt + dt / (this.seated ? PACE.see : PACE.spot) : Math.max(0, this.doubt - dt * 1.6)
    const feel = awake && d < 170 && roomOf(p.x) === roomOf(k.x) ? .5 - d / 400 : 0
    if (this.doubt >= 1 || !this.sheltered && d < (this.seated ? 60 : PACE.touch) && k.y > -160) { this.doubt = 1; this.lose('man') }
    this.fear = Math.max(this.doubt, feel)
  }

  // —— 柜子里 ——
  play(dt, input) {
    const s = this.scene, k = this.kid, m = this.man, say = (n, at) => { if (s.said < at && s.t > at) { s.said = at; this.say(n) } }
    if (s.state === 'done') return
    if (s.state === 'wait') { if (k.x > 1760 && m.state === 'tv') { this.tv.on = false; this.tv.t = 0; s.state = 'warn'; s.t = 0; s.said = 0; this.emit('tvdie') } return }
    s.t += dt
    if (s.state === 'warn') say(0, .7)
    else if (s.state === 'hold') {
      // 从灯下走到柜子跟前，站一会儿，再走回去把灯关了
      const go = Math.min(1, s.t / 2) - Math.max(0, Math.min(1, (s.t - 9.3) / 1.8)), a = T[8]
      m.off = { x: a.x + (2000 - a.x) * go, z: a.z + (-128 - a.z) * go, dx: s.t > 9.3 ? -.9 : .9, dz: s.t > 9.3 ? .4 : -.4, still: s.t > 2 && s.t < 9.3 || s.t > 11.1 }
      if (!m.off.still) this.beatStep(dt)
      say(1, .5); say(2, 4.2); say(3, 8)
      if (s.t > 2.2 && s.t < 9.6) s.gap = Math.max(0, s.gap + (input.grab ? -1.3 : .3) * dt); else s.gap = Math.max(0, s.gap - dt)
      if (s.gap >= 1) return this.lose('man')
      if (s.t > 11.9) { this.lamps[1] = false; this.emit('cord', { on: false }); this.lamps[2] = this.open[1] = true; m.off = null; m.s = SPOT.lamps[1]; s.state = 'count'; s.t = 0; s.gap = 0 }
    } else if (s.state === 'count') {
      const was = Math.floor(s.count), left = m.s <= SPOT.out + 40 && s.back
      if (input.grab) s.count = Math.min(s.back ? left ? 100 : 99 : 74, s.count + 7.6 * dt)
      if (Math.floor(s.count) !== was) this.emit('count', { n: Math.floor(s.count) })
      if (s.count > 34 && !s.crashed) { s.crashed = true; this.emit('smash') }
      if (s.count > 66 && !s.back) { s.back = true; this.lamps[2] = false; this.emit('cord', { on: false }) }
      if (!s.back) this.pace(SPOT.kitchen + 60, dt, 108); else if (!left) this.pace(SPOT.out, dt, 118)
      if (s.count >= 100) { s.state = 'open'; s.t = 0; s.said = 0; s.after = true; m.state = 'home'; m.t = 0 }
    } else if (s.state === 'open') { say(4, 1.1); say(5, 2.6) }
  }
  beatStep(dt) { const m = this.man, was = m.stride; m.stride += 80 * dt; if (Math.floor(m.stride / 58) !== Math.floor(was / 58)) this.emit('tread', { x: this.manAt.x }) }

  progress() {
    const k = this.kid, to = this.at < 1 && k.x > 330 && this.open[0] ? 1 : this.at < 2 && k.x > 1510 && k.x < 1760 ? 2 : 0
    if (to) { this.at = to; this.emit('save') }
    if (k.x > map.end) { this.done = true; this.emit('done') }
  }
}
