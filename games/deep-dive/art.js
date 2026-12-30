// 所有画面都由代码绘制。生物统一朝右画，原点在身体中心，s 是半个身长。
import { fish, FLOOR } from './data.js'
import { M, WIDTH } from './engine.js'

const TAU = Math.PI * 2
const GOLDEN = { a: '#ffd43b', b: '#ff9f1c', band: '#fff3b0' }
let c

const dot = (x, y, r, color, ry = r, turn = 0) => { c.fillStyle = color; c.beginPath(); c.ellipse(x, y, r, ry, turn, 0, TAU); c.fill() }
const shape = (color, draw) => { c.fillStyle = color; c.beginPath(); draw(c); c.fill() }
const line = (color, w, draw) => { c.strokeStyle = color; c.lineWidth = w; c.lineCap = c.lineJoin = 'round'; c.beginPath(); draw(c); c.stroke() }
function eye(x, y, r) { dot(x, y, r, '#fff'); dot(x + r * .25, y, r * .58, '#14252e'); dot(x + r * .45, y - r * .3, r * .2, '#fff') }
const smile = (x, y, r) => line('#14252e', Math.max(1.2, r * .28), p => p.arc(x, y, r, .3, 1.7))

const draw = {
  fish(s, k, t) {
    const w = Math.sin(t * 9) * s * .16
    shape(k.b, p => { p.moveTo(-s * .6, 0); p.quadraticCurveTo(-s, -s * .2, -s * 1.25, -s * .55 + w); p.quadraticCurveTo(-s * 1.02, w * .5, -s * 1.25, s * .55 + w); p.quadraticCurveTo(-s, s * .2, -s * .6, 0) })
    shape(k.b, p => { p.moveTo(-s * .35, -s * .4); p.quadraticCurveTo(0, -s * .95, s * .4, -s * .35); p.lineTo(-s * .35, -s * .3) })
    dot(0, 0, s, k.a, s * .56)
    if (k.band) {
      c.save(); c.beginPath(); c.ellipse(0, 0, s, s * .56, 0, 0, TAU); c.clip()
      c.fillStyle = k.band; c.fillRect(s * .14, -s, s * .2, s * 2); c.fillRect(-s * .5, -s, s * .16, s * 2); c.restore()
    }
    shape(k.b, p => { p.moveTo(-s * .05, s * .08); p.quadraticCurveTo(-s * .5, s * .1 + w, -s * .4, s * .42 + w); p.quadraticCurveTo(-s * .1, s * .4, -s * .05, s * .08) })
    eye(s * .6, -s * .1, s * .19); smile(s * .74, s * .1, s * .14)
  },
  tall(s, k, t) {
    const w = Math.sin(t * 7) * s * .12
    shape(k.a, p => { p.moveTo(-s * .55, 0); p.lineTo(-s * 1.1, -s * .4 + w); p.lineTo(-s * 1.1, s * .4 + w) })
    shape(k.b, p => { p.moveTo(-s * .7, -s * .2); p.quadraticCurveTo(-s * .4, -s * 1.35, s * .25, -s * .7); p.lineTo(s * .25, s * .7); p.quadraticCurveTo(-s * .4, s * 1.35, -s * .7, s * .2) })
    dot(0, 0, s * .8, k.a, s * .78)
    shape(k.a, p => { p.moveTo(s * .5, -s * .3); p.lineTo(s * 1.08, s * .06); p.lineTo(s * .5, s * .38) })
    c.save(); c.beginPath(); c.ellipse(0, 0, s * .8, s * .78, 0, 0, TAU); c.clip()
    c.fillStyle = k.band; c.fillRect(s * .36, -s, s * .2, s * 2); c.fillRect(-s * .6, -s, s * .14, s * 2); c.restore()
    eye(s * .47, -s * .14, s * .17)
  },
  puffer(s, k, t) {
    const r = s * (.92 + Math.sin(t * 2) * .05)
    for (let i = 0; i < 14; i++) { const a = i / 14 * TAU; line(k.a, s * .12, p => { p.moveTo(Math.cos(a) * r * .9, Math.sin(a) * r * .85); p.lineTo(Math.cos(a) * r * 1.22, Math.sin(a) * r * 1.15) }) }
    shape('#e0a94e', p => { p.moveTo(-r * .8, 0); p.lineTo(-r * 1.4, -r * .3); p.lineTo(-r * 1.4, r * .3) })
    dot(0, 0, r, k.a, r * .94); shape(k.b, p => { p.ellipse(0, r * .1, r * .94, r * .82, 0, .15, Math.PI - .15) })
    for (const [x, y] of [[-.4, -.5], [.05, -.65], [-.1, -.3]]) dot(r * x, r * y, r * .1, '#b87f35')
    eye(r * .5, -r * .16, r * .24); dot(r * .92, r * .16, r * .12, '#d9705f'); shape('#e0a94e', p => p.ellipse(-r * .1, r * .15, r * .24, r * .15, Math.sin(t * 8) * .4, 0, TAU))
  },
  seahorse(s, k, t) {
    c.rotate(Math.sin(t * 2) * .07)
    line(k.a, s * .4, p => { p.moveTo(s * .1, -s * .6); p.bezierCurveTo(-s * .55, -s * .2, s * .5, s * .35, -s * .05, s * .85) })
    line(k.a, s * .22, p => { p.moveTo(-s * .05, s * .85); p.bezierCurveTo(-s * .3, s * 1.35, s * .5, s * 1.45, s * .3, s * 1.02) })
    shape(k.b, p => { p.moveTo(-s * .22, -s * .1); p.lineTo(-s * .75, s * .02 + Math.sin(t * 12) * s * .08); p.lineTo(-s * .15, s * .35) })
    dot(s * .18, -s * .78, s * .34, k.a); line(k.a, s * .2, p => { p.moveTo(s * .3, -s * .74); p.lineTo(s * .8, -s * .6) })
    shape(k.b, p => { p.moveTo(-s * .1, -s); p.lineTo(-s * .02, -s * 1.35); p.lineTo(s * .12, -s * 1.08); p.lineTo(s * .28, -s * 1.38); p.lineTo(s * .36, -s) })
    eye(s * .28, -s * .84, s * .13)
  },
  turtle(s, k, t) {
    const w = Math.sin(t * 2.4) * .5
    for (const [x, y, a, l] of [[s * .42, s * .2, .9 + w, .62], [-s * .5, s * .22, 1.9 - w * .5, .4]]) { c.save(); c.translate(x, y); c.rotate(a); dot(s * l * .6, 0, s * l, k.a, s * .19); c.restore() }
    dot(s * .98, -s * .1, s * .28, k.a, s * .24); eye(s * 1.08, -s * .15, s * .09); smile(s * 1.12, -s * .04, s * .08)
    dot(0, s * .1, s * .84, '#e9d9a6', s * .36)
    shape(k.b, p => { p.moveTo(-s * .88, s * .12); p.bezierCurveTo(-s * .7, -s * .78, s * .7, -s * .78, s * .88, s * .12) })
    line('#5f4725', s * .05, p => { p.moveTo(-s * .3, -s * .48); p.lineTo(-s * .18, s * .08); p.moveTo(s * .3, -s * .48); p.lineTo(s * .18, s * .08); p.moveTo(-s * .72, -s * .16); p.lineTo(s * .72, -s * .16) })
  },
  octopus(s, k, t) {
    for (let i = 0; i < 5; i++) line(i % 2 ? k.b : k.a, s * .24, p => { const x = (i - 2) * s * .3; p.moveTo(x, s * .2); p.quadraticCurveTo(x + Math.sin(t * 4 + i) * s * .35, s * .75, x + Math.sin(t * 4 + i + 1) * s * .4, s * 1.1) })
    dot(0, -s * .2, s * .74, k.a, s * .72); dot(-s * .3, -s * .5, s * .13, '#ffffff55')
    eye(s * .12, -s * .1, s * .18); eye(s * .5, -s * .1, s * .16); smile(s * .34, s * .12, s * .13)
  },
  ray(s, k, t) {
    const w = Math.sin(t * 3) * s * .3
    line(k.a, s * .08, p => { p.moveTo(-s * .5, 0); p.quadraticCurveTo(-s, w * .3, -s * 1.6, -w * .4) })
    shape(k.a, p => { p.moveTo(s * .9, 0); p.quadraticCurveTo(s * .3, -s * .3, -s * .15, -s * .75 - w); p.quadraticCurveTo(-s * .2, -s * .2, -s * .65, 0); p.quadraticCurveTo(-s * .2, s * .2, -s * .15, s * .55 + w); p.quadraticCurveTo(s * .4, s * .3, s * .9, 0) })
    shape(k.b, p => { p.moveTo(s * .86, s * .04); p.quadraticCurveTo(s * .2, s * .32, -s * .5, s * .04) })
    for (const [x, y] of [[-.05, -.35], [-.25, -.12], [.2, -.2]]) dot(s * x, s * y, s * .06, '#ffffff88')
    eye(s * .6, -s * .06, s * .1); smile(s * .7, s * .02, s * .08)
  },
  lantern(s, k, t) {
    draw.fish(s, { ...k, band: null, b: '#22375c' }, t)
    line('#22375c', s * .08, p => { p.moveTo(s * .3, -s * .45); p.quadraticCurveTo(s * .7, -s * 1.2, s * 1.15, -s * .7) })
    dot(s * 1.15, -s * .66, s * .22, k.b); dot(s * 1.15, -s * .66, s * .1, '#fff')
    shape('#fff', p => { for (let i = 0; i < 3; i++) { p.moveTo(s * (.6 + i * .11), s * .2); p.lineTo(s * (.65 + i * .11), s * .34); p.lineTo(s * (.7 + i * .11), s * .18) } })
  },
  sword(s, k, t) {
    const w = Math.sin(t * 12) * s * .1
    shape(k.a, p => { p.moveTo(-s * .8, 0); p.lineTo(-s * 1.2, -s * .5 + w); p.lineTo(-s * 1.02, w * .5); p.lineTo(-s * 1.2, s * .5 + w) })
    shape(k.a, p => { p.moveTo(-s * .1, -s * .2); p.quadraticCurveTo(-s * .05, -s * .75, -s * .3, -s * .8); p.lineTo(s * .4, -s * .2) })
    dot(-s * .1, 0, s * .86, k.a, s * .27); shape(k.b, p => p.ellipse(-s * .1, s * .04, s * .8, s * .2, 0, .1, Math.PI - .1))
    shape(k.a, p => { p.moveTo(s * .6, -s * .12); p.lineTo(s * 1.6, -s * .02); p.lineTo(s * .6, s * .08) }); eye(s * .5, -s * .06, s * .1)
  },
  nautilus(s, k, t) {
    for (let i = 0; i < 4; i++) line('#e7a27c', s * .11, p => { p.moveTo(s * .5, s * (.1 + i * .12)); p.quadraticCurveTo(s * .9, s * (.1 + i * .16), s * 1.12, s * (i * .22) + Math.sin(t * 4 + i) * s * .1) })
    dot(-s * .08, 0, s * .86, k.a)
    c.save(); c.beginPath(); c.arc(-s * .08, 0, s * .86, 0, TAU); c.clip()
    for (let i = 0; i < 6; i++) line(k.b, s * .14, p => { const a = 2.5 + i * .5; p.moveTo(-s * .08, 0); p.quadraticCurveTo(Math.cos(a + .3) * s * .6, Math.sin(a + .3) * s * .6, Math.cos(a) * s, Math.sin(a) * s) })
    c.restore(); dot(-s * .08, 0, s * .2, k.b); eye(s * .55, s * .02, s * .15)
  },
  sunfish(s, k, t) {
    const w = Math.sin(t * 2.2) * s * .12
    shape(k.b, p => { p.moveTo(-s * .5, -s * .5); p.quadraticCurveTo(-s * .4 + w, -s * 1.3, -s * .1 + w, -s * 1.25); p.lineTo(s * .05, -s * .5) })
    shape(k.b, p => { p.moveTo(-s * .5, s * .5); p.quadraticCurveTo(-s * .4 - w, s * 1.3, -s * .1 - w, s * 1.25); p.lineTo(s * .05, s * .5) })
    dot(0, 0, s * .82, k.a, s * .72); shape(k.b, p => { p.moveTo(-s * .62, -s * .52); p.quadraticCurveTo(-s * 1.05, 0, -s * .62, s * .52) })
    for (const [x, y, r] of [[-.2, -.3, .09], [.1, -.42, .06], [-.35, .1, .08], [.05, .3, .07]]) dot(s * x, s * y, s * r, '#ffffff66')
    eye(s * .5, -s * .14, s * .12); dot(s * .8, s * .06, s * .07, '#5d6f80'); shape(k.b, p => p.ellipse(s * .05, s * .05, s * .16, s * .1, w / s, 0, TAU))
  },
}

