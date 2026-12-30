// 模型和贴图：全部用代码捏、用代码画。每个模型身长 1，头朝 +x，背朝 +z，左侧 +y。
// 顶点：位置3 法线3 贴图2 柔软度2（flex.x 沿身体/触手的位置，flex.y 扇动的份量）
const TAU = Math.PI * 2, { sin, cos, PI, abs, min, max, hypot } = Math
const lerp = (a, b, t) => a + (b - a) * t
const rnd = s => () => { s = (s * 16807) % 2147483647; return s / 2147483647 }
/** 过一串点的平滑曲线 */
export function curve(p) {
  return u => {
    let i = 0; while (i < p.length - 2 && p[i + 1][0] < u) i++
    const [x0, y0] = p[i], [x1, y1] = p[i + 1], a = p[i - 1] ?? p[i], b = p[i + 2] ?? p[i + 1], t = max(0, min(1, (u - x0) / (x1 - x0))), d = x1 - x0
    const m0 = (y1 - a[1]) / (x1 - a[0] || 1) * d, m1 = (b[1] - y0) / (b[0] - x0 || 1) * d, t2 = t * t, t3 = t2 * t
    return max(0, (2 * t3 - 3 * t2 + 1) * y0 + (t3 - 2 * t2 + t) * m0 + (3 * t2 - 2 * t3) * y1 + (t3 - t2) * m1)
  }
}
// 贴图分区（256×256）：身体、鳍、尾、眼
const R = { body: [0, .545], fin: [.585, .738], tail: [.765, .895], eye: [.96, .96] }

export class Mesh {
  constructor() { this.v = []; this.ix = [] }
  /** 参数曲面：fn(i/nu, j/nv) → [x,y,z, tu,tv, fx,fy]；wrap 表示 v 方向首尾相接 */
  surface(nu, nv, fn, wrap) {
    const o = this.v.length / 10, P = [], N = [], w = nv + 1
    for (let i = 0; i <= nu; i++) for (let j = 0; j <= nv; j++) { P.push(fn(i / nu, j / nv)); N.push([0, 0, 0]) }
    const face = (a, b, c) => {
      const A = P[a], B = P[b], C = P[c], u = [B[0] - A[0], B[1] - A[1], B[2] - A[2]], v = [C[0] - A[0], C[1] - A[1], C[2] - A[2]], n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]]
      for (const k of [a, b, c]) for (let q = 0; q < 3; q++) N[k][q] += n[q]
      this.ix.push(o + a, o + b, o + c)
    }
    for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) { const a = i * w + j; face(a, a + w, a + 1); face(a + 1, a + w, a + w + 1) }
    if (wrap) for (let i = 0; i <= nu; i++) for (let q = 0; q < 3; q++) { const a = i * w, b = a + nv, s = N[a][q] + N[b][q]; N[a][q] = N[b][q] = s }
    // 收成一点的两端：共用一个法线
    for (const i of [0, nu]) { const a = P[i * w], b = P[i * w + (nv >> 1)]; if (wrap && hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]) < 1e-3) { const s = [0, 0, 0]; for (let j = 0; j <= nv; j++) for (let q = 0; q < 3; q++) s[q] += N[(i ? i - 1 : 1) * w + j][q]; for (let j = 0; j <= nv; j++) N[i * w + j] = s } }
    P.forEach((p, k) => { const n = N[k], l = hypot(...n) || 1; this.v.push(p[0], p[1], p[2], n[0] / l, n[1] / l, n[2] / l, p[3], p[4], p[5] ?? 0, p[6] ?? 0) })
    return this
  }
  /** 鱼身：背高、腹深、半宽沿身长变化 */
  body(x0, L, top, bot, wid, nu = 26, nv = 18, sq = 1) {
    const T = curve(top), B = curve(bot), W = curve(wid)
    return this.surface(nu, nv, (t, v) => { const u = t ** 1.25, a = v * TAU, c = cos(a), s = sin(a), q = abs(v * 2 - 1); return [x0 - u * L, W(u) * Math.sign(s) * abs(s) ** sq, c > 0 ? T(u) * c : B(u) * c, u, lerp(R.body[0] + .006, R.body[1], 1 - q)] }, true)
  }
  /** 鳍：从根部曲线拉到边缘曲线的一片 */
  fin(base, edge, flap = 0, zone = 'fin', n = 8, m = 4, curl = 0) {
    const [a, b] = R[zone]
    return this.surface(n, m, (t, s) => { const p = base(t), q = edge(t); return [lerp(p[0], q[0], s), lerp(p[1], q[1], s) + curl * s * s, lerp(p[2], q[2], s), t, lerp(a, b, s), 0, flap * s] })
  }
  /** 管子：沿一串中心点，半径会变 */
  tube(pts, rad, sides = 6, tex = (t, a) => [t, .2], flex = () => [0, 0]) {
    const n = pts.length - 1
    return this.surface(n, sides, (t, v) => {
      const i = Math.round(t * n), p = pts[i], q = pts[min(n, i + 1)], o = pts[max(0, i - 1)]; let d = [q[0] - o[0], q[1] - o[1], q[2] - o[2]]; const l = hypot(...d) || 1; d = d.map(k => k / l)
      const h = abs(d[2]) > .9 ? [1, 0, 0] : [0, 0, 1], s = [d[1] * h[2] - d[2] * h[1], d[2] * h[0] - d[0] * h[2], d[0] * h[1] - d[1] * h[0]], sl = hypot(...s) || 1, S = s.map(k => k / sl), U = [S[1] * d[2] - S[2] * d[1], S[2] * d[0] - S[0] * d[2], S[0] * d[1] - S[1] * d[0]], a = v * TAU, r = rad(t)
      return [0, 1, 2].map(k => p[k] + (S[k] * cos(a) + U[k] * sin(a)) * r).concat(tex(t, v), flex(t))
    }, true)
  }
  ball(p, r, tex = [.5, .2], ry = r, rz = r, flex = [0, 0]) { return this.surface(8, 10, (u, v) => { const a = u * PI, b = v * TAU; return [p[0] + cos(a) * r, p[1] + sin(a) * cos(b) * ry, p[2] + sin(a) * sin(b) * rz, ...tex, ...flex] }, true) }
  /** 眼珠：贴图从正中往外是 瞳孔、虹膜、眼白 */
  eye(x, y, z, r, up = .35, fw = .25, flex = [0, 0]) {
    for (const s of [-1, 1]) {
      const l = hypot(1, up, fw), n = [fw / l, s / l, up / l], h = [1, 0, 0], a = [n[1] * h[2] - n[2] * h[1], n[2] * h[0] - n[0] * h[2], n[0] * h[1] - n[1] * h[0]], al = hypot(...a), A = a.map(k => k / al), B = [n[1] * A[2] - n[2] * A[1], n[2] * A[0] - n[0] * A[2], n[0] * A[1] - n[1] * A[0]]
      this.surface(8, 12, (u, v) => { const t = u * PI * .7, b = v * TAU, C = [x, s * y, z]; return [0, 1, 2].map(k => C[k] + r * (n[k] * cos(t) * .8 + (A[k] * cos(b) + B[k] * sin(b)) * sin(t))).concat([u, R.eye[0]], flex) }, true)
    }
    return this
  }
}

