// 光效：网、水花、金币、数字、闪电、激光。只读规则里的状态，不改它。
import { CELL, DIGIT } from './gfx.js'
import { LASER, BEAT } from './data.js'
import { play } from './sound.js'

const TAU = Math.PI * 2, R = (a = 0, b = 1) => a + (b - a) * Math.random(), clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), ease = t => 1 - (1 - t) ** 3
export const GUNCOL = [[.55, .85, 1], [1, .78, .66], [1, .5, .62], [.45, 1, .82], [.5, 1, .55], [.78, .6, 1], [1, .85, .35]]
const GOLD = [1, .78, .2], WHITE = [1, 1, 1], ICE = [.7, .93, 1]

export class Fx {
  constructor() { this.p = []; this.nets = []; this.coins = []; this.nums = []; this.dying = []; this.bolts = []; this.shake = 0; this.white = 0; this.recoil = 0; this.pending = 0; this.ice = 0; this.alarm = 0; this.ink = 0; this.t = 0; this.wave = null; this.bub = Array.from({ length: 26 }, () => ({ x: R(), y: R(), s: R(5, 17), v: R(14, 46), w: R(0, TAU) })); this.turret = 0; this.still = false }
  part(cell, x, y, o) { if (this.p.length < 700) this.p.push({ cell, x, y, vx: 0, vy: 0, s: 20, grow: 0, rot: 0, vr: 0, col: WHITE, life: .5, age: 0, add: 1, a: 1, drag: 2, ...o }) }
  burst(x, y, n, v, o) { for (let i = 0; i < n; i++) { const a = R(0, TAU), k = R(.3, 1) * v; this.part(o.cell ?? CELL.glow, x, y, { ...o, vx: Math.cos(a) * k, vy: Math.sin(a) * k, s: (o.s ?? 20) * R(.6, 1.3), life: (o.life ?? .5) * R(.6, 1.2), rot: R(0, TAU) }) } }
  num(v, x, y, size, col = GOLD) { this.nums.push({ s: '+' + v, x, y, size, col, age: 0 }) }
  pay(v, x, y, n) { n = Math.min(n, 90 - this.coins.length); if (n < 1) return; this.pending += v; let left = v; for (let i = 0; i < n; i++) { const w = i === n - 1 ? left : Math.floor(v / n), a = R(0, TAU), k = R(60, 330); left -= w; this.coins.push({ x, y, vx: Math.cos(a) * k, vy: Math.sin(a) * k - 90, v: w, age: -i * .018, hold: R(.32, .55), spin: R(0, TAU), r: R(5, 13) }) } }

