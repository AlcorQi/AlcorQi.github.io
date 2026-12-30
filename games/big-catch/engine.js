// 规则：不碰画面，node 里也能跑。坐标 x 向右、y 向下，单位和 900 高的画面对应。
import { FISH, COMMON, SPECIAL, GOLDEN, GUNS, FIRE, SHOT, BOUNCE, SPLASH, LASER, ICE, SKILLS, SHED, BEAT, START, REFILL, SEAS, STARS, TASKS } from './data.js'

const TAU = Math.PI * 2
export const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v))

/** 一条游动路线：三次曲线，按路程取点，两头外面顺着直线延伸 */
export class Path {
  constructor(...p) {
    this.p = p; this.tab = [0]
    let l = 0, q = p[0]
    for (let i = 1; i <= 32; i++) { const r = this.bez(i / 32); l += Math.hypot(r[0] - q[0], r[1] - q[1]); this.tab.push(l); q = r }
    this.len = l
  }
  bez(t) { const [a, b, c, d] = this.p, u = 1 - t, A = u * u * u, B = 3 * u * u * t, C = 3 * u * t * t, D = t * t * t; return [A * a[0] + B * b[0] + C * c[0] + D * d[0], A * a[1] + B * b[1] + C * c[1] + D * d[1]] }
  dir(t) { const [a, b, c, d] = this.p, u = 1 - t, f = i => 3 * u * u * (b[i] - a[i]) + 6 * u * t * (c[i] - b[i]) + 3 * t * t * (d[i] - c[i]); return Math.atan2(f(1), f(0)) }
  at(s) {
    const over = s < 0 ? s : s > this.len ? s - this.len : 0; s = clamp(s, 0, this.len)
    let i = 1; while (i < 32 && this.tab[i] < s) i++
    const t = (i - 1 + (s - this.tab[i - 1]) / (this.tab[i] - this.tab[i - 1] || 1)) / 32, a = this.dir(t), [x, y] = this.bez(t)
    return [x + Math.cos(a) * over, y + Math.sin(a) * over, a]
  }
}

export const fresh = () => ({ coins: START, guns: 1, gun: 0, book: {}, task: 0, done: 0, energy: 0, skill: 0, total: 0, bosses: 0, best: 0 })
/** 存档可能是旧的、坏的，逐项收拾好 */
export function tidy(s) {
  const d = fresh(), n = (v, a, lo = 0, hi = 1e12) => Number.isFinite(v) ? clamp(Math.floor(v), lo, hi) : a
  if (!s || typeof s !== 'object') return d
  const guns = n(s.guns, 1, 1, GUNS.length), book = {}
  for (const k in FISH) if (Number.isFinite(s.book?.[k]) && s.book[k] > 0) book[k] = Math.floor(s.book[k])
  return { coins: n(s.coins, d.coins), guns, gun: n(s.gun, 0, 0, guns - 1), book, task: n(s.task, 0), done: n(s.done, 0), energy: Number.isFinite(s.energy) ? clamp(s.energy) : 0, skill: n(s.skill, 0, 0, SKILLS.length - 1), total: n(s.total, 0), bosses: n(s.bosses, 0), best: n(s.best, 0) }
}

export class Game {
  constructor({ w = 1600, h = 900, rng = Math.random, save } = {}) {
    this.w = w; this.h = h; this.rng = rng; Object.assign(this, tidy(save))
    this.t = 0; this.fish = []; this.bullets = []; this.events = []; this.id = 0
    this.mode = 'calm'; this.left = BEAT.calm; this.round = 0; this.sea = 0
    this.cool = 0; this.aim = [w / 2, h / 3]; this.angle = -Math.PI / 2; this.freeze = 0; this.beam = 0; this.ink = 0; this.next = .2; this.refill = 0; this.queue = []; this.spent = 0; this.won = 0; this.from = {}
    for (let i = 0; i < 5; i++) this.spawn(true)
  }
  get save() { const { coins, guns, gun, book, task, done, energy, skill, total, bosses, best } = this; return { coins, guns, gun, book, task, done, energy, skill, total, bosses, best } }
  get muzzle() { return [this.w / 2, this.h - 46] }
  get power() { return GUNS[this.gun] }
  get boss() { return this.fish.find(f => f.boss) }
  emit(type, o = {}) { this.events.push({ type, ...o }) }
  drain() { const e = this.events; this.events = []; return e }
  rand(a, b) { return a + (b - a) * this.rng() }
  int(a, b) { return Math.floor(this.rand(a, b + 1)) }
  resize(w, h) { this.w = w; this.h = h }

