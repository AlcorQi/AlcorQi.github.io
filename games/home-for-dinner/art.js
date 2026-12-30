import { level, notes } from './data.js'
import { c, use, TAU, hash, mix, clamp, ease, rect, line, oval, shape, write } from './brush.js'
import { child, elbow, hand } from './people.js'
import { scene2, lights2, tube } from './art2.js'

// 画面分四层：中间调的场景 → 一层厚厚的暗，在灯下挖开 → 停电 → 前景、灰尘和颗粒。
const LAMPS = [1000, 1330, 1640, 2560, 2960, 3330, 3700, 4140, 4490, 4685]
const STAIR_LAMPS = [[5120, -372], [5390, -372], [5660, -372], [6030, -372], [6350, -372], [6630, -372], [6970, -640]]
const WINDOWS = [1530, 2300, 4310, 4820, 5900]
let shade, grain

// —— 院子 ——
function yard(t) {
  const sky = c.createLinearGradient(0, -900, 0, 0)
  sky.addColorStop(0, '#26343c'); sky.addColorStop(.55, '#5a6460'); sky.addColorStop(.85, '#a98a62'); sky.addColorStop(1, '#6d5c48')
  rect(-1200, -1400, 1960, 1400, sky)
  // 远处的楼，只有零星几扇窗亮着
  for (let i = 0; i < 6; i++) {
    const x = -700 + i * 215, h = 210 + hash(i) * 190
    rect(x, -h, 170, h, i % 2 ? '#3d4442' : '#343c3c')
    for (let a = 0; a < 5; a++) for (let b = 0; b < h / 46 - 1; b++) rect(x + 16 + a * 30, -h + 18 + b * 46, 15, 22, hash(i * 90 + a * 9 + b) > .93 ? '#d9a552' : '#2b3231')
  }
  line([[-700, -330], [-100, -286], [330, -352], [720, -300]], 2, '#20282a')
  // 晾衣绳上忘了收的小衣服
  line([[60, -205], [200, -188], [350, -204]], 1.5, '#20282a')
  for (const [x, w, h, col] of [[120, 30, 34, '#4b5a60'], [185, 22, 40, '#5e4c44'], [246, 34, 30, '#425a70']]) { const s = Math.sin(t * 1.3 + x) * 3; shape([[x, -196], [x + w, -194], [x + w + s, -194 + h], [x + s, -196 + h]], col) }
  line([[60, -215], [60, 0]], 6, '#2a2f2e'); line([[350, -214], [350, 0]], 6, '#2a2f2e')
  // 楼的外墙
  rect(560, -1400, 180, 1400, '#4a4a42'); rect(560, -1400, 8, 1400, '#5d5c50')
  for (let y = -1300; y < -480; y += 150) { rect(592, y, 74, 92, '#262d2d'); rect(626, y, 5, 92, '#4a4a42') }
  rect(592, -1150, 74, 92, '#ffc65c'); rect(626, -1150, 5, 92, '#4a4a42')
  rect(604, -330, 64, 34, '#7d3a30'); write('七号楼', 636, -312, 18, '#e4d6b4')
}

