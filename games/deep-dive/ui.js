import { fish, loot, zones, upgrades } from './data.js'
import { Dive, load, settle, buy, price, claim, claimable, taskOf, taskProgress, tickets, kinds, starsOf } from './engine.js'
import { scene, tank, portrait, treasure } from './art.js'

const $ = id => document.getElementById(id)
const SLOT = 'deep-dive-v1'
const store = {
  get(k) { try { return localStorage.getItem(k) } catch { return null } },
  set(k, v) { try { localStorage.setItem(k, v) } catch { /* 存不了也能玩，只是不留进度 */ } },
}
export const state = { save: load(store.get(SLOT)), dive: null, auto: false, tab: 'up' }
const keep = () => store.set(SLOT, JSON.stringify(state.save))
const modal = $('modal'), view = $('view'), still = matchMedia('(prefers-reduced-motion: reduce)')
let clock = 0, last = performance.now(), sound = store.get(SLOT + '-sound') !== 'off'

// —— 声音 ——
let audio
function beep(freq, len = .12, to = freq, vol = .06, type = 'sine', wait = 0) {
  if (!sound) return
  try {
    audio ??= new AudioContext()
    if (audio.state === 'suspended') audio.resume()
    const o = audio.createOscillator(), g = audio.createGain(), t = audio.currentTime + wait
    o.type = type; o.frequency.setValueAtTime(freq, t); o.frequency.exponentialRampToValueAtTime(to, t + len)
    g.gain.setValueAtTime(vol * 2.8, t); g.gain.exponentialRampToValueAtTime(.0001, t + len)
    o.connect(g).connect(audio.destination); o.start(t); o.stop(t + len)
  } catch { /* 没有声音也能玩 */ }
}
const tune = (...notes) => notes.forEach((f, i) => beep(f, .2, f, .06, 'triangle', i * .1))

// —— 港口 ——
function fit(canvas) {
  const k = Math.min(2, devicePixelRatio || 1), w = canvas.clientWidth, h = canvas.clientHeight
  if (canvas.width !== Math.round(w * k) || canvas.height !== Math.round(h * k)) { canvas.width = Math.round(w * k); canvas.height = Math.round(h * k) }
  const ctx = canvas.getContext('2d')
  ctx.setTransform(k, 0, 0, k, 0, 0)
  return [ctx, w, h]
}
function residents() {
  return Object.entries(state.save.caught).flatMap(([id, n]) =>
    Array.from({ length: Math.min(starsOf(n), fish[id].size > 40 ? 1 : 3) }, (_, i) => ({ id, gold: i === 0 && !!state.save.gold[id] })))
}
const stars = n => '★'.repeat(n) + `<span>${'★'.repeat(3 - n)}</span>`
function face(id, known = true, gold = false) {
  const canvas = document.createElement('canvas')
  canvas.width = 220; canvas.height = 150
  if (fish[id]) portrait(canvas, id, known, gold)
  else treasure(canvas, id)
  return canvas
}

