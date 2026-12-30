// 二楼「教室」的画面：雨天的冷光，黑板的绿，只有黑板上方几盏灯是暖的。
import { map, notes, NAME } from './floor2.js'
import { c, TAU, hash, mix, clamp, ease, rect, line, oval, shape, write } from './brush.js'
import { child, elbow, hand, umbrella } from './people.js'

const ROOMS = [[1214, 2700, 1480, 2560], [2716, 3610, 2860, 3520], [3626, 6540, 3760, 6180]] // 左墙、右墙、黑板左、黑板右
const TUBES = [250, 720, 1130, 1560, 2050, 2500, 3000, 3420, 3900, 4400, 4860, 5120, 5600, 6050, 6450]
const LATE = [6800, 7180, 7560, 7980]
const RAIN = [150, 1330, 2620, 3660, 6830, 7180, 7960] // 看得见雨的窗
const BOARD = '#28433a'

const see = (x, a, b, r = 200) => x > a - r && x < b + r

// —— 墙 ——
function wallsBack(a, b, t) {
  rect(a, -1300, b - a, 1300, '#6d7169')
  rect(a, -196, b - a, 196, '#3f5a62'); rect(a, -200, b - a, 6, '#2d444c'); rect(a, -16, b - a, 16, '#26363c')
  for (let i = Math.floor(a / 140); i < b / 140; i++) {
    const x = i * 140 + hash(i + 5) * 100, y = -60 - hash(i + .3) * 330, r = 12 + hash(i + .6) * 36
    c.globalAlpha = .22; oval(x, y, r, r * .7, hash(i + .2) > .5 ? '#474d47' : '#8f9489', hash(i) * 3); c.globalAlpha = 1
    if (hash(i + .8) > .64) line([[x, y], [x + 8, y + 26], [x - 3, y + 50], [x + 11, y + 84]], 1.3, '#2c3a3a')
  }
  rect(a, map.top - 30, b - a, 30, '#22292a')
  for (const x of RAIN) if (see(x, a, b)) rainy(x, t)
}
function rainy(x, t) {
  rect(x - 56, -400, 112, 176, '#2b3434'); const g = c.createLinearGradient(0, -400, 0, -224); g.addColorStop(0, '#4d6673'); g.addColorStop(1, '#88a0a6'); rect(x - 48, -392, 96, 160, g)
  for (let i = 0; i < 16; i++) { const u = x - 46 + hash(i + x) * 92, y = (hash(i + .4) * 160 + t * 260) % 160 - 392; line([[u, y], [u - 2, Math.min(-233, y + 15)]], 1, '#d5e6ea88') }
  for (let i = 0; i < 5; i++) { const u = x - 40 + i * 20 + hash(i + x) * 8, y = -392 + (t * 14 * (1 + hash(i)) + hash(i + 2) * 160) % 160; oval(u, y, 1.6, 2.6, '#e2eff1aa') }
  rect(x - 3, -392, 6, 160, '#2b3434'); rect(x - 48, -318, 96, 5, '#2b3434')
}
/** 他的名字，一次比一次少几笔 */
function fading(text, x, y, size, loss, seed) {
  c.globalAlpha = .92 - loss * .35; write(text, x, y, size, '#e9ece0'); c.globalAlpha = 1
  for (let i = 0; i < loss * 9; i++) { const u = x + (hash(seed + i) - .5) * size * text.length, v = y + (hash(seed + i + .5) - .5) * size; c.save(); c.translate(u, v); c.rotate(hash(seed + i + .2) * 3); rect(-size * .28, -size * .07, size * .56, size * .14, BOARD); c.restore() }
}
function boards(f, t, a, b) {
  ROOMS.forEach(([, , l, r], n) => {
    if (r < a - 40 || l > b + 40) return
    rect(l - 12, -372, r - l + 24, 222, '#59452f'); rect(l, -360, r - l, 198, BOARD); rect(l - 12, -156, r - l + 24, 9, '#7b6245')
    c.globalAlpha = .1; for (let i = 0; i < (r - l) / 90; i++) oval(l + 40 + i * 90, -260 + hash(i + n) * 60, 60, 16, '#dfe8df', -.2); c.globalAlpha = 1
    const step = 118, cols = Math.floor((r - l - 60) / step)
    for (let i = 0; i < cols; i++) for (let row = 0; row < 3; row++) {
      const x = l + 74 + i * step; if (x < a - 80 || x > b + 80) continue
      // 越往后，少得越多；最后只剩半个
      const loss = clamp((x - 1400) / 4600 + row * .05 - .12, 0, .92)
      fading(NAME, x + hash(i + row) * 8, -326 + row * 60, 37, loss, i * 13 + row * 7 + n * 101)
    }
    for (let i = 0; i < 7; i++) rect(l + 90 + i * 61, -163, 12, 5, i % 3 ? '#e9ece0' : '#d9a5a0')
  })
}
/** 走廊的墙挡在教室前面，只留两扇窗和一扇门 */
function corridor(f, t, a, b) {
  if (a > 1230) return
  const inside = x => map.windows.some(([l, r]) => x > l && x < r), cuts = [-600, ...map.windows.flat(), 1214]
  for (let i = 0; i < cuts.length; i += 2) { rect(cuts[i], -520, cuts[i + 1] - cuts[i], 520, '#75776a'); rect(cuts[i], -196, cuts[i + 1] - cuts[i], 196, '#476a5c'); rect(cuts[i], -200, cuts[i + 1] - cuts[i], 6, '#314b41') }
  for (const [l, r] of map.windows) {
    rect(l, -520, r - l, 112, '#75776a'); rect(l, -122, r - l, 122, '#476a5c'); rect(l - 8, -414, r - l + 16, 10, '#2d332e'); rect(l - 8, -130, r - l + 16, 11, '#39433b')
    for (let i = 0; i <= 3; i++) rect(l + (r - l) / 3 * i - 4, -408, 8, 284, '#2d332e'); rect(l, -276, r - l, 6, '#2d332e')
    c.globalAlpha = .1; shape([[l + 16, -404], [l + 60, -404], [l + 14, -130], [l + 4, -130], [l + 4, -330]], '#fff'); c.globalAlpha = 1
  }
  rect(-600, -16, 1814, 16, '#26332e'); rect(-600, map.top - 30, 1814, 30, '#262b28')
  if (see(150, a, b)) rainy(150, t)
  // 挂衣钩：每个钩子上都有雨衣，只有一个空着
  if (see(990, a, b, 500)) {
    write('二（1）班', 1125, -330, 19, '#ded3ae'); rect(660, -98, 124, 7, '#59452f')
  }
  for (let i = 0; i < 5; i++) {
    const x = 668 + i * 27; if (!see(x, a, b)) continue
    line([[x, -92], [x, -84], [x + 5, -82]], 2, '#b9ad84')
    if (i !== 3) { const col = ['#4d6b80', '#6b4a4a', '#55704f', '', '#6d6440'][i]; shape([[x - 4, -84], [x + 6, -84], [x + 12, -46], [x - 10, -46]], col); oval(x + 1, -86, 5, 4, col) }
    write(['小军', '小芳', '小勇', NAME, '小红'][i], x + 1, -104, 9, '#ded3ae')
  }
  if (see(300, a, b)) { oval(310, -330, 28, 28, '#33382f'); oval(310, -330, 23, 23, '#cfc7a8'); line([[310, -330], [310, -314]], 3.4, '#22241f'); line([[310, -330], [327, -320]], 2.4, '#22241f') }
}
function wallThings(f, t, a, b) {
  for (const n of notes) if (see(n.x, a, b)) { c.save(); c.translate(n.x, n.y); c.rotate(n.tilt); const w = n.text.length * 15 + 16; rect(-w / 2, -17, w, 34, '#d9cfa6'); rect(-14, -23, 28, 11, '#b9b28f88'); write(n.text, 0, 1, 17, '#2f3440'); c.restore() }
  // 最后一面墙：孩子画的妈妈。整层楼只有这张脸有五官
  if (see(8390, a, b)) {
    rect(8346, -176, 96, 112, '#efe6c8'); rect(8346, -176, 96, 112, 'rgba(255,220,150,.12)')
    oval(8394, -128, 21, 23, '#f1c9a0'); c.beginPath(); c.arc(8394, -132, 24, Math.PI, TAU); c.lineTo(8418, -112); c.lineTo(8412, -130); c.lineTo(8376, -130); c.lineTo(8370, -112); c.closePath(); c.fillStyle = '#3a2a20'; c.fill()
    for (const x of [8386, 8402]) { oval(x, -128, 2.6, 3.2, '#2a1d16'); line([[x - 4, -135], [x + 4, -136]], 1.5, '#3a2a20') }
    c.beginPath(); c.arc(8394, -121, 8, .25, Math.PI - .25); c.lineWidth = 2.2; c.strokeStyle = '#c2453a'; c.stroke(); oval(8379, -120, 4, 2.6, '#e8937a'); oval(8409, -120, 4, 2.6, '#e8937a')
    write('我的妈妈', 8394, -90, 13, '#35506b'); write(NAME, 8424, -73, 10, '#35506b')
  }
  if (see(8600, a, b, 420)) { // 通往三楼
    const glow = .82 + .18 * Math.sin(t * 3.1) * Math.sin(t * 1.7)
    rect(8530, -330, 190, 330, '#2a2420'); rect(8542, -318, 166, 318, `rgba(236,120,76,${glow})`)
    for (let i = 0; i < 6; i++) rect(8542 + i * 27, -i * 40 - 40, 166 - i * 27, 40, `rgba(60,22,16,${.9 - i * .06})`)
    // 上面有人举杯
    for (let i = 0; i < 2; i++) { const q = Math.sin(t * 1.4 + i * 2.4) * 9; line([[8708 - i * 6, -250 + i * 14], [8676 - i * 34, -278 + q + i * 8]], 8, '#2b0f0b'); shape([[8670 - i * 34, -296 + q + i * 8], [8682 - i * 34, -296 + q + i * 8], [8679 - i * 34, -280 + q + i * 8], [8673 - i * 34, -280 + q + i * 8]], '#2b0f0b') }
    write('三 楼', 8626, -352, 24, '#ecd3ab')
  }
}