// —— 楼道 ——
const floorAt = x => x < 6700 ? 0 : x > 7196 ? -352 : -(x - 6700) / 496 * 352
function walls(a, b) {
  a = Math.max(a, 734); if (a >= b) return
  rect(a, -1300, b - a, 1300, '#807960')
  // 老楼的绿墙裙
  c.beginPath(); c.moveTo(a, 0)
  const xs = [a, ...[6700, 7196].filter(x => x > a && x < b), b]
  for (const x of xs) c.lineTo(x, floorAt(x) - 205)
  c.lineTo(b, 0); c.closePath(); c.fillStyle = '#4b6b58'; c.fill()
  line(xs.map(x => [x, floorAt(x) - 205]), 5, '#36503f', 'butt')
  line(xs.map(x => [x, floorAt(x) - 8]), 16, '#2f3b35', 'butt')
  // 水渍和掉皮
  for (let i = Math.floor(a / 130); i < b / 130; i++) {
    const x = i * 130 + hash(i) * 90, y = floorAt(x) - 70 - hash(i + .3) * 310, r = 14 + hash(i + .6) * 40
    c.globalAlpha = .28; oval(x, y, r, r * .7, hash(i + .2) > .5 ? '#5c5744' : '#a39b7f', hash(i) * 3); c.globalAlpha = 1
    if (hash(i + .8) > .6) line([[x, y], [x + 8, y + 26], [x - 3, y + 50], [x + 11, y + 84]], 1.4, '#3b4237')
  }
  rect(a, level.top - 30, Math.max(0, Math.min(b, 6640) - a), 30, '#2b2f2a')
  if (b > 6700) rect(Math.max(a, 6640), -930, b - Math.max(a, 6640), 30, '#2b2f2a')
  line([[a, -432], [Math.min(b, 6640), -432]], 13, '#4d4b3d', 'butt'); line([[a, -412], [Math.min(b, 6640), -412]], 6, '#5e4a38', 'butt')
}
function doorway(x, y, label, open = 0) {
  rect(x - 78, y - 330, 156, 330, '#2e2a22'); rect(x - 68, y - 320, 136, 320, open ? '#120d08' : '#574636')
  if (!open) { rect(x - 52, y - 300, 104, 120, '#4a3b2d'); rect(x - 52, y - 158, 104, 130, '#4a3b2d'); oval(x + 50, y - 160, 6, 6, '#8d7c57') }
  write(label, x, y - 352, 22, '#d6cba8')
}
function bicycle(x, s = 1) {
  c.save(); c.translate(x, 0); c.scale(s, s)
  const k = '#232825'
  for (const wx of [0, 190]) {
    c.beginPath(); c.arc(wx, -72, 70, 0, TAU); c.lineWidth = 6; c.strokeStyle = k; c.stroke()
    for (let i = 0; i < 9; i++) line([[wx, -72], [wx + Math.cos(i * .7) * 68, -72 + Math.sin(i * .7) * 68]], 1, '#3a403b')
  }
  line([[0, -72], [62, -160], [166, -162], [86, -72], [62, -160]], 6, k); line([[0, -72], [86, -72]], 5, k); line([[190, -72], [160, -190], [186, -204]], 6, k); line([[62, -160], [54, -184]], 5, k)
  oval(50, -190, 27, 8, k); c.restore()
}
function wallThings(f, t, a, b) {
  const see = (x, r = 200) => x > a - r && x < b + r
  for (const x of WINDOWS) if (see(x)) {
    rect(x - 46, -372, 92, 122, '#2c312c'); rect(x - 38, -364, 76, 106, '#6d8790'); rect(x - 3, -364, 6, 106, '#2c312c'); rect(x - 38, -316, 76, 5, '#2c312c')
    for (let i = 0; i < 5; i++) rect(x - 34 + i * 15, -364, 3, 106, '#2c312c')
  }
  if (see(840)) { // 信箱
    for (let i = 0; i < 12; i++) { const x = 790 + i % 4 * 42, y = -292 + Math.floor(i / 4) * 40; rect(x, y, 38, 36, '#3c5142'); rect(x + 7, y + 9, 24, 4, '#1b231e'); if (i === 6) for (let j = 0; j < 5; j++) { c.save(); c.translate(x + 19, y + 9); c.rotate(-.5 + j * .24); rect(-9, -20, 18, 22, j % 2 ? '#c9bd99' : '#b3a783'); c.restore() } }
  }
  if (see(1160, 320)) bicycle(1070)
  if (see(1240)) { rect(1206, -300, 70, 52, '#38443d'); rect(1214, -290, 24, 22, '#88886c'); rect(1244, -290, 24, 22, '#88886c'); line([[1226, -248], [1226, -205]], 3, '#2a302b') }
  if (see(1730)) doorway(1740, 0, '101')
  if (see(2215)) { // 钟，永远六点十分
    oval(2215, -330, 30, 30, '#33382f'); oval(2215, -330, 25, 25, '#cfc7a8'); line([[2215, -330], [2215, -313]], 3.5, '#22241f'); line([[2215, -330], [2233, -319]], 2.5, '#22241f')
  }
  if (see(5260)) doorway(5300, 0, '103'); if (see(6300)) doorway(6290, 0, '104')
  if (see(2380)) { rect(2292, -190, 1, 1, '#000'); rect(2352, -290, 58, 78, '#c8bea0'); rect(2352, -290, 58, 20, '#843c30'); write('三十', 2381, -248, 22, '#3a3228') }
  if (see(4700)) { rect(4612, -238, 112, 6, '#3a2f22'); line([[level.key.x, -236], [level.key.x, -222]], 2.5, '#8d8568') }
  for (const n of notes) if (see(n.x)) {
    c.save(); c.translate(n.x, n.y); c.rotate(n.tilt)
    const w = n.text.length * 15 + 16
    rect(-w / 2, -17, w, 34, '#d9cfa6'); rect(-14, -23, 28, 11, '#b9b28f88'); write(n.text, 0, 1, 17, '#2f3440'); c.restore()
  }
  if (see(7580, 420)) {
    // 身高刻度，画到六岁就没有了
    line([[7435, -352], [7435, -470]], 3, '#2f3b35')
    ;[['三岁', 16], ['四岁', 26], ['五岁', 36], ['六岁', 46]].forEach(([s, h]) => { const y = -352 - h; line([[7428, y], [7446, y]], 1.6, '#d8cda9'); write(s, 7462, y, 10, '#d8cda9') })
    const glow = .8 + .2 * Math.sin(t * 7) * Math.sin(t * 3.1)
    rect(7562, -682, 176, 330, '#2e2a22'); rect(7574, -670, 152, 318, `rgba(255,205,120,${glow})`)
    // 门里有一条太长的手臂，在写字
    const w = Math.sin(t * 2.2) * 16
    line([[7726, -545], [7675, -600 + w * .4], [7630 + w, -560]], 11, '#1a120a'); for (let i = 0; i < 4; i++) line([[7630 + w, -560], [7614 + w + i * 5, -545 + i * 3]], 3.4, '#1a120a')
    write('二 楼', 7650, -708, 24, '#e0d3ab')
  }
}
// —— 水房 ——
function washroom(f, t, a, b) {
  const l = Math.max(a, 2720), r = Math.min(b, 3460)
  if (l < r) {
    rect(l, -205, r - l, 197, '#8b9a8c')
    for (let y = -205; y < -8; y += 28) rect(l, y, r - l, 1.6, '#5f6f64')
    for (let x = Math.ceil(l / 28) * 28; x < r; x += 28) { rect(x, -205, 1.6, 197, '#5f6f64'); for (let j = 0; j < 7; j++) if (hash(x + j * 7) > .86) rect(x + 2, -203 + j * 28, 25, 25, hash(x + j) > .5 ? '#57675c' : '#a3ad99') }
    rect(l, -212, r - l, 8, '#3d5245')
  }
  if (b > 2690 && a < 2740) { rect(2708, level.top, 16, 470, '#3a4a41'); write('水 房', 2790, -340, 22, '#d6cba8') }
  if (b > 3440 && a < 3480) rect(3456, level.top, 16, 470, '#3a4a41')
  level.taps.forEach((x, i) => {
    if (x < a - 60 || x > b + 60) return
    line([[x, -412], [x, -96]], 7, '#5e5a48', 'butt'); line([[x, -96], [x + 14, -96], [x + 14, -84]], 7, '#8b8468'); line([[x - 9, -106], [x + 9, -106]], 5, i ? '#a84a3c' : '#4a6d8c')
    const w = f.water[i], pour = w > 0 && (w > 1.2 || Math.sin(t * 30) > 0)
    if (pour) {
      c.globalAlpha = .75; line([[x + 14, -80], [x + 14 + Math.sin(t * 20), -4]], 5, '#bfe0e6', 'butt'); line([[x + 13, -80], [x + 13, -4]], 1.6, '#fff', 'butt')
      for (let j = 0; j < 7; j++) { const q = (t * 2.4 + j / 7) % 1; oval(x + 14 + (hash(j) - .5) * 52 * q, -4 - Math.sin(q * Math.PI) * 15, 1.8, 1.8, '#d8f0f2') }
      for (let j = 0; j < 3; j++) { const q = (t * .7 + j / 3) % 1; c.globalAlpha = .28 * (1 - q); c.beginPath(); c.ellipse(x + 14, -2, level.hush * q, level.hush * q * .2, 0, Math.PI, TAU); c.lineWidth = 2; c.strokeStyle = '#a9dbe4'; c.stroke() }
      c.globalAlpha = 1
    } else { const q = (t * .6 + i * .4) % 1; oval(x + 14, -80 + q * q * 78, 1.5, 2.6, '#bfe0e6') }
  })
  // 102 的门虚掩着：桌上摆着两只碗
  if (a < 3620 && b > 3460) {
    rect(3478, -330, 132, 330, '#2e2a22'); rect(3487, -321, 114, 321, '#d79a4c'); rect(3487, -321, 114, 210, '#c4863d')
    rect(3520, -86, 74, 7, '#4a2f1a'); line([[3530, -80], [3530, 0]], 5, '#4a2f1a', 'butt'); line([[3586, -80], [3586, 0]], 5, '#4a2f1a', 'butt')
    for (const x of [3540, 3573]) { shape([[x - 11, -98], [x + 11, -98], [x + 6, -86], [x - 6, -86]], '#f3e6c6'); for (let j = 0; j < 2; j++) { const q = (t * .35 + j * .5 + x) % 1; c.globalAlpha = .4 * (1 - q); oval(x + Math.sin(q * 6 + j) * 4, -102 - q * 34, 4 + q * 5, 5, '#fff2d6') } c.globalAlpha = 1 }
    shape([[3478, -330], [3516, -316], [3516, 8], [3478, 0]], '#574636'); oval(3508, -150, 4, 5, '#8d7c57'); write('102', 3544, -350, 22, '#d6cba8')
  }
}
function ear(x, y, s, side, d, t) {
  c.save(); c.translate(x, y); c.rotate(side * .1 + (d > .05 ? Math.sin(t * 36) * d * .09 : Math.sin(t * .8 + x) * .02)); c.scale(s * side * (1 + d * .2), s * (1 + d * .2))
  const skin = d > .4 ? '#a87f6a' : '#8e8369'
  oval(3, 6, 27, 40, '#6a624c', .1)
  c.beginPath(); c.moveTo(-10, -24); c.bezierCurveTo(6, -50, 38, -36, 31, -4); c.bezierCurveTo(27, 14, 14, 20, 12, 36); c.bezierCurveTo(6, 50, -10, 42, -10, 28); c.closePath(); c.fillStyle = skin; c.fill()
  c.beginPath(); c.moveTo(-2, -22); c.bezierCurveTo(11, -38, 27, -28, 23, -6); c.bezierCurveTo(19, 8, 8, 14, 5, 25); c.lineWidth = 4.5; c.strokeStyle = '#594c3e'; c.stroke(); oval(3, 4, 7, 11, '#130c0a'); c.restore()
}
function ears(f, t, a, b) {
  for (const e of f.ears) if (e.x > a - 120 && e.x < b + 120) {
    const side = Math.sign(f.kid.x - e.x) || 1
    ear(e.x, -168, 1, side, e.doubt, t); ear(e.x - 56, -226, .62, side, e.doubt * .8, t + 1); ear(e.x + 52, -250, .72, side, e.doubt * .8, t + 2); ear(e.x + 40, -118, .42, side, e.doubt * .6, t + 3)
  }
}
function toy(x, y, t, wind) {
  c.save(); c.translate(x, y); if (wind) c.rotate(Math.sin(t * 40) * .05)
  oval(0, -7, 12, 8, '#3f9150'); oval(0, -4.5, 11, 4.5, '#d9cf8a'); oval(7, -13, 4, 4, '#3f9150'); oval(8, -13.5, 2.2, 2.2, '#f6efcf'); oval(8.6, -13.5, 1.1, 1.1, '#111'); line([[-9, -3], [-14, 0], [-4, 0]], 3, '#2f7440'); line([[8, -2], [12, 0]], 3, '#2f7440'); oval(-2, -9, 2, 1.5, '#e6c25e')
  c.save(); c.translate(-12, -10); c.scale(wind ? Math.cos(t * 14) : 1, 1); line([[0, 0], [-6, -4]], 2, '#c9b26a'); line([[0, 0], [-6, 4]], 2, '#c9b26a'); c.restore(); c.restore()
}
function groping(f, t, lost) {
  const { x: hx, y: hy } = level.hatch, h = f.hand, g = f.frog
  let x = h.x, y = -13, curl = .15 + .15 * Math.sin(t * 5), show = true
  if (h.state === 'lift') { const q = ease(clamp((h.t - .25) / 1)); x = mix(h.x, hx, q); y = mix(-13, hy + 6, q); curl = 1 }
  if (h.state === 'away' || h.state === 'gone') show = false
  if (h.state === 'back') { const q = h.t < 1.5 ? ease(h.t / 1.5) : 1 - ease((h.t - 1.5) / .7) * .5; x = mix(hx, level.frog, q); y = mix(hy + 6, -20, q); curl = h.t < 1.5 ? 1 : .2 }
  let up
  if (lost?.why === 'hand') { const q = ease(clamp((lost.t - .4) / .9)); x = mix(mix(h.x, f.kid.x, clamp(lost.t / .25)), hx, q); y = mix(-30, hy, q); curl = clamp(lost.t / .3); up = { x, y: y + 34 } }
  rect(hx - 46, hy - 40, 92, 78, '#2e2a22'); rect(hx - 38, hy - 32, 76, 62, '#090b0a')
  if (!show) { if (h.state === 'away') for (let i = 0; i < 4; i++) line([[hx - 16 + i * 9, hy + 24], [hx - 17 + i * 9, hy + 38 + Math.sin(t * 3 + i) * 2]], 4.4, '#8d8271') } else {
    const e = elbow(hx, hy + 6, x, y, 118, x < hx ? -1 : 1)
    line([[hx, hy + 6], e, [x, y]], 25, '#39423f'); oval(e[0], e[1], 13, 13, '#414b47')
    if (['lift'].includes(h.state) || h.state === 'back' && h.t < 1.5) toy(x, y + 20, t)
    hand(x, y, Math.atan2(y - e[1], x - e[0]) * .55 + (x < hx ? 1.5 : .2), .95, curl)
  }
  rect(hx - 50, hy + 32, 100, 9, '#4a4334')
  if (g.state !== 'held') toy(g.x, g.y, t, g.state === 'wind'); else if (h.state === 'back' && h.t >= 1.5) toy(level.frog, 0, t)
  return up
}
function lamp(x, y, on, t) {
  line([[x, y - 100], [x, y - 14]], 2, '#1d211e'); shape([[x - 24, y], [x + 24, y], [x + 9, y - 16], [x - 9, y - 16]], '#26302b')
  oval(x, y + 3, 7, 7, on > .1 ? '#ffe9b0' : '#4c4b41')
}

