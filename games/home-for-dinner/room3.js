// 三楼「酒席」的立体画面。世界坐标：x 往前，Y 往上（规则里的 y 取反），z 往右。
import { map, notes, checkpoints, WIDE, CHOP, HOST } from './floor3.js'
import { shared, Batch, MAT, V3 } from './gl.js'
import { add, sub, mul, norm, len, mix3, cross, TAU, hash, clamp, mix, ease, damp, RED, GOLD, WOOD, WHITE, DARK, SKIN, FLUSH, SUITS, FLOWER, makeSheet, decal as stick, paw, arm, shot, boy } from './kit3.js'
const HALL = 7460, DOOR = 430

// —— 字 ——
let sheet, cells
function letters() {
  ({ sheet, cells } = makeSheet(cell => {
  cell('banner', '满月酒', 760, 190, 150, '#ffd98a', '#8d1a14', 60)
  notes.forEach((n, i) => cell('n' + i, n.text, 250, 96, 44 - Math.max(0, n.text.length - 5) * 4, '#2b2620', '#dccfa4'))
  cell('dry', '本桌不喝酒', 300, 96, 48, '#8d1a14', '#eee0bd'); cell('book', '礼 簿', 180, 96, 52, '#ffd98a', '#7a1712'); cell('hall', '三 楼', 220, 96, 56, '#ffd98a', '#43110d'); cell('four', '四 楼', 220, 96, 56, '#bcd6ea', '#16202a')
  }))
}
const decal = (b, id, ...rest) => stick(b, cells, id, ...rest)

// —— 不动的东西 ——
const LAMPS = []
function table(b, l, r, o = {}) {
  const w = r - l, x = (l + r) / 2, half = o.half ?? 116, top = o.top ?? 150, drop = o.drop ?? 44
  b.box(x, top - 5, o.z ?? 0, w, 10, half * 2, o.cloth ?? RED, MAT.cloth, [0, .12]); b.box(x, top + .6, o.z ?? 0, w - 16, 1.2, half * 2 - 16, [.7, .56, .4], MAT.plain, [0, .55])
  for (const s of [-1, 1]) { b.box(x, top - drop / 2, (o.z ?? 0) + s * half, w, drop, 2, o.cloth ?? RED, MAT.cloth); b.box(s > 0 ? r : l, top - 13, o.z ?? 0, 2, 26, half * 2, o.cloth ?? RED, MAT.cloth) }
  if (!o.bare) for (const u of [l + 14, r - 14]) for (const s of [-1, 1]) b.up('rod', [u, 0, (o.z ?? 0) + s * (half - 16)], 5, top - 10, WOOD, MAT.wood)
}
function feast(b, l, r, z0 = 0, top = 151, spread = 84) {
  for (let x = l + 40, i = 0; x < r - 20; x += 52, i++) {
    for (const s of [-1, 1]) {
      const h = hash(x + s), z = z0 + s * (spread * .35 + h * spread * .6)
      if (h < .3) { b.up('bottle', [x, top, z], 6.5, 44, h < .15 ? [.05, .2, .09] : [.75, .72, .66], MAT.gloss, [0, .9]); if (h > .15) b.up('rod', [x, top + 12, z], 6.8, 12, [.6, .05, .04]) }
      else if (h < .72) { b.up('plate', [x, top, z], 19, 5, WHITE, MAT.gloss, [0, .8]); const food = [[.42, .15, .05], [.2, .32, .09], [.6, .36, .1], [.5, .08, .04]][Math.floor(h * 37) % 4]; for (let j = 0; j < 7; j++) b.ball([x + (hash(j + x) - .5) * 20, top + 5 + hash(j) * 4, z + (hash(j + x + .5) - .5) * 20], 4 + hash(j + .3) * 3, food, 0, [0, .7]) }
      else { b.up('bowl', [x, top, z], 12, 10, WHITE, MAT.gloss, [0, .8]); b.up('rod', [x, top + 7, z], 9.5, 1, [.5, .3, .1], 0, [0, .9]) }
      b.up('glass', [x + 25, top, z0 + s * spread], 4, 9, [.8, .78, .7], MAT.gloss, [0, 1])
    }
  }
}
function lantern(b, x, y, z, s = 1) {
  b.up('lantern', [x, y, z], 24 * s, 40 * s, [1, .13, .06], 0, [1.35, 0]); b.up('rod', [x, y + 39 * s, z], 9 * s, 4 * s, GOLD, MAT.metal, [0, .8]); b.up('rod', [x, y - 3 * s, z], 9 * s, 4 * s, GOLD, MAT.metal, [0, .8]); b.up('rod', [x, y - 26 * s, z], 2.4 * s, 24 * s, [.7, .12, .05]); b.seg([x, y + 42 * s, z], [x, 640, z], .8, DARK)
}
function crates(b, s) {
  for (let y = 0, n = Math.max(1, Math.round(s.h / 48)), h = s.h / n; y < n; y++) for (let z = -1.5; z <= 1.5; z++) { const c = [[.5, .1, .05], [.08, .22, .3], [.42, .3, .06]][Math.floor(hash(s.x + y * 3 + z) * 3)]; b.box(s.x + s.w / 2, -s.y - s.h + (y + .5) * h, z * 52, s.w - 2, h - 2, 50, c, 0, [0, .35]); b.box(s.x + s.w / 2, -s.y - s.h + (y + .5) * h + h * .2, z * 52, s.w + .5, h * .2, 30, mul(c, .35)); if (y === n - 1 && s.h < 80) for (let i = 0; i < 4; i++) b.up('rod', [s.x + s.w * (.2 + .2 * i), -s.y - 2, z * 52], 4, 2.2, [.05, .18, .08], MAT.gloss, [0, 1]) }
}
const LOOK = {
  ground: (b, s) => { const l = Math.max(s.x, -40), r = s.x + s.w; b.box((l + r) / 2, -100, 0, r - l, 200, 900, [.4, .19, .115], MAT.floor) },
  wall: (b, s) => b.box(s.x + s.w / 2, 300, 0, s.w, 640, 900, [.3, .2, .13], MAT.wall),
  board: (b, s) => { table(b, s.x, s.x + s.w, { drop: 128, half: 122, cloth: [.42, .035, .03], bare: true }); b.box(s.x, 80, 0, 3, 130, 244, [.42, .035, .03], MAT.cloth) },
  crates, 
  bottles: (b, s) => { for (let z = -108; z <= 108; z += 18) b.up('bottle', [s.x + s.w / 2 + (hash(z) - .5) * 16, 151, z], 8, 46, hash(z + 3) < .5 ? [.05, .22, .09] : [.72, .7, .64], MAT.gloss, [0, .95]) },
  bowls: (b, s) => { for (let z = -102; z <= 102; z += 34) for (let i = 0; i < 5; i++) b.up('bowl', [s.x + s.w / 2, 151 + i * 6.4, z], 17, 12, i % 2 ? WHITE : [.6, .66, .7], MAT.gloss, [0, .8]) },
  trolley: (b, s) => { const x = s.x + s.w / 2; b.box(x, 74, 0, s.w, 8, 210, [.55, .56, .55], MAT.metal, [0, .8]); b.box(x, 36, 0, s.w, 5, 206, [.42, .43, .42], MAT.metal, [0, .7]); for (const u of [-1, 1]) for (const z of [-98, 98]) { b.up('rod', [x + u * (s.w / 2 - 5), 4, z], 3, 72, [.5, .5, .5], MAT.metal, [0, .8]); b.ball([x + u * (s.w / 2 - 5), 6, z], 6, DARK) } for (let z = -80; z < 90; z += 40) for (let i = 0; i < 4; i++) b.up('plate', [x + (hash(z) - .5) * 20, 78 + i * 4 - 3, z], 18, 5, WHITE, MAT.gloss, [0, .8]) },
  panel: (b, s) => { const x = s.x + s.w / 2; for (let y = 34; y < 460; y += 17) b.box(x, y + 7, -103, s.w, 14, 174, [.36, .38, .37], MAT.metal, [0, .5]); b.box(x, 36, -48, s.w + 8, 8, 284, [.75, .5, .08], 0, [.1, .4]); b.up('rod', [x, 0, 92], 5, 40, [.3, .3, .3], MAT.metal, [0, .6]); b.box(x, 240, -14, s.w + 4, 400, 5, [.3, .31, .3], MAT.metal, [0, .4]) },
}
function chair(b, x, z, side) { b.box(x, 78, z, 74, 9, 66, WOOD, MAT.wood); b.box(x, 150, z + side * 34, 70, 78, 6, [.3, .08, .05], MAT.wood); for (const u of [-30, 30]) for (const v of [-26, 26]) b.up('rod', [x + u, 0, z + v], 4, 76, WOOD, MAT.wood) }

