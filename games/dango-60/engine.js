// 规则：不碰画面，node 里也能跑。整盘是“活”的：一处在消、在掉，别处照样能换。
// 格子编号 i = 行 * C + 列，行从上往下。
import { C, R, N, PUFF, HOT, SHIFT, TIME, MAX_EXTRA, POINT, COMBO, GRADE, BOIL, WIND, CLOCK, PETS, petNeed, petScore, lvBonus } from './data.js'

export const seeded = s => () => { s |= 0; s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296 }
export const row = i => i / C | 0, col = i => i % C
const SWAP = .13, CLEAR = .24, G = 58, VMAX = 19
export const near = i => { const r = row(i), c = col(i), o = []; if (r) o.push(i - C); if (r < R - 1) o.push(i + C); if (c) o.push(i - 1); if (c < C - 1) o.push(i + 1); return o }
export const beside = (i, j) => Math.abs(row(i) - row(j)) + Math.abs(col(i) - col(j)) === 1

export class Board {
  /** stage：闯关的那一关；不给就是限时 */
  constructor({ rng = Math.random, stage = null, items = [], pet = null, lv = 1, plain = false } = {}) {
    Object.assign(this, { rng, stage, pet, plain, kinds: stage?.kinds ?? 6 }); this.items = new Set(items)
    this.g = Array(N).fill(null); this.frost = new Int8Array(N); this.id = 0; this.events = []; this.later = []; this.swaps = []
    this.t = 0; this.phase = 'ready'; this.wait = 1.5; this.max = this.time = stage ? Infinity : TIME + (this.items.has('late') ? 5 : 0); this.extra = 0; this.steps = stage?.steps ?? Infinity; this.used = 0
    this.score = 0; this.combo = 0; this.best = 0; this.comboT = 0; this.stars = 0; this.boil = 0; this.last = -9; this.idle = 0; this.cold = 0; this.dirty = true; this.recent = new Map(); this.endT = 0
    this.pins = stage ? 0 : plain ? 1 : 1 + (this.items.has('pin') ? 1 : 0); this.charge = 0; this.need = pet ? petNeed(pet.id, pet.lv) : 0
    this.bonus = plain ? 1 : 1 + lvBonus(lv) + (pet ? petScore(pet.id, pet.lv) : 0); this.easy = this.items.has('easy') ? 1.5 : 1
    this.count = { clear: 0, boil: 0, wind: 0, puff: 0, hot: 0, shift: 0, clock: 0, k: Array(6).fill(0), frost: 0, shell: 0, perfect: 0 }; this.clocks = 0
    this.fill(); this.total = { frost: this.frost.reduce((a, b) => a + b, 0), shell: this.g.reduce((a, p) => a + (p.shell ? 1 : 0), 0) }
    if (this.items.has('gift')) { this.dress(PUFF); this.dress(HOT) }
  }
  emit(type, o = {}) { this.events.push({ type, ...o }) }
  drain() { const e = this.events; this.events = []; return e }
  int(n) { return Math.floor(this.rng() * n) }
  pick(a) { return a[this.int(a.length)] }
  make(k = this.int(this.kinds)) { return { id: ++this.id, k, s: 0, clock: false, wind: 0, shell: 0, lock: false, dy: 0, v: 0, st: 0, t: 0, T: 0, ox: 0, oy: 0, land: 0 } }
  after(t, fn) { this.later.push({ t, fn }) }

  // —— 开局 ——
  fill() {
    const m = this.stage?.map
    do {
      for (let i = 0; i < N; i++) {
        let k; do k = this.int(this.kinds); while ((col(i) > 1 && this.g[i - 1]?.k === k && this.g[i - 2]?.k === k) || (row(i) > 1 && this.g[i - C]?.k === k && this.g[i - 2 * C]?.k === k))
        const p = this.g[i] = this.make(k), ch = m?.[i]; this.frost[i] = ch === '1' ? 1 : ch === '2' ? 2 : 0
        if (ch === 'o' || ch === 'O') { p.k = -2; p.shell = ch === 'o' ? 1 : 2 } if (ch === 'x') p.lock = true
      }
    } while (!this.moves().length)
  }
  /** 挑一个普通团子变成特殊的 */
  dress(s, i = this.plainOne()) { const p = this.g[i]; if (!p) return -1; p.s = s; p.dir = this.way(); if (s === SHIFT) p.k = -1; this.dirty = true; this.emit('make', { i, s, k: p.k }); return i }
  way() { return this.rng() < .5 ? 'h' : 'v' }
  plainOne() { const a = []; this.g.forEach((p, i) => { if (p && p.st === 0 && p.k >= 0 && !p.s && !p.lock && !p.clock && !p.wind) a.push(i) }); return a.length ? this.pick(a) : -1 }

