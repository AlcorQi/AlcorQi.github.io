import { Game, fresh } from './engine.js'
import { Gfx } from './gfx.js'
import { Fx } from './fx.js'
import { FISH, COMMON, SPECIAL, GUNS, SEAS, SKILLS, STARS } from './data.js'
import * as snd from './sound.js'
import { AUTO, COIN, ICON, NET, ORB, SWAP, pic, img, face } from './art.js'

const $ = id => document.getElementById(id), KEY = 'big-catch-v1', stage = $('stage'), view = $('view'), hud = $('hud'), panel = $('panel')
const read = () => { try { return JSON.parse(localStorage.getItem(KEY)) } catch { return null } }
const old = read(), opt = { sfx: true, music: true, ...old?.opt }
let g, G, turned = false, W = 1, H = 1, U = 1, quality = 1, playing = false, down = false, owed = false, mouse = false, auto = false, shown = -1, home = [120, 40]

const save = () => { try { localStorage.setItem(KEY, JSON.stringify({ ...g.save, opt })) } catch { /* 存不了也能玩 */ } }
const fx = new Fx(); fx.still = matchMedia('(prefers-reduced-motion: reduce)').matches

// —— 画面大小 ——
function fit() {
  const iw = innerWidth, ih = innerHeight, touch = matchMedia('(pointer:coarse)').matches; turned = touch && ih > iw
  W = turned ? ih : iw; H = turned ? iw : ih; if (!turned && W / H < 1.25) H = Math.round(W / 1.25)
  Object.assign(stage.style, { width: W + 'px', height: H + 'px', left: 0, top: turned ? 0 : Math.round((ih - H) / 2) + 'px' }); stage.classList.toggle('turned', turned)
  const r = Math.min(2.35, W / H), w = r >= 1.6 ? 900 * r : 1440, h = w / r; U = H / h; stage.style.setProperty('--u', U + 'px')
  const px = Math.min(devicePixelRatio || 1, 2, Math.sqrt(2.6e6 / (W * H))) * quality
  g?.resize(w, h); G?.resize(Math.round(W * px), Math.round(H * px), w, h); shown = -1; return [w, h]
}
/** 屏幕上的点 → 游戏里的点 */
function spot(e) { const x = turned ? e.clientY : e.clientX, y = turned ? innerWidth - e.clientX : e.clientY - parseFloat(stage.style.top); return [x / U, y / U] }

