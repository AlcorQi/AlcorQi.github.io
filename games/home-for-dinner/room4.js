// 四楼「客厅」的立体画面：像从上面往一只打开的玩具屋里看；躲进柜子以后，从百叶缝里往外看。
import { map, notes, along, WALLS, DEEP, LINES } from './floor4.js'
import { shared, Batch, MAT } from './gl.js'
import { add, sub, mul, norm, len, mix3, cross, TAU, hash, clamp, mix, ease, damp, RED, GOLD, WOOD, WHITE, DARK, SKIN, makeSheet, decal as stick, paw, arm, boy } from './kit3.js'

const PAPER = '#dccfa4', INK = '#17110d', SOFA = [.24, .13, .09], QUILT = [.42, .12, .14], HERS = [.36, .42, .34]
export { HERS }
let sheet, cells
const decal = (b, id, ...rest) => stick(b, cells, id, ...rest)
const letters = () => ({ sheet, cells } = makeSheet(cell => {
  notes.forEach((n, i) => cell('n' + i, n.text, 72 + n.text.length * 44, 96, 50, INK, PAPER, -3, 700))
  cell('fu', '福', 160, 160, 120, '#e8b64a', '#8d1a14'); cell('top', '顶 楼', 220, 96, 56, '#ffd98a', '#43110d'); cell('four', '四 楼', 220, 96, 56, '#bcd6ea', '#16202a'); cell('tape', '×', 60, 60, 50, '#8d1a14', '#e6dcc0')
}))

