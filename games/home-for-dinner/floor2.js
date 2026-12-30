// 二楼「教室」。她听不见，但看得见；她要找的，是和别人不一样的那个。
import { Walker, BODY, near } from './body.js'

const TOP = -470
export const NAME = '小满'
export const map = {
  top: TOP,
  solids: [
    { look: 'ground', x: -300, y: 0, w: 7380, h: 200 },
    { look: 'ground', x: 7285, y: 0, w: 565, h: 200 },
    { look: 'ground', x: 8145, y: 0, w: 1000, h: 200 },
    { look: 'wall', x: -100, y: TOP, w: 60, h: 470 },
    { look: 'panel', x: 1180, y: TOP, w: 34, h: 470 - 32 },
    { look: 'books', x: 1560, y: -50, w: 54, h: 50 },
    { look: 'bench', x: 1870, y: -78, w: 140, h: 44 },
    { look: 'chairs', x: 2250, y: -104, w: 74, h: 104 },
    { look: 'chair', x: 4850, y: -58, w: 50, h: 58 },
    { look: 'podium', x: 4960, y: -122, w: 200, h: 122 },
    { look: 'books', x: 6740, y: -50, w: 60, h: 50 },
    { look: 'chairs', x: 6880, y: -84, w: 80, h: 84 },
    { look: 'panel', x: 7530, y: TOP, w: 120, h: 470 - 32 },
    { look: 'books', x: 7774, y: -46, w: 76, h: 46 },
    { look: 'wall', x: 8800, y: TOP, w: 60, h: 470 },
  ],
  gate: { look: 'gate', x: 6550, y: TOP, w: 18, h: 470 },
  windows: [[380, 640], [800, 1070]],
  room: [1310, 2690],
  empty: [2830, 3560],
  cart: 2800,
  line: [3690, 4630],
  desk: [4760, 5162],
  // 蹲在这些地方，她看不见
  covers: [[1405, 1475], [1700, 1770], [1868, 2012], [2120, 2190], [2430, 2505], [4992, 5046]],
  pupils: Array.from({ length: 10 }, (_, i) => 3720 + i * 96),
  gap: 96,
  posts: [700, 2000, 3180, 4150, 5230],
  cord: 5118,
  exit: 6340, // 走到这里，点名结束
  stand: 6220,
  gift: 6450,
  darkFrom: 5350,
  darkStop: 8230,
  end: 8520,
}
export const checkpoints = [
  { x: 90, y: 0 },
  { x: 1245, y: 0 },
  { x: 2735, y: 0 },
  { x: 3635, y: 0 },
  { x: 4690, y: 0 },
  { x: 5200, y: 0, bell: true },
  { x: 6450, y: 0, bell: true, chase: true },
  { x: 7340, y: 0, bell: true, chase: true },
]
export const STAGE = { hall: 0, room: 1, empty: 2, line: 3, desk: 4, bell: 5, gift: 6 }

// 每一段的节奏：写多久、看多久。最后两段越来越急。
const RHYTHM = [
  { write: [3.4, 2.8, 3.6], tell: 1, look: [2, 1.7] },
  { write: [2.6, 3.3, 1.9, 2.9], tell: .75, look: [2, 1.6, 2.4] },
  { write: [3, 2.2, 3.4, 2.6], tell: .75, look: [1.7, 2.2] },
  { write: [1.2, 1, 1.3], tell: 1, look: [1.8, 1.5], poses: ['hand', 'low', 'hand', 'stand', 'low'] },
  { write: [2.4, 1.7, 2.8], tell: .75, look: [1.8, 1.5] },
]
export const MARCH = { speed: 100, go: 3.1, stop: 1.7, tell: .55, poses: ['stand', 'low', 'hand'] }

export const notes = [
  { x: 250, y: -150, text: '今天 有雨', tilt: -.05 },
  { x: 720, y: -132, text: '带伞', tilt: .06 },
  { x: 740, y: -186, text: '带伞！', tilt: -.04 },
  { x: 6660, y: -150, text: '五点半 接他', tilt: .04 },
  { x: 6700, y: -98, text: '几点？', tilt: -.07 },
  { x: 7420, y: -140, text: '老师姓什么', tilt: -.03 },
  { x: 8262, y: -118, text: '别迟到', tilt: .05 },
]

