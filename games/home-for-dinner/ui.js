import { level, checkpoints, broadcast, STAGE } from './data.js'
import { Floor } from './engine.js'
import { map, checkpoints as spots, Classroom, STAGE as AT } from './floor2.js'
import { map as room, checkpoints as seats, Banquet, STAGE as SEAT, LINES } from './floor3.js'
import { open3, render3, reset3, yaw3 } from './room3.js'
import { checkpoints as nooks, House, STAGE as HOME, LINES as TALK, numeral, roomOf, map as flat } from './floor4.js'
import { open4, render4, reset4 } from './room4.js'
import { checkpoints as places, Home, LINES as WORDS, map as nest } from './floor5.js'
import { open5, render5, reset5 } from './room5.js'
import { draw } from './art.js'
import * as sound from './sound.js'

const $ = id => document.getElementById(id)
const SLOT = 'home-for-dinner-v2'
const read = () => { try { return JSON.parse(localStorage.getItem(SLOT)) ?? {} } catch { return {} } }
const save = more => { Object.assign(mem, more); try { localStorage.setItem(SLOT, JSON.stringify(mem)) } catch { /* 存不了也能玩 */ } }
const mem = read()
const skip = Number(new URLSearchParams(location.search).get('floor')) || 0 // 试玩用：?floor=4 直接放出四楼的按钮
// 每层楼：规则、存档点、镜头右边界、暂停时的一句提醒
const NAMES = ['', '一楼', '二楼', '三楼', '四楼', '顶楼']
const ROOMS = { 3: [open3, render3, reset3], 4: [open4, render4, reset4], 5: [open5, render5, reset5] }
const FLOORS = {
  1: { make: at => new Floor(at), spots: checkpoints, right: 7960, name: '一楼 · 门房', rule: '他看不见你，只听得见。' },
  2: { make: at => new Classroom(at), spots, right: 8860, name: '二楼 · 教室', rule: '她听不见你，只看得见。别和其他人不一样。' },
  3: { make: at => Object.assign(new Banquet(at), { turned: at > 0 }), spots: seats, name: '三楼 · 酒席', rule: '他们只顾吃喝，手边碰到什么抓什么。手里有东西，就不抓你。' },
  4: { make: at => new House(at), spots: nooks, name: '四楼 · 客厅', rule: '他只看亮的地方。电视灭了，他就去关亮着的灯。' },
  5: { make: at => new Home(at), spots: places, name: '顶楼 · 家', rule: '这里没有人追你。东西放回原处，或者直接坐下吃饭。' },
}
if (!FLOORS[mem.storey]) mem.storey = 1
if (!Number.isInteger(mem.at) || !FLOORS[mem.storey].spots[mem.at]) mem.at = 0

const view = $('view'), view3 = $('view3'), panel = $('panel'), calm = matchMedia('(prefers-reduced-motion: reduce)')
export const state = { floor: new Floor(0), mode: 'title', fails: {} }
let clock = 0, lostFor = 0, black = 1, rings = [], shake = 0, beatIn = 0, line = -1, cam = null, back = 0, ending = 0, last = performance.now()
let level2 = false, level3 = false, level4 = false, level5 = false, idle5 = 0 // 眼前是哪一层；level3 指三楼往上的 3D
let quality = 1, pace = 1 / 60
let voiceLeft = 0, radioLeft = 0, called = false

