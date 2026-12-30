import { C, N, KINDS, ITEMS, PETS, PET_MAX, EGGS, STAGES, SPECIALS, TIME, BOIL, PUFF, HOT, SHIFT, xpNeed, petCost, petScore, petCoin, petNeed } from './data.js'
import { Board, seeded, beside } from './engine.js'
import { View, AT, loaded } from './view.js'
import * as S from './save.js'
import * as A from './sound.js'
const $ = s => document.querySelector(s), fmt = n => Math.round(n).toLocaleString('en-US')
const sp = (n, cls = '') => `<i class="sp ${cls}" style="--x:${AT[n] % 8};--y:${AT[n] / 8 | 0}"></i>`
const money = n => `<span class="money">${sp('coin')}${fmt(n)}</span>`
const ICON = {
  full: '<svg viewBox="0 0 24 24"><path d="M4 9V4h5M15 4h5v5M20 15v5h-5M9 20H4v-5"/></svg>',
  pause: '<svg viewBox="0 0 24 24"><path d="M8 5v14M16 5v14"/></svg>', back: '<svg viewBox="0 0 24 24"><path d="M15 5l-7 7 7 7"/></svg>', home: '<svg viewBox="0 0 24 24"><path d="M4 11l8-7 8 7v9h-5v-6H9v6H4z"/></svg>',
  sfx: '<svg viewBox="0 0 24 24"><path d="M4 9v6h4l5 4V5L8 9zM17 9q2 3 0 6"/></svg>', nosfx: '<svg viewBox="0 0 24 24"><path d="M4 9v6h4l5 4V5L8 9zM17 9l4 6M21 9l-4 6"/></svg>', music: '<svg viewBox="0 0 24 24"><path d="M9 18V6l10-2v12"/><circle cx="6.5" cy="18" r="2.5"/><circle cx="16.5" cy="16" r="2.5"/></svg>', nomusic: '<svg viewBox="0 0 24 24"><path d="M9 18V6l10-2v12M3 3l18 18"/><circle cx="6.5" cy="18" r="2.5"/></svg>',
}
let store = null; try { store = localStorage } catch { /* 无痕模式 */ }
const s = S.load((() => { try { return store?.getItem(S.KEY) } catch { return null } })()); const save = () => { try { store?.setItem(S.KEY, JSON.stringify(s)) } catch { /* 存不了就算了 */ } }
A.sfx(s.sfx); A.musicOn(s.music)
const stage = $('#stage'), panel = $('#panel'), view = new View($('#view'))
let b = null, mode = 'time', no = 0, live = false, curve = [], sel = -1, down = null, dayOf = '', shown = 0, lastSec = 0, back = null, ticks = 0
export const debug = { s, view, get b() { return b }, save }

// —— 尺寸 ——
function fit() {
  const w = stage.clientWidth, h = stage.clientHeight; stage.classList.toggle('wide', w > h * 1.12); const q = $('#board').getBoundingClientRect(), o = stage.getBoundingClientRect(); view.resize(w, h, q.left - o.left, q.top - o.top, q.width)
}
addEventListener('resize', fit); new ResizeObserver(fit).observe($('#board'))
let toastT; const toast = t => { const e = $('#toast'); e.textContent = t; e.classList.add('on'); clearTimeout(toastT); toastT = setTimeout(() => e.classList.remove('on'), 1700) }
const show = (html, dim = true) => { panel.innerHTML = html; panel.className = 'on' + (dim ? ' dim' : ''); panel.scrollTop = 0 }, hide = () => { panel.className = ''; panel.innerHTML = '' }
/** 面板里带 data-do 的按钮都走这里 */
const DO = {}
const canFull = !!(document.fullscreenEnabled || document.webkitFullscreenEnabled)   // iPhone 的浏览器不支持，就不放按钮
DO.full = async () => { try { const d = document, e = d.documentElement; if (d.fullscreenElement || d.webkitFullscreenElement) await (d.exitFullscreen ?? d.webkitExitFullscreen).call(d); else await (e.requestFullscreen ?? e.webkitRequestFullscreen).call(e) } catch { toast('这个浏览器不让全屏') } }
panel.addEventListener('click', e => { const t = e.target.closest('[data-do]'); if (!t || t.disabled) return; A.start(); A.play.tap(); const [k, v] = t.dataset.do.split(':'); DO[k]?.(v, t) })
const card = (title, body, to = 'home') => `<div class="card">${to ? `<button class="ico" data-do="${to}" aria-label="返回">${ICON.back}</button>` : ''}<h2>${title}</h2>${body}</div>`