export class Classroom extends Walker {
  constructor(at = 0) {
    const c = checkpoints[at] ?? checkpoints[0]
    super(map, c)
    this.floor = 2
    this.at = checkpoints[at] ? at : 0
    this.bell = !!c.bell
    this.umbrella = this.chase = !!c.chase
    this.open = this.chase && this.at !== STAGE.gift
    this.dark = this.at === STAGE.gift ? map.stand - 420 : c.chase ? c.x - 430 : -Infinity
    this.part = Math.min(4, this.at)
    // write 背对着写字，tell 粉笔停了，look 回头看，back 转回去
    this.her = { x: map.posts[this.part], state: 'write', t: 0, n: 0, doubt: 0, stride: 0, walking: false, written: 0 }
    this.cart = { x: map.cart, v: 0 } // 带轮子的小黑板
    this.pose = 'stand'
    this.row = { x: map.pupils.at(-1), v: 0, t: 0, n: 0, stop: false }
    this.count = 0
    if (this.bell) { this.her.state = 'watch'; this.her.x = 5300 }
    if (c.chase) Object.assign(this.her, { state: this.at === STAGE.gift ? 'end' : 'gone', x: map.stand })
  }
  get solids() { return this.open ? map.solids : [...map.solids, map.gate] }
  get still() { const k = this.kid; return k.ground && !k.climb && Math.abs(k.vx) < 14 }
  get hidden() { const k = this.kid; return this.behind || k.low && map.covers.some(([a, b]) => k.x > a && k.x < b) && (k.x < 4000 || k.y < -100) }
  get behind() { return this.kid.ground && Math.abs(this.kid.x - this.cart.x) < 42 }
  get canPush() { return this.kid.ground && !this.kid.low && Math.abs(this.kid.x - this.cart.x) < 50 }
  get stance() { const k = this.kid; return k.low ? 'low' : k.hand ? 'hand' : 'stand' }
  get watching() { return this.her.state === 'look' || this.her.state === 'watch' }
  /** 孩子现在在哪种规矩里 */
  get zone() {
    const x = this.kid.x, inside = ([a, b]) => x > a && x < b
    if (this.chase) return ''
    if (this.bell) return x < map.exit + 10 ? 'march' : ''
    return map.windows.some(inside) || inside(map.room) || inside(map.desk) ? 'still' : inside(map.empty) ? 'empty' : inside(map.line) ? 'pose' : ''
  }
  get tail() { return this.row.x - map.gap * (map.pupils.length - 1) }
  get inRow() { const k = this.kid; return k.y > -30 && k.x < this.row.x + 30 && k.x > this.tail - 40 }
  get canRing() { const k = this.kid; return !this.bell && k.ground && k.y < -100 && Math.abs(k.x - map.cord) < 34 }
  get canTake() { return this.her.state === 'give' && this.her.t > 1 && !this.chase && this.kid.x > map.exit && this.kid.ground }
  /** 没拉铃就翻过了讲桌：门不会开，得回去 */
  get skipped() { return !this.bell && this.kid.x > map.desk[1] + 10 }
  get rhythm() { return RHYTHM[this.part] }
  length(state) { const r = this.rhythm, n = this.her.n; return state === 'write' ? r.write[n % r.write.length] : state === 'tell' ? r.tell : state === 'look' ? r.look[n % r.look.length] : .35 }

  act() {
    if (this.canRing) {
      if (this.watching) return this.lose('seen')
      this.bell = true
      this.her.state = 'startled'; this.her.t = 0
      this.row = { x: map.pupils.at(-1), v: 0, t: 0, n: 0, stop: false }
      this.pose = 'stand'
      this.emit('bell')
    } else if (this.canTake) {
      this.umbrella = this.chase = true
      this.dark = map.darkFrom
      this.her.state = 'end'; this.her.t = 0
      this.at = STAGE.gift
      this.emit('gift'); this.emit('save')
    }
  }

  step(dt, input) {
    if (this.lost || this.done) return
    this.clock += dt
    const k = this.kid, from = k.x, push = !!input.grab && this.canPush
    this.move(dt, push ? { ...input, run: false, jump: false } : input)
    this.cart.v = 0
    k.push = push
    if (push) {
      // 推着小黑板走，走不快
      const to = Math.max(map.cart - 40, Math.min(map.empty[1] + 60, this.cart.x + Math.max(-BODY.drag * dt, Math.min(BODY.drag * dt, k.x - from))))
      this.cart.v = (to - this.cart.x) / dt
      k.x = near(from, this.cart.x, 90 * dt) + to - this.cart.x // 顺手贴到板子中间
      k.vx = Math.max(-BODY.drag, Math.min(BODY.drag, k.vx))
      this.cart.x = to
      if (Math.abs(this.cart.v) > 5 && Math.floor(this.clock / .3) !== Math.floor((this.clock - dt) / .3)) this.emit('wheel')
    }
    k.hand = !!input.grab && !push && this.still && !k.low && !this.canRing && !this.canTake
    this.teach(dt)
    this.line(dt)
    this.judge(dt)
    if (this.chase) this.sweep(dt)
    this.progress()
  }