export function creature(ctx, id, x, y, size, dir, t, gold) {
  c = ctx
  const d = fish[id], look = gold ? { ...d, ...GOLDEN } : d
  c.save(); c.translate(x, y); c.scale(dir, 1)
  draw[d.shape](size, look, t)
  c.restore()
  if (gold) for (let i = 0; i < 3; i++) { const a = t * 1.7 + i * 2.1; star(x + Math.cos(a) * size * 1.3, y + Math.sin(a * 1.3) * size, 3 + Math.sin(t * 6 + i) * 1.5, '#fff6c2') }
}
function star(x, y, r, color) { shape(color, p => { for (let i = 0; i < 8; i++) { const a = i / 8 * TAU, q = i % 2 ? r * .4 : r * 1.6; p.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q) } }) }

function prop(o, clock) {
  const s = o.size
  c.save(); c.translate(o.x, o.y)
  if (o.id === 'shell') {
    dot(0, s * .45, s * .95, '#c98aa8', s * .3)
    shape('#f7b7cf', p => { p.moveTo(-s * .95, s * .35); p.bezierCurveTo(-s * .9, -s, s * .9, -s, s * .95, s * .35) })
    for (const x of [-.45, 0, .45]) line('#d98aad', 2, p => { p.moveTo(s * x * .4, s * .3); p.lineTo(s * x * 1.2, -s * .45) })
    dot(0, s * .34, s * .24, '#fff'); star(s * .1, s * .2, 2 + Math.sin(clock * 4) * 1.2, '#fff')
  } else if (o.id === 'chest') {
    c.fillStyle = '#8a5426'; c.fillRect(-s, -s * .1, s * 2, s * .85)
    shape('#a5682f', p => { p.moveTo(-s, -s * .1); p.bezierCurveTo(-s, -s * .95, s, -s * .95, s, -s * .1) })
    c.fillStyle = '#ffcf40'; c.fillRect(-s, -s * .18, s * 2, s * .16); c.fillRect(-s * .72, -s * .6, s * .16, s * 1.35); c.fillRect(s * .56, -s * .6, s * .16, s * 1.35)
    dot(0, 0, s * .2, '#ffcf40'); star(s * .5, -s * .7, 3 + Math.sin(clock * 4 + o.x) * 2, '#fff6c2')
  } else if (o.kind === 'bubble') {
    dot(0, 0, s, '#d8fbff4d'); line('#eafeffcc', 2.5, p => p.arc(0, 0, s, 0, TAU)); dot(-s * .35, -s * .35, s * .2, '#ffffffcc')
    // 旁边带两个小气泡，一看就是一串气，不用写字
    for (const [x, y, r] of [[.95, -.95, .34], [-.8, -1.25, .22]]) {
      const by = s * y + Math.sin(clock * 2.4 + x * 5) * 3
      dot(s * x, by, s * r, '#d8fbff4d'); line('#eafeffcc', 2, p => p.arc(s * x, by, s * r, 0, TAU)); dot(s * (x - r * .35), by - s * r * .35, s * r * .22, '#ffffffcc')
    }
  } else if (o.kind === 'jelly') {
    const w = Math.sin(o.t * 3) * .1
    for (let i = 0; i < 5; i++) line('#ff9bd6b0', 3, p => { const x = (i - 2) * s * .32; p.moveTo(x, 0); p.bezierCurveTo(x + Math.sin(o.t * 3 + i) * 8, s * .6, x - Math.sin(o.t * 3 + i) * 8, s, x, s * 1.6) })
    shape('#ff7ac8d9', p => { p.moveTo(-s * (1 + w), s * .1); p.bezierCurveTo(-s * (1 + w), -s * 1.2, s * (1 + w), -s * 1.2, s * (1 + w), s * .1); p.quadraticCurveTo(0, s * .35, -s * (1 + w), s * .1) })
    dot(-s * .28, -s * .15, s * .1, '#5b1546'); dot(s * .28, -s * .15, s * .1, '#5b1546'); dot(-s * .35, -s * .55, s * .14, '#ffffff70')
  } else if (o.kind === 'shark') {
    c.scale(o.dir, 1)
    const w = Math.sin(o.t * (o.chase > 0 ? 11 : 4)) * s * .1
    shape('#5d7687', p => { p.moveTo(-s * .8, 0); p.lineTo(-s * 1.35, -s * .55 + w); p.lineTo(-s * 1.12, w); p.lineTo(-s * 1.3, s * .4 + w) })
    shape('#5d7687', p => { p.moveTo(-s * .2, -s * .3); p.lineTo(-s * .22, -s * .85); p.lineTo(s * .3, -s * .3) })
    dot(0, 0, s, '#6d8899', s * .38); shape('#e6eff3', p => p.ellipse(s * .02, s * .05, s * .95, s * .3, 0, .1, Math.PI - .1))
    shape('#5d7687', p => { p.moveTo(s * .15, s * .12); p.lineTo(-s * .15, s * .62); p.lineTo(-s * .18, s * .15) })
    eye(s * .62, -s * .1, s * .09); line('#38505f', 2.5, p => { p.moveTo(s * .9, s * .1); p.quadraticCurveTo(s * .7, s * .24, s * .5, s * .16) })
    if (o.chase > 0) { c.scale(o.dir, 1); c.fillStyle = '#ff4b3e'; c.font = '900 34px sans-serif'; c.textAlign = 'center'; c.fillText('!', 0, -s * .95) }
  }
  c.restore()
}

