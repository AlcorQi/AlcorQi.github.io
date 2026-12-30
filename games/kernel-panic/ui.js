import { Kernel, CELLS, SLOTS, UNLOCK, PENALTY, clock } from './engine.js'
import { player, speaker } from './music.js'

const $ = id => document.getElementById(id)
const el = (tag, cls = '', html = '') => {
  const node = document.createElement(tag)
  node.className = cls
  node.innerHTML = html
  return node
}

// —— 像素图标：8×8 位图，每行一个十六进制字节 ——
const looks = {
  note:    ['#ffd83d', '7e425a425a427e00'],
  music:   ['#ff93b8', '3f21212163e7c600'],
  chat:    ['#83db6c', '7effdbff7e306000'],
  mail:    ['#7fe0e4', 'ffc3a5998181ff00'],
  browser: ['#6db4ff', '3c5a99ffff995a3c'],
  game:    ['#c39bff', '24187edbffbda518'],
  update:  ['#ff9f52', '1818187e3c1881ff'],
}
function icon(key) {
  let d = ''
  looks[key][1].match(/../g).forEach((hex, y) => {
    const row = parseInt(hex, 16)
    for (let x = 0; x < 8; x++) if (row >> (7 - x) & 1) d += `M${x} ${y}h1v1h-1z`
  })
  return `<svg viewBox="0 0 8 8" shape-rendering="crispEdges" aria-hidden="true"><path d="${d}"/></svg>`
}
const who = p => `<span class="who">${icon(p.key)}<span>${p.name}</span></span>`
const bar = '<span class="patience"><i></i></span>'

// —— 状态 ——
const store = {
  get(k) { try { return localStorage.getItem('kernel-panic-' + k) } catch { return null } },
  set(k, v) { try { localStorage.setItem('kernel-panic-' + k, v) } catch { /* 存储不可用时只是不留纪录 */ } },
}
export let game = new Kernel()
let best = Number(store.get('best')) || 0
let sound = store.get('sound') !== 'off', music = store.get('music') !== 'off'
let killing = false, hintUntil = 0, last = performance.now()
const modal = $('modal'), over = $('over'), mem = $('mem')
const cards = new Map(), blocks = new Map()

// —— 声音 ——
let audio
function beep(freq, len = .08, type = 'square', vol = .035, delay = 0) {
  if (!sound) return
  try {
    audio ??= new AudioContext()
    if (audio.state === 'suspended') audio.resume()
    const o = audio.createOscillator(), v = audio.createGain(), t = audio.currentTime + delay
    o.type = type; o.frequency.value = freq
    v.gain.setValueAtTime(vol * 2.5, t); v.gain.exponentialRampToValueAtTime(.0001, t + len)
    o.connect(v).connect(speaker(audio)); o.start(t); o.stop(t + len)
  } catch { /* 没有音频设备也能玩 */ }
}
// 背景音乐：点过一次页面后开始，一直循环；暂停、结算时变轻，不会断
let band
function accompany() {
  if (audio?.state !== 'running' || !music && !band) return
  try { band ??= player(audio); band.update(!music ? 0 : modal.open || !over.hidden ? .75 : 1) } catch { /* 没有音乐也能玩 */ }
}
setInterval(accompany, 200)
document.addEventListener('click', () => {
  if (!music) return
  try {
    audio ??= new AudioContext()
    if (audio.state !== 'running') audio.resume().catch(() => {})
  } catch { /* 同上 */ }
}, true)
const tune = (notes, len, type) => notes.forEach((f, i) => beep(f, len, type, .04, i * len * .8))

// —— 提示栏 ——
function say(text, bad = false, secs = 4) {
  $('hint').textContent = text
  $('hint').classList.toggle('bad', bad)
  hintUntil = game.time + secs
}
function idleHint() {
  if (game.phase === 'boot') {
    const p = game.procs[0]
    return p.at === null ? `点一下「${p.name}」，把它放进内存。` : `再点内存里的「${p.name}」，交给 CPU 运行。`
  }
  if (killing) return '选一个要终止的程序。再点一次按钮取消。'
  return '点队列里的程序放进内存，再点内存里的程序交给 CPU。先救快没耐心的。'
}

// —— 固定骨架 ——
const slots = Array.from({ length: SLOTS }, () => $('queue').appendChild(el('div', 'slot')))
const cores = UNLOCK.map((t, i) => {
  const b = $('cores').appendChild(el('button', 'core empty'))
  b.onclick = e => { if (!swallow(e)) tapCore(i) }
  grab(b, () => game.get(game.cores[i].pid))
  return { b, state: '' }
})