export function home() {
  const { save } = state, t = taskOf(save), done = taskProgress(save), ready = claimable(save)
  $('coins').textContent = save.coins.toLocaleString('zh-CN')
  $('sound').textContent = sound ? '声音 开' : '声音 关'
  $('tank-note').textContent = kinds(save)
    ? `水族馆里有 ${kinds(save)} 种鱼，每次回港收 ${tickets(save)} 金币门票。`
    : '水族馆还空着。抓到的新鱼会自动住进来。'
  $('task').className = 'task' + (ready ? ' ready' : '')
  $('task').innerHTML = `<h2>${t.text}</h2><span class="reward">奖励 ${t.reward}</span>
    ${ready ? '<button id="claim">领取奖励</button>' : `<div class="bar" role="progressbar" aria-valuenow="${done}" aria-valuemax="${t.n}" aria-label="委托进度 ${done} / ${t.n}"><i style="width:${done / t.n * 100}%"></i></div>`}`
  if (ready) $('claim').onclick = () => { claim(save); keep(); tune(523, 659, 784); home() }
  $('start').textContent = '出发下潜'
  $('tab-up').setAttribute('aria-selected', state.tab === 'up')
  $('tab-book').setAttribute('aria-selected', state.tab === 'book')
  $('panel').className = state.tab === 'book' ? 'book' : ''
  $('panel').replaceChildren(...(state.tab === 'up' ? shop() : book()))
}
function shop() {
  return Object.entries(upgrades).map(([key, u]) => {
    const { save } = state, level = save.up[key], cost = price(save, key), row = document.createElement('div')
    const gain = cost === null ? '已经升满' : u.unit ? `${u.values[level]} → ${u.values[level + 1]} ${u.unit}` : ''
    row.className = 'up'
    row.innerHTML = `<h3>${u.name}<span class="pips" aria-label="${level} / ${u.cost.length} 级">${u.cost.map((_, i) => `<i class="${i < level ? 'on' : ''}"></i>`).join('')}</span></h3>
      <p>${u.text}${gain ? '，' + gain : ''}</p><button ${cost === null || save.coins < cost ? 'disabled' : ''}>${cost === null ? '满级' : cost.toLocaleString('zh-CN')}</button>`
    const b = row.querySelector('button')
    if (cost !== null) b.setAttribute('aria-label', `升级${u.name}，${cost} 金币`)
    b.onclick = () => {
      if (!buy(save, key)) return
      keep(); tune(440, 660); home()
      ;[...$('panel').children][Object.keys(upgrades).indexOf(key)].querySelector('button').focus()
    }
    return row
  })
}
function book() {
  return zones.flatMap(z => {
    const title = document.createElement('h2')
    const list = Object.entries(fish).filter(([, f]) => f.depth[0] >= z.from && f.depth[0] < z.to)
    title.textContent = `${z.name}　${list.filter(([id]) => state.save.caught[id]).length} / ${list.length}`
    return [title, ...list.map(([id, f]) => {
      const n = state.save.caught[id] ?? 0, card = document.createElement('article')
      card.append(face(id, n > 0))
      card.insertAdjacentHTML('beforeend', n
        ? `<h3>${f.name}</h3><div class="stars" aria-label="${starsOf(n)} 星">${stars(starsOf(n))}</div><p>抓到 ${n} 条${state.save.gold[id] ? `，金色 ${state.save.gold[id]} 条` : ''}</p><p>${f.text}</p>`
        : `<h3>？？？</h3><p>${f.depth[0]}～${f.depth[1]} 米</p><p>${f.net > 1 ? `需要 ${f.net} 级渔网` : '还没遇到'}</p>`)
      return card
    })]
  })
}
$('tab-up').onclick = () => { state.tab = 'up'; home() }
$('tab-book').onclick = () => { state.tab = 'book'; home() }
$('sound').onclick = () => { sound = !sound; store.set(SLOT + '-sound', sound ? 'on' : 'off'); home(); beep(660) }

// —— 弹窗 ——
function show(title, body, buttons) {
  modal.innerHTML = `<h2>${title}</h2><div>${body}</div><div class="go"></div>`
  for (const [label, act, main] of buttons) {
    const b = document.createElement('button')
    b.textContent = label
    if (main) b.className = 'main'
    b.onclick = () => { modal.close(); act?.() }
    modal.lastElementChild.append(b)
  }
  release()
  if (title === '休息一下' || title === '怎么玩') window.gameScreen?.addLeave(modal)
  if (!modal.open) modal.showModal()
  modal.querySelector('.main')?.focus({ preventScroll: true })
}
modal.addEventListener('close', () => { last = performance.now() })
modal.addEventListener('cancel', e => { if (modal.dataset.lock) e.preventDefault() })

// —— 下潜 ——
let pops = [], hintLeft = 0, lesson = 0, pointer = null
const keys = new Set()
const helm = $('helm')
let steering = null
function center() {
  steering = null
  helm.firstElementChild.style.transform = ''
  helm.classList.remove('steering')
}
function steer(e) {
  if (steering?.id !== e.pointerId) return
  const r = helm.getBoundingClientRect()
  const x = e.clientX - r.left - r.width / 2, y = e.clientY - r.top - r.height / 2
  const distance = Math.hypot(x, y), scale = Math.max(36, distance)
  steering.x = distance < 6 ? 0 : x / scale
  steering.y = distance < 6 ? 0 : y / scale
  helm.firstElementChild.style.transform = `translate(${steering.x * 34}px,${steering.y * 34}px)`
}
helm.onpointerdown = e => {
  if (steering || e.button) return
  helm.setPointerCapture(e.pointerId)
  state.auto = false
  pointer = null
  steering = { id: e.pointerId }
  helm.classList.add('steering')
  steer(e)
}
helm.onpointermove = steer
helm.onlostpointercapture = helm.onpointercancel = helm.onpointerup = e => {
  if (steering?.id === e.pointerId) center()
}
const release = () => { center(); pointer = null; keys.clear() }
function hint(text, secs = 3, bad = false) { $('hint').textContent = text; $('hint').classList.toggle('bad', bad); hintLeft = secs }

