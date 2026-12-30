import { level, checkpoints, radio, STAGE } from './data.js'

import { Walker, BODY, near } from './body.js'
export { BODY }

/** 一楼的一次尝试 */
export class Floor extends Walker {
  constructor(at = 0) {
    const c = checkpoints[at] ?? checkpoints[0]
    super(level, c)
    this.floor = 1
    this.at = checkpoints[at] ? at : 0
    this.stool = { ...level.stool }
    this.key = !!c.key
    this.power = !c.key
    this.open = !!c.chase
    this.chase = !!c.chase
    this.dark = this.at === STAGE.gate ? level.darkFrom : c.chase ? c.x - 430 : -Infinity
    this.guard = { x: level.seat, state: 'sit', t: 0, doubt: 0, dir: 1, stride: 0 }
    if (c.key) Object.assign(this.guard, { state: 'rise', x: level.near })
    if (c.chase) Object.assign(this.guard, { state: this.at === STAGE.gate ? 'chase' : 'gone', x: 4460 })
    this.basin = 0 // 0 挂着，1 正在掉，2 在地上
    this.ears = level.ears.map(x => ({ x, doubt: 0 }))
    this.water = level.taps.map(() => 0)
    this.frog = { x: level.frog, y: 0, state: 'still', t: 0 }
    this.hand = { x: level.hatch.x, y: 0, state: 'sweep', t: 0, to: 0 }
    this.wave = 0
  }
  get solids() { return this.open ? [...level.solids, this.stool] : [...level.solids, this.stool, level.gate] }
  /** 广播在响吗 */
  get playing() { return this.power && this.wave % (radio.on + radio.off) < radio.on }
  get airing() { return radio.on - this.wave % (radio.on + radio.off) }
  get hidden() { const { x, y } = this.kid; return y > -8 && x > level.cover[0] && x < level.cover[1] }
  get canPull() { return this.key && !this.chase && this.guard.state === 'gate' && Math.abs(this.kid.x - level.cord) < 36 && this.kid.ground }
  get tapAt() { return this.kid.ground && this.kid.y > -5 ? level.taps.findIndex(x => Math.abs(this.kid.x - x) < 34) : -1 }
  get canTap() { return this.tapAt >= 0 && this.water[this.tapAt] < level.flow - 1.5 }
  get canWind() { return this.frog.state === 'still' && this.hand.state === 'sweep' && Math.abs(this.kid.x - this.frog.x) < 34 && this.kid.ground }
  /** 这里有水声盖着吗 */
  wet(x) { return level.taps.some((t, i) => this.water[i] > 0 && Math.abs(t - x) < level.hush) }
  get canOpen() { return !this.open && Math.abs(this.kid.x - level.gate.x) < 44 && this.kid.ground }
  get canDrag() {
    const { kid: k, stool: s } = this
    return k.ground && !k.low && Math.abs(k.y - (s.y + s.h)) < 2 && (Math.abs(k.x + BODY.w / 2 - s.x) < 12 || Math.abs(k.x - BODY.w / 2 - s.x - s.w) < 12)
  }
  onGlass(x = this.kid.x) {
    const y = this.kid.y
    return y > -5 ? level.glass.some(([a, b]) => x > a && x < b) : y > -70 && x > level.rattle[0] && x < level.rattle[1]
  }

  noise(x, r, doubt, what = 'step') {
    const g = this.guard, masked = this.playing && x < level.quiet || this.wet(x)
    if (masked) r *= .15
    const heard = !['gone', 'chase'].includes(g.state) && Math.abs(g.x - x) < r
    let caught = heard
    for (const e of this.ears) if (!masked && Math.abs(e.x - x) < r) { e.doubt = Math.min(1.2, e.doubt + doubt); caught = true }
    if (!masked && this.reach(x, r)) caught = true
    this.emit('noise', { x, y: this.kid.y, r, heard: caught, what })
    if (heard) g.doubt = Math.min(1.2, g.doubt + doubt)
  }
  /** 地上摸索的那只手也会朝声音扑过去 */
  reach(x, r) {
    const h = this.hand
    if (!['sweep', 'dart'].includes(h.state) || Math.abs(h.x - x) > r) return false
    h.state = 'dart'; h.t = 0; h.to = Math.max(level.sweep[0] - 90, Math.min(level.sweep[1] + 60, x))
    return true
  }

  step(dt, input) {
    if (this.lost || this.done) return
    this.clock += dt
    if (this.power) {
      const was = this.playing
      this.wave += dt
      if (this.playing !== was) this.emit(this.playing ? 'radio' : 'hush')
    }
    this.move(dt, input)
    this.watch(dt)
    this.listen(dt)
    this.grope(dt)
    this.fade(dt)
    this.progress()
  }

  act() {
    if (this.canPull) { this.basin = 1; this.fall = 0; this.emit('cord') }
    else if (this.canTap) { this.water[this.tapAt] = level.flow; this.emit('tap') }
    else if (this.canWind) { Object.assign(this.frog, { state: 'wind', t: 0 }); this.emit('wind') }
    else if (this.canOpen) this.key ? this.unlock() : this.emit('locked')
  }
  unlock() {
    this.open = this.chase = true
    this.dark = level.darkFrom
    this.guard.state = 'chase'
    this.guard.x = Math.max(this.guard.x, 4460) // 这时他在画面外，近一点才赶得上被看见
    this.guard.t = 0
    this.at = STAGE.gate
    this.emit('unlock')
    this.emit('save')
  }