  // —— 放鱼 ——
  weight(k) { const f = FISH[k], d = f.rank - (this.guns - 1) * .98; return (this.mission.k === k ? 2.5 : 1) * f.base * (Math.exp(-d * d / (d > 0 ? 1.7 : 7)) + (f.rank < 1.2 ? .26 : .1)) }   // 最后一项保底：再大的鱼，第一门炮时也偶尔会来
  pick(pool = COMMON, weigh = k => this.weight(k)) {
    let sum = 0; const w = pool.map(k => sum += weigh(k)), r = this.rng() * sum
    return pool[w.findIndex(v => v >= r)] ?? pool[0]
  }
  add(k, path, o = {}) {
    const K = FISH[k], gold = o.gold ?? (!K.special && !K.boss && !o.plain && this.rng() < GOLDEN.chance)
    const f = { id: ++this.id, k, path, s: 0, lag: 0, off: 0, v: K.v, hp: K.hp, max: K.hp, value: K.value * (gold ? GOLDEN.times : 1), gold, len: K.len, fat: K.fat, x: -999, y: -999, a: 0, phase: this.rng() * TAU, wob: this.rng() * TAU, flash: 0, puff: 0, age: 0, seen: false, ...o }
    this.place(f); this.fish.push(f); return f
  }
  /** 一条横穿画面的路：从左或右进，偶尔从上面进，避开炮台 */
  route(size, straight = false) {
    const { w, h } = this, m = size * .6 + 50, top = 70 + size * .1, low = h - 190, y = () => this.rand(top, low)
    if (!straight && this.rng() < .16) {
      const x = this.rand(w * .15, w * .85), side = this.rng() < .5 ? -m : w + m
      return new Path([x, -m], [x + this.rand(-160, 160), h * .45], [w / 2 + (side - w / 2) * .5, this.rand(h * .4, low)], [side, y()])
    }
    const l = this.rng() < .5, a = l ? -m : w + m, b = w - a, k = straight ? 0 : 1, y0 = y(), y1 = straight ? y0 : y()
    return new Path([a, y0], [a + (b - a) * .33, y0 + (y1 - y0) * .33 + k * this.rand(-210, 210)], [a + (b - a) * .67, y0 + (y1 - y0) * .67 + k * this.rand(-210, 210)], [b, y1])
  }
  spawn(early) {
    const special = !early && this.rng() < .1 && !this.fish.some(f => FISH[f.k].special), k = special ? this.pick(SPECIAL, () => 1) : this.pick(), K = FISH[k]
    if (K.len > 280 && this.fish.filter(f => f.len > 280).length > 3) return
    const [lo, hi] = K.group ?? [1, 1], n = this.int(lo, hi), path = this.route(K.len), start = early ? path.len * this.rand(.25, .7) : 0, wide = Math.sqrt(n) * K.len * .42
    for (let i = 0; i < n; i++) this.add(k, path, { s: start, lag: n > 1 ? this.rand(0, wide * 2.2) : 0, off: n > 1 ? this.rand(-wide, wide) : 0, plain: early })
  }
  /** 鱼潮的队形：每条鱼在队里的前后（lag）和左右（off） */
  formation(i) {
    const small = this.pick(COMMON.filter(k => FISH[k].group[1] >= 4 && FISH[k].len < 125)), top = Math.min(6.5, this.guns - 1), big = this.pick(COMMON.filter(k => FISH[k].rank <= top + 1.3 && FISH[k].rank >= top - 1.2)), S = FISH[small], B = FISH[big]
    const { w, h } = this, mid = h * .42, v = 128, l = i % 2 === 0
    const line = (y, left) => { const a = left ? -120 : w + 120; return new Path([a, y], [a + (w / 2 - a) * .66, y], [a + (w / 2 - a) * 1.34, y], [w - a, y]) }
    const put = (k, p, lag, off) => this.add(k, p, { lag, off, v, s: 0, tide: true, plain: this.rng() < .5 })
    const gap = Math.max(58, S.len * .78)
    if (i % 5 === 0) { const p = line(mid, l), R = Math.min(h * .33, B.len * .4 + 120), n = Math.floor(TAU * R / gap); put(big, p, R, 0); for (let j = 0; j < n; j++) put(small, p, R + Math.cos(j / n * TAU) * R, Math.sin(j / n * TAU) * R) }                         // 一圈围着一条大的
    else if (i % 5 === 1) { const p = line(mid, l); put(big, p, 0, 0); for (let j = 1; j < 9; j++) for (const s of [-1, 1]) put(small, p, B.len * .4 + j * gap * .8, s * j * Math.min(gap * .7, h * .042)) }                                        // 箭头
    else if (i % 5 === 2) { for (const [y, s] of [[h * .16, l], [h * .66, !l]]) { const p = line(y, s); for (let j = 0; j < 15; j++) put(small, p, j * gap, Math.sin(j * .7) * 44) } const p = line(mid, l); for (let j = 0; j < 2; j++) put(big, p, 200 + j * (B.len + 110), 0) } // 上下两条浪，中间过大鱼
    else if (i % 5 === 3) { const p = line(mid, l), r = Math.min(17, h * .0185), n = clamp(Math.round(104 * r / gap), 14, 28); for (let j = 0; j < n; j++) { const a = j / n * TAU; put(small, p, 300 - 17 * Math.sin(a) ** 3 * r, -(13 * Math.cos(a) - 5 * Math.cos(2 * a) - 2 * Math.cos(3 * a) - Math.cos(4 * a)) * r * (l ? 1 : -1)) } put(big, p, 300, 0) } // 一颗心
    else { const p = line(mid, l); for (let j = 0; j < 22; j++) { const a = j * .62, r = 60 + j * Math.min(12, h * .0125); put(small, p, 320 + Math.cos(a) * r, Math.sin(a) * r) } put(big, p, 320, 0) }                                                    // 螺旋
  }
  bossIn() {
    const cost = GUNS[this.guns - 1].cost, hp = cost * 118, side = this.rng() < .5 ? -1 : 1, { w, h } = this
    this.add('kraken', null, { boss: true, hp, max: hp, value: Math.round(hp * 1.0), chunk: 9, open: 0, cycle: 0, inked: 0, x: w / 2 + side * (w / 2 + 380), y: h * .4, side, a: side > 0 ? Math.PI : 0 })
  }