// —— 搬得动、踩得着的东西 ——
const DRAW = {
  ground: s => {
    rect(s.x, 0, s.w, 700, '#101412'); rect(s.x, 0, s.w, 15, '#5d5a4b'); rect(s.x, 0, s.w, 3, '#8b8468')
    if (s.x < 0) { for (const x of [5850]) for (let i = 0; i < 3; i++) line([[x - 4, 20 + i * 16], [x + 16 + i * 5, 26 + i * 18]], 3, '#4c3a2c') } else for (let i = 0; i < 3; i++) line([[5968, 24 + i * 16], [5946 - i * 4, 20 + i * 18]], 3, '#4c3a2c')
  },
  landing: s => { rect(s.x, s.y, s.w, 900, '#101412'); rect(s.x, s.y, s.w, 15, '#5d5a4b'); rect(s.x, s.y, s.w, 3, '#8b8468') },
  step: s => { rect(s.x, s.y, s.w + 1, s.h + 500, '#2a2f2a'); rect(s.x, s.y, s.w, 9, '#6e6853'); rect(s.x, s.y, s.w, 2.5, '#9b9272'); rect(s.x, s.y + 9, 3, 36, '#1b201c') },
  wall: s => rect(s.x - (s.x < 0 ? 600 : 0), s.y - 500, s.w + 600, s.h + 500, '#151917'),
  trough: s => {
    rect(s.x, s.y, s.w, s.h, '#767c70'); rect(s.x - 4, s.y, s.w + 8, 8, '#a5a996'); for (let x = s.x + 18; x < s.x + s.w; x += 52) rect(x, s.y + 20, 34, 40, '#656b60')
    for (let i = 0; i < 6; i++) { const x = s.x + 22 + i * 39; shape([[x - 16, s.y - 7], [x + 16, s.y - 7], [x + 10, s.y + 1], [x - 10, s.y + 1]], i % 2 ? '#c9cbbb' : '#b9beb0'); rect(x - 17, s.y - 8, 34, 2.5, i % 3 ? '#41618a' : '#a84a3c') }
  },
  coal: s => { for (let r = 0; r < 3; r++) for (let i = 0; i < 4; i++) { const x = s.x + i * 18, y = s.y + r * 17; rect(x + .7, y + .7, 16.6, 15.6, '#262624'); rect(x + .7, y + .7, 16.6, 3, '#4a4a45'); for (let j = 0; j < 3; j++) oval(x + 4.5 + j * 4.5, y + 9, 1.2, 2.4, '#0e0f0e') } },
  door: s => { rect(s.x, s.y, s.w, s.h, '#3a4a42'); for (let y = -455; y < -50; y += 46) rect(s.x + 5, y, s.w - 10, 38, '#2c3933'); rect(s.x, -40, s.w, 8, '#707a68') },
  duct: s => { rect(s.x, s.y, s.w, s.h, '#3f4740'); for (let y = -462; y < -44; y += 15) { rect(s.x, y, s.w, 3, '#59614f'); rect(s.x, y + 11, s.w, 4, '#2c332d') } rect(s.x - 4, -46, s.w + 8, 14, '#6d6a55'); rect(s.x + s.w / 2 - 14, -58, 28, 6, '#1d221e') },
  cabinet: s => { rect(s.x, s.y, s.w, s.h, '#594330'); for (const [y, h] of [[6, 48], [60, 48], [114, 50]]) { rect(s.x + 6, s.y + y, s.w - 12, h, '#453322'); oval(s.x + s.w / 2, s.y + y + h / 2, 4, 4, '#9a875c') } rect(s.x - 3, s.y, s.w + 6, 5, '#80654a') },
  crate: s => { rect(s.x, s.y, s.w, s.h, '#56442f'); rect(s.x, s.y, s.w, 4, '#8a7050'); for (let y = s.y + 14; y < -6; y += 17) rect(s.x + 3, y, s.w - 6, 2, '#34281b'); rect(s.x + 4, s.y + 4, 6, s.h - 4, '#453522'); rect(s.x + s.w - 10, s.y + 4, 6, s.h - 4, '#453522') },
  table: s => { rect(s.x, s.y, s.w, s.h, '#6b5138'); rect(s.x, s.y, s.w, 3, '#9a7b57'); for (const x of [s.x + 7, s.x + s.w - 17]) rect(x, s.y + 12, 10, 66, '#4a3725'); rect(s.x + 118, s.y - 20, 20, 20, '#c7c5b4'); rect(s.x + 118, s.y - 20, 20, 3, '#3f5f86'); line([[s.x + 138, s.y - 15], [s.x + 145, s.y - 11], [s.x + 138, s.y - 5]], 2.5, '#c7c5b4') },
  shelf: s => { rect(s.x, s.y, s.w, s.h, '#6b5138'); rect(s.x, s.y, s.w, 2.5, '#9a7b57'); line([[s.x + 14, s.y + 10], [s.x + 14, s.y + 34]], 5, '#4a3725'); line([[s.x + s.w - 14, s.y + 10], [s.x + s.w - 14, s.y + 34]], 5, '#4a3725') },
  stool: s => { rect(s.x, s.y, s.w, 9, '#8c6a45'); rect(s.x, s.y, s.w, 2.5, '#bd9868'); line([[s.x + 9, s.y + 9], [s.x + 5, s.y + s.h]], 7, '#64492e', 'butt'); line([[s.x + s.w - 9, s.y + 9], [s.x + s.w - 5, s.y + s.h]], 7, '#64492e', 'butt'); rect(s.x + 8, s.y + 32, s.w - 16, 5, '#64492e') },
}
function gate(open) {
  const g = level.gate
  c.save(); c.translate(g.x + 9, 0); c.scale(1, 1)
  const w = mix(9, 74, open)
  for (let i = 0; i < 5; i++) line([[-w / 2 + w / 4 * i, g.y], [-w / 2 + w / 4 * i, 0]], 5, '#2b3531', 'butt')
  for (const y of [-400, -250, -110, -14]) rect(-w / 2 - 2, y, w + 4, 8, '#38443e')
  if (open < .1) { rect(-12, -62, 24, 20, '#8a7a4e'); c.beginPath(); c.arc(0, -62, 8, Math.PI, 0); c.lineWidth = 3.5; c.strokeStyle = '#8a7a4e'; c.stroke() }
  c.restore()
}
function booth(f, t) {
  // 传达室的窗洞和桌子
  rect(1930, -322, 240, 322, '#262a24'); rect(1942, -310, 216, 310, '#5b5641'); rect(1942, -310, 216, 12, '#3a382c')
  write('传 达 室', 2050, -344, 22, '#d6cba8')
  for (let i = 0; i < 9; i++) { line([[1964 + i * 11, -282], [1964 + i * 11, -272 + hash(i) * 8]], 2, '#a59a6e') }
}
function desk(f, t) {
  rect(1936, -112, 228, 112, '#4a3a29'); rect(1930, -118, 240, 9, '#7b6245'); for (const x of [1948, 2060]) { rect(x, -98, 92, 38, '#3b2d1f'); rect(x, -54, 92, 48, '#3b2d1f'); oval(x + 46, -79, 4, 4, '#93805a') }
  // 收音机
  const on = f.playing
  rect(1962, -160, 62, 42, '#5b2f24'); rect(1967, -155, 30, 32, '#2d1a14'); for (let i = 0; i < 6; i++) rect(1969, -152 + i * 5, 26, 2, '#7b5a42')
  rect(2001, -154, 18, 10, on ? '#ffd77d' : '#4b3c26'); oval(2010, -134, 5, 5, '#c0a978'); line([[2016, -160], [2034, -206]], 1.6, '#9a937b')
  if (on) for (let i = 0; i < 3; i++) { const q = (t * .8 + i / 3) % 1; c.globalAlpha = .5 * (1 - q); c.beginPath(); c.arc(1982, -140, 24 + q * 54, -2.5, -.7); c.lineWidth = 2; c.strokeStyle = '#ffdf9a'; c.stroke() } c.globalAlpha = 1
}
function glass(f, t) {
  for (const [a, b] of level.glass) for (let x = a, i = 0; x < b; x += 7, i++) {
    const h = 3 + hash(x) * 9, s = hash(x + 5) * 8 - 4
    shape([[x, 0], [x + 4 + s, -h], [x + 8, 0]], hash(x + 2) > .5 ? '#9fb7a8' : '#cfe0cf')
    if (hash(x + 9) > .8) { c.globalAlpha = .35 + .65 * Math.max(0, Math.sin(t * 2 + x)); oval(x + 4 + s, -h, 1.6, 1.6, '#fff'); c.globalAlpha = 1 }
  }
}
function lure(f, t) {
  const sway = f.canPull ? Math.sin(t * 5) * 3 : Math.sin(t) * 2
  line([[level.basin + 10, -392], [level.cord, -404], [level.cord + sway * .4, -230], [level.cord + sway, -64]], 2, '#b7a980'); oval(level.cord + sway, -60, 5, 7, '#c0483a')
  const y = f.basin === 0 ? -330 : f.basin === 1 ? -330 + 316 * Math.min(1, (f.fall / .9) ** 2) : -13, tilt = f.basin === 1 ? f.fall * 4 : f.basin ? .25 : 0
  c.save(); c.translate(level.basin, y); c.rotate(tilt); shape([[-34, -13], [34, -13], [23, 13], [-23, 13]], '#c5c7b8'); rect(-36, -16, 72, 5, '#41618a'); oval(0, 0, 8, 5, '#b5534a'); c.restore()
}

