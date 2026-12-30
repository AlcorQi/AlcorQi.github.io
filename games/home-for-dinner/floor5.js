// 顶楼「家」。没有人追你。她抬头问：「你是谁家的孩子？」怎么回答，看你做了什么。
import { Roamer } from './roam.js'

export const DEEP = 280
export const WALLS = [0, 440, 1500, 2180]
const DOORS = [{ z: 0, w: 52 }, { z: 150, w: 58 }, { z: 150, w: 58 }]
const solid = (look, x0, x1, z0, z1, t, b = 0) => ({ look, x0, x1, z0, z1, b, t })
export const map = {
  solids: [
    ...DOORS.flatMap((d, i) => [solid('wall', WALLS[i] - 8, WALLS[i] + 8, -DEEP, d.z - d.w, 270), solid('wall', WALLS[i] - 8, WALLS[i] + 8, d.z + d.w, DEEP, 270)]),
    solid('wall', WALLS[3] - 8, WALLS[3] + 8, -DEEP, DEEP, 270),
    solid('shoes', 110, 330, -DEEP, -226, 88), solid('step', 338, 388, -276, -230, 44),
    solid('stove', 480, 760, -DEEP, -214, 150),
    solid('table', 840, 1100, -95, 95, 150, 140),
    ...[[848, -87], [1092, -87], [848, 87], [1092, 87]].map(([x, z]) => solid('leg', x - 6, x + 6, z - 6, z + 6, 140)),
    solid('her', 920, 1020, -214, -112, 150),
    solid('his', 726, 806, -38, 38, 78), solid('hisback', 716, 726, -38, 38, 160),
    solid('stool', 944, 996, 124, 176, 126),
    solid('fridge', 1180, 1276, -DEEP, -204, 250), solid('side', 1310, 1470, -DEEP, -234, 100),
    solid('desk', 1680, 1900, -DEEP, -212, 108), solid('chair', 1766, 1820, -192, -146, 56),
    solid('bed', 1960, 2168, -DEEP, -146, 58), solid('toys', 2060, 2150, 184, 250, 44),
    solid('bucket', 1552, 1596, 216, 260, 62),
  ],
  hook: { x: 218, z: -250 }, // 要踩上鞋柜才够得到
  bucket: { x: 1574, z: 206 },
  seat: { x: 766, z: 0 }, // 他的座位，要爬上去
  stool: { x: 970, z: 196 },
  shards: [{ x: -80, y: 0, z: 0 }, { x: 1050, y: 0, z: -55 }, { x: 1870, y: 108, z: -240 }],
  heart: { x: 970, z: 0 }, // 黑暗往这里收
  start: -380,
}
export const ITEMS = ['key', 'umbrella', 'watch', 'bowl']
const PLACE = { key: 0, umbrella: 1, watch: 2, bowl: 3 }
export const RING = { from: 1500, to: 330, secs: 320, out: 1.3 }
export const VISIT = 5.6
export const checkpoints = [{ x: map.start, z: 20 }, ...Array.from({ length: 16 }, () => ({ x: 560, z: 150 }))] // 1 往后：放好了哪几样
export const LINES = [
  { her: 1, text: '「你是谁家的孩子？」' },
  { text: '「给你留的。」' }, { text: '「小满。」　「到。」' }, { text: '「今天 不喝了。」' }, { her: 1, text: '「慢点吃。」' },
  { her: 1, text: '「不管谁家的。」' }, { her: 1, text: '「先吃饭。」' },
  { her: 1, text: '「小满。」' }, { her: 1, text: '「回来啦。」' }, { her: 1, text: '「饭还热着。」' },
  { text: '「来吃饭的。」' }, { her: 1, text: '「那 先吃饭。」' }, { her: 1, text: '「多吃点。」' }, { text: '「嗯。」' },
]
export const notes = [
  { x: 218, h: 208, text: '钥匙 挂这儿' }, { x: 380, h: 170, text: '他到家了吗' },
  { x: 620, h: 220, text: '煤气 关了' }, { x: 1132, h: 304, text: '六点十分 他该到家了' }, { x: 1390, h: 170, text: '他爱吃的：都做了' },
  { x: 1600, h: 150, text: '伞 放桶里' }, { x: 2060, h: 186, text: '他长大了 不用接' },
]
/** 结局的时间表：swap 是镜头转过去、认出他是个大人的那一刻 */
export const END = { 1: { swap: 13, done: 23 }, 2: { swap: 19, done: 29 } }
const SAY = {
  1: [[1.2, 5], [3.4, 6], [16.4, 12], [19, 13]],
  2: [[1.2, 7], [3.6, 8], [7, 9], [13.6, 0], [22.4, 10], [25, 11]],
}