// —— 不动的东西 ——
export const mid = s => [(s.x0 + s.x1) / 2, (s.z0 + s.z1) / 2, s.x1 - s.x0, s.z1 - s.z0]
export const block = (b, s, col, mat, e, up = 0) => { const [x, z, w, d] = mid(s); b.box(x, (s.b + s.t) / 2 + up, z, w, s.t - s.b, d, col, mat, e) }
export const LOOK = {
  wall(b, s) { const [x, z, w, d] = mid(s); b.box(x, 135, z, w, 270, d, [.4, .3, .2], MAT.wall); b.box(x, 272, z, w + 3, 5, d, [.13, .07, .05], MAT.wood); for (const e of [s.z0, s.z1]) if (Math.abs(e) < DEEP - 2) b.box(x, 135, e, w + 6, 272, 9, [.3, .07, .045], MAT.wood) },
  shoes(b, s) { block(b, s, WOOD, MAT.wood); for (let i = 0; i < 3; i++) { const x = s.x0 + 34 + i * 74, k = [1.7, 1.15, .6][i]; for (const q of [-1, 1]) b.ball([x + q * 9 * k, s.t + 5 * k, -248], 6 * k, [[.05, .045, .05], [.45, .14, .16], [.16, .34, .58]][i], 0, [0, .6], 5 * k, 14 * k) } },
  seat(b, s) { block(b, s, SOFA, MAT.cloth, [0, .15]); const [x, , w] = mid(s); for (const z of [-58, 58]) b.box(x + 2, s.t + 1, z, w - 6, 8, 108, [.29, .16, .11], 0, [0, .15]); b.ball([540, 63, 10], 30, [.15, .08, .055], 0, [0, .1], 7, 34) },
  back(b, s) { block(b, s, SOFA, MAT.cloth, [0, .15]); const [x, z, w, d] = mid(s); b.seg([x, s.t, s.z0], [x, s.t, s.z1], w / 2, SOFA, 0, [0, .15]); b.box(x + 4, s.t + 14, z, w + 6, 3, 90, [.6, .56, .46], MAT.cloth) },
  arm(b, s) { block(b, s, SOFA, MAT.cloth, [0, .15]); const [, z, , d] = mid(s); b.seg([s.x0, s.t, z], [s.x1, s.t, z], d / 2 + 3, SOFA, 0, [0, .15]) },
  tea(b, s) {
    block(b, s, WOOD, MAT.wood, [0, .6]); const y = s.t
    for (let i = 0; i < 9; i++) { const x = 826 + hash(i) * 150, z = -120 + i * 30, lie = i % 4 === 1; if (lie) b.seg([x, y + 8, z], [x + 40, y + 8, z + 16], 8, [.05, .2, .09], MAT.gloss, [0, 1], 'bottle'); else b.up('bottle', [x, y, z], 8, 50, i % 3 ? [.05, .2, .09] : [.72, .7, .64], MAT.gloss, [0, 1]) }
    b.up('plate', [905, y, 20], 22, 6, WHITE, MAT.gloss, [0, .8]); for (let i = 0; i < 12; i++) b.ball([905 + (hash(i) - .5) * 30, y + 7, 20 + (hash(i + 2) - .5) * 30], 3, [.5, .3, .14]); b.up('bowl', [960, y, -40], 15, 12, [.5, .52, .5], MAT.gloss, [0, .8]); for (let i = 0; i < 7; i++) b.seg([960 + hash(i) * 14 - 7, y + 9, -47 + hash(i + 4) * 14], [964 + hash(i + 1) * 16 - 8, y + 13, -47 + hash(i + 6) * 14], 1.5, [.8, .7, .5])
  },
  leg(b, s) { block(b, s, WOOD, MAT.wood) },
  cabinet(b, s) { block(b, s, [.26, .13, .06], MAT.wood, [0, .5]); for (const z of [-58, 58]) { b.box(s.x0 - 1, 40, z, 2, 58, 104, [.33, .17, .08], MAT.wood); b.ball([s.x0 - 3, 44, z * .24], 3.6, GOLD, MAT.metal, [0, 1]) } },
  tv(b, s) { block(b, s, [.2, .11, .06], MAT.wood, [0, .5]); b.box(s.x0 - 1, 142, -8, 3, 92, 112, [.02, .025, .03], MAT.gloss, [0, 1]); for (const y of [168, 146]) b.seg([s.x0 - 5, y, 62], [s.x0 + 2, y, 62], 7, [.5, .48, .42], MAT.metal, [0, 1]); for (const q of [-1, 1]) b.seg([1410, 196, 0], [1410 + q * 14, 292, q * 74], 1.6, [.6, .6, .6], MAT.metal, [0, 1]); b.box(1410, 200, 0, 74, 3, 90, [.62, .58, .48], MAT.cloth) },
  shelf(b, s) { block(b, s, [.28, .14, .07], MAT.wood, [0, .4]); for (let i = 0; i < 5; i++) { const x = s.x0 + 36 + i * 72; b.box(x, 76, s.z1 + 1, 66, 132, 2, [.34, .18, .09], MAT.wood) } b.box(950, 178, -266, 74, 56, 6, [.5, .36, .16], MAT.wood); b.box(950, 178, -262, 60, 42, 2, [.32, .3, .27], 0, [.04, .4]); b.up('bottle', [1190, 150, -266], 11, 46, [.2, .34, .42], MAT.gloss, [0, 1]) },
  fallen(b, s) { const [x, z] = mid(s); b.put('box', [74, 8, 0], [-6, 60, 0], [0, 0, 7], [x, 24, z - 26], WOOD, MAT.wood); b.box(x, 26, z, 8, 50, 60, WOOD, MAT.wood); for (const [u, v] of [[-20, -24], [-20, 24], [20, -24], [20, 24]]) b.seg([x, 24 + u * .8, z + v], [x + 44, 22 + u * .8, z + v], 3.6, WOOD, MAT.wood) },
  bed(b, s) { const [x, z, w, d] = mid(s); b.box(x, 24, z, w, 48, d, WOOD, MAT.wood); b.box(x, 58, z, w - 8, 24, d - 8, [.62, .58, .5], MAT.cloth); b.box(x - 62, 70, z - 10, w * .46, 9, d - 26, QUILT, MAT.cloth); b.box(x + 66, 68, z - 10, w * .44, 4, d - 26, [.56, .5, .4], MAT.cloth); for (const q of [-62, 62]) b.ball([x + q, 78, s.z1 - 22], 46, [.72, .68, .6], 0, [0, .1], 11, 20); b.box(x, 90, s.z1 - 4, w, 100, 8, WOOD, MAT.wood) },
  stand(b, s) { block(b, s, WOOD, MAT.wood); const [x, z] = mid(s); b.up('rod', [x, s.t, z], 10, 22, [.6, .12, .08], MAT.metal, [0, .8]); b.up('glass', [x + 14, s.t, z - 16], 6, 13, [.8, .8, .78], MAT.gloss, [0, 1]) },
  wardrobe(b, s) { const [x, z, w, d] = mid(s), c = [.27, .13, .065]; b.box(x, 160, s.z0 + 3, w, 320, 6, c, MAT.wood); for (const e of [s.x0 + 3, s.x1 - 3]) b.box(e, 160, z, 6, 320, d, c, MAT.wood); b.box(x, 318, z, w + 10, 8, d + 10, c, MAT.wood); b.box(x, 230, s.z1 - 2, w - 10, 172, 5, [.33, .17, .085], MAT.wood); b.box(x, 3, z, w, 6, d, c, MAT.wood); for (let i = 0; i < 6; i++) b.box(s.x0 + 22 + i * 24, 200, z - 12, 13, 210 - hash(i) * 40, 30, [HERS, [.5, .5, .48], [.4, .16, .18], [.16, .34, .58]][i % 4], MAT.cloth) },
  table(b, s) {
    block(b, s, WOOD, MAT.wood, [0, .5]); const y = s.t, [x, z] = mid(s); b.box(x, y + .8, z, 214, 1.6, 156, [.66, .6, .5], MAT.cloth)
    // 三副碗筷；菜都扣着
    for (const [u, v] of [[-58, 34], [0, 48], [58, 34]]) { b.up('bowl', [x + u, y + 1, z + v], u ? 14 : 10, u ? 11 : 8, u ? WHITE : [.3, .5, .72], MAT.gloss, [0, .8]); for (const q of [-2, 2]) b.seg([x + u + 18 + q, y + 3, z + v - 16], [x + u + 19 + q, y + 3, z + v + 16], 1, [.5, .3, .12]) }
    for (const [u, v] of [[-54, -28], [4, -34], [60, -26]]) { b.up('plate', [x + u, y + 1, z + v], 25, 6, WHITE, MAT.gloss, [0, .8]); b.put('bowl', [21, 0, 0], [0, -15, 0], [0, 0, 21], [x + u, y + 21, z + v], [.55, .62, .66], MAT.gloss, [0, .8]) }
  },
  stool(b, s) { const [x, z, w] = mid(s); b.up('rod', [x, s.t - 7, z], w / 2, 7, [.16, .34, .5], MAT.wood); for (const u of [-1, 1]) for (const v of [-1, 1]) b.seg([x + u * 12, s.t - 6, z + v * 12], [x + u * 20, 0, z + v * 20], 3, WOOD, MAT.wood) },
  stove(b, s) { block(b, s, [.5, .52, .48], MAT.tile, [0, .5]); const [x, z, w, d] = mid(s); b.box(x, s.t + 2, z, w + 4, 5, d + 6, [.36, .37, .36], MAT.metal, [0, .8]); b.up('bowl', [2780, 155, -246], 34, 22, [.08, .08, .08], MAT.metal, [0, .8]); b.up('rod', [2860, 155, -248], 24, 40, [.6, .6, .58], MAT.metal, [0, .9]); b.box(2950, 156, -246, 76, 4, 48, [.14, .15, .15], MAT.metal, [0, .8]); b.seg([2950, 158, -272], [2950, 200, -272], 3, [.6, .6, .6], MAT.metal, [0, 1]); b.seg([2950, 200, -272], [2950, 194, -244], 3, [.6, .6, .6], MAT.metal, [0, 1]) },
}
function build() {
  const b = new Batch(), X0 = WALLS[0], X1 = WALLS[4]; letters()
  const floor = (l, r, half, col, mat) => { b.box((l + r) / 2, -30, 0, r - l, 60, half * 2, col, mat, [0, .3]) }
  floor(X0, WALLS[2], DEEP, [.3, .15, .08], MAT.wood); floor(WALLS[2], WALLS[3], DEEP, [.33, .18, .1], MAT.wood); floor(WALLS[3], X1, DEEP, [.4, .32, .24], MAT.floor)
  for (let x = 40; x < WALLS[3]; x += 54) b.box(x, .3, 0, 1.6, .8, DEEP * 2, [.08, .035, .02]) // 地板缝
  for (const [l, r] of [[map.start - 130, X0], [X1, 3480]]) floor(l, r, 126, [.3, .28, .26], MAT.floor)
  b.box((X0 + X1) / 2, 210, -DEEP - 7, X1 - X0, 420, 14, [.4, .3, .2], MAT.wall); b.box((X0 + X1) / 2, 423, -DEEP - 7, X1 - X0, 6, 18, [.13, .07, .05], MAT.wood)
  b.box((X0 + X1) / 2, 6, -DEEP + 2, X1 - X0, 12, 5, [.12, .06, .04], MAT.wood)
  for (const s of map.solids) LOOK[s.look](b, s)
  // 楼道
  b.box(-230, 210, -132, 460, 420, 12, [.4, .3, .2], MAT.wall); decal(b, 'four', [-120, 210, -125], 46, [0, 0, 1])
  for (let i = 0; i < 7; i++) b.box(-352 - i * 26, -16 - i * 15, 0, 26, 30, 236, [.24, .23, .23], 0, [0, .3])
  b.box(-26, 1.5, 0, 34, 3, 92, [.35, .1, .06], MAT.cloth)
  // 客厅
  b.box(900, .9, 0, 560, 1.8, 330, [.4, .27, .2], MAT.cloth); for (const z of [-158, 158]) b.box(900, 2, z, 560, .6, 6, [.5, .32, .12])
  const window = (x, w) => { b.box(x, 262, -DEEP + 1, w + 18, 134, 5, WOOD, MAT.wood); for (const u of [-1, 1]) b.box(x + u * w / 4, 262, -DEEP + 4, w / 2 - 5, 118, 2, [.12, .2, .34], 0, [1.15, .3]); for (const u of [-1, 1]) b.box(x + u * (w / 2 + 16), 256, -DEEP + 10, 34, 156, 12, [.3, .25, .18], MAT.cloth) }
  window(1070, 150); window(2650, 100)
  b.box(1100, 1, 120, 30, 1.4, 22, [.8, .76, .66]) // 掉在地上的报纸
  // 厨房
  b.box((WALLS[3] + X1) / 2, 100, -DEEP + 1, X1 - WALLS[3] - 16, 200, 3, [.5, .54, .48], MAT.tile, [0, .5])
  b.box(2264, 150, -DEEP + 8, 26, 100, 10, [.55, .5, .4], MAT.cloth); b.seg([2264, 206, -DEEP + 6], [2264, 198, -DEEP + 16], 3, GOLD, MAT.metal) // 围裙
  notes.forEach((n, i) => decal(b, 'n' + i, [n.x, n.h, -DEEP + 4], 46, [0, 0, 1], (hash(i + 1) - .5) * .14))
  // 上顶楼的楼梯，上面有光
  b.box(3250, 210, -132, 460, 420, 12, [.4, .3, .2], MAT.wall); decal(b, 'top', [3110, 210, -125], 46, [0, 0, 1])
  for (let i = 0; i < 9; i++) b.box(3230 + i * 27, i * 9 + 7, 0, 28, i * 18 + 14, 236, [.34, .3, .27], 0, [0, .3])
  for (const l of map.lamps) b.seg([l.x, 352, l.z], [l.x, 900, l.z], 1.4, DARK)
  return b
}