// —— 操作 ——
function setKilling(on) {
  killing = on && game.phase === 'day'
  $('kill').setAttribute('aria-pressed', killing)
  document.body.classList.toggle('killing', killing)
  hintUntil = 0
}
function tapQueue(id) {
  if (killing) { game.kill(id); setKilling(false) } else game.load(id)
}
function tapBlock(id) {
  if (killing) { game.kill(id); setKilling(false); return }
  const p = game.get(id)
  if (p && p.core !== null) game.stop(p.core)
  else game.run(id)
}
function tapCore(i) {
  const id = game.cores[i].pid
  if (id === null) return
  if (killing) { game.kill(id); setKilling(false) } else game.stop(i)
}

// —— 拖动：队列→内存指定位置，内存→指定核心，任意→终止 ——
let drag = null, dragged = false
const swallow = e => dragged && e.detail !== 0   // 拖完松手产生的那次点击不算
function grab(node, find) {
  node.addEventListener('pointerdown', e => {
    dragged = false
    const p = find()
    if (!p || e.button || killing || modal.open) return
    drag = { id: p.id, node, x: e.clientX, y: e.clientY, pointer: e.pointerId, live: false }
  })
}
addEventListener('pointermove', e => {
  if (!drag || e.pointerId !== drag.pointer) return
  const p = game.get(drag.id)
  if (!p) return endDrag()
  if (!drag.live) {
    if (Math.hypot(e.clientX - drag.x, e.clientY - drag.y) < 8) return
    drag.live = dragged = true
    drag.node.classList.add('dragging')
    drag.float = document.body.appendChild(el('div', 'drag', icon(p.key) + p.name))
    drag.float.style.setProperty('--c', looks[p.key][0])
    drag.float.style.width = mem.clientWidth / CELLS * p.size + 'px'
    if (p.at === null) drag.ghost = mem.appendChild(el('div', 'ghost'))
  }
  drag.float.style.transform = `translate(${e.clientX - drag.float.offsetWidth / 2}px,${e.clientY - 60}px)`
  aim(e.clientX, e.clientY, p)
})
function aim(x, y, p) {
  const under = document.elementFromPoint(x, y)
  const core = cores.findIndex(c => c.b.contains(under))
  drag.kill = $('kill').contains(under) && game.phase === 'day'
  drag.core = p.at !== null && core >= 0 && core < game.online ? core : -1
  drag.at = -1
  $('kill').classList.toggle('over', drag.kill)
  cores.forEach((c, i) => c.b.classList.toggle('over', i === drag.core))
  if (!drag.ghost) return
  const box = mem.getBoundingClientRect()
  const inside = x > box.left - 20 && x < box.right + 20 && y > box.top - 24 && y < box.bottom + 24
  drag.ghost.hidden = !inside
  if (!inside) return
  const at = Math.max(0, Math.min(CELLS - p.size, Math.round((x - box.left) / box.width * CELLS - p.size / 2)))
  const ok = game.fits(p.size, at) && !game.defragging
  drag.at = ok ? at : -1
  drag.ghost.classList.toggle('no', !ok)
  drag.ghost.style.left = at / CELLS * 100 + '%'
  drag.ghost.style.width = p.size / CELLS * 100 + '%'
}
function endDrag(drop = false) {
  const d = drag
  drag = null
  if (!d?.live) return
  d.node.classList.remove('dragging')
  d.float.remove()
  d.ghost?.remove()
  $('kill').classList.remove('over')
  cores.forEach(c => c.b.classList.remove('over'))
  if (!drop) return
  if (d.kill) game.kill(d.id)
  else if (d.core >= 0) game.run(d.id, d.core)
  else if (d.at >= 0) game.load(d.id, d.at)
  paint()
}
addEventListener('pointerup', e => { if (drag?.pointer === e.pointerId) endDrag(true) })
addEventListener('pointercancel', e => { if (drag?.pointer === e.pointerId) endDrag() })

// —— 绘制 ——
function mood(node, p) {
  const r = p.patience / p.max
  node.classList.toggle('mid', r < .55 && r >= .28)
  node.classList.toggle('low', r < .28)
  node.querySelector('.patience i').style.transform = `scaleX(${Math.max(0, r)})`
}
function sync(map, list, make) {
  for (const [id, node] of map) if (!list.some(p => p.id === id)) { node.remove(); map.delete(id) }
  for (const p of list) if (!map.has(p.id)) map.set(p.id, make(p))
}
const text = (node, value) => { if (node.textContent !== value) node.textContent = value }