export function submarine(ctx, x, y, face, tilt, clock, turbo) {
  c = ctx
  c.save(); c.translate(x, y); c.scale(face, 1); c.rotate(tilt)
  c.save(); c.translate(-46, 2); c.scale(1, Math.cos(clock * (turbo ? 26 : 8))); dot(0, 0, 5, '#ffc23d', 17); c.restore()
  c.fillStyle = '#33535f'; c.fillRect(-46, -3, 12, 9)
  shape('#c93d25', p => { p.moveTo(-32, -8); p.lineTo(-46, -24); p.lineTo(-24, -18) })
  c.fillStyle = '#e8573a'; c.beginPath(); c.roundRect(-13, -36, 27, 20, 7); c.fill()
  line('#33535f', 5, p => { p.moveTo(6, -34); p.lineTo(6, -46); p.lineTo(16, -46) })
  dot(0, 0, 40, '#f0623f', 25); shape('#d1482a', p => p.ellipse(0, 3, 39, 21, 0, .15, Math.PI - .15)); dot(-10, -14, 15, '#ffffff40', 4, -.15)
  dot(12, -3, 17, '#ffd45c'); dot(12, -3, 13, '#bdeef5')
  // 船长是只猫
  c.save(); c.beginPath(); c.arc(12, -3, 13, 0, TAU); c.clip()
  shape('#f7a94a', p => { p.moveTo(2, -3); p.lineTo(3, -13); p.lineTo(10, -7); p.lineTo(15, -7); p.lineTo(22, -13); p.lineTo(22, -3) }); dot(12, 3, 11, '#f7a94a', 10)
  const blink = clock % 4 < .12 ? .3 : 1.7
  dot(8.5, 0, 1.5, '#2b2118', blink); dot(16, 0, 1.5, '#2b2118', blink); dot(12.3, 4, 1.4, '#d9605a', 1); c.restore()
  dot(5, -10, 3.2, '#ffffffa0'); dot(-18, 0, 4.5, '#ffd45c'); dot(-18, 0, 2.6, '#8fd3de')
  c.fillStyle = '#ffd45c'; c.beginPath(); c.roundRect(34, 6, 11, 10, 3); c.fill()
  c.restore()
}

