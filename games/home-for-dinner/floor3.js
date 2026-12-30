// 三楼「酒席」。他们不看也不听，只顾着吃喝：手边碰到什么就抓什么。手里有东西，就不抓你。
import { Walker, near } from './body.js'
// 三楼是立体的：x 往前走，y 是高低，z 是左右。z 只能在过道宽度里走。
export const WIDE = 86

const TOP = -470
const hang = (x, amp, more) => ({ a: x - amp, b: x + amp, ...more })
export const map = {
  top: TOP,
  solids: [
    { look: 'ground', x: -300, y: 0, w: 8360, h: 200 },
    { look: 'ground', x: 8250, y: 0, w: 750, h: 200 },
    { look: 'ground', x: 9420, y: 0, w: 1300, h: 200 },
    { look: 'wall', x: -100, y: TOP, w: 60, h: 470 },
    { look: 'board', x: 4960, y: -150, w: 860, h: 14 },
    { look: 'crates', x: 5000, y: -136, w: 60, h: 136 },
    { look: 'crates', x: 5762, y: -136, w: 50, h: 136 },
    { look: 'bottles', x: 5048, y: -196, w: 44, h: 46 },
    { look: 'bowls', x: 5686, y: -190, w: 46, h: 40 },
    { look: 'board', x: 6010, y: -150, w: 350, h: 14 },
    { look: 'crates', x: 6018, y: -136, w: 60, h: 136 },
    { look: 'crates', x: 7650, y: -50, w: 64, h: 50 },
    { look: 'panel', x: 7830, y: TOP, w: 110, h: 470 - 32 },
    { look: 'crates', x: 8560, y: -215, w: 90, h: 215 },
    { look: 'trolley', x: 8820, y: -78, w: 90, h: 78 },
    { look: 'wall', x: 10200, y: TOP, w: 60, h: 470 },
  ],
  gate: { look: 'gate', x: 7460, y: TOP, w: 18, h: 470 },
  // 桌子：左、右。底下可以走
  tables: [[540, 690], [1000, 1420], [1680, 2060], [2340, 2700], [2900, 3270], [6560, 7360]],
  // stay：一直垂着；sober：这桌不喝酒，干杯时也不抬手
  hands: [
    hang(610, 34, { stay: true, sober: true }),
    hang(1130, 42, { wait: 1.2 }), hang(1272, 40, { wait: 0 }),
    hang(1488, 30, { stay: true }), hang(1558, 34, { stay: true }), hang(1630, 34, { stay: true }),
    hang(1800, 40, { wait: 1.6 }), hang(1925, 36, { wait: .2 }),
    hang(2126, 30, { stay: true }), hang(2206, 36, { stay: true }), hang(2290, 34, { stay: true }),
    hang(2470, 42, { wait: .9 }), hang(2610, 38, { wait: 2.4 }),
    hang(3000, 38, { stay: true, sober: true }), hang(3180, 38, { stay: true, sober: true }),
    hang(5852, 34, { stay: true, sober: true }), hang(5915, 34, { stay: true, sober: true }), hang(5976, 32, { stay: true, sober: true }),
    hang(6650, 42, { wait: 1 }), hang(6776, 40, { wait: 0 }), hang(6990, 32, { stay: true }), hang(7235, 34, { stay: true }),
  ],
  steamers: [330, 2800, 6470],
  vents: [{ x: 4900, w: 100, top: -270 }, { x: 8480, w: 110, top: -330 }, { x: 9205, w: 130, top: -250 }],
  wheel: { a: 5130, b: 5660, v: -45 },
  dishes: [0, 177, 354],
  chop: [5110, 6360],
  still: 6210, // 第二张桌上不动的那盘鱼
  // 挨桌敬酒的人：在过道里来回走，小桌底下他够不着
  host: [3440, 4700],
  small: [[3520, 3650], [3920, 4050], [4320, 4450]],
  man: 7100, // 他脚边没有手伸下来
  cloth: 7350,
  darkFrom: 6650,
  darkStop: 9650,
  end: 9920,
}
export const checkpoints = [
  { x: 90, y: 0 },
  { x: 900, y: 0 },
  { x: 1705, y: 0 },
  { x: 2760, y: 0 },
  { x: 3330, y: 0 },
  { x: 4790, y: 0 },
  { x: 6160, y: -150 },
  { x: 6435, y: 0 },
  { x: 7380, y: 0, chase: true },
  { x: 8350, y: 0, chase: true },
]
export const STAGE = { hall: 0, tables: 1, second: 2, buns: 3, host: 4, steam: 5, fish: 6, main: 7, run: 8, kitchen: 9 }
export const TOAST = { eat: 3.4, fill: 1.5, cheers: 2.6 }
export const DROP = { up: 2.3, tell: .8, down: 1.7 }
export const CHOP = { rest: 1, aim: .8, lock: .36, strike: .28, lift: .5 }
export const EAT = 5
export const HOST = { speed: 88, drink: 1.5, reach: 46 }
export const LINES = ['「这是谁家的孩子？」', '「叫人呀。」', '「来，给他也满上。」', '「他还小。」', '「我替他喝。」', '「跟你妈说，先吃，别等我。」']