const guests = []
function build() {
  const b = new Batch(); letters()
  for (const s of map.solids) LOOK[s.look](b, s)
  // 楼梯口：先是平着看的一小段
  b.box(195, 320, -156, 480, 660, 12, [.4, .3, .2], MAT.wall); decal(b, 'hall', [330, 250, -149], 44, [0, 0, 1]); decal(b, 'n0', [notes[0].x, 150, -149], 34, [0, 0, 1], .05)
  for (let i = 0; i < 9; i++) { const x = 96 + (i % 5) * 24, z = -126 + Math.floor(i / 5) * 18, big = hash(i + 9) > .3 ? 1.5 : .8; b.ball([x, 5 * big, z], 5 * big, SUITS[i % 8], 0, [0, .5], 4.6 * big, 9 * big) }
  for (const s of [-1, 1]) { b.box(DOOR, 330, s * 275, 26, 700, 310, [.4, .3, .2], MAT.wall); b.box(DOOR, 140, s * 122, 34, 280, 14, [.34, .06, .04], MAT.wood); b.box(DOOR + 66, 138, s * 128, 118, 272, 8, [.42, .05, .035], MAT.wood); b.ball([DOOR + 112, 130, s * 122], 6, GOLD, MAT.metal, [0, 1]) }
  b.box(DOOR, 470, 0, 26, 380, 260, [.4, .3, .2], MAT.wall); b.box(DOOR, 284, 0, 36, 16, 258, [.34, .06, .04], MAT.wood)
  // 大厅
  for (const s of [-1, 1]) b.box((DOOR + HALL) / 2, 320, s * 440, HALL - DOOR, 660, 14, [.4, .3, .2], MAT.wall)
  b.box((DOOR + HALL) / 2, 646, 0, HALL - DOOR, 12, 900, [.09, .05, .04])
  for (let x = 640, i = 0; x < HALL - 60; x += 250, i++) for (const s of [-1, 1]) lantern(b, x + s * 40, 372 + hash(i + s) * 40, s * (225 + hash(i) * 60), .9 + hash(i + 4) * .3)
  for (const x of [830, 3300, 6480]) decal(b, 'banner', [x, 392, 0], 92, [-1, 0, 0])
  for (const x of [830, 3300, 6480]) for (const s of [-1, 1]) b.seg([x, 436, s * 180], [x, 640, s * 180], 1.4, DARK)
  for (const [l, r] of map.tables) {
    const main = r === map.tables.at(-1)[1], end = main ? 7282 : r; table(b, l, end); feast(b, l, end)
    for (let x = (l + end) / 2, n = Math.max(1, Math.round((end - l) / 330)), i = 0; i < n; i++) LAMPS.push([l + (end - l) * (i + .5) / n, 0])
  }
  for (const [l, r] of map.small) { table(b, l, r, { half: 66, drop: 34 }); feast(b, l + 4, r, 0, 151, 40); LAMPS.push([(l + r) / 2, 0]) }
  for (const s of map.solids) if (s.look === 'board') for (let x = s.x + 170; x < s.x + s.w; x += 330) LAMPS.push([x, 0])
  LAMPS.push([1550, 0], [2200, 0], [4600, 0], [4850, 0])
  decal(b, 'dry', [2896, 176, 0], 34, [-1, 0, 0]); decal(b, 'book', [536, 172, 40], 30, [-1, 0, 0])
  // 门那面墙
  b.box(HALL + 9, 330, -285, 18, 700, 310, [.4, .3, .2], MAT.wall); b.box(HALL + 9, 470, -30, 18, 380, 200, [.4, .3, .2], MAT.wall)
  // 后厨走廊
  b.box(8830, 330, -196, 2720, 700, 12, [.46, .5, .44], MAT.tile)
  for (let x = 7580; x < 9900; x += 210) { const h = hash(x); b.box(x, 236, -176, 150, 6, 30, [.4, .4, .4], MAT.metal, [0, .6]); for (let i = 0; i < 4; i++) b.up(['bowl', 'bottle', 'rod', 'bowl'][Math.floor(hash(x + i) * 4)], [x - 52 + i * 34, 239, -176], 11, 20 + hash(x + i + 1) * 16, h < .5 ? [.5, .5, .48] : [.3, .12, .06], MAT.metal, [0, .7]) }
  for (let x = 7620; x < 9900; x += 330) LAMPS.push([x, 1])
  for (const s of [map.steamers].flat()) for (let i = 0; i < 3; i++) { b.up('rod', [s, i * 17, -58], 32, 15, [.55, .37, .16], MAT.wood); b.up('rod', [s, i * 17 + 14, -58], 33.5, 3, [.42, .26, .1], MAT.wood) }
  for (const s of map.steamers) for (let i = 0; i < 6; i++) { const a = i * TAU / 5; b.ball([s + (i < 5 ? Math.cos(a) * 18 : 0), i < 5 ? 54 : 60, -58 + (i < 5 ? Math.sin(a) * 18 : 0)], 9, [.95, .9, .8], 0, [.12, .1], 7) }
  for (const v of map.vents) { const y = v.x === 9205 ? -90 : 1; b.box(v.x, y + 1, 0, v.w, 3, WIDE * 2 + 16, [.2, .19, .18], MAT.metal, [0, .6]); for (let i = -4; i <= 4; i++) b.box(v.x + i * v.w / 10, y + 4, 0, 4, 2, WIDE * 2, [.9, .32, .1], 0, [.3, 0]) }
  // 字条贴在柱子上
  notes.forEach((n, i) => {
    if (!i) return
    if (n.x > HALL) return decal(b, 'n' + i, [n.x, -n.y, -189], 38, [0, 0, 1], n.tilt)
    const s = i % 2 ? -1 : 1, z = s * 196; b.box(n.x + 16, 320, z, 28, 640, 28, [.34, .06, .04], MAT.wood); decal(b, 'n' + i, [n.x + 1, -n.y + 4, z - s * 6], 36, [-1, 0, -s * .5], n.tilt)
  })
  // 楼梯口：上面有电视的光
  b.box(9990, 160, -150, 10, 330, 90, [.2, .2, .22], MAT.wood); for (let i = 0; i < 9; i++) b.box(10000 + i * 26, i * 17 + 8, -60, 28, i * 34 + 17, 230, [.24, .25, .28], 0, [0, .3])
  decal(b, 'four', [9960, 268, -185], 44, [0, 0, 1])
  // 客人：每只手一个主人，其余座位补满
  const seat = (x, side, more) => { guests.push({ x, side, z: side * 196, seed: x + side * 7.3, ...more }); if (!more?.stand) chair(b, x, side * 200, side) }
  map.hands.forEach((h, i) => { const x = (h.a + h.b) / 2, side = i % 2 && x < 7200 ? 1 : -1; seat(x, side, { hand: i, stand: !map.tables.some(([l, r]) => x > l && x < r) && !(x > 5820 && x < 6010) }) })
  for (const [l, r] of [...map.tables.slice(1), [4960, 5820], [6010, 6360]]) for (const side of [-1, 1]) for (let x = l + 62; x < r - 40; x += 104) if (!guests.some(g => g.side === side && Math.abs(g.x - x) < 88) && !(side > 0 && Math.abs(x - map.man) < 100) && x < 7240) seat(x, side)
  chair(b, map.man, 204, 1)
  // 远处的桌子只是影子
  for (let x = 640; x < HALL - 200; x += 430) for (const s of [-1, 1]) { const z = s * 352, q = x + s * 60; if (s > 0 && q > 6850) continue; b.box(q, 146, z, 210, 9, 100, RED, MAT.cloth); feast(b, q - 100, q + 100, z, 151, 30); for (let i = 0; i < 3; i++) { const u = q - 74 + i * 74, c = SUITS[Math.floor(hash(u) * 8)]; b.up('torso', [u, 96, z + s * 62], 34, 128, c, 0, [0, .1], 26); b.ball([u, 250, z + s * 52], 23, SKIN, MAT.skin, [0, .2], 27); b.ball([u, 262, z + s * 58], 24, DARK, 0, [0, .3], 22); b.box(q - 74 + i * 74, 60, z - s * 40, 20, 120, 16, [.09, .08, .08]) } }
  return b
}