// —— 固定背景：岩壁、珊瑚、沉船 ——
const rand = i => { const v = Math.sin(i * 127.1 + 11.7) * 43758.5453; return v - Math.floor(v) }
const decor = Array.from({ length: 150 }, (_, i) => ({
  side: i % 2 ? 1 : -1, y: 160 + rand(i) * (FLOOR * M - 200), size: .6 + rand(i + 500) * .9, kind: Math.floor(rand(i + 900) * 3), t: rand(i + 70) * 9,
})).sort((a, b) => a.y - b.y)
const wall = y => 46 + Math.sin(y / 170) * 26 + Math.sin(y / 61) * 13
const SKY = [[0, [120, 219, 226]], [40, [62, 184, 208]], [110, [32, 128, 178]], [170, [28, 88, 146]], [260, [24, 55, 108]], [350, [20, 34, 78]]]
function water(m) {
  let i = SKY.findIndex(([d]) => d >= m)
  if (i <= 0) i = i < 0 ? SKY.length - 1 : 1
  const [a, p] = SKY[i - 1], [b, q] = SKY[i], k = Math.max(0, Math.min(1, (m - a) / (b - a)))
  return `rgb(${p.map((v, j) => Math.round(v + (q[j] - v) * k))})`
}

function plant(d, clock) {
  const y = d.y, x = d.side < 0 ? wall(y) - 6 : WIDTH - wall(y) + 6, reef = y < 1500
  c.save(); c.translate(x, y); c.scale(-d.side * d.size, d.size)
  if (reef && d.kind === 0) for (let i = 0; i < 4; i++) line(['#ff7d8f', '#ff9f5b', '#e868b0'][i % 3], 9, p => { p.moveTo(0, i * 5); p.quadraticCurveTo(24, i * 7 - 10, 26 + i * 8, -34 + i * 15) })
  else if (reef && d.kind === 1) { dot(12, 0, 24, '#ffc857', 19); for (let i = 0; i < 5; i++) dot(4 + i * 5, -8 + i % 2 * 11, 2.4, '#e09a2b') }
  else for (let i = 0; i < 3; i++) line(reef ? '#3fb07a' : '#2d6f78', 7, p => { p.moveTo(i * 7, 10); p.quadraticCurveTo(22 + Math.sin(clock + d.t + i) * 9, -20, 14 + i * 12 + Math.sin(clock + d.t + i) * 14, -58 + i * 9) })
  c.restore()
}
function wreck(x, y, s, turn) {
  c.save(); c.translate(x, y); c.scale(s, s); c.rotate(turn)
  line('#163a5c', 12, p => { p.moveTo(-60, -70); p.lineTo(-75, -290); p.moveTo(90, -70); p.lineTo(80, -230); p.moveTo(-125, -215); p.lineTo(-20, -225) })
  shape('#1a4163', p => { p.moveTo(-250, -100); p.lineTo(240, -80); p.lineTo(300, -120); p.quadraticCurveTo(270, 60, 160, 85); p.lineTo(-170, 85); p.quadraticCurveTo(-240, 30, -250, -100) })
  shape('#0f2b48', p => { p.moveTo(-60, 85); p.lineTo(-90, 10); p.lineTo(-30, 25); p.lineTo(-5, -15); p.lineTo(40, 40); p.lineTo(50, 85) })
  for (const px of [-190, -130, 110, 170]) { dot(px, -40, 14, '#2b5f86'); dot(px, -40, 9, '#0f2b48') }
  c.restore()
}

