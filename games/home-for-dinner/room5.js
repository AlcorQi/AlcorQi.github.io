// 顶楼「家」的立体画面。她坐在桌子对面，东西放好一样，她的脸就清楚一点；结尾镜头转过去，才看见坐着的是谁。
import { map, notes, WALLS, DEEP, END, VISIT } from './floor5.js'
import { shared, Batch, MAT } from './gl.js'
import { add, sub, mul, norm, len, mix3, cross, TAU, hash, clamp, mix, ease, damp, GOLD, WOOD, WHITE, DARK, SKIN, makeSheet, decal as stick, paw, arm, boy } from './kit3.js'
import { LOOK as OLD, mid, block, bend, HERS } from './room4.js'

const PAPER = '#b9a873', INK = '#17110d', BLUE = [.16, .34, .58], BOWL = [.26, .5, .78], HAIR = [.19, .12, .085], QUILT = [.2, .36, .5]
const HER = { x: 970, z: -166 }, MINE = [970, 151, 58]
let sheet, cells
const decal = (b, id, ...rest) => stick(b, cells, id, ...rest)
const letters = () => ({ sheet, cells } = makeSheet(cell => {
  const note = (id, text) => cell(id, text, 72 + text.length * 44, 96, 50, INK, PAPER, -3, 700)
  notes.forEach((n, i) => note('n' + i, n.text)); note('real', '小满 今天来过')
  cell('home', '家', 120, 120, 84, '#ffd98a', '#43110d', 0, 700); cell('name', '小满', 200, 96, 76, '#e9ead8', '#1d3529', 4); cell('here', '到', 96, 96, 76, '#ffe9a0', '#1d3529'); cell('six', '六岁', 120, 60, 44, INK, PAPER, 0, 700); cell('grown', '十八岁', 160, 60, 44, INK, PAPER, 0, 700); cell('mama', '我的妈妈', 220, 60, 42, '#35506b', '#efe6c8', 0, 700)
}))