// —— 首页 ——
DO.home = () => {
  live = false; b = null; stage.classList.remove('playing', 'boil', 'hurry', 'cold'); A.setMood('calm'); const day = S.today(), gift = S.newDay(s, day); save(); if (gift) setTimeout(() => { toast(`连着来了 ${s.login.streak} 天，送你 ${gift} 金币`); A.play.coin() }, 350)
  const ready = S.tasksOf(day).filter(t => S.progress(s, t) >= t.n && !s.tasks.got.includes(t.id)).length, n = S.nextStage(s)
  show(`<div class="home"><div class="head"><a class="ico" href="../../index.html#games" aria-label="返回主页">${ICON.home}</a>${canFull ? `<button class="ico" data-do="full" aria-label="全屏">${ICON.full}</button>` : ''}<div class="lv">${s.lv} 级<div><i style="width:${Math.min(100, s.xp / xpNeed(s.lv) * 100)}%"></i></div></div><span class="pill">${money(s.coins)}</span></div>
  <div class="logo"><h1><b>六十秒</b><br>团子</h1><div class="line">${[1, 0, 2, 3, 4, 5].map((k, i) => sp((i % 3 ? 'k' : 'h') + k)).join('')}</div></div>
  <div class="rows"><button class="btn go" data-do="ready">${sp('late')}<span>限时六十秒${s.best ? `<br><small>最好 ${fmt(s.best)}</small>` : ''}</span></button>
  <div class="two"><button class="btn" data-do="map">${sp('k3')}<span>闯关<br><small>第 ${n + 1} 关</small></span></button><button class="btn" data-do="daily">${sp('sand')}<span>每日一局<br><small>${s.daily.score ? fmt(s.daily.score) : '今天还没玩'}</small></span></button></div></div>
  <div class="nav"><button class="btn" data-do="pets">${sp(s.pet)}帮厨</button><button class="btn" data-do="tasks">${sp('star')}任务${ready ? `<i class="dot">${ready}</i>` : ''}</button><button class="btn" data-do="tops">${sp('coin')}纪录</button><button class="btn" data-do="how">${sp('shift')}玩法</button></div></div>`, false)
}
// —— 开局准备 ——
DO.ready = () => {
  if (!s.taught) { s.taught = true; save(); return DO.how('first') } const cost = S.itemCost(s), pet = PETS[s.pet], lv = s.pets[s.pet]
  show(card('开火之前', `<div class="who">${sp(s.pet)}<b>${pet.name} <small>${lv} 级</small></b><p>攒 ${petNeed(s.pet, lv)} 个团子：${pet.text}</p></div><div class="grid g2">${Object.entries(ITEMS).map(([k, i]) => `<button class="it ${s.picked.includes(k) ? 'on' : ''}" data-do="pick:${k}" aria-pressed="${s.picked.includes(k)}">${sp(k === 'clock' ? 'sand' : k)}<b>${i.name}</b><small>${i.text}</small>${money(i.price)}</button>`).join('')}</div><p>${money(s.coins)}${cost ? `，这局要花 ${fmt(cost)}` : '，道具只用一局，不带也能玩'}</p><button class="btn go" data-do="time" ${cost > s.coins ? 'disabled' : ''}>${cost > s.coins ? '金币不够' : '开火'}</button>`))
}
DO.pick = k => { const y = panel.scrollTop, i = s.picked.indexOf(k); i < 0 ? s.picked.push(k) : s.picked.splice(i, 1); save(); DO.ready(); panel.scrollTop = y }
DO.how = v => show(card('怎么玩', `<div class="how"><div><span>${sp('k1')}${sp('k1')}${sp('k1')}</span><p>拖一下，和旁边的换位。三个连成一线就消掉，边掉边消也行</p></div>
<div><span>${sp('f5')}</span><p>四个连一线，变出<b>${SPECIALS[HOT].name}</b>，再消掉它，就顺着箭头清一行或一列</p></div><div><span>${sp('p0')}</span><p>横三竖三拼成 T 字或 L 字，变出<b>${SPECIALS[PUFF].name}</b>，消掉时炸一圈</p></div><div><span>${sp('shift')}</span><p>五个连一线，变出<b>${SPECIALS[SHIFT].name}</b>，和谁换位就清掉谁家全部</p></div><div><span>${sp('f2')}${sp('p4')}</span><p>两个特殊团子换到一起，威力更大</p></div>
<div><span>${sp('star')}</span><p>消得快就攒星星，攒满五颗<b>开锅</b>，得分翻倍。换错或停太久就熄火</p></div><div><span>${sp('wind')}</span><p>看到风车快消掉，底下两排会被吹走</p></div><div><span>${sp('pin')}</span><p>找不到能消的，用擀面杖滚过中间三排</p></div></div><button class="btn go" data-do="${v === 'first' ? 'ready' : v === 'pause' ? 'pause' : 'home'}">知道了</button>`, v === 'first' ? '' : v === 'pause' ? 'pause' : 'home'))
// —— 帮厨 ——
let look = ''
DO.pets = id => {
  look = id || look || s.pet; const p = PETS[look], lv = s.pets[look], cost = lv ? petCost(look, lv) : 0, y = id ? panel.scrollTop : 0, pc = v => (v * 100).toFixed(1).replace('.0', '') + '%'
  show(card('帮厨', `<div class="who">${lv ? sp(look) : `<span style="filter:brightness(0);opacity:.28">${sp(look)}</span>`}<b>${p.name} <span class="st">${'★'.repeat(p.star)}</span></b><p>${lv ? `${lv} 级` : '还没孵到'}。攒 ${petNeed(look, lv || 1)} 个团子：${p.text}<br>得分多 ${pc(petScore(look, lv || 1))}${p.coin ? `，金币多 ${pc(petCoin(look, lv || 1))}` : ''}</p></div>
  <div class="grid pets">${Object.entries(PETS).map(([k, q]) => `<button data-do="pets:${k}" class="${k === look ? 'on' : ''} ${s.pets[k] ? '' : 'lack'}">${sp(k)}${s.pets[k] ? q.name : '？'}${k === s.pet ? '<i class="dot">在</i>' : ''}</button>`).join('')}</div>
  <div class="two" style="margin-bottom:12px"><button class="btn red" data-do="use:${look}" ${!lv || look === s.pet ? 'disabled' : ''}>${look === s.pet ? '正在帮忙' : '换上'}</button><button class="btn" data-do="up:${look}" ${!lv || lv >= PET_MAX || s.coins < cost ? 'disabled' : ''}>${lv >= PET_MAX ? '满级' : lv ? `升级 ${money(cost)}` : '升级'}</button></div>
  <div class="two">${Object.entries(EGGS).map(([k, e]) => `<button class="btn" data-do="egg:${k}" ${s.coins < e.price ? 'disabled' : ''}>${sp(k === 'plain' ? 'egg1' : 'egg2')}<span>${e.name}<br><small>${money(e.price)}</small></span></button>`).join('')}</div><p style="margin:12px 0 0;font-size:13px">普通蛋：一星 74%，二星 23%，三星 3%<br>花纹蛋：二星 70%，三星 30%。孵到重复的会升一级<br>手里有 ${money(s.coins)}</p>`)); panel.scrollTop = y
}
DO.use = id => { s.pet = id; save(); DO.pets(id) }; DO.up = id => { if (S.upgrade(s, id)) { save(); A.play.win() } DO.pets(id) }
DO.egg = k => { const o = S.hatch(s, k); if (!o) return; save(); A.play.hatch(); look = o.id; show(card(o.isNew ? '孵出来了' : '又见面了', `<div class="hatch">${sp(o.id)}<h2 style="margin:0">${PETS[o.id].name} <span class="st">${'★'.repeat(PETS[o.id].star)}</span></h2><p>${o.isNew ? PETS[o.id].text : o.back ? `已经满级，退回 ${fmt(o.back)} 金币` : `升到 ${s.pets[o.id]} 级`}</p></div><button class="btn go" data-do="pets">好</button>`, '')) }
// —— 任务、纪录 ——
DO.tasks = () => show(card('今天的任务', `<div class="grid">${S.tasksOf(S.today()).map(t => { const n = S.progress(s, t), got = s.tasks.got.includes(t.id); return `<div class="task"><span>${t.text(t.n)}</span><button class="btn ${n >= t.n && !got ? 'red' : ''}" data-do="claim:${t.id}" ${n < t.n || got ? 'disabled' : ''}>${got ? '领过了' : money(t.pay)}</button><div class="bar"><i style="width:${n / t.n * 100}%"></i></div></div>` }).join('')}</div><p style="margin:0">每天换三个。连着来，每天第一次打开也送金币</p>`))
DO.claim = id => { if (S.claim(s, S.tasksOf(S.today()).find(t => t.id === id))) { save(); A.play.coin() } DO.tasks() }
DO.tops = () => show(card('纪录', `${s.top.length ? `<ol class="list">${s.top.map((t, i) => `<li><span>${i + 1}</span><b>${fmt(t.s)}</b><small>${t.d.slice(5)}</small></li>`).join('')}</ol>` : '<p>还没有成绩，先玩一局吧</p>'}<p style="margin:0">一共玩了 ${s.plays} 局。每日一局最好 ${fmt(s.daily.best)}</p>`))
// —— 闯关 ——
DO.map = () => { const now = S.nextStage(s), sum = Object.values(s.stage).reduce((a, c) => a + c, 0); show(card('闯关', `<p>${sum} / ${STAGES.length * 3} 颗星。不限时，看步数</p><div class="grid g5">${STAGES.map((_, i) => `<button class="sg ${i === now ? 'now' : ''}" data-do="brief:${i}" ${i > now ? 'disabled' : ''}>${i + 1}<span>${i > now ? '' : [1, 2, 3].map(k => sp('star', (s.stage[i] ?? 0) >= k ? '' : 'no')).join('')}</span></button>`).join('')}</div>`)); panel.querySelector('.now')?.scrollIntoView({ block: 'center' }) }
const goalText = g => g.type === 'score' ? `拿到 ${fmt(g.need)} 分` : g.type === 'k' ? `收 ${g.need} 个${KINDS[g.k].name}` : g.type === 'frost' ? '擦掉全部糖霜' : g.type === 'shell' ? '敲开全部栗子' : `做出 ${g.need} 个${SPECIALS[g.k].name}`
const goalPic = g => g.type === 'k' ? sp('k' + g.k) : g.type === 'shell' ? sp('shell1') : g.type === 'make' ? sp(['', 'p0', 'f5', 'shift'][g.k]) : g.type === 'score' ? sp('star') : '<i class="cube"></i>'
DO.brief = v => { no = +v; const t = STAGES[no], q = new Board({ stage: t, rng: seeded(1) }); show(card(`第 ${no + 1} 关`, `<div class="how">${q.goals().map(g => `<div><span>${goalPic(g)}</span><b style="font-size:17px">${goalText(g)}</b></div>`).join('')}</div><p>${t.steps} 步之内${t.tip ? '。' + t.tip : ''}</p><button class="btn go" data-do="stage">开始</button>`, 'map')) }