/** 一个坐着吃喝的人。没有眼睛，只有嘴。 */
function guest(b, f, t, g, R, dt) {
  const { x, side, z, seed } = g, q = f.toast, h = g.hand === undefined ? null : f.hands[g.hand], still = f.man.state !== 'drink' && f.man.state !== 'left' && f.man.state !== 'gone', sober = h?.sober
  const cheer = !sober && !still && q.state === 'cheers' ? ease(clamp(q.t * 4)) * ease(clamp((2.6 - q.t) * 4)) : 0, pour = !sober && !still && q.state === 'fill' ? 1 : 0
  const cloth = sober ? FLOWER[Math.floor(hash(seed) * 3)] : SUITS[Math.floor(hash(seed) * 8)], fat = .9 + hash(seed + 2) * .35, tall = g.stand ? 175 : 86, breath = Math.sin(t * 1.6 + seed) * 2
  const lean = still ? 26 : 34 + Math.sin(t * .8 + seed) * 6 - cheer * 40 + (h?.state === 'down' ? 14 : 0), up = 142 + breath
  if (g.stand) for (const s of [-1, 1]) { b.limb([x + s * 20, 178, z], [x + s * 22, 12, z], 15, mul(cloth, .55)); b.ball([x + s * 22, 8, z - side * 10], 13, [.04, .035, .03], 0, [0, .7], 8, 24) }
  else for (const s of [-1, 1]) { b.limb([x + s * 19, 100, z], [x + s * 21, 104, side * 146], 15, mul(cloth, .55)); b.limb([x + s * 21, 104, side * 146], [x + s * 21, 14, side * 142], 12, mul(cloth, .5)); b.ball([x + s * 21, 8, side * 130], 11, [.04, .035, .03], 0, [0, .7], 8, 21) }
  b.put('torso', [44 * fat, 0, 0], [0, up, -side * lean], [0, 0, 35 * fat], [x, tall, z], cloth, 0, [0, .12])
  const neck = [x, tall + up - 2, z - side * lean], face = still ? norm(sub([f.kid.x, 30 - f.kid.y, f.kid.z], add(neck, [0, 24, 0]))) : norm([Math.sin(t * .5 + seed) * .3, -.32 + cheer * 1.5 + (pour ? .1 : 0), -side])
  R.face[g.i] = R.face[g.i] ? norm(mix3(R.face[g.i], face, 1 - Math.exp(-dt * 6))) : face
  const F = R.face[g.i], Rr = norm(cross([0, 1, 0], F)), U = cross(F, Rr), H = add(neck, add([0, 27, 0], mul(F, 8))), at = (u, v, w) => add(H, add(add(mul(Rr, u), mul(U, v)), mul(F, w)))
  const skin = mix3(SKIN, FLUSH, .25 + hash(seed + 5) * .3)
  b.seg(sub(neck, [0, 8, 0]), H, 13, skin, MAT.skin); b.put('ball', mul(Rr, 28), mul(U, 33), mul(F, 28), H, skin, MAT.skin, [0, .35])
  b.put('ball', mul(Rr, 29.5), mul(U, 27), mul(F, 27), at(0, 12, -7), hash(seed + 4) < .18 ? skin : hash(seed + 6) < .3 ? [.3, .28, .26] : DARK, 0, [0, .4]); if (hash(seed + 7) < .35) b.ball(at(0, 36, -14), 12, DARK, 0, [0, .4])
  for (const s of [-1, 1]) { b.ball(at(s * 28, -2, -3), 6, skin, MAT.skin, undefined, 8); b.ball(at(s * 15, -5, 19), 8.5, FLUSH, MAT.skin, [0, .3]) }
  b.ball(at(0, 2, 28), 5.5, FLUSH, MAT.skin, [0, .4])
  // 眼睛的地方是两道油光的褶子
  for (const s of [-1, 1]) b.put('ball', mul(Rr, 7), mul(U, 1.3), mul(F, 2.4), at(s * 11, 8, 25.4), mul(skin, .45), MAT.skin)
  const chew = still ? 0 : cheer ? .9 : Math.max(0, Math.sin(t * (6 + hash(seed) * 3) + seed)) * .8 + .1, gape = 3 + chew * 9
  b.put('ball', mul(Rr, 13 + chew * 2), mul(U, gape), mul(F, 7), at(0, -13 - chew * 3, 23.5), [.09, .012, .012], 0, [0, .8]); if (chew > .2) for (let i = -2; i <= 2; i++) b.put('box', mul(Rr, 4), mul(U, 4), mul(F, 3), at(i * 4.4, -13 - chew * 3 + gape * .72, 28), [.82, .74, .55], 0, [0, .7])
  // 手
  const SH = s => [x + s * 40 * fat, tall + up * .8, z - side * lean * .8], mouth = at(0, -14, 34)
  const s1 = side, a1 = SH(-s1), tab = [x - s1 * 34, 160, side * 104]; const d1 = arm(b, a1, g.stand ? [x - s1 * 30, 190, side * 120] : tab, 78, [0, -.4, side], cloth); paw(b, g.stand ? [x - s1 * 30, 190, side * 120] : tab, d1, [0, -1, 0], 1.05, .5, skin)
  const a2 = SH(s1); let to, hold = 0
  if (!h) { const u = still ? 0 : Math.max(0, Math.sin(t * 1.9 + seed * 3)); to = cheer ? mix3([x + 20, 176, side * 90], [mouth[0], mouth[1] + 14, mouth[2]], cheer) : mix3([x + s1 * 22, 166, side * 78], mouth, u * .95); hold = cheer || pour ? 1 : 2 }
  else {
    const mid = (h.a + h.b) / 2
    to = { up: [mid, 170, side * 84], tell: [mid + Math.sin(t * 30) * 3, 118, side * 134], down: [h.x, 15 + Math.abs(Math.sin(t * 5 + h.i)) * 4, h.z], toast: still ? [mid, 168, side * 100] : [mouth[0], mouth[1] + 14, mouth[2]], eat: mix3(mouth, add(mouth, [0, -16, 0]), .5 + .5 * Math.sin(t * 9)) }[h.state]
    if (h.stay && h.state === 'tell') to = [h.x, 70, side * 100]
    hold = h.state === 'toast' && !still ? 1 : h.state === 'eat' ? 3 : 0
    const L = f.lost && f.caught === h ? R.lift : null; if (L) { to = L }
    const w = R.hands[g.hand] ??= to.slice(); R.hands[g.hand] = to = mix3(w, to, 1 - Math.exp(-dt * (h.state === 'down' ? 16 : 9)))
  }
  const low = to[1] < 110, d2 = arm(b, a2, to, low ? 128 : 84, low ? [0, .25, side] : [0, -.5, side], cloth, { r: low ? 14 : 15, skin }); paw(b, to, low ? norm([d2[0] * .3, -.45, -side * .8]) : d2, low ? [0, -1, 0] : [0, -.4, -side], low ? 1.25 : 1.05, f.lost && f.caught === h ? 1 : hold ? .8 : .35 + .25 * Math.sin(t * 7 + seed), skin)
  if (hold === 1) shot(b, add(to, [0, 4, -side * 8])); if (hold === 3) b.ball(add(to, [0, 4, -side * 6]), 8, [.95, .9, .8], 0, [.1, .1], 6.5)
  if (hold === 2) for (const k of [-1.6, 1.6]) b.seg(add(to, [k, 8, 0]), add(to, [k * .3, -14, -side * 40]), 1.1, [.5, .28, .1])
}
/** 挨桌敬酒的人 */
function hostman(b, f, t, R, dt) {
  const h = f.host, x = h.x, z = 128, walk = h.state === 'walk', ph = h.stride * .05, sw = walk ? Math.sin(ph) * 34 : 0, cloth = [.16, .05, .06], skin = mix3(SKIN, FLUSH, .7), d = h.dir
  for (const s of [-1, 1]) { const fx = x + sw * s, k = [x + sw * s * .4 + d * 10, 92, z + s * 20]; b.limb([x, 186, z + s * 18], k, 17, mul(cloth, .6)); b.limb(k, [fx, 14 + Math.max(0, s * Math.cos(ph)) * (walk ? 14 : 0), z + s * 20], 13, mul(cloth, .55)); b.ball([fx + d * 10, 9 + Math.max(0, s * Math.cos(ph)) * (walk ? 14 : 0), z + s * 20], 25, [.04, .03, .03], 0, [0, .8], 9, 12) }
  const bow = walk ? 46 : h.state === 'drink' ? -12 : 20, top = [x + d * bow, 318 + Math.abs(Math.sin(ph)) * 5, z - (walk ? 34 : 8)]
  b.put('torso', [46, 0, 0], sub(top, [x, 172, z]), [0, 0, 56], [x, 172, z], cloth, 0, [0, .2])
  const F = norm(h.state === 'drink' ? [d * .5, .75, -.2] : [d, -.35, -.5]), Rr = norm(cross([0, 1, 0], F)), U = cross(F, Rr), H = add(top, add([0, 24, 0], mul(F, 12))), at = (u, v, w) => add(H, add(add(mul(Rr, u), mul(U, v)), mul(F, w)))
  b.put('ball', mul(Rr, 31), mul(U, 36), mul(F, 31), H, skin, MAT.skin, [0, .45]); b.put('ball', mul(Rr, 32), mul(U, 25), mul(F, 29), at(0, 16, -8), DARK, 0, [0, .5]); b.put('ball', mul(Rr, 17), mul(U, walk ? 5 : 12), mul(F, 7), at(0, -14, 27), [.09, .01, .01], 0, [0, .8]); for (const s of [-1, 1]) b.ball(at(s * 17, -4, 21), 9, FLUSH, MAT.skin, [0, .4])
  for (let i = -2; i <= 2; i++) b.put('box', mul(Rr, 4.6), mul(U, 4), mul(F, 3), at(i * 5, -11 + (walk ? 0 : 6), 32), [.82, .74, .55])
  const L = f.lost && f.caught === h ? R.lift : null
  let to = L ?? (walk ? [x + d * HOST.reach, 16 + Math.abs(Math.sin(t * 5)) * 5, h.z] : h.state === 'eat' ? at(0, -14, 40) : [x + d * 30, 300, 40])
  R.host = to = R.host ? mix3(R.host, to, 1 - Math.exp(-dt * 13)) : to
  const S = add(top, [0, -34, -40]), dir = arm(b, S, to, 160, [-d * .5, 0, 1], cloth, { r: 16, skin }); paw(b, to, walk || L ? [d * .5, -.6, -.5] : dir, [0, -1, 0], 1.4, L ? 1 : walk ? .3 : .8, skin); if (h.state === 'eat') b.ball(add(to, [0, 3, 0]), 8, [.95, .9, .8])
  const S2 = add(top, [0, -30, 38]), bt = h.state === 'drink' ? at(4, -12, 44) : [x + d * 60, 236, z + 40]; R.bt = R.bt ? mix3(R.bt, bt, 1 - Math.exp(-dt * 8)) : bt; const d3 = arm(b, S2, R.bt, 92, [0, -1, .4], cloth, { r: 15, skin }); paw(b, R.bt, d3, [0, 0, -1], 1.15, .9, skin); b.up('bottle', add(R.bt, [d * 8, -16, 0]), 8, 52, [.75, .72, .66], MAT.gloss, [0, 1])
}
/** 背对着你的男人。从头到尾看不见脸。 */
function father(b, f, t, R, dt) {
  const m = f.man, x = map.man, z = 200, shirt = [.66, .65, .6], k = f.kid, K = [k.x, -k.y, k.z], bow = m.state === 'gone' ? 60 : 42 + Math.sin(t * .9) * 3, up = 146
  for (const s of [-1, 1]) { b.limb([x + s * 19, 100, z], [x + s * 21, 104, 148], 15, [.09, .1, .13]); b.limb([x + s * 21, 104, 148], [x + s * 21, 14, 144], 12, [.08, .09, .12]); b.ball([x + s * 21, 8, 132], 11, [.05, .04, .03], 0, [0, .5], 8, 21) }
  b.put('torso', [42, 0, 0], [0, up, -bow], [0, 0, 32], [x, 86, z], shirt, 0, [0, .08])
  const neck = [x, 86 + up - 4, z - bow], H = add(neck, [0, 20, -12]); b.seg(sub(neck, [0, 6, 0]), H, 12, SKIN, MAT.skin); b.ball(H, 26, SKIN, MAT.skin, [0, .2], 31); b.put('ball', [28.5, 0, 0], [0, 31, -6], [0, 6, 28], add(H, [0, 5, 3]), [.045, .04, .04], 0, [0, .35])
  for (const s of [-1, 1]) b.ball(add(H, [s * 26, -2, 2]), 5.5, SKIN, MAT.skin, undefined, 8)
  const rest = [x + 26, 166, 92], drinkUp = m.state === 'drink' ? clamp(Math.sin(t * .7) * 3 - 1.6) : m.state === 'block' && m.t > 2.2 ? ease(clamp((m.t - 2.2) * 2)) * ease(clamp((3.6 - m.t) * 3)) : 0
  let to = mix3(rest, add(H, [6, 0, -36]), drinkUp), shield = m.state === 'block' && m.t < 2.2, give = m.state === 'offer' || (m.state === 'left' && m.t < .5)
  if (shield) to = add(K, [-26, 58, 14]); if (give) to = add(K, [-4, 60 + Math.sin(t * 2) * 2, 12])
  R.dad = R.dad ? mix3(R.dad, to, 1 - Math.exp(-dt * 5)) : to; to = R.dad
  const far = to[1] < 130, d = arm(b, [x + 40, 86 + up * .8, z - bow * .8], to, Math.max(84, len(sub(to, [x + 40, 200, 166])) * .53), [.2, far ? .4 : -.5, .8], shirt, { watch: !f.chase }); paw(b, to, far ? norm([d[0], -.35, d[2]]) : d, far ? [0, -1, 0] : [0, -.4, -1], 1.12, far ? .25 : .75); if (!far) shot(b, add(to, [0, 4, -8]))
  const l = [x - 34, 160, 104], d1 = arm(b, [x - 40, 86 + up * .8, z - bow * .8], l, 78, [0, -.4, 1], shirt); paw(b, l, d1, [0, -1, 0], 1.05, .4)
}
/** 递过来的那杯酒 */
function cup(b, f, t) {
  const m = f.man, k = f.kid; if (m.state !== 'ask' && m.state !== 'block') return
  const p = m.state === 'ask' ? ease(f.cup) : 1 - ease(clamp((m.t - .5) * 1.4)), from = [7190, 176, -96], to = [k.x - 26, 34 - k.y, k.z - 14], c = mix3(from, to, p), d = arm(b, [7190, 214, -168], c, 150, [0, .5, -1], [.24, .1, .1], { r: 14 }); paw(b, c, d, [0, -1, 0], 1.1, .7); shot(b, add(c, add(mul(d, 13), [0, 0, 0])))
}
function sticks(b, f, t, R) {
  const s = f.chop; if (s.state === 'rest') return
  const lock = s.state === 'aim' && s.t > CHOP.aim, y = s.state === 'aim' ? 104 - (lock ? 22 : 0) + Math.sin(t * 9) * 3 : s.state === 'strike' ? mix(80, 0, ease(clamp(s.t / .06))) : 130 * ease(clamp(s.t / CHOP.lift)), side = s.z >= 0 ? 1 : -1
  const tip = f.lost && f.caught === s ? R.lift : [s.x, 152 + y, s.z], h = add(tip, [-34, 118, side * 66])
  if (s.state === 'aim') { const r = lock ? 20 : 34 - s.t * 12; b.up('rod', [s.x, 152, s.z], r, 1.2, [.02, .004, .004], 0, [.01, 0]); for (let i = 0; i < 14; i++) { const a = i * TAU / 14 + t * 2; b.ball([s.x + Math.cos(a) * r, 153.6, s.z + Math.sin(a) * r], 1.7, [1, lock ? .16 : .5, .08], 0, [lock ? 1.8 : 1, 0]) } }
  const gap = s.state === 'aim' ? 11 : 4; for (const k of [-1, 1]) b.seg(add(tip, [0, 0, k * gap]), add(h, [0, 12, k * 5]), 3.2, [.55, .12, .06], 0, [0, .7], 'rod')
  const d = arm(b, [h[0] - 60, 300, side * 210], h, 96, [0, 1, side], SUITS[6], { r: 16 }); paw(b, h, d, [0, -1, 0], 1.4, .9)
  if (s.ate && s.state !== 'aim') b.ball(add(tip, [0, 6, 0]), 9, [.5, .2, .06], 0, [0, .7])
}
function dishes(b, f, t) {
  const { a, b: e, v } = map.wheel
  for (let i = 0; i < 14; i++) { const w = (e - a) / 13, u = ((i * w + v * f.clock) % (e - a + w) + e - a + w) % (e - a + w), l = Math.max(a, a + u - w), r = Math.min(e, a + u); if (r - l > 1) b.box((l + r) / 2, 150.9, 0, r - l, 2, 236, i % 2 ? [.3, .03, .025] : [.42, .24, .06], 0, [0, .8]) }
  const fish = (x, s) => { if (s < .05) return; b.up('plate', [x, 152, 0], 24 * s, 6, WHITE, MAT.gloss, [0, .8], 94); b.ball([x, 163, -4], 12 * s, [.5, .17, .05], 0, [0, .85], 11 * s, 62); b.ball([x, 163, -62], 10 * s, [.44, .14, .05], 0, [0, .85], 11, 17); b.put('taper', [3, 0, 0], [0, 6, 30 * s], [0, 18, 0], [x, 162, 52], [.44, .13, .05]); b.ball([x - 8, 167, -68], 2.4, [.9, .88, .8]); for (let j = 0; j < 9; j++) b.ball([x + (hash(j) - .5) * 20, 174 - Math.abs(j - 4), -40 + j * 10], 3.4, j % 2 ? [.18, .4, .1] : [.6, .06, .03], 0, [0, .5], 1.6) }
  map.dishes.forEach((_, i) => { const x = f.dish(i); fish(x, clamp(Math.min(x - a, e - x) / 26)) }); fish(map.still, 1)
}