function paint() {
  const g = game, queue = g.queue, loaded = g.loaded, free = g.free()

  sync(cards, queue, p => {
    const b = el('button', 'card', `${who(p)}<span class="pips">${'<i></i>'.repeat(p.size)}</span><span class="need"><span>占 ${p.size} 格</span><span>跑 ${p.work} 秒</span></span>${bar}`)
    b.style.setProperty('--c', looks[p.key][0])
    b.onclick = e => { if (!swallow(e)) { tapQueue(p.id); paint() } }
    grab(b, () => game.get(p.id))
    slots[p.slot].append(b)
    return b
  })
  for (const p of queue) {
    mood(cards.get(p.id), p)
    cards.get(p.id).classList.toggle('call', g.phase === 'boot')
  }

  sync(blocks, loaded, p => {
    const b = el('button', 'block' + (p.size < 4 ? ' tiny' : ''), `${who(p)}<span class="rest"></span>${bar}`)
    b.style.setProperty('--c', looks[p.key][0])
    b.style.width = p.size / CELLS * 100 + '%'
    b.onclick = e => { if (!swallow(e)) { tapBlock(p.id); paint() } }
    grab(b, () => game.get(p.id))
    mem.append(b)
    return b
  })
  for (const p of loaded) {
    const b = blocks.get(p.id), running = p.core !== null
    b.style.left = p.at / CELLS * 100 + '%'
    b.classList.toggle('running', running)
    b.classList.toggle('call', g.phase === 'boot')
    text(b.querySelector('.rest'), running ? 'CPU' + (p.core + 1) : Math.ceil(p.left) + '秒')
    b.setAttribute('aria-label', `${p.name}，${running ? '正在 CPU ' + (p.core + 1) + ' 运行' : '等待运行'}，还需 ${Math.ceil(p.left)} 秒`)
    mood(b, p)
  }

  cores.forEach((c, i) => {
    const p = g.get(g.cores[i].pid), locked = i >= g.online
    const state = locked ? 'locked' : p ? 'p' + p.id : 'empty'
    if (c.state !== state) {
      c.state = state
      c.b.className = 'core' + (p ? '' : ' empty') + (locked ? ' locked' : '')
      c.b.disabled = locked
      c.b.style.setProperty('--c', p ? looks[p.key][0] : '')
      c.b.innerHTML = p
        ? `<span class="tag"><span>CPU ${i + 1}</span><span class="rest"></span></span>${who(p)}<span class="progress"><i></i></span>${bar}`
        : `<span class="tag">CPU ${i + 1}</span><span class="idle">${locked ? clock(UNLOCK[i]) + ' 上线' : '空闲'}</span>`
    }
    if (!p) return
    text(c.b.querySelector('.rest'), g.defragging ? '等内存' : g.cores[i].warm > 0 ? '切换中' : `剩 ${Math.ceil(p.left)} 秒`)
    c.b.querySelector('.progress i').style.transform = `scaleX(${1 - Math.max(0, p.left) / p.work})`
    mood(c.b, p)
    c.b.setAttribute('aria-label', `CPU ${i + 1}：${p.name}，点一下换下来`)
  })

  const health = Math.ceil(g.stability)
  text($('stability'), String(health))
  $('meter').firstElementChild.style.width = g.stability + '%'
  $('meter').setAttribute('aria-valuenow', health)
  text($('score'), String(g.score))
  text($('clock'), clock(g.time))
  text($('queue-count'), `${queue.length} / ${SLOTS}`)
  text($('mem-count'), `空闲 ${free} / ${CELLS} 格`)
  text($('defrag'), g.defragging ? '整理中…' : '整理内存')
  $('defrag').disabled = g.phase !== 'day' || g.defragging || !g.nextMove()
  $('kill').disabled = g.phase !== 'day'
  document.body.classList.toggle('danger', g.stability < 35)
  document.body.classList.toggle('defragging', g.defragging)
  if (g.phase === 'boot' || g.time >= hintUntil) {
    text($('hint'), idleHint())
    $('hint').classList.remove('bad')
  }
}