// —— 开局 ——
function begin(opt, m) {
  mode = m; b = new Board(opt); live = true; curve = []; sel = -1; view.sel = -1; view.hint = null; view.fx = []; view.bits = []; shown = 0; lastSec = 99; ticks = 0; dayOf = S.today(); hide(); stage.className = `playing ${m === 'stage' ? 'staged' : 'timed'}`; fit(); A.start(); A.setMood('play'); A.play.ready(); $('#tip').textContent = ''; back = null
  $('#pet').className = 'helper' + (b.pet ? '' : ' none'); $('#pet').innerHTML = b.pet ? sp(b.pet.id) : ''; $('#pin').className = 'helper' + (m === 'stage' ? ' none' : ''); $('#pin').innerHTML = sp('pin') + '<em></em>'; view.say(m === 'stage' ? `第 ${no + 1} 关` : '准备', '#fff', 1.2, null, 1.3); if (m === 'stage' && STAGES[no].tip) $('#tip').textContent = STAGES[no].tip
  $('#goals').innerHTML = m === 'stage' ? b.goals().map(g => `<span>${goalPic(g)}<em style="font-style:normal"></em></span>`).join('') : ''
}
DO.time = () => { const items = S.buyItems(s); save(); begin({ items, pet: { id: s.pet, lv: s.pets[s.pet] }, lv: s.lv }, 'time') }
DO.daily = () => show(card('每日一局', `<p>今天所有人开局都是同一盘。不带道具和帮厨，也没有等级加成，只比手速和眼力。想玩几次都行，留最高的一次。</p><p>今天最好：<b>${s.daily.score ? fmt(s.daily.score) : '还没玩'}</b></p><button class="btn go" data-do="today">开始</button>`))
DO.today = () => begin({ rng: seeded(S.hash('d' + S.today())), plain: true }, 'daily')
DO.stage = () => begin({ stage: STAGES[no] }, 'stage')
DO.again = () => mode === 'time' ? DO.ready() : mode === 'daily' ? DO.today() : DO.stage(); DO.next = () => DO.brief(Math.min(STAGES.length - 1, no + 1))
// —— 暂停 ——
DO.pause = () => { if (!b) return; live = false; show(card('歇一下', `<div class="rows"><button class="btn go" data-do="resume">接着玩</button><div class="two"><button class="btn" data-do="sfx">${sound('sfx')}音效</button><button class="btn" data-do="music">${sound('music')}音乐</button></div>${canFull ? '<div class="two"><button class="btn" data-do="how:pause">玩法</button><button class="btn" data-do="full">全屏</button></div>' : '<button class="btn" data-do="how:pause">玩法</button>'}<button class="btn" data-do="${mode === 'stage' ? 'map' : 'home'}">不玩了</button><a class="btn" href="../../index.html#games">返回主页</a></div>`, '')) }
const sound = k => `<span class="ico" style="box-shadow:none;background:none;width:30px;height:30px">${ICON[s[k] ? k : 'no' + k]}</span>`
DO.sfx = () => { s.sfx = !s.sfx; A.sfx(s.sfx); save(); DO.pause() }; DO.music = () => { s.music = !s.music; A.musicOn(s.music); save(); DO.pause() }; DO.resume = () => { hide(); live = true }
$('#b-pause').innerHTML = ICON.pause; $('#b-pause').onclick = () => { if (b?.phase !== 'over') { A.play.tap(); DO.pause() } }
document.addEventListener('visibilitychange', () => { if (document.hidden) { if (live && b?.phase === 'play') DO.pause(); A.pause(true) } else A.pause(false) })