/** 普通的鱼：给几个数就能捏一条 */
function fishy(o) {
  const m = new Mesh(), L = o.L ?? .78, x0 = o.x0 ?? .5, X = u => x0 - u * L, T = curve(o.top), B = curve(o.bot), W = curve(o.wid), e = o.eye, nu = o.nu ?? 26
  m.body(x0, L, o.top, o.bot, o.wid, nu, o.nv ?? 16)
  if (e) m.eye(X(e[0]), W(e[0]) * sin(e[2] ?? 1.1) * .86, T(e[0]) * cos(e[2] ?? 1.1), e[1])
  if (o.tail) { const [h, fork, round = 0] = o.tail, a = X(.97), e0 = -.5; m.fin(t => [a, 0, lerp(T(.97), -B(.97), t)], t => { const k = t * 2 - 1; return [e0 + (1 - abs(k)) * fork + round * k * k, 0, -k * h * (1 - .12 * abs(k))] }, 0, 'tail', 14, 5) }
  // 背鳍、臀鳍：[从, 到, 高, 往后倒, 形状]
  for (const [k, S] of [['dorsal', 1], ['anal', -1]]) for (const f of o[k] ? (Array.isArray(o[k][0]) ? o[k] : [o[k]]) : []) {
    const [a, b, h, lean, shape = 0] = f, H = S > 0 ? T : B; m.fin(t => { const u = lerp(a, b, t); return [X(u), 0, S * H(u) * .9] }, t => { const u = lerp(a, b, t), k = shape ? sin(PI * min(1, t * .8 + .2)) * (1 - t * .3) : sin(PI * (.12 + t * .8)) ** .6; return [X(u) - lean * (.5 + t * .6), 0, S * (H(u) * .9 + h * k)] }, .15, 'fin', 12, 3)
  }
  if (o.pect) { const [u, l, w, up = .1] = o.pect; for (const s of [-1, 1]) m.fin(t => [X(u) - t * w, s * W(u) * .9, -B(u) * .25 - t * .01], t => { const k = sin(PI * (.16 + t * .74)) ** .55 * (1 + .05 * cos(t * 25)); return [X(u) - w * .1 - t * w * 1.35 - l * .5 * k, s * (W(u) + l * k * (1.05 - t * .4)), -B(u) * .3 + up * l] }, 1, 'fin', 14, 5) }
  o.more?.(m, { X, T, B, W }); return m
}
const spike = (m, p, d, r, tex = [.5, .66], flex = 0) => m.tube([p, [p[0] + d[0] * .5, p[1] + d[1] * .5, p[2] + d[2] * .5], [p[0] + d[0], p[1] + d[1], p[2] + d[2]]], t => r * (1 - t * .97), 5, () => tex, t => [0, flex * t])
const round = r => [[0, 0], [.03, r * .42], [.12, r * .78], [.3, r], [.5, r * .97], [.7, r * .72], [.88, r * .34], [1, r * .2]]
const spiky = (m, { X, T, B, W }, n, h, seed = 7) => { const r = rnd(seed); for (let i = 0; i < n; i++) { const u = .14 + r() * .6, a = r() * TAU, c = cos(a), s = sin(a), p = [X(u), W(u) * s * .97, (c > 0 ? T(u) : B(u)) * c * .97]; spike(m, p, [-.02 - u * .02, s * h, c * h], .011) } }