// —— 看门人 ——
function guard(f, t, lost) {
  const g = f.guard, k = f.kid
  if (g.state === 'gone') return
  const sit = g.state === 'sit' ? 1 : g.state === 'rise' ? 1 - ease(clamp((g.t - .4) / 1.2)) : 0
  const walking = ['walk', 'back', 'lured', 'chase'].includes(g.state) && !(g.state === 'lured' && g.t < .5) && !g.halt && !(g.state === 'chase' && g.x >= level.post)
  const d = g.dir, ph = g.stride / 84 * Math.PI, breath = Math.sin(t * 1.4) * 3
  const x = g.x, hip = mix(-168, -96, sit) + (walking ? Math.abs(Math.sin(ph)) * 7 : 0), sh = hip - 122 + breath * .6, lean = mix(34, 14, sit) * d
  const body = '#39423f', deep = '#28302e'
  const grabbed = lost?.why === 'guard' ? ease(clamp(lost.t / .45)) : 0
  if (sit < 1) for (const o of [Math.PI, 0]) { const fx = x + (walking ? Math.sin(ph + o) * 48 * d : o ? -26 : 26), fy = walking ? -Math.max(0, Math.cos(ph + o)) * 20 : 0; const [ex, ey] = elbow(x, hip + 12, fx, fy - 10, 86, -d); line([[x, hip + 12], [ex, ey], [fx, fy - 10]], 33, o ? deep : '#303836'); shape([[fx - 16 * d, fy - 17], [fx + 18 * d, fy - 17], [fx + 42 * d, fy], [fx - 18 * d, fy]], '#161a18') }
  const rest = o => sit > .5 ? [x + (o ? 56 : -38), -122] : walking ? [x + d * (o ? 118 : 26) + Math.sin(ph + (o ? 0 : 2)) * 15, -16 - (o ? 0 : 26)] : g.state === 'look' ? [x + (o ? 60 : -52) + Math.sin(t * 2 + o) * 24, -14] : [x + (o ? 82 * d : -46 * d) + Math.sin(t * 1.3) * 8, -78 + Math.sin(t * 1.9 + o) * 8]
  // 后手
  const feel = p => { const [q, y] = p, [m, n] = level.cover; if (sit < .5 && q > m - 10 && q < n + 10) return [q, -92]; return [q, y] }
  const b = feel(rest(0)), sx = x + lean, be = elbow(sx - 38 * d, sh + 22, b[0], b[1], mix(108, 62, sit), sit > .5 ? 1 : d); line([[sx - 38 * d, sh + 22], be, b], 25, deep); hand(b[0], b[1], sit > .5 ? 0 : Math.PI / 2 - d * .5, 1)
  // 大衣
  c.beginPath(); c.moveTo(sx - 54, sh + 26); c.quadraticCurveTo(sx - 42, sh - 10, sx, sh - 12); c.quadraticCurveTo(sx + 42, sh - 10, sx + 54, sh + 26); c.lineTo(x + 62, hip + 64 - sit * 30); c.lineTo(x - 62, hip + 64 - sit * 30); c.closePath(); c.fillStyle = body; c.fill()
  line([[sx, sh + 4], [x + 4, hip + 58 - sit * 30]], 2.5, deep); for (let i = 0; i < 4; i++) oval(mix(sx, x, i / 4) + 12, sh + 30 + i * 27, 3.4, 3.4, '#a0935f')
  // 头：没有眼睛，只有缝线；耳朵大得不对劲
  const twitch = g.doubt > .05 ? Math.sin(t * 34) * g.doubt * 5 : 0, toKid = clamp((k.x - x) / 260, -1, 1), look = f.lost ? toKid : g.state === 'chase' && walking === false ? -1 : mix(d * .35, toKid, clamp(g.doubt * 1.6))
  const hx = sx + look * 13, hy = sh - 46 + breath * .4
  c.save(); c.translate(hx, hy); c.rotate(look * .12 + Math.sin(t * .7) * .04 + g.doubt * .2 * Math.sign(look || 1) - sit * (1 - clamp(g.doubt * 2)) * .3)
  rect(-10, 22, 20, 40, '#6f6656')
  for (const s of [-1, 1]) { c.save(); c.translate(s * 31, 0); c.rotate(s * .12 + twitch * .03); const e = 1 + g.doubt * .16; c.scale(s * e, e); c.beginPath(); c.moveTo(-6, -22); c.bezierCurveTo(8, -46, 38, -34, 31, -4); c.bezierCurveTo(27, 14, 14, 20, 12, 34); c.bezierCurveTo(8, 48, -6, 44, -6, 30); c.closePath(); c.fillStyle = '#857a68'; c.fill(); c.beginPath(); c.moveTo(0, -20); c.bezierCurveTo(12, -36, 27, -26, 23, -6); c.bezierCurveTo(19, 8, 8, 14, 6, 24); c.lineWidth = 4; c.strokeStyle = '#5a4e43'; c.stroke(); oval(4, 4, 6, 10, '#120c0a'); c.restore() }
  // 一整张平的脸，像被手抹过
  c.beginPath(); c.moveTo(-27, -20); c.quadraticCurveTo(-31, 14, -19, 40); c.quadraticCurveTo(0, 62, 19, 40); c.quadraticCurveTo(31, 14, 27, -20); c.closePath(); c.fillStyle = '#978b78'; c.fill()
  c.globalAlpha = .5; line([[-20 + look * 5, 22], [-14 + look * 5, 38]], 3, '#74695a'); line([[20 + look * 5, 22], [14 + look * 5, 38]], 3, '#74695a'); rect(-27, -20, 54, 12, '#5f564a'); c.globalAlpha = 1
  for (const s of [-1, 1]) { const ex = s * 12 + look * 7; line([[ex - 9, -3], [ex, -1], [ex + 9, -3]], 2, '#3a2f28'); for (let i = -2; i < 3; i++) line([[ex + i * 4 - 1, -7], [ex + i * 4 + 1, 3]], 1.4, '#3a2f28') }
  line([[look * 9, 4], [look * 11, 17], [look * 9 - 3, 19]], 2, '#7d7261')
  shape([[-37, -17], [37, -17], [42, -34], [30, -50], [-30, -50], [-42, -34]], '#2b3532'); shape([[-36, -19], [36, -19], [28 + look * 12, -9], [-28 + look * 12, -9]], '#171c1a'); oval(look * 6, -32, 5.5, 5.5, '#8f8350')
  c.restore()
  // 前手：平时在地上摸，抓人时会伸得很长
  const r = feel(rest(1)), tx = mix(r[0], k.x, grabbed), ty = mix(r[1], k.y - 34, grabbed), up = lost?.why === 'guard' ? ease(clamp((lost.t - .55) / .8)) * 170 : 0
  const fe = elbow(sx + 38 * d, sh + 22, tx, ty - up, mix(112, 62, sit), sit > .5 ? -1 : d); line([[sx + 38 * d, sh + 22], fe, [tx, ty - up]], 26, '#414b47')
  hand(tx, ty - up, grabbed ? Math.atan2(ty - up - fe[1], tx - fe[0]) : sit > .5 ? 0 : Math.PI / 2 - d * .6, 1.05, grabbed)
  if (grabbed >= 1) return { x: tx, y: ty - up + 38 }
}