export function begin(seed) {
  state.dive = new Dive(state.save, seed)
  state.auto = false
  pops = []; release()
  lesson = state.save.dives === 0 ? 1 : 0
  $('home').hidden = true; $('sea').hidden = false
  const { sea } = state.dive
  if (lesson) hint(helm.offsetWidth ? '拖动左下摇杆，或按住海水移动' : '按住屏幕，潜艇就会往那边游', 99)
  else hint(sea.id === 'calm' ? '今天风平浪静，出发！' : `${sea.name}：${sea.text}`, 4)
  tune(392, 330, 262)
  last = performance.now()
}
$('start').onclick = () => begin()

function aim() {
  const d = state.dive
  let x = 0, y = 0
  if (keys.has('left')) x--
  if (keys.has('right')) x++
  if (keys.has('up')) y--
  if (keys.has('down')) y++
  if (x || y) { state.auto = false; return { x, y } }
  if (steering) return steering
  if (pointer) {
    const dx = pointer.x - state.at.x, dy = pointer.y - state.at.y, len = Math.hypot(dx, dy)
    return len < 14 ? { x: 0, y: 0 } : { x: dx / len * Math.min(1, len / 90), y: dy / len * Math.min(1, len / 90) }
  }
  return state.auto && d.left ? { x: 0, y: -1 } : { x: 0, y: 0 }
}
state.at = { x: 0, y: 0 }
const where = e => { const r = view.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top, id: e.pointerId } }
view.addEventListener('pointerdown', e => {
  if (e.button || steering) return
  pointer = where(e); state.auto = false
  try { view.setPointerCapture(e.pointerId) } catch { /* 合成事件没有真实指针 */ }
})
view.addEventListener('pointermove', e => { if (pointer?.id === e.pointerId) pointer = where(e) })
for (const type of ['pointerup', 'pointercancel']) view.addEventListener(type, e => { if (pointer?.id === e.pointerId) pointer = null })
view.addEventListener('contextmenu', e => e.preventDefault())
$('ascend').onclick = () => { if (state.dive?.left) { release(); state.auto = !state.auto } else hint('按住下方的海水，先往下潜', 3) }

const arrows = { ArrowLeft: 'left', KeyA: 'left', ArrowRight: 'right', KeyD: 'right', ArrowUp: 'up', KeyW: 'up', ArrowDown: 'down', KeyS: 'down' }
addEventListener('keydown', e => {
  if (!state.dive || modal.open || e.ctrlKey || e.metaKey) return
  if (arrows[e.code]) { keys.add(arrows[e.code]); e.preventDefault() }
  else if (e.code === 'Escape' || e.code === 'KeyP') { e.preventDefault(); pause() }
})
addEventListener('keyup', e => keys.delete(arrows[e.code]))
addEventListener('blur', release)
screen.orientation?.addEventListener('change', release)

function pause() {
  if (!state.dive || modal.open) return
  show('休息一下', '<p>潜艇停住了，氧气也不会减少。</p>', [['继续', null, true], ['重看玩法', () => how(true)]])
}
$('pause').onclick = pause
document.addEventListener('visibilitychange', () => { if (document.hidden) pause() })
function how() {
  show('怎么玩', `<ol class="how"><li>按住屏幕，潜艇就往那边游。用方向键也行。</li><li>碰到小鱼和宝贝，会自动装进船舱。</li><li>氧气用完之前回到水面，也可以点「返航」自动往上游。</li><li>卖掉收获，升级潜艇，下次潜得更深。</li></ol>`, [['知道了', null, true]])
}

const pop = (x, y, text, color = '#fff', size) => pops.push({ x, y, text, color, size, life: 1.2 })
const react = {
  catch(e) {
    beep(e.gold ? 880 : 520, .12, e.gold ? 1500 : 780)
    pop(e.x, e.y, (e.gold ? '金色！' : '') + '+' + e.n, e.gold ? '#ffd43b' : '#fff', e.gold ? 30 : 21)
    if (lesson === 2) { lesson = 3; hint('抓到了！继续找，上面的蓝条是氧气', 5) }
    else if (e.kind === 'fish' && !state.save.caught[e.id] && !state.dive.told[e.id]) { state.dive.told[e.id] = 1; hint(`第一次遇到${fish[e.id].name}！`, 3); tune(660, 880) }
  },
  bubble(e) { beep(300, .25, 900); pop(e.x, e.y, `氧气 +${e.n}`, '#8ff3ff') },
  ouch(e) { beep(180, .3, 70, .09, 'sawtooth'); pop(e.x, e.y, `氧气 −${e.n}`, '#ff9d8c', 26); hint(e.id === 'shark' ? '被鲨鱼撞了一下！' : '被水母蜇了一下，绕开它们', 3, true) },
  shark() { beep(110, .4, 160, .08, 'sawtooth'); hint('鲨鱼发现你了，快躲开！', 3, true) },
  big(e) { hint(`${e.name}太大了，需要 ${e.net} 级渔网`, 3) },
  full() { hint('船舱满了，更值钱的会自动换进来', 3) },
  pressure() { hint('水压太大，升级船壳才能继续往下', 3) },
  floor() { hint('到底了！下面是漆黑的海沟，以后再来', 4) },
  zone(e) { hint(`到达${e.zone.name}`, 4); tune(330, 440, 554) },
}