const BUILD = {
  sardine: () => fishy({ nu: 14, nv: 10, L: .84, top: [[0, 0], [.06, .05], [.3, .1], [.6, .085], [.9, .028], [1, .022]], bot: [[0, 0], [.06, .05], [.35, .12], [.65, .085], [.9, .026], [1, .02]], wid: [[0, 0], [.08, .045], [.35, .07], [.7, .045], [1, .01]], eye: [.12, .026], tail: [.13, .11], dorsal: [.42, .6, .06, .04], anal: [.66, .82, .035, .03], pect: [.25, .09, .035] }),
  clown: () => fishy({ nu: 18, nv: 12, L: .8, top: [[0, 0], [.04, .07], [.2, .17], [.45, .2], [.7, .14], [.92, .07], [1, .065]], bot: [[0, 0], [.04, .06], [.2, .15], [.45, .19], [.7, .14], [.92, .07], [1, .065]], wid: [[0, 0], [.05, .06], [.25, .12], [.5, .12], [.8, .055], [1, .02]], eye: [.14, .034], tail: [.14, 0, .05], dorsal: [.24, .84, .085, .05], anal: [.56, .84, .08, .05], pect: [.32, .17, .08] }),
  tang: () => fishy({ nu: 18, nv: 12, L: .82, top: [[0, 0], [.05, .08], [.2, .21], [.45, .26], [.7, .19], [.92, .055], [1, .045]], bot: [[0, 0], [.05, .06], [.2, .18], [.45, .24], [.7, .18], [.92, .055], [1, .045]], wid: [[0, 0], [.06, .045], [.3, .085], [.6, .07], [.9, .025], [1, .015]], eye: [.14, .03], tail: [.17, .09], dorsal: [.2, .88, .07, .05], anal: [.42, .88, .065, .05], pect: [.3, .15, .06] }),
  angel: () => fishy({ nu: 20, nv: 12, L: .82, top: [[0, 0], [.06, .07], [.25, .25], [.5, .3], [.75, .19], [.93, .06], [1, .05]], bot: [[0, 0], [.06, .06], [.25, .23], [.5, .3], [.75, .19], [.93, .06], [1, .05]], wid: [[0, 0], [.06, .04], [.3, .08], [.6, .065], [.9, .025], [1, .015]], eye: [.17, .03], tail: [.13, .02], dorsal: [.35, .9, .24, .2, 1], anal: [.35, .9, .24, .2, 1], pect: [.33, .13, .06] }),
  puffer: () => fishy({ L: .84, nv: 18, top: round(.25), bot: round(.29), wid: round(.27), eye: [.16, .05, .95], tail: [.1, 0, .03], dorsal: [.66, .84, .09, .05], anal: [.68, .84, .07, .05], pect: [.36, .16, .1], more: (m, k) => spiky(m, k, 70, .055) }),
  bomb: () => fishy({ L: .86, nv: 18, top: round(.28), bot: round(.29), wid: round(.29), eye: [.15, .055, .95], tail: [.12, 0, .03], pect: [.38, .15, .1], more: (m, k) => { spiky(m, k, 34, .09, 5); m.tube([0, 1, 2, 3, 4].map(i => [.06 - i * .035, 0, .27 + i * .035]), () => .017, 6, () => [.5, .84]); m.tube([[.075, 0, .24], [.055, 0, .29]], () => .055, 10, () => [.5, .84]) } }),
  lion: () => fishy({ L: .72, x0: .44, top: [[0, 0], [.06, .07], [.25, .13], [.5, .135], [.8, .07], [1, .045]], bot: [[0, 0], [.06, .05], [.25, .11], [.5, .13], [.8, .07], [1, .045]], wid: [[0, 0], [.06, .055], [.3, .11], [.6, .08], [.9, .03], [1, .02]], eye: [.15, .03], tail: [.13, 0, .03], anal: [.62, .84, .11, .05],
    more: (m, { X, T, W }) => { for (let i = 0; i < 12; i++) { const u = .22 + i * .05, h = .2 * sin(PI * (.25 + i * .05)) + .05; spike(m, [X(u), 0, T(u) * .8], [-.05 - i * .007, (i % 2 - .5) * .05, h], .011, [i % 2 ? .1 : .6, .66]) } for (const s of [-1, 1]) for (let i = 0; i < 9; i++) { const a = -.45 + i * .27, l = .33 - abs(i - 4) * .022; m.fin(t => [X(.3) - t * .05, s * W(.3) * .8, .01 - i * .008], t => [X(.3) + cos(a + 1.35 + t * .13) * l, s * (W(.3) + sin(a * .8 + 1.1 + t * .1) * l * .85), .05 + sin(i) * .03], .8, 'fin', 2, 5) } } }),
  angler: () => fishy({ L: .8, top: [[0, 0], [.03, .1], [.15, .22], [.35, .27], [.6, .2], [.85, .08], [1, .05]], bot: [[0, 0], [.03, .13], [.15, .25], [.35, .27], [.6, .18], [.85, .07], [1, .05]], wid: [[0, 0], [.03, .12], [.15, .22], [.35, .23], [.6, .14], [.85, .05], [1, .02]], eye: [.2, .036, .8], tail: [.15, 0, .05], dorsal: [.6, .88, .1, .05], anal: [.64, .88, .08, .05], pect: [.5, .15, .1],
    more: m => { for (let i = 0; i < 13; i++) { const a = -1.35 + i * .225, c = cos(a), s = sin(a), h = .07 + (i % 3) * .028; spike(m, [.35 + c * .165, s * .2, -.05], [.02, s * .02, h], .017, [.02, .84]); if (i % 2) spike(m, [.34 + c * .16, s * .19, .07], [.02, s * .02, -.075], .015, [.02, .84]) } const p = []; for (let i = 0; i <= 8; i++) { const t = i / 8; p.push([.28 + t * .23, 0, .2 + sin(t * 2.7) * .17]) } m.tube(p, t => .014 * (1 - t * .4), 6, () => [.5, .66]); m.ball([.52, 0, .26], .04, [.98, .84]) } }),
  sword: () => fishy({ x0: .24, L: .66, nu: 26, top: [[0, .012], [.08, .045], [.3, .09], [.6, .068], [.9, .02], [1, .014]], bot: [[0, .012], [.08, .035], [.3, .085], [.6, .064], [.9, .02], [1, .014]], wid: [[0, .012], [.1, .04], [.32, .062], [.6, .045], [.9, .022], [1, .012]], eye: [.09, .017], tail: [.21, .17, -.03], dorsal: [[.14, .56, .17, .08, 1]], anal: [.62, .76, .05, .05], pect: [.24, .15, .035],
    more: m => m.tube([[.5, 0, 0], [.4, 0, .001], [.3, 0, .002], [.22, 0, .002]], t => .002 + t * .012, 8, t => [.02, .1]) }),
  shark: () => fishy({ x0: .44, L: .76, nu: 32, nv: 18, top: [[0, .012], [.08, .035], [.25, .075], [.45, .085], [.7, .05], [.92, .02], [1, .016]], bot: [[0, .012], [.08, .03], [.25, .065], [.45, .07], [.7, .042], [.92, .018], [1, .014]], wid: [[0, .04], [.06, .055], [.2, .078], [.42, .088], [.7, .048], [.92, .02], [1, .012]], tail: [.15, .08, -.01], dorsal: [[.32, .47, .13, .08, 1], [.74, .82, .035, .03]], anal: [.74, .82, .035, .03],
    more: m => { m.surface(18, 12, (t, v) => { const y = (t * 2 - 1) * .165, k = max(.02, 1 - abs(t * 2 - 1) ** 7), a = v * TAU, w = .043 * k; return [.448 - y * y * 1.5 + cos(a) * w, y, sin(a) * .021 * k, .06 + .03 * cos(a), sin(a) > 0 ? .1 : .5] }, true); m.eye(.408, .16, .004, .013, .5, .1)
      for (const s of [-1, 1]) { m.fin(t => [.22 - t * .1, s * .07, -.02], t => [.1 - t * .035, s * (.27 - t * .05), -.035], .35, 'fin', 6, 5); m.fin(t => [-.09 - t * .045, s * .035, -.015], t => [-.15 - t * .02, s * .09, -.02], .3, 'fin', 4, 3) } } }),
  eel: () => fishy({ nu: 44, nv: 10, L: .97, top: [[0, 0], [.02, .02], [.07, .048], [.5, .046], [.85, .032], [1, .004]], bot: [[0, 0], [.02, .016], [.07, .042], [.5, .042], [.85, .028], [1, .004]], wid: [[0, 0], [.02, .02], [.07, .046], [.5, .042], [.85, .022], [1, .003]], eye: [.045, .015], dorsal: [.16, .99, .036, .01], anal: [.3, .99, .03, .01], pect: [.11, .035, .02] }),
  frost: () => fishy({ L: .8, top: [[0, 0], [.06, .07], [.25, .21], [.5, .25], [.75, .16], [.93, .06], [1, .05]], bot: [[0, 0], [.06, .06], [.25, .19], [.5, .24], [.75, .16], [.93, .06], [1, .05]], wid: [[0, 0], [.06, .05], [.3, .1], [.6, .08], [.9, .03], [1, .015]], eye: [.17, .034], tail: [.2, .13], pect: [.33, .15, .06],
    more: (m, { X, T, B }) => { for (let i = 0; i < 7; i++) { const u = .24 + i * .09, h = .1 + .07 * sin(i * 2.4) ** 2; spike(m, [X(u), 0, T(u) * .8], [-.06, 0, h + .05], .03, [.3, .66]); if (i > 1) spike(m, [X(u), 0, -B(u) * .8], [-.06, 0, -h], .026, [.3, .66]) } } }),
  manta: () => {
    const m = new Mesh(), W = curve([[0, .1], [.1, .16], [.3, .34], [.46, .5], [.58, .44], [.74, .2], [.9, .07], [1, .03]]), H = curve([[0, .012], [.15, .05], [.4, .07], [.7, .045], [1, .012]]), x0 = .3, L = .52
    m.surface(26, 40, (u, v) => { const a = v * TAU, s = sin(a), c = cos(a), y = Math.sign(s) * abs(s) ** .8 * W(u), k = abs(y) / .5; return [x0 - u * L + k * k * (.1 - u * .28), y, c * H(u) * (1 - k ** 1.2 * .93), u, lerp(.006, .545, 1 - abs(v * 2 - 1)), 0, k] }, true)
    m.tube([0, 1, 2, 3, 4, 5, 6].map(i => [-.2 - i * .05, 0, .004]), t => .013 * (1 - t * .85), 6, () => [.9, .1])
    for (const s of [-1, 1]) m.fin(t => [.3 - t * .05, s * (.07 + t * .03), 0], t => [.42 - t * .06, s * (.075 + t * .035), -.02], .1, 'fin', 3, 4)
    return m.eye(.26, .125, .012, .014, .5, .3)
  },
  turtle: () => {
    const m = new Mesh(), W = curve([[0, .1], [.08, .19], [.3, .29], [.55, .28], [.8, .17], [.95, .06], [1, .01]])
    m.surface(26, 32, (u, v) => { const a = v * TAU, s = sin(a), c = cos(a), w = W(u); return [.25 - u * .62, s * w, c > 0 ? c ** .8 * (.035 + .13 * sin(PI * min(1, u * .9 + .08)) ** .7) : c * .05, u, lerp(.006, .545, 1 - abs(v * 2 - 1))] }, true)
    m.surface(12, 12, (u, v) => { const a = v * TAU, q = curve([[0, 0], [.15, .05], [.45, .078], [.75, .058], [1, .052]])(u); return [.5 - u * .29, sin(a) * q, cos(a) * q * .85 + .01, .2 + u * .5, .645] }, true); m.eye(.42, .055, .032, .02, .6, .3)
    for (const s of [-1, 1]) { m.fin(t => [.21 - t * .11, s * .2, 0], t => { const k = sin(PI * (t * .9 + .05)); return [.12 - t * .2 - .04 * k, s * (.42 + .06 * k), .005] }, 1, 'fin', 8, 7); m.fin(t => [-.2 - t * .08, s * .15, -.01], t => [-.36 - t * .05, s * (.24 - t * .05), -.01], .45, 'fin', 5, 4) }
    return m.fin(t => [-.35, (t - .5) * .05, 0], t => [-.42, (t - .5) * .01, 0], 0, 'fin', 2, 2)
  },
  jelly: () => {
    const m = new Mesh(), B = curve([[0, 0], [.06, .1], [.2, .19], [.45, .26], [.75, .285], [.95, .27], [1, .25]])
    m.surface(18, 32, (u, v) => { const a = v * TAU, r = B(u) * (1 + (u > .85 ? .035 * sin(v * TAU * 12) : 0)); return [.5 - u * .33, sin(a) * r, cos(a) * r, u, lerp(.01, .54, v), 0, u * u] }, true)
    m.surface(6, 24, (u, v) => { const a = v * TAU, r = .25 * (1 - u * .75); return [.17 + u * .12, sin(a) * r, cos(a) * r, .9, .3, 0, 1 - u] }, true)
    for (let i = 0; i < 18; i++) { const a = i / 18 * TAU, r = .24, l = .42 + .2 * sin(i * 5.1); m.fin(t => [.19, sin(a + (t - .5) * .07) * r, cos(a + (t - .5) * .07) * r], t => [.19 - l, sin(a) * r * .8, cos(a) * r * .8], 0, 'fin', 1, 10); for (let k = m.v.length - 22 * 10; k < m.v.length; k += 10) { m.v[k + 8] = (.19 - m.v[k]) * 1.6; m.v[k + 9] = 1 } }
    for (let i = 0; i < 5; i++) { const a = i / 5 * TAU + .4, l = .5 + .07 * (i * 3 % 5); m.surface(4, 22, (t, k) => { const w = .1 * (1 - k) ** .7 * (1 + .3 * sin(k * 19 + i * 2)), x = .24 - k * l; return [x, sin(a) * .07 * (1 - k * .3) + (t - .5) * w + .014 * sin(k * 12 + i), cos(a) * .06 + .02 * cos(t * 9 + k * 16), t, lerp(.768, .892, k), (.24 - x) * 1.5, 0] }) }
    return m
  },
  // 触手只存截面，弯曲由着色器算：flex.x 是沿触手的位置，flex.y 是第几条
  kraken: () => {
    const m = new Mesh()
    for (let i = 0; i < 8; i++) m.surface(34, 10, (u, v) => { const a = v * TAU, r = .078 * (1 - u) ** .8 + .004, c = cos(a); return [0, sin(a) * r, c * r * .85, u, lerp(.006, .54, 1 - abs(v * 2 - 1)), u, i + 1] }, true)
    // 吸盘
    for (let i = 0; i < 8; i++) for (let j = 1; j < 13; j++) for (const s of [-1, 1]) { const u = j / 15, r = .078 * (1 - u) ** .8 + .004; m.surface(3, 7, (p, v) => { const a = v * TAU, q = sin(p * PI / 2) * r * .42; return [cos(a) * q, s * r * .74 + sin(a) * q * .7, r * .45 + (1 - p) * r * .3, .5, .66, u, i + 1] }, true) }
    m.surface(24, 26, (u, v) => { const a = u * PI, b = v * TAU, w = .2 * (1 - .3 * cos(a) + .06 * cos(a * 2)), k = 1 + .035 * max(0, sin(b * 9)) * sin(a); return [cos(a) * .29 - .09, sin(a) * sin(b) * w * k, (sin(a) * cos(b) * .16 * (1 - .25 * cos(a)) + .07) * k, u, lerp(.006, .54, 1 - abs(v * 2 - 1)), 0, 0] }, true)
    m.eye(.1, .108, .155, .04, 1.2, .7)
    // 压低的眼皮，还有背上一排刺
    for (const s of [-1, 1]) m.surface(7, 12, (u, v) => { const a = u * PI * .5, b = v * TAU, r = .05, x = -cos(a) * .72 + sin(a) * cos(b) * .5, y = sin(a) * sin(b), z = cos(a) * .62 + sin(a) * cos(b) * .62; return [.094 + x * r, s * .104 + y * r * 1.05 + s * x * -.012, .163 + z * r, .1, .06, 0, 0] }, true)
    for (let i = 0; i < 6; i++) for (const s of i ? [-1, 1] : [0]) m.tube([0, 1, 2].map(k => [-.02 - i * .055 - k * .025, s * (.05 + i * .008) * (1 + k * .15), .2 + .03 * sin(i * .7) + k * .022]), t => .016 * (1 - t * .95), 6, t => [.95, .5], () => [0, 0])
    return m
  },
  // —— 炮 —— 炮管沿 x；画的时候颜色按 u 走
  ...Object.fromEntries([0, 1, 2, 3, 4, 5, 6].map(i => ['gun' + i, () => {
    const m = new Mesh(), r = [.105, .12, .13, .095, .15, .1, .13][i], len = [.62, .66, .7, .72, .7, .78, .84][i], ys = [[0], [0], [0], [-.11, .11], [0], [-.19, 0, .19], [-.2, 0, .2]][i]
    const lathe = (pts, y = 0, z = 0, s = 1, n = 18, tv = .2) => { const T = pts.length - 1; m.surface(T, n, (t, v) => { const [x, q] = pts[Math.round(t * T)], a = v * TAU; return [x, y + cos(a) * q * s, z + sin(a) * q * s, x / len * .8 + .15, tv] }, true) }
    for (const y of ys) { const k = y || ys.length === 1 ? 1 : 1.12, L = len * (y || ys.length === 1 ? 1 : 1.12); lathe([[-.16, .001], [-.155, r * .7], [-.1, r * 1.2], [.02, r * 1.28], [.03, r * 1.28], [.05, r * 1.02], [L * .35, r * .95], [L * .36, r * 1.12], [L * .42, r * 1.12], [L * .43, r * .92], [L * .78, r * .84], [L * .8, r * 1.02], [L * .9, r * 1.26], [L, r * 1.3], [L + .012, r * 1.1], [L, r * .86], [L * .8, r * .7], [L * .8, .001]], y, .12, k) }
    if (i > 1) for (const s of [-1, 1]) m.fin(t => [.06 - t * .2, s * (max(...ys) + r), .1], t => [-.05 - t * .24, s * (max(...ys) + r + .12 + i * .012), .13], 0, 'fin', 6, 3)
    if (i > 3) m.fin(t => [.1 - t * .24, 0, .12 + r], t => [-.02 - t * .28, 0, .14 + r + .13], 0, 'fin', 6, 3)
    if (i === 6) for (const y of [-.1, .1]) m.ball([.12, y, .27], .045, [.98, .84])
    return m
  }])),
  base: () => {
    const m = new Mesh(), n = 40, pts = [[0, .4, .0], [.1, .43, .04], [.2, .42, .1], [.3, .36, .13], [.4, .35, .11], [.6, .28, .13], [.8, .16, .17], [1, .001, .18]]
    m.surface(pts.length - 1, n, (t, v) => { const [u, r, z] = pts[Math.round(t * (pts.length - 1))], a = v * TAU, k = r * (1 + (u < .35 ? .05 * cos(v * TAU * 12) : 0)); return [cos(a) * k, sin(a) * k, z, u, .3] }, true); return m
  },
  bullet: () => { const m = new Mesh(); m.surface(10, 10, (u, v) => { const a = u * PI, b = v * TAU; return [cos(a) * .5 * (cos(a) < 0 ? 1.7 : 1), sin(a) * cos(b) * .34, sin(a) * sin(b) * .34, u, .2] }, true); return m },
  coin: () => { const m = new Mesh(); m.surface(5, 24, (t, v) => { const [r, z] = [[.001, .05], [.36, .05], [.4, .09], [.5, .09], [.5, -.09], [.001, -.09]][Math.round(t * 5)], a = v * TAU; return [cos(a) * r, sin(a) * r, z, .5 + cos(a) * r, .5 + sin(a) * r] }, true); return m },
  // —— 海底的景 —— z 向上长，从上往下看，摆放时会往外倾一点
  rock: () => { const m = new Mesh(); m.surface(18, 24, (u, v) => { const a = u * PI, b = v * TAU, x = sin(a) * cos(b), y = sin(a) * sin(b), z = cos(a), q = .42 + .07 * sin(x * 5 + y * 3) + .05 * sin(y * 8 + z * 5 + 1) + .035 * sin(x * 13 - z * 9 + 2) + .02 * sin(y * 23 + x * 19); return [x * q * 1.15, y * q, z * q * .7, .5, .2] }, true); return m },
  brain: () => { const m = new Mesh(); m.surface(40, 60, (u, v) => { const a = u * PI * .55, b = v * TAU, x = sin(a) * cos(b), y = sin(a) * sin(b), g = sin(x * 17 + 3 * sin(y * 9)) * cos(y * 15 + 3 * sin(x * 8)), q = .42 + .022 * g; return [x * q, y * q, cos(a) * q * .8, .5 + g * .3, .2] }, true); return m },
  stag: () => { const m = new Mesh(), r = rnd(31); const grow = (p, d, l, w, n) => { const pts = [p]; let q = p, e = d; for (let i = 0; i < 3; i++) { e = [e[0] + (r() - .5) * .35, e[1] + (r() - .5) * .35, e[2] + .06]; const k = hypot(...e); e = e.map(v => v / k); q = [q[0] + e[0] * l / 3, q[1] + e[1] * l / 3, q[2] + e[2] * l / 3]; pts.push(q) } m.tube(pts, t => w * (1 - t * .35), 6, t => [n > 0 ? .4 : .4 + t * .55, .2]); if (n <= 0) m.ball(q, w * .66, [.95, .2]); else for (let i = 0; i < 3; i++) { const a = r() * TAU; grow(q, [e[0] + cos(a) * .85, e[1] + sin(a) * .85, e[2] * .8 + .1], l * .72, w * .66, n - 1) } }; for (let i = 0; i < 5; i++) { const a = i / 5 * TAU + .3; grow([cos(a) * .05, sin(a) * .05, 0], [cos(a) * .9, sin(a) * .9, .7], .2, .036, 2) } return m },
  tubes: () => { const m = new Mesh(), r = rnd(9); for (let i = 0; i < 8; i++) { const a = i * 2.4, d = i ? .1 + i * .024 : 0, h = .5 - i * .035, w = .062 + r() * .024, x = cos(a) * d, y = sin(a) * d, o = [[0, .7], [.2, .85], [.6, .95], [.95, 1.1], [1, 1.05], [.96, .8], [.6, .7]]; m.surface(6, 14, (t, v) => { const [z, q] = o[Math.round(t * 6)], b = v * TAU; return [x * (1 + z * .8) + cos(b) * w * q, y * (1 + z * .8) + sin(b) * w * q, z * h, t > .8 ? .05 : .3 + z * .5, .2] }, true) } return m },
  table: () => { const m = new Mesh(); for (let i = 0; i < 4; i++) { const R0 = .46 - i * .075, x = [0, .1, -.12, .04][i], y = [0, -.08, .06, .1][i], z = .1 + i * .11; m.surface(9, 48, (u, v) => { const a = v * TAU, r = R0 * u * (1 + .07 * sin(a * 5 + i * 2) + .035 * sin(a * 13)); return [x + cos(a) * r, y + sin(a) * r, z + .05 * u * u + .012 * sin(a * 24) * u, .25 + u * .7, .2] }, true); m.tube([[x, y, z - .12], [x, y, z]], () => .05, 7, () => [.2, .2]) } return m },
  anem: () => { const m = new Mesh(), r = rnd(3); for (let i = 0; i < 64; i++) { const a = i * 2.39996, d = Math.sqrt(i / 64) * .22, h = .2 + r() * .08, o = .25 + d * 2.2, x = cos(a), y = sin(a); m.tube([0, 1, 2, 3, 4].map(k => { const t = k / 4; return [x * (d + o * t * t * .55), y * (d + o * t * t * .55), .06 + h * (t - t * t * .35)] }), t => .02 * (1 - t * .25), 6, t => [.2 + t * .5, .2]); const t = 1; m.ball([x * (d + o * .55), y * (d + o * .55), .06 + h * .65], .027, [.98, .2]) } m.surface(6, 16, (u, v) => { const a = u * PI * .5, b = v * TAU; return [sin(a) * cos(b) * .27, sin(a) * sin(b) * .27, cos(a) * .12, .15, .2] }, true); return m },
  grass: () => { const m = new Mesh(), r = rnd(17); for (let i = 0; i < 26; i++) { const a = r() * TAU, d = r() * .14, h = .4 + r() * .5, l = r() * TAU, x = cos(a) * d, y = sin(a) * d; m.surface(9, 2, (t, v) => { const w = .026 * sin(PI * (t * .88 + .1)), s = (v - .5) * 2, bx = x + cos(l) * h * .55 * t * t, by = y + sin(l) * h * .55 * t * t + .02 * sin(t * 9 + i); return [bx - sin(l) * w * s, by + cos(l) * w * s, h * t * .8, .15 + t * .8, .2] }) } return m },
  star: () => { const m = new Mesh(); m.surface(8, 60, (u, v) => { const a = v * TAU, c = abs(((v * 5) % 1) - .5) * 2, r = u * (.17 + .33 * c ** 1.7); return [cos(a) * r, sin(a) * r, .07 * (1 - u * u) + .008 * sin(u * 26) * c, .4 + .5 * u, .2] }, true); return m },
  shell: () => { const m = new Mesh(); m.surface(8, 44, (u, v) => { const a = (v - .5) * 2.7, r = u * (.45 + .02 * cos(v * TAU * 11)); return [cos(a) * r - .2, sin(a) * r, .16 * sin(u * 2.6) + .014 * cos(v * TAU * 11) * u, .3 + .6 * u + .1 * cos(v * TAU * 11), .2] }); return m },
}
export const meshes = () => Object.fromEntries(Object.entries(BUILD).map(([k, f]) => [k, f()]))