  // —— 每帧 ——
  tick(dt) {
    this.t += dt
    this.cool = Math.max(0, this.cool - dt); this.freeze = Math.max(0, this.freeze - dt); this.ink = Math.max(0, this.ink - dt)
    if (this.coins < REFILL.below) { this.refill += dt; if (this.refill >= REFILL.every) { this.refill = 0; this.coins++ } }
    this.rhythm(dt)
    for (const f of this.fish) this.swim(f, dt)
    this.fly(dt)
    if (this.beam > 0) this.burn(dt)
    this.fish = this.fish.filter(f => !f.gone)
  }
  rhythm(dt) {
    if (!this.freeze || this.mode === 'boss') this.left -= dt
    if (this.mode === 'calm' || this.mode === 'boss') {
      this.next -= this.freeze ? 0 : dt
      if (this.next <= 0) { this.next = this.rand(.55, 1.25) * (this.mode === 'boss' ? 2.4 : this.fish.length < 16 ? .5 : 1); if (this.fish.length < 44) this.spawn() }
    }
    if (this.mode === 'tide') { this.next -= this.freeze ? 0 : dt; if (this.next <= 0 && this.left > 7) { this.next = 5.6; this.formation(this.wave++) } }
    if (this.mode === 'boss' && !this.boss) { this.mode = 'calm'; this.left = BEAT.calm }
    if (this.left > 0) return
    if (this.mode === 'calm') {
      this.round++; this.mode = this.round % 2 ? 'warn' : 'alarm'; this.left = BEAT.warn; this.emit(this.mode, { sea: (this.sea + 1) % SEAS.length })
      if (this.mode === 'warn') for (const f of this.fish) f.flee = true
    } else if (this.mode === 'warn') { this.sea = (this.sea + 1) % SEAS.length; this.mode = 'tide'; this.left = BEAT.tide; this.next = .3; this.wave = this.int(0, 4); for (const f of this.fish) f.gone = true; this.emit('tide', { sea: this.sea }) }
    else if (this.mode === 'alarm') { this.mode = 'boss'; this.left = BEAT.boss; this.next = 2; this.bossIn(); this.emit('boss') }
    else if (this.mode === 'boss') { const b = this.boss; if (b && !b.leave) { b.leave = true; this.emit('bossout') } this.left = 0 }
    else { this.mode = 'calm'; this.left = BEAT.calm; this.next = .5; this.emit('calm') }
  }
  place(f) {
    if (!f.path) return
    const [x, y, a] = f.path.at(f.s - f.lag), o = f.off + (f.tide ? 0 : Math.sin(this.t * 1.1 + f.wob) * f.len * .07)
    f.x = x - Math.sin(a) * o; f.y = y + Math.cos(a) * o; f.a = a
  }
  swim(f, dt) {
    f.age += dt; f.flash = Math.max(0, f.flash - dt * 6); f.puff = Math.max(0, f.puff - dt * .7)
    if (f.boss) return this.lurk(f, dt)
    if (this.freeze) return
    const hurt = 1 - f.hp / f.max, k = 1 - .5 * hurt
    f.s += (f.flee ? Math.max(620, f.v * 5) : f.v * k) * dt; f.phase += dt * (3.2 + f.v * .055) * (f.flee ? 1.8 : 1 - .35 * hurt); this.place(f)
    const m = f.len * .55, inside = f.x > -m && f.x < this.w + m && f.y > -m && f.y < this.h + m
    if (inside) f.seen = true
    if (f.s - f.lag > f.path.len + f.len * .7) f.gone = true
  }
  lurk(f, dt) {
    const { w, h } = this, slow = this.freeze ? .25 : 1; f.phase += dt * 1.5 * slow; f.cycle += dt * slow
    const c = f.cycle % 9, open = c > 4.4; if (open !== !!f.wide) { f.wide = open; if (f.age > 2 && !f.leave) this.emit(open ? 'open' : 'close') }
    f.open += ((open ? 1 : 0) - f.open) * (1 - Math.exp(-dt * 3))
    const tx = f.leave ? w / 2 + f.side * (w / 2 + 520) : w / 2 + Math.sin(f.age * .21 + f.side) * w * .24, ty = f.leave ? h * .3 : h * .4 + Math.sin(f.age * .37) * h * .1
    const d = Math.hypot(tx - f.x, ty - f.y), v = Math.min(d * .8, f.leave ? 330 : 190) * slow; if (d > 1) { f.x += (tx - f.x) / d * v * dt; f.y += (ty - f.y) / d * v * dt }
    f.a += dt * .13 * slow; f.seen = true
    if (f.leave && Math.abs(f.x - w / 2) > w / 2 + 420) f.gone = true
  }