// —— 同学 ——
function pupil(x, y, t, o = {}) {
  const { pose = 'stand', ph = 0, moving = 0, look = 0, back = false, point = 0, n = 0 } = o
  c.save(); c.translate(x, y)
  const coat = ['#5a6672', '#6b5f5a', '#5c6b5e', '#66607a'][n % 4], skin = '#b9b09e', low = pose === 'low'
  const hip = low ? -9 : -17, chest = low ? -16 : -31, hy = low ? -22 : -40, bob = moving ? Math.abs(Math.sin(ph)) * 1.4 : 0
  for (const u of [0, Math.PI]) { const fx = moving ? Math.sin(ph + u) * 7 : u ? 4 : -4; line([[0, hip], [fx, -2]], 5.4, '#2c3036'); oval(fx + 2, -2, 4.8, 2.5, '#17181a') }
  shape([[-6.5, chest - 2 - bob], [6.5, chest - 2 - bob], [7.5, hip + 2], [-7.5, hip + 2]], coat)
  if (pose === 'hand') line([[4, chest - bob], [8, chest - 14], [6, chest - 28]], 4.4, coat), oval(6, chest - 30, 2.4, 2.4, skin); else if (point) line([[0, chest], [Math.sign(look) * 17, chest - 5]], 4.4, coat), oval(Math.sign(look) * 18, chest - 5, 2.3, 2.3, skin); else line([[5, chest], [7, hip]], 4.2, coat)
  if (!low) shape([[-4, chest - 3 - bob], [4, chest - 3 - bob], [0, chest + 4 - bob]], '#9c4038')
  // 圆圆的头，正面是一张没画过的纸
  oval(low ? 6 : 0, hy - bob, 8.8, 9.2, back ? '#1c1815' : skin)
  const hx = low ? 6 : 0; c.beginPath(); c.arc(hx, hy - 1.6 - bob, 9.8, Math.PI * .98, TAU * 1.01); c.closePath(); c.fillStyle = '#1c1815'; c.fill()
  if (!back) { c.globalAlpha = .4; oval(hx + look * 3, hy + 2 - bob, 4.6, 4.6, '#d8d0bd'); c.globalAlpha = 1 }
  c.restore()
}
function schoolDesk(x, n) {
  line([[x - 28, -30], [x - 30, 0]], 4, '#3d3022', 'butt'); line([[x + 28, -30], [x + 30, 0]], 4, '#3d3022', 'butt')
  rect(x - 34, -38, 68, 8, '#8a6a45'); rect(x - 34, -38, 68, 2.4, '#b58f61'); rect(x - 29, -30, 58, 22, '#5b4530'); rect(x - 25, -26, 50, 3, '#463423')
  rect(x - 20, -41, 17, 3, n % 2 ? '#c9c2a8' : '#7d8f98')
}
/** 坐着写字的同学，只画在后排，不挡路 */
function classmates(f, t, a, b) {
  for (let i = 0; i < 13; i++) {
    const x = 1350 + i * 104
    if (!see(x, a, b)) continue
    c.save(); c.translate(x, -20); c.scale(.92, .92)
    const caught = f.lost === 'seen' ? Math.sign(f.kid.x - x) || 1 : 0
    pupil(0, -4, t, { n: i, look: caught, back: !caught && f.her.state !== 'look', point: caught && i % 3 === 0 }); schoolDesk(4, i); c.restore()
    c.globalAlpha = .34; rect(x - 40, -64, 84, 46, '#2b3e42'); c.globalAlpha = 1
  }
}
function row(f, t, a, b) {
  const { pose } = f, r = f.row, going = f.bell && Math.abs(r.v) > 8, seen = f.lost === 'seen'
  map.pupils.forEach((x0, i) => {
    const x = f.bell ? r.x - (map.pupils.length - 1 - i) * map.gap : x0
    if (!see(x, a, b)) return
    // 走进门里就看不见了；黑暗来的时候，一个一个没了
    const gone = f.chase ? clamp(1 - (f.dark - x + 160) / 120) : 1
    if (gone <= 0) return
    c.globalAlpha = gone; pupil(x, 0, t, { pose, n: i, moving: going, ph: x * .155, look: seen ? Math.sign(f.kid.x - x) || 1 : 0, point: seen && i % 2 === 0 }); c.globalAlpha = 1
  })
}