// —— 镜头 ——
export const SIDE = -Math.PI / 2
/** 每一段从哪儿看：yaw 0 是背后，-90° 是侧面；high 画面能装下多高 */
function shotFor(f) {
  const k = f.kid, up = -k.y
  if (f.at === 0 && !f.turned) return { yaw: SIDE, high: 540, fov: .16, lift: 0, ahead: 66, y: 157 }
  if (f.chase) return { yaw: -1.12, high: 345, fov: .78, lift: 74, ahead: 120, y: 78 + up * .75 }
  if (f.man.state !== 'drink' || k.x > 7296) return { yaw: -1.7, high: 345, fov: .92, lift: 66, ahead: -330, y: 116 }
  if (k.x > 4780 && k.x < 6400 && (up > 20 || k.x < 4990)) return { yaw: -.12, high: 330, fov: .92, lift: 96, ahead: 90, y: 34 + up }
  if (k.x > 3280 && k.x < 4780) return { yaw: -.16, high: 330, fov: .95, lift: 74, ahead: 90, y: 66 + up * .5 }
  return { yaw: 0, high: 292, fov: .95, lift: 42, ahead: 90, y: 52 + up * .5 }
}
let stage, R, baked
export function open3(canvas) { stage = shared(canvas); if (!baked) { const b = build(); baked = stage.scene(b, sheet); guests.forEach((g, i) => (g.i = i)) } stage.use(baked) }
export const reset3 = () => { R = null }
export const yaw3 = () => R?.cam?.yaw ?? 0
const dyn = new Batch()