  // —— 每帧 ——
  tick(dt) {
    this.t += dt
    if (this.phase === 'ready') { this.wait -= dt; if (this.wait <= 0) { this.phase = 'play'; this.last = this.t; this.emit('go') } else return }
    if (this.phase === 'over') return
    const play = this.phase === 'play'
    if (play) {
      if (this.cold > 0) this.cold = Math.max(0, this.cold - dt); else if (!this.stage) this.time = Math.max(0, this.time - dt)
      this.idle += dt; if (this.comboT > 0 && (this.comboT -= dt) <= 0) { this.combo = 0; this.stars = 0; this.emit('drop') }
      if (this.boil > 0 && (this.boil -= dt) <= 0) this.cool()
    }
    for (const p of this.g) if (p?.wind > 0 && p.st !== 2) { p.wind -= dt; if (p.wind <= 0) { p.wind = 0; this.emit('windout', { id: p.id }) } }
    for (const l of this.later) l.t -= dt
    const due = this.later.filter(l => l.t <= 0); if (due.length) { this.later = this.later.filter(l => l.t > 0); for (const l of due) l.fn() }
    for (const s of this.swaps) { s.t -= dt; for (const p of s.list) p.t = Math.max(0, s.t) }
    const done = this.swaps.filter(s => s.t <= 0); if (done.length) { this.swaps = this.swaps.filter(s => s.t > 0); for (const s of done) { for (const p of s.list) if (p.st === 1) { p.st = 0; p.ox = p.oy = 0 } s.done?.() } this.dirty = true }
    for (let i = 0; i < N; i++) { const p = this.g[i]; if (p?.land > 0) p.land = Math.max(0, p.land - dt * 5); if (p?.st === 2 && (p.t -= dt) <= 0) this.g[i] = null }
    this.fall(dt)
    if (this.dirty) { this.dirty = false; this.match() }
    for (const [k, t] of this.recent) if (this.t - t > .6) this.recent.delete(k)
    if (this.want && (this.want.t -= dt) > 0) { const { i, j } = this.want; if (this.ok(i) && this.ok(j)) { this.want = null; this.swap(i, j) } } else this.want = null
    this.finish(dt)
  }
  fall(dt) {
    for (let c = 0; c < C; c++) {
      for (let r = R - 1; r >= 0; r--) {
        const i = r * C + c; if (this.g[i]) continue
        let q = r - 1; while (q >= 0 && !this.g[q * C + c]) q--
        const under = r < R - 1 ? this.g[i + C] : null, base = under?.st === 0 ? under : null
        if (q >= 0) { const p = this.g[q * C + c]; if (p.st !== 0) break; this.g[q * C + c] = null; this.g[i] = p; p.dy += r - q }
        else { const p = this.g[i] = this.spawn(); p.dy = Math.max(r + 1, base?.dy ?? 0); p.v = base?.dy ? base.v : 0 }
      }
      for (let r = R - 1; r >= 0; r--) {
        const p = this.g[r * C + c]; if (!p || p.st !== 0 || p.dy <= 0) continue
        p.v = Math.min(VMAX, p.v + G * dt); p.dy -= p.v * dt; const u = r < R - 1 ? this.g[(r + 1) * C + c] : null
        if (u?.st === 0 && u.dy > 0 && p.dy < u.dy) { p.dy = u.dy; p.v = Math.min(p.v, u.v) }
        if (p.dy <= 0) { p.dy = 0; p.land = Math.min(1, p.v / 12); p.v = 0; this.dirty = true; if (!this.landed || this.t - this.landed > .05) { this.landed = this.t; this.emit('land') } }
      }
    }
  }
  spawn() {
    const p = this.make(); if (this.phase !== 'play' || this.stage) return p
    if (this.items.has('clock') && this.clocks < 12 && this.rng() < CLOCK.chance) { p.clock = true; this.clocks++ }
    else if (this.rng() < WIND.chance && !this.g.some(q => q?.wind > 0)) { p.wind = WIND.life; this.emit('windin', { id: p.id }) }
    return p
  }