// —— 老师 ——
function teacher(f, t, lost) {
  const h = f.her, k = f.kid
  if (h.state === 'gone') return
  const turn = h.state === 'look' || h.state === 'watch' || h.state === 'count' || h.state === 'give' || lost ? 1 : h.state === 'tell' ? clamp((h.t / f.rhythm.tell - .55) / .45) * .9 : h.state === 'back' ? 1 - clamp(h.t / .3) : h.state === 'startled' ? .5 : 0
  const x = h.x, d = clamp((k.x - x) / 240, -1, 1), bend = h.state === 'give' ? ease(clamp(h.t / 1)) : h.state === 'count' ? .12 : 0, breath = Math.sin(t * 1.2) * 2
  const hip = -176 + bend * 34, sh = mix(-306, -232, bend) + breath, sx = x + d * turn * 10 + bend * 70, dress = '#3c3444', deep = '#2a2431', skin = '#b7ab97'
  // 长裙和两只高跟鞋
  const step = h.walking ? Math.sin(h.stride * .035) * 26 : 0
  for (const o of [-1, 1]) { const fx = x + o * 17 + step * o; line([[x + o * 14, -70], [fx, -12]], 11, '#8f8574'); shape([[fx - 10, -16], [fx + 12, -13], [fx + 24, 0], [fx + 6, 0], [fx - 4, -7], [fx - 7, 0], [fx - 12, 0]], '#15121a') }
  // 写字的手，总在黑板上
  const writing = h.state === 'write' || h.state === 'end', q = h.written * 9, col = Math.floor(h.written * 1.1) % 3
  let wx = x + 104 + Math.sin(q) * 14, wy = -308 + col * 58 + Math.cos(q * 1.7) * 13
  if (!writing) { wx = x + 104; wy = -308 + col * 58 }
  const e1 = elbow(sx + 30, sh + 20, wx, wy, 92, -1)
  if (!['count', 'give'].includes(h.state) && !lost) { line([[sx + 30, sh + 20], e1, [wx, wy]], 19, deep); hand(wx, wy, Math.atan2(wy - e1[1], wx - e1[0]), .78, .8); const an = Math.atan2(wy - e1[1], wx - e1[0]), tx = wx + Math.cos(an) * 27, ty = wy + Math.sin(an) * 27; line([[tx - Math.cos(an) * 5, ty - Math.sin(an) * 5], [tx + Math.cos(an) * 8, ty + Math.sin(an) * 8]], 4.5, '#f0efe4', 'butt'); if (writing) for (let i = 0; i < 6; i++) { const p = (t * 1.6 + i / 6) % 1; c.globalAlpha = .6 * (1 - p); oval(tx + (hash(i) - .5) * 14, ty + 6 + p * 70, 1.4, 1.4, '#f0efe4') } c.globalAlpha = 1 }
  c.beginPath(); c.moveTo(sx - 38, sh + 14); c.quadraticCurveTo(sx - 30, sh - 8, sx, sh - 10); c.quadraticCurveTo(sx + 30, sh - 8, sx + 38, sh + 14); c.lineTo(x + 27, hip); c.lineTo(x + 47, -58); c.lineTo(x - 47, -58); c.lineTo(x - 27, hip); c.closePath(); c.fillStyle = dress; c.fill()
  line([[mix(sx, x, .5), sh + 8], [x, -62]], 2, deep); rect(x - 28, hip - 6, 56, 8, deep)
  if (turn > .5) { shape([[sx - 15, sh - 10], [sx + 15, sh - 10], [sx, sh + 14]], '#c9c0aa'); oval(sx, sh + 3, 3.4, 3.4, '#8c3b34') }
  // 另一只手：平时垂着；数人时一个一个点；递伞时放得很低
  let ax = sx - 58, ay = -128 + breath, curl = .5
  if (h.state === 'count') { const target = f.count >= 3 ? k.x : x - 120 + f.count * 70 + Math.sin(t * 4) * 8; ax = mix(sx + 40, target, .8); ay = -120; curl = .1 }
  if (h.state === 'give') { const p = ease(clamp(h.t / 1.2)); ax = mix(sx + 60, clamp(k.x, map.exit + 20, map.gift + 74), p); ay = mix(-150, -92, p); curl = .9 }
  let up
  if (lost?.why === 'seen') { const p = ease(clamp(lost.t / .5)), l = ease(clamp((lost.t - .6) / .8)); ax = mix(ax, k.x, p); ay = mix(ay, k.y - 34, p) - l * 190; curl = p; if (p >= 1) up = { x: ax, y: ay + 38 } }
  const side = ax > sx ? 30 : -30, e2 = elbow(sx + side, sh + 20, ax, ay, 98, ax > sx ? -1 : 1)
  line([[sx + side, sh + 20], e2, [ax, ay]], 19, '#463d50'); hand(ax, ay, Math.atan2(ay - e2[1], ax - e2[0]), .8, curl)
  if (h.state === 'give' && !f.umbrella) umbrella(ax + 8, ay + 38, 0, Math.sin(t * 2) * .08)
  // 头：背面是一个盘得很紧的发髻，正面是两片反光的眼镜
  const hx = sx + d * turn * 12, hy = sh - 44, tilt = h.state === 'tell' ? .16 * clamp(h.t * 3) : d * turn * .14 + bend * .2
  rect(sx - 8, sh - 26, 16, 24, '#8f8574')
  c.save(); c.translate(hx, hy); c.rotate(tilt)
  oval(0, -4, 27, 34, '#241d22'); oval(-d * turn * 14, -36, 15, 12, '#2f262d'); line([[-22, -40 + turn * 3], [18, -34]], 2, '#9a8a5c')
  if (turn > .3) {
    const w = 22 * clamp((turn - .3) / .6), fx = d * 5
    c.beginPath(); c.ellipse(fx, 2, w, 28, 0, 0, TAU); c.fillStyle = skin; c.fill()
    c.beginPath(); c.ellipse(fx, -12, w + 1, 17, 0, Math.PI, TAU); c.fillStyle = '#241d22'; c.fill()
    if (turn > .75) {
      const shine = h.state === 'give' ? .25 : 1
      for (const s of [-1, 1]) { c.save(); c.shadowColor = '#e8fbff'; c.shadowBlur = 14 * shine; oval(fx + s * 9.5 + d * 2, 0, 8, 8, shine < 1 ? '#aebfc0' : '#f3feff'); c.restore(); c.beginPath(); c.arc(fx + s * 9.5 + d * 2, 0, 8.4, 0, TAU); c.lineWidth = 1.8; c.strokeStyle = '#1b161a'; c.stroke() }
      line([[fx - 2 + d * 2, 0], [fx + 2 + d * 2, 0]], 1.8, '#1b161a')
      c.globalAlpha = .4; line([[fx + d * 3, 10], [fx + d * 4, 15]], 1.6, '#7a6e5e'); c.globalAlpha = 1
    }
  }
  c.restore()
  return up
}

