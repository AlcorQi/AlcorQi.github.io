// 画笔：各层共用的小工具
export let c
export const use = ctx => { c = ctx }
export const TAU = Math.PI * 2
export const hash = n => { const s = Math.sin(n * 127.1 + 11.7) * 43758.5453; return s - Math.floor(s) }
export const mix = (a, b, t) => a + (b - a) * t
export const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v))
export const ease = t => t * t * (3 - 2 * t)
export const rect = (x, y, w, h, fill) => { c.fillStyle = fill; c.fillRect(x, y, w, h) }
export const line = (points, width, stroke, cap = 'round') => {
  c.beginPath(); points.forEach(([x, y], i) => i ? c.lineTo(x, y) : c.moveTo(x, y))
  c.lineWidth = width; c.strokeStyle = stroke; c.lineCap = cap; c.lineJoin = 'round'; c.stroke()
}
export const oval = (x, y, rx, ry, fill, tilt = 0) => { c.beginPath(); c.ellipse(x, y, Math.abs(rx), Math.abs(ry), tilt, 0, TAU); c.fillStyle = fill; c.fill() }
export const shape = (points, fill) => { c.beginPath(); points.forEach(([x, y], i) => i ? c.lineTo(x, y) : c.moveTo(x, y)); c.closePath(); c.fillStyle = fill; c.fill() }
export const write = (text, x, y, size, fill, font = 'KaiTi, STKaiti, serif') => { c.font = `${size}px ${font}`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = fill; c.fillText(text, x, y) }