// —— 贴图 —— 身体区：横着从头到尾，竖着从背到肚子
const BH = 143
export const LAYERS = ['white', 'sardine', 'clown', 'tang', 'angel', 'puffer', 'lion', 'jelly', 'turtle', 'angler', 'sword', 'manta', 'shark', 'bomb', 'eel', 'frost', 'kraken', 'gun0', 'gun1', 'gun2', 'gun3', 'gun4', 'gun5', 'gun6', 'coin']
export function paint(make) {
  const out = []
  for (const id of LAYERS) {
    const c = make(256, 256), g = c.getContext('2d'), r = rnd(id.length * 971 + id.charCodeAt(0) * 13 + 5)
    const rect = (x, y, w, h, col) => { g.fillStyle = col; g.fillRect(x, y, w, h) }
    const down = (y0, y1, stops) => { const q = g.createLinearGradient(0, y0, 0, y1); stops.forEach(([t, k]) => q.addColorStop(t, k)); g.fillStyle = q; g.fillRect(0, y0, 256, y1 - y0) }
    const along = (y0, y1, stops) => { const q = g.createLinearGradient(0, 0, 256, 0); stops.forEach(([t, k]) => q.addColorStop(t, k)); g.fillStyle = q; g.fillRect(0, y0, 256, y1 - y0) }
    const dot = (x, y, a, b, col) => { g.fillStyle = col; g.beginPath(); g.ellipse(x, y, a, b, 0, 0, TAU); g.fill() }
    const band = (pts, w, col) => { g.strokeStyle = col; g.lineWidth = w; g.lineJoin = 'round'; g.beginPath(); pts.forEach(([x, y], i) => i ? g.lineTo(x, y) : g.moveTo(x, y)); g.stroke() }
    const scales = (col, s = 9, from = 60) => { g.strokeStyle = col; g.lineWidth = 1; for (let y = 4, i = 0; y < BH; y += s * .8, i++) for (let x = from + (i % 2) * s / 2; x < 246; x += s) { g.beginPath(); g.arc(x, y, s * .55, -1.2, 1.2); g.stroke() } }
    const fins = (a, b, line) => { down(146, 192, [[0, a], [1, b]]); g.strokeStyle = line; g.lineWidth = 1.4; for (let x = 4; x < 256; x += 13) { g.beginPath(); g.moveTo(x, 146); g.lineTo(x, 192); g.stroke() } }
    const tail = (a, b, line) => { down(193, 236, [[0, a], [1, b]]); g.strokeStyle = line; g.lineWidth = 1.4; for (let x = 4; x < 256; x += 13) { g.beginPath(); g.moveTo(x, 193); g.lineTo(x, 236); g.stroke() } }
    const eye = (iris, white = '#f6f7f2', pupil = .3) => { rect(0, 237, 256, 19, white); rect(0, 237, 256 * (pupil + .17), 19, iris); rect(0, 237, 256 * pupil, 19, '#07090d') }
    const gill = (x, col) => { g.strokeStyle = col; g.lineWidth = 2.5; g.beginPath(); g.ellipse(x - 14, 74, 15, 34, 0, -1.2, 1.2); g.stroke() }
    const mouth = (col = '#0006', y = 92, w = 13) => { g.strokeStyle = col; g.lineWidth = 3; g.beginPath(); g.moveTo(0, y); g.quadraticCurveTo(w * .6, y + 2, w, y + 9); g.stroke() }
    rect(0, 0, 256, 256, '#fff')
    const P = {
      white() { along(0, 256, [[0, '#565656'], [.5, '#c4c4c4'], [1, '#ffffff']]) },
      sardine() { down(0, BH, [[0, '#1d4f7c'], [.28, '#3f86b8'], [.45, '#b9d8e8'], [.7, '#eef7fb'], [1, '#ffffff']]); scales('#ffffff55', 10); for (let i = 0; i < 7; i++) dot(75 + i * 22, 47, 4, 4, '#17364f'); gill(56, '#2d5d7d88'); mouth(); fins('#8fb7cc', '#d8ecf5', '#5b8aa455'); tail('#5c8fb0', '#c6deea', '#3b6a8a66'); eye('#d9e4e8') },
      clown() { down(0, BH, [[0, '#f0560f'], [.5, '#ff8420'], [1, '#ffb457']]); for (const [x, w, b] of [[66, 28, 6], [142, 32, 14], [214, 20, 3]]) { const p = [[x, -4], [x + b, 60], [x - 2, BH + 4]]; band(p, w + 9, '#1a1012'); band(p, w, '#fffaf0') } mouth('#7a2a0888'); fins('#ff7a1c', '#ffa03c', '#c4480d55'); rect(0, 184, 256, 9, '#1a1012'); tail('#ff7a1c', '#ffa53f', '#c4480d55'); rect(0, 226, 256, 10, '#1a1012'); eye('#ff9a3c') },
      tang() { down(0, BH, [[0, '#1550e0'], [.55, '#2f7dff'], [1, '#5aa4ff']]); g.fillStyle = '#0b1236'; g.beginPath(); g.moveTo(52, 26); g.bezierCurveTo(100, 0, 190, 6, 256, 40); g.lineTo(256, 92); g.bezierCurveTo(215, 98, 185, 92, 150, 70); g.bezierCurveTo(110, 92, 70, 70, 52, 26); g.fill(); dot(128, 47, 34, 13, '#2f7dff'); scales('#ffffff18', 8); mouth('#0b123688'); fins('#1746c4', '#0b1236', '#0006'); tail('#ffd21f', '#ffe24d', '#e09a0066'); rect(0, 193, 256, 5, '#0b1236'); eye('#3a2d16') },
      angel() { down(0, BH, [[0, '#ffc52b'], [.5, '#fff0a6'], [1, '#fffbe6']]); for (const [x, w] of [[42, 14], [104, 20], [168, 20], [230, 14]]) band([[x, -4], [x + 7, 70], [x, BH + 4]], w, '#22222e'); mouth(); scales('#c7861a2e', 9); fins('#ffd347', '#fff6c6', '#b97a1055'); tail('#ffd347', '#fff3b0', '#b97a1055'); eye('#ff7b2e') },
      puffer() { down(0, BH, [[0, '#c98a1d'], [.4, '#f2c13f'], [.62, '#fff2c4'], [1, '#ffffff']]); for (let i = 0; i < 74; i++) dot(20 + r() * 230, r() ** 1.5 * 86, 3 + r() * 6, 3 + r() * 5, '#6d4413cc'); dot(12, 88, 11, 8, '#e88f86'); band([[0, 88], [12, 89]], 3, '#8a3d36'); fins('#f0b838', '#ffe192', '#a7721a66'); tail('#f0b838', '#ffe192', '#a7721a66'); eye('#34c3c9') },
      lion() { down(0, BH, [[0, '#a5231c'], [1, '#e7805a']]); for (let i = 0; i < 17; i++) { const x = 8 + i * 15.5; band([[x, -4], [x + 5 * sin(i * 2), 70], [x + 3, BH + 4]], i % 3 ? 3.5 : 7, '#fff1de') } mouth('#4a0d0a99'); rect(0, 144, 256, 50, '#b42a1f'); for (let y = 149; y < 193; y += 10) rect(0, y, 256, 4.5, '#ffe9d2'); tail('#d6553d', '#ffd9bd', '#8a1d1788'); eye('#f2a93b') },
      jelly() { along(0, BH, [[0, '#e6d4ff'], [.35, '#b58cff'], [.75, '#ff9be6'], [1, '#ffffff']]); for (let i = 0; i < 4; i++) { const y = 18 + i * 36; g.strokeStyle = '#ff5fc8'; g.lineWidth = 7; g.beginPath(); g.ellipse(78, y, 28, 11, 0, 0, TAU); g.stroke() } g.strokeStyle = '#ffffff66'; g.lineWidth = 1.5; for (let i = 0; i < 24; i++) { g.beginPath(); g.moveTo(110, i * 6); g.lineTo(256, i * 6); g.stroke() } fins('#ffc6f3', '#b893ff', '#ffffff88'); tail('#ff62c0', '#e9a5ff', '#ffe3fb99') },
      turtle() {
        rect(0, 0, 256, BH, '#4d3a1c'); const cell = (x, y, a, b, i) => { const q = g.createRadialGradient(x, y, 1, x, y, max(a, b)); q.addColorStop(0, '#d9b24e'); q.addColorStop(.55, ['#8c7a2e', '#7d8a35', '#94702a'][i % 3]); q.addColorStop(1, '#4f5a24'); g.fillStyle = q; g.beginPath(); for (let k = 0; k < 6; k++) { const t = k / 6 * TAU; g.lineTo(x + cos(t) * a, y + sin(t) * b) } g.fill(); g.strokeStyle = '#f1dc9a55'; g.lineWidth = 1.5; g.stroke() }
        for (let i = 0; i < 5; i++) cell(32 + i * 48, 0, 27, 17, i); for (let i = 0; i < 6; i++) cell(10 + i * 48, 33, 28, 18, i + 1); for (let i = 0; i < 12; i++) { rect(i * 22 + 1, 55, 19, 15, i % 2 ? '#a08a3c' : '#8a7a33') } rect(0, 73, 256, 70, '#efdc9f')
        rect(0, 144, 256, 50, '#6f8f45'); for (let i = 0; i < 120; i++) { const x = r() * 256, y = 146 + r() * 46; dot(x, y, 6 + r() * 4, 3 + r() * 2, i % 3 ? '#4a6a30' : '#c5d488') } eye('#6d4a1c', '#26331a')
      },
      angler() { down(0, BH, [[0, '#2a1f45'], [.5, '#4b3a78'], [1, '#7c63a3']]); for (let i = 0; i < 90; i++) dot(r() * 256, r() * BH, 2 + r() * 5, 2 + r() * 4, r() < .5 ? '#1c1433aa' : '#8f76bd66'); g.fillStyle = '#0a0410'; g.beginPath(); g.moveTo(0, 44); g.quadraticCurveTo(46, 46, 66, 74); g.quadraticCurveTo(40, 98, 0, 100); g.fill(); g.fillStyle = '#7d1f4a'; g.beginPath(); g.moveTo(0, 72); g.quadraticCurveTo(30, 72, 44, 82); g.quadraticCurveTo(26, 94, 0, 95); g.fill(); band([[0, 43], [40, 48], [68, 74]], 6, '#b491cf'); band([[0, 101], [38, 96], [68, 74]], 6, '#b491cf'); fins('#3c2d63', '#9a7fc9', '#1c143388'); tail('#3c2d63', '#9a7fc9', '#1c143388'); rect(0, 193, 40, 43, '#fdf3cf'); rect(216, 193, 40, 43, '#fff7a8'); eye('#7dffe9', '#d9fff8', .2) },
      sword() { down(0, BH, [[0, '#182c6b'], [.38, '#2b54b5'], [.52, '#a9c8ee'], [1, '#ffffff']]); g.globalAlpha = .4; for (let i = 0; i < 13; i++) band([[50 + i * 15, 0], [46 + i * 15, 72]], 4, '#8fc1ff'); g.globalAlpha = 1; gill(48, '#0e1c4a99'); band([[0, 84], [26, 88]], 2.5, '#0e1c4a99'); fins('#1f3f96', '#5f97f2', '#0e1c4a77'); for (let i = 0; i < 50; i++) dot(r() * 256, 150 + r() * 40, 2.4, 2.4, '#0e1c4aaa'); tail('#1c3888', '#3c69c7', '#0e1c4a77'); eye('#d7e4f7', '#d7e4f7', .5) },
      manta() { down(0, 74, [[0, '#17273f'], [1, '#2a4a6e']]); rect(0, 72, 256, 72, '#eef4f7'); for (const s of [0]) { g.fillStyle = '#dfeaf2'; g.beginPath(); g.moveTo(58, 12); g.bezierCurveTo(95, 12, 98, 40, 92, 60); g.bezierCurveTo(78, 44, 66, 40, 58, 12); g.fill() } for (let i = 0; i < 26; i++) dot(80 + r() * 160, r() * 66, 1.5 + r() * 3, 1.5 + r() * 2, '#9fc3dd77'); fins('#1b2f4c', '#35587e', '#0003'); eye('#1a1a1a', '#dfe8ee') },
      shark() { down(0, BH, [[0, '#22394d'], [.3, '#40607a'], [.44, '#6d8ea6'], [.53, '#dbe7ee'], [.66, '#ffffff'], [1, '#ffffff']]); for (let i = 0; i < 5; i++) band([[70 + i * 8, 34], [66 + i * 8, 74]], 3, '#101d2acc'); for (let i = 0; i < 60; i++) dot(r() * 256, r() * 60, 1 + r() * 2, 1, '#3b4f6055'); for (const [x, y, l] of [[120, 14, 26], [128, 24, 20], [170, 40, 16]]) band([[x, y], [x + l, y + 7]], 2.5, '#a9c0cf'); fins('#36536b', '#5f8098', '#0002'); down(178, 193, [[0, '#5f809800'], [.5, '#14222f'], [1, '#14222f']]); tail('#36536b', '#4c6b82', '#0002'); eye('#e8d26a', '#e8d26a', .42) },
      bomb() { down(0, BH, [[0, '#3a0d12'], [.4, '#b01c1c'], [.7, '#f04a26'], [1, '#ff9b3d']]); for (let i = 0; i < 9; i++) { g.save(); g.translate(i * 32, 66); g.transform(1, 0, -.6, 1, 0, 0); rect(0, 0, 16, 15, '#ffd02e'); rect(16, 0, 16, 15, '#1c1214'); g.restore() } band([[0, 92], [9, 88], [18, 95]], 4, '#2a0709'); fins('#7a1518', '#e2432a', '#2a070977'); tail('#c8a24a', '#6f5522', '#0003'); eye('#ffcf2b', '#fff3cf', .22) },
      eel() { down(0, BH, [[0, '#123a5c'], [.45, '#1f7fa8'], [1, '#c8fbff']]); g.shadowColor = '#fff27a'; g.shadowBlur = 8; for (let k = 0; k < 2; k++) { const p = []; for (let x = 18; x <= 256; x += 9) p.push([x, 50 + k * 26 + (x / 9 % 2 ? 9 : -9)]); band(p, 5, '#ffe94a') } g.shadowBlur = 0; mouth('#04202fbb', 88, 9); fins('#ffe94a', '#fff7b8', '#c9971055'); eye('#fff36b', '#fff36b', .3) },
      frost() { down(0, BH, [[0, '#4fb6ff'], [.5, '#b9ecff'], [1, '#ffffff']]); g.globalAlpha = .75; for (let i = 0; i < 24; i++) { const x = r() * 256, y = r() * BH, l = 16 + r() * 34, a = r() * TAU; g.fillStyle = ['#ffffff', '#8fdcff', '#5ab9f5'][i % 3]; g.beginPath(); g.moveTo(x, y); g.lineTo(x + cos(a) * l, y + sin(a) * l); g.lineTo(x + cos(a + .8) * l * .7, y + sin(a + .8) * l * .7); g.fill() } g.globalAlpha = 1; mouth('#1f6fa8aa'); fins('#7fd4ff', '#ffffff', '#ffffff99'); tail('#7fd4ff', '#ffffff', '#ffffffaa'); eye('#2a7fe0') },
      kraken() { along(0, BH, [[0, '#4a0f35'], [.35, '#8a1640'], [.75, '#d63b4a'], [1, '#ff9a5e']]); g.globalAlpha = .5; for (let i = 0; i < 130; i++) dot(r() * 256, r() * 100, 2 + r() * 8, 2 + r() * 5, r() < .6 ? '#2c0826' : '#e2566a'); g.globalAlpha = 1; rect(0, 112, 256, 31, '#ffc9b5'); rect(0, 144, 256, 50, '#ffd9c7'); eye('#ffb312', '#ffe14a', .15) },
    }
    if (id === 'coin') {
      const q = g.createRadialGradient(128, 128, 20, 128, 128, 128); q.addColorStop(0, '#ffe58a'); q.addColorStop(.72, '#ffc02e'); q.addColorStop(.8, '#c97a08'); q.addColorStop(.84, '#ffdf7d'); q.addColorStop(1, '#f0a01c'); g.fillStyle = q; g.fillRect(0, 0, 256, 256)
      for (const [o, col] of [[4, '#a85f04'], [0, '#fff3b8']]) { g.fillStyle = col; g.beginPath(); g.ellipse(114 + o, 128 + o, 48, 30, 0, 0, TAU); g.fill(); g.beginPath(); g.moveTo(150 + o, 128 + o); g.lineTo(196 + o, 98 + o); g.lineTo(184 + o, 128 + o); g.lineTo(196 + o, 158 + o); g.fill() } dot(88, 120, 6, 6, '#a85f04')
    } else if (P[id]) P[id]()
    else {
      const [a, b, c2, f] = [['#7fd3ff', '#2f8fd6', '#ffffff', '#fff'], ['#ffd9c2', '#f58f74', '#fff6ec', '#fff'], ['#ff8aa3', '#d93a5e', '#ffe08a', '#ff9fb2'], ['#9ee6d2', '#1f9e8c', '#ffd35a', '#5fe0c4'], ['#8df0a1', '#1c9a55', '#ffe28a', '#7bffb0'], ['#c3a2ff', '#6a3fd6', '#ffd25e', '#b18bff'], ['#ffe07a', '#e59a12', '#7ff4ff', '#4fd8ff']][+id[3]]
      along(0, 146, [[0, b], [.15, a], [.32, b], [.6, a], [.84, b], [1, a]]); rect(38, 0, 12, 146, c2); rect(110, 0, 16, 146, c2); rect(200, 0, 14, 146, c2); rect(232, 0, 9, 146, c2); fins(b, f, '#fff6'); rect(0, 193, 256, 43, '#dffcff')
    }
    out.push(c)
  }
  return out
}