// —— 他 ——
export function bend(a, c, l1, l2, pole) { const d = sub(c, a), D = Math.min(len(d), l1 + l2 - .5), n = norm(d), k = (l1 * l1 - l2 * l2 + D * D) / (2 * D), h = Math.sqrt(Math.max(0, l1 * l1 - k * k)), dot = pole[0] * n[0] + pole[1] * n[1] + pole[2] * n[2]; return add(add(a, mul(n, k)), mul(norm(sub(pole, mul(n, dot))), h)) }
function dad(b, f, t, R, dt) {
  const m = f.man, p = f.manAt, sit = f.seated ? 1 : 0, still = m.off?.still || m.state === 'pull', vest = [.62, .61, .56], pants = [.09, .1, .14], k = f.kid
  const want = m.state === 'rise' ? clamp((1.1 - m.t) / .8) : sit
  R.sit = damp(R.sit ?? want, want, 7, dt); const S = ease(clamp(R.sit)), up = 1 - S
  let dir = sit || m.state === 'rise' ? 0 : Math.atan2((m.off?.dz ?? p.dz * m.face), (m.off?.dx ?? p.dx * m.face))
  if (m.state === 'pull') { const l = map.lamps[m.to]; dir = Math.atan2(l.z - p.z, l.x - p.x) } if (m.off?.still && f.scene.t < 9.5) dir = Math.atan2(-1, .3)
  let turn = dir - (R.dir ?? dir); turn = Math.atan2(Math.sin(turn), Math.cos(turn)); R.dir = (R.dir ?? dir) + turn * (1 - Math.exp(-dt * 6))
  const c = Math.cos(R.dir), s = Math.sin(R.dir), ax = (u, y, r) => [u * c - r * s, y, u * s + r * c], base = [mix(p.x, 548, S), 0, mix(p.z, 0, S)], P = (u, y, r) => add(base, ax(u, y, r))
  const ph = m.stride * .054, walk = up > .6 && !still && !sit, sw = walk ? Math.sin(ph) * 33 : 0, breath = Math.sin(t * 1.5) * 2, hip = mix(186, 84, S)
  for (const o of [-1, 1]) {
    const lift = walk ? Math.max(0, o * Math.cos(ph)) * 15 : 0, foot = P(mix(sw * o, 92, S), 13 + lift, o * mix(20, 30, S)), h = P(0, hip, o * 19), kn = bend(h, foot, mix(92, 82, S), mix(92, 82, S), ax(1, S * .8, 0))
    b.limb(h, kn, 18, pants, 0, [0, .1], 17); b.limb(kn, foot, 14, pants, 0, [0, .1], 10); b.put('ball', ax(24, 0, 0), [0, 9, 0], ax(0, 0, 12), add(foot, ax(9, -4, 0)), [.3, .2, .13], 0, [0, .3])
  }
  const lean = mix(walk ? 20 : 12, -16, S) + (m.state === 'rise' ? Math.sin(clamp(m.t / 1.2) * Math.PI) * 52 : 0), T = 144 + breath
  b.put('torso', ax(40, 0, 0), ax(lean, T, 0), ax(0, 0, 50), P(0, hip - 10, 0), vest, 0, [0, .08]); b.ball(P(14 + lean * .3, hip + 34, 0), 34, vest, 0, [0, .08], 34, 40)
  const top = P(lean, hip + T - 16, 0), F = ax(1, mix(-.32, -.02, S), 0), n = norm(F), r = norm(cross(n, [0, 1, 0])), u = cross(r, n), H = add(top, add([0, 34, 0], mul(n, 9)))
  b.seg(sub(top, [0, 6, 0]), H, 14, SKIN, MAT.skin)
  // 脸是平的，什么也没有
  b.put('ball', mul(r, 29), mul(u, 35), mul(n, 29), H, SKIN, MAT.skin, [0, .4]); b.put('ball', mul(r, 31), mul(u, 26), mul(n, 28), add(H, add(mul(u, 13), mul(n, -8))), [.05, .045, .045], 0, [0, .4]); for (const o of [-1, 1]) b.ball(add(H, mul(r, o * 29)), 6, SKIN, MAT.skin, undefined, 9)
  const SH = o => P(lean * .85, hip + T - 34, o * 45)
  // 右手：遥控器找不到就拍，灯绳拉一下，走路时往前摸
  let to = P(mix(walk ? 26 + sw * .8 : 22, 58, S), mix(150, 104, S), mix(58, 62, S))
  if (m.state === 'pull') { const l = map.lamps[m.to]; to = [l.x, 196 - 26 * ease(clamp((m.t - .6) * 5)), l.z] }
  if (m.state === 'grope') to = P(40 + Math.sin(t * 5) * 22, 90, 40 + Math.cos(t * 4) * 24)
  if (m.off?.still && f.scene.t < 9.3) to = [2032, 96 + Math.sin(t * 2) * 2, -196 + f.scene.gap * 26]
  if (f.lost === 'man') to = [k.x, 52 - k.y, k.z]
  R.r = R.r ? mix3(R.r, to, 1 - Math.exp(-dt * 9)) : to
  let a = SH(1), l = Math.max(80, len(sub(R.r, a)) * (f.lost ? .68 : .52)), d = arm(b, a, R.r, l, f.lost ? [0, 1, 0] : ax(-.4, -.6, .7), SKIN, { r: 13 }); paw(b, R.r, f.lost ? [d[0], -.5, d[2]] : d, [0, -1, 0], 1.35, f.lost === 'man' || m.state === 'pull' ? .9 : .35, SKIN)
  // 左手一直拎着酒瓶
  const lt = P(mix(walk ? 14 - sw * .6 : 12, 40, S), mix(128, 112, S), mix(-62, -124, S) * (S > .5 ? 1 : 1)); R.l = R.l ? mix3(R.l, lt, 1 - Math.exp(-dt * 12)) : lt
  a = SH(-1); d = arm(b, a, R.l, 82, ax(-.6, -.4, -.7), SKIN, { r: 13 }); paw(b, R.l, d, ax(0, 0, 1), 1.3, .85, SKIN); b.up('bottle', add(R.l, [0, -44, 0]), 9, 58, [.05, .22, .09], MAT.gloss, [0, 1])
  return H
}
/** 她只有一只手，手指上贴着创可贴 */
function hers(b, from, to, dir, palm, curl, hurt) { const d = arm(b, from, to, Math.max(70, len(sub(to, from)) * .53), [0, -.8, .4], HERS, { r: 11, skin: [.8, .57, .45] }); paw(b, to, dir ?? d, palm, .86, curl, [.82, .6, .48]); if (hurt) b.ball(add(to, add(mul(norm(dir ?? d), 12), [0, 1.5, 0])), 3.4, [.86, .72, .5], 0, [.25, 0], 3, 4) }

