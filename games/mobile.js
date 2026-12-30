// Shared controls live in each game's own toolbar, away from play surfaces.
(() => {
  const body = document.body
  const game = body.dataset.game
  const root = document.documentElement
  const native = () => document.fullscreenElement || document.webkitFullscreenElement
  const controls = []
  const notice = document.createElement('div')
  notice.className = 'screen-notice'
  notice.setAttribute('role', 'status')
  const mobile = matchMedia('(any-pointer: coarse)').matches || new URLSearchParams(location.search).has('touch')
  const portrait = matchMedia('(orientation: portrait)')
  let timer, lockRequested = false
  function message(text) {
    notice.textContent = text
    const host = document.querySelector('dialog[open]') || body
    host.append(notice)
    clearTimeout(timer)
    timer = setTimeout(() => notice.remove(), 3200)
  }
  function refresh() {
    const active = Boolean(native() || body.classList.contains('immersive'))
    if (!active && lockRequested) {
      lockRequested = false
      try { screen.orientation.unlock() } catch {}
    }
    body.classList.toggle('expanded', active)
    for (const button of document.querySelectorAll('.landscape-play')) {
      button.textContent = active ? '退出全屏' : '横屏游玩'
    }
    for (const button of controls) {
      button.setAttribute('aria-pressed', String(active))
      button.title = active ? '退出全屏' : '全屏'
      button.setAttribute('aria-label', button.title)
      button.firstChild.firstChild.setAttribute('d', active
        ? 'M9 3v6H3m12-6v6h6M9 21v-6H3m12 6v-6h6'
        : 'M3 9V3h6m6 0h6v6M3 15v6h6m6 0h6v-6')
    }
    if (active && game !== 'shadow-alibi') window.scrollTo(0, 0)
  }
  async function enter(landscape = false) {
    notice.remove()
    if (!native() && !body.classList.contains('immersive')) {
      try {
        if (root.requestFullscreen) await root.requestFullscreen({ navigationUI: 'hide' })
        else await root.webkitRequestFullscreen()
      } catch {
        body.classList.add('immersive')
        if (!landscape) message('浏览器未允许全屏，已切换紧凑布局')
      }
    }
    refresh()
    if (!landscape || !portrait.matches) return
    if (native() && screen.orientation?.lock) {
      lockRequested = true
      try {
        await screen.orientation.lock('landscape')
        return
      } catch { lockRequested = false }
    }
    if (portrait.matches) message('请关闭系统竖屏锁定，再把手机横过来')
  }
  async function toggle() {
    notice.remove()
    if (native()) {
      try { await (document.exitFullscreen || document.webkitExitFullscreen).call(document) } catch {}
    } else if (body.classList.contains('immersive')) {
      body.classList.remove('immersive')
    } else return enter()
    refresh()
  }
  function addLandscapeButton(host) {
    if (!mobile) return
    const button = document.createElement('button')
    button.className = 'landscape-play'
    button.type = 'button'
    button.textContent = body.classList.contains('expanded') ? '退出全屏' : '横屏游玩'
    button.onclick = () => body.classList.contains('expanded') ? toggle() : enter(true)
    host.append(button)
    host.closest('.prefs')?.classList.add('wide-play')
  }
  // 弹窗打开时，左上角的返回链接还看得见却被盖住。点到它的位置就照样返回
  document.addEventListener('click', e => {
    const dialog = e.target
    if (dialog.tagName !== 'DIALOG' || !dialog.open) return
    const box = dialog.getBoundingClientRect(), hit = (r, pad) => e.clientX >= r.left - pad && e.clientX <= r.right + pad && e.clientY >= r.top - pad && e.clientY <= r.bottom + pad
    if (hit(box, 0)) return
    const back = document.querySelector('header a[href$="index.html#games"]')
    if (back?.offsetParent && hit(back.getBoundingClientRect(), 6)) location.href = back.href
  })
  // 在弹窗末尾放一个返回主页的按钮
  function addLeave(host) {
    const link = document.createElement('a')
    link.className = 'leave'
    link.href = '../../index.html#games'
    link.textContent = '‹ 返回作品集'
    host.append(link)
  }
  window.gameScreen = { toggle, addLandscapeButton, addLeave }
  portrait.addEventListener('change', () => notice.remove())
  if (mobile && portrait.matches && ['home-for-dinner', 'zombie-vs-plant'].includes(game)) {
    const guide = document.createElement('dialog')
    guide.className = 'turn-guide'
    guide.setAttribute('aria-labelledby', 'turn-heading')
    const dinner = game === 'home-for-dinner'
    guide.innerHTML = `
      <svg width="92" height="78" viewBox="0 0 92 78" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" aria-hidden="true">
        <path d="M20 28a27 27 0 0 1 44-14m-1-9 2 11-11-1"/>
        <g class="turn-device"><rect x="16" y="30" width="60" height="34" rx="7"/><path d="M69 43v8M26 47h10m-5-5v10"/><circle cx="53" cy="50" r="1.5"/><circle cx="59" cy="44" r="1.5"/></g>
      </svg>
      <small>${dinner ? '回家吃饭' : '僵尸大战植物'}</small>
      <h2 id="turn-heading">横过手机，体验更佳</h2>
      <p>${dinner ? '左手控制摇杆，右手抓、蹲、跳。' : '左手控制方向，右手点按啃咬。'}<br>横屏可以看清两侧的场景。</p>
      <button type="button">全屏开始</button><button type="button">继续竖屏</button>`
    body.append(guide)
    const [start, skip] = guide.querySelectorAll('button')
    const dismiss = () => guide.close()
    start.onclick = () => { dismiss(); enter(true) }
    skip.onclick = dismiss
    const rotate = () => { if (!portrait.matches) dismiss() }
    portrait.addEventListener('change', rotate)
    guide.onclose = () => {
      portrait.removeEventListener('change', rotate)
      guide.remove()
    }
    guide.showModal()
  }
  document.addEventListener('fullscreenchange', refresh)
  document.addEventListener('webkitfullscreenchange', refresh)
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape' && body.classList.contains('immersive')) toggle()
  })
  const hosts = {
    'home-for-dinner': 'body',
    'deep-dive': 'header,.hud .line',
    'kernel-panic': '.tools',
    'zombie-vs-plant': '.top-actions',
    'infinite-defense': 'header nav',
    'shadow-alibi': '.top-right',
    'xiangqi': '.topbar'
  }
  document.querySelectorAll(hosts[game]).forEach(host => {
    const button = document.createElement('button')
    button.className = 'screen-toggle'
    button.type = 'button'
    button.innerHTML = '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path/></svg>'
    button.onclick = toggle
    host.append(button)
    controls.push(button)
  })
  refresh()
  if (game === 'shadow-alibi') {
    const nav = document.createElement('nav')
    nav.className = 'case-nav'
    nav.setAttribute('aria-label', '案件导航')
    for (const [label, name] of [['地图','map'], ['行动','action'], ['时间线','timeline'], ['证据','evidence']]) {
      const button = document.createElement('button')
      button.textContent = label
      button.onclick = () => document.querySelector('.' + name + '-panel').scrollIntoView({ block: 'start' })
      nav.append(button)
    }
    document.querySelector('.dashboard').before(nav)
  }
})()