// —— 光 ——
function lights(f, t) {
  const flick = n => .9 + .1 * Math.sin(t * 9 + n) * Math.sin(t * 5.3 + n * 2)
  const L = [{ x: 180, y: -330, r: 900, p: .9 }, { x: 640, y: -180, r: 330, p: .5 }]
  const cut = f.power ? 1 : 0
  for (const x of LAMPS) L.push({ x, y: -300, r: 330, p: .86 * cut * flick(x), warm: 1, lamp: [x, -372] })
  L.push({ x: 2050, y: -215, r: 280, p: cut * (f.playing ? .98 : .72), warm: cut * (f.playing ? 1 : .4) })
  for (const x of WINDOWS) L.push({ x: x + 40, y: -130, r: 290, p: x === 5900 ? .3 : cut ? .2 : .74, cold: cut ? .2 : 1, win: x })
  for (const [x, y] of STAIR_LAMPS) { const on = f.dark > x - 60 ? 0 : f.dark > x - 260 ? (Math.sin(t * 40 + x) > -.2 ? .8 : .15) : 1; L.push({ x, y: y + 76, r: 340, p: .88 * on * flick(x), warm: on, lamp: [x, y] }) }
  L.push({ x: 3880, y: -90, r: 330, p: .8 }, { x: 2965, y: -30, r: 270, p: .55 }, { x: 3310, y: -40, r: 250, p: .4 })
  L.push({ x: 3544, y: -120, r: 250, p: .85, warm: .9 })
  L.push({ x: 7650, y: -500, r: 470, p: .97, warm: 1.2 })
  if (f.guard.state === 'chase') L.push({ x: f.guard.x + 20, y: -230, r: 330, p: .8, cold: 0 })
  if (!f.key) L.push({ x: level.key.x, y: level.key.y, r: 100, p: .6 })
  L.push({ x: f.kid.x, y: f.kid.y - 28, r: 135, p: .5 })
  return L
}
function makeGrain() {
  grain = document.createElement('canvas'); grain.width = grain.height = 160
  const g = grain.getContext('2d'), d = g.createImageData(160, 160)
  for (let i = 0; i < d.data.length; i += 4) { d.data[i] = d.data[i + 1] = d.data[i + 2] = Math.random() * 255; d.data[i + 3] = 255 }
  g.putImageData(d, 0, 0)
}