// —— 结账 ——
function finish() {
  live = false; stage.classList.remove('boil', 'hurry', 'cold'); A.setMood('calm'); const o = S.settle(s, b, { mode, day: dayOf, n: no, curve }); save(); const c = b.count, got = `<div class="gain"><span>${money(o.coins)}</span><span>经验 ${o.xp}</span></div>${o.up ? `<p><b>升到 ${s.lv} 级，得分加成 ${s.lv - 1}%</b></p>` : ''}`
  if (mode === 'stage') { b.win ? A.play.win() : A.play.end(); return show(card(b.win ? '过关' : '差一点', b.win ? `<div class="three">${[1, 2, 3].map(k => sp('star', o.stars >= k ? '' : 'no')).join('')}</div><span class="big">${fmt(b.score)}</span><p>${o.stars < 3 ? '剩的步数越多，星星越多' : `还剩 ${b.steps} 步`}</p>${got}<div class="rows"><button class="btn go" data-do="${no < STAGES.length - 1 ? 'next' : 'map'}">${no < STAGES.length - 1 ? '下一关' : '全部通关，回地图'}</button><div class="two"><button class="btn" data-do="stage">再来</button><button class="btn" data-do="map">地图</button></div></div>` : `<div class="how">${b.goals().map(g => `<div><span>${goalPic(g)}</span><b>${goalText(g)}</b>&nbsp;${g.now >= g.need ? '做到了' : `还差 ${fmt(g.need - g.now)}`}</div>`).join('')}</div>${got}<div class="rows"><button class="btn go" data-do="stage">再来一次</button><button class="btn" data-do="map">回地图</button></div>`, '')) }
  o.record ? A.play.win() : A.play.end(); const best = mode === 'daily' ? s.daily.score : s.best
  show(card('收摊', `${o.record ? '<span class="new">新纪录</span>' : ''}<span class="big">${fmt(b.score)}</span><p>${o.record ? (mode === 'daily' ? '今天最好的一次' : '你最好的一局') : `离最好的 ${fmt(best)} 还差 ${fmt(best - b.score)}`}</p>
  <div class="sum"><span><b>${b.best}</b>最高连击</span><span><b>${c.boil}</b>开锅</span><span><b>${c.clear}</b>消掉</span><span><b>${c.perfect}</b>完美</span><span>${sp('p0')}${c.puff}</span><span>${sp('f5')}${c.hot}</span><span>${sp('shift')}${c.shift}</span><span>${sp('wind')}${c.wind}</span></div>${got}
  <div class="rows"><button class="btn go" data-do="again">再来一局</button><div class="two"><button class="btn" data-do="copy">复制成绩</button><button class="btn" data-do="home">回首页</button></div></div>`, ''))
}
DO.copy = async () => { const t = `六十秒团子${mode === 'daily' ? ` ${dayOf} 每日一局` : ''}：${fmt(b.score)} 分，连击 ${b.best}。来比比 ${location.origin}${location.pathname}`; try { await navigator.clipboard.writeText(t); toast('复制好了，发给朋友吧') } catch { toast('这个浏览器不让复制，截张图吧') } }