// —— 引擎事件 → 反馈 ——
function restart(node, cls) { node.classList.remove(cls); void node.offsetWidth; node.classList.add(cls) }
function hurt(e, message) {
  text($('delta'), '−' + e.cost)
  restart($('delta'), 'show')
  restart(document.querySelector('main'), 'hit')
  say(`${message} 稳定度 −${e.cost}`, true)
}
const react = {
  spawn: () => beep(520, .04),
  load: () => beep(330, .06),
  run: () => beep(440, .06),
  stop: () => beep(250, .06),
  move: () => beep(180, .05),
  done(e) { tune([660, 880], .08); if (game.count.done === 1) say('跑完了，内存自动释放。等太久的程序会崩溃，先救快没耐心的。', false, 7) },
  busy: () => say('正在整理内存，稍等一下再放。', true, 2),
  nofit(e) {
    beep(140, .14)
    if (e.fragmented) { say(`空格够放「${e.name}」，但没有连在一起。可以整理内存。`, true); restart($('defrag'), 'call'); setTimeout(() => $('defrag').classList.remove('call'), 2600) }
    else say(`内存不够放「${e.name}」。等一个程序跑完，或终止一个。`, true)
  },
  defrag: () => say('整理内存中，CPU 会暂停。', false, 2),
  unlock(e) { tune([523, 659, 784], .1); say(`第 ${e.core} 个核心上线了，程序也会来得更快。`, false, 6) },
  crash(e) { beep(110, .3, 'sawtooth', .05); hurt(e, `「${e.name}」等太久，崩溃了。`) },
  reject(e) { beep(150, .25, 'sawtooth', .05); hurt(e, `队列满了，「${e.name}」进不来。`) },
  kill(e) { beep(200, .12, 'sawtooth'); hurt(e, `终止了「${e.name}」。`) },
  panic: () => { beep(80, 1, 'sawtooth', .06); finish() },
  off: () => { tune([784, 659, 523, 392], .22, 'triangle'); finish() },
}
function drain() {
  for (const e of game.events.splice(0)) react[e.type]?.(e)
}

// —— 结算 ——
const causes = {
  crash: ['PROCESS_STARVATION', '程序等太久崩溃', '下次试试：CPU 上的程序会恢复耐心，可以把它换下来，先跑快崩溃的那个。'],
  reject: ['QUEUE_OVERFLOW', '队列塞满', '下次试试：内存放不下时先整理，或早点终止一个又大又慢的程序。'],
  kill: ['KILLED_TOO_MANY', '你亲手终止了太多程序', '下次试试：能整理内存就先整理，把终止留给最占地方的程序。'],
}
function finish() {
  endDrag()
  setKilling(false)
  const g = game, r = g.report(), won = g.phase === 'off', record = r.score > best
  if (record) { best = r.score; store.set('best', best) }
  const [code, why, tip] = causes[r.cause]
  const stats = [['得分', r.score], ['完成', r.done], ['没跑成', r.crash + r.reject], ['终止', r.kill]]
  over.className = won ? 'off' : 'panic'
  over.innerHTML = `<div class="sheet">
    <h2>${won ? '现在可以安全地关闭计算机了。' : '内核危机'}</h2>
    <p>${won
      ? `撑到了 18:00。完成率 ${Math.floor(r.rate * 100)}%，评级 ${r.grade}。`
      : `系统在 ${clock(g.time)} 停止运行。<br>主要原因：${why}<br>停止代码：${code}`}</p>
    <dl>${stats.map(([k, v]) => `<dt>${k}</dt>`).join('')}${stats.map(([k, v]) => `<dd>${v}</dd>`).join('')}</dl>
    <p>${record ? '新纪录！' : `最高分 ${best}`}</p>
    ${won ? '' : `<ul>${g.log.filter(l => l.cost).slice(-5).map(l => `<li><span>${l.at}</span><span>${l.text}</span><span>−${l.cost}</span></li>`).join('')}</ul><p>${tip}</p>`}
    <div class="go"><button id="again">重新启动</button><a href="../../index.html#games">返回作品集</a></div>
  </div>`
  over.hidden = false
  $('again').onclick = reboot
  // 稍等再给焦点，避免玩家正在猛按时误触
  $('again').disabled = true
  setTimeout(() => { if ($('again')) { $('again').disabled = false; $('again').focus() } }, 700)
}
function reboot() {
  endDrag()
  over.hidden = true
  over.innerHTML = ''
  if (modal.open) modal.close()
  game = new Kernel()
  hintUntil = 0
  setKilling(false)
  last = performance.now()
  paint()
}