export class Home extends Roamer {
  constructor(at = 0) {
    super(checkpoints[at] ?? checkpoints[0])
    this.floor = 5
    this.at = checkpoints[at] ? at : 0
    this.chase = false; this.dark = -Infinity; this.doubt = 0
    this.placed = ITEMS.map((_, i) => this.at > 0 && !!(this.at - 1 >> i & 1))
    this.asked = this.at > 0 ? 9 : 0 // 她问完了没有
    this.umbrella = !this.placed[1]; this.watch = !this.placed[2]
    this.shards = map.shards.map((_, i) => this.placed[3] || !i && this.at > 0)
    this.fade = this.at ? this.count * .14 : 0 // 黑暗收了多少，0 到 1
    this.visit = null; this.wave = []
    this.candy = this.placed[0] ? 'there' : null
    this.out = 0; this.veil = 0; this.sitting = 0
    this.ending = null
  }
  get solids() { return map.solids }
  wide(x) { return x < -8 ? 118 : DEEP }
  get west() { return map.start - 30 }
  get count() { return this.placed.filter(Boolean).length }
  get full() { return this.count === 4 }
  get ring() { return RING.from + (RING.to - RING.from) * this.fade }
  get talking() { return this.asked > 0 && this.asked < 4.4 }
  /** 该看的时候停一停：她问话，或者有人来 */
  get watching() { return this.talking || !!this.visit && this.visit.t < 4.2 }
  get found() { return this.shards.filter(Boolean).length }
  say(n) { this.emit('line', { n }) }

  // —— 能做什么 ——
  close(p, r) { const k = this.kid; return k.ground && !this.ending && this.asked >= 4.4 && Math.hypot(k.x - p.x, k.z - p.z) < r }
  get canHang() { return !this.placed[0] && this.kid.y < -80 && this.close(map.hook, 62) }
  get nearHook() { return !this.placed[0] && this.kid.y >= -80 && this.close(map.hook, 150) }
  get canStand() { return !this.placed[1] && this.close(map.bucket, 62) }
  get canLay() { return !this.placed[2] && this.kid.y < -70 && this.close(map.seat, 40) }
  get nearSeat() { return !this.placed[2] && this.kid.y >= -70 && this.close(map.seat, 92) }
  get canMend() { return !this.placed[3] && this.found === 3 && this.close(map.stool, 84) }
  get canSit() { return !this.canMend && !this.visit && this.close(map.stool, 84) }
  get canSweet() { return this.candy === 'there' && !(this.visit?.who === 'key') && this.close({ x: 286, z: -226 }, 60) }
  put(what) {
    const i = PLACE[what]
    this.placed[i] = true
    if (what === 'umbrella') this.umbrella = false
    if (what === 'watch') { this.watch = false; const k = this.kid; k.climb = { t: 0, x0: k.x, z0: k.z, y0: k.y, x1: k.x + 6, z1: 104, y1: 0 } } // 从椅子上下来
    if (what === 'key') this.candy = 'there'
    this.visit = { who: what, t: 0 }
    this.fade = Math.max(0, this.fade - .1) // 她想起一点，黑暗就退一点
    this.at = 1 + this.placed.reduce((n, v, j) => n + (v ? 1 << j : 0), 0)
    this.emit('placed', { what, n: this.count }); this.emit('save')
  }
  act() {
    if (this.canHang) this.put('key')
    else if (this.canStand) this.put('umbrella')
    else if (this.canLay) this.put('watch')
    else if (this.canMend) this.put('bowl')
    else if (this.canSweet) { this.candy = 'mine'; this.emit('candy') }
  }

