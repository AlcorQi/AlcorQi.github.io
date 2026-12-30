export const BODY = { w: 20, h: 46, low: 28, walk: 105, run: 195, sneak: 50, drag: 62, jump: 450, g: 1150, reach: 46, step: 18, float: 95 }
export const near = (a, b, by) => Math.abs(b - a) <= by ? b : a + Math.sign(b - a) * by
export const hit = (a, b) => a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y

/** 孩子的动作，每层楼共用。不碰画面和声音，只产生 events。 */
export class Walker {
  constructor(map, c) {
    this.map = map
    this.kid = { x: c.x, y: c.y, vx: 0, vy: 0, dir: 1, ground: true, low: false, slide: false, climb: null, drag: false, stride: 0 }
    this.clock = 0
    this.lost = null
    this.done = false
    this.events = []
    this.held = { jump: false, grab: false }
    this.buffer = 0
    this.coyote = 0
    this.gait = 0
  }
  // 各层自己改的部分
  get solids() { return this.map.solids }
  get canDrag() { return false }
  act() {}
  onGlass() { return false }
  noise(x, r, doubt, what) { this.emit('foot', { what }) }

  emit(type, more) { this.events.push({ type, ...more }) }
  box(x = this.kid.x, y = this.kid.y, h = this.kid.low ? BODY.low : BODY.h) { return { x: x - BODY.w / 2, y: y - h, w: BODY.w, h } }
  blocked(box, skip) { return this.solids.find(s => s !== skip && hit(box, s)) }
  lose(why) { if (!this.lost && !this.done) { this.lost = why; this.emit('lost', { why }) } }
  /** 停电：一直追在后面，快被甩掉时会加速，快追上时会慢一点 */
  chaseBy(dt, v) {
    const gap = this.kid.x - this.dark
    v ??= gap > 700 ? 430 : gap > 420 ? 235 : gap > 190 ? 162 : 136
    this.dark = Math.min(this.map.darkStop, this.dark + v * dt)
    if (this.dark > this.kid.x - 6) this.lose('dark')
  }

  move(dt, input) {
    const k = this.kid
    const jump = input.jump && !this.held.jump, grab = input.grab && !this.held.grab
    this.held = { jump: !!input.jump, grab: !!input.grab }
    this.buffer = jump ? .12 : this.buffer - dt
    this.coyote = k.ground ? .09 : this.coyote - dt
    if (k.climb) {
      const c = k.climb
      c.t += dt / .24
      const t = Math.min(1, c.t), up = Math.min(1, t * 1.6), over = Math.max(0, t * 1.6 - .6)
      k.y = c.y0 + (c.y1 - c.y0) * up; k.x = c.x0 + (c.x1 - c.x0) * over
      if (t >= 1) Object.assign(k, { climb: null, x: c.x1, y: c.y1, vx: 0, vy: 0, ground: true })
      return
    }
    if (grab) this.act()
    const x = Math.abs(input.x) > .15 ? Math.sign(input.x) : 0
    k.drag = !!input.grab && (k.drag || this.canDrag)
    if (k.drag && !k.ground) k.drag = false

    // 蹲下；跑着蹲会滑一段
    if (input.down && !k.low && !k.drag) { k.low = true; k.slide = k.ground && Math.abs(k.vx) > 150; if (k.slide) this.emit('slide') }
    if (!input.down && k.low && !this.blocked(this.box(k.x, k.y, BODY.h))) k.low = k.slide = false
    if (k.slide && (Math.abs(k.vx) < 75 || !k.ground)) k.slide = false

    const top = k.drag ? BODY.drag : k.low ? BODY.sneak : input.run ? BODY.run : BODY.walk
    if (k.slide) k.vx = near(k.vx, 0, 110 * dt)
    else k.vx = near(k.vx, x * top, (k.ground ? 1100 : 620) * dt)
    if (x && !k.drag && !k.slide) k.dir = x

    if (this.buffer > 0 && this.coyote > 0 && !k.low && !k.drag) {
      k.vy = -BODY.jump; k.ground = false; this.buffer = this.coyote = 0; this.emit('jump')
    }
    // 松开跳跃键就跳得矮一点
    if (!input.jump && k.vy < -180) k.vy = near(k.vy, -180, 2600 * dt)
    k.vy = Math.min(820, k.vy + BODY.g * dt)
    // 有伞的时候，空中按住跳就慢慢飘下来
    const float = !!this.umbrella && !k.ground && input.jump && k.vy > BODY.float
    if (float) { k.vy = BODY.float; if (!k.float) this.emit('float') }
    k.float = float

    this.slideX(k.vx * dt, x)
    if (k.climb) return
    this.slideY(k.vy * dt)

    // 脚步声
    if (k.ground && Math.abs(k.vx) > 12) {
      k.stride += Math.abs(k.vx) * dt
      this.gait += dt
      const pace = k.drag ? .42 : k.low ? .52 : input.run ? .24 : .36
      if (this.gait > pace) {
        this.gait = 0
        const glass = this.onGlass()
        if (k.drag) this.noise(k.x, 190, .3, 'drag')
        else if (k.low) glass ? this.noise(k.x, 240, .5, 'glass') : this.emit('soft')
        else if (input.run) this.noise(k.x, glass ? 480 : 330, .5, glass ? 'glass' : 'run')
        else this.noise(k.x, glass ? 380 : 150, glass ? .55 : .32, glass ? 'glass' : 'step')
      }
    } else this.gait = Math.max(this.gait, .2)
    if (k.y > 160) this.lose('fall')
  }
  slideX(dx, want) {
    const k = this.kid
    if (k.drag) {
      const s = this.stool, moved = { ...s, x: s.x + dx }
      if (this.map.solids.some(o => hit(moved, o)) || this.blocked(this.box(k.x + dx), s)) { k.vx = 0; return }
      s.x += dx; k.x += dx
      return
    }
    k.x += dx
    const s = this.blocked(this.box())
    if (!s) return
    const rise = k.y - s.y
    if (k.ground && rise > 0 && rise <= BODY.step && !this.blocked(this.box(k.x, s.y))) { k.y = s.y; return }
    k.x = dx > 0 ? s.x - BODY.w / 2 - .01 : s.x + s.w + BODY.w / 2 + .01
    const side = Math.sign(dx), to = k.x + side * (BODY.w + 2)
    k.vx = 0
    if (!k.ground && want === side && !k.low && k.vy > -230 && rise > 0 && rise <= BODY.reach && !this.blocked(this.box(to, s.y - .01, BODY.h))) {
      k.climb = { t: 0, x0: k.x, y0: k.y, x1: to, y1: s.y }
      k.dir = side
      this.emit('climb')
    }
  }
  slideY(dy) {
    const k = this.kid, was = k.ground, speed = k.vy
    k.y += dy
    const s = this.blocked(this.box())
    k.ground = false
    if (s) {
      if (dy >= 0) { k.y = s.y; k.ground = true } else k.y = s.y + s.h + (k.low ? BODY.low : BODY.h) + .01
      k.vy = 0
    }
    if (k.ground && !was && speed > 150) this.noise(k.x, this.onGlass() ? 420 : 100 + speed * .2, .5, 'land')
  }
}
