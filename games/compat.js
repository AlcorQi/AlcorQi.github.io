// 给旧一点的手机浏览器补功能。必须在游戏脚本之前同步加载；新浏览器里什么也不做。
// site/games/compat.js 和 Demo game/compat.js 内容相同，改的时候两处一起改。
(function () {
  function add(proto, name, fn) { if (!proto[name]) Object.defineProperty(proto, name, { value: fn, writable: true, configurable: true }) }
  function at(i) { i = Math.trunc(i) || 0; return this[i < 0 ? this.length + i : i] }
  add(Array.prototype, 'at', at); add(String.prototype, 'at', at)
  add(Array.prototype, 'findLast', function (f, self) { for (var i = this.length - 1; i >= 0; i--) if (f.call(self, this[i], i, this)) return this[i] })
  add(Object, 'hasOwn', function (o, k) { return Object.prototype.hasOwnProperty.call(o, k) })

  // 画圆角
  if (window.CanvasRenderingContext2D) add(CanvasRenderingContext2D.prototype, 'roundRect', function (x, y, w, h, r) {
    if (Array.isArray(r)) r = r[0]
    if (w < 0) { x += w; w = -w } if (h < 0) { y += h; h = -h }
    r = Math.max(0, Math.min(r || 0, w / 2, h / 2))
    this.moveTo(x + r, y); this.arcTo(x + w, y, x + w, y + h, r); this.arcTo(x + w, y + h, x, y + h, r); this.arcTo(x, y + h, x, y, r); this.arcTo(x, y, x + w, y, r); this.closePath()
  })

  // 弹窗
  if (!window.HTMLDialogElement || !HTMLDialogElement.prototype.showModal) {
    var css = document.createElement('style'), back = document.createElement('div'), proto = (window.HTMLDialogElement || HTMLUnknownElement).prototype
    css.textContent = 'dialog{display:block;position:fixed;top:0;right:0;bottom:0;left:0;margin:auto;z-index:9999;height:-webkit-fit-content;height:fit-content;box-sizing:border-box;overflow:auto;background:#fff;color:#000}dialog:not([open]){display:none!important}'
    document.head.insertBefore(css, document.head.firstChild)
    back.style.cssText = 'position:fixed;top:0;right:0;bottom:0;left:0;z-index:9998;background:rgba(6,24,34,.62)'
    if (!('open' in proto)) Object.defineProperty(proto, 'open', { configurable: true, get: function () { return this.hasAttribute('open') }, set: function (v) { v ? this.setAttribute('open', '') : this.removeAttribute('open') } })
    proto.show = function () { this.setAttribute('open', '') }
    proto.showModal = function () { this.setAttribute('open', ''); this.parentNode.insertBefore(back, this) }
    proto.close = function () { if (!this.hasAttribute('open')) return; this.removeAttribute('open'); if (back.parentNode) back.parentNode.removeChild(back); var me = this; setTimeout(function () { me.dispatchEvent(new Event('close')) }) }
  }
})()