// —— 操作 ——
view.addEventListener('pointerdown', e => { if (!playing) return; e.preventDefault(); snd.start(); mouse = e.pointerType === 'mouse'; if (e.button) return; down = e.pointerId; owed = true; g.point(...spot(e)); try { view.setPointerCapture(e.pointerId) } catch { /* 忽略 */ } })
view.addEventListener('pointermove', e => { if (!playing) return; if (e.pointerType === 'mouse') mouse = true; if (down === false ? e.pointerType === 'mouse' : e.pointerId === down) g.point(...spot(e)) })
for (const t of ['pointerup', 'pointercancel']) addEventListener(t, e => { if (e.pointerId === down) down = false })
view.addEventListener('contextmenu', e => e.preventDefault())
view.addEventListener('wheel', e => { if (playing && Math.abs(e.deltaY) > 3) { e.preventDefault(); swap(e.deltaY < 0 ? 1 : -1) } }, { passive: false })
/** 自动射击：只管开炮，方向还是自己调。金币不够就自己停，免得把钱打光 */
function setAuto(on, why) {
  auto = on; $('auto').classList.toggle('on', on); $('auto').setAttribute('aria-pressed', on)
  if (why) say(why, 'toast', 2.5); else if (on) say(mouse ? '自动射击开了，移动鼠标调方向' : '自动射击开了，按住屏幕拖动调方向', 'toast', 2)
}
$('auto').onclick = () => { snd.start(); setAuto(!auto); snd.play.gun() }
/** 画面里有鱼才自动开炮，空海不浪费金币 */
const target = () => g.fish.some(f => f.seen && !f.gone && !f.leave && f.x > 0 && f.x < g.w && f.y > 0 && f.y < g.h - 60)
const swap = d => { if (d > 0 && g.gun === g.guns - 1) return; g.choose(g.gun + d) }     // 滚轮和快捷键只换炮，不会误买
const step = d => { if (d > 0 && g.gun < g.guns - 1 || d < 0) g.choose(g.gun + d); else g.choose(g.guns) }
$('less').onclick = () => step(-1); $('more').onclick = () => step(1); const cast = () => { if (!g.cast() && g.beam <= 0) say(`再打中 ${Math.ceil((1 - g.energy) * 90)} 炮就能放${SKILLS[g.skill]}`) }
const turnSkill = () => { g.swapSkill(); snd.play.gun(); say(g.skill ? '换成冰冻：全场停住 6 秒，冻住的鱼吃双倍伤害' : '换成激光：一条线上全打穿', 'toast', 2) }
$('laser').onclick = cast; $('swap').onclick = turnSkill
$('b-book').onclick = () => book(); $('b-menu').onclick = () => menu(); $('b-full').onclick = full
async function full() {
  try {
    if (document.fullscreenElement || document.webkitFullscreenElement) await (document.exitFullscreen ?? document.webkitExitFullscreen).call(document)
    else { const d = document.documentElement; await (d.requestFullscreen ?? d.webkitRequestFullscreen).call(d, { navigationUI: 'hide' }); await screen.orientation?.lock?.('landscape').catch(() => {}) }
  } catch { say('这个浏览器不让网页全屏') }
}
addEventListener('keydown', e => {
  if (e.repeat || e.ctrlKey || e.metaKey || e.altKey) return
  if (e.key === 'Escape' || e.key === 'p') { if (playing) menu(); else if (panel.dataset.back) resume(); return }
  if (!playing) return
  if (e.code === 'Space') { e.preventDefault(); cast() } else if (e.code === 'KeyR') turnSkill(); else if (e.code === 'KeyF') setAuto(!auto); else if ('qQaA-'.includes(e.key) || e.key === 'ArrowLeft' || e.key === 'ArrowDown') swap(-1); else if ('eEdD=+'.includes(e.key) || e.key === 'ArrowRight' || e.key === 'ArrowUp') swap(1); else if (/^[1-7]$/.test(e.key) && +e.key <= g.guns) g.choose(+e.key - 1)
})

// —— 提示 —— 普通的在下面冒一条，大事有各自的排场
let sayT = 0, sayRank = 0
function say(html, cls = 'toast', rank = 1) { if (sayT > 0 && rank < sayRank) return; const el = $('say'); el.innerHTML = cls === 'toast' ? `<p>${html}</p>` : html; el.className = cls; void el.offsetWidth; el.classList.add('show'); sayT = 1.3; sayRank = rank }
const I = (k, cls) => img(G, k, cls), prize = (k, text, rank) => say(`<span>${I(k)}</span><b>${text}</b>`, 'prize', rank)
function tell(e) {
  if (e.type === 'multi' && e.n >= 4) e.n < 7 ? say(`一网 <i>${e.n}</i> 条`) : say(`<b>一网 ${e.n} 条</b>`, 'big', 2)
  else if (e.type === 'warn') say(`<div class="troop">${['sardine', 'clown', 'angel', 'tang', 'sardine'].map(k => I(k)).join('')}</div><b>鱼潮来了</b>`, 'band', 3)
  else if (e.type === 'tide') { say(`<b>${SEAS[e.sea]}</b>`, 'band', 3); G.turn(e.sea) }
  else if (e.type === 'alarm') say(`<b>有大家伙靠近</b>`, 'red', 4)
  else if (e.type === 'boss') say(`${I('kraken')}<b>深海巨章</b>`, 'red', 4)
  else if (e.type === 'bossout') say('它游走了，下次再来', 'toast', 3)
  else if (e.type === 'catch' && e.fish.boss) prize('kraken', '捕到深海巨章', 5)
  else if (e.type === 'catch' && e.fish.gold && e.value > 20) say(`${I(e.fish.k)}金色${FISH[e.fish.k].name} <i>×5</i>`, 'toast', 2)
  else if (e.type === 'unlock') prize('gun' + e.gun, GUNS[e.gun].name, 4)
  else if (e.type === 'task') say(`${e.text} <i>完成</i>${COIN}<i>+${e.value}</i>`, 'toast', 3)
  else if (e.type === 'star') e.star === 1 && FISH[e.k].value >= 30 ? prize(e.k, FISH[e.k].name, 3) : say(`${I(e.k)}${FISH[e.k].name} <i>${'★'.repeat(e.star)}</i>${COIN}<i>+${e.value}</i>`, 'toast', 2)
  else if (e.type === 'ready') say(`${SKILLS[g.skill]}充满了，${mouse ? '按空格放' : '点右下角放'}`, 'toast', 2)
  else if (auto && (e.type === 'empty' || e.type === 'gun' && e.down)) setAuto(false, '金币不够了，自动射击先停')
  else if (e.type === 'empty') say('金币不够了，等一会儿会自动补', 'toast', 2)
  else if (e.type === 'poor') say(`还差${COIN}<i>${e.need.toLocaleString('en-US')}</i>`, 'toast', 2)
  else if (e.type === 'gun' && e.down) say('金币少了，换小一档的炮', 'toast', 2)
}