// —— 输入 ——
const keys = new Set(), touch = { x: 0, up: 0, run: false, jump: false, grab: false, down: false }
const KEY = { ArrowLeft: 'left', KeyA: 'left', ArrowRight: 'right', KeyD: 'right', ArrowDown: 'down', KeyS: 'down', ControlLeft: 'down', KeyC: 'down', ArrowUp: 'jump', KeyW: 'jump', Space: 'jump', KeyE: 'grab', KeyJ: 'grab', ShiftLeft: 'run', ShiftRight: 'run' }
const previewTouch = new URLSearchParams(location.search).has('touch')
let touching = previewTouch || matchMedia('(pointer: coarse)').matches
// 三楼是立体的：按键跟着镜头走。镜头转动时，按住的方向不变，松开再按才换。
let hold3 = null
function steer() {
  const f = state.floor, along = (keys.has('right') || keys.has('KeyD') ? 1 : 0) - (keys.has('left') ? 1 : 0) + touch.x, deep = (keys.has('ahead') ? 1 : 0) - (keys.has('behind') ? 1 : 0) + touch.up
  if (f.turning) return { x: 0, z: 0 }
  if (Math.abs(along) < .3 && Math.abs(deep) < .3) hold3 = null; else hold3 ??= (level4 || level5 ? state.floor.kid.x > (level5 ? 10 : -8) : yaw3() < -.6) ? 'side' : 'back'
  const c = v => Math.abs(v) < .3 ? 0 : Math.sign(v)
  if (f.chase && !level4) return { x: c(hold3 === 'back' ? deep || along : along || deep), z: f.kid.z > 8 ? -.5 : f.kid.z < -8 ? .5 : 0 }
  return hold3 === 'side' ? { x: c(along), z: -c(deep) } : { x: c(deep), z: c(along) }
}
const KEY3 = { ArrowUp: 'ahead', KeyW: 'ahead', ArrowDown: 'behind', KeyS: 'behind' }
export const input = () => ({
  x: Math.max(-1, Math.min(1, (keys.has('right') ? 1 : 0) - (keys.has('left') ? 1 : 0) + touch.x)),
  ...(level3 ? steer() : {}),
  run: keys.has('run') || touch.run, down: keys.has('down') || touch.down, jump: keys.has('jump') || touch.jump, grab: keys.has('grab') || touch.grab,
})
function release() {
  resetStick(); keys.clear(); Object.assign(touch, { x: 0, up: 0, run: false, jump: false, grab: false, down: false }); stick = null
  document.querySelectorAll('#touch .on').forEach(b => b.classList.remove('on')); $('stick').firstElementChild.style.transform = ''
}
addEventListener('keydown', e => {
  if (e.ctrlKey && e.code !== 'ControlLeft' || e.metaKey) return
  if (e.code === 'Escape' || e.code === 'KeyP') { state.mode === 'play' ? pause() : state.mode === 'pause' && resume(); return }
  if (state.mode !== 'play' || !KEY[e.code] || level3 && e.code === 'ControlLeft') return // 三楼用 W 往前走，Ctrl+W 会关掉网页
  e.preventDefault(); keys.add(level3 && KEY3[e.code] || KEY[e.code]); setTouch(false)
})
addEventListener('keyup', e => { keys.delete(KEY[e.code]); keys.delete(KEY3[e.code]) })
addEventListener('blur', release)
// 竖屏锁定时旋转整个游戏。浏览器真正横屏后恢复原生坐标。
const portrait = matchMedia('(orientation: portrait)')
function layout() {
  release()
  document.body.classList.toggle('sideways', portrait.matches &&
    (previewTouch || matchMedia('(any-pointer: coarse)').matches))
}
if (portrait.addEventListener) portrait.addEventListener('change', layout)
else portrait.addListener(layout)
screen.orientation?.addEventListener('change', release)
function padPoint(e) {
  const bounds = $('touch').getBoundingClientRect()
  return document.body.classList.contains('sideways')
    ? { x: e.clientY - bounds.top, y: bounds.right - e.clientX }
    : { x: e.clientX - bounds.left, y: e.clientY - bounds.top }
}
function setTouch(v) { touching = v; $('touch').hidden = !(v && state.mode === 'play'); document.body.classList.toggle('touching', v) }
function resetStick() {
  $('stick').style.removeProperty('left')
  $('stick').style.removeProperty('top')
  $('stick').classList.remove('running')
}
let stick = null
layout()
for (const v of [view, view3]) {
v.addEventListener('pointerdown', e => {
  if ((e.pointerType === 'mouse' && !previewTouch) || state.mode !== 'play') return
  setTouch(true)
  const point = padPoint(e)
  if (point.x < $('touch').clientWidth * .55 && !stick) {
    const pad = $('stick'), radius = pad.offsetWidth / 2
    const x = pad.offsetLeft + radius, y = pad.offsetTop + radius
    const anchored = Math.hypot(x - point.x, y - point.y) <= radius
    stick = { id: e.pointerId, x: anchored ? x : point.x, y: anchored ? y : point.y }
    pad.style.left = (stick.x - radius) + 'px'
    pad.style.top = (stick.y - radius) + 'px'
    moveStick(e)
    try { v.setPointerCapture(e.pointerId) } catch { /* 忽略 */ } }
})
v.addEventListener('pointermove', moveStick)
function moveStick(e) {
  if (stick?.id !== e.pointerId) return
  const point = padPoint(e), dx = point.x - stick.x
  if (level3) {
    const dy = point.y - stick.y, d = Math.hypot(dx, dy), m = Math.min(1, 44 / (d || 1))
    touch.x = d < 12 ? 0 : dx / d; touch.up = d < 12 ? 0 : -dy / d; touch.run = d > 46; $('stick').classList.toggle('running', touch.run)
    $('stick').firstElementChild.style.transform = `translate(${dx * m}px,${dy * m}px)`
    return
  }
  touch.x = Math.abs(dx) < 12 ? 0 : Math.sign(dx); touch.run = Math.abs(dx) > 46; $('stick').classList.toggle('running', touch.run)
  $('stick').firstElementChild.style.transform = `translateX(${Math.max(-44, Math.min(44, dx))}px)`
}
for (const type of ['pointerup', 'pointercancel', 'lostpointercapture']) v.addEventListener(type, e => { if (stick?.id === e.pointerId) { stick = null; resetStick(); touch.x = touch.up = 0; touch.run = false; $('stick').firstElementChild.style.transform = '' } })
v.addEventListener('contextmenu', e => e.preventDefault())
}
for (const b of document.querySelectorAll('#touch button')) {
  const k = b.dataset.k
  const set = v => { touch[k] = v; b.classList.toggle('on', v) }
  // 蹲是开关，手机上不用一直按着
  b.addEventListener('pointerdown', e => { e.preventDefault(); if (e.isTrusted) b.setPointerCapture(e.pointerId); set(k === 'down' ? !touch.down : true); if (k === 'jump' && touch.down) { touch.down = false; b.parentNode.querySelector('[data-k=down]').classList.remove('on') } })
  if (k !== 'down') for (const type of ['pointerup', 'pointercancel', 'lostpointercapture']) b.addEventListener(type, () => set(false))
  b.addEventListener('contextmenu', e => e.preventDefault())
}