// —— 踩得着的东西 ——
const DRAW = {
  ground: s => {
    rect(s.x, 0, s.w, 700, '#0e1213'); rect(s.x, 0, s.w, 14, '#4d5250'); rect(s.x, 0, s.w, 3, '#7e847c'); for (let x = Math.ceil(s.x / 90) * 90; x < s.x + s.w; x += 90) rect(x, 3, 1.5, 11, '#2c3130')
    for (const [x, e] of [[s.x, -1], [s.x + s.w, 1]]) for (let i = 0; i < 3; i++) line([[x - e * 6, 22 + i * 16], [x + e * (14 + i * 5), 27 + i * 18]], 3, '#4c3a2c')
  },
  wall: s => rect(s.x - (s.x < 0 ? 600 : 0), s.y - 500, s.w + 600, s.h + 500, '#121718'),
  panel: s => { rect(s.x, s.y, s.w, s.h, '#4d4030'); rect(s.x + 4, s.y, s.w - 8, s.h - 6, '#5d4d39'); for (let y = -440; y < -80; y += 118) rect(s.x + 7, y, s.w - 14, 96, '#4a3c2b'); rect(s.x - 3, -44, s.w + 6, 12, '#2e261c') },
  books: s => { const n = Math.round(s.h / 8); for (let i = 0; i < n; i++) { const o = hash(s.x + i) * 7 - 3, y = s.y + i * s.h / n; rect(s.x + 1 + Math.max(0, o), y, s.w - 2 - Math.abs(o), s.h / n - .8, ['#8c5b45', '#5d7382', '#b3a57c', '#6d7f5d', '#8b7a92'][Math.floor(hash(s.x + i * 3) * 5)]); rect(s.x + s.w - 9, y + 1.4, 6, s.h / n - 3.4, '#e4dcc0') } },
  bench: s => { rect(s.x - 5, s.y, s.w + 10, 10, '#8a6a45'); rect(s.x - 5, s.y, s.w + 10, 2.6, '#b58f61'); rect(s.x + 4, s.y + 10, s.w - 8, s.h - 10, '#5b4530'); for (const x of [s.x + 4, s.x + s.w / 2 - 4, s.x + s.w - 12]) rect(x, s.y + s.h, 8, -s.y - s.h, '#3d3022'); for (let i = 0; i < 3; i++) rect(s.x + 14 + i * 42, s.y + 16, 32, 18, '#453422') },
  chair: s => { rect(s.x, s.y, s.w, 8, '#8a6a45'); rect(s.x, s.y, s.w, 2.4, '#b58f61'); for (const x of [s.x + 3, s.x + s.w - 9]) rect(x, s.y + 8, 6, s.h - 8, '#4b3927'); rect(s.x, s.y - 54, 6, 54, '#4b3927'); rect(s.x, s.y - 54, 6, 3, '#8a6a45') },
  chairs: s => { for (let i = 0; i < Math.round(s.h / 34); i++) { const y = s.y + i * 34, m = i % 2 * 5; rect(s.x + m, y, s.w - 6, 7, '#8a6a45'); rect(s.x + m, y, s.w - 6, 2.2, '#b58f61'); line([[s.x + 7 + m, y + 7], [s.x + 3 + m, y + 34]], 5, '#4b3927', 'butt'); line([[s.x + s.w - 12 + m, y + 7], [s.x + s.w - 9 + m, y + 34]], 5, '#4b3927', 'butt') } },
  podium: s => {
    rect(s.x - 6, s.y, s.w + 12, 10, '#93714a'); rect(s.x - 6, s.y, s.w + 12, 3, '#c09a68'); rect(s.x, s.y + 10, s.w, s.h - 10, '#5f4a33'); for (let i = 0; i < 3; i++) { rect(s.x + 10 + i * 62, s.y + 22, 54, 88, '#4d3b28'); oval(s.x + 55 + i * 62, s.y + 62, 3, 3, '#a38e60') }
    // 点名册：每个人后面都写着「到」，只有一行空着
    rect(s.x + 104, s.y - 3, 52, 4, '#d9cfae')
  },
}
function gate(open, t) {
  const g = map.gate, w = mix(12, 90, open)
  rect(g.x + 9 - w / 2, g.y, w, 470, '#40372a'); for (let i = 0; i < 3; i++) rect(g.x + 9 - w / 2 + 3, -440 + i * 146, w - 6, 124, '#4f4534'); if (open < .1) rect(g.x - 3, -170, 5, 26, '#a38e60')
}
function register(t) { // 讲桌侧面摊开的点名册
  c.save(); c.translate(5046, -236); c.rotate(-.03); rect(-42, -46, 84, 92, '#e3d9b8'); write('点 名 册', 0, -36, 9, '#7c3a30')
  ;['小军　到', '小芳　到', '小勇　到', '小红　到', NAME + '　　'].forEach((s, i) => { write(s, -4, -20 + i * 14, 10, '#2f3440'); line([[-36, -13 + i * 14], [36, -13 + i * 14]], .6, '#9c9474') }); c.restore()
}
function rollingBoard(f, t) {
  const x = f.cart.x, w = f.cart.v ? Math.sin(t * 30) * .6 : 0
  for (const s of [-1, 1]) { line([[x + s * 50, -4], [x + s * 50, -124]], 5, '#59452f', 'butt'); oval(x + s * 50, -4, 5, 5, '#1c1f1f'); line([[x + s * 50 - 12, -8], [x + s * 50 + 12, -8]], 4, '#59452f') }
  rect(x - 58, -122 + w, 116, 96, '#59452f'); rect(x - 52, -116 + w, 104, 84, BOARD); fading(NAME, x, -80, 35, .34, 55); write('座位　空', x, -45, 11, '#dfe6da')
}
function hanging(f, t) {
  const pull = f.her.state === 'startled' ? Math.sin(t * 22) * 6 * Math.max(0, 1 - f.her.t / 2) : Math.sin(t) * 2
  line([[map.cord, -470], [map.cord, -440]], 6, '#3a3f3c'); c.save(); c.translate(map.cord, -436); c.rotate(pull * .06); shape([[-17, 30], [17, 30], [11, 4], [0, -4], [-11, 4]], '#b8943f'); oval(0, 33, 5, 5, '#6d5520'); c.restore()
  line([[map.cord, -402], [map.cord + pull, -176]], 2, '#c2b58a'); oval(map.cord + pull, -171, 5, 7, '#c0483a')
}