  // —— 找相连的 ——
  kind(i) { const p = this.g[i]; return p && p.st === 0 && p.dy === 0 && p.k >= 0 ? p.k : -9 }
  /** 所有成片的：[{cells, line, bend}] */
  groups(at = i => this.kind(i)) {
    const run = Array(N).fill(null), runs = []
    const scan = (from, step, n) => { let s = 0; for (let j = 1; j <= n; j++) if (j === n || at(from + j * step) !== at(from + s * step) || at(from + s * step) < 0) { if (j - s > 2 && at(from + s * step) >= 0) runs.push({ step, cells: Array.from({ length: j - s }, (_, q) => from + (s + q) * step) }); s = j } }
    for (let r = 0; r < R; r++) scan(r * C, 1, C); for (let c = 0; c < C; c++) scan(c, C, R)
    const out = []
    for (const q of runs) {
      const hit = [...new Set(q.cells.map(i => run[i]).filter(Boolean))], me = hit[0] ?? { cells: new Set(), line: 0, h: false, v: false }; if (!hit.length) out.push(me)
      for (const o of hit.slice(1)) { for (const i of o.cells) { me.cells.add(i); run[i] = me } me.line = Math.max(me.line, o.line); me.h ||= o.h; me.v ||= o.v; out.splice(out.indexOf(o), 1) }
      for (const i of q.cells) { me.cells.add(i); run[i] = me } me.line = Math.max(me.line, q.cells.length); if (q.step === 1) me.h = true; else me.v = true
    }
    return out.map(g => ({ cells: [...g.cells], line: g.line, bend: g.h && g.v, dir: g.h ? 'h' : 'v' }))
  }
  match() {
    for (const { cells, line, bend, dir } of this.groups()) {
      const mine = cells.some(i => this.recent.has(this.g[i].id)), s = line > 4 ? SHIFT : bend ? PUFF : line > 3 ? HOT : 0, k = this.g[cells[0]].k
      let at = -1; if (s) { const free = cells.filter(i => !this.g[i].s && !this.g[i].lock && !this.g[i].wind && !this.g[i].clock); at = free.find(i => this.recent.has(this.g[i].id)) ?? free[free.length >> 1] ?? -1 }
      this.hit(mine, cells[cells.length >> 1])
      const broke = new Set(); let n = 0
      for (const i of cells) { if (i !== at) n += this.kill(i, 0, at); for (const j of near(i)) { const q = this.g[j]; if (q && q.st === 0 && (q.shell || q.lock) && !cells.includes(j)) broke.add(j) } }
      for (const j of broke) this.kill(j, .05)
      if (at >= 0) { this.tally(this.g[at], at); this.g[at].s = s; this.g[at].dir = dir; if (s === SHIFT) this.g[at].k = -1; this.count[['', 'puff', 'hot', 'shift'][s]]++; this.emit('make', { i: at, s, k }); n++ }
      this.gain(n * (s === SHIFT ? 2.2 : s === PUFF ? 1.9 : s === HOT ? 1.5 : 1), cells[cells.length >> 1], k); this.emit('match', { cells, k, n: cells.length, mine })
    }
  }

  // —— 消掉一个 ——
  tally(p, i) { this.count.clear++; if (p.k >= 0) this.count.k[p.k]++; if (this.frost[i]) { this.frost[i]--; this.count.frost++; this.emit('frost', { i }) } }
  kill(i, delay = 0, to = -1) {
    const p = this.g[i]; if (!p || p.st === 2) return 0
    if (p.shell) { p.shell--; this.emit('crack', { i, left: p.shell }); if (p.shell) return 0; this.count.shell++ }
    else if (p.lock) { p.lock = false; this.emit('loose', { i }); if (to < 0 && delay) return 0 }
    p.st = 2; p.T = CLEAR; p.t = CLEAR + delay; p.ox = p.oy = 0; p.to = to; this.tally(p, i)
    if (this.pet && this.phase === 'play' && (this.charge += 1) >= this.need) { this.charge = 0; this.after(.25, () => this.cast()) }
    this.emit('pop', { i, k: p.k, delay, to })
    if (p.clock) { this.count.clock++; this.after(delay, () => this.addTime(CLOCK.add, i)) }
    if (p.wind > 0) { this.count.wind++; this.after(delay + .1, () => this.gust()) }
    if (p.s) { const { s, dir } = p; this.after(delay + .07, () => this.blast(s, i, undefined, dir)) }
    return 1
  }
  gain(n, i, k) { const v = Math.round(n * POINT * (1 + Math.min(COMBO.max, Math.max(0, this.combo - 1)) * COMBO.each) * (this.boil > 0 ? BOIL.times : 1) * this.bonus / 10) * 10; if (v <= 0) return; this.score += v; this.emit('gain', { v, i, k }) }
  addTime(s, i) { if (this.phase !== 'play' || this.stage) return; s = Math.min(s, MAX_EXTRA - this.extra); if (s <= 0) return; this.extra += s; this.time += s; this.max = Math.max(this.max, this.time); this.emit('time', { s, i }) }