// —— 每帧更新界面（变了才改） ——
const cache = {}; const put = (id, v, f) => { if (cache[id] !== v) { cache[id] = v; f($(id), v) } }
const text = (el, v) => { el.textContent = v }
function paintHud() {
  const c = Math.max(0, g.coins - Math.round(fx.pending)); if (c !== shown) { const up = c > shown && shown >= 0; shown = c; $('coins').textContent = c.toLocaleString('en-US'); if (up && !$('purse').classList.contains('pop')) { $('purse').classList.add('pop'); setTimeout(() => $('purse').classList.remove('pop'), 170) } const q = $('purse'); home = [(q.offsetLeft + q.offsetHeight * .55) / U, (q.offsetTop + q.offsetHeight / 2) / U] }
  put('purse', g.coins < 40, (el, v) => el.classList.toggle('low', v)); put('cost', g.power.cost, (el, v) => { el.innerHTML = COIN + v }); put('pips', g.gun * 10 + g.guns, el => { el.innerHTML = GUNS.map((_, i) => `<i class="${i === g.gun ? 'on' : i < g.guns ? 'has' : ''}"></i>`).join('') })
  const m = g.mission, n = Math.min(g.step, m.n); put('job-text', m.text, (el, v) => { el.textContent = v; $('job-face').innerHTML = face(G, m) }); put('job-num', m.type === 'gun' ? '' : `${n}/${m.n}`, text); put('job-pay', m.pay, (el, v) => { el.innerHTML = COIN + v }); put('job-dial', m.type === 'gun' ? Math.min(1, Math.floor(g.coins / GUNS[m.n - 1].unlock * 50) / 50) : n / m.n, (el, v) => el.style.setProperty('--p', v))
  put('less', g.gun === 0, (el, v) => { el.disabled = v }); const top = g.gun === g.guns - 1, next = GUNS[g.guns]
  put('more', !top ? '+' : !next ? '' : `${next.unlock}${g.coins >= next.unlock ? '!' : ''}`, (el, v) => { const buy = top && !!next; el.disabled = v === ''; el.classList.toggle('buy', buy); el.classList.toggle('can', v.endsWith('!')); el.innerHTML = buy ? `${I('gun' + g.guns, 'shot')}${ICON.lock}<span class="price">${COIN}${next.unlock.toLocaleString('en-US')}</span>` : ICON.next; el.setAttribute('aria-label', buy ? `花 ${next.unlock} 金币解锁${next.name}` : '换大一档的炮') })
  put('laser', Math.round(g.energy * 90), (el, v) => { el.style.setProperty('--e', v / 90); el.classList.toggle('on', v >= 90) })
  put('swap', g.skill, (el, v) => { el.innerHTML = SWAP(1 - v); el.setAttribute('aria-label', `切换技能，换成${SKILLS[1 - v]}`); el.title = `换成${SKILLS[1 - v]}`; $('laser').classList.toggle('ice', !!v); $('laser').setAttribute('aria-label', '放' + SKILLS[v]) })
  const b = g.boss; put('boss', !!b && !b.leave, (el, v) => { el.hidden = !v }); if (b) { put('boss-bar', Math.max(0, b.hp / b.max), (el, v) => { el.style.width = $('boss-lag').style.width = v * 98.6 + '%' }); put('boss-tip', `${b.wide ? '触手张开了，快打' : '缩着，打不疼'}　${Math.max(0, Math.ceil(g.left))} 秒`, text); $('boss').classList.toggle('wide', !!b.wide) }
}