  /** 看门人：看不见，只听和摸 */
  watch(dt) {
    const g = this.guard, k = this.kid
    g.t += dt
    g.doubt = Math.max(0, g.doubt - .28 * dt)
    const go = (to, v, next) => {
      const was = g.stride
      g.dir = Math.sign(to - g.x) || g.dir
      g.stride += v * dt
      g.x = near(g.x, to, v * dt)
      if (Math.floor(was / 84) !== Math.floor(g.stride / 84)) this.emit('thud', { x: g.x })
      if (g.x === to) { g.state = next; g.t = 0 }
    }
    if (g.state === 'rise' && g.t > 1.6) { g.state = 'walk'; g.t = 0 }
    else if (g.state === 'walk' || g.state === 'back') go(level.post, 120, 'gate')
    else if (g.state === 'lured' && g.t > .5) go(level.basin, 125, 'look')
    else if (g.state === 'look' && g.t > 7.5) { g.state = 'back'; g.t = 0; this.basin = 0 }
    else if (g.state === 'chase') {
      // 黑暗快到身后时，他停下来，转过头去
      if (this.dark > g.x - 200) g.halt = true
      else if (g.x < level.post) go(level.post, 170, 'chase')
    }
    if (this.basin === 1 && (this.fall += dt) > .9) {
      this.basin = 2
      this.emit('crash', { x: level.basin })
      if (g.state === 'gate') { g.state = 'lured'; g.t = 0 }
    }
    if (['gone', 'chase'].includes(g.state)) {
      if (g.state === 'chase' && this.dark > g.x + 30) { g.state = 'gone'; this.emit('taken') }
      return
    }
    if (g.doubt >= 1) return this.lose('guard')
    if (!['sit', 'rise'].includes(g.state) && Math.abs(g.x - k.x) < 72 && !this.hidden) this.lose('guard')
  }

  listen(dt) {
    this.water = this.water.map(w => { if (w > 0 && w - dt <= 0) this.emit('dry'); return Math.max(0, w - dt) })
    for (const e of this.ears) { e.doubt = Math.max(0, e.doubt - .28 * dt); if (e.doubt >= 1) this.lose('guard') }
  }
  /** 墙洞里伸出来的手，和引开它的铁皮青蛙 */
  grope(dt) {
    const h = this.hand, g = this.frog, k = this.kid, [a, b] = level.sweep
    if (this.key) { h.state = 'gone'; return } // 他本人已经走过来了
    h.t += dt; g.t += dt
    if (g.state === 'wind' && g.t > 1) { g.state = 'hop'; g.t = 0 }
    if (g.state === 'hop') {
      const was = Math.floor(g.t / .42), now = Math.floor((g.t + dt) / .42)
      g.x = Math.min(level.sweep[1], g.x + 92 * dt)
      g.y = -Math.abs(Math.sin(g.t / .42 * Math.PI)) * 15
      if (now !== was) { this.emit('hop', { x: g.x }); this.reach(g.x, 90) }
    }
    if (h.state === 'sweep') {
      const mid = (a + b) / 2, to = mid + (b - a) / 2 * Math.sin(this.clock * 1.05)
      h.x = near(h.x, to, 190 * dt)
    } else if (h.state === 'dart') {
      h.x = near(h.x, h.to, 300 * dt)
      if (g.state === 'hop' && Math.abs(h.x - g.x) < 22) { h.state = 'lift'; h.t = 0; g.state = 'held'; this.emit('caughtFrog') }
      else if (h.x === h.to && h.t > 1.2) { h.state = 'sweep'; h.t = 0 }
    } else if (h.state === 'lift' && h.t > 1.3) { h.state = 'away'; h.t = 0 }
    else if (h.state === 'away' && h.t > 7) {
      // 它把青蛙轻轻放回原处
      h.state = 'back'; h.t = 0
    } else if (h.state === 'back' && h.t > 2.2) { Object.assign(h, { state: 'sweep', t: 0, x: a }); Object.assign(g, { state: 'still', x: level.frog, y: 0 }) }
    if (['sweep', 'dart'].includes(h.state) && Math.abs(h.x - k.x) < 42 && k.y > -120) this.lose('hand')
  }

  fade(dt) { if (this.chase) this.chaseBy(dt, this.guard.state === 'chase' ? 420 : undefined) }

  progress() {
    const k = this.kid
    if (!this.key && Math.hypot(k.x - level.key.x, k.y - 28 - level.key.y) < 34) {
      this.key = true; this.power = false; this.at = STAGE.key
      this.guard.state = 'rise'; this.guard.x = level.near; this.guard.t = 0 // 走廊很长，让他已经走到附近，再慢慢站起来
      this.emit('key'); this.emit('save')
    }
    checkpoints.forEach((c, i) => {
      if (i > this.at && k.x >= c.x && !!c.key === this.key && !!c.chase === this.chase && k.ground) { this.at = i; this.emit('save') }
    })
    if (k.x > level.end) { this.done = true; this.emit('done') }
  }
}