// —— 面板 ——
function show(html, buttons, end = false) {
  panel.className = end ? 'end' : ''
  panel.innerHTML = html + '<nav></nav>'
  buttons.forEach(([text, act, main]) => { const b = document.createElement('button'); b.textContent = text; if (main) b.className = 'main'; b.onclick = act; panel.lastElementChild.append(b) })
  panel.querySelector('nav').insertAdjacentHTML('beforeend', '<a href="../../index.html#games">‹ 返回作品集</a>')
  panel.querySelector('.main')?.focus({ preventScroll: true })
  $('menu').hidden = true; $('touch').hidden = true
  release()
}
const soundButton = () => [mem.mute ? '声音：关' : '声音：开', e => { save({ mute: !mem.mute }); sound.mute(mem.mute); e.target.textContent = mem.mute ? '声音：关' : '声音：开' }]
export function title() {
  state.mode = 'title'
  $('hint').textContent = $('radio').textContent = $('voice').textContent = ''
  show(`<h1>回家吃饭</h1><p>傍晚六点十分，楼里停了电。<br>楼上有人喊你。</p>
    <p class="small">从一楼走到顶楼，有两个结局。建议戴耳机。<br>有压抑和被追赶的场面，四楼有隔着门听到争吵的情节。没有血腥和突然的惊吓。</p>`,
  [...(started() ? [[`继续　${NAMES[mem.storey]}`, () => begin(mem.at, mem.storey), true]] : []), [started() ? '从头开始' : '开始', () => begin(0, 1), !started()],
    ...[2, 3, 4, 5].filter(n => (mem['cleared' + (n > 2 ? n - 1 : '')] || skip >= n) && !(mem.storey === n && mem.at === 0)).map(n => ['去' + NAMES[n], () => begin(0, n)]), soundButton()])
}
const started = () => mem.at > 0 || mem.storey > 1
export function begin(at, storey = state.floor.floor) {
  if (storey >= 3) try { ROOMS[storey][0](view3) } catch { return show(`<h2>${NAMES[storey]}打不开</h2><p>从三楼开始是 3D 画面，这个浏览器没有打开 3D 功能（WebGL2）。<br>换一个新一点的浏览器再试，存档还在。</p>`, [['回到标题', title, true]]) }
  sound.start(); sound.mute(!!mem.mute); sound.pause(false)
  state.mode = 'play'; state.fails = {}
  called = at > 0 || storey > 1 && storey < 5; idle5 = 0; voiceLeft = radioLeft = 0; line = -1
  panel.innerHTML = ''
  $('menu').hidden = false
  spawn(at, storey); setTouch(touching)
  if (at === 0) save({ at: 0, storey })
}
function spawn(at, storey = state.floor.floor) { state.floor = FLOORS[storey].make(at); level2 = storey === 2; level3 = storey >= 3; level4 = storey === 4; level5 = storey === 5; document.body.classList.toggle('home', level5); view3.hidden = !level3; view.hidden = level3; if (level3) { ROOMS[storey][0](view3); ROOMS[storey][2]() } hold3 = null; view.setAttribute('aria-label', `老楼${FLOORS[storey].name}`); lostFor = 0; black = 1; rings = []; cam = null; back = 0; ending = 0; $('voice').textContent = $('radio').textContent = '' }
function pause() {
  if (state.mode !== 'play' || state.floor.done) return
  state.mode = 'pause'; sound.pause(true)
  show(`<h2>暂停</h2><p class="small">${touching ? '左手拖动摇杆，拖远一点就跑。右手按住抓，点蹲或跳。' : level3 ? 'WASD 或方向键走，Shift 跑，空格跳，C 蹲，E 抓。' : '左右走，Shift 跑，空格跳，↓ 蹲，E 抓。'}<br>${FLOORS[state.floor.floor].rule}</p>`, [['继续', resume, true], ['从上一处重来', () => { resume(); spawn(state.floor.at) }], soundButton(), ['回到标题', () => { sound.pause(false); spawn(level2 || level3 ? mem.at : 0); title() }]])
}
function resume() { state.mode = 'play'; panel.innerHTML = ''; $('menu').hidden = false; setTouch(touching); sound.pause(false); last = performance.now() }
$('menu').onclick = pause
document.addEventListener('visibilitychange', () => { if (document.hidden) pause() })