export const notes = [
  { x: 210, y: -150, text: '他说 七点回来', tilt: -.05 },
  { x: 800, y: -140, text: '少喝点', tilt: .05 },
  { x: 850, y: -192, text: '胃药 带了', tilt: -.04 },
  { x: 2805, y: -210, text: '他说 八点回来', tilt: .04 },
  { x: 3780, y: -150, text: '叫人 大伯 二姑', tilt: -.04 },
  { x: 4190, y: -140, text: '还有谁', tilt: .06 },
  { x: 6425, y: -180, text: '他说 九点回来', tilt: -.05 },
  { x: 7560, y: -150, text: '菜 热了一遍', tilt: .05 },
  { x: 8370, y: -140, text: '热了两遍', tilt: -.06 },
  { x: 9560, y: -150, text: '热了三遍', tilt: .04 },
  { x: 9660, y: -112, text: '你先吃', tilt: -.03 },
]

export class Banquet extends Walker {
  constructor(at = 0) {
    const c = checkpoints[at] ?? checkpoints[0]
    super(map, c)
    this.floor = 3
    this.at = checkpoints[at] ? at : 0
    this.umbrella = true
    Object.assign(this.kid, { z: 0, vz: 0 })
    this.chase = this.open = !!c.chase
    this.dark = this.at === STAGE.run ? map.darkFrom : c.chase ? c.x - 430 : -Infinity
    this.toast = { state: 'eat', t: 0, n: 0 }
    this.hands = map.hands.map((h, i) => ({ ...h, i, x: (h.a + h.b) / 2, z: i % 2 ? 26 : -26, state: h.stay ? 'down' : 'up', t: h.stay ? 1 : h.wait }))
    // 第一只手前面本来就放着一个馒头，让人先看它抓
    this.buns = this.at ? [] : [{ x: 545, y: 0, z: 0, vx: 0, vy: 0, set: true }]
    this.kid.carry = false
    this.host = { x: map.host[1] - 60, z: 0, dir: -1, state: 'walk', t: 0, stride: 0 }
    this.chop = { state: 'rest', t: 0, x: 0, z: 0, ate: false }
    this.man = { state: this.chase ? 'left' : 'drink', t: 0, line: -1 }
    this.cup = 0
    this.doubt = 0
    this.caught = null
  }
  get solids() { return this.open ? map.solids : [...map.solids, map.gate] }
  get canPick() { const k = this.kid; return k.ground && !k.carry && k.y > -20 && map.steamers.some(x => Math.abs(k.x - x) < 46) }
  get canPull() { return this.man.state === 'drink' && this.kid.ground && this.kid.x > map.cloth - 62 }
  get canTug() { return this.man.state === 'offer' && this.man.t > .6 && this.kid.ground && this.kid.x > map.man - 150 }
  get cheers() { return this.toast.state === 'cheers' }
  get onTable() { const k = this.kid; return k.y <= -140 && k.x > map.chop[0] - 160 && k.x < map.chop[1] }
  dish(i) { const { a, b, v } = map.wheel, w = b - a; return a + (((map.dishes[i] + v * this.clock) % w) + w) % w }
  /** 躲在菜后面，筷子夹走的就是菜 */
  get behind() { const x = this.kid.x; return this.kid.ground && (Math.abs(x - map.still) < 36 || map.dishes.some((_, i) => Math.abs(x - this.dish(i)) < 36)) }