// —— 主循环 ——
let since = 0, slow = 0, frames = 0
export function tick(dt) {
  if (playing) { if ((down !== false || owed || auto && target()) && g.shoot()) owed = false; else if (g.beam > 0) owed = false; sayT = Math.max(0, sayT - dt) }
  let left = dt; while (left > 1e-6) { const d = Math.min(left, 1 / 60 + 1e-4); if (playing || !panel.dataset.back) g.tick(d); left -= d }
  for (const e of g.drain()) { if (e.type === 'warn') G.bake(e.sea, G.bakeN); if (playing) { fx.on(e, g); tell(e) } else if (e.type === 'tide') G.turn(e.sea); else if (e.type === 'warn') fx.wave = { age: 0, dir: 1 } }
  const o = fx.draw(G, g, playing || !panel.dataset.back ? dt : 0, home, { aim: (mouse || auto) && playing }); G.render(o)
  if (playing) { paintHud(); snd.setMood(g.mode === 'boss' || g.mode === 'alarm' ? 'boss' : g.mode === 'tide' ? 'tide' : 'calm'); if ((since += dt) > 4) { since = 0; save() } }
}
let was = 0
function loop(t) {
  const dt = Math.min(.05, (t - was) / 1000 || .016); const lag = t - was; was = t; requestAnimationFrame(loop); if (document.hidden) return; tick(dt)
  // 跑不动就降一点清晰度
  if (lag < 200) { frames++; slow += lag } if (frames >= 100) { if (slow / frames > 25 && quality > .5) { quality *= .8; fit() } frames = slow = 0 }
}