// —— 字 ——
const say = (text, secs, near = .5) => { $('voice').textContent = text; voiceLeft = secs; sound.play.call(near) }
const K = (k, t) => touching ? `「${t}」` : `<kbd>${k}</kbd>`
function hint2(f) {
  const x = f.kid.x, n = state.fails[f.at] ?? 0, h = f.her, stopped = h.state === 'tell' || h.state === 'look'
  if (f.canRing) return `${K('E', '抓')} 拉铃绳`
  if (f.canTake) return `${K('E', '抓')} 接过伞`
  if (f.skipped) return '还没放学，门不开。回讲桌上，拉那根铃绳'
  if (h.state === 'count') return '等她数完'
  if (h.state === 'give' && !f.chase && x <= map.exit) return '她手里有一把伞。走过去'
  if (f.chase) return !f.open ? '' : x > 6980 && x < 7300 || n && x > 7650 && x < 8160 ? `跳起来以后按住 ${K('空格', '跳')}，伞会撑开` : f.at === AT.gift && x < 6720 ? '跑' : ''
  if (f.at === AT.hall) {
    if (x > 330 && x < 1090 && stopped) return '粉笔声停了。别动'
    if (n && x < 1090) return '她写字的时候走，粉笔声一停就站住'
  }
  if (f.at === AT.room && n) return x < 1500 ? '蹲在课桌后面，她看不见。她听不见，所以可以跑' : ''
  if (f.at === AT.empty) {
    if (f.canPush && !f.kid.push && f.cart.x < 2900) return `按住 ${K('E', '抓')} 推着小黑板走`
    if (n && x < 3560) return stopped ? '躲在后面，别推' : '空教室里只有你一个人。别离开小黑板'
  }
  if (f.at === AT.line && f.zone === 'pose' && stopped && (h.n < 2 || n)) return f.pose === 'hand' ? `和他们一样：按住 ${K('E', '抓')} 举手` : f.pose === 'low' ? `和他们一样：${touching ? '点' : '按住'} ${K('↓', '蹲')} 蹲下` : '和他们一样：站好'
  if (f.at === AT.desk && n && x > 4760 && x < 5100) return '铃绳垂在讲桌上面。等她转过去再爬'
  if (f.bell && h.state === 'startled') return '放学了。下去，排到队伍里'
  if (f.bell && h.state === 'watch') {
    if (f.row.x < x + 40) return '队伍过来了。先站着'
    if (f.row.stop && f.row.x - x > 70) return f.pose === 'hand' ? `停。${K('E', '抓')} 举手` : f.pose === 'low' ? `停。${K('↓', '蹲')} 蹲下` : '停'
    if (!f.row.stop && f.row.n < 3) return '跟着走，别跑'
  }
  return ''
}
function hint3(f) {
  const x = f.kid.x, k = f.kid, n = state.fails[f.at] ?? 0, m = f.man, E = K('E', '抓')
  const sober = f.hands.find(h => h.sober && h.i && h.b + 30 > x && h.a - x < 420)
  if (f.at === SEAT.hall && f.turned && !f.turning && x < 460 && f.clock < 26 && !k.carry) return touching ? '现在能往四面走了' : `现在能往四面走了：${K('W', '')}${K('A', '')}${K('S', '')}${K('D', '')}`
  if (f.canTug) return `${E} 拉住他的手`
  if (m.state === 'offer' && x <= room.man - 150) return '回他身边去'
  if (f.canPull) return `${E} 扯桌布`
  if (f.chase) return f.at === SEAT.run && x < 7620 ? '跑' : x > 8330 && x < 8560 || n && x > 8900 && x < 9400 ? `跳进蒸汽里，按住 ${K('空格', '跳')}` : n && x > 7690 && x < 7840 ? `跑着按 ${K('C', '蹲')}，会滑过去` : ''
  if (f.canPick && (f.at !== SEAT.hall || f.turned && !f.turning && f.clock > 9 && f.hands[0].state !== 'eat')) return `${E} 拿一个馒头`
  if (k.carry) return n || x < 3300 ? `拿着馒头走过去，他们会先抓馒头。${E} 也能扔出去` : ''
  if (f.at === SEAT.hall && x > 400 && x < 700 && f.hands[0].state !== 'eat') return '那只手碰到什么就抓什么。后面有馒头'
  if ((f.at === SEAT.tables || f.at === SEAT.second) && (n || f.at === SEAT.tables) && !f.cheers && f.hands.some(h => h.stay && !h.sober && h.a - x < 190 && h.a - x > 0)) return '等他们干杯。手里有杯子，就不会抓你'
  if (f.at === SEAT.buns && n && sober) return '这桌不喝酒，手一直垂着。去拿馒头'
  if (f.at === SEAT.host && (n || x < 3500)) return f.sheltered ? (n ? '等他走过去，再去下一张桌子' : '') : '敬酒的人够不到小桌子底下'
  if (f.at === SEAT.steam && x < 4965 && k.y > -140) return `站到蒸汽上跳起来，按住 ${K('空格', '跳')} 撑伞`
  if (n && f.onTable) return x > 5700 && x < 6010 ? `跳过去，按住 ${K('空格', '跳')} 撑伞` : f.chop.state === 'aim' ? '别停在圈里' : '一直动，或者躲到鱼旁边'
  if (f.at === SEAT.main && n && x < 7290) return '他脚边没有手伸下来'
  return ''
}
function hint4(f) {
  const k = f.kid, n = state.fails[f.at] ?? 0, s = f.scene, m = f.man, E = K('E', '抓'), room = roomOf(k.x)
  if (s.state === 'hold') return s.t > 1.9 && s.t < 9.6 ? `按住 ${E} 拉住柜门` : ''
  if (s.state === 'count') return s.count < 8 || !f.held.grab && s.count < 99 ? `按住 ${E} 捂住耳朵，数到一百` : ''
  if (f.canTake) return `${E} 拿上遥控器`
  if (k.hide) return s.state === 'warn' ? '别出声' : ''
  if (f.canEnter) return `${E} 用脖子上的钥匙开门`
  if (f.canHide) return `${E} 躲进去`
  if (s.state === 'warn') return s.t > 2 ? '柜子在里面那面墙边' : ''
  if (f.canKey) return `${E} 拿钥匙`
  if (f.canLeave) return f.key ? `${E} 开门` : `锁着。钥匙在他那儿${f.tried ? '，压在沙发上' : ''}`
  if (f.chase) return f.clock < 6 || n ? '往厨房的后门跑' : ''
  if (f.canCord >= 0) return `${E} 拉灯绳`
  if (f.at === HOME.living && k.x > 420 && k.x < 1480 && k.z > -160) return n ? '电视的光里有影子，他就看见了。从茶几底下走' : k.x < 900 ? '别挡着电视的光' : ''
  if (f.at !== HOME.remote) return ''
  if (!f.tried && f.seated && room < 4 && !f.lamps.some(v => v)) return '去看看厨房那头的门'
  if (m.state === 'walk' && room > 1) return n || f.clock < 90 ? f.inPool ? '别站在灯下' : '他去关灯了。离他远一点，去沙发那儿' : ''
  if (room === 2 && f.canZap) {
    if (!f.tv.on) return f.lamps.some(v => v) ? '' : '没有亮着的灯，他不会走开'
    if (f.lamps.some(v => v)) return f.sheltered ? `${E} 按遥控器` : `灯亮着。躲到茶几底下，再${E} 按遥控器`
    return f.tried || n || f.clock > 40 ? '哪儿亮着灯，他就去哪儿。先去别的屋子点一盏灯' : ''
  }
  if (room === 4 && f.tried && !f.lamps[2]) return '哪儿亮着灯，他就去哪儿'
  if (f.lamps.some(v => v) && f.seated) return '灯亮着，他还在看电视。回客厅按遥控器'
  return ''
}
function hint5(f) {
  const E = K('E', '抓'), k = f.kid
  if (f.ending || !f.asked || f.watching) return ''
  if (f.canHang) return `${E} 把钥匙挂上去`
  if (f.nearHook) return '钩子太高了。踩着旁边的小箱子，爬上鞋柜'
  if (f.canStand) return `${E} 把伞插进桶里`
  if (f.canLay) return `${E} 把手表放到他的座位前`
  if (f.nearSeat) return '爬到他的椅子上，才够得到桌面'
  if (f.canMend) return `${E} 把蓝碗拼起来`
  if (f.canSit) return `按住 ${E} 坐下吃饭`
  if (f.canSweet) return `${E} 拿那颗糖`
  if (f.full) return '她在等你吃饭'
  if (f.fade > .95) return '只剩饭桌这边还亮着'
  if (!f.count && f.asked >= 4.4 && idle5 < 11) return '钥匙、伞、手表，都有自己的地方'
  if (idle5 < 24) return ''
  if (!f.placed[3]) { if (f.found === 3) return '碎片找齐了。拿到饭桌上拼'; if (!f.shards[1]) return '饭桌底下有东西在亮'; if (!f.shards[2] && k.x > 1500) return '书桌上有东西在亮，踩着椅子上去' }
  if (!f.placed[1]) return '里屋门边有一个伞桶'
  if (!f.placed[2]) return '他的椅子一直空着'
  if (!f.placed[0]) return '钥匙一直挂在进门的地方'
  return f.shards[2] ? '门外的地上有东西在亮' : '里屋的书桌上有东西在亮'
}
function hintFor(f) {
  if (level5) return hint5(f)
  if (level4) return hint4(f)
  if (level3) return hint3(f)
  if (level2) return hint2(f)
  const x = f.kid.x, n = state.fails[f.at] ?? 0
  if (f.canPull) return `${K('E', '抓')} 拉一下绳子`
  if (f.canTap && !f.water[f.tapAt]) return `${K('E', '抓')} 拧开水龙头`
  if (f.canWind) return `${K('E', '抓')} 上发条`
  if (f.canOpen) return f.key ? `${K('E', '抓')} 开锁` : '锁着。钥匙应该就在附近'
  if (!f.key && x > 1040 && x < 1400 && f.stool.x < 1290) return f.kid.drag ? '拖到柜子边上' : f.canDrag ? `按住 ${K('E', '抓')} 拖着凳子走` : x > 1330 && f.kid.y > -10 ? '太高了，找个东西垫脚' : ''
  if (f.at === 0) {
    if (x < 330) return touching ? '左边拖动来走，拖远一点就跑' : '<kbd>←</kbd><kbd>→</kbd> 走，按住 <kbd>Shift</kbd> 跑'
    if (x < 510) return `${K('空格', '跳')} 跳。贴着边缘会自己爬上去`
    if (x > 600 && x < 740) return `${touching ? '点' : '按住'} ${K('↓', '蹲')} 蹲下，从门缝钻过去`
  }
  if (f.at === 2 && x > 1600 && x < 1810) return `${K('↓', '蹲')} 蹲着走，没有声音`
  if (f.at === 2 && n && x > 1690 && x < 2260) return '碎玻璃怎么踩都会响。等广播盖过去'
  if (f.at === STAGE.ears && n && x > 2400 && x < 2740) return '墙上的耳朵也在听。蹲着走'
  if ((f.at === STAGE.ears || f.at === STAGE.trough) && n && x > 2740 && x < 3440 && !f.wet(x)) return '广播传不到这里。水声也能盖住脚步'
  if (f.at === STAGE.hand && n && f.hand.state === 'sweep' && x < 3780) return '那只手会朝有声音的地方摸'
  if (f.at === STAGE.key && f.guard.state !== 'gate' && n && !f.hidden) return '躲到桌子底下，别出声'
  if (f.at === STAGE.key && f.guard.state === 'gate' && f.basin === 0 && f.clock > 14) return '他守在门口。左边墙上垂着一根绳子'
  if (f.at === STAGE.gate && f.clock < 40 && x < 5200) return '跑'
  if (f.at >= STAGE.gate && n && x > 5340 && x < 5480) return `跑着按 ${K('↓', '蹲')}，会滑过去`
  return ''
}