  act() {
    const k = this.kid
    if (this.canPull) {
      this.man = { state: 'hush', t: 0, line: -1 }
      this.buns = []; k.carry = false
      this.emit('crash')
    } else if (this.canTug) {
      this.man = { state: 'left', t: 0, line: 5 }
      this.chase = this.open = true
      this.dark = map.darkFrom - 250
      this.at = STAGE.run
      this.emit('line', { n: 5 }); this.emit('watch'); this.emit('gate'); this.emit('save')
    } else if (k.carry) {
      k.carry = false
      this.buns.push({ x: k.x + k.dir * 8, z: k.z, y: k.y - 30, vx: k.dir * 175 + k.vx * .3, vy: -190 })
      if (this.buns.length > 4) this.buns.shift()
      this.emit('throw')
    } else if (this.canPick) { k.carry = true; this.emit('pick') }
  }

  step(dt, input) {
    if (this.lost || this.done) return
    this.clock += dt
    const k = this.kid
    this.move(dt, input)
    this.aside(dt, input)
    this.steam(dt, input)
    const { a, b, v } = map.wheel
    if (k.ground && !k.climb && Math.abs(k.y + 150) < 2 && k.x > a && k.x < b && !this.blocked(this.box(k.x + v * dt, k.y - .01))) k.x += v * dt
    this.drinking(dt)
    this.falling(dt)
    this.reaching(dt)
    this.toasting(dt)
    this.sticks(dt)
    this.scene(dt)
    if (this.chase && !this.lost) this.chaseBy(dt)
    this.progress()
  }

  /** 往左右走 */
  aside(dt, input) {
    const k = this.kid, z = Math.abs(input.z ?? 0) > .15 && !k.climb && !k.slide ? Math.sign(input.z) : 0
    const top = k.low ? 50 : input.run ? 150 : 100
    k.vz = near(k.vz, z * top, 900 * dt)
    const to = Math.max(-WIDE, Math.min(WIDE, k.z + k.vz * dt))
    if (to === k.z) k.vz = 0
    if (k.ground && Math.abs(k.vx) < 12 && Math.abs(k.vz) > 12) {
      k.stride += Math.abs(k.vz) * dt
      if ((this.gait += dt) > (k.low ? .52 : .36)) { this.gait = 0; k.low ? this.emit('soft') : this.emit('foot', { what: 'step' }) }
    }
    k.z = to
  }

  /** 蒸汽会把撑开的伞托起来 */
  steam(dt, input) {
    const k = this.kid
    const s = this.umbrella && !k.ground && !k.climb && input.jump && k.vy > -230 && map.vents.find(s => Math.abs(k.x - s.x) < s.w / 2 && k.y > s.top)
    if (s) { k.vy = near(k.vy, -215, 1900 * dt); k.float = true }
    if (s && !k.lift) this.emit('lift')
    k.lift = !!s
  }

  /** 满上，干，再接着吃 */
  drinking(dt) {
    const g = this.toast
    if (this.man.state !== 'drink') return
    if ((g.t += dt) < TOAST[g.state]) return
    g.t = 0
    g.state = { eat: 'fill', fill: 'cheers', cheers: 'eat' }[g.state]
    if (g.state === 'cheers') g.n++
    this.emit(g.state === 'eat' ? 'sit' : g.state)
  }