// —— 动手 ——
const board = $('#board'), cell = e => { const q = stage.getBoundingClientRect(), x = Math.floor((e.clientX - q.left - view.bx) / view.s), y = Math.floor((e.clientY - q.top - view.by) / view.s); return { i: x >= 0 && y >= 0 && x < C && y < C ? y * C + x : -1, x: e.clientX, y: e.clientY } }
const act = (i, j) => { sel = view.sel = -1; view.hint = null; b.swap(i, j) }
board.addEventListener('pointerdown', e => { if (!live || !b) return; e.preventDefault(); A.start(); const p = cell(e); if (p.i < 0) return; try { board.setPointerCapture(e.pointerId) } catch { /* 没有就算了 */ } if (sel >= 0 && beside(sel, p.i)) { const a = sel; act(a, p.i); down = null; return } down = { ...p, id: e.pointerId }; view.sel = p.i })
board.addEventListener('pointermove', e => { if (!down || e.pointerId !== down.id || !live) return; const dx = e.clientX - down.x, dy = e.clientY - down.y, far = view.s * .34; if (Math.max(Math.abs(dx), Math.abs(dy)) < far) return; const i = down.i, j = Math.abs(dx) > Math.abs(dy) ? i + Math.sign(dx) : i + Math.sign(dy) * C; down = null; act(i, j) })
const lift = e => { if (!down || e.pointerId !== down.id) return; const i = down.i; down = null; if (!live) return; if (b.tap(i)) { sel = view.sel = -1; return } sel = view.sel = sel === i ? -1 : i; if (sel >= 0) A.play.tap() }
board.addEventListener('pointerup', lift); board.addEventListener('pointercancel', () => { down = null; sel = view.sel = -1 })
$('#pin').onclick = () => { if (live) b.roll() }
addEventListener('keydown', e => { if (e.repeat) return; if (e.key === 'Escape' || e.key === 'p') { if (live) DO.pause(); else if (panel.querySelector('[data-do=resume]')) DO.resume() } else if (e.key === ' ' && live) { e.preventDefault(); b.roll() } })
stage.addEventListener('contextmenu', e => e.preventDefault())