const far = e => Math.max(0, 1 - Math.abs(e.x - state.floor.kid.x) / 1000)
const caption = (text, secs) => { $('radio').textContent = text; radioLeft = secs }
const react = {
  foot(e) { sound.play[e.what]?.() },
  scratch(e) { sound.play.scratch(far(e)) },
  tell(e) { sound.play.tell(far(e)); if (state.floor.zone && !state.floor.bell) caption('（粉笔停了）', 1.1) },
  look(e) { sound.play.look(far(e)) },
  back() {}, write() {}, give() { caption('「你的伞。」', 4) },
  halt() { sound.play.halt() },
  bell() { sound.play.bell(); caption('（放学铃）', 2.6); shake = 4 },
  gift() { sound.play.gift(); $('radio').textContent = ''; back = 3.4; shake = 5 },
  erased() { sound.play.erased(); shake = 7 },
  // 三楼
  fill() { sound.play.fill(); caption('「满上——满上——」', 1.5) },
  cheers() { sound.play.cheers(); caption('「干！」', 1.6) },
  rustle(e) { sound.play.rustle(far(e)) }, eat(e) { sound.play.eat(far(e)) }, sip(e) { sound.play.sip(far(e)) },
  tread(e) { sound.play.tread(far(e)); shake = Math.max(shake, 2.4 * far(e) ** 3) },
  chop(e) { sound.play.chop(); shake = 3 },
  crash() { level3 ? (sound.play.spill(), shake = 6, caption('（没有人说话了）', 2)) : (sound.play.crash(), shake = 5) },
  line(e) { if (level5) { const l = WORDS[e.n]; l.her ? sound.play.hers(Math.min(6, l.text.length - 2)) : sound.play.voice(3, true); return caption(l.text, 3) } if (level4) { const l = TALK[e.n]; l.her ? sound.play.hers(4) : sound.play.voice(3); return caption(l.text, l.her ? 3 : 2.4) } sound.play.voice([6, 3, 7, 4, 5, 9][e.n], e.n > 2); caption(LINES[e.n], e.n === 5 ? 5 : 1.8) },
  watch() { sound.play.watch(); shake = 4 },
  // 四楼
  cord(e) { level4 ? sound.play.pull(e.on) : sound.play.cord() }, zap(e) { sound.play.zap(e.on); caption(e.on ? '（电视亮了）' : '（电视灭了）', 1.6) },
  tvdie() { sound.play.tvdie(); caption('（电视灭了）', 1.6) }, rise() { sound.play.rise() }, slap() { sound.play.slap(); shake = 3 },
  count(e) { if (level4) { sound.play.count(); return caption(`「${numeral(e.n)}${e.n === 99 ? '……' : '。'}」`, e.n > 98 ? 3 : 1.2) } sound.play.murmur(); caption(['', '「三十八……三十九……」', '「……四十。」', '「还少一个。」'][e.n], 1.6) },
  // 顶楼
  shard(e) { sound.play.shard(); idle5 = 0; caption(e.n < 3 ? `（蓝碗的碎片，还差${'零一两'[3 - e.n]}片）` : '（蓝碗的碎片，齐了）', 2.6) },
  placed() { sound.play.placed(); idle5 = 0 }, candy() { sound.play.found(); caption('（和以前一样甜）', 2.6) },
  lead() { say('回来——吃饭了——', 3, .9) },
  smash() { sound.play.smash(); shake = 5 }, gotkey() { sound.play.gotkey(); shake = 6 },
  noise(e) { sound.play[e.what]?.(); rings.push({ ...e, life: 1 }) },
  thud(e) { const n = Math.max(0, 1 - Math.abs(e.x - state.floor.kid.x) / 1100); sound.play.thud(n); shake = Math.max(shake, n * 5) },
  save() { save({ at: Math.max(state.floor.at, 0), storey: state.floor.floor }) },
  lost(e) { state.fails[state.floor.at] = (state.fails[state.floor.at] ?? 0) + 1; sound.play[e.why](1); shake = 9; $('radio').textContent = '' },
  key() { sound.play.key(); shake = 6; $('radio').textContent = '' },
  unlock() { sound.play.unlock(); back = 2.3; shake = 7 },
  hop(e) { sound.play.hop(); rings.push({ x: e.x, y: 0, r: 130, heard: false, life: 1 }) },
  radio() { if (state.floor.kid.x > 1450 && state.floor.kid.x < 2560) { line = (line + 1) % broadcast.length; $('radio').textContent = broadcast[line]; radioLeft = 5.2 } },
  hush() { $('radio').textContent = ''; if (state.floor.kid.x > 1700 && state.floor.kid.x < 2320) { $('radio').textContent = '（广播停了）'; radioLeft = 1.6 } },
  done() { ending = .01; if (level5) return; say('回家——吃饭了——', 4, 1); if (!level2 && !level3) sound.play.chalk() },
}