  step(dt, input) {
    if (this.lost || this.done) return
    this.clock += dt
    if (this.ending) return this.close2(dt)
    const still = this.watching || this.veil > .5, grab = input.grab && !this.held.grab, jump = input.jump && !this.held.jump && !still
    this.held = { jump: !!input.jump, grab: !!input.grab }
    if (grab && !still) this.act()
    const k = this.kid
    // 坐下要按住，免得误按
    this.sitting = this.canSit && input.grab && this.sitting >= 0 ? this.sitting + dt / .9 : this.canSit && input.grab ? -1 : 0
    if (grab && !this.canSit) this.sitting = -1
    if (this.sitting >= 1) return this.sit()
    this.move(dt, still ? { x: 0, z: 0 } : input, jump)
    map.shards.forEach((s, i) => { if (!this.shards[i] && Math.hypot(k.x - s.x, k.z - s.z) < (i ? 34 : 62) && Math.abs(k.y + s.y) < 40) { this.shards[i] = true; this.emit('shard', { n: this.found }) } })
    if (!this.asked && k.x > 545) { this.asked = .01; this.say(0); this.at = 1; this.emit('save') }
    else if (this.asked && this.asked < 9) this.asked += dt
    if (this.visit && (this.visit.t += dt) > VISIT) this.visit = null
    if (this.visit && this.visit.t > 1.4 && this.visit.t - dt <= 1.4) this.say(1 + PLACE[this.visit.who])
    // 黑暗慢慢收拢；有人来的时候停一停
    if (this.asked >= 4.4 && !this.visit) this.fade = Math.min(1, this.fade + dt / RING.secs)
    this.lead(dt)
  }
  /** 走进黑暗里不会怎样，只会被一声喊带回来 */
  lead(dt) {
    const k = this.kid, d = Math.hypot(k.x - map.heart.x, k.z - map.heart.z)
    this.out = this.asked >= 4.4 && d > this.ring + 46 && !this.visit ? this.out + dt : 0
    if (this.out > RING.out) { this.back = .9; this.out = 0; this.emit('lead') }
    if (this.back > 0) { const was = this.back; this.back -= dt; if (was > .45 && this.back <= .45) Object.assign(k, { x: 900, z: 210, y: 0, vx: 0, vy: 0, vz: 0, climb: null, ground: true, low: false }) }
    this.veil = Math.max(0, Math.min(1, this.out / RING.out), this.back > 0 ? Math.min(1, this.back / .45) : 0)
  }
  sit() {
    Object.assign(this.kid, { x: 970, z: 146, y: -126, vx: 0, vy: 0, vz: 0, climb: null, ground: true, low: false, sit: true, face: -Math.PI / 2 })
    this.visit = null; this.veil = 0
    this.ending = { n: this.full ? 2 : 1, t: 0 }
    this.emit('sitdown', { n: this.ending.n })
  }
  /** 结局：她说几句话，然后镜头转过去 */
  close2(dt) {
    const e = this.ending, was = e.t, past = t => was < t && e.t >= t
    e.t += dt
    for (const [t, n] of SAY[e.n]) if (past(t)) this.say(n)
    if (e.n === 2 && past(2.4)) this.emit('ticking')
    if (past(END[e.n].swap - 4.6)) this.emit('tune')
    if (past(END[e.n].swap)) this.emit('grown')
    this.veil = Math.max(0, 1 - Math.abs(e.t - END[e.n].swap) / .55)
    if (e.t >= END[e.n].done) { this.done = true; this.emit('done') }
  }
  get real() { return !!this.ending && this.ending.t >= END[this.ending.n].swap }
}