export function render3(f, t, dt, view, more = {}) {
  const { w, h } = view, k = f.kid
  stage.resize(Math.max(2, Math.round(w)), Math.max(2, Math.round(h)))
  R ??= { hands: [], face: [], cam: null }
  // 被抓住：提起来
  if (f.lost === 'grab' || f.lost === 'chop') { const p = ease(clamp((more.lost - .18) / .9)); R.lift = [k.x, 40 - k.y + p * 80, k.z] } else R.lift = null
  const b = dyn; b.clear()
  const want = shotFor(f), dist = s => s.high / 2 / Math.tan(s.fov / 2)
  if (!R.cam) R.cam = { ...want, d: dist(want), x: k.x, z: k.z }
  const C = R.cam, slow = f.turning ? 1.5 : 2.4
  C.yaw = damp(C.yaw, want.yaw, slow, dt); C.high = damp(C.high, want.high, slow, dt); C.fov = damp(C.fov, want.fov, slow * 1.1, dt); C.lift = damp(C.lift, want.lift, slow, dt); C.ahead = damp(C.ahead, want.ahead, slow, dt); C.y = damp(C.y, want.y, 4, dt)
  C.x = damp(C.x, k.x, 7, dt); C.z = damp(C.z, k.z * (want.yaw > -.5 ? .6 : .2), 5, dt)
  const tall = h > w ? 1.35 : 1, D = dist({ high: C.high * tall, fov: C.fov }), F = [Math.cos(C.yaw), 0, Math.sin(C.yaw)], sh = more.still ? 0 : more.shake ?? 0
  const at = [C.x + C.ahead * Math.max(.3, Math.abs(F[0])) + (Math.abs(F[0]) < .3 ? 0 : 0), C.y, C.z], eye = add(sub(at, mul(F, D)), [Math.sin(t * 71) * sh * .4, C.lift + Math.sin(t * 57) * sh * .4, 0])
  if (more.title) at[1] += 20
  const cam = { eye, at, fov: C.fov, near: !f.chase && D > 380 ? Math.max(6, Math.min((D - 380) * 3, D - 175)) : 6, // 绕过来的时候别被墙挡住
    far: D + 3600 }
  // 人和东西
  const lo = Math.min(eye[0], k.x) - 420, hi = k.x + 1500
  if (f.man.state !== 'gone' || true) for (const g of guests) if (g.x > lo && g.x < hi && !(D > 760 && g.x > 1500) && !(f.chase && g.x < f.dark - 200)) guest(b, f, t, g, R, dt)
  if (k.x > 2500 && k.x < 5200) hostman(b, f, t, R, dt)
  if (hi > map.man && f.dark < map.man + 200) father(b, f, t, R, dt)
  cup(b, f, t); if (hi > 5100 && lo < 6400) { dishes(b, f, t); sticks(b, f, t, R) }
  for (const o of f.buns) b.ball([o.x, 6 - o.y, o.z], 7.5, [.96, .91, .82], 0, [.2, .1], 6)
  boy(b, f, t, R, dt)
  // 门
  R.gate = damp(R.gate ?? (f.open ? 1 : 0), f.open ? 1 : 0, 3.4, dt); for (const s of f.chase ? [-1] : [-1, 1]) { const a = R.gate * (s > 0 ? 3.05 : 1.5), X = [Math.sin(a) * 1, 0, -s * Math.cos(a)], c = add([HALL + 9, 142, s * 128], mul(X, 63)); b.put('box', mul(X, 126), [0, 284, 0], mul(cross(X, [0, 1, 0]), 9), c, [.42, .05, .035], MAT.wood, [0, .4]); b.ball(add([HALL + 4, 130, s * 128], mul(X, 112)), 6, GOLD, MAT.metal, [.1, 1]) }
  if (!f.chase) b.box(HALL + 9, 330, 285, 18, 700, 310, [.4, .3, .2], MAT.wall)
  // 扯下来的桌布
  const pull = f.man.state === 'drink' ? 0 : 1; b.put('box', [pull ? 74 : 26, pull ? -4 : 0, 0], [0, pull ? 4 : 92, 0], [0, 0, pull ? 170 : 120], [pull ? 7318 : 7296, pull ? 3 : 100, 0], RED, MAT.cloth); if (pull) for (let i = 0; i < 16; i++) b.put(i % 3 ? 'bowl' : 'plate', [8, 3, 0], [2, 5, 1], [0, 0, 8], [7296 + hash(i) * 90, 5, -90 + hash(i + 4) * 180], WHITE, MAT.gloss, [0, .8])
  // 光
  const cheer = f.toast.state === 'cheers' && f.man.state === 'drink' ? 1 : 0, fill = f.toast.state === 'fill' && f.man.state === 'drink' ? .5 + .5 * Math.sin(f.toast.t * 12) : 0, hush = ['hush', 'ask', 'block', 'offer'].includes(f.man.state)
  R.lit = damp(R.lit ?? 1, hush ? .62 : 1 + cheer * .55 + fill * .16, 9, dt)
  const lights = []
  for (const [x, cold] of LAMPS) if (x > lo - 300 && x < hi) { const dead = f.dark > x - 80 ? 0 : f.dark > x - 300 ? (Math.sin(t * 40 + x) > -.2 ? .8 : .1) : 1, n = R.lit * dead * (.95 + .05 * Math.sin(t * 11 + x)); lights.push({ p: [x, cold ? 330 : 420, cold ? -40 : 0], r: cold ? 560 : 640, c: cold ? [1.5 * n, 1.55 * n, 1.25 * n] : [3.1 * n, 1.72 * n, .82 * n], s: 1 }); b.up('taper', [x, cold ? 336 : 426, cold ? -40 : 0], 26, 22, [.1, .05, .03]); b.ball([x, cold ? 334 : 424, cold ? -40 : 0], 9, [1, .85, .55], 0, [1.6 * dead + .05, 0]); stage.puff([x, cold ? 332 : 420, cold ? -40 : 0], 170, [.17 * n, .1 * n, .045 * n]) }
  lights.push({ p: add([k.x, -k.y, k.z], [-30, 62, 24]), r: 190, c: [.62, .5, .42], s: .12 })
  for (const h of f.hands) if (h.state === 'down' && Math.abs(h.x - k.x) < 700) lights.push({ p: [h.x, 46, h.z], r: 135, c: [1.05, .62, .42], s: 0 })
  if (k.x > 2900 && k.x < 5000) lights.push({ p: [f.host.x + f.host.dir * 60, 60, f.host.z + 30], r: 170, c: [1.1, .6, .4], s: 0 })
  if (k.x < 700) lights.push({ p: [170, 330, 70], r: 640, c: [1.7, 1.25, .8], s: .5 })
  if (hi > 9500) { const v = .8 + .3 * Math.sin(t * 9) * Math.sin(t * 4.3); lights.push({ p: [10080, 260, -20], r: 640, c: [.5 * v, .95 * v, 1.7 * v], s: .1 }) }
  for (const v of map.vents) if (v.x > lo && v.x < hi) { for (let i = 0; i < 18; i++) { const q = (t * .55 + i / 18) % 1; stage.puff([v.x + Math.sin(i * 9 + q * 5) * v.w * .22, (v.x === 9205 ? -90 : 4) + q * (-v.top + 60 + (v.x === 9205 ? 60 : 0)), Math.cos(i * 7 + q * 4) * 62], 46 + q * 70, mul([.34, .27, .2], .42 * (1 - q)), .1 * (1 - q)) } lights.push({ p: [v.x, 20, 0], r: 200, c: [1.2, .5, .2], s: 0 }) }
  for (const s of map.steamers) if (s > lo && s < hi) for (let i = 0; i < 6; i++) { const q = (t * .35 + i / 6) % 1; stage.puff([s + Math.sin(i * 5 + q * 3) * 12, 62 + q * 80, -58], 26 + q * 40, mul([.3, .25, .2], .4 * (1 - q)), .05) }
  if (f.chase) for (let i = 0; i < 34; i++) { const q = (t * (.4 + hash(i) * .5) + hash(i + 3)) % 1; stage.puff([f.dark + 20 + hash(i + 7) * 150 * (1 - q * .4), hash(i + 5) * 330, (hash(i + 9) - .5) * 380], 90 + hash(i) * 90, [0, 0, 0], .55 * Math.sin(q * Math.PI)) }
  // 灰尘
  for (let i = 0; i < 40; i++) { const x = eye[0] + ((hash(i) * 900 + t * (4 + hash(i) * 6)) % 900), y = (hash(i + .5) * 330 + t * 5) % 330; stage.puff([x, y, (hash(i + .7) - .5) * 420], 2.6, [.3, .2, .11]) }
  stage.render(b, cam, { lights, focus: [k.x + (C.yaw < -.5 ? 60 : 260), 0, 0], span: 640, fog: [.034, .014, .011], fogD: D > 760 ? 1e5 : f.chase ? 1500 : 980, dark: f.dark, amb: [.1, .062, .052], doubt: more.doubt ?? 0, black: clamp(more.black ?? 0), time: t, still: more.still })
}