  // —— 特殊团子 ——
  sweep(cells, from, k, slow = 0) { let n = 0; for (const i of cells) n += this.kill(i, slow ? .06 + col(i) * slow : Math.hypot(row(i) - row(from), col(i) - col(from)) * .035); if (n) this.gain(n * 1.2, from, k); return n }
  /** 以 i 为中心、往四面各 q 格的方块 */
  ring(i, q) { return [...Array(N).keys()].filter(j => Math.abs(row(j) - row(i)) <= q && Math.abs(col(j) - col(i)) <= q) }
  /** 一整行或一整列；q 是往两边再宽几排 */
  line(i, dir, q = 0) { return [...Array(N).keys()].filter(j => Math.abs(dir === 'h' ? row(j) - row(i) : col(j) - col(i)) <= q) }
  blast(s, i, k, dir = 'h') {
    if (s === PUFF) { this.emit('puff', { i, q: 1 }); this.sweep(this.ring(i, 1), i) }
    else if (s === HOT) { this.emit('hot', { i, dir, q: 0 }); this.sweep(this.line(i, dir), i) }
    else { const have = [...new Set(this.g.filter(p => p && p.st !== 2 && p.k >= 0).map(p => p.k))]; if (!have.length) return; k ??= this.pick(have); const cells = []; this.g.forEach((p, j) => { if (p && p.st !== 2 && p.k === k) cells.push(j) }); this.emit('shift', { i, k, cells }); this.sweep(cells, i, k) }
  }
  gust() { this.emit('wind'); const cells = []; for (let i = (R - WIND.rows) * C; i < N; i++) cells.push(i); this.sweep(cells, N - 4, undefined, .06) }
  /** 擀面杖 */
  roll() {
    if (this.pins < 1 || !['play', 'last'].includes(this.phase)) return false
    this.pins--; this.emit('roll'); const cells = []; for (let i = 2 * C; i < 5 * C; i++) cells.push(i); if (this.phase === 'play') this.hit(true, 24); this.sweep(cells, 3 * C, undefined, .075); return true
  }
  /** 帮厨放本事 */
  cast() {
    if (this.phase !== 'play') return; const { skill } = PETS[this.pet.id]; this.emit('cast', { skill })
    if (skill === 'row') { const r = this.int(R); this.emit('claw', { r }); this.sweep([...Array(C).keys()].map(q => r * C + q), r * C) }
    else if (skill === 'time') this.addTime(1.5, 24)
    else if (skill === 'dye') { const k = this.int(this.kinds); for (let n = 0; n < 5; n++) { const i = this.plainOne(); if (i >= 0) { this.g[i].k = k; this.emit('dye', { i, k }) } } this.dirty = true }
    else if (skill === 'puff') { this.dress(PUFF); this.dress(PUFF) }
    else if (skill === 'hot') { this.dress(HOT); this.dress(HOT) }
    else if (skill === 'ice') { this.cold += 2.5; if (this.boil) this.boil += 2.5 }
    else if (skill === 'boil') this.boilUp()
    else if (skill === 'storm') for (let n = 0; n < 3; n++) this.after(n * .16, () => this.blast(PUFF, this.int(N)))
  }

  // —— 连击和开锅 ——
  hit(mine, i) {
    if (this.phase !== 'play') return
    this.combo++; this.best = Math.max(this.best, this.combo); this.comboT = COMBO.hold * this.easy; this.idle = 0; if (this.boil > 0) this.boil = Math.max(this.boil, Math.min(BOIL.hold * this.easy, this.boil + (mine ? 9 : .35)))
    if (!mine) return
    const gap = (this.t - this.last) / this.easy, grade = gap <= GRADE.perfect ? 2 : gap <= GRADE.cool ? 1 : 0; this.last = this.t
    if (grade === 2) this.count.perfect++
    if (this.boil > 0) { if (grade) this.emit('grade', { grade, i }); return }
    this.stars = grade ? this.stars + (grade === 2 ? 1 : .5) : Math.max(0, this.stars - 1); if (grade) this.emit('grade', { grade, i })
    if (this.stars >= BOIL.stars) this.boilUp()
  }
  boilUp() { const was = this.boil > 0; this.stars = 0; this.boil = BOIL.hold * this.easy + (was ? 0 : .6); if (!was) { this.count.boil++; this.emit('boil') } }
  cool() { this.boil = 0; this.stars = 0; this.emit('cool') }