  // —— 开炮 ——
  point(x, y) { this.aim = [x, y]; const [mx, my] = this.muzzle; this.angle = clamp(Math.atan2(Math.min(-6, this.aim[1] - my), this.aim[0] - mx), -Math.PI + .1, -.1) }
  /** 返回是否真的打出去了 */
  shoot() {
    if (this.cool > 0 || this.beam > 0) return false
    while (this.coins < this.power.cost && this.gun > 0) { this.gun--; this.emit('gun', { down: true }) }
    if (this.coins < this.power.cost) { this.cool = .4; this.emit('empty'); return false }
    this.cool = FIRE; const g = this.power, [mx, my] = this.muzzle, a = this.angle; this.coins -= g.cost; this.spent += g.cost
    this.bullets.push({ x: mx + Math.cos(a) * 78, y: my + Math.sin(a) * 78, a, n: BOUNCE, gun: this.gun, age: 0 }); this.emit('shot', { a, gun: this.gun }); return true
  }
  /** 点到鱼身上了吗（椭圆），pad 往外放宽 */
  touch(f, x, y, pad = 0) {
    if (f.boss) return Math.hypot(x - f.x, y - f.y) < f.len * (.3 + .1 * f.open) + pad
    const c = Math.cos(f.a), s = Math.sin(f.a), dx = x - f.x, dy = y - f.y, l = f.len * .47 + pad, b = f.len * f.fat * .5 * (1 + f.puff * .35) + pad
    return ((dx * c + dy * s) / l) ** 2 + ((dy * c - dx * s) / b) ** 2 < 1
  }
  fly(dt) {
    for (const b of this.bullets) for (let i = 0; i < 2 && !b.dead; i++) {
      b.x += Math.cos(b.a) * SHOT * dt / 2; b.y += Math.sin(b.a) * SHOT * dt / 2; b.age += dt / 2
      if (b.x < 0 || b.x > this.w) { if (b.n-- > 0) { b.a = Math.PI - b.a; b.x = clamp(b.x, 0, this.w); this.emit('bounce', b) } else b.dead = true }
      else if (b.y < 0 || b.y > this.h) { if (b.n-- > 0) { b.a = -b.a; b.y = clamp(b.y, 0, this.h); this.emit('bounce', b) } else b.dead = true }
      const f = this.fish.find(f => !f.gone && this.touch(f, b.x, b.y, 9)); if (f) { b.dead = true; this.net(b.x, b.y, f, b.gun) }
    }
    this.bullets = this.bullets.filter(b => !b.dead)
  }
  net(x, y, main, gun) {
    const g = GUNS[gun], caught = []; this.emit('net', { x, y, r: g.net, gun }); this.charge(1 / LASER.shots)
    for (const f of [...this.fish]) if (!f.gone && (f === main || this.touch(f, x, y, g.net * .82))) this.hurt(f, f === main ? g.cost : g.cost * SPLASH, caught)
    this.settle(caught, x, y)
  }
  charge(v) { if (this.beam > 0) return; this.energy = Math.min(1, this.energy + v); if (this.energy > .9999) { this.energy = 1; if (!this.ready) { this.ready = true; this.emit('ready') } } }
  hurt(f, d, caught, flash = 1) {
    if (f.gone) return
    if (f.boss) { if (f.leave || f.age < 1) return; d *= f.wide ? 1.35 : .7 } else if (this.freeze > 0) d *= ICE.more
    f.hp -= d; f.flash = Math.max(f.flash, flash); f.puff = 1
    if (f.boss) {
      while (f.chunk > 0 && f.hp <= f.max * f.chunk / 10) { f.chunk--; const v = Math.round(f.max * .065); this.earn(v, 'boss'); this.emit('chunk', { x: f.x, y: f.y, value: v }) }
      const third = f.hp < f.max * .33 ? 2 : f.hp < f.max * .66 ? 1 : 0; if (third > f.inked && f.hp > 0) { f.inked = third; this.ink = 4.5; this.emit('ink', { x: f.x, y: f.y }) }
    }
    if (!f.boss && f.max >= SHED.hp && f.hp > 0) { let sum = 0; while ((f.shed ?? 0) < 3 && f.hp <= f.max * (3 - (f.shed ?? 0)) / 4) { f.shed = (f.shed ?? 0) + 1; f.full ??= f.value; const v = Math.round(f.full * SHED.part); f.value -= v; sum += v } if (sum) { this.earn(sum, 'shed'); this.emit('shed', { x: f.x, y: f.y, value: sum }) } }
    if (f.hp <= 1e-6) { f.gone = true; caught.push(f) }
  }
  /** 结算一网：条数越多，加成越高；特殊的鱼接着生效 */
  settle(caught, x, y, chain = 0, by = 'net') {
    if (!caught.length) return
    const n = caught.length, bonus = n > 2 ? 1 + Math.min(.5, (n - 2) * .05) : 1; let sum = 0
    for (const f of caught) {
      const v = Math.max(1, Math.round(f.value * bonus)); sum += v; this.earn(v, by); this.total++; this.count(f.k); this.emit('catch', { fish: f, value: v, x: f.x, y: f.y })
      this.progress('any'); this.progress('fish', 1, f.k); if (f.gold) this.progress('golden'); if (f.boss) { this.bosses++; this.progress('boss'); this.mode = 'calm'; this.left = BEAT.calm; this.next = 1.5 }
    }
    this.best = Math.max(this.best, n)
    if (n > 2) { this.emit('multi', { n, value: sum, x, y }); this.progress('multi', n) }
    for (const f of caught) { const s = FISH[f.k].special; if (s) { this.progress('special'); this[{ bomb: 'blast', bolt: 'shock', freeze: 'chill', bounty: 'spill', charge: 'boost' }[s]](f, chain) } }
  }
  earn(v, by = 'gift') { this.coins += v; this.won += v; this.from[by] = (this.from[by] ?? 0) + v }
  count(k) {
    const n = this.book[k] = (this.book[k] ?? 0) + 1; if (FISH[k].boss) return
    const s = STARS.findIndex(q => q[0] === n); if (s >= 0) { const v = FISH[k].value * STARS[s][1]; this.earn(v); this.emit('star', { k, star: s + 1, value: v }) }
  }
  // —— 特殊的鱼：威力跟着现在用的炮走 ——
  blast(f, chain) {
    this.emit('bomb', { x: f.x, y: f.y, r: 340 }); if (chain > 2) return
    const c = []; for (const g of [...this.fish]) if (!g.gone && Math.hypot(g.x - f.x, g.y - f.y) < 340 + g.len * .2) this.hurt(g, 4 + this.power.cost * 3, c); this.settle(c, f.x, f.y, chain + 1, 'special')
  }
  shock(f, chain) {
    const c = [], hit = new Set(), line = [[f.x, f.y]]; let p = f
    for (let i = 0; i < 9 && chain < 3; i++) {
      let best, d = 520; for (const g of this.fish) { if (g.gone || hit.has(g) || !g.seen) continue; const q = Math.hypot(g.x - p.x, g.y - p.y); if (q < d) { d = q; best = g } }
      if (!best) break; hit.add(best); line.push([best.x, best.y]); this.hurt(best, 4 + this.power.cost * 3.5, c); p = best
    }
    this.emit('bolt', { line }); this.settle(c, p.x, p.y, chain + 1, 'special')
  }
  spill(f) { const value = 20 + this.power.cost * 12; this.earn(value, 'special'); this.emit('spill', { x: f.x, y: f.y, value }) }
  boost(f) { this.charge(.5); this.emit('boost', { x: f.x, y: f.y }) }
  chill(f) { this.freeze = Math.max(this.freeze, 5); this.emit('freeze', { x: f.x, y: f.y }) }