  teach(dt) {
    const h = this.her, k = this.kid
    h.t += dt
    // 走到下一段，她也跟过来
    const part = k.x > 4700 ? 4 : k.x > 3600 ? 3 : k.x > 2700 ? 2 : k.x > 1120 ? 1 : 0
    if (!this.bell && part > this.part) { this.part = part; h.n = 0; h.state = 'write'; h.t = 0; this.pose = 'stand' }
    const walk = (to, v) => { const was = h.x; h.x = near(h.x, to, v * dt); h.walking = h.x !== was; h.stride += Math.abs(h.x - was) }
    h.walking = false
    if (['write', 'tell', 'look', 'back'].includes(h.state)) {
      if (h.state === 'write') {
        // 走廊上，她总在离孩子最近的那扇窗里
        const post = this.part ? map.posts[this.part] : k.x < 720 ? 520 : 930
        walk(post + Math.sin(h.written * .5) * (this.part ? 60 : 25), 420)
        const was = Math.floor(h.written / .26)
        h.written += dt
        if (Math.floor(h.written / .26) !== was) this.emit('scratch', { x: h.x })
      }
      if (h.t >= this.length(h.state)) {
        h.state = { write: 'tell', tell: 'look', look: 'back', back: 'write' }[h.state]
        h.t = 0
        if (h.state === 'tell' && this.rhythm.poses) { this.pose = this.rhythm.poses[h.n % this.rhythm.poses.length]; this.emit('pose', { pose: this.pose }) }
        if (h.state === 'back') { h.n++; this.pose = 'stand' }
        this.emit(h.state, { x: h.x })
      }
    } else if (h.state === 'startled' && h.t > 3) { h.state = 'watch'; h.t = 0; this.emit('look', { x: h.x }) }
    else if (h.state === 'watch') walk(Math.max(h.x, Math.min(map.stand, k.x - 40)), 110)
    else if (h.state === 'count') {
      walk(map.stand, 150)
      const said = h.t > 3.4 ? 3 : h.t > 1.9 ? 2 : h.t > .5 ? 1 : 0
      if (said > this.count) { this.count = said; this.emit('count', { n: said }) }
      if (h.t > 5) { h.state = 'give'; h.t = 0; this.emit('give') }
    } else if (h.state === 'end' && this.dark >= h.x + 40) { h.state = 'gone'; h.t = 0; this.emit('erased') }
    // 门要等她被擦掉以后才开
    else if (h.state === 'gone' && !this.open && h.t > .5) { this.open = true; this.emit('gate') }
    else if (h.state === 'end' && Math.floor(h.t / .3) !== Math.floor((h.t - dt) / .3)) { h.written += .3; this.emit('scratch', { x: h.x }) }
  }

  sweep(dt) {
    if (this.her.state === 'end') { this.dark = near(this.dark, Math.min(this.her.x + 40, this.kid.x - 6), 320 * dt); if (this.dark >= this.kid.x - 6) this.lose('dark') }
    else if (this.open) this.chaseBy(dt)
  }

  /** 放学的队伍：走一段，停一下 */
  line(dt) {
    if (!this.bell || this.chase) return
    const r = this.row, h = this.her
    r.t += dt
    if (['count', 'give'].includes(h.state)) { r.v = near(r.v, 0, 400 * dt); this.pose = 'stand'; return }
    if (!r.stop && r.t > MARCH.go) { r.stop = true; r.t = 0; this.pose = MARCH.poses[r.n % 3]; this.emit('halt', { pose: this.pose }) }
    else if (r.stop && r.t > MARCH.stop) { r.stop = false; r.t = 0; r.n++; this.pose = 'stand'; this.emit('march') }
    r.v = near(r.v, r.stop ? 0 : MARCH.speed, 500 * dt)
    r.x += r.v * dt
  }

  judge(dt) {
    const h = this.her, k = this.kid, zone = this.zone
    let odd = 0
    if (this.watching && zone === 'empty' && this.behind) odd = Math.abs(this.cart.v) > 5 ? 2.4 : 0
    else if (this.watching && zone && !this.hidden) {
      const speed = Math.max(Math.abs(k.vx), k.ground && !k.climb ? 0 : 160)
      const stir = speed > 14 ? speed > 130 ? 3.2 : speed > 70 ? 2.4 : 1.5 : 0
      if (zone === 'still') odd = stir
      // 空教室里没有别的孩子，站着不动也显眼
      else if (zone === 'empty') odd = Math.max(stir, 1.7)
      else if (zone === 'pose') odd = Math.max(stir, this.stance !== this.pose ? 1.6 : 0)
      else {
        const r = this.row
        if (!this.inRow) odd = k.x < this.tail ? 1 : stir
        else if (r.stop) odd = r.t < MARCH.tell ? 0 : Math.max(stir * .7, this.stance !== this.pose && r.x - k.x > 70 ? 1.4 : 0)
        // 队伍刚走到身边或者刚起步时，给一点反应时间
        else if (r.t > .8 && r.x - k.x > 130) odd = Math.abs(k.vx - r.v) > 45 || !k.ground ? 1.3 : 0
      }
    }
    h.doubt = odd ? Math.min(1.1, h.doubt + odd * dt) : Math.max(0, h.doubt - .7 * dt)
    if (h.doubt >= 1) this.lose('seen')
  }

  progress() {
    const k = this.kid, h = this.her
    if (this.bell && !this.chase && k.x >= map.exit && ['watch', 'startled'].includes(h.state)) { h.state = 'count'; h.t = 0; h.doubt = 0 }
    checkpoints.forEach((c, i) => {
      if (i > this.at && k.x >= c.x && !!c.bell === this.bell && !!c.chase === this.chase && k.ground) { this.at = i; this.emit('save') }
    })
    if (k.x > map.end) { this.done = true; this.emit('done') }
  }
}
