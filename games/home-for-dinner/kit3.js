// 三楼、四楼共用：贴字、大人的手臂、孩子
import { MAT, V3 } from './gl.js'

export const { add, sub, mul, norm, len, mix: mix3, cross } = V3
export const TAU = Math.PI * 2
export const hash = n => { const s = Math.sin(n * 127.1 + 11.7) * 43758.5453; return s - Math.floor(s) }
export const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), mix = (a, b, t) => a + (b - a) * t, ease = t => t * t * (3 - 2 * t)
export const damp = (a, b, k, dt) => a + (b - a) * (1 - Math.exp(-k * dt))
export const RED = [.5, .045, .035], GOLD = [.78, .52, .16], WOOD = [.36, .19, .09], WHITE = [.78, .74, .66], DARK = [.05, .035, .03], SKIN = [.74, .5, .37], FLUSH = [.78, .3, .22]
export const SUITS = [[.12, .13, .17], [.24, .1, .1], [.13, .19, .15], [.3, .23, .15], [.2, .13, .25], [.1, .18, .24], [.36, .13, .12], [.26, .26, .27]]
export const FLOWER = [[.5, .2, .27], [.23, .34, .4], [.48, .34, .2]]

/** 把要贴的字画在一张图上。fill 里反复调用 cell */
export function makeSheet(fill) {
  const sheet = document.createElement('canvas'), cells = {}; sheet.width = sheet.height = 1024
  const g = sheet.getContext('2d'); let x = 0, y = 0, row = 0
  fill((id, text, w, h, size, ink, paper, gap = 0, weight = 400) => {
    if (x + w > 1024) { x = 0; y += row + 4; row = 0 }
    g.clearRect(x, y, w, h); if (paper) { g.fillStyle = paper; g.fillRect(x, y, w, h) }
    g.fillStyle = ink; g.font = `${weight} ${size}px KaiTi, STKaiti, "Kaiti SC", serif`; g.textAlign = 'center'; g.textBaseline = 'middle'
    const s = [...text]; s.forEach((ch, i) => g.fillText(ch, x + w / 2 + (i - (s.length - 1) / 2) * (size * (/[ -~]/.test(ch) ? .6 : 1) + gap), y + h / 2 + size * .04))
    cells[id] = [(x + 1) / 1024, (y + 1) / 1024, (x + w - 1) / 1024, (y + h - 1) / 1024, w / h]; x += w + 4; row = Math.max(row, h)
  })
  return { sheet, cells }
}
/** 贴在墙上的字：face 是朝向 */
export function decal(b, cells, id, p, h, face, tilt = 0, bright = 1) {
  const q = cells[id], w = h * q[4], n = norm(face), r = norm(cross([0, 1, 0], n)), X = add(mul(r, Math.cos(tilt)), [0, Math.sin(tilt), 0]), Y = cross(n, X)
  b.put('quad', mul(X, w), mul(Y, h), n, p, [bright, bright, bright], MAT.text, q.slice(0, 4))
}
// —— 会动的 ——
export const bones = (a, c, l1, l2, pole) => { // 两节手臂的肘
  const d = sub(c, a), D = Math.min(len(d), l1 + l2 - .5), n = norm(d), k = (l1 * l1 - l2 * l2 + D * D) / (2 * D), h = Math.sqrt(Math.max(0, l1 * l1 - k * k)), q = norm(sub(pole, mul(n, V3.dot(pole, n))))
  return add(add(a, mul(n, k)), mul(q, h))
}
/** 大人的手：dir 手指方向，palm 手心朝向 */
export function paw(b, p, dir, palm, s, curl, col = SKIN) {
  const f = norm(dir), n = norm(sub(palm, mul(f, V3.dot(palm, f)))), r = cross(f, n)
  b.put('ball', mul(f, 11 * s), mul(n, 5 * s), mul(r, 9.5 * s), p, col, MAT.skin, [0, .25])
  for (let i = 0; i < 4; i++) { const o = add(add(p, mul(f, 8 * s)), mul(r, (i - 1.5) * 4.7 * s)), l = (i === 1 || i === 2 ? 10 : 8.4) * s, m = add(o, add(mul(f, l * (1 - curl * .35)), mul(n, l * curl * .6))), e = add(m, add(mul(f, l * (.95 - curl * 1.3)), mul(n, l * (.25 + curl * .8)))); b.limb(o, m, 2.6 * s, col, MAT.skin, [0, .25]); b.limb(m, e, 2.2 * s, col, MAT.skin, [0, .25]) }
  const o = add(p, mul(r, -8 * s)), m = add(o, add(mul(f, 6 * s), mul(r, -5 * s))); b.limb(o, m, 2.9 * s, col, MAT.skin); b.limb(m, add(m, add(mul(f, 6 * s), mul(n, 5 * s * curl))), 2.4 * s, col, MAT.skin)
}
export function arm(b, a, c, l, pole, col, o = {}) {
  const e = bones(a, c, l, l, pole), w = mix3(e, c, .86); b.limb(a, e, o.r ?? 15, col, 0, [0, .1], (o.r ?? 15) * .86); b.seg(e, w, (o.r ?? 15) * .84, col, 0, [0, .1]); b.seg(w, c, 6.4, o.skin ?? SKIN, MAT.skin)
  if (o.watch) b.seg(mix3(w, c, .1), mix3(w, c, .55), 7.6, GOLD, MAT.metal, [.1, 1])
  return norm(sub(c, e))
}
export const shot = (b, p) => { b.up('glass', p, 6, 15, [.85, .8, .68], MAT.gloss, [.1, 1]); b.up('rod', add(p, [0, 4, 0]), 4.6, 7, [.8, .62, .3], 0, [.25, .9]) }
/** 孩子 */
export function boy(b, f, t, R, dt) {
  const k = f.kid, moving = Math.hypot(k.vx, k.vz) > 10, want = moving ? Math.atan2(k.vz, k.vx) : k.face ?? R.yaw ?? 0
  let turn = want - (R.yaw ?? 0); turn = Math.atan2(Math.sin(turn), Math.cos(turn)); R.yaw = (R.yaw ?? 0) + turn * (1 - Math.exp(-dt * 12))
  const caught = R.lift, base = caught ? add(caught, [0, -40, 0]) : [k.x, -k.y, k.z], c = Math.cos(R.yaw), s = Math.sin(R.yaw), run = Math.abs(k.vx) > 130
  const P = (fw, u, r) => add(base, [fw * c - r * s, u, fw * s + r * c]), ax = (fw, u, r) => sub(P(fw, u, r), base)
  const ph = k.stride * (run ? .115 : .155), walk = moving && k.ground && !caught, air = !k.ground && !k.climb, amp = walk ? (run ? 9 : 6) : 0, bob = walk ? Math.abs(Math.sin(ph)) * (run ? 2.2 : 1) : Math.sin(t * 1.8) * .3
  R.low = damp(R.low ?? 0, k.low ? 1 : 0, 16, dt); const L = R.low, hip = k.sit ? 4 : mix(17, 9, L) - bob * .3, chest = k.sit ? 18 : mix(31, 17, L) + bob, fwd = mix(run && walk ? 4 : 0, 8, L) - (k.slide ? 14 : 0), blue = [.16, .34, .58], pants = [.1, .1, .13], skin = [.86, .62, .47]
  const shake = caught ? Math.sin(t * 16) * 5 : 0
  for (const o of [-1, 1]) {
    const q = Math.sin(ph + (o > 0 ? Math.PI : 0)), ft = caught ? P(shake * o, -2, o * 4) : k.sit ? P(11, -9 + Math.sin(t * 2.2 + o) * 1.6, o * 4) : air ? P(o * 5 - 1, k.vy < 0 ? 4 : 1, o * 3.4) : k.slide ? P(14 + o * 3, 2.4, o * 3) : P(q * amp, 2.6 + Math.max(0, Math.cos(ph + (o > 0 ? Math.PI : 0))) * (walk ? (run ? 6 : 3) : 0), o * 3.4)
    const hp = P(fwd * .2, hip, o * 3.1), e = bones(hp, ft, 8.6, 8.6, ax(1, .1, 0)); b.limb(hp, e, 3, pants); b.limb(e, ft, 2.6, pants); b.put('ball', ax(4.6, 0, 0), [0, 2.4, 0], ax(0, 0, 2.7), add(ft, ax(1.6, -.4, 0)), [.75, .7, .62], 0, [0, .3])
  }
  b.put('torso', ax(6.6, 0, 0), sub(P(fwd, chest + 3, 0), P(0, hip - 3, 0)), ax(0, 0, 7.8), P(0, hip - 3, 0), blue, MAT.knit, [0, .05])
  const hd = P(fwd + 1, chest + 9.5, 0), hp = (a, u, r) => add(hd, ax(a, u, r)); b.seg(P(fwd, chest, 0), hd, 2.8, skin, MAT.skin)
  b.ball(hd, 8.4, skin, MAT.skin, [0, .25], 8.6); b.put('ball', ax(8.7, 0, 0), [0, 7.6, 0], ax(0, 0, 9), hp(-1.7, 2.4, 0), [.035, .025, .02], 0, [0, .5]); b.put('ball', ax(3, 0, 0), [0, 2.4, 0], ax(0, 0, 7.4), hp(6, 5, 0), [.035, .025, .02], 0, [0, .5])
  for (const o of [-1, 1]) { b.ball(hp(0, -.6, o * 8.4), 1.9, skin, MAT.skin, undefined, 2.5); if (t % 4.3 > .12) b.ball(hp(7.9, 0, o * 3), 1.05, [.02, .015, .015], 0, [0, 1], 1.5); b.ball(hp(7, -2.8, o * 4.6), 1.5, [.92, .48, .4], MAT.skin) }
  b.ball(hp(8.7, -1.6, 0), 1.2, skin, MAT.skin); for (let i = 0; i < 10; i++) { const a = i * TAU / 10; b.ball(P(fwd + Math.cos(a) * 4.8, chest + 1.6, Math.sin(a) * 5.4), 1.9, [.62, .08, .06], 0, [0, .05]) }
  b.put('box', ax(1, 0, 0), [0, 4.4, 0], ax(0, 0, 1.8), P(fwd + 7, chest - 6, 0), GOLD, MAT.metal, [.2, 1])
  for (const o of [-1, 1]) {
    const sh = P(fwd, chest - .6, o * 6.6), q = Math.sin(ph + (o > 0 ? 0 : Math.PI)); let to = P(fwd + q * amp * .8 + 1.5, chest - 13.5, o * 8)
    if (caught) to = P(0, chest + 13, o * 8); else if (k.float) to = P(3, chest + 15, o * 1.6); else if (k.climb) to = P(9, chest + 12, o * 6); else if (k.carry) to = P(fwd + 10, chest - 6, o * 4); else if (air) to = P(3, chest + 1, o * 14); else if (k.low) to = P(fwd + 6 + (walk ? q * 4 : 0), 3, o * 6)
    const e = bones(sh, to, 7.6, 7.6, ax(-.7, -.6, o * .7)); b.limb(sh, e, 2.7, blue, MAT.knit); b.limb(e, to, 2.4, blue, MAT.knit); b.ball(to, 2.3, skin, MAT.skin); if ((f.watch ?? f.chase) && o < 0) b.seg(mix3(e, to, .72), mix3(e, to, .92), 3.1, GOLD, MAT.metal, [.25, 1])
  }
  if (k.carry) b.ball(P(fwd + 12, chest - 4, 0), 6.4, [.96, .91, .82], 0, [.18, .1], 5)
  if (k.float) { const o = P(3, chest + 13, 0); b.seg(o, add(o, [0, 34, 0]), .9, [.5, .3, .12]); b.up('canopy', add(o, [0, 22, 0]), 34, 15, [.95, .6, .06], 0, [.12, .3]); b.seg(add(o, [0, 36, 0]), add(o, [0, 42, 0]), 1, [.5, .3, .12]) }
  else if (f.umbrella !== false) { const lo = P(-7.4 + fwd * .6, hip + 1, -5), hi = P(-6.6 + fwd, chest + 9, 5); b.seg(lo, hi, 2.3, [.95, .6, .06], 0, [.1, .3], 'taper'); b.seg(hi, add(hi, ax(0, 5, 1.4)), .8, [.5, .3, .12]) }
}