  // —— 技能：激光、全场冰冻，共用一格能量 ——
  swapSkill() { this.skill = (this.skill + 1) % SKILLS.length; return this.skill }
  cast() { return this.skill ? this.ice() : this.laser() }
  ice() {
    if (this.energy < 1 || this.beam > 0) return false
    this.energy = 0; this.ready = false; this.freeze = Math.max(this.freeze, ICE.time); this.emit('freeze', { x: this.w / 2, y: this.h / 2, all: true }); this.progress('laser'); return true
  }
  laser() {
    if (this.energy < 1 || this.beam > 0) return false
    this.energy = 0; this.ready = false; this.beam = LASER.time; this.beamed = []; this.emit('laser'); this.progress('laser'); return true
  }
  burn(dt) {
    const step = Math.min(dt, this.beam), [mx, my] = this.muzzle, c = Math.cos(this.angle), s = Math.sin(this.angle); this.beam = Math.max(0, this.beam - dt); const caught = []
    for (const f of [...this.fish]) {
      const dx = f.x - mx, dy = f.y - my, k = dx * c + dy * s, d = Math.abs(dy * c - dx * s), a = f.a - this.angle
      const half = f.boss ? f.len * .3 : f.len * .5 * Math.hypot(Math.sin(a), Math.cos(a) * f.fat)
      if (k > 0 && d < LASER.wide + half * .8) this.hurt(f, this.power.cost * LASER.hit * step / LASER.time, caught, .3)
    }
    if (caught.length) { this.beamed.push(...caught); this.settle(caught, caught[0].x, caught[0].y, 0, 'laser') }
  }