const LOOK = {
  ...OLD,
  step(b, s) { block(b, s, WOOD, MAT.wood, [0, .4]) },
  table(b, s) {
    block(b, s, WOOD, MAT.wood, [0, .5]); const y = s.t; b.box(970, y + .6, 0, 252, 1.2, 182, [.4, .31, .2], MAT.cloth)
    // 都是他爱吃的
    const dish = (x, z, food, n, r = 27) => { b.up('plate', [x, y + 1, z], r, 7, WHITE, MAT.gloss, [0, .8]); for (let i = 0; i < n; i++) { const a = hash(i + x) * TAU, q = Math.sqrt(hash(i + z + 9)) * r * .6; b.ball([x + Math.cos(a) * q, y + 8 + hash(i) * 5, z + Math.sin(a) * q], 4.4 + hash(i + 3) * 2, mix3(food, [.9, .6, .3], hash(i + 5) * .2), 0, [0, .8], 3.6) } }
    dish(910, -14, [.44, .1, .04], 20); dish(1034, -8, [.86, .56, .1], 18); dish(972, -28, [.2, .38, .08], 20, 25); b.up('bowl', [972, y + 1, 18], 24, 19, WHITE, MAT.gloss, [0, .8]); b.up('rod', [972, y + 15, 18], 20, 1, [.7, .5, .22], 0, [0, 1])
    b.up('bowl', [970, y + 1, -66], 14, 11, WHITE, MAT.gloss, [0, .8]); for (const [x, z, w] of [[994, -66, 0], [866, 24, 1]]) for (const q of [-2, 2]) b.seg(w ? [x - 14, y + 3, z + q] : [x + q, y + 3, z - 14], w ? [x + 16, y + 3, z + q] : [x + q, y + 3, z + 14], 1, [.5, .3, .12])
  },
  her(b) { const { x, z } = HER; b.box(x, 78, z, 84, 9, 74, WOOD, MAT.wood); for (const u of [-34, 34]) { for (const v of [-30, 30]) b.up('rod', [x + u, 0, z + v], 4, 76, WOOD, MAT.wood); b.up('rod', [x + u, 76, z - 34], 4, 96, WOOD, MAT.wood) } b.box(x, 160, z - 34, 78, 26, 5, WOOD, MAT.wood); b.box(x, 84, z, 78, 7, 68, [.42, .16, .16], MAT.cloth) },
  his(b, s) { const [x, z, w] = mid(s); b.box(x, s.t - 5, z, w, 10, 76, WOOD, MAT.wood, [0, .4]); for (const u of [-34, 34]) for (const v of [-32, 32]) b.up('rod', [x + u, 0, z + v], 4, s.t - 6, WOOD, MAT.wood) },
  hisback(b, s) { const [x, z] = mid(s); for (const v of [-34, 34]) b.up('rod', [x, 60, z + v], 4, 100, WOOD, MAT.wood); for (const y of [104, 144]) b.box(x, y, z, 5, 18, 70, WOOD, MAT.wood) },
  stool() {}, // 会换样子，在每帧里画
  fridge(b, s) {
    block(b, s, [.55, .6, .56], MAT.metal, [0, .6]); const [x] = mid(s), z = s.z1 + 1; b.box(x, 168, z, 92, 2, 2, DARK); for (const y of [120, 200]) b.box(s.x1 - 12, y, z + 3, 4, 40, 5, [.7, .7, .68], MAT.metal, [0, 1])
    // 他画的妈妈，一直贴在这儿
    const p = (u, v, w = 0) => [x - 14 + u, 206 + v, z + 1 + w]; b.box(...p(0, 0), 58, 66, 1, [.94, .9, .78]); const dot = (u, v, r, c, ry = r, w = 1) => b.ball(p(u, v, w), r, c, 0, [.08, 0], ry, .5)
    dot(0, 10, 15, HAIR, 15, .4); for (const o of [-1, 1]) dot(o * 13, 0, 4, HAIR, 11, .4); dot(0, 5, 12.5, [.94, .78, .62], 13); dot(0, 16, 12, HAIR, 5, 1.6); for (const o of [-1, 1]) { dot(o * 4.6, 6, 1.5, DARK, 1.9, 1.8); dot(o * 8, 0, 2.2, [.9, .57, .47], 1.5, 1.6) } for (let i = -3; i <= 3; i++) dot(i * 1.5, -2.6 + i * i * .22, 1, [.76, .27, .22], 1, 1.8); decal(b, 'mama', p(0, -22, 1.4), 13, [0, 0, 1])
  },
  side(b, s) { block(b, s, [.3, .15, .08], MAT.wood, [0, .4]); for (let i = 0; i < 3; i++) b.box(s.x0 + 27 + i * 53, 52, s.z1 + 1, 48, 84, 2, [.36, .19, .1], MAT.wood); b.up('bottle', [1340, 100, -258], 13, 44, [.7, .75, .72], MAT.gloss, [0, 1]); for (let i = 0; i < 5; i++) { const a = i * TAU / 5; b.seg([1340, 138, -258], [1340 + Math.cos(a) * 15, 172 + hash(i) * 14, -258 + Math.sin(a) * 9], 1, [.2, .36, .12]); b.ball([1340 + Math.cos(a) * 15, 174 + hash(i) * 14, -258 + Math.sin(a) * 9], 6, [.86, .42, .3], 0, [.05, .1]) } },
  desk(b, s) {
    b.box((s.x0 + s.x1) / 2, s.t - 5, (s.z0 + s.z1) / 2, s.x1 - s.x0, 10, s.z1 - s.z0, WOOD, MAT.wood, [0, .4]); for (const x of [s.x0 + 28, s.x1 - 28]) b.box(x, 49, -246, 48, 98, 62, [.34, .18, .09], MAT.wood)
    for (let i = 0; i < 4; i++) b.box(1716 + i * 9, 122 - i % 2 * 3, -258, 7, 28 - i % 2 * 5, 24, [[.5, .14, .1], [.16, .34, .5], [.6, .46, .14], [.2, .36, .2]][i], 0, [0, .3])
    // 铁皮青蛙
    b.ball([1784, 116, -238], 9, [.16, .5, .2], MAT.metal, [.04, 1], 7, 12); for (const o of [-1, 1]) { b.ball([1784 + o * 5, 122, -231], 3, [.9, .8, .3], MAT.metal, [.05, 1]); b.ball([1784 + o * 9, 111, -240], 4.5, [.13, .42, .17], MAT.metal, [0, 1], 3, 8) } b.seg([1784, 117, -250], [1784, 117, -258], 1.4, GOLD, MAT.metal); b.box(1784, 117, -259, 9, 6, 1.6, GOLD, MAT.metal, [0, 1])
  },
  chair(b, s) { const [x, z, w, d] = mid(s); b.box(x, s.t - 4, z, w, 8, d, BLUE, MAT.wood); for (const u of [-22, 22]) for (const v of [-18, 18]) b.up('rod', [x + u, 0, z + v], 3, s.t - 6, WOOD, MAT.wood) },
  bed(b, s) { const [x, z, w, d] = mid(s); b.box(x, 20, z, w, 40, d, WOOD, MAT.wood); b.box(x, 48, z, w - 6, 18, d - 6, [.66, .62, .52], MAT.cloth); b.box(x - 30, 57, z, w * .7, 6, d - 4, QUILT, MAT.cloth); b.ball([s.x1 - 26, 64, z], 20, [.78, .74, .64], 0, [0, .1], 9, 42) },
  toys(b, s) { block(b, s, [.5, .3, .12], MAT.wood, [0, .3]); b.ball([2084, 56, 212], 13, [.62, .1, .07], 0, [0, .6]); b.box(2122, 53, 224, 20, 18, 20, [.18, .4, .5]) },
  bucket(b, s) { const [x, z] = mid(s); for (let i = 0; i < 12; i++) { const a = i * TAU / 12; b.seg([x + Math.cos(a) * 15, 0, z + Math.sin(a) * 15], [x + Math.cos(a) * 21, s.t, z + Math.sin(a) * 21], 4.6, [.3, .42, .4], MAT.metal, [0, .8]) } b.up('rod', [x, 0, z], 16, 3, [.2, .28, .27], MAT.metal) },
}
function build() {
  const b = new Batch(), X1 = WALLS[3]; letters()
  const floor = (l, r, half, col, m) => b.box((l + r) / 2, -30, 0, r - l, 60, half * 2, col, m, [0, .3])
  floor(-500, 0, 126, [.3, .28, .26], MAT.floor); floor(0, X1, DEEP, [.36, .2, .11], MAT.wood); for (let x = 40; x < X1; x += 54) b.box(x, .3, 0, 1.6, .8, DEEP * 2, [.1, .045, .025])
  b.box(X1 / 2, 210, -DEEP - 7, X1, 420, 14, [.4, .3, .2], MAT.wall); b.box(X1 / 2, 423, -DEEP - 7, X1, 6, 18, [.13, .07, .05], MAT.wood); b.box(X1 / 2, 6, -DEEP + 2, X1, 12, 5, [.12, .06, .04], MAT.wood)
  for (const s of map.solids) LOOK[s.look](b, s)
  b.box(-250, 210, -132, 500, 420, 12, [.4, .3, .2], MAT.wall); decal(b, 'home', [-110, 214, -125], 58, [0, 0, 1])
  for (let i = 0; i < 6; i++) b.box(-420 - i * 26, -16 - i * 15, 0, 26, 30, 236, [.24, .23, .23], 0, [0, .3])
  b.box(970, .9, 0, 470, 1.8, 420, [.44, .2, .14], MAT.cloth); for (const z of [-204, 204]) b.box(970, 2, z, 470, .6, 6, [.62, .42, .16])
  // 门口的钩子
  b.box(map.hook.x, 158, -DEEP + 3, 96, 12, 6, WOOD, MAT.wood); for (const u of [-32, 0, 32]) b.seg([map.hook.x + u, 156, -DEEP + 4], [map.hook.x + u, 150, -DEEP + 14], 1.8, GOLD, MAT.metal, [.05, 1])
  // 钟
  b.put('ball', [31, 0, 0], [0, 31, 0], [0, 0, 5], [860, 318, -DEEP + 2], WOOD, MAT.wood); b.put('ball', [27, 0, 0], [0, 27, 0], [0, 0, 6], [860, 318, -DEEP + 3], [.8, .76, .62], 0, [.05, .4]); for (let i = 0; i < 12; i++) b.ball([860 + Math.sin(i * TAU / 12) * 21, 318 + Math.cos(i * TAU / 12) * 21, -DEEP + 8], 1.5, DARK)
  // 量身高的地方，六岁以后还接着画
  b.box(1931, 120, -DEEP + 2, 30, 172, 2, [.78, .72, .56]); for (let y = 46; y <= 178; y += 11) b.box(1931 + (y > 46 ? 4 : 0), y, -DEEP + 4, y > 46 ? 18 : 28, 1.6, 1, y > 46 ? DARK : [.7, .1, .06]); decal(b, 'six', [1931, 58, -DEEP + 5], 13, [0, 0, 1]); decal(b, 'grown', [1931, 192, -DEEP + 5], 14, [0, 0, 1])
  // 小黑板
  b.box(1790, 214, -DEEP + 3, 176, 92, 6, WOOD, MAT.wood); b.box(1790, 214, -DEEP + 6, 164, 80, 3, [.05, .13, .09], 0, [0, .2]); decal(b, 'name', [1760, 216, -DEEP + 9], 46, [0, 0, 1])
  for (const [x, w] of [[1410, 0], [2110, 90]]) if (w) { b.box(x, 268, -DEEP + 1, w + 16, 110, 5, WOOD, MAT.wood); b.box(x, 268, -DEEP + 4, w, 96, 2, [.1, .16, .3], 0, [.9, .3]) }
  b.box((480 + 760) / 2, 100, -DEEP + 1, 290, 200, 3, [.5, .54, .48], MAT.tile, [0, .5])
  notes.forEach((n, i) => decal(b, 'n' + i, [n.x, n.h, -DEEP + 5], 42, [0, 0, 1], (hash(i + 3) - .5) * .12))
  for (const [x, z] of [[970, 0], [220, 0], [1840, 20]]) b.seg([x, 352, z], [x, 900, z], 1.4, DARK)
  return b
}