// —— 面板 ——
const show = (html, back) => { panel.classList.remove('front'); playing = false; down = false; owed = false; hud.hidden = true; $('say').className = ''; panel.hidden = false; panel.innerHTML = html; panel.scrollTop = 0; if (back) panel.dataset.back = 1; else delete panel.dataset.back }
function resume() { snd.start(); snd.pause(false); panel.hidden = true; panel.dataset.back = 1; hud.hidden = false; playing = true; shown = -1 }
const sounds = () => ['sfx', 'music'].map(k => `<button class="round${opt[k] ? '' : ' off'}" data-do="${k}" aria-label="${k === 'sfx' ? '音效' : '音乐'}" aria-pressed="${opt[k]}" title="${k === 'sfx' ? '音效' : '音乐'}">${ICON[k](opt[k])}</button>`).join('')
const homeLink = `<a class="round" href="../../index.html#games" aria-label="返回主页" title="返回主页">${ICON.home}</a>`
function title() {
  const f = (k, x, y, w, r, d) => `<img src="${pic(G, k)}" alt="" style="left:${x}%;top:${y}%;width:${w}%;transform:rotate(${r}deg)${x > 50 ? ' scaleX(-1)' : ''};animation-delay:${-d}s">`, touch = matchMedia('(pointer:coarse)').matches
  show(`<div class="logo">${NET}${f('angler', 8, 0, 25, -10, 1)}${f('kraken', 64, -9, 36, 12, 2)}<h1 aria-label="一网打尽">${[...'一网打尽'].map(c => `<span data-c="${c}">${c}</span>`).join('')}</h1>${f('clown', 1, 58, 22, -14, .4)}${f('tang', 78, 60, 21, 12, 1.7)}${f('angel', 25, 70, 16, 8, 2.6)}${f('puffer', 60, 72, 16, -6, 3.1)}</div>
<button class="go" data-do="play">${old?.total ? '继续捕鱼' : '开始捕鱼'}</button>
<div class="how"><p>${ICON.aim}<span>${touch ? '点哪里打哪里<br>按住连发，或开自动' : '鼠标瞄准，按住连发<br>滚轮换炮，F 自动'}</span></p><p>${COIN}<span>开炮花金币<br>捕到鱼赚回来</span></p><p><img src="${pic(G, 'hurt')}" alt=""><span>大鱼越打越红<br>打够了一定能捕到</span></p></div>
<div class="row corner">${sounds()}${homeLink}</div>`); panel.classList.add('front')
}
function menu() { save(); snd.pause(true); show(`<div class="stats"><div>${I('clown')}<b>${g.total.toLocaleString('en-US')}</b>一共捕到</div><div>${NET}<b>${g.best}</b>最多一网</div><div>${I('kraken')}<b>${g.bosses}</b>捕到巨章</div></div><button class="go" data-do="play">接着打</button><div class="row">${sounds()}${homeLink}<button class="text" data-do="ask">从头开始</button></div>`, true) }
function book() {
  save(); snd.pause(true); const all = [...COMMON, ...SPECIAL, 'kraken'], got = all.filter(k => g.book[k]).length
  show(`<h2>图鉴 ${got}/${all.length}</h2><div class="cards">${all.map(k => {
    const K = FISH[k], n = g.book[k] ?? 0, star = STARS.filter(s => n >= s[0]).length, next = STARS[star]
    return `<article class="${n ? '' : 'none'}"><div class="pool">${I(k)}</div><h3>${n ? K.name : '？？？'}<span>${K.boss ? '' : '★'.repeat(star) + '☆'.repeat(3 - star)}</span></h3>${n ? `<div>${K.text}</div><small>${K.boss ? '' : `${COIN}${K.value}　`}已捕 ${n} ${K.boss ? '次' : '条'}${next && !K.boss ? `，到 ${next[0]} 条奖 ${COIN}${K.value * next[1]}` : ''}</small>` : '<small>还没捕到过</small>'}</article>` }).join('')}</div><button class="go" data-do="play">接着打</button>`, true)
}
panel.addEventListener('click', e => {
  const d = e.target.closest('[data-do]')?.dataset.do; if (!d) return
  if (d === 'play') resume()
  else if (d === 'sfx' || d === 'music') { opt[d] = !opt[d]; snd[d === 'sfx' ? 'sfx' : 'musicOn'](opt[d]); const b = e.target.closest('button'); b.innerHTML = ICON[d](opt[d]); b.classList.toggle('off', !opt[d]); b.setAttribute('aria-pressed', opt[d]); save() }
  else if (d === 'ask') show(`<h2>真的从头开始？</h2><p>金币、炮和图鉴都会清空，找不回来。</p><div class="row"><button class="go" data-do="play">不，接着打</button><button class="text" data-do="wipe">清空重来</button></div>`, true)
  else if (d === 'wipe') { const { w, h } = g; setAuto(false); g = new Game({ w, h, save: fresh() }); Object.assign(fx, new Fx(), { still: fx.still }); G.bake(0); save(); resume() }
})
document.addEventListener('visibilitychange', () => { if (document.hidden) { if (playing) menu(); else { snd.pause(true); save() } } })
addEventListener('pagehide', save); addEventListener('resize', fit);

/** 把画好的图装到按钮上 */
function dress() { $('purse').insertAdjacentHTML('afterbegin', COIN); $('b-book').innerHTML = ICON.book; $('b-full').innerHTML = ICON.full; $('b-menu').innerHTML = ICON.menu; $('less').innerHTML = ICON.prev; $('laser').innerHTML = ORB; $('auto').innerHTML = AUTO; $('boss-face').innerHTML = I('glare') }

try {
  snd.sfx(opt.sfx); snd.musicOn(opt.music); G = new Gfx(view); const [w, h] = fit(); dress(); g = new Game({ w, h, save: old }); title(); requestAnimationFrame(loop)
} catch (e) { console.error(e); show('<h2>这台设备打不开</h2><p>游戏要用到 WebGL2。换一个新一点的浏览器试试。</p><a href="../../index.html#games">返回主页</a>') }
export const debug = { get g() { return g }, set g(v) { g = v }, get G() { return G }, fx, resume }
