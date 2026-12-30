import { c, TAU, rect, line, oval, shape } from './brush.js'

// —— 孩子 ——
export function limb(x0, y0, x1, y1, width, color, bend = 0) {
  line([[x0, y0], [(x0 + x1) / 2 + bend, (y0 + y1) / 2], [x1, y1]], width, color)
}
export function child(f, t, lift) {
  const k = f.kid, speed = Math.abs(k.vx), run = speed > 130, ph = k.stride * (run ? .115 : .155)
  c.save(); c.translate(lift ? lift.x : k.x, lift ? lift.y : k.y); c.scale(k.dir, 1)
  const skin = '#c9a789', coat = '#5b83a8', dark = '#3f6286', pants = '#33353c', shoe = '#1a1a1c', hair = '#17130f'
  const air = !k.ground && !k.climb, moving = speed > 8 && k.ground
  const reach = moving ? (run ? 11 : 7) : 0
  let hip = -17, chest = -30, lean = run && moving ? 5 : k.drag ? 4 : 0, head = [lean + 1, -38], bob = moving ? Math.abs(Math.sin(ph)) * (run ? 2.4 : 1.2) : Math.sin(t * 1.8) * .5
  if (k.low) { hip = -9; chest = -15; lean = 7; head = [11, -19]; bob *= .4 }
  if (k.slide) { hip = -6; chest = -13; lean = -8; head = [-12, -20] }
  if (lift) { bob = 0; lean = 0 }
  hip -= bob; chest -= bob
  const feet = [0, Math.PI].map(o => {
    if (lift) return [Math.sin(t * 9 + o) * 6, 3]
    if (k.slide) return [15 + (o ? 0 : -6), -2]
    if (k.climb) return [-3 + (o ? 4 : 0), -2 - (o ? 7 : 0)]
    if (air) return k.vy < 0 ? [o ? 7 : -7, o ? -7 : -1] : [o ? 5 : -5, o ? -2 : -5]
    return moving ? [Math.sin(ph + o) * reach + (k.low ? 0 : 0), -Math.max(0, Math.cos(ph + o)) * (run ? 8 : 4)] : [o ? 4 : -4, 0]
  })
  const arm = i => {
    if (lift) return [i ? 8 : -8, chest - 6]
    if (k.climb) return [13, chest - 14 + i * 3]
    if (k.float) return [i ? 7 : 4, chest - 17]
    if (k.hand && !i) return [lean + 11, chest - 28]
    if (k.push) return [15, chest - 1 + i * 3]
    if (k.drag) return [17, chest + 5]
    if (air) return [i ? 13 : -11, chest - 3]
    if (k.low) return [lean + 6 - i * 5, -2 - (moving ? Math.max(0, Math.sin(ph + i * 3)) * 3 : 0)]
    return moving ? [lean - Math.sin(ph + i * Math.PI) * reach * .9, chest + (run ? 8 : 12)] : [i ? 6 : -5, hip + 1]
  }
  const a1 = arm(1), a0 = arm(0)
  limb(lean, chest + 2, a1[0], a1[1], 4.4, dark, -2); oval(a1[0], a1[1], 2.3, 2.3, skin)
  limb(0, hip, feet[1][0], feet[1][1] - 3, 5.4, '#26282e', 2); oval(feet[1][0] + 2, feet[1][1] - 2, 4.8, 2.5, shoe)
  limb(0, hip, feet[0][0], feet[0][1] - 3, 5.6, pants, 2); oval(feet[0][0] + 2, feet[0][1] - 2, 5, 2.6, shoe)
  shape([[lean - 6, chest - 2], [lean + 6, chest - 2], [7, hip + 2], [-7, hip + 2]], coat); line([[lean - 4, chest], [lean + 4, chest]], 6, coat); line([[-6, hip + 1], [6, hip + 1]], 2.4, dark)
  const [hx, hy] = [head[0], head[1] - bob]
  oval(hx, hy, 8.6, 8.8, skin); oval(hx - 6.5, hy + 1.5, 2.2, 2.8, '#b28f72')
  c.beginPath(); c.arc(hx - .6, hy - 1.4, 9.8, Math.PI * .93, Math.PI * 1.97); c.quadraticCurveTo(hx + 5, hy - 3.4, hx - 1, hy - 1.6); c.quadraticCurveTo(hx - 6, hy + 1, hx - 8.6, hy + 4.4); c.closePath(); c.fillStyle = hair; c.fill()
  const blink = t % 4.3 < .12
  if (!blink) oval(hx + 4.6, hy + 1.4, 1.1, 1.7, '#1a1412'); else line([[hx + 3.6, hy + 1.6], [hx + 5.6, hy + 1.6]], 1, '#1a1412')
  if (f.key) { line([[lean - 3, chest - 3], [lean + 2, chest + 7], [lean + 5, chest - 3]], 1.3, '#c23b2e'); rect(lean + .8, chest + 6, 2.6, 6, '#e6c25e') }
  limb(lean, chest + 2, a0[0], a0[1], 4.6, coat, -2); oval(a0[0], a0[1], 2.4, 2.4, skin)
  if (f.umbrella) k.float ? umbrella(5, chest - 16, 1, Math.sin(t * 5) * .06) : umbrella(lean - 7, chest + 12, 0, -.35)
  c.restore()
}
/** 小雨伞：open 为 0 时收着 */
export function umbrella(x, y, open, tilt = 0) {
  c.save(); c.translate(x, y); c.rotate(tilt)
  if (open) {
    line([[0, 4], [0, -30]], 1.8, '#d9cfa6')
    c.beginPath(); c.moveTo(-34, -24); c.bezierCurveTo(-30, -52, 30, -52, 34, -24); for (const u of [23, 11, 0, -11, -23, -34]) c.quadraticCurveTo(u + 6, -30, u, -24); c.closePath(); c.fillStyle = '#d8a62e'; c.fill()
    for (const u of [-11, 11]) line([[u, -25], [u * .5, -44]], 1, '#a87c1b')
    line([[0, -44], [0, -50]], 2, '#a87c1b')
  } else {
    shape([[-3.4, -22], [3.4, -22], [1.2, 8], [-1.2, 8]], '#d8a62e'); line([[0, -22], [0, -30], [4, -32], [5, -28]], 2, '#7b5a2a'); line([[0, 8], [0, 12]], 1.4, '#7b5a2a')
  }
  c.restore()
}

// —— 大人的长手 ——
export function elbow(x0, y0, x1, y1, len, side) {
  const dx = x1 - x0, dy = y1 - y0, d = Math.hypot(dx, dy) || 1, L = Math.max(len, d / 2 + 2), h = Math.sqrt(Math.max(0, L * L - d * d / 4))
  return [(x0 + x1) / 2 - dy / d * h * side, (y0 + y1) / 2 + dx / d * h * side]
}
export function hand(x, y, ang, s = 1, curl = 0) {
  c.save(); c.translate(x, y); c.rotate(ang); c.scale(s, s)
  oval(5, 0, 12, 9, '#a59880')
  for (let i = 0; i < 4; i++) line([[11, -7 + i * 4.6], [25, -10 + i * 6.5 + curl * 3], [36 - curl * 10, -8 + i * 5.6 + curl * 9]], 4.2, '#a59880')
  line([[2, 7], [12, 16], [22, 15 - curl * 4]], 4.4, '#a59880'); c.restore()
}