// —— 坐着的人 ——
/** face 0 到 4：嘴、脸颊和鼻子、眉毛、眼睛，一样一样长出来 */
function features(b, H, r, u, n, face, o, t) {
  const at = (x, y, z) => add(H, add(add(mul(r, x), mul(u, y)), mul(n, z))), k = i => ease(clamp(face - i)), blink = t % 4.7 < .13 ? .12 : 1
  let q = k(0); if (q > .02) { const lip = i => at(i * 2.1 * q, -14 + i * i * .22 * q, 26.4 - i * i * .16); for (let i = -4; i < 4; i++) b.seg(lip(i), lip(i + 1), 1.15 * q, [.56, .13, .1]) }
  q = k(1); if (q > .02) { b.ball(at(0, -3, 29), 3.8 * q, mix3(o.skin, [.8, .42, .32], .3), MAT.skin, [0, .05], 4.6 * q); for (const e of [-1, 1]) b.ball(at(e * 15, -8, 22), 5.4 * q, [.88, .5, .4], MAT.skin, [0, .1], 3.8 * q, 3) }
  q = k(2); if (q > .02) for (const e of [-1, 1]) b.seg(at(e * 5.5, 14 + (o.old ? 1 : 0), 27.4), at(e * (5.5 + 9 * q), 12.6, 25), 1.15, o.hair)
  q = k(3); if (q > .02) for (const e of [-1, 1]) { b.put('ball', mul(r, 3.3 * q), mul(u, 4.2 * q * blink), mul(n, 1.8), at(e * 10, 4, 26), [.03, .02, .02], 0, [0, 1]); if (blink > .5) b.ball(at(e * 10 + 1.1, 5.6, 27.7), .9 * q, [1, 1, .95], 0, [.8, 0]) }
  if (o.old) for (const e of [-1, 1]) { for (let i = 0; i < 2; i++) b.seg(at(e * 15.5, 3 - i * 3, 23.2), at(e * 20, 5 - i * 5, 20), .5, mul(o.skin, .6)); b.seg(at(e * 7, -5, 27.6), at(e * 11.5, -12.5, 25.6), .55, mul(o.skin, .62)) }
}
function sitter(b, p, dir, o, R, key, t, dt) {
  const M = R[key] ??= {}, c = Math.cos(dir), s = Math.sin(dir), ax = (u, y, r) => [u * c - r * s, y, u * s + r * c], P = (u, y, r) => add([p[0], 0, p[1]], ax(u, y, r)), breath = Math.sin(t * 1.4 + p[0]) * 1.6, seat = 88
  for (const e of [-1, 1]) { const h = P(4, seat + 8, e * 17), f = P(62, 11, e * 18), kn = bend(h, f, 66, 80, ax(1, .9, 0)); b.limb(h, kn, 15, o.pants, 0, [0, .1], 14); b.limb(kn, f, 12, o.pants, 0, [0, .1], 9); b.put('ball', ax(20, 0, 0), [0, 8, 0], ax(0, 0, 10), add(f, ax(8, -3, 0)), o.shoe ?? [.3, .14, .12], 0, [0, .3]) }
  const lean = o.lean ?? 14, T = (o.tall ?? 138) + breath; b.put('torso', ax(33 * (o.fat ?? 1), 0, 0), ax(lean, T, 0), ax(0, 0, 42 * (o.fat ?? 1)), P(0, seat, 0), o.cloth, o.mat ?? 0, [0, .06])
  const top = P(lean, seat + T - 14, 0), want = norm(sub(o.look, add(top, [0, 30, 0]))); M.F = M.F ? norm(mix3(M.F, want, 1 - Math.exp(-dt * 4))) : want
  // 头只转到肩膀允许的范围
  const fwd = ax(1, 0, 0), dot = M.F[0] * fwd[0] + M.F[2] * fwd[2]; if (dot < .35) M.F = norm(add(M.F, mul(fwd, .35 - dot)))
  const n = M.F, r = norm(cross(n, [0, 1, 0])), u = cross(r, n), H = add(top, add([0, 32, 0], mul(n, 6)))
  b.seg(sub(top, [0, 8, 0]), H, 11, o.skin, MAT.skin); b.put('ball', mul(r, 26.5), mul(u, 31), mul(n, 27), H, o.skin, MAT.skin, [0, .25])
  const at = (x, y, z) => add(H, add(add(mul(r, x), mul(u, y)), mul(n, z)))
  b.put('ball', mul(r, 29), mul(u, 24), mul(n, 27), at(0, 14, -8), o.hair, 0, [0, .4])
  if (o.bob) { for (const e of [-1, 1]) b.put('ball', mul(r, 8), mul(u, 22), mul(n, 17), at(e * 24, -4, -5), o.hair, 0, [0, .4]); b.put('ball', mul(r, 26), mul(u, 26), mul(n, 14), at(0, -4, -18), o.hair, 0, [0, .4]) }
  if (o.old) b.ball(at(0, 16, -34), 13, o.hair, 0, [0, .3]); if (o.fringe) b.put('ball', mul(r, 23), mul(u, 8), mul(n, 9), at(0, 21, 13), o.hair, 0, [0, .4])
  if (!o.bob) for (const e of [-1, 1]) b.ball(at(e * 26.5, -1, 0), 5.4, o.skin, MAT.skin, undefined, 8)
  features(b, H, r, u, n, o.face, o, t)
  o.hands.forEach((h, i) => { const e = i ? 1 : -1, q = M['h' + i] = M['h' + i] ? mix3(M['h' + i], h, 1 - Math.exp(-dt * 7)) : h, a = P(lean * .8, seat + T - 32, e * 36 * (o.fat ?? 1)), l = Math.max(72, len(sub(q, a)) * .55), d = arm(b, a, q, l, ax(-.5, -.8, e * .7), o.cloth, { r: 11.5, skin: o.skin }); paw(b, q, d, [0, -1, 0], .95, .45, o.skin); if (o.plaster && i) b.ball(add(q, add(mul(d, 13), [0, 3, 0])), 3.2, [.88, .76, .56], 0, [.1, 0], 2.6, 4) })
  return H
}