/** 柜门：百叶。open 0 关着，1 全开 */
function leaves(b, left, right, inside) {
  for (const o of [-1, 1]) {
    const a = (o < 0 ? left : right) * 1.75, hinge = [o < 0 ? 1953 : 2107, 0, -207], X = [-o * Math.cos(a), 0, Math.sin(a)], Z = cross(X, [0, 1, 0]), at = (u, y) => add(hinge, add(mul(X, u), [0, y, 0])), c = [.35, .18, .09]
    b.put('box', mul(X, 6), [0, 138, 0], mul(Z, 6), at(4, 74), c, MAT.wood); b.put('box', mul(X, 4), [0, 138, 0], mul(Z, 6), at(71, 74), c, MAT.wood); for (const y of [9, 139]) b.put('box', mul(X, 73), [0, 9, 0], mul(Z, 6), at(36.5, y), c, MAT.wood)
    for (let y = 20; y < 134; y += 12.5) b.put('box', mul(X, 66), add([0, 4.3, 0], mul(Z, 3)), mul(Z, 1.4), at(37, y), c, MAT.wood)
    b.ball(at(71, 86), 2.4, GOLD, MAT.metal, [0, 1])
  }
}

// —— 镜头 ——
const SIDE = -Math.PI / 2
function shotFor(f) {
  if (f.kid.x < 4 || !f.open[0]) return { yaw: -.62, high: 330, fov: .78, lift: 92, ahead: 80, y: 74, z: .2 }
  if (f.kid.x > 3034) return { yaw: -1.5, high: 430, fov: .6, lift: 400, ahead: 60, y: 90, z: .3 }
  return f.chase ? { yaw: -1.5, high: 430, fov: .6, lift: 500, ahead: 70, y: 62, z: .4 } : { yaw: SIDE, high: 440, fov: .6, lift: 540, ahead: 0, y: 52, z: .42 }
}
let stage, R, baked
export function open4(canvas) { stage = shared(canvas); if (!baked) { const b = build(); baked = stage.scene(b, sheet) } stage.use(baked) }
export const reset4 = () => { R = null }
const dyn = new Batch()