  falling(dt) {
    for (const o of this.buns) if (!o.set) {
      o.vy += 1150 * dt; o.y += o.vy * dt
      const x = o.x + o.vx * dt
      if (this.solids.some(s => x > s.x && x < s.x + s.w && o.y - 6 > s.y && o.y - 12 < s.y + s.h)) o.vx = 0; else o.x = x
      const s = this.solids.find(s => o.x > s.x && o.x < s.x + s.w && o.y > s.y && o.y < s.y + 30)
      if (s) { o.y = s.y; o.set = true; this.emit('plop') }
    }
    this.buns = this.buns.filter(o => o.y < 150)
  }

  reaching(dt) {
    const k = this.kid
    this.doubt = 0
    if (this.man.state !== 'drink') { for (const h of this.hands) { h.state = 'toast'; h.t = 0 } return }
    for (const h of this.hands) {
      h.t += dt
      const up = this.cheers && !h.sober
      if (up && h.state !== 'toast') { h.state = 'toast'; h.t = 0 }
      if (h.state === 'toast' && !up) { h.state = h.stay ? 'tell' : 'up'; h.t = 0 }
      if (h.state === 'eat' && h.t > EAT) { h.state = h.stay ? 'tell' : 'up'; h.t = 0 }
      else if (h.state === 'up' && h.t > DROP.up) { h.state = 'tell'; h.t = 0; this.emit('rustle', { x: h.x }) }
      else if (h.state === 'tell' && h.t > (h.stay ? .5 : DROP.tell)) { h.state = 'down'; h.t = 0 }
      else if (h.state === 'down' && !h.stay && h.t > DROP.down) { h.state = 'up'; h.t = 0 }
      const mid = (h.a + h.b) / 2, amp = (h.b - h.a) / 2
      const food = h.state === 'down' && this.buns.filter(o => o.set && o.y > -20 && o.x > h.a - 75 && o.x < h.b + 75 && (this.at || this.clock > 0 && (o.x !== 545 || k.x > 330))).sort((p, q) => Math.abs(p.x - h.x) - Math.abs(q.x - h.x))[0]
      h.x = near(h.x, food ? food.x : mid + Math.sin(this.clock * 1.9 + h.i * 1.7) * amp, (food ? 240 : 130) * dt)
      // 手也会往左右摸，绕不开
      if (h.state === 'down') h.z = near(h.z, food ? food.z : k.y > -60 && Math.abs(k.x - h.x) < 150 ? k.z : (h.i % 2 ? 30 : -30) * Math.sin(this.clock * 1.3 + h.i), (food ? 240 : 170) * dt)
      if (h.state !== 'down' || h.t < .12) continue
      if (food && Math.abs(food.x - h.x) < 5 && Math.abs(food.z - h.z) < 8) { this.buns.splice(this.buns.indexOf(food), 1); this.feed(h); continue }
      const far = Math.max(Math.abs(k.x - h.x), Math.abs(k.z - h.z) - 16)
      if (k.y < -60) continue
      this.doubt = Math.max(this.doubt, .9 - far / 130)
      if (far < 22) {
        // 手里拿着吃的，就先拿吃的
        if (k.carry) { k.carry = false; this.feed(h) } else { this.caught = h; this.lose('grab') }
      }
    }
  }
  get sheltered() { const x = this.kid.x; return map.small.some(([a, b]) => x > a - 4 && x < b + 4) }
  /** 敬酒的人：走到头喝一杯再回来，喝的时候手是忙的 */
  toasting(dt) {
    const h = this.host, k = this.kid
    h.t += dt
    if (this.man.state !== 'drink') return
    if (h.state === 'eat') { if (h.t > EAT) { h.state = 'walk'; h.t = 0 } return }
    if (this.cheers) { h.state = 'drink'; h.t = Math.max(0, HOST.drink - .4); return }
    if (h.state === 'drink') { if (h.t > HOST.drink) { h.state = 'walk'; h.t = 0; if (h.x <= map.host[0] || h.x >= map.host[1]) h.dir = h.x <= map.host[0] ? 1 : -1 } return }
    h.x += h.dir * HOST.speed * dt; h.stride += HOST.speed * dt
    if (Math.floor(h.stride / 62) !== Math.floor((h.stride - HOST.speed * dt) / 62)) this.emit('tread', { x: h.x })
    if (h.x <= map.host[0] || h.x >= map.host[1]) { h.x = Math.max(map.host[0], Math.min(map.host[1], h.x)); h.state = 'drink'; h.t = 0; this.emit('sip', { x: h.x }) }
    const at = h.x + h.dir * HOST.reach, food = this.buns.find(o => o.set && Math.abs(o.x - at) < 40)
    if (food) { this.buns.splice(this.buns.indexOf(food), 1); this.feed(h); return }
    if (k.x < map.host[0] - 90 || k.x > map.host[1] + 60 || k.y < -90 || this.sheltered) return
    h.z = near(h.z, k.z, 120 * dt)
    const far = Math.min(Math.abs(k.x - at), Math.abs(k.x - h.x) + 6)
    this.doubt = Math.max(this.doubt, .9 - far / 190)
    if (far < 28) { if (k.carry) { k.carry = false; this.feed(h) } else { this.caught = h; this.lose('grab') } }
  }
  feed(h) { h.state = 'eat'; h.t = 0; this.emit('eat', { x: h.x }) }