  on(e, g) {
    const c = GUNCOL[e.gun ?? g.gun]
    if (e.type === 'shot') { const [mx, my] = g.muzzle, x = mx + Math.cos(e.a) * 96, y = my + Math.sin(e.a) * 96; this.recoil = 1; this.part(CELL.glow, x, y, { s: 90 + e.gun * 9, col: c, life: .13 }); this.part(CELL.star, x, y, { s: 80, col: WHITE, life: .1, rot: R(0, 3) }); this.burst(x, y, 3, 90, { cell: CELL.bubble, s: 14, life: .6, add: .4 }); play.shot(e.gun) }
    else if (e.type === 'net') { this.nets.push({ ...e, age: 0, rot: R(0, 1), col: c }); this.part(CELL.ring, e.x, e.y, { s: e.r * .8, grow: e.r * 5, life: .3, col: c, a: .7 }); this.burst(e.x, e.y, 5, 240, { s: 16, col: c, life: .35 }); this.burst(e.x, e.y, 3, 120, { cell: CELL.bubble, s: 18, life: .8, add: .4 }); play.net() }
    else if (e.type === 'bounce') { this.part(CELL.glow, e.x, e.y, { s: 60, life: .18, col: c }); play.bounce() }
    else if (e.type === 'catch') {
      const f = e.fish, big = f.max >= 50 || f.gold || f.boss; this.dying.push({ f, age: 0, dur: f.boss ? 1.7 : .42 + Math.min(.3, f.len / 1500), dir: Math.random() < .5 ? -1 : 1, value: e.value })
      if (!f.boss) { this.pay(e.value, f.x, f.y, clamp(Math.round(2 + Math.sqrt(e.value) * 1.1), 1, 22)); this.num(e.value, f.x, f.y - 14, clamp(26 + Math.sqrt(e.value) * 2.6, 28, 74), f.gold ? [1, .95, .5] : GOLD); play.coin(e.value) } else { this.shake = 1; play.bomb() }
      if (big) { this.part(CELL.star, f.x, f.y, { s: f.len * 1.1, col: GOLD, life: .5, vr: 2 }); this.burst(f.x, f.y, 16, 420, { cell: CELL.star, s: 34, col: GOLD, life: .8 }); this.shake = Math.max(this.shake, .35); if (!f.boss) play.big() }
    }
    else if (e.type === 'multi') play.multi(e.n)
    else if (e.type === 'spill') { this.pay(e.value, e.x, e.y, 30); this.num(e.value, e.x, e.y - 90, 60); this.part(CELL.glow, e.x, e.y, { s: 420, life: .5, col: GOLD }); this.burst(e.x, e.y, 26, 640, { cell: CELL.star, s: 42, col: GOLD, life: .9, vr: 2 }); this.shake = Math.max(this.shake, .4); play.big(); play.coin(99) }
    else if (e.type === 'shed') { this.pay(e.value, e.x, e.y, clamp(Math.round(2 + Math.sqrt(e.value) * .8), 3, 12)); this.num(e.value, e.x, e.y - 40, clamp(24 + Math.sqrt(e.value) * 2, 28, 50)); play.coin(e.value) }
    else if (e.type === 'chunk') { this.pay(e.value, e.x + R(-90, 90), e.y + R(-70, 70), 12); this.num(e.value, e.x, e.y - 120, 52); this.shake = Math.max(this.shake, .5); this.burst(e.x, e.y, 14, 520, { cell: CELL.star, s: 40, col: GOLD, life: .7 }); play.coin(99) }
    else if (e.type === 'bomb') { this.shake = 1; this.white = .3; for (const [s, k, col] of [[200, 1700, [1, .55, .2]], [120, 1300, [1, .85, .5]]]) this.part(CELL.ring, e.x, e.y, { s, grow: k, life: .45, col }); this.part(CELL.glow, e.x, e.y, { s: 760, life: .4, col: [1, .6, .25] }); this.burst(e.x, e.y, 26, 720, { s: 60, col: [1, .5, .15], life: .6 }); this.burst(e.x, e.y, 16, 300, { cell: CELL.smoke, s: 170, col: [.13, .09, .1], life: 1.1, add: 0, a: .7, grow: 90 }); play.bomb() }
    else if (e.type === 'bolt') { this.bolts.push({ line: e.line, age: 0 }); this.white = .12; for (const [x, y] of e.line) { this.part(CELL.glow, x, y, { s: 210, col: [.75, .9, 1], life: .45 }); this.burst(x, y, 6, 330, { s: 20, col: [1, .95, .5], life: .4 }) } play.bolt() }
    else if (e.type === 'boost') { this.part(CELL.ring, e.x, e.y, { s: 90, grow: 1300, life: .5, col: [.5, .95, 1] }); this.part(CELL.glow, e.x, e.y, { s: 420, life: .5, col: [.5, .9, 1] }); this.burst(e.x, e.y, 24, 620, { cell: CELL.star, s: 40, col: [.6, .97, 1], life: .9, vr: 2 }); play.star() }
    else if (e.type === 'freeze') {
      if (e.all) { this.white = .5; this.shake = .5; for (let i = 0; i < 46; i++) this.part(CELL.snow, R(0, g.w), R(0, g.h), { s: R(26, 74), col: ICE, life: R(1, 2.4), vr: R(-2, 2), vy: R(10, 60) }) }
      this.white = .22; this.part(CELL.ring, e.x, e.y, { s: 100, grow: 3200, life: .7, col: ICE }); this.burst(e.x, e.y, 22, 620, { cell: CELL.snow, s: 52, col: ICE, life: 1.3, vr: 2 }); play.freeze() }
    else if (e.type === 'warn') { this.wave = { age: 0, dir: Math.random() < .5 ? 1 : -1, sea: e.sea }; play.wave() }
    else if (e.type === 'alarm') play.alarm()
    else if (e.type === 'boss' || e.type === 'open') play.roar()
    else if (e.type === 'ink') { this.burst(e.x, e.y, 26, 620, { cell: CELL.smoke, s: 330, col: [.02, .01, .04], life: 1.5, add: 0, grow: 160, a: .95 }); play.ink() }
    else if (e.type === 'laser') { this.shake = .5; play.laser() }
    else if (e.type === 'ready') play.ready()
    else if (e.type === 'unlock') { const [x, y] = g.muzzle; this.part(CELL.ring, x, y, { s: 90, grow: 900, life: .6, col: c }); this.burst(x, y - 30, 30, 560, { cell: CELL.star, s: 44, col: c, life: 1 }); play.unlock() }
    else if (e.type === 'gun') play.gun()
    else if (e.type === 'empty' || e.type === 'poor') play.empty()
    else if (e.type === 'star' || e.type === 'task') { this.pay(e.value, g.w / 2, g.h * .22, 10); play.star() }
  }