  // —— 玩家动手 ——
  ok(i) { const p = this.g[i]; return !!p && p.st === 0 && p.dy === 0 && !p.shell && !p.lock }
  /** 换位。对方还在掉就先记着，落稳了马上换 */
  swap(i, j) {
    if (this.phase !== 'play' || this.steps < 1 || this.time <= 0 || i < 0 || j < 0 || i >= N || j >= N || !beside(i, j)) return false
    if (!this.ok(i) || !this.ok(j)) { const a = this.g[i], b = this.g[j]; if ([a, b].some(p => p?.shell || p?.lock)) { this.emit('stuck', { i: a?.shell || a?.lock ? i : j }); return false } this.want = { i, j, t: .35 }; return false }
    const a = this.g[i], b = this.g[j]
    if (a.s === SHIFT || b.s === SHIFT || (a.s && b.s)) {   // 变脸挑对象；两个特殊的碰一起，效果更大
      this.spend(); this.hit(true, j); const both = a.s === SHIFT && b.s === SHIFT
      if (both) { this.kill2(i); this.kill2(j); this.emit('shift', { i, k: -1, cells: [...Array(N).keys()] }); this.sweep([...Array(N).keys()], i) }
      else if (a.s === SHIFT || b.s === SHIFT) { const [m, o] = a.s === SHIFT ? [i, b] : [j, a], s = o.s; this.kill2(m); if (s) for (const p of this.g) if (p && p.k === o.k && p.st === 0 && !p.s && !p.lock) { p.s = s; p.dir = this.way() } this.blast(SHIFT, m, o.k) }
      else {   // 辣+辣 清十字；辣+胖 清三行三列；胖+胖 炸五乘五
        const n = (a.s === PUFF) + (b.s === PUFF); this.kill2(i); this.kill2(j); this.gain(3, j)
        if (n === 2) { this.emit('puff', { i: j, q: 2 }); this.sweep(this.ring(j, 2), j) }
        else { const q = n ? 1 : 0; for (const dir of ['h', 'v']) this.emit('hot', { i: j, dir, q }); this.sweep([...new Set([...this.line(j, 'h', q), ...this.line(j, 'v', q)])], j) }
      }
      return true
    }
    this.move(a, b, i, j, () => {
      if (a.st || b.st) return this.spend()
      if (this.runAt(i) || this.runAt(j)) { this.recent.set(a.id, this.t); this.recent.set(b.id, this.t); this.spend(); return }
      this.emit('miss', { i, j }); if (this.boil > 0) this.cool(); else this.stars = Math.max(0, this.stars - 1); this.move(b, a, i, j)
    }); this.emit('swap', { i, j }); return true
  }
  kill2(i) { const p = this.g[i]; p.s = 0; this.kill(i) }
  move(a, b, i, j, done) {
    this.g[i] = b; this.g[j] = a; const dx = col(j) - col(i), dy = row(j) - row(i)
    Object.assign(a, { st: 1, t: SWAP, T: SWAP, ox: -dx, oy: -dy }); Object.assign(b, { st: 1, t: SWAP, T: SWAP, ox: dx, oy: dy }); this.swaps.push({ t: SWAP, list: [a, b], done })
  }
  spend() { this.used++; if (this.stage) this.steps-- }
  /** 点一下变脸团子。胖团子和辣团子要消掉才起作用 */
  tap(i) {
    const p = this.g[i]; if (this.phase !== 'play' || this.steps < 1 || this.time <= 0 || !this.ok(i) || p.s !== SHIFT) return false
    this.spend(); this.hit(true, i); this.kill2(i); this.blast(SHIFT, i); return true
  }
  runAt(i, at = q => this.kind(q)) {
    const k = at(i); if (k < 0) return 0; const c = col(i), r = row(i); let h = 1, v = 1
    for (let q = c - 1; q >= 0 && at(r * C + q) === k; q--) h++; for (let q = c + 1; q < C && at(r * C + q) === k; q++) h++
    for (let q = r - 1; q >= 0 && at(q * C + c) === k; q--) v++; for (let q = r + 1; q < R && at(q * C + c) === k; q++) v++
    return h < 3 && v < 3 ? 0 : h > 4 || v > 4 ? 5 : h > 2 && v > 2 ? 4.5 : Math.max(h, v)
  }
  /** 现在能走的每一步：{i, j, n}；j 为 -1 表示点一下 */
  moves() {
    const o = [], can = q => { const p = this.g[q]; return p && p.st === 0 && !p.shell && !p.lock }
    for (let i = 0; i < N; i++) {
      if (!can(i) || this.g[i].dy > 0) continue; const s = this.g[i].s; if (s === SHIFT) o.push({ i, j: -1, n: 7 })
      for (const j of [i + 1, i + C]) { if (j >= N || (j === i + 1 && !col(j)) || !can(j) || this.g[j].dy > 0) continue; if (s && s !== SHIFT && this.g[j].s && this.g[j].s !== SHIFT) { o.push({ i, j, n: 6 }); continue } if (this.g[i].k === this.g[j].k) continue; const at = q => this.kind(q === i ? j : q === j ? i : q), n = Math.max(this.runAt(i, at), this.runAt(j, at)); if (n) o.push({ i, j, n }) }
    } return o
  }
  hint() { const m = this.moves(); return m.length ? m.reduce((a, b) => b.n > a.n ? b : a) : null }
  get calm() { return !this.later.length && !this.swaps.length && this.g.every(p => p && p.st === 0 && p.dy === 0) }
  shuffle() {
    const at = []; this.g.forEach((p, i) => { if (p && p.k >= 0 && !p.lock && !p.shell) at.push(i) })
    for (let n = 0; n < 300; n++) {
      const ps = at.map(i => this.g[i]); for (let q = ps.length - 1; q > 0; q--) { const w = this.int(q + 1);[ps[q], ps[w]] = [ps[w], ps[q]] } if (n > 200) ps.forEach(p => { if (!p.s) p.k = this.int(this.kinds) })
      const old = new Map(at.map(i => [this.g[i].id, i])); at.forEach((i, q) => { this.g[i] = ps[q] }); if (this.groups().length || !this.moves().length) continue
      at.forEach(i => { const p = this.g[i], f = old.get(p.id); Object.assign(p, { st: 1, t: .4, T: .4, ox: col(f) - col(i), oy: row(f) - row(i) }) }); this.swaps.push({ t: .4, list: at.map(i => this.g[i]) }); this.emit('shuffle'); return true
    } return false
  }