export function scene(ctx, w, h, dive, clock, pops) {
  c = ctx
  const s = dive.sub, zoom = Math.min(w / 600, h / 680), vw = w / zoom, vh = h / zoom
  const cx = vw >= WIDTH ? (WIDTH - vw) / 2 : Math.max(0, Math.min(WIDTH - vw, s.x - vw / 2))
  const cy = Math.max(-vh * .42, Math.min(FLOOR * M + 130 - vh, s.y - vh * .47))
  c.save(); c.scale(zoom, zoom)
  const g = c.createLinearGradient(0, 0, 0, vh)
  for (let i = 0; i <= 4; i++) g.addColorStop(i / 4, water(Math.max(0, cy + vh * i / 4) / M))
  c.fillStyle = g; c.fillRect(0, 0, vw, vh)
  // 光柱
  if (cy < 900) for (let i = 0; i < 6; i++) {
    const x = ((i * 260 - cx * .4) % (vw + 400) + vw + 400) % (vw + 400) - 200
    c.fillStyle = `rgba(255,255,255,${.1 * (1 - Math.max(0, cy) / 900)})`
    c.beginPath(); c.moveTo(x, -cy); c.lineTo(x + 55, -cy); c.lineTo(x - 90, vh); c.lineTo(x - 230, vh); c.fill()
  }
  c.translate(-cx, -cy)
  const seen = (x, y, r) => x > cx - r && x < cx + vw + r && y > cy - r && y < cy + vh + r
  if (seen(700, 2450, 420)) wreck(700, 2450, 1, .12)
  if (seen(1450, 3480, 460)) wreck(1450, 3480, 1.15, -.08)

  // 岩壁和海底
  const top = Math.max(0, cy - 20), end = cy + vh + 20, rock = y => y < 1500 ? '#2c6f86' : '#17395c'
  for (const side of [0, 1]) shape(rock(cy + vh / 2), p => {
    const e = side ? WIDTH : 0, far = side ? WIDTH + 2000 : -2000
    p.moveTo(far, top); for (let y = top; y <= end; y += 24) p.lineTo(e + (side ? -1 : 1) * wall(y), y); p.lineTo(far, end)
  })
  for (const d of decor) if (d.y > cy - 90 && d.y < cy + vh + 90) plant(d, clock)
  if (cy + vh > FLOOR * M) shape('#10294a', p => { p.moveTo(-2000, 5000); for (let x = -2000; x <= WIDTH + 2000; x += 40) p.lineTo(x, FLOOR * M + 62 + Math.sin(x / 90) * 16); p.lineTo(WIDTH + 2000, 5000) })

  // 水面和母船
  if (cy < 30) {
    c.fillStyle = '#ffe9c7'; c.fillRect(cx, cy, vw, -cy)
    dot(cx + vw * .8, -vh * .28, 42, '#ffb25c')
    for (let i = 0; i < 4; i++) { const x = cx + ((i * 330 + clock * 7) % (vw + 200)) - 100, y = -vh * .3 + i % 2 * 60; dot(x, y, 40, '#fff', 15); dot(x + 24, y - 12, 25, '#fff', 15) }
    c.save(); c.translate(WIDTH / 2 - 190, Math.sin(clock * 1.4) * 4)
    c.fillStyle = '#fff'; c.fillRect(-40, -82, 74, 44); c.fillStyle = '#8fd3de'; c.fillRect(-28, -72, 20, 18); c.fillRect(2, -72, 20, 18)
    line('#33535f', 5, p => { p.moveTo(45, -40); p.lineTo(45, -125) }); shape('#f0623f', p => { p.moveTo(48, -124); p.lineTo(92, -111); p.lineTo(48, -98) })
    shape('#33535f', p => { p.moveTo(-108, -40); p.lineTo(112, -40); p.lineTo(78, 18); p.lineTo(-82, 18) }); c.fillStyle = '#ffd45c'; c.fillRect(-104, -40, 212, 8); c.restore()
    const skin = c.createLinearGradient(0, 0, 0, 60)
    skin.addColorStop(0, water(0)); skin.addColorStop(1, water(0).replace('rgb', 'rgba').replace(')', ',0)'))
    shape(skin, p => { p.moveTo(cx - 9, 60); for (let x = cx - 9; x <= cx + vw + 20; x += 14) p.lineTo(x, Math.sin(x / 42 + clock * 2) * 5); p.lineTo(cx + vw + 20, 60) })
    line('#e8ffff', 4, p => { for (let x = cx - 9; x <= cx + vw + 20; x += 14) p.lineTo(x, Math.sin(x / 42 + clock * 2) * 5) })
  }

  for (const o of dive.things) if (seen(o.x, o.y, 110)) {
    if (o.kind === 'fish') creature(c, o.id, o.x, o.y, o.size, o.dir, o.t, o.gold)
    else prop(o, clock)
  }
  // 船壳极限
  const limit = dive.limit * M
  if (dive.limit < FLOOR && limit < cy + vh + 40) {
    c.setLineDash([16, 12]); line('#ffd45ccc', 4, p => { p.moveTo(cx, limit + 34); p.lineTo(cx + vw, limit + 34) }); c.setLineDash([])
    c.fillStyle = '#ffe9a8'; c.font = '700 17px "Microsoft YaHei UI",sans-serif'; c.textAlign = 'center'; c.textBaseline = 'top'; c.fillText('水压太大，升级船壳可以继续下潜', cx + vw / 2, limit + 46)
  }
  if (!s.safe || Math.floor(clock * 12) % 2) {
    line('#ffffff30', 2, p => p.arc(s.x, s.y, dive.reach + 6, 0, TAU))
    submarine(c, s.x, s.y, s.face, Math.max(-.4, Math.min(.4, s.vy / 500)), clock, Math.hypot(s.vx, s.vy) > 40)
  }

  // 越深越暗，灯照亮潜艇周围
  const dark = Math.max(0, Math.min(.78, (s.y / M - 85) / 170))
  if (dark) {
    const r = dive.light, l = c.createRadialGradient(s.x, s.y, r * .55, s.x, s.y, r * 1.5)
    l.addColorStop(0, 'rgba(6,14,44,0)'); l.addColorStop(1, `rgba(6,14,44,${dark})`)
    c.fillStyle = l; c.fillRect(cx - 5, Math.max(cy, 0), vw + 10, vh + 10)
    for (const o of dive.things) if (seen(o.x, o.y, 60)) {
      const color = o.gold ? '#ffd43b' : fish[o.id]?.glow ?? (o.kind === 'bubble' ? '#c9fbff' : o.kind === 'jelly' ? '#ff8ed3' : null)
      if (!color) continue
      const r2 = o.size * 2.4, q = c.createRadialGradient(o.x, o.y, 2, o.x, o.y, r2)
      q.addColorStop(0, color + '50'); q.addColorStop(1, color + '00'); c.fillStyle = q; c.fillRect(o.x - r2, o.y - r2, r2 * 2, r2 * 2)
    }
  }
  c.textAlign = 'center'; c.textBaseline = 'middle'
  for (const p of pops) {
    c.globalAlpha = Math.min(1, p.life * 2); c.font = `800 ${p.size ?? 21}px "Microsoft YaHei UI",sans-serif`
    c.lineWidth = 5; c.strokeStyle = '#0b2f42'; c.lineJoin = 'round'; c.strokeText(p.text, p.x, p.y - 34 - (1.2 - p.life) * 34); c.fillStyle = p.color; c.fillText(p.text, p.x, p.y - 34 - (1.2 - p.life) * 34)
  }
  c.globalAlpha = 1
  c.restore()
  return { x: (s.x - cx) * zoom, y: (s.y - cy) * zoom }
}