  /** 推进并画进这一帧；home 是金币数字在画面里的位置 */
  draw(G, g, dt, home, busy) {
    this.t += dt; const { w, h } = g, k = x => 1 - Math.exp(-dt * x), S = (...a) => G.sprite(...a)
    this.shake = Math.max(0, this.shake - dt * 2.4); this.white = Math.max(0, this.white - dt * 1.6); this.recoil = Math.max(0, this.recoil - dt * 7); this.ice += ((g.freeze > 0 ? clamp(g.freeze / .6) : 0) - this.ice) * k(7); this.alarm += ((g.mode === 'alarm' ? 1 : g.mode === 'boss' && g.left < 8 && !g.boss?.leave ? .45 : 0) - this.alarm) * k(4); this.ink += (clamp(g.ink / 1.2) - this.ink) * k(3)
    if (this.wave) { this.wave.age += dt; if (this.wave.age > BEAT.warn + .35) this.wave = null }
    // 气泡
    for (const b of this.bub) { b.y -= b.v / h * dt; b.w += dt * 2; if (b.y < -.05) { b.y = 1.05; b.x = R() } S(CELL.bubble, b.x * w + Math.sin(b.w) * 8, b.y * h, b.s, b.s, 0, [.8, .97, 1], .5, .5, -60) }
    // 鱼
    const front = this.wave ? (this.wave.age / BEAT.warn * 1.5 - .1) : null
    for (const f of g.fish) if (f.seen) {
      if (f.gold) S(CELL.glow, f.x, f.y, f.len * 1.5, f.len * 1.2, f.a, GOLD, .32 + .1 * Math.sin(this.t * 5), 1, -40)
      G.fish(f, { ice: this.ice }); const cs = Math.cos(f.a), sn = Math.sin(f.a)
      if (f.k === 'angler') S(CELL.glow, f.x + cs * f.len * .52 + sn * f.len * .2 * cs, f.y + sn * f.len * .52 - Math.abs(cs) * f.len * .2, 110, 110, 0, [1, .95, .55], .8 + .2 * Math.sin(this.t * 9 + f.wob))
      if (f.k === 'bomb') { const x = f.x - cs * f.len * .06, y = f.y - f.len * .36; S(CELL.star, x, y, 34 + R(0, 26), 34 + R(0, 26), R(0, 3), [1, .75, .3], 1) }
      if (f.k === 'eel' && Math.random() < .3) this.part(CELL.star, f.x + cs * R(-.4, .4) * f.len, f.y + sn * R(-.4, .4) * f.len + R(-9, 9), { s: 30, life: .16, col: [1, .95, .5] })
      if (f.k === 'frost' && Math.random() < .14) this.part(CELL.snow, f.x + R(-30, 30), f.y + R(-30, 30), { s: 20, life: .8, col: ICE, vy: 20, vr: 1 })
      if (f.k === 'chest' && Math.random() < .12) this.part(CELL.star, f.x + R(-.35, .35) * f.len, f.y + R(-.3, .3) * f.len, { s: 28, life: .5, col: GOLD, vr: 2 })
      if (f.k === 'spark') S(CELL.glow, f.x, f.y, f.len * 1.7, f.len * 1.7, 0, [.4, .85, 1], .4 + .15 * Math.sin(this.t * 6 + f.wob), 1, -40)
      if (this.ice > .5 && Math.random() < .05) this.part(CELL.snow, f.x + R(-.4, .4) * f.len, f.y + R(-.2, .2) * f.len, { s: 24, life: .8, col: ICE, vy: 24, vr: 1 })
      if (f.gold && Math.random() < .16) this.part(CELL.star, f.x + R(-.4, .4) * f.len, f.y + R(-.3, .3) * f.len, { s: 26, life: .5, col: GOLD, vr: 2 })
      // 大鱼受了伤：头上一条细血条，看得出还差多少
      if (!f.boss && f.max > 24 && f.hp < f.max) { const W = clamp(f.len * .5, 60, 170), q = f.hp / f.max, y = f.y - f.len * f.fat * .5 - 26; S(CELL.beam, f.x, y, W + 10, 26, 0, [0, .07, .12], .75, 0); S(CELL.beam, f.x - W * (1 - q) / 2, y, W * q, 17, 0, q < .35 ? [1, .35, .25] : [.55, 1, .6], 1, 0) }
      if (f.boss) S(CELL.glow, f.x, f.y, f.len * (1.2 + f.open * .5), f.len * (1.2 + f.open * .5), 0, f.open > .5 ? [1, .35, .2] : [.4, .2, .7], .3, 1, -70)
    }
    for (const d of this.dying) {
      d.age += dt; const t = d.age / d.dur, f = d.f; f.phase += dt * 40; f.flash = Math.max(0, f.flash - dt * 3)
      if (f.boss) { G.fish(f, { twist: Math.sin(d.age * 40) * .06, fade: clamp((t - .75) * 4) }); if (Math.random() < dt * 16) { const x = f.x + R(-210, 210), y = f.y + R(-190, 190); this.burst(x, y, 7, 380, { s: 60, col: [1, .55, .2], life: .5 }); this.part(CELL.ring, x, y, { s: 60, grow: 700, life: .35, col: [1, .8, .5] }); this.shake = .7 } if (t >= 1) { this.pay(d.value, f.x, f.y, 60); this.num(d.value, f.x, f.y, 110); this.white = .6; this.shake = 1; this.burst(f.x, f.y, 50, 900, { cell: CELL.star, s: 60, col: GOLD, life: 1.2 }); play.big(); play.bomb() } }
      else { const e = clamp((t - .55) / .45); G.fish(f, { twist: Math.sin(d.age * 46) * .35 * (1 - e), spin: d.dir * e * 1.6, fade: ease(e), wag: 2.4, ice: 0 }); const q = f.len * (.85 + f.fat * .3) * (1 - .6 * e); S(CELL.net, f.x, f.y, q, q * .9, d.age * 3 * d.dir, GUNCOL[g.gun], .9 * (1 - e), .35) }
    }
    this.dying = this.dying.filter(d => d.age < d.dur)
    // 炮台
    const [mx, my] = g.muzzle, gun = g.gun; let da = g.angle - this.turret; this.turret += da * k(30); const a = this.turret, back = this.recoil ** 2 * 15, X = mx - Math.cos(a) * back, Y = my - Math.sin(a) * back
    S(CELL.glow, mx, my, 420, 260, 0, GUNCOL[gun], g.beam > 0 ? .7 : .2, 1, -30); G.put('base', mx, my, 20, 132, { layer: 17 + gun, a: this.t * .1 }); G.put('gun' + gun, X, Y, 42, 158 * (1 + this.recoil * .05), { a, layer: 17 + gun })
    // 炮弹
    for (const b of g.bullets) { const c = GUNCOL[b.gun], s = 26 + b.gun * 2.6; G.put('bullet', b.x, b.y, 70, s, { a: b.a, layer: 17 + b.gun, glow: .8 }); S(CELL.streak, b.x - Math.cos(b.a) * s * 1.6, b.y - Math.sin(b.a) * s * 1.6, s * 4.6, s * 1.5, b.a, c, .75, 1, 60); S(CELL.glow, b.x, b.y, s * 3, s * 3, 0, c, .55); if (Math.random() < .3) this.part(CELL.bubble, b.x, b.y, { s: R(6, 13), life: .5, add: .4, vx: R(-20, 20), vy: R(-20, 20) }) }
    if (g.beam > 0) { const t = clamp((LASER.time - g.beam) * 9) * clamp(g.beam * 7), L = 2600, c = GUNCOL[gun], ox = Math.cos(a), oy = Math.sin(a), q = 1 + .12 * Math.sin(this.t * 70); for (const [wd, col, al] of [[300, c, .32], [150 * q, c, .8], [52 * q, WHITE, .95]]) S(CELL.beam, mx + ox * (L / 2 + 86), my + oy * (L / 2 + 86), L, wd * t, a, col, al); S(CELL.glow, mx + ox * 92, my + oy * 92, 210 * t, 210 * t, 0, c, .9); this.shake = Math.max(this.shake, .3); for (let i = 0; i < 3; i++) { const d = R(90, 1100); this.part(CELL.glow, mx + ox * d - oy * R(-40, 40), my + oy * d + ox * R(-40, 40), { s: R(12, 34), life: .4, col: c, vx: ox * 300, vy: oy * 300 }) } }
    // 网
    for (const n of this.nets) { n.age += dt; const t = n.age / .42, s = n.r * 2.15 * (.35 + .65 * ease(clamp(t * 2.6))); S(CELL.net, n.x, n.y, s, s, n.rot + n.age * .5, n.col, (1 - t ** 2) * .95, .45) } this.nets = this.nets.filter(n => n.age < .42)
    for (const p of this.p) { p.age += dt; const d = Math.exp(-p.drag * dt); p.vx *= d; p.vy *= d; p.x += p.vx * dt; p.y += p.vy * dt; p.s += p.grow * dt; p.rot += p.vr * dt; const t = 1 - p.age / p.life; if (t > 0) S(p.cell, p.x, p.y, p.s, p.s, p.rot, p.col, p.a * Math.min(1, t * 1.6), p.add) } this.p = this.p.filter(p => p.age < p.life)
    for (const b of this.bolts) { b.age += dt; const al = 1 - b.age / .5; if (al > 0) for (let i = 1; i < b.line.length; i++) { const [x0, y0] = b.line[i - 1], [x1, y1] = b.line[i], n = Math.max(2, Math.round(Math.hypot(x1 - x0, y1 - y0) / 55)); let px = x0, py = y0; for (let j = 1; j <= n; j++) { const t = j / n, m = j < n ? 24 : 0, x = x0 + (x1 - x0) * t + R(-m, m), y = y0 + (y1 - y0) * t + R(-m, m), l = Math.hypot(x - px, y - py); S(CELL.bolt, (x + px) / 2, (y + py) / 2, l * 1.12, 92, Math.atan2(y - py, x - px), [.75, .9, 1], al); px = x; py = y } } } this.bolts = this.bolts.filter(b => b.age < .5)
    // 金币：先炸开，再飞向数字
    for (const c of this.coins) { c.age += dt; if (c.age < 0) continue; c.spin += dt * c.r; if (c.age < c.hold) { const d = Math.exp(-3.4 * dt); c.vx *= d; c.vy = c.vy * d + 200 * dt; c.x += c.vx * dt; c.y += c.vy * dt } else { const t = (c.age - c.hold) * 2.1, q = Math.min(1, t * t * dt * 26 + dt * 1.5); c.x += (home[0] - c.x) * q; c.y += (home[1] - c.y) * q; if (Math.hypot(home[0] - c.x, home[1] - c.y) < 30 || c.age > 2.6) { c.done = true; this.pending -= c.v; this.part(CELL.glow, home[0], home[1], { s: 70, life: .16, col: GOLD, a: .6 }) } } G.put('coin', c.x, c.y, 95, 36, { roll: c.spin, a: c.spin * .3, glow: .2 }) } this.coins = this.coins.filter(c => !c.done)
    for (const n of this.nums) { n.age += dt; const t = n.age / 1.1, s = n.size * (t < .12 ? .5 + t / .12 * .7 : 1.2 - Math.min(.2, (t - .12) * 1.4)), y = n.y - 62 * ease(t), al = clamp((1 - t) * 3); [...n.s].forEach((ch, i) => S(DIGIT[ch], n.x + (i - (n.s.length - 1) / 2) * s * .62, y, s * 1.33, s * 1.33, 0, n.col, al, 0)) } this.nums = this.nums.filter(n => n.age < 1.1)
    if (busy?.aim) S(CELL.cross, g.aim[0], g.aim[1], 54, 54, this.t * .6, WHITE, .7, .2)
    const s = this.still ? 0 : this.shake ** 2 * 13; return { time: this.t, shake: [Math.sin(this.t * 71) * s, Math.cos(this.t * 83) * s], white: this.still ? 0 : this.white, ice: this.ice, alarm: this.alarm, ink: this.ink, wave: front == null ? -9 : front, dir: this.wave?.dir ?? 1 }
  }
}