// —— 每帧 ——
function frameView(f, dt) {
  const dpr = Math.min(1.5, devicePixelRatio || 1), w = view.clientWidth, h = view.clientHeight
  if (view.width !== Math.round(w * dpr) || view.height !== Math.round(h * dpr)) { view.width = Math.round(w * dpr); view.height = Math.round(h * dpr) }
  const tall = h > w, scale = Math.min(h / 540, w / (tall ? 470 : 640)), vw = w / scale, vh = h / scale, k = f.kid
  const tx = k.x + k.dir * vw * .07 + (state.mode === 'title' ? -vw * .2 : 0) - (back > 0 ? vw * .32 : 0), ty = !level2 && k.x > 6630 ? Math.min(0, k.y) : 0
  cam ??= { x: tx, y: ty }
  cam.x += (tx - cam.x) * (1 - Math.exp(-dt * (back > 0 ? 5 : 3.4))); cam.y += (ty - cam.y) * (1 - Math.exp(-dt * 4))
  const s = calm.matches ? 0 : shake
  return { w, h, dpr, scale, x: Math.max(-320, Math.min(FLOORS[f.floor].right - vw, cam.x - vw / 2)) + Math.sin(clock * 71) * s * .5, y: cam.y - vh * (tall ? .6 : .79) + Math.sin(clock * 57) * s * .5 }
}
/** 上到三楼：镜头从侧面绕到孩子身后 */
function turnView(f, dt) {
  if (!f.turned && f.kid.x > 300) { f.turned = true; f.turning = 2.6; release(); sound.play.wind(); shake = 0 }
  if (f.turning > 0) f.turning = Math.max(0, f.turning - dt)
}
export function tick(dt) {
  if (state.mode === 'pause') return
  clock += dt
  const f = state.floor, k = f.kid
  if (state.mode === 'play') {
    if (level5 && f.asked >= 4.4 && !f.visit) idle5 += dt
    if (level3 && !level4 && !level5) turnView(f, dt)
    if (ending) ending += dt
    else if (!f.lost) for (let left = dt; left > 0; left -= 1 / 60) f.step(Math.min(left, 1 / 60), input())
    for (const e of f.events.splice(0)) (react[e.type] ?? sound.play[e.type])?.(e)
    if (!called && f.clock > 1.6) { called = true; say('回家——吃饭了——', 4.5, .5) }
    if (f.lost && (lostFor += dt) > 1.75) { spawn(f.at); return }
    if (ending > 5) { finish(); return }
    // 心跳：他起疑心，或者黑暗逼近
    const fear = level5 ? 0 : level4 ? Math.max(f.fear ?? 0, f.chase ? 1 - (k.x - f.dark) / 420 : 0, f.scene.state === 'hold' ? f.doubt : 0) : level3 ? Math.max(f.doubt, f.chase ? 1 - (k.x - f.dark) / 420 : 0) : level2 ? Math.max(f.her.doubt, f.zone && f.her.state === 'look' ? .3 : 0, f.chase ? 1 - (k.x - f.dark) / 420 : 0) : Math.max(f.guard.doubt, ...f.ears.map(e => e.doubt), f.at === STAGE.hand && f.hand.state !== 'away' ? .7 - Math.abs(k.x - f.hand.x) / 260 : 0, f.chase ? 1 - (k.x - f.dark) / 420 : 0)
    if ((beatIn -= dt) <= 0 && fear > .15 && !f.lost) { sound.play.beat(Math.min(1, fear)); beatIn = 1 - .45 * Math.min(1, fear) }
    if (level5) sound.mood({ playing: false, near: 0, dark: f.ending || f.asked < 4.4 ? 0 : .55 * Math.max(0, Math.min(1, 1 - (f.ring - Math.hypot(k.x - nest.heart.x, k.z)) / 260)), clock })
    else if (level4) sound.mood({ playing: false, near: 0, dark: f.chase && !f.done ? Math.max(.1, Math.min(1, 1 - (k.x - f.dark) / 900)) : 0, clock, tv: f.tv.on ? Math.max(.15, 1 - Math.abs(k.x - flat.tv.x) / 1300) * (k.x < -8 ? .4 : 1) : 0 })
    else if (level3) sound.mood({ playing: false, near: 0, dark: f.chase && !f.done ? Math.max(.1, Math.min(1, 1 - (k.x - f.dark) / 900)) : 0, clock, feast: f.man.state === 'drink' ? (f.turned ? 1 : .35) : 0 })
    else if (level2) sound.mood({ playing: false, near: 0, dark: f.chase && !f.done ? Math.max(.1, Math.min(1, 1 - (k.x - f.dark) / 900)) : 0, clock, storm: 1 })
    else sound.mood({ playing: f.playing && !f.lost, near: Math.max(.05, 1 - Math.abs(k.x - level.seat) / 900), dark: f.chase && !f.done ? Math.max(.1, Math.min(1, 1 - (k.x - f.dark) / 900)) : 0, clock, wet: Math.max(0, ...f.water.map((v, i) => v > 0 ? 1 - Math.abs(k.x - level.taps[i]) / 900 : 0)) })
    const hint = f.lost || f.done || level5 && radioLeft > 0 ? '' : hintFor(f)
    if ($('hint').dataset.now !== hint) { $('hint').dataset.now = hint; $('hint').innerHTML = hint }
    if (voiceLeft > 0 && (voiceLeft -= dt) <= 0) $('voice').textContent = ''
    if (radioLeft > 0 && (radioLeft -= dt) <= 0) $('radio').textContent = ''
  }
  back -= dt; shake = Math.max(0, shake - dt * 14)
  for (const r of rings) r.life -= dt * 1.5
  rings = rings.filter(r => r.life > 0)
  black = Math.max(0, black - dt * 1.3)
  const out = f.lost ? Math.max(0, (lostFor - (['guard', 'hand', 'seen', 'grab', 'chop', 'man'].includes(f.lost) ? 1 : .55)) * 1.7) : ending ? Math.max(0, (ending - 2.6) / 2) : 0
  if (level3) {
    const dpr = Math.min(1.5, devicePixelRatio || 1) * quality
    ;ROOMS[f.floor][1](f, clock, dt, { w: view3.clientWidth * dpr, h: view3.clientHeight * dpr }, { lost: lostFor, black: Math.max(black, out), doubt: f.lost ? 1 : f.doubt, shake: calm.matches ? 0 : shake, still: calm.matches, title: state.mode === 'title' })
    return
  }
  draw(view.getContext('2d'), f, frameView(f, dt), clock, { lost: lostFor, rings, black: Math.max(black, out), doubt: f.lost ? 1 : level2 ? f.her.doubt : Math.max(f.guard.doubt, ...f.ears.map(e => e.doubt)), still: calm.matches })
}
function finish() {
  state.mode = 'end'
  save(level5 ? { at: 0, storey: 5, cleared4: true, cleared5: true, ends: [...new Set([...(Array.isArray(mem.ends) ? mem.ends : []), state.floor.ending.n])] } : level3 ? { at: 0, storey: level4 ? 5 : 4, cleared: true, cleared2: true, cleared3: true, ...(level4 ? { cleared4: true } : {}) } : level2 ? { at: 0, storey: 3, cleared: true, cleared2: true } : { at: 0, storey: 2, cleared: true })
  sound.mood({ playing: false, near: 0, dark: 0, clock })
  $('hint').innerHTML = $('voice').textContent = ''; $('hint').dataset.now = ''
  if (level5) {
    const n = state.floor.ending.n, both = mem.ends.length > 1
    return show(n === 1 ? `<h2>结局　先吃饭</h2><p>她没有想起你是谁。<br>她给你盛了饭，看着你吃。</p><p class="small">一楼的寻人启事还贴着：他没有走丢，只是还没回来吃饭。${both ? '' : '<br>屋里还有东西，没有放回原处。'}</p>`
      : `<h2>结局　小满</h2><p>她叫了你的名字。<br>过了一会儿，她又问你是谁家的孩子。<br>你说，来吃饭的。</p><p class="small">明天六点十分，再来。${both ? '' : '<br>如果什么都不放，直接坐下呢？'}</p>`, [['再回一次家', () => begin(0, 5), true], ['从一楼开始', () => begin(0, 1)], ['回到标题', () => { spawn(0); title() }], soundButton()], true)
  }
  if (level4) return show('<h2>四楼　完</h2><p>停电的时候，他从你身边走过去，没有看你。<br>她把你藏进柜子，手是凉的。<br>她说数到一百就好了。你每次都数到一百。</p><p class="small">顶楼有饭菜的味道。</p>', [['上顶楼', () => begin(0, 5), true], ['再走一遍四楼', () => begin(0, 4)], ['从一楼开始', () => begin(0, 1)], soundButton()], true)
  if (level3) return show('<h2>三楼　完</h2><p>他替你喝了那杯酒。他每次都替你喝。<br>手表是走着的，十点四十。<br>她等到了几点，你没有问过。</p><p class="small">四楼的门缝里，电视还亮着。</p>', [['上四楼', () => begin(0, 4), true], ['再走一遍三楼', () => begin(0, 3)], ['从一楼开始', () => begin(0, 1)], soundButton()], true)
  if (level2) return show('<h2>二楼　完</h2><p>伞是你的，伞柄上刻着你的名字。<br>可是那天下着雨，<br>来接你的人，你只记得她的手。</p><p class="small">三楼有人在劝酒。</p>', [['上三楼', () => begin(0, 3), true], ['再走一遍二楼', () => begin(0, 2)], ['从一楼开始', () => begin(0, 1)], soundButton()], true)
  show('<h2>一楼　完</h2><p>门房没有追上来。<br>你记得他以前会给你留一颗糖，<br>却怎么也想不起他长什么样。</p><p class="small">二楼传来粉笔写字的声音。</p>', [['上二楼', () => begin(0, 2), true], ['再走一遍', () => begin(0, 1)], soundButton()], true)
}
function frame(now) {
  const dt = Math.max(0, Math.min(.1, (now - last) / 1000))
  last = now
  // 三楼太卡就自动降一点清晰度
  if (level3 && state.mode === 'play' && dt > 0 && dt < .09) { pace += (dt - pace) * .04; if (pace > 1 / 38 && quality > .55) { quality -= .15; pace = 1 / 60 } }
  tick(dt)
  requestAnimationFrame(frame)
}
setTouch(touching)
title()
requestAnimationFrame(frame)