// —— 镜头 ——
const SIDE = -Math.PI / 2
function shotFor(f) {
  const k = f.kid, v = f.visit
  if (f.talking) return { yaw: SIDE, high: 300, fov: .6, lift: 210, x: 930, z: -70, y: 170 }
  if (v && v.t < 4.4) return { key: { yaw: SIDE, high: 330, fov: .6, lift: 260, x: 220, z: -180, y: 90 }, umbrella: { yaw: SIDE, high: 330, fov: .6, lift: 210, x: 1740, z: -150, y: 170 }, watch: { yaw: SIDE, high: 350, fov: .6, lift: 260, x: 850, z: -20, y: 160 }, bowl: { yaw: SIDE, high: 290, fov: .6, lift: 190, x: 970, z: -40, y: 170 } }[v.who]
  if (k.x < 10) return { yaw: -.62, high: 330, fov: .78, lift: 92, x: k.x + 66, z: k.z * .2, y: 74 }
  const by = ease(clamp(1.7 - Math.abs(k.x - 970) / 330)); return { yaw: SIDE, high: 440 + 120 * by, fov: .6, lift: 540 - 110 * by, x: k.x, z: k.z * mix(.42, .22, by), y: 52 + 42 * by }
}
let stage, R, baked
export function open5(canvas) { stage = shared(canvas); if (!baked) { const b = build(); baked = stage.scene(b, sheet) } stage.use(baked) }
export const reset5 = () => { R = null }
const dyn = new Batch()

