// 画面：棋盘、团子、特效都画在一张画布上。只读 engine 的状态，不改规则。
import { C, R, N, KINDS, PUFF, HOT, SHIFT, WIND } from './data.js'
import { row, col } from './engine.js'
export const NAMES = 'k0 h0 p0 f0 k1 h1 p1 f1 k2 h2 p2 f2 k3 h3 p3 f3 k4 h4 p4 f4 k5 h5 p5 f5 shift shell1 shell2 wind sand coin star egg1 egg2 cat rabbit frog panda fox penguin tiger dragon hint pin gift late easy'.split(' ')
export const AT = Object.fromEntries(NAMES.map((n, i) => [n, i]))
const CELL = 192, COLS = 8, TAU = Math.PI * 2
const img = new Image()
const get = src => new Promise((ok, no) => { img.onload = () => img.naturalWidth ? ok() : no(Error(src)); img.onerror = () => no(Error(src)); img.src = src })
/** 先用 webp；读不出来换 png，页面上的小图跟着换 */
export const loaded = get('./sprites.webp').catch(() => get('./sprites.png').then(() => document.documentElement.style.setProperty('--art', `url("${img.src}")`)))
// 旧一点的手机浏览器没有 roundRect，自己补一个
const proto = CanvasRenderingContext2D.prototype
if (!proto.roundRect) proto.roundRect = function (x, y, w, h, r = 0) { if (w < 0) { x += w; w = -w } if (h < 0) { y += h; h = -h } r = Math.max(0, Math.min(r, w / 2, h / 2)); this.moveTo(x + r, y); this.arcTo(x + w, y, x + w, y + h, r); this.arcTo(x + w, y + h, x, y + h, r); this.arcTo(x, y + h, x, y, r); this.arcTo(x, y, x + w, y, r); this.closePath() }
const ease = t => 1 - (1 - t) ** 3, clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), lerp = (a, b, t) => a + (b - a) * t
const rnd = (a, b) => a + Math.random() * (b - a)