// —— 每帧 ——
const SND = { swap: 'swap', miss: 'miss', puff: 'puff', hot: 'hot', shift: 'shift', wind: 'wind', roll: 'roll', boil: 'boil', cool: 'cool', time: 'time', cast: 'cast', go: 'go', land: 'land', crack: 'crack' }
const put = (e, t) => { if (e.textContent !== t) e.textContent = t }
export function tick(dt) {
  if (b && live) {
    b.tick(dt)
    for (const e of b.drain()) {
      view.on(e, b); if (e.type === 'match') A.play.match(b.combo || 1); else if (e.type === 'make') A.play.make(e.s); else if (SND[e.type]) A.play[SND[e.type]]()
      if (e.type === 'go') { view.say('开始！', '#ffe27a', 1.2, null, .7) } if (e.type === 'cast') { const q = $('#pet'); q.classList.remove('cast'); void q.offsetWidth; q.classList.add('cast') }
      if (e.type === 'windin') { $('#tip').textContent = '风车来了，快消掉它' } if (e.type === 'wind' || e.type === 'windout') $('#tip').textContent = ''
      if (e.type === 'shuffle') toast('没路走了，重新摆一盘'); if (e.type === 'last') { view.say(mode === 'stage' ? (e.win ? '过关！' : '步数用完了') : '关火！', '#ffe27a', 1.2); A.play.go() }
      if (e.type === 'over') { hud(); setTimeout(finish, 450); live = false }
    }
    if (live) { const wait = mode === 'stage' ? 6 : b.items.has('hint') ? 1.8 : 3.6; if (b.phase === 'play' && b.idle > wait && b.calm) view.hint ||= b.hint(); else view.hint = null; const t = Math.floor(ticks += b.phase === 'play' ? dt : 0); if (mode !== 'stage' && curve.length <= t) curve[t] = b.score }
    if (sel >= 0 && b.g[sel]?.st === 2) sel = view.sel = -1; hud()
  }
  view.draw(b, live || !b ? dt : 0)
}
function hud() {
  const boil = b.boil > 0; stage.classList.toggle('boil', boil); stage.classList.toggle('cold', b.cold > 0); if (b.phase === 'play') A.setMood(boil ? 'boil' : 'play')
  shown += (b.score - shown) * .25; if (b.score - shown < 5) shown = b.score; put($('#score'), fmt(Math.round(shown / 10) * 10)); put($('#combo'), b.combo > 2 ? `${b.combo} 连击` : '')
  ;[...$('#stars').children].forEach((e, i) => { if (i < 5) e.classList.toggle('on', boil || b.stars >= i + 1) })
  if (mode === 'stage') { const q = $('#steps'), left = b.phase === 'last' ? b.spare : b.steps; q.classList.toggle('low', left < 6); q.innerHTML !== `<b>${left}</b>步` && (q.innerHTML = `<b>${left}</b>步`); b.goals().forEach((g, i) => { const e = $('#goals').children[i], ok = g.now >= g.need; e.classList.toggle('ok', ok); put(e.lastElementChild, ok ? '好了' : g.type === 'score' ? fmt(g.need - g.now) : String(g.need - g.now)) }) }
  else {
    const t = Math.ceil(b.time); put($('#secs'), String(t)); $('#bar').style.transform = `scaleX(${Math.min(1, b.time / b.max)})`; const near = b.phase === 'play' && t <= 10; stage.classList.toggle('hurry', near && !boil); if (near && t < lastSec && t > 0) A.play.tick(); lastSec = t
    const v = $('#versus'), g = mode === 'time' ? s.ghost[Math.min(s.ghost.length - 1, Math.floor(ticks))] : undefined; if (g === undefined) put(v, ''); else { const d = b.score - g; v.classList.toggle('up', d >= 0); put(v, d >= 0 ? `比最好那局多 ${fmt(d)}` : `比最好那局少 ${fmt(-d)}`) }
    const p = $('#pin'); p.disabled = !b.pins; put(p.lastElementChild, String(b.pins))
  }
  if (b.pet) $('#pet').style.setProperty('--p', (b.charge / b.need * 100).toFixed(0))
}
$('.fire').innerHTML = sp('easy')
let was = performance.now(); const frame = t => { requestAnimationFrame(frame); const dt = Math.min(.05, (t - was) / 1000); was = t; let left = dt; do { const q = Math.min(left, 1 / 50); if (left <= 1 / 50) { tick(q); break } if (b && live) b.tick(q); left -= q } while (left > 0) }
loaded.then(() => { fit(); DO.home(); requestAnimationFrame(frame) }, () => show(card('图片没加载出来', '<p>检查一下网络，再刷新试试。</p><button class="btn go" style="margin-bottom:12px" onclick="location.reload()">刷新</button><a class="btn" href="../../index.html#games">返回主页</a>', '')))