export function finish() {
  const { dive, save } = state, r = settle(save, dive)
  keep()
  state.dive = null
  $('sea').hidden = true; $('home').hidden = false
  home()
  r.rescued ? tune(330, 262) : tune(523, 659, 784, 1047)
  const items = r.items.length ? `<ul class="got">${r.items.map((g, i) => {
    const d = g.kind === 'fish' ? fish[g.id] : loot[g.id]
    const tag = g.gold ? '<span class="tag gold">金色</span>' : ''
    const more = r.news.includes(g.id) ? '<span class="tag">新朋友</span>' : r.stars.includes(g.id) ? '<span class="tag">升星</span>' : ''
    return `<li data-i="${i}"><span></span><span>${d.name} × ${g.count}${tag}${more}</span><b>${g.total}</b></li>`
  }).join('')}</ul>` : '<p>这次什么也没带回来，没关系，再试一次。</p>'
  show(r.rescued ? '氧气用完，被救回来了' : r.record ? `新纪录，${r.depth} 米！` : '平安回港', `
    <p>${r.rescued ? '收获只保住了一半，见到的鱼照样住进水族馆。' : r.record ? '第一次到这么深的地方。' : `最深到了 ${r.depth} 米。`}</p>${items}
    <div class="sum"><span>卖掉收获${r.rescued ? '（一半）' : ''}</span><b>${r.sale}</b><span>水族馆门票</span><b>${r.tickets}</b><span class="all">一共</span><b class="all">${r.total}</b></div>`,
  [['回港口', null, true]])
  r.items.forEach((g, i) => modal.querySelector(`[data-i="${i}"] span`).replaceWith(face(g.id, true, g.gold)))
}

function hud() {
  const d = state.dive, left = Math.ceil(d.air), air = $('air')
  air.firstElementChild.style.width = d.air / d.maxAir * 100 + '%'
  air.lastElementChild.textContent = `氧气 ${left} 秒`
  air.setAttribute('aria-valuenow', left); air.setAttribute('aria-valuemax', d.maxAir)
  air.classList.toggle('low', d.hurry)
  $('depth').textContent = `${Math.floor(d.depth)} 米`
  $('hold').textContent = `船舱 ${d.used}/${d.hold}`
  $('hold').classList.toggle('full', d.used >= d.hold)
  $('worth').textContent = `价值 ${d.worth}`
  $('ascend').textContent = d.hurry && !state.auto ? '该返航了！' : state.auto ? '返航中…' : '返航'
  $('ascend').classList.toggle('call', d.hurry && !state.auto)
  $('ascend').classList.toggle('on', state.auto)
}
export function tick(dt) {
  clock += dt
  if (!state.dive) {
    const [ctx, w, h] = fit($('tank'))
    tank(ctx, w, h, residents(), still.matches ? 3 : clock)
    return
  }
  const d = state.dive
  if (!modal.open) {
    for (let left = dt; left > 0 && !d.done; left -= 1 / 60) d.step(Math.min(left, 1 / 60), aim())
    for (const e of d.events.splice(0)) react[e.type]?.(e)
    for (const p of pops) p.life -= dt
    pops = pops.filter(p => p.life > 0)
    if ((hintLeft -= dt) <= 0) $('hint').textContent = ''
    if (lesson === 1 && d.depth > 9) { lesson = 2; hint('碰到小鱼就能抓住', 99) }
    if (lesson === 3 && d.hurry) { lesson = 0; hint('氧气不多了，点「返航」回到水面', 8) }
    if (d.done) { finish(); return }
  }
  const [ctx, w, h] = fit(view)
  state.at = scene(ctx, w, h, d, clock, pops)
  hud()
}
function frame(now) {
  const dt = Math.max(0, Math.min(.1, (now - last) / 1000))
  last = now
  tick(dt)
  requestAnimationFrame(frame)
}

home()
if (state.save.dives === 0) how()
requestAnimationFrame(frame)