  // —— 炮台 ——
  /** 换到第 i 档；没解锁就试着买 */
  choose(i) {
    if (i < 0 || i >= GUNS.length || i > this.guns) return false
    if (i === this.guns) { if (this.coins < GUNS[i].unlock) { this.emit('poor', { need: GUNS[i].unlock - this.coins }); return false } this.coins -= GUNS[i].unlock; this.guns++; this.emit('unlock', { gun: i }); this.gun = i; this.progress('gun'); return true }
    this.gun = i; this.emit('gun', {}); return true
  }

  // —— 任务 ——
  get mission() {
    if (this.task < TASKS.length) return TASKS[this.task]
    // 做完了就一直有新的：轮着来，不会重复同一种
    const k = COMMON[(this.task * 5) % COMMON.length], K = FISH[k], n = clamp(Math.round(500 / K.value), 3, 60); return { type: 'fish', k, n, pay: Math.round(n * K.value * .8), text: `捕到 ${n} 条${K.name}` }
  }
  /** 目前做到多少 */
  get step() { const m = this.mission; return m.type === 'gun' ? this.guns : this.done }
  progress(type, n = 1, k) {
    const m = this.mission; if (m.type !== type || (m.k && m.k !== k)) return
    this.done = type === 'multi' ? Math.max(this.done, n) : this.done + n; this.check()
  }
  check() { const m = this.mission; if (this.step < m.n) return; this.task++; this.done = 0; this.earn(m.pay); this.emit('task', { text: m.text, value: m.pay }); if (this.mission.type === 'gun') this.check() }
}