  /** 桌上的筷子：影子跟着你，停住就要落下来 */
  sticks(dt) {
    const s = this.chop, k = this.kid, live = this.onTable && k.x > map.chop[0] && this.man.state === 'drink' && !this.cheers
    s.t += dt
    if (s.state === 'rest') { if (live && s.t > CHOP.rest) { s.state = 'aim'; s.t = 0; s.x = k.x; s.z = k.z; this.emit('aim') } }
    else if (s.state === 'aim') {
      if (!live) { s.state = 'rest'; s.t = 0; return }
      if (s.t < CHOP.aim) { s.x = near(s.x, k.x, 420 * dt); s.z = near(s.z, k.z, 420 * dt) }
      else if (s.t > CHOP.aim + CHOP.lock) {
        s.state = 'strike'; s.t = 0
        s.ate = this.behind && Math.abs(k.x - s.x) < 60
        this.emit('chop', { x: s.x })
        if (!s.ate && Math.abs(k.x - s.x) < 25 && Math.abs(k.z - s.z) < 25 && k.y > -230) { this.caught = s; this.lose('chop') }
      }
    } else if (s.state === 'strike' && s.t > CHOP.strike) { s.state = 'lift'; s.t = 0 }
    else if (s.state === 'lift' && s.t > CHOP.lift) { s.state = 'rest'; s.t = 0 }
    if (s.state === 'aim') this.doubt = Math.max(this.doubt, .45)
  }

  /** 主桌：打翻桌布以后 */
  scene(dt) {
    const m = this.man, say = n => { if (m.line < n) { m.line = n; this.emit('line', { n }) } }
    m.t += dt
    if (m.state === 'hush' && m.t > 1.7) { m.state = 'ask'; m.t = 0 }
    else if (m.state === 'ask') {
      say(Math.min(2, Math.floor(m.t / 1.8)))
      this.cup = Math.min(1, m.t / 5)
      this.doubt = .3 + this.cup * .6
      if (m.t > 5.6) { m.state = 'block'; m.t = 0; this.emit('block') }
    } else if (m.state === 'block') {
      say(m.t > 1.7 ? 4 : 3)
      if (m.t > 3.6) { m.state = 'offer'; m.t = 0; this.emit('offer') }
    } else if (m.state === 'left' && this.dark > map.man + 30) { m.state = 'gone'; m.t = 0; this.emit('erased') }
  }

  progress() {
    const k = this.kid
    checkpoints.forEach((c, i) => {
      if (i > this.at && k.x >= c.x && !!c.chase === this.chase && k.ground && (c.y ? k.y < -140 : k.y > -20)) { this.at = i; this.emit('save') }
    })
    if (k.x > map.end) { this.done = true; this.emit('done') }
  }
}
