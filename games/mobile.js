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
  let timer
  function refresh() {
    const active = Boolean(native() || body.classList.contains('immersive'))
    body.classList.toggle('expanded', active)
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
  async function toggle() {
    notice.remove()
    if (native()) {
      try { await (document.exitFullscreen || document.webkitExitFullscreen).call(document) } catch {}
    } else if (body.classList.contains('immersive')) {
      body.classList.remove('immersive')
    } else {
      try {
        await (root.requestFullscreen || root.webkitRequestFullscreen).call(root, { navigationUI: 'hide' })
      } catch {
        body.classList.add('immersive')
        notice.textContent = '浏览器未允许全屏，已切换紧凑布局'
        ;(document.querySelector('dialog[open]') || body).append(notice)
        clearTimeout(timer)
        timer = setTimeout(() => notice.remove(), 2600)
      }
    }
    refresh()
  }
  window.gameScreen = { toggle }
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