// —— 对话框 ——
function show(title, body, buttons) {
  endDrag()
  modal.innerHTML = `<h2>${title}</h2><div class="body">${body}<div class="row"></div></div>`
  for (const [label, action, cls] of buttons) {
    const b = modal.querySelector('.row').appendChild(el('button', cls ?? '', label))
    b.onclick = () => { modal.close(); action?.() }
  }
  if (title === '内核危机' || title === '已暂停') {
    window.gameScreen?.addLandscapeButton(modal.querySelector('.row'))
    window.gameScreen?.addLeave(modal.querySelector('.body'))
  }
  if (!modal.open) modal.showModal()
  modal.querySelector('.primary')?.focus()
  document.body.classList.add('paused')
}
modal.addEventListener('close', () => { last = performance.now(); document.body.classList.remove('paused') })
const rules = `<p>你是操作系统。让程序都有机会运行，撑到 18:00 下班。</p>
  <ol>
    <li>点<b>队列</b>里的程序，放进内存。它需要一段连着的空格。</li>
    <li>点<b>内存</b>里的程序，交给 CPU。跑完就离开，腾出内存。</li>
    <li>彩色细条是<b>耐心</b>。等待时减少，运行时恢复，见底就崩溃。</li>
  </ol>`
const more = `<p>点正在运行的程序，可以把它换下来。核心都忙时点一个等待的程序，会换下耐心最足的那个。</p>
  <p>也可以拖动：把程序拖到内存的指定位置、指定的 CPU，或「终止程序」上。</p>
  <p>整理内存会把空格并到一起，期间 CPU 暂停。终止程序扣 ${PENALTY.kill} 点稳定度，比崩溃的 ${PENALTY.crash} 点便宜。</p>
  <p>键盘：<kbd>1</kbd>–<kbd>6</kbd> 放入内存，<kbd>D</kbd> 整理，<kbd>K</kbd> 终止，<kbd>空格</kbd> 暂停。</p>`
function pause() {
  if (modal.open || !game.playing) return
  show('已暂停', `<p>${clock(game.time)} · 完成 ${game.count.done} 个程序 · 最高分 ${best}</p>`,
    [['继续', null, 'primary'], ['重新开始', reboot]])
}
$('pause').onclick = pause
$('help').onclick = () => { if (game.playing) show('玩法', rules + more, [['知道了', null, 'primary']]) }
$('defrag').onclick = () => { game.defrag(); paint() }
$('kill').onclick = () => { setKilling(!killing); paint() }
function showSound() { text($('sound'), sound ? '声音 开' : '声音 关'); $('sound').setAttribute('aria-pressed', sound) }
function showMusic() { text($('music'), music ? '音乐 开' : '音乐 关'); $('music').setAttribute('aria-pressed', music) }
$('music').onclick = () => { music = !music; store.set('music', music ? 'on' : 'off'); showMusic(); accompany() }
$('sound').onclick = () => { sound = !sound; store.set('sound', sound ? 'on' : 'off'); showSound(); beep(660) }

document.addEventListener('visibilitychange', () => { if (document.hidden && game.phase === 'day') pause() })
document.addEventListener('keydown', e => {
  if (e.repeat || e.ctrlKey || e.metaKey || e.altKey || modal.open || !game.playing) return
  if (e.code === 'Space') { e.preventDefault(); pause() }
  else if (e.code === 'KeyD') game.defrag()
  else if (e.code === 'KeyK') setKilling(!killing)
  else if (e.code === 'Escape') { endDrag(); setKilling(false) }
  else if (/^(Digit|Numpad)[1-6]$/.test(e.code)) {
    const p = game.queue.find(q => q.slot === e.code.at(-1) - 1)
    if (p) tapQueue(p.id)
  } else return
  paint()
})
// 空格统一留给暂停：不让它同时触发当前聚焦的按钮
document.addEventListener('keyup', e => { if (e.code === 'Space' && !modal.open && game.playing) e.preventDefault() })

function frame(now) {
  let dt = Math.max(0, Math.min(.1, (now - last) / 1000))
  last = now
  if (!modal.open && over.hidden) {
    while (dt > 0) { const s = Math.min(dt, 1 / 60); game.step(s); dt -= s }
    drain()
    paint()
  }
  requestAnimationFrame(frame)
}

showSound()
showMusic()
paint()
show('内核危机', rules + (best ? `<p>最高分 ${best}</p>` : ''), [['开机', null, 'primary']])
requestAnimationFrame(frame)