// —— 水族馆 ——
export function tank(ctx, w, h, residents, clock) {
  c = ctx
  const g = c.createLinearGradient(0, 0, 0, h)
  g.addColorStop(0, '#8fe3e6'); g.addColorStop(1, '#2f94bb'); c.fillStyle = g; c.fillRect(0, 0, w, h)
  for (let i = 0; i < 4; i++) { c.fillStyle = '#ffffff1f'; c.beginPath(); const x = w * (.1 + i * .27); c.moveTo(x, 0); c.lineTo(x + 40, 0); c.lineTo(x - 30, h); c.lineTo(x - 110, h); c.fill() }
  shape('#f2d9a0', p => { p.moveTo(0, h); for (let x = 0; x <= w + 20; x += 20) p.lineTo(x, h - 20 - Math.sin(x / 60) * 6); p.lineTo(w, h) })
  for (let i = 0; i < Math.ceil(w / 85); i++) {
    const x = 26 + i * 85 + rand(i) * 30
    if (i % 3 === 1) { dot(x, h - 22, 20, '#ff8fa0', 15); dot(x + 15, h - 20, 13, '#ffb06b', 11) }
    else for (let j = 0; j < 3; j++) line(['#37a873', '#56c28a', '#2c8f66'][j], 6, p => { p.moveTo(x + j * 8, h - 16); p.quadraticCurveTo(x + j * 8 + Math.sin(clock + i + j) * 9, h - 45, x + j * 8 + Math.sin(clock + i + j) * 13, h - 62 - rand(i * 3 + j) * 34) })
  }
  residents.forEach((r, i) => {
    const d = fish[r.id], size = Math.min(d.size * .95, h * .16), span = Math.max(40, w - size * 3.4), v = (12 + rand(i + 3) * 16) / span
    const phase = (rand(i + 21) * 2 + clock * v) % 2, dir = phase < 1 ? 1 : -1
    const x = size * 1.7 + (phase < 1 ? phase : 2 - phase) * span, y = h * (.17 + rand(i + 55) * .53) + Math.sin(clock * .9 + i) * 6
    creature(c, r.id, x, y, size, dir, clock + i, r.gold)
  })
  for (let i = 0; i < 9; i++) { const y = h - ((clock * 22 + i * 47) % (h + 20)); dot(w * rand(i + 200) + Math.sin(clock * 2 + i) * 4, y, 2 + rand(i) * 3, '#ffffff80') }
}

export function portrait(canvas, id, known, gold) {
  const w = canvas.width, h = canvas.height, ctx = canvas.getContext('2d'), d = fish[id]
  ctx.clearRect(0, 0, w, h)
  creature(ctx, id, w * (d.shape === 'sword' ? .44 : d.shape === 'ray' ? .56 : .5), h * (d.shape === 'seahorse' ? .46 : .5), h * ({ sword: .3, ray: .33, sunfish: .33, seahorse: .32, turtle: .34, octopus: .36 }[d.shape] ?? .33), 1, 1, gold)
  if (!known) { ctx.globalCompositeOperation = 'source-in'; ctx.fillStyle = '#9dbcc4'; ctx.fillRect(0, 0, w, h); ctx.globalCompositeOperation = 'source-over' }
}
export function treasure(canvas, id) {
  c = canvas.getContext('2d')
  prop({ kind: 'loot', id, x: canvas.width / 2, y: canvas.height * .55, size: canvas.height * .36 }, 1)
}