  // —— 收尾 ——
  /** 目标完成了多少：[{type, k, now, need}] */
  goals() {
    const g = this.stage?.goal; if (!g) return []; const o = []
    if (g.score) o.push({ type: 'score', now: this.score, need: g.score }); for (const k in g.k ?? {}) o.push({ type: 'k', k: +k, now: this.count.k[k], need: g.k[k] })
    if (g.frost) o.push({ type: 'frost', now: this.count.frost, need: this.total.frost }); if (g.shell) o.push({ type: 'shell', now: this.count.shell, need: this.total.shell }); for (const s in g.make ?? {}) o.push({ type: 'make', k: +s, now: this.count[['', 'puff', 'hot', 'shift'][s]], need: g.make[s] })
    return o
  }
  get won() { return !!this.stage && this.goals().every(g => g.now >= g.need) }
  finish(dt) {
    if (this.phase === 'play') {
      if (this.calm && !this.dirty) {
        if (!this.stage ? this.time <= 0 : this.won || this.steps < 1) { this.phase = 'last'; this.win = this.won; this.spare = this.win ? this.steps : 0; this.boil = 0; this.combo = 0; this.comboT = 0; this.endT = .7; this.emit('last', { win: this.win }); return }
        if (!this.moves().length) this.shuffle()
      } else if (!this.stage && this.time <= 0) { this.want = null; this.shut = true }
      return
    }
    // 关火以后：剩下的擀面杖、特殊团子一个个自动用掉
    if ((this.endT -= dt) > 0 || !this.calm) return
    if (this.stage && !this.win) return this.over()
    if (this.pins > 0) { this.roll(); this.endT = .3; return }
    const s = this.g.findIndex(p => p.s); if (s >= 0) { this.endT = .12; const p = this.g[s]; if (p.s === SHIFT) { this.kill2(s); this.blast(SHIFT, s) } else { this.kill(s); this.gain(1, s) } return }
    if (this.spare > 0) { let n = Math.min(3, this.spare); while (n--) { this.spare--; this.dress(this.rng() < .6 ? PUFF : HOT) } this.endT = .3; return }
    this.over()
  }
  over() { this.phase = 'over'; this.emit('over') }
}