function scene1(f, t, a, b, lost, more, view, vh) {
  if (a < 760) yard(t)
  walls(a, b)
  if (b > 2600 && a < 3700) washroom(f, t, a, b)
  wallThings(f, t, a, b)
  ears(f, t, a, b)
  if (a < 2200 && b > 1900) booth(f, t)
  const seated = f.guard.state === 'sit' || f.guard.state === 'rise' && f.guard.t < .9
  let lift
  if (seated) lift = guard(f, t, lost)
  if (a < 2200 && b > 1900) desk(f, t)
  if (!seated) lift = guard(f, t, lost)
  if (a < 4400 && b > 2380) lure(f, t)
  for (const s of level.solids) if (s.x < b + 20 && s.x + s.w > a - 20) DRAW[s.look](s)
  DRAW.stool(f.stool)
  if (a < 5100 && b > 4900) gate(f.open ? clamp(f.at > 8 ? 1 : f.guard.t * 2) : 0)
  glass(f, t)
  if (!f.key) { const y = level.key.y + Math.sin(t * 2) * 1.5; line([[level.key.x, -222], [level.key.x, y - 8]], 1.6, '#c23b2e'); c.beginPath(); c.arc(level.key.x, y - 2, 6, 0, TAU); c.lineWidth = 3; c.strokeStyle = '#f0cc66'; c.stroke(); rect(level.key.x - 1.6, y + 3, 3.4, 17, '#f0cc66'); rect(level.key.x + 1, y + 12, 6, 3, '#f0cc66'); rect(level.key.x + 1, y + 17, 5, 3, '#f0cc66') }
  if (a < 4100 && b > 3560) lift = groping(f, t, lost) ?? lift
  // 声音的涟漪：碰到看门人的耳朵就变红
  for (const r of more.rings ?? []) { const q = 1 - r.life; c.globalAlpha = .55 * r.life; c.beginPath(); c.ellipse(r.x, r.y - 3, r.r * q + 6, (r.r * q + 6) * .28, 0, Math.PI, TAU); c.lineWidth = r.heard ? 3 : 1.6; c.strokeStyle = r.heard ? '#ff7a5c' : '#e8e2c8'; c.stroke() } c.globalAlpha = 1
  if (lost?.why === 'fall') { c.globalAlpha = clamp(1 - lost.t * 2); child(f, t); c.globalAlpha = 1 } else child(f, t, lift)
  if (a < 700) for (let i = 0; i < 70; i++) { const x = a + hash(i) * 900, y = view.y + (hash(i + .4) * vh + t * 900) % vh; if (x < 560) line([[x, y], [x - 3, y + 22]], 1, 'rgba(200,215,215,.22)') }
}
/** 画一帧。view = {w, h, scale, x, y}，x、y 是画面左上角对应的世界坐标。 */
export function draw(ctx, f, view, t, more = {}) {
  use(ctx)
  const { w, h, scale, dpr = 1 } = view, vw = w / scale, vh = h / scale, a = view.x, b = view.x + vw, lost = f.lost ? { why: f.lost, t: more.lost ?? 0 } : null
  const world = k => c.setTransform(scale * dpr, 0, 0, scale * dpr, -a * scale * dpr * (k ?? 1), -view.y * scale * dpr)
  c.setTransform(dpr, 0, 0, dpr, 0, 0); rect(0, 0, w, h, '#0b0f10')
  world()
  f.floor === 2 ? scene2(f, t, a, b, lost, more) : scene1(f, t, a, b, lost, more, view, vh)

  // 暗
  const L = f.floor === 2 ? lights2(f, t) : lights(f, t), sw = Math.ceil(w / 3), sh = Math.ceil(h / 3), m = scale / 3
  shade ??= document.createElement('canvas')
  if (shade.width !== sw || shade.height !== sh) { shade.width = sw; shade.height = sh }
  const s = shade.getContext('2d')
  s.globalCompositeOperation = 'copy'; s.fillStyle = 'rgba(4,8,11,.93)'; s.fillRect(0, 0, sw, sh); s.globalCompositeOperation = 'destination-out'
  for (const l of L) if (l.p > .02 && l.x + l.r > a && l.x - l.r < b) {
    const x = (l.x - a) * m, y = (l.y - view.y) * m, r = l.r * m, g = s.createRadialGradient(x, y, 0, x, y, r)
    g.addColorStop(0, `rgba(0,0,0,${clamp(l.p)})`); g.addColorStop(.45, `rgba(0,0,0,${clamp(l.p) * .68})`); g.addColorStop(1, 'rgba(0,0,0,0)'); s.fillStyle = g; s.fillRect(x - r, y - r, r * 2, r * 2)
  }
  c.setTransform(dpr, 0, 0, dpr, 0, 0); c.imageSmoothingEnabled = true; c.drawImage(shade, 0, 0, w, h)
  world(); c.globalCompositeOperation = 'lighter'
  for (const l of L) if (l.x + l.r > a && l.x - l.r < b) {
    if (l.warm) {
      const g = c.createRadialGradient(l.x, l.y, 0, l.x, l.y, l.r * .8); g.addColorStop(0, `rgba(255,170,80,${.2 * l.warm * l.p})`); g.addColorStop(1, 'rgba(255,150,60,0)'); rect(l.x - l.r, l.y - l.r, l.r * 2, l.r * 2, g)
      if (l.lamp) { const [x, y] = l.lamp, floor = f.floor === 2 ? 0 : floorAt(x), k = c.createLinearGradient(0, y, 0, floor); k.addColorStop(0, `rgba(255,205,130,${.075 * l.warm * l.p})`); k.addColorStop(1, 'rgba(255,190,110,0)'); for (const s of [105, 135, 165, 200]) shape([[x - 16, y], [x + 16, y], [x + s, floor], [x - s, floor]], k) }
    }
    if (l.beam) { const k = c.createLinearGradient(0, l.beam[0][1], 0, 0); k.addColorStop(0, `rgba(${l.tint},${l.p * .34})`); k.addColorStop(1, `rgba(${l.tint},${l.p * .05})`); shape(l.beam, k) }
    if (l.win && l.cold) { const x = l.win, k = c.createLinearGradient(0, -310, 0, 0); k.addColorStop(0, `rgba(130,185,205,${.26 * l.cold})`); k.addColorStop(1, 'rgba(110,160,190,.03)'); shape([[x - 38, -364], [x + 38, -364], [x + 175, 0], [x + 50, 0]], k) }
  }
  c.globalCompositeOperation = 'source-over'
  for (const l of L) if (l.lamp && !l.tube && l.x > a - 60 && l.x < b + 60) { lamp(l.lamp[0], l.lamp[1], l.p, t); if (l.p > .2) { const g = c.createRadialGradient(l.lamp[0], l.lamp[1] + 4, 0, l.lamp[0], l.lamp[1] + 4, 46); g.addColorStop(0, `rgba(255,225,160,${l.p * .8})`); g.addColorStop(1, 'rgba(255,190,100,0)'); rect(l.lamp[0] - 46, l.lamp[1] - 42, 92, 92, g) } }

  for (const l of L) if (l.tube && l.x > a - 80 && l.x < b + 80) { tube(l.lamp[0], l.lamp[1], l.p); if (l.p > .2) { const g = c.createRadialGradient(l.x, l.lamp[1] + 5, 0, l.x, l.lamp[1] + 5, 80); g.addColorStop(0, `rgba(255,240,205,${l.p * .5})`); g.addColorStop(1, 'rgba(255,225,170,0)'); rect(l.x - 80, l.lamp[1] - 75, 160, 160, g) } }

  if (f.dark > a - 300) blackout(f, t, a, b, view.y, vh)

  // 前景剪影，比场景走得快一些
  world(1.3)
  const from = f.floor === 2 ? 0 : 1100, upto = f.floor === 2 ? 8600 : 7700
  const fa = a * 1.3, fb = fa + vw
  for (let i = Math.floor(fa / 760); i <= fb / 760 + 1; i++) {
    const x = i * 760 + hash(i + 40) * 300, kind = hash(i + 77), base = view.y + vh
    if (x < from || x > upto) continue
    if (kind < .6) { const s = f.floor === 2 ? .3 : 1; c.beginPath(); c.moveTo(x, view.y); c.bezierCurveTo(x + 40, view.y + 150 * s, x + 190, view.y + 150 * s, x + 260, view.y); c.moveTo(x + 40, view.y); c.bezierCurveTo(x + 90, view.y + 90 * s, x + 170, view.y + 100 * s, x + 230, view.y); c.lineWidth = 4; c.strokeStyle = '#040606'; c.stroke() } else for (let j = 0; j < 5; j++) line([[x + j * 38, base], [x + j * 38, base - 74]], 7, '#040606')
  }

  // 灰尘
  c.setTransform(dpr, 0, 0, dpr, 0, 0)
  if (b > 800) for (let i = 0; i < 46; i++) { const px = ((hash(i) * w * 1.2 - a * scale * (.7 + hash(i + 3) * .6) + Math.sin(t * .3 + i) * 30) % w + w) % w, py = ((hash(i + .5) * h + t * (4 + hash(i + 8) * 9)) % h); c.globalAlpha = .1 + .22 * hash(i + 6); oval(px, py, 1 + hash(i + 2), 1 + hash(i + 2), '#ffe6b8') } c.globalAlpha = 1
  const tight = more.doubt ?? 0, v = c.createRadialGradient(w / 2, h * .52, Math.min(w, h) * (.42 - tight * .16), w / 2, h * .52, Math.max(w, h) * .72)
  v.addColorStop(0, 'rgba(0,0,0,0)'); v.addColorStop(1, `rgba(${tight * 26 | 0},0,0,${.78 + tight * .2})`); rect(0, 0, w, h, v)
  if (!grain) makeGrain()
  c.globalAlpha = .055; c.globalCompositeOperation = 'overlay'
  const ox = more.still ? 0 : Math.floor(hash(Math.floor(t * 14)) * 160), oy = more.still ? 0 : Math.floor(hash(Math.floor(t * 14) + .5) * 160)
  for (let y = -oy; y < h; y += 160) for (let x = -ox; x < w; x += 160) c.drawImage(grain, x, y)
  c.globalAlpha = 1; c.globalCompositeOperation = 'source-over'
  if (more.black) { c.globalAlpha = clamp(more.black); rect(0, 0, w, h, '#020303'); c.globalAlpha = 1 }
}
function blackout(f, t, a, b, top, vh) {
  const x = f.dark, bottom = top + vh, g = c.createLinearGradient(x - 10, 0, x + 210, 0)
  g.addColorStop(0, 'rgba(1,2,3,.97)'); g.addColorStop(1, 'rgba(1,2,3,0)'); rect(x - 10, top, 230, vh, g)
  const p = [[a - 20, top]]
  for (let y = top; y <= bottom + 12; y += 12) p.push([x + Math.sin(y * .021 + t * 1.7) * 20 + Math.sin(y * .067 - t * 3.1) * 11 + Math.pow(Math.max(0, Math.sin(y * .034 + t * .9)), 6) * 74, y])
  p.push([a - 20, bottom + 12]); shape(p, '#010203')
  // 墙皮一片片被吸走
  for (let i = 0; i < 34; i++) { const q = (t * (.35 + hash(i) * .5) + hash(i + .2)) % 1, y = top + hash(i + .7) * vh, s = 3 + hash(i + 4) * 9; c.save(); c.translate(x + 230 * (1 - q) * hash(i + 9) + 10, y - q * 30); c.rotate(t * 2 + i); rect(-s / 2, -s / 2, s, s, i % 3 ? '#020304' : '#3c4a40'); c.restore() }
}