export function scene2(f, t, a, b, lost, more) {
  wallsBack(a, b, t)
  boards(f, t, a, b)
  for (const [l, r] of ROOMS) { if (see(l, a, b)) rect(l, -520, 16, 520, '#2a3538'); if (see(r, a, b)) rect(r, -520, 16, 520, '#2a3538') }
  if (b > 1280 && a < 2760) classmates(f, t, a, b)
  if (see(5046, a, b)) register(t)
  let lift
  const front = f.kid.x > 1130
  if (f.her.x > a - 420 && f.her.x < b + 420) lift = teacher(f, t, lost)
  corridor(f, t, a, b)
  wallThings(f, t, a, b)
  if (see(map.cord, a, b)) hanging(f, t)
  for (const s of map.solids) if (s.x < b + 20 && s.x + s.w > a - 20) DRAW[s.look](s)
  if (see(map.gate.x, a, b)) gate(f.open ? 1 : 0, t)
  if (b > 3600) row(f, t, a, b)
  // 递伞的手要在孩子前面，被抓时也是
  const kid = () => { if (lost?.why === 'fall') { c.globalAlpha = clamp(1 - lost.t * 2); child(f, t); c.globalAlpha = 1 } else child(f, t, lift) }
  kid()
  // 躲得住人的课桌画在孩子前面
  for (const [l, r] of map.covers) if (r - l < 90 && l < 3000 && see(l, a, b)) schoolDesk((l + r) / 2, l)
  if (see(5019, a, b)) { const s = 5019; for (let i = 0; i < 5; i++) rect(s - 26 + hash(i) * 5, -122 - 7 - i * 6.4, 50, 5.8, ['#e4dcc0', '#c9c2a8', '#a7b4b8'][i % 3]) }
  if (see(f.cart.x, a, b)) rollingBoard(f, t)
}