export class View {
  constructor(cv) { this.cv = cv; this.x = cv.getContext('2d'); this.fx = []; this.bits = []; this.shake = 0; this.t = 0; this.hot = 0; this.sel = -1; this.hint = null; this.cat = 0; this.atlas = img }
  /** 棋盘在画布里的位置，css 像素 */
  resize(w, h, bx, by, bs) {
    if (!(bs > 20) || !img.naturalWidth) return
    const d = this.dpr = Math.min(2, window.devicePixelRatio || 1); if (this.cv.width !== Math.round(w * d) || this.cv.height !== Math.round(h * d)) { this.cv.width = Math.round(w * d); this.cv.height = Math.round(h * d) }
    const pad = bs * .035, s = (bs - pad * 2) / C; if (this.w === w && this.h === h && this.bx === bx + pad && this.by === by + pad && this.s === s) return
    Object.assign(this, { w, h, bx: bx + pad, by: by + pad, s, pad, bs })
    // 把图先缩到实际大小，每帧直接贴，省事也不糊
    const q = this.q = Math.max(16, Math.round(s * d * 1.12)), a = document.createElement('canvas'); a.width = q * COLS; a.height = q * Math.ceil(NAMES.length / COLS); const g = a.getContext('2d'); g.imageSmoothingQuality = 'high'; NAMES.forEach((_, i) => g.drawImage(img, i % COLS * CELL, (i / COLS | 0) * CELL, CELL, CELL, i % COLS * q, (i / COLS | 0) * q, q, q)); this.atlas = a
    this.tray = this.drawTray(); this.halo = this.drawHalo(); this.dots = new Map(); this.rings = { [PUFF]: this.drawRing(() => 46), [HOT]: this.drawRing(() => 16), [SHIFT]: this.drawRing(u => u * 360) }; this.beam = this.drawBeam()
  }
  layer(w, h, fn) { const c = document.createElement('canvas'); c.width = Math.ceil(w * this.dpr); c.height = Math.ceil(h * this.dpr); const g = c.getContext('2d'); g.scale(this.dpr, this.dpr); fn(g); return c }
  /** 竹蒸笼：竹片框、麻绳、笼布格子 */
  drawTray() {
    const { bs, pad, s } = this, m = this.m = Math.max(5, bs * .026), r = bs * .06
    return this.layer(bs + m * 2, bs + m * 2, g => {
      const W = bs + m * 2; g.fillStyle = '#7a4a1e'; g.beginPath(); g.roundRect(0, 0, W, W, r + m); g.fill()
      const gr = g.createLinearGradient(0, 0, W, W); gr.addColorStop(0, '#f3cf8a'); gr.addColorStop(.5, '#d69a4c'); gr.addColorStop(1, '#b87530'); g.fillStyle = gr; g.beginPath(); g.roundRect(1.5, 1.5, W - 3, W - 4.5, r + m - 1.5); g.fill()
      g.save(); g.clip(); g.strokeStyle = 'rgba(122,70,24,.28)'; g.lineWidth = 1; for (let i = -W; i < W * 2; i += Math.max(9, W / 34)) { g.beginPath(); g.moveTo(i, 0); g.lineTo(i + W * .16, W); g.stroke() } g.restore()
      g.fillStyle = '#143f47'; g.beginPath(); g.roundRect(m, m, bs, bs, r); g.fill(); const g2 = g.createRadialGradient(W / 2, W * .4, 0, W / 2, W / 2, W * .75); g2.addColorStop(0, '#2c6f77'); g2.addColorStop(1, '#17484f'); g.fillStyle = g2; g.beginPath(); g.roundRect(m + 1, m + 2.5, bs - 2, bs - 3, r - 1); g.fill()
      for (let i = 0; i < N; i++) { const x = m + pad + col(i) * s, y = m + pad + row(i) * s, e = s * .035; g.fillStyle = (row(i) + col(i)) % 2 ? 'rgba(255,255,255,.075)' : 'rgba(255,255,255,.14)'; g.beginPath(); g.roundRect(x + e, y + e, s - e * 2, s - e * 2, s * .22); g.fill() }
      for (const [x, y] of [[W * .16, 0], [W * .84, 0], [W * .16, W - m], [W * .84, W - m]]) { g.fillStyle = '#8b3a22'; for (let k = -1; k < 2; k++) { g.beginPath(); g.roundRect(x + k * m * .62 - m * .24, y + .5, m * .5, m - 1, m * .2); g.fill() } }
    })
  }
  /** 开锅时蒸笼外面的火光，先画好，每帧只贴 */
  drawHalo() { const W = this.bs + this.m * 2, o = this.s * .8; return this.layer(W + o * 2, W + o * 2, g => { g.shadowColor = '#ff8a1e'; g.shadowBlur = o * .75 * this.dpr; g.fillStyle = '#ff9a2e'; g.beginPath(); g.roundRect(o, o, W, W, W * .08); g.fill(); g.fill() }) }
  /** 特殊团子的光圈：一圈亮边加两道流光。hue 给出每个角度的颜色，变脸团子用整圈彩虹 */
  drawRing(hue) {
    const s = this.s, W = s * 1.4, n = 72, arc = (g, i, w, c) => { g.strokeStyle = c; g.lineWidth = s * w; g.beginPath(); g.arc(0, 0, s * .455, i / n * TAU, (i + 1.35) / n * TAU); g.stroke() }
    return this.layer(W, W, g => {
      g.translate(W / 2, W / 2)
      for (const [w, a] of [[.24, .1], [.17, .16], [.11, .3]]) for (let i = 0; i < n; i++) arc(g, i, w, `hsla(${hue(i / n)},100%,60%,${a})`)
      for (let i = 0; i < n; i++) arc(g, i, .06, `hsl(${hue(i / n)},100%,62%)`)
      g.lineCap = 'round'; for (let i = 0; i < n; i++) { const u = i / n * 2 % 1; if (u > .3) arc(g, i, .015 + .06 * u, `rgba(255,255,255,${((u - .3) / .7) ** 1.6})`) }
    })
  }
  /** 辣团子顺着要清的方向的一道光 */
  drawBeam() { const s = this.s, W = s * 2.3, H = s * .8; return this.layer(W, H, g => { const q = g.createRadialGradient(0, 0, 0, 0, 0, W / 2); q.addColorStop(0, 'rgba(255,150,40,.95)'); q.addColorStop(.45, 'rgba(255,90,20,.6)'); q.addColorStop(1, 'rgba(255,60,10,0)'); g.translate(W / 2, H / 2); g.scale(1, H / W); g.fillStyle = q; g.fillRect(-W / 2, -W / 2, W, W) }) }
  dot(c) { let d = this.dots.get(c); if (!d) { d = this.layer(64, 64, g => { const q = g.createRadialGradient(32, 32, 0, 32, 32, 32); q.addColorStop(0, c); q.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = q; g.fillRect(0, 0, 64, 64) }); this.dots.set(c, d) } return d }
  X(i) { return this.bx + (col(i) + .5) * this.s } Y(i) { return this.by + (row(i) + .5) * this.s }
  spr(n, x, y, size, a = 0, sx = 1, sy = 1) { const i = typeof n === 'number' ? n : AT[n], g = this.x, q = this.q; g.save(); g.translate(x, y); if (a) g.rotate(a); if (sx !== 1 || sy !== 1) g.scale(sx, sy); g.drawImage(this.atlas, i % COLS * q, (i / COLS | 0) * q, q, q, -size / 2, -size / 2, size, size); g.restore() }
  add(T, draw, wait = 0) { this.fx.push({ t: -wait, T, draw }) }
  bit(x, y, o = {}) { if (this.bits.length < 420) this.bits.push({ x, y, vx: rnd(-1, 1) * this.s * 3.2, vy: rnd(-3.4, .4) * this.s * 1.3, g: this.s * 11, r: rnd(.05, .11) * this.s, t: 0, T: rnd(.35, .7), c: '#fff', ...o }) }
  text(s, x, y, size, c, o = {}) { const g = this.x; g.font = `900 ${size}px "PingFang SC","Microsoft YaHei",system-ui,sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round'; g.lineWidth = size * .24; g.strokeStyle = o.line ?? '#5a2412'; g.strokeText(s, x, y); g.fillStyle = c; g.fillText(s, x, y) }
  say(s, c = '#ffe27a', size = .95, at = null, T = 1.1) { const x = at ? at.x : this.bx + this.s * C / 2, y = at ? at.y : this.by + this.s * R * .42; this.add(T, t => { const g = this.x, k = t < .18 ? ease(t / .18) * 1.15 : t < .28 ? 1.15 - (t - .18) * 1.5 : 1; g.globalAlpha = clamp((1 - t) * 4); this.text(s, x, y - ease(t) * this.s * .25, this.s * size * k, c); g.globalAlpha = 1 }) }

  /** 规则那边发生了什么，变成特效 */
  on(e, b) {
    const s = this.s, x = e.i >= 0 ? this.X(e.i) : 0, y = e.i >= 0 ? this.Y(e.i) : 0
    if (e.type === 'pop') { const c = KINDS[e.k]?.col ?? '#ffe9b0'; this.add(.34, t => { const g = this.x; g.globalAlpha = (1 - t) * .8; g.strokeStyle = '#fff'; g.lineWidth = s * .09 * (1 - t); g.beginPath(); g.arc(x, y, s * (.25 + .42 * ease(t)), 0, TAU); g.stroke(); g.globalAlpha = 1 }, e.delay); if (e.to < 0) setTimeout(() => { for (let n = 0; n < 5; n++) this.bit(x, y, { c: n % 3 ? c : '#fff' }) }, e.delay * 1000) }
    else if (e.type === 'gain') { const big = Math.min(1, e.v / 6000), c = b.boil > 0 ? '#ffb03a' : '#fff6d8'; this.add(.95, t => { const g = this.x; g.globalAlpha = clamp((1 - t) * 3); this.text('+' + e.v.toLocaleString('en-US'), clamp(x, s * 1.5, this.w - s * 1.5), y - ease(t) * s * .8, s * (.32 + big * .34) * (t < .15 ? .6 + t / .15 * .5 : 1.1), c, { line: '#6b3214' }); g.globalAlpha = 1 }) }
    else if (e.type === 'make') { const c = e.s === HOT ? '#ff6a2a' : e.s === SHIFT ? '#ffffff' : '#ffe27a'; this.add(.5, t => { this.glow(x, y, s * (1.6 - t * .5), c, 1 - t); this.rays(x, y, s * (.5 + ease(t) * .7), c, 1 - t) }) }
    else if (e.type === 'puff') { const big = (e.q ?? 1) * .72 + .28; this.shake = Math.max(this.shake, .35 * big); this.add(.42, t => { const g = this.x; this.glow(x, y, s * (1 + 2.4 * ease(t)) * big, '#fff1b8', (1 - t) * .9); g.globalAlpha = 1 - t; g.strokeStyle = '#fff'; g.lineWidth = s * .28 * (1 - t); g.beginPath(); g.arc(x, y, s * 1.75 * big * ease(t), 0, TAU); g.stroke(); g.globalAlpha = 1 }); for (let n = 0; n < 12; n++) this.bit(x, y, { vx: Math.cos(n / 12 * TAU) * s * 6, vy: Math.sin(n / 12 * TAU) * s * 6, g: 0, c: '#fff7d6', r: s * .12, T: .4 }) }
    else if (e.type === 'hot') { this.shake = Math.max(this.shake, .55); this.add(.5, t => { const g = this.x, k = ease(Math.min(1, t * 2.4)), a = 1 - t, w = s * (.8 + (e.q ?? 0) * 1.9) * (1 - t * .75), L = this.bx, T = this.by, W = s * C; g.save(); g.globalCompositeOperation = 'lighter'; for (const [c, q] of [['rgba(255,60,10,.55)', 1.35], ['rgba(255,150,30,.8)', .8], ['rgba(255,245,190,.95)', .34]]) { g.fillStyle = c; g.globalAlpha = a; const h = w * q; g.beginPath(); if (e.dir === 'h') g.roundRect(lerp(x, L, k), y - h / 2, lerp(0, W, k), h, h / 2); else g.roundRect(x - h / 2, lerp(y, T, k), h, lerp(0, W, k), h / 2); g.fill() } g.restore() }); for (let n = 0; n < 16; n++) { const h = e.dir === 'h', p = rnd(0, C); this.bit(h ? this.bx + p * s : x, h ? y : this.by + p * s, { c: n % 3 ? '#ff8a1e' : '#ffe27a', vy: rnd(-5, -1) * s, g: -s * 2, T: rnd(.4, .8) }) } }
    else if (e.type === 'shift') { this.shake = Math.max(this.shake, .4); const to = e.cells.map(j => [this.X(j), this.Y(j), Math.random() * 9]); this.add(.45, t => { const g = this.x; g.save(); g.globalCompositeOperation = 'lighter'; g.lineCap = 'round'; g.globalAlpha = 1 - t; to.slice(0, 20).forEach(([a, c, h], n) => { g.strokeStyle = `hsl(${n * 47 + t * 300} 95% 70%)`; g.lineWidth = s * .09; g.beginPath(); g.moveTo(x, y); for (let k = 1; k < 5; k++) { const u = k / 5, j = Math.sin(h * k * 7 + Math.floor(t * 12) * 3) * s * .24; g.lineTo(lerp(x, a, u) + j, lerp(y, c, u) - j) } g.lineTo(a, c); g.stroke() }); g.restore(); for (const [a, c] of to) this.glow(a, c, s * .8, '#fff', (1 - t) * .5) }) }
    else if (e.type === 'wind') { this.shake = Math.max(this.shake, .4); const y0 = this.by + (R - WIND.rows / 2) * s; this.add(.9, t => { const g = this.x; g.save(); g.globalAlpha = Math.sin(Math.PI * t) * .85; g.strokeStyle = '#e9ffff'; g.lineCap = 'round'; for (let n = 0; n < 7; n++) { g.lineWidth = s * (.05 + n % 3 * .035); const o = (n / 7 - .5) * s * WIND.rows, xx = this.bx + s * C * (t * 1.7 - .45) + (n * 37 % 60) / 60 * s * 2; g.beginPath(); for (let k = 0; k < 10; k++) g.lineTo(xx - k * s * .32, y0 + o + Math.sin(k * .8 + n + t * 9) * s * .14); g.stroke() } g.restore(); this.spr('wind', this.bx + s * C * ease(t), y0, s * 2.3, t * 22) }) }
    else if (e.type === 'roll') { this.shake = .7; this.add(.7, t => { const g = this.x, X = this.bx + s * (-1 + (C + 2) * t); g.save(); g.beginPath(); g.rect(0, this.by + s * 1.5, this.w, s * 4); g.clip(); g.globalAlpha = .28; g.fillStyle = '#000'; g.beginPath(); g.ellipse(X + s * .22, this.by + s * 3.6, s * .42, s * 1.45, 0, 0, TAU); g.fill(); g.globalAlpha = 1; g.restore(); this.spr('pin', X, this.by + s * 3.5, s * 3.6, Math.PI / 2 + .65) }) }
    else if (e.type === 'claw') { const y0 = this.by + (e.r + .5) * s; this.add(.45, t => { const g = this.x; g.save(); g.globalAlpha = 1 - t; g.strokeStyle = '#fff'; g.lineCap = 'round'; for (let n = -1; n < 2; n++) { g.lineWidth = s * .16 * (1 - t); g.beginPath(); g.moveTo(this.bx, y0 + n * s * .26 - s * .1); g.lineTo(this.bx + s * C * ease(Math.min(1, t * 2.5)), y0 + n * s * .26 + s * .1); g.stroke() } g.restore() }) }
    else if (e.type === 'dye') this.add(.4, t => { this.glow(x, y, s * 1.3, KINDS[e.k].col, 1 - t) })
    else if (e.type === 'time') { this.add(1, t => { const g = this.x; g.globalAlpha = clamp((1 - t) * 3); this.text(`+${e.s} 秒`, x, y - s * .4 - ease(t) * s, s * .5, '#9ff2ff', { line: '#0d4a5a' }); g.globalAlpha = 1 }) }
    else if (e.type === 'crack') { for (let n = 0; n < 8; n++) this.bit(x, y, { c: n % 2 ? '#7a3f1c' : '#d9a066', r: s * rnd(.06, .13) }) }
    else if (e.type === 'loose') { for (let n = 0; n < 8; n++) this.bit(x, y, { c: '#ffc653' }) }
    else if (e.type === 'frost') { for (let n = 0; n < 6; n++) this.bit(x, y, { c: '#fff', vy: rnd(-2, 0) * s, T: .6 }) }
    else if (e.type === 'boil') { this.shake = .5; this.say('开锅啦！', '#ffce3a', .8, { x: this.bx + s * C / 2, y: this.by - s * .1 }, .9) }
    else if (e.type === 'grade' && !(b.boil > 0)) { const y0 = this.by - s * .1; this.say(e.grade === 2 ? '完美' : '不错', e.grade === 2 ? '#ffe27a' : '#c9f5ff', .42, { x: this.bx + s * C * .5, y: y0 + s * .3 }, .6) }
    else if (e.type === 'stuck') { const p = b.g[e.i]; if (p) p.no = this.t }
  }
  glow(x, y, r, c, a) { const g = this.x; g.save(); g.globalAlpha = clamp(a); g.globalCompositeOperation = 'lighter'; g.drawImage(this.dot(c), x - r, y - r, r * 2, r * 2); g.restore() }
  rays(x, y, r, c, a) { const g = this.x; g.save(); g.translate(x, y); g.rotate(this.t * 2); g.globalAlpha = clamp(a); g.fillStyle = c; for (let i = 0; i < 8; i++) { g.rotate(TAU / 8); g.beginPath(); g.moveTo(-r * .07, r * .5); g.lineTo(0, r * 1.25); g.lineTo(r * .07, r * .5); g.fill() } g.restore() }

  draw(b, dt) {
    this.t += dt; const g = this.x, { s, dpr } = this; g.setTransform(dpr, 0, 0, dpr, 0, 0); g.clearRect(0, 0, this.w, this.h); if (!s) return
    this.shake = Math.max(0, this.shake - dt * 2.4); const k = this.shake ** 2 * s * .22; if (k > .1) g.translate(rnd(-k, k), rnd(-k, k))
    this.hot += ((b?.boil > 0 ? 1 : 0) - this.hot) * Math.min(1, dt * 6); const ox = this.bx - this.pad - this.m, oy = this.by - this.pad - this.m, W = this.bs + this.m * 2
    if (this.hot > .02) { const o = s * .8; g.globalAlpha = this.hot * (.82 + .18 * Math.sin(this.t * 12)); g.drawImage(this.halo, ox - o, oy - o, W + o * 2, W + o * 2); g.globalAlpha = 1 }
    g.drawImage(this.tray, ox, oy, W, W); if (!b) { this.effects(dt); return }
    if (this.hot > .02) { g.globalAlpha = this.hot * .28; g.fillStyle = '#ff6a1c'; g.beginPath(); g.roundRect(this.bx - this.pad, this.by - this.pad, this.bs, this.bs, this.bs * .06); g.fill(); g.globalAlpha = 1 }
    for (let i = 0; i < N; i++) if (b.frost[i]) this.frost(i, b.frost[i])
    g.save(); g.beginPath(); g.roundRect(this.bx - this.pad, this.by - this.pad, this.bs, this.bs, this.bs * .06); g.clip()
    if (this.sel >= 0) { g.strokeStyle = '#fff'; g.lineWidth = s * .06; g.fillStyle = 'rgba(255,255,255,.22)'; g.beginPath(); g.roundRect(this.X(this.sel) - s * .46, this.Y(this.sel) - s * .46, s * .92, s * .92, s * .22); g.fill(); g.stroke() }
    for (let i = 0; i < N; i++) { const p = b.g[i]; if (p?.s && p.st !== 2) this.aura(p, i) }
    for (let i = 0; i < N; i++) { const p = b.g[i]; if (p && p.st !== 2) this.piece(b, p, i) } for (let i = 0; i < N; i++) { const p = b.g[i]; if (p?.st === 2) this.piece(b, p, i) }
    if (b.cold > 0) { g.fillStyle = `rgba(180,230,255,${.22 * Math.min(1, b.cold)})`; g.fillRect(this.bx - this.pad, this.by - this.pad, this.bs, this.bs) }
    g.restore(); this.effects(dt)
  }
  effects(dt) {
    const g = this.x; for (const f of this.fx) { f.t += dt; if (f.t >= 0 && f.t < f.T) f.draw(f.t / f.T) } this.fx = this.fx.filter(f => f.t < f.T)
    for (const p of this.bits) { p.t += dt; p.vy += p.g * dt; p.x += p.vx * dt; p.y += p.vy * dt; const u = 1 - p.t / p.T; if (u <= 0) continue; g.globalAlpha = Math.min(1, u * 2); g.fillStyle = p.c; g.beginPath(); g.arc(p.x, p.y, p.r * (.4 + .6 * u), 0, TAU); g.fill() } g.globalAlpha = 1; this.bits = this.bits.filter(p => p.t < p.T)
  }
  frost(i, n) {
    const g = this.x, s = this.s, x = this.X(i), y = this.Y(i), h = s * .47; g.save(); g.fillStyle = n > 1 ? 'rgba(255,255,255,.82)' : 'rgba(255,255,255,.42)'; g.strokeStyle = 'rgba(255,255,255,.9)'; g.lineWidth = s * .035; g.beginPath(); g.roundRect(x - h, y - h, h * 2, h * 2, s * .2); g.fill(); g.stroke()
    g.fillStyle = n > 1 ? '#bfe6ef' : '#fff'; for (let k = 0; k < 7; k++) { const a = (i * 31 + k * 53) % 97 / 97 - .5, c = (i * 17 + k * 71) % 89 / 89 - .5; g.fillRect(x + a * h * 1.7, y + c * h * 1.7, s * .045, s * .045) } g.restore()
  }
  /** 辣团子两边的箭头：看得出是清一行还是一列 */
  arrows(x, y, dir) {
    const g = this.x, s = this.s, o = s * (.36 + .035 * Math.sin(this.t * 8)); g.save(); g.translate(x, y); if (dir === 'v') g.rotate(Math.PI / 2); g.lineJoin = 'round'
    for (const q of [-1, 1]) { g.beginPath(); g.moveTo(q * (o + s * .13), 0); g.lineTo(q * o, -s * .15); g.lineTo(q * o, s * .15); g.closePath(); g.lineWidth = s * .09; g.strokeStyle = '#8c1408'; g.stroke(); g.fillStyle = '#ffe14a'; g.fill() } g.restore()
  }
  /** 这一格的团子现在画在哪：换位和下落时会偏开 */
  at(p, i) { let x = this.X(i), y = this.Y(i); if (p.st === 1) { const u = p.t / p.T, e = u * u * (3 - 2 * u); x += p.ox * e * this.s; y += p.oy * e * this.s } else y -= p.dy * this.s; return [x, y] }
  /** 特殊团子底下的光，画在所有团子下面，不会盖住旁边的 */
  aura(p, i) {
    const g = this.x, s = this.s, [x, y] = this.at(p, i), t = this.t + p.id * .37, beat = .5 + .5 * Math.sin(t * 5), c = p.s === HOT ? 'rgba(255,96,24,1)' : p.s === SHIFT ? `hsl(${(t * 90 | 0) % 12 * 30},100%,66%)` : 'rgba(255,205,70,1)'
    if (p.s === HOT) { g.save(); g.translate(x, y); if (p.dir === 'v') g.rotate(Math.PI / 2); g.globalCompositeOperation = 'lighter'; g.globalAlpha = .6 + .3 * beat; g.drawImage(this.beam, -s * 1.15, -s * .4, s * 2.3, s * .8); g.restore() }
    this.glow(x, y, s * (.86 + .1 * beat), c, .75 + .25 * beat)
    const u = t * .8 % 1; g.globalAlpha = (1 - u) * .7; g.strokeStyle = p.s === HOT ? '#ff9a4a' : p.s === SHIFT ? '#fff' : '#ffe27a'; g.lineWidth = s * .05 * (1 - u) + .5; g.beginPath(); g.arc(x, y, s * (.44 + .26 * u), 0, TAU); g.stroke(); g.globalAlpha = 1
  }
  /** 套在特殊团子外面的光圈，一直转；再绕一颗小星光 */
  ring(p, x, y, k) {
    const g = this.x, s = this.s, t = this.t + p.id * .37, W = s * 1.4 * k; g.save(); g.translate(x, y); g.save(); g.rotate(t * (p.s === HOT ? 4.2 : 2.6)); g.drawImage(this.rings[p.s], -W / 2, -W / 2, W, W); g.restore()
    const u = t * .7 % 1, a = Math.floor(t * .7) * 2.4 + p.id, r = s * .17 * Math.sin(u * Math.PI); g.translate(Math.cos(a) * s * .4, Math.sin(a) * s * .4); g.rotate(u); g.fillStyle = '#fff'; g.beginPath(); for (let n = 0; n < 8; n++) { const q = n % 2 ? r * .26 : r; g.lineTo(Math.cos(n * TAU / 8) * q, Math.sin(n * TAU / 8) * q) } g.fill(); g.restore()
  }
  piece(b, p, i) {
    const g = this.x, s = this.s; let [x, y] = this.at(p, i), k = 1, a = 0, sx = 1, sy = 1, alpha = 1
    if (p.st === 1) k = 1 + Math.sin(p.t / p.T * Math.PI) * .08
    if (p.land > 0) { const q = Math.sin(p.land * Math.PI) * .13; sx = 1 + q; sy = 1 - q; y += q * s * .4 }
    if (p.st === 2) { if (p.t > p.T) k = 1; else { const u = 1 - p.t / p.T; if (p.to >= 0) { x = lerp(x, this.X(p.to), ease(u)); y = lerp(y, this.Y(p.to), ease(u)); k = 1 - u * .5; alpha = 1 - u * u } else { k = u < .3 ? 1 + u * .6 : 1.18 * (1 - (u - .3) / .7); alpha = clamp((1 - u) * 3) } } }
    else if (p.st === 0 && !p.dy) {
      if (this.hint && (this.hint.i === i || this.hint.j === i)) { a = Math.sin(this.t * 9) * .16; k = 1.07 + Math.sin(this.t * 9) * .05 }
      if (p.no && this.t - p.no < .3) x += Math.sin((this.t - p.no) * 60) * s * .06
      if (p.s === PUFF) { const q = Math.sin(this.t * 5 + p.id) * .035; sx *= 1 + q; sy *= 1 - q } else if (p.s === HOT) { a += Math.sin(this.t * 22 + p.id) * .04; if (Math.random() < .12) this.bit(x + rnd(-.3, .3) * s, y - s * .3, { vx: 0, vy: -s * 1.6, g: 0, c: Math.random() < .5 ? '#ff8a1e' : '#ffd23e', T: .5, r: s * .06 }) } else if (p.s === SHIFT) a += Math.sin(this.t * 3 + p.id) * .18
      if (b.phase === 'over' || b.phase === 'last') y -= 0
    }
    const blink = (this.t * .55 + p.id * .618) % 1 < .035, n = p.shell ? 'shell' + p.shell : p.s === SHIFT ? 'shift' : p.k < 0 ? 'shift' : (p.s === PUFF ? 'p' : p.s === HOT ? 'f' : p.st === 2 || blink || this.sel === i ? 'h' : 'k') + p.k
    if (p.st !== 2) { g.globalAlpha = .3; g.fillStyle = '#06262c'; g.beginPath(); g.ellipse(x, y + s * .37, s * .33 * k, s * .09 * k, 0, 0, TAU); g.fill() }
    g.globalAlpha = alpha; this.spr(n, x, y, s * 1.02 * k, a, sx, sy); g.globalAlpha = 1
    if (p.st === 2) return
    if (p.s) this.ring(p, x, y, k)
    if (p.s === HOT) this.arrows(x, y, p.dir)
    if (p.lock) { g.save(); g.lineCap = 'round'; for (const [c, w] of [['#a8590c', .085], ['#ffc54a', .055], ['#fff0b8', .015]]) { g.strokeStyle = c; g.lineWidth = s * w; for (const q of [-1, 1]) for (const o of [-.17, .17]) { g.beginPath(); g.moveTo(x - s * .42, y + q * (s * .3) + o * s); g.quadraticCurveTo(x, y + o * s * 1.5, x + s * .42, y - q * s * .3 + o * s); g.stroke() } } g.restore() }
    if (p.clock) { this.glow(x + s * .27, y + s * .24, s * .34, '#9ff2ff', .7); this.spr('sand', x + s * .27, y + s * .24, s * .5, Math.sin(this.t * 4) * .2) }
    if (p.wind > 0) { const u = p.wind / WIND.life; this.spr('wind', x + s * .02, y + s * .02, s * .82, this.t * (p.wind < 3 ? 11 : 5)); g.strokeStyle = 'rgba(0,0,0,.35)'; g.lineWidth = s * .1; g.beginPath(); g.arc(x, y, s * .45, 0, TAU); g.stroke(); g.strokeStyle = p.wind < 3 ? '#ff5a4a' : '#fff'; g.lineWidth = s * .06; g.beginPath(); g.arc(x, y, s * .45, -Math.PI / 2, -Math.PI / 2 + TAU * u); g.stroke() }
  }
}