export function render5(f, t, dt, view, more = {}) {
  const { w, h } = view, k = f.kid, b = dyn, e = f.ending, real = f.real, v = f.visit
  stage.resize(Math.max(2, Math.round(w)), Math.max(2, Math.round(h))); b.clear(); R ??= {}
  const dist = o => o.high / 2 / Math.tan(o.fov / 2), tall = h > w ? 1.35 : 1
  let eye, at, fov
  if (e) {
    // 先从孩子背后看她，再绕到侧面：左边是他，右边是她
    const T = END[e.n], q = ease(clamp((e.t - T.swap + 4.4) / 6.6)), a = q * 1.62, near = ease(clamp((e.t - .4) / 3.4)), face = e.n === 2 ? near * (1 - ease(clamp((e.t - 10) / 4))) : 0, D = mix((mix(640, 455, near) - face * 120) * tall, 468, q)
    const o = [970, mix(mix(150, 196, near) + face * 34, 206, q), mix(-46, -8, q)]; eye = [o[0] + Math.sin(a) * D, o[1] + mix(mix(200, 78, near), 34, q), o[2] + Math.cos(a) * D * mix(1, .98, q)]; at = o; fov = Math.max(.66, 2 * Math.atan(mix(.12, .46, q) * h / w)) // 竖屏：不后退（后面是墙），放宽视角
    R.E = R.E ? mix3(R.E, eye, 1 - Math.exp(-dt * (e.t < 2 ? 3 : 14))) : eye; R.A = R.A ? mix3(R.A, at, 1 - Math.exp(-dt * (e.t < 2 ? 3 : 14))) : at; eye = R.E; at = R.A
  } else {
    const want = shotFor(f); R.cam ??= { ...want }; const C = R.cam, sp = f.watching ? 2.2 : 3
    for (const q of ['yaw', 'high', 'fov', 'lift', 'y']) C[q] = damp(C[q], want[q], 2.4, dt); C.x = damp(C.x, want.x, f.watching ? sp : 5, dt); C.z = damp(C.z, want.z, f.watching ? sp : 4, dt)
    const D = dist({ high: C.high * tall, fov: C.fov }); at = [C.x, C.y, C.z]; eye = [at[0] - Math.cos(C.yaw) * D, at[1] + C.lift, at[2] - Math.sin(C.yaw) * D]; fov = C.fov; R.E = eye; R.A = at
  }
  const cam = { eye, at, fov, near: 14, far: 5200 }, T0 = e ? e.t : 0, K = [k.x, 30 - k.y, k.z]

  // 她
  let face = f.count; if (f.talking || !f.asked) face = 0; if (v && v.t < 2) face -= 1 - clamp((v.t - 1) * 1.2)
  if (e?.n === 2) face = 4 - 4 * ease(clamp((T0 - 10.6) / 2.4)); if (real) face = 4
  R.face = damp(R.face ?? face, face, real ? 60 : 3, dt)
  const pass = e ? ease(clamp((T0 - (e.n === 1 ? 3 : 6.6)) / 1.6)) : 0, fill = v?.who === 'bowl' ? ease(clamp((v.t - .8) * 1.6)) * ease(clamp((4.4 - v.t) * 1.6)) : 0
  let r1 = [1010, 160, -78], r0 = [928, 160, -80]; if (pass > 0 && !real) r1 = mix3([986, 164, -58], [990, 168, 34], pass * (1 - ease(clamp((T0 - (e.n === 1 ? 5.4 : 9)) / 1.6)))); if (fill) r1 = [980, 176 + Math.sin(t * 5) * 5, mix(-78, 36, fill)]
  if (real) { r1 = mix3([1010, 160, -78], [986, 178, 14], .5 + .5 * Math.sin(t * .8)) }
  const eyesUp = e ? (real ? [970, 246, 150] : [970, 168, 146]) : !f.asked ? [866, 150, 10] : (t % 13 > 9 && !f.talking) ? [972, 150, 10] : K
  sitter(b, [HER.x, HER.z], Math.PI / 2, { look: eyesUp, face: R.face, hands: [r1, r0], cloth: real ? [.4, .3, .36] : HERS, mat: MAT.cloth, pants: [.13, .12, .14], skin: real ? [.76, .58, .47] : [.84, .63, .5], hair: real ? [.72, .71, .68] : HAIR, bob: !real, old: real, fringe: true, tall: real ? 128 : 138, lean: real ? 20 : 14, plaster: false }, R, real ? 'old' : 'her', t, dt)
  // 坐在这边的人
  const st = real ? 88 : 126; b.up('rod', [970, st - 8, real ? 166 : 150], real ? 34 : 26, 8, real ? WOOD : BLUE, MAT.wood); for (const u of [-1, 1]) for (const z of [-1, 1]) b.seg([970 + u * 16, st - 8, (real ? 166 : 150) + z * 16], [970 + u * 23, 0, (real ? 166 : 150) + z * 23], 3.2, WOOD, MAT.wood); if (!real) b.box(970, 60, 150, 40, 5, 40, WOOD, MAT.wood)
  if (!real) for (const q of [-2, 2]) b.seg([994 + q, 153, 48], [994 + q, 153, 76], 1, [.5, .3, .12])
  if (real) {
    const eat = Math.max(0, Math.sin(t * .9 + 1)) * .8; sitter(b, [970, 170], -Math.PI / 2, { look: [970, 240 - eat * 40, -150], face: 4, hands: [[930, 161, 80], mix3([994, 168, 62], [984, 214, 108], eat)], cloth: BLUE, mat: MAT.knit, pants: [.1, .1, .13], shoe: [.1, .1, .11], skin: [.82, .6, .46], hair: [.05, .04, .035], fringe: true, tall: 146, lean: 13 }, R, 'son', t, dt)
    const c = R.son.h1; for (const q of [-1.6, 1.6]) b.seg(add(c, [q, 2, 6]), add(c, [q * .6 - 6, 7, -34]), 1, [.5, .3, .12])
    b.box(440, 345, 0, 16, 152, DEEP * 2, [.4, .3, .2], MAT.wall)
    b.box(975, 210, DEEP + 6, 1070, 420, 12, [.4, .3, .2], MAT.wall); decal(b, 'real', [450, 222, -84], 52, [1, 0, 0], -.03)
  } else boy(b, f, t, R, dt)

  // —— 放回去的东西 ——
  if (f.placed[0]) { const x = map.hook.x, s = Math.sin(t * 1.2) * 1.2; b.seg([x, 152, -DEEP + 13], [x + s, 130, -DEEP + 12], 1, [.6, .12, .08]); b.box(x + s, 121, -DEEP + 12, 4.5, 18, 2.4, GOLD, MAT.metal, [.25, 1]); b.ball([x + s, 131, -DEEP + 12], 4.4, GOLD, MAT.metal, [.25, 1], 4.4, 1.6) }
  if (f.placed[1]) { const { x } = map.bucket; b.seg([x - 3, 8, 238], [x + 7, 74, 234], 7, [.95, .6, .06], 0, [.12, .3], 'taper'); b.seg([x + 7, 74, 234], [x + 9, 92, 233], 1.4, [.5, .3, .12]) }
  if (f.placed[2]) { b.put('ball', [6.4, 0, 0], [0, 1.8, 0], [0, 0, 6.4], [872, 153, -26], GOLD, MAT.metal, [.25, 1]); b.ball([872, 154.6, -26], 5, [.9, .87, .76], 0, [.1, .6], .8); for (const s of [-1, 1]) b.box(872, 152, -26 + s * 12, 5, 1.6, 13, [.28, .14, .07]) }
  const flip = f.placed[2] && !(v?.who === 'watch' && v.t < 2.3); flip ? b.put('glass', [6.5, 0, 0], [0, -15, 0], [0, 0, 6.5], [872, 167, 6], [.8, .8, .76], MAT.gloss, [.05, 1]) : b.up('glass', [872, 151, 6], 6.5, 15, [.8, .8, .76], MAT.gloss, [.05, 1])
  // 他的那碗饭
  const blue = f.placed[3], shown = blue || pass > 0 || real
  if (shown) { const p = blue ? MINE : mix3([970, 151, -40], MINE, real ? 1 : pass), rice = blue ? (v?.who === 'bowl' ? clamp((v.t - 1.6) / 1.6) : 1) : 1; b.up('bowl', p, 15, 12, blue ? BOWL : WHITE, MAT.gloss, [.04, .8]); if (rice > 0) b.ball(add(p, [0, 10, 0]), 13, [.95, .93, .86], 0, [.12, .1], 7 * rice); if (blue) for (const a of [.4, 2.3, 4.4]) b.seg(add(p, [Math.cos(a) * 14.6, 11, Math.sin(a) * 14.6]), add(p, [Math.cos(a + .3) * 10.4, 3, Math.sin(a + .3) * 10.4]), .8, GOLD, MAT.metal, [.3, 1]) }
  else b.up('rod', [970, 151, 58], 16, .8, [.46, .26, .12], 0, [0, .3]) // 空着的一格
  if (!f.placed[3]) map.shards.forEach((s, i) => { if (f.shards[i]) return; const p = [s.x, 3 + s.y, s.z], a = i * 2 + .5; for (let j = 0; j < 3; j++) b.put('bowl', [Math.cos(a + j) * 9, 3, Math.sin(a + j) * 9], [2, 6, 1], [-Math.sin(a + j) * 5, 0, Math.cos(a + j) * 5], add(p, [j * 5 - 5, 0, j * 4 - 4]), BOWL, MAT.gloss, [.7 + .3 * Math.sin(t * 3), 1]); stage.puff(add(p, [0, 8, 0]), 52 + 10 * Math.sin(t * 3), [.03, .08, .15]) })
  if (f.candy === 'there' && !(v?.who === 'key' && v.t < 2)) { b.ball([286, 93, -240], 5, [.85, .14, .1], 0, [.1, .9], 4); for (const o of [-1, 1]) b.ball([286 + o * 7.5, 93, -240], 2.6, [.95, .9, .8], 0, [.1, .5], 2, 4) }

  // —— 来的人：只露一下，做一件小事 ——
  const q = v ? ease(clamp((v.t - .5) * 1.3)) * ease(clamp((4.6 - v.t) * 1.3)) : 0
  if (v?.who === 'key' && q > .01) { const to = mix3([470, 250, 20], [290, 104 + (v.t < 2 ? 0 : 20 * clamp(v.t - 2)), -224], q), d = arm(b, [470, 290, 40], to, Math.max(80, len(sub(to, [470, 290, 40])) * .53), [.2, 1, .3], [.17, .21, .17], { r: 17, skin: SKIN }); paw(b, to, d, [0, -1, 0], 1.5, .5, SKIN); if (v.t < 2) b.ball(add(to, [6, -9, -6]), 5, [.85, .14, .1], 0, [.1, .9], 4) }
  if (v?.who === 'umbrella' && q > .01) { const wr = clamp((v.t - 1.4) / 1.2), to = mix3([1980, 330, -150], [1846 + Math.sin(t * 13) * 8 * (wr > 0 && wr < 1 ? 1 : 0), 222 + Math.cos(t * 11) * 9 * (wr > 0 && wr < 1 ? 1 : 0), -254], q), from = [2010, 390, -80], d = arm(b, from, to, Math.max(80, len(sub(to, from)) * .54), [0, .6, 1], [.2, .19, .27], { r: 13, skin: SKIN }); paw(b, to, d, [0, 0, -1], 1.15, .8, SKIN); b.seg(add(to, mul(d, 10)), add(to, mul(d, 19)), 2, [.95, .95, .9], 0, [.2, 0]) }
  if (f.placed[1] && !(v?.who === 'umbrella' && v.t < 2.4)) decal(b, 'here', [1840, 216, -DEEP + 9.5], 46, [0, 0, 1], .06)
  if (v?.who === 'watch') {
    if (v.t > .7 && v.t < 4.9) sitter(b, [764, 0], 0, { look: [900, 150, 6], face: 0, hands: [[846, 160, -34], v.t < 2.9 && v.t > 1.5 ? [862, 172 + Math.sin(clamp((v.t - 1.5) / 1.2) * Math.PI) * 18, 6] : [846, 160, 36]], cloth: [.62, .61, .56], pants: [.09, .1, .14], shoe: [.3, .2, .13], skin: SKIN, hair: [.05, .045, .045], fat: 1.14, tall: 146, lean: 12 }, R, 'dad', t, dt)
    for (const [a, o] of [[.7, 1], [4.9, 1]]) { const z = 1 - Math.abs(v.t - a) / .7; if (z > 0) for (let i = 0; i < 22; i++) stage.puff([764 + (hash(i) - .5) * 120, 40 + hash(i + 3) * 250, (hash(i + 6) - .5) * 120], 150, [.012, .01, .012], .75 * z) }
  } else R.dad = null
  // 钟：一直停在六点十分
  const min = e?.n === 2 && T0 > 2.4 ? 10 + (Math.min(T0, 40) - 2.4) * 1.3 : real ? 34 : 10, hr = 6 + min / 60, hand = (a, l, r) => b.seg([860, 318, -DEEP + 10], [860 + Math.sin(a) * l, 318 + Math.cos(a) * l, -DEEP + 10], r, DARK); hand(min / 60 * TAU, 21, 1.3); hand(hr / 12 * TAU, 13, 2)

  // —— 光 ——
  let ring = f.ring; if (e) ring = e.n === 1 ? mix(Math.min(f.ring, 900), 215, ease(clamp((T0 - 1) / 9))) : T0 < 10 ? mix(f.ring, 2600, ease(clamp((T0 - .6) / 3))) : mix(2600, 260, ease(clamp((T0 - 10) / 6)))
  R.ring = f.asked < 4.4 ? 1800 : damp(R.ring ?? ring, ring, 5, dt); const lights = [], warm = e?.n === 2 && T0 < 12 ? 1 + .12 * ease(clamp(T0 - .8)) : 1
  const pend = (x, z, c, r, y = 330) => { const inside = clamp((R.ring + 80 - Math.abs(x - 970)) / 160), g = real ? 1 : inside, m = (.97 + .03 * Math.sin(t * 8 + x)) * g; lights.push({ p: [x, y, z], r, c: mul(c, m), s: .75 }); b.up('taper', [x, y, z], 38, 27, real ? [.5, .36, .2] : [.52, .2, .1], MAT.cloth, [.1 + .2 * g, .3]); b.ball([x, y - 2, z], 9.5, [1, .86, .56], 0, [.1 + 2 * g, 0]); if (g > .1) stage.puff([x, y - 6, z], e ? 74 : 170, [.22 * m, .13 * m, .055 * m]) }
  pend(970, 0, real ? [2.1, 1.7, 1.2] : mul([2.7, 1.75, .88], warm), 900, 396); if (!e) { pend(220, 0, [3, 1.9, .95], 620); pend(1840, 20, [3, 2, 1.1], 700) }
  lights.push({ p: [970, 232, 36], r: 340, c: real ? [.3, .25, .19] : mul([.34, .23, .14], warm), s: 0 })
  if (real) lights.push({ p: [1330, 330, 60], r: 1100, c: [.75, .68, .58], s: 0 }, { p: [620, 300, 60], r: 700, c: [.6, .5, .38], s: 0 })
  if (k.x < 500 && !e) lights.push({ p: [-60, 150, 0], r: 420, c: [2.6, 1.6, .75], s: 0 }, { p: [-250, 330, 60], r: 520, c: [.7, .8, 1], s: .4 })
  if (!e) lights.push({ p: add([k.x, -k.y, k.z], [-24, 70, 40]), r: 180, c: [.7, .58, .46], s: 0 })
  if (v?.who === 'umbrella') lights.push({ p: [1800, 250, -150], r: 300, c: [1.6, 1.4, 1], s: 0 })
  if (v?.who === 'key') lights.push({ p: [250, 170, -160], r: 280, c: [1.4, 1, .6], s: 0 })
  // 饭菜的热气
  for (let i = 0; i < 16; i++) { const z = (t * .22 + i / 16) % 1, s = [[910, -14], [1034, -8], [972, 18], [970, 58]][i % 4]; if (i % 4 < 3 || shown) stage.puff([s[0] + Math.sin(i * 5 + z * 4) * 9, 166 + z * 74, s[1]], 22 + z * 40, mul([.2, .16, .11], .34 * (1 - z) * Math.min(1, z * 6)), .03 * (1 - z)) }
  // 收拢的黑暗，边上像烟一样
  if (!real && f.asked >= 4.4) for (let i = 0; i < 46; i++) { const a = hash(i) * TAU + t * .05 * (i % 2 ? 1 : -1), r = R.ring + 30 + hash(i + 4) * 130, x = 970 + Math.cos(a) * r, z = Math.sin(a) * r; if (Math.abs(z) < 300 && x > -100 && x < 2260) stage.puff([x, 20 + hash(i + 8) * 250, z], 130 + hash(i + 2) * 110, [0, 0, 0], .5 + .2 * Math.sin(t + i)) }
  for (let i = 0; i < 34; i++) { const x = at[0] - 500 + ((hash(i) * 1000 + t * (4 + hash(i) * 6)) % 1000), z = (hash(i + .7) - .5) * 520; if (Math.hypot(x - 970, z) < R.ring) stage.puff([x, (hash(i + .5) * 260 + t * 5) % 260, z], 2.6, [.22, .17, .1]) }
  stage.render(b, cam, { lights, focus: [e ? 970 : at[0], 0, 0], span: 620, fog: [.012, .009, .008], fogD: 6000, dark: -1e5, amb: real ? [.2, .17, .14] : [.09, .075, .07], ring: real ? [0, 0, 0, 0] : [map.heart.x, map.heart.z, R.ring, 1], doubt: 0, black: clamp(Math.max(more.black ?? 0, f.veil)), time: t, still: more.still })
}