export function lights2(f, t) {
  const L = [], h = f.her, k = f.kid, dead = x => f.dark > x - 60 ? 0 : f.dark > x - 260 ? (Math.sin(t * 40 + x) > -.2 ? .8 : .15) : 1
  const flick = n => .92 + .08 * Math.sin(t * 13 + n) * Math.sin(t * 4.1 + n * 2)
  // 她看过来的时候，教室里的灯会暗一下，她的目光是冷的
  const look = h.state === 'look' ? clamp(h.t * 6) : h.state === 'watch' ? 1 : h.state === 'tell' ? .3 * clamp(h.t * 2) : h.state === 'back' ? 1 - clamp(h.t * 4) : 0
  for (const x of TUBES) L.push({ x, y: -270, r: 330, p: (.78 - look * .2) * flick(x) * dead(x), warm: .5 * (1 - look * .7) * dead(x), lamp: [x, -404], tube: 1 })
  for (const x of LATE) L.push({ x, y: -270, r: 300, p: .62 * flick(x) * dead(x), warm: .5 * dead(x), lamp: [x, -404], tube: 1 })
  for (const x of RAIN) L.push({ x, y: -200, r: 260, p: .6 })
  for (const [l, r] of map.windows) L.push({ x: (l + r) / 2, y: -120, r: 270, p: .7 })
  if (h.state !== 'gone') L.push({ x: h.x, y: -270, r: 330, p: .82 })
  if (look > .05 && !f.chase && !['count', 'give'].includes(h.state)) {
    // 目光照到的范围，就是会被看见的范围
    const reach = f.zone === 'march' ? [f.tail - 60, f.row.x + 90] : [...map.windows, map.room, map.empty, map.line, map.desk].find(([l, r]) => k.x > l - 60 && k.x < r + 60)
    if (reach) { const l = Math.max(reach[0], k.x - 620), r = Math.min(reach[1], k.x + 620); L.push({ x: (l + r) / 2, y: -40, r: Math.max(220, (r - l) * .6), p: .5 * look, beam: [[h.x - 10, -350], [h.x + 10, -350], [r, 0], [l, 0]], tint: '190,235,255' }) }
  }
  if (h.state === 'give' || h.state === 'count') L.push({ x: map.gift, y: -70, r: 300, p: .9, warm: .8 })
  L.push({ x: 8626, y: -170, r: 430, p: .97, warm: 1.2 }, { x: 8394, y: -120, r: 150, p: .8, warm: .5 })
  if (!f.bell) L.push({ x: map.cord, y: -180, r: 120, p: .6, warm: .5 })
  L.push({ x: k.x, y: k.y - 28, r: 145, p: .56 })
  return L
}
/** 日光灯管 */
export function tube(x, y, on) {
  line([[x - 40, y - 70], [x - 40, y]], 1.6, '#1d2322'); line([[x + 40, y - 70], [x + 40, y]], 1.6, '#1d2322'); rect(x - 54, y - 4, 108, 6, '#39413f'); rect(x - 50, y + 2, 100, 5, on > .2 ? '#fff3cf' : '#4a504c')
}
