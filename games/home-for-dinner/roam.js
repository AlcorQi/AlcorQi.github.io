// 四楼和顶楼共用：在一整套屋子里前后左右走，矮的东西能爬。子类给出 solids、wide(x)、west
import { BODY, near } from './body.js'

export const W = 9 // 孩子身子的半宽
export class Roamer {
  constructor(c) {
    this.kid = { x: c.x, y: 0, z: c.z, vx: 0, vy: 0, vz: 0, dir: 1, ground: true, low: false, slide: false, climb: null, stride: 0, hide: false }
    this.umbrella = this.watch = true
    this.clock = 0; this.lost = null; this.done = false; this.events = []
    this.held = { jump: false, grab: false }; this.buffer = this.coyote = this.gait = 0
  }
  emit(type, more) { this.events.push({ type, ...more }) }
  lose(why) { if (!this.lost && !this.done) { this.lost = why; this.emit('lost', { why }) } }

  // —— 走动：前后左右都能走，矮的东西能爬 ——
  hits(x, z, up, tall) { return this.solids.find(s => x + W > s.x0 && x - W < s.x1 && z + W > s.z0 && z - W < s.z1 && s.t > up + .01 && s.b < up + tall) }
  move(dt, input, jump) {
    const k = this.kid
    if (k.climb) {
      const c = k.climb; c.t += dt / .26
      const t = Math.min(1, c.t), up = Math.min(1, t * 1.6), over = Math.max(0, t * 1.6 - .6)
      k.y = c.y0 + (c.y1 - c.y0) * up; k.x = c.x0 + (c.x1 - c.x0) * over; k.z = c.z0 + (c.z1 - c.z0) * over
      if (t >= 1) Object.assign(k, { climb: null, vx: 0, vy: 0, vz: 0, ground: true })
      return
    }
    this.buffer = jump ? .12 : this.buffer - dt; this.coyote = k.ground ? .09 : this.coyote - dt
    let x = Math.abs(input.x) > .15 ? input.x : 0, z = Math.abs(input.z ?? 0) > .15 ? input.z : 0
    const l = Math.hypot(x, z) || 1; x /= l; z /= l
    if (input.down) k.low = true; else if (k.low && !this.hits(k.x, k.z, -k.y, BODY.h)) k.low = false
    const top = k.low ? BODY.sneak * 1.25 : input.run ? BODY.run : BODY.walk, a = (k.ground ? 1100 : 620) * dt
    k.vx = near(k.vx, x * top, a); k.vz = near(k.vz, z * top, a)
    if (x) k.dir = Math.sign(x)
    if (this.buffer > 0 && this.coyote > 0 && !k.low) { k.vy = -BODY.jump; k.ground = false; this.buffer = this.coyote = 0; this.emit('jump') }
    if (!input.jump && k.vy < -180) k.vy = near(k.vy, -180, 2600 * dt)
    k.vy = Math.min(820, k.vy + BODY.g * dt)
    const float = this.umbrella && !k.ground && input.jump && k.vy > BODY.float; if (float) { k.vy = BODY.float; if (!k.float) this.emit('float') } k.float = float
    const tall = k.low ? BODY.low : BODY.h
    this.slide('x', k.vx * dt, x, tall); if (k.climb) return
    this.slide('z', k.vz * dt, z, tall); if (k.climb) return
    const was = k.ground, speed = k.vy; k.y += k.vy * dt; k.ground = false
    if (k.vy >= 0) {
      const s = this.solids.filter(s => k.x + W > s.x0 && k.x - W < s.x1 && k.z + W > s.z0 && k.z - W < s.z1 && s.t <= -k.y + k.vy * dt + 1 && s.t >= -k.y).sort((p, q) => q.t - p.t)[0]
      const floor = s ? s.t : 0; if (-k.y <= floor) { k.y = -floor; k.vy = 0; k.ground = true }
    } else if (this.hits(k.x, k.z, -k.y, tall)) { k.y -= k.vy * dt; k.vy = 0 }
    if (k.ground && !was && speed > 150) this.emit('foot', { what: 'land' })
    const v = Math.hypot(k.vx, k.vz)
    if (k.ground && v > 12) { k.stride += v * dt; if ((this.gait += dt) > (k.low ? .52 : input.run ? .24 : .36)) { this.gait = 0; k.low ? this.emit('soft') : this.emit('foot', { what: input.run ? 'run' : 'step' }) } } else this.gait = Math.max(this.gait, .2)
  }
  slide(axis, d, want, tall) {
    if (!d) return
    const k = this.kid, side = Math.sign(d), hall = this.wide(k.x)
    k[axis] += d
    if (axis === 'z' && Math.abs(k.z) > hall - W) { k.z = Math.sign(k.z) * (hall - W); k.vz = 0 }
    if (axis === 'x' && k.x < this.west) { k.x = this.west; k.vx = 0 }
    const s = this.hits(k.x, k.z, -k.y, tall); if (!s) return
    const rise = s.t + k.y
    if (k.ground && rise > 0 && rise <= BODY.step && !this.hits(k.x, k.z, s.t, tall)) { k.y = -s.t; return }
    k[axis] = side > 0 ? s[axis + '0'] - W - .01 : s[axis + '1'] + W + .01
    k['v' + axis] = 0
    const to = { x: k.x, z: k.z }; to[axis] += side * (W * 2 + 4)
    if (!k.ground && !k.low && want * side > .5 && k.vy > -230 && rise > 0 && rise <= BODY.reach && !this.hits(to.x, to.z, s.t, BODY.h)) { k.climb = { t: 0, x0: k.x, z0: k.z, y0: k.y, x1: to.x, z1: to.z, y1: -s.t }; this.emit('climb') }
  }
}