export function render4(f, t, dt, view, more = {}) {
  const { w, h } = view, k = f.kid, s = f.scene, b = dyn
  stage.resize(Math.max(2, Math.round(w)), Math.max(2, Math.round(h))); b.clear(); R ??= {}
  const want = shotFor(f), dist = o => o.high / 2 / Math.tan(o.fov / 2)
  if (!R.cam) R.cam = { ...want, X: k.x, Z: k.z * want.z }
  const C = R.cam, sh = more.still ? 0 : more.shake ?? 0
  for (const q of ['yaw', 'high', 'fov', 'lift', 'ahead', 'y']) C[q] = damp(C[q], want[q], 2.4, dt)
  C.X = damp(C.X, k.x, 6, dt); C.Z = damp(C.Z, k.z * want.z, 4, dt)
  const man = f.manAt, inside = k.hide, D = dist({ high: C.high * (h > w ? 1.3 : 1), fov: C.fov }), F = [Math.cos(C.yaw), 0, Math.sin(C.yaw)]
  let at = [C.X + C.ahead * Math.max(.3, Math.abs(F[0])), C.y, C.Z], eye = add(sub(at, mul(F, D)), [Math.sin(t * 71) * sh * .4, C.lift + Math.sin(t * 57) * sh * .4, 0]), fov = C.fov, near = 20
  if (inside) {
    // 眼睛贴着缝往外看，跟着他转
    const o = s.state === 'open' ? 0 : s.state === 'count' && f.lamps[2] ? .06 : clamp((man.x - 2030) / 420, -1, 1); R.look = damp(R.look ?? 0, o, 1.8, dt); R.tilt = damp(R.tilt ?? .06, s.state === 'open' && s.t > 3 ? -.42 : .06, 2, dt)
    eye = [2030 + Math.sin(t * .9) * .6, 53 + Math.sin(t * 1.9) * .5 + Math.sin(t * 57) * sh * .15, -254]; at = add(eye, [R.look * .55, R.tilt, 1]); fov = h > w ? 1.25 : .98; near = 3
  } else R.look = 0
  const cam = { eye, at, fov, near, far: 5200 }

  // 门
  const swing = (i, x, z, half, side, look) => {
    const ajar = i === 1 && !f.open[1] && s.state === 'warn' ? .3 : 0; R['d' + i] = damp(R['d' + i] ?? (f.open[i] ? 1 : 0), f.open[i] ? 1 : ajar, 4, dt)
    const a = R['d' + i] * 1.5 * side, hinge = [x, 0, z - half], X = [Math.sin(a), 0, Math.cos(a)], Z = cross(X, [0, 1, 0]); b.put('box', mul(X, half * 2), [0, 262, 0], mul(Z, 8), add(hinge, add(mul(X, half), [0, 131, 0])), [.42, .06, .04], MAT.wood, [0, .4])
    for (const q of [-1, 1]) b.ball(add(hinge, add(mul(X, half * 1.8), add([0, 118, 0], mul(Z, q * 7)))), 6, GOLD, MAT.metal, [.05, 1])
    if (look) decal(b, 'fu', add(hinge, add(mul(X, half), add([0, 186, 0], mul(Z, -5)))), 52, mul(Z, -1), Math.PI / 4)
  }
  swing(0, 0, 0, 52, 1, true); swing(1, 2240, 150, 56, 1); swing(2, 3020, 0, 52, 1)
  // 柜门
  const beck = s.state === 'warn' && !inside ? .62 : s.state === 'open' ? 1 : 0, gap = s.state === 'hold' ? s.gap * .42 : 0
  R.lf = damp(R.lf ?? 0, s.state === 'open' && s.t > .9 ? .95 : gap * .6, 5, dt); R.rt = damp(R.rt ?? 0, s.state === 'open' ? (s.t > .5 ? 1 : 0) : Math.max(beck, gap), 5, dt); leaves(b, R.lf, R.rt, inside)
  b.box(1990, 17, -238, 70, 24, 44, QUILT, MAT.cloth) // 冬天的被子
  if (!f.remote) { b.put('box', [6, 0, -2], [0, 3, 0], [6, 0, 19], [2012, 31, -222], [.05, .05, .06], 0, [.1, .8]); b.ball([2009, 33, -229], 1.3, [1, .2, .1], 0, [s.state === 'open' ? 2.5 : .3, 0]); for (let i = 0; i < 6; i++) b.box(2010 + i % 2 * 4, 33, -222 + (i >> 1) * 5, 2, 1, 3, [.7, .68, .6]) }

  const face = dad(b, f, t, R, dt)
  // 她的手
  if (s.state === 'warn' && s.t < 7 && !inside) { const q = ease(clamp((s.t - .3) * 2)) * ease(clamp((7 - s.t) * 2)), to = mix3([2262, 120, 190], [2186, 118, 128 + Math.sin(t * 5) * 6], q); if (q > .02) hers(b, [2270, 158, 206], to, [-.8, -.25, -.55], [0, -1, 0], .2 + .25 * Math.sin(t * 5)) }
  if (s.state === 'open') { const q = ease(clamp((s.t - .2) * 1.4)); hers(b, [2170, 176, -96], mix3([2150, 120, -120], [2062, 56 + Math.sin(t * 1.4), -178], q), [-.75, -.2, -.55], [-.1, .9, -.3], .22, true) }
  if (!inside) boy(b, f, t, R, dt)
  else {
    // 拉着柜门的两只小手
    const hold = s.state === 'hold' && f.held.grab; R.grip = damp(R.grip ?? 0, hold ? 1 : 0, 10, dt)
    for (const o of [-1, 1]) if (R.grip > .03) { const p = [2030 + o * 6, 45, mix(-246, -214, R.grip)]; b.limb(add(p, [o * 9, -12, -20]), p, 2.6, [.16, .34, .58], MAT.knit); b.ball(p, 2.7, [.86, .62, .47], MAT.skin); for (let i = 0; i < 3; i++) b.ball(add(p, [0, i * 2 - 2, 3]), 1.2, [.86, .62, .47], MAT.skin) }
    // 柜子对面的墙，平时是敞开的
    b.box(1860, 210, DEEP + 6, 780, 420, 12, [.4, .3, .2], MAT.wall)
    // 厨房的灯把他们的影子投在墙上
    if (s.state === 'count' && f.lamps[2]) {
      const z = DEEP - 3, bl = [.012, .008, .008], q = clamp(s.count / 34), big = 1.1 + q * .5, sm = 1 - q * .35, hit = s.crashed ? clamp((s.count - 34) / 6) : 0, x1 = 2140 - q * 26, x2 = 1896 - q * 10
      b.put('quad', [-520, 0, 0], [0, 330, 0], [0, 0, 1], [2010, 178, z - 1], [.6, .33, .12], 0, [.1, 0]); for (const u of [-1, 1]) b.box(2010 + u * 256, 178, z - 1.5, 10, 330, 2, bl)
      const fig = (x, k, lean, arms) => { b.put('ball', [40 * k, 0, 0], [lean * 30 * k, 74 * k, 0], [0, 0, .6], [x, 74 * k, z - 3], bl); b.put('ball', [21 * k, 0, 0], [0, 25 * k, 0], [0, 0, .6], [x + lean * 40 * k, 160 * k, z - 3], bl); for (const [p, e] of arms) b.seg([x + lean * 20 * k, 120 * k, z - 3], [x + p * k, e * k, z - 3], 8 * k, bl) }
      fig(x1, big, -.5, [[-54 - 10 * Math.sin(t * 6), hit ? 90 : 128 + 36 * q], [-40, 70]]); fig(x2, sm * (1 - hit * .32), .45 * (hit ? 1 : .4), [[24, hit ? 30 : 92], [14, hit ? 24 : 70]])
    }
  }
  // 摔碎的碗
  if (s.crashed || s.state === 'done') for (let i = 0; i < 13; i++) { const x = 2470 + hash(i) * 120, z = 10 + hash(i + 5) * 74, a = hash(i + 2) * TAU, r = 5 + hash(i + 8) * 7; b.put('bowl', [Math.cos(a) * r, 2, Math.sin(a) * r], [1, 4, 1], [-Math.sin(a) * r * .5, 0, Math.cos(a) * r * .5], [x, 1, z], i % 4 ? WHITE : [.3, .5, .72], MAT.gloss, [0, .8]) }
  // 钥匙压在他坐的地方
  if (!f.key) { const p = [566, 69, 22]; b.put('box', [16, 0, 5], [0, 2.4, 0], [-1.4, 0, 4.6], p, GOLD, MAT.metal, [f.seated ? 0 : 1.2, 1]); b.put('ball', [6, 0, 0], [0, 2, 0], [0, 0, 6], add(p, [-13, 0, -4]), GOLD, MAT.metal, [f.seated ? 0 : 1.2, 1]); if (!f.seated && f.remote) stage.puff(add(p, [0, 6, 0]), 60 + 14 * Math.sin(t * 4), [.24, .16, .04]) }

  // —— 光 ——
  const lights = [], room = i => [WALLS[i] - 6, WALLS[i + 1] + 6], out = x => f.dark > x - 60 ? 0 : f.dark > x - 260 ? (Math.sin(t * 40 + x) > -.2 ? .8 : .1) : 1
  R.tv = damp(R.tv ?? 1, f.tv.on ? 1 : 0, f.tv.on ? 16 : 9, dt)
  const fl = .82 + .12 * Math.sin(t * 13) * Math.sin(t * 5.1) + .1 * Math.sin(t * 2.3), V = map.tv, on = R.tv * fl * out(V.x)
  // 窗外的月光，让暗处也看得清路
  for (let i = 0; i < 4; i++) if (WALLS[i + 1] > eye[0] - 1500 && WALLS[i] < eye[0] + 1500) { const [l, r] = room(i); lights.push({ p: [(l + r) / 2, 520, 160], r: 1150, c: [.3, .42, .7], s: .5, k: [l, r, 0, 0] }) }
  if (on > .01) {
    lights.push({ p: [V.x, 138, 0], r: 1050, c: [5.4 * on, 7.4 * on, 10.6 * on], s: 0, k: [WALLS[1] + 4, V.x + 1, V.slope, V.half] }, { p: [V.x - 60, 150, 0], r: 420, c: [.28 * on, .42 * on, .7 * on], s: 0, k: [...room(1), 0, 0] })
    b.box(V.x + 3.5, 142, -8, 3, 86, 104, [.45, .7, 1], 0, [1.7 * on, 0]); for (let i = 0; i < 5; i++) b.box(V.x + 1.8, 104 + ((t * 60 + i * 17) % 78), -8, .6, 3, 100, [.7, .85, 1], 0, [1.9 * on, 0])
    for (let i = 0; i < 15; i++) { const q = i / 15; stage.puff([V.x - 20 - q * 650, 128 - q * 20, 0], 120 + q * 150, [.02 * on, .032 * on, .056 * on]) }
  }
  map.lamps.forEach((l, i) => {
    const v = R['l' + i] = damp(R['l' + i] ?? 0, f.lamps[i] ? 1 : 0, 14, dt), n = v * out(l.x) * (.96 + .04 * Math.sin(t * 9 + i)), y = 330
    if (n > .01) { lights.push({ p: [l.x, y, l.z], r: 700, c: [6.4 * n, 3.9 * n, 1.75 * n], s: .8, k: [...room(i ? i + 1 : 0), -map.pool, 0] }); stage.puff([l.x, y - 6, l.z], 190, [.22 * n, .13 * n, .05 * n]) }
    b.up('taper', [l.x, y, l.z], 36, 26, [.2, .32, .2], MAT.metal, [.04 + n * .15, .6]); b.ball([l.x, y - 2, l.z], 9, [1, .84, .5], 0, [.12 + n * 2, 0])
    const pull = Math.sin(t * 1.3 + i) * 2; b.seg([l.x, y, l.z], [l.x + pull, 64, l.z], .9, [.7, .64, .5], 0, [.1, 0]); b.ball([l.x + pull, 62, l.z], 4.6, [.85, .16, .1], 0, [f.lamps[i] ? .2 : .55, .5], 6)
  })
  if (!inside) lights.push({ p: add([k.x, -k.y, k.z], [-24, 70, 40]), r: 170, c: [.5, .52, .6], s: 0 })
  if (k.x < 700) lights.push({ p: [-190, 330, 60], r: 560, c: [.9, 1, 1.2], s: .4, k: [-600, 4, 0, 0] })
  if (k.x > 2500) lights.push({ p: [3330, 330, 20], r: 620, c: [3.2, 2.1, 1], s: .3, k: [3016, 4000, 0, 0] })
  if (k.x > 2300) lights.push({ p: [3010, 30, 0], r: 150, c: [1.6, 1, .45], s: 0, k: [...room(3), 0, 0] }) // 门缝底下漏进来的光
  if (s.state === 'warn' && !inside) lights.push({ p: [2222, 130, 150], r: 260, c: [2.2, 1.3, .6], s: 0, k: [...room(2), 0, 0] })
  if (s.state === 'count' && f.lamps[2]) lights.push({ p: [2200, 170, 170], r: 560, c: [2.6, 1.5, .65], s: 0, k: [...room(2), 0, 0] })
  if (s.state === 'open') lights.push({ p: [2100, 140, -60], r: 260, c: [3, 2.2, 1.5], s: 0 })
  if (!f.key && !f.seated && f.remote) lights.push({ p: [580, 100, 20], r: 170, c: [1.4, .95, .3], s: 0 })
  if (f.chase) for (let i = 0; i < 40; i++) { const q = (t * (.4 + hash(i) * .5) + hash(i + 3)) % 1; stage.puff([f.dark + 20 + hash(i + 7) * 170 * (1 - q * .4), hash(i + 5) * 300, (hash(i + 9) - .5) * 560], 110 + hash(i) * 110, [0, 0, 0], .6 * Math.sin(q * Math.PI)) }
  for (let i = 0; i < 36; i++) stage.puff(inside ? [1800 + hash(i) * 460, (hash(i + .5) * 260 + t * 4) % 260, -190 + hash(i + .7) * 420] : [k.x - 500 + ((hash(i) * 1000 + t * (4 + hash(i) * 6)) % 1000), (hash(i + .5) * 260 + t * 5) % 260, (hash(i + .7) - .5) * 520], inside ? 1.6 : 3, [.12, .13, .16])
  const land = !inside && k.x < 4
  stage.render(b, cam, { lights, focus: [k.x, 0, 0], span: 620, fog: [.008, .009, .014], fogD: 6000, dark: f.dark, amb: inside ? [.05, .055, .08] : land ? [.07, .075, .1] : [.06, .068, .1], under: [800, 1010, -150, 150], doubt: more.doubt ?? 0, black: clamp(more.black ?? 0), time: t, still: more.still })
}
