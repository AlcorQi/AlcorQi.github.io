// 规则引擎：不碰 DOM，方便用 Node 直接测试。
export const CELLS = 16        // 内存格数
export const SLOTS = 6         // 队列容量
export const DAY = 300         // 一局秒数，对应 09:00 到 18:00
export const SWITCH = 0.35     // 换上 CPU 时的切换开销
export const MOVE = 0.5        // 整理内存时，每挪一个程序的耗时
export const UNLOCK = [0, 50, 500 / 3]   // 三个核心的上线时间：开局、10:30、14:00
export const HEAL = 0.5         // 每完成一个程序恢复的稳定度
export const PENALTY = { crash: 9, reject: 6, kill: 4 }

export const types = {
  note:    { name: '记事本', size: 2, work: 4, patience: 15 },
  music:   { name: '播放器', size: 2, work: 7, patience: 10 },
  chat:    { name: '聊天',   size: 3, work: 6, patience: 14 },
  mail:    { name: '邮件',   size: 3, work: 8, patience: 24 },
  browser: { name: '浏览器', size: 5, work: 10, patience: 24 },
  game:    { name: '游戏',   size: 6, work: 11, patience: 20 },
  update:  { name: '更新',   size: 4, work: 15, patience: 40 },
}

// 出场顺序：[开始时间, 候选程序]
const POOLS = [
  [0,   ['note', 'note', 'chat', 'music']],
  [28,  ['note', 'chat', 'music', 'mail', 'browser']],
  [90,  ['note', 'chat', 'music', 'mail', 'browser', 'game', 'update']],
]
// 新程序的平均间隔：[时间, 秒]
const PACE = [[0, 6.8], [48, 5.3], [60, 3.9], [160, 3.6], [175, 2.87], [240, 2.52], [300, 2.35]]

export function pace(t) {
  for (let i = 1; i < PACE.length; i++) {
    const [t0, v0] = PACE[i - 1], [t1, v1] = PACE[i]
    if (t <= t1) return v0 + (v1 - v0) * (t - t0) / (t1 - t0)
  }
  return PACE.at(-1)[1]
}

export function clock(t) {
  const m = 540 + Math.floor(Math.min(t, DAY) * 540 / DAY + 1e-6)
  return String(Math.floor(m / 60)).padStart(2, '0') + ':' + String(m % 60).padStart(2, '0')
}

function random(seed) {
  return () => {
    seed = seed + 0x6D2B79F5 | 0
    let t = Math.imul(seed ^ seed >>> 15, 1 | seed)
    t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t
    return ((t ^ t >>> 14) >>> 0) / 4294967296
  }
}

export class Kernel {
  constructor(seed = Date.now()) {
    this.rnd = random(seed)
    this.phase = 'boot'          // boot → day → panic | off
    this.time = 0
    this.stability = 100
    this.score = 0
    this.procs = []
    this.cores = UNLOCK.map(() => ({ pid: null, warm: 0 }))
    this.online = 1
    this.defragging = false
    this.moveIn = 0
    this.count = { done: 0, crash: 0, reject: 0, kill: 0 }
    this.log = []
    this.events = []
    this.nextId = 1
    this.nextSpawn = 2.5
    this.spawn('note')
  }

  // —— 查询 ——
  get(id) { return this.procs.find(p => p.id === id) }
  get queue() { return this.procs.filter(p => p.at === null) }
  get loaded() { return this.procs.filter(p => p.at !== null).sort((a, b) => a.at - b.at) }
  get playing() { return this.phase === 'boot' || this.phase === 'day' }
  cells() {
    const map = Array(CELLS).fill(null)
    for (const p of this.procs) if (p.at !== null) map.fill(p.id, p.at, p.at + p.size)
    return map
  }
  free() { return this.cells().filter(c => c === null).length }
  fits(size, at) {
    return at >= 0 && at + size <= CELLS && this.cells().slice(at, at + size).every(c => c === null)
  }
  firstFit(size) {
    for (let at = 0; at + size <= CELLS; at++) if (this.fits(size, at)) return at
    return -1
  }
  nextMove() {
    let end = 0
    for (const p of this.loaded) {
      if (p.at > end) return { p, to: end }
      end = p.at + p.size
    }
    return null
  }

  // —— 玩家操作 ——
  load(id, at) {
    const p = this.get(id)
    if (!this.playing || !p || p.at !== null) return false
    if (this.defragging) { this.emit('busy', p); return false }
    const spot = at ?? this.firstFit(p.size)
    if (!this.fits(p.size, spot)) {
      if (at === undefined) this.emit('nofit', p, { fragmented: this.free() >= p.size })
      return false
    }
    p.at = spot
    p.slot = null
    this.emit('load', p)
    return true
  }

  // 不指定核心时先找空闲的，都忙就换下耐心最足的那个。
  run(id, core) {
    const p = this.get(id)
    if (!this.playing || !p || p.at === null) return false
    if (core === undefined) {
      if (p.core !== null) return false
      const open = this.cores.slice(0, this.online)
      core = open.findIndex(c => c.pid === null)
      if (core < 0) {
        const ease = open.map(c => { const q = this.get(c.pid); return q.patience / q.max })
        core = ease.indexOf(Math.max(...ease))
      }
    }
    if (core < 0 || core >= this.online || p.core === core) return false
    if (p.core !== null) this.release(p)
    const old = this.get(this.cores[core].pid)
    if (old) this.release(old)
    this.cores[core] = { pid: id, warm: SWITCH }
    p.core = core
    if (this.phase === 'boot') this.phase = 'day'
    this.emit('run', p)
    return true
  }

  stop(core) {
    const p = this.get(this.cores[core]?.pid)
    if (!this.playing || !p) return false
    this.release(p)
    this.emit('stop', p)
    return true
  }

  kill(id) {
    const p = this.get(id)
    if (this.phase !== 'day' || !p) return false
    this.remove(p)
    this.lose('kill', p, `你终止了「${p.name}」`)
    return true
  }

  defrag() {
    if (this.phase !== 'day' || this.defragging || !this.nextMove()) return false
    this.defragging = true
    this.moveIn = MOVE
    this.emit('defrag')
    return true
  }

  // —— 内部 ——
  emit(type, p, extra) { this.events.push({ type, id: p?.id, name: p?.name, ...extra }) }
  note(text, cost = 0) { this.log.push({ at: clock(this.time), text, cost }) }
  release(p) {
    if (p.core === null) return
    this.cores[p.core] = { pid: null, warm: 0 }
    p.core = null
  }
  remove(p) {
    this.release(p)
    this.procs = this.procs.filter(q => q !== p)
  }
  lose(type, p, text) {
    const cost = PENALTY[type]
    this.count[type]++
    this.stability = Math.max(0, this.stability - cost)
    this.note(text, cost)
    this.emit(type, p, { cost })
    if (!this.stability) {
      this.phase = 'panic'
      this.emit('panic')
    }
  }
  spawn(key) {
    if (!key) {
      const pool = POOLS.findLast(([t]) => this.time >= t)[1]
      key = pool[Math.floor(this.rnd() * pool.length)]
    }
    const t = types[key]
    const p = {
      id: this.nextId++, key, name: t.name, size: t.size, work: t.work, left: t.work,
      patience: t.patience, max: t.patience, slot: null, at: null, core: null,
    }
    const used = this.queue.map(q => q.slot)
    p.slot = [...Array(SLOTS).keys()].find(i => !used.includes(i)) ?? null
    if (p.slot === null) {
      this.lose('reject', p, `队列满了，「${p.name}」进不来`)
      return
    }
    this.procs.push(p)
    this.emit('spawn', p)
  }

  step(dt) {
    if (this.phase !== 'day') return
    this.time += dt

    const online = UNLOCK.filter(t => this.time >= t).length
    if (online > this.online) {
      this.online = online
      this.note(`第 ${online} 个核心上线`)
      this.emit('unlock', null, { core: online })
    }

    if (this.defragging && (this.moveIn -= dt) <= 0) {
      const move = this.nextMove()
      if (move) move.p.at = move.to
      this.emit('move', move?.p)
      this.moveIn = MOVE
      if (!this.nextMove()) this.defragging = false
    }

    for (const p of [...this.procs]) {
      if (p.core !== null && !this.defragging) {
        const core = this.cores[p.core]
        if (core.warm > 0) core.warm -= dt
        else p.left -= dt
        p.patience = Math.min(p.max, p.patience + dt * 0.6)
        if (p.left <= 0) {
          const gain = p.work * 10 + Math.round(p.patience / p.max * 20)
          this.remove(p)
          this.count.done++
          this.score += gain
          this.stability = Math.min(100, this.stability + HEAL)
          this.note(`「${p.name}」运行完毕`)
          this.emit('done', p, { gain })
        }
      } else if ((p.patience -= dt) <= 0) {
        this.remove(p)
        this.lose('crash', p, `「${p.name}」等太久，崩溃了`)
        if (this.phase !== 'day') return
      }
    }

    if ((this.nextSpawn -= dt) <= 0) {
      this.spawn()
      this.nextSpawn += pace(this.time) * (0.7 + this.rnd() * 0.6)
      if (this.phase !== 'day') return
    }

    if (this.time >= DAY) {
      this.phase = 'off'
      this.note('正常关机')
      this.emit('off')
    }
  }

  // 完成率决定评级
  report() {
    const { done, crash, reject, kill } = this.count
    const total = done + crash + reject + kill
    const rate = total ? done / total : 0
    const grade = rate >= 0.97 ? 'S' : rate >= 0.9 ? 'A' : rate >= 0.8 ? 'B' : 'C'
    const cause = ['crash', 'reject', 'kill']
      .reduce((a, b) => this.count[b] * PENALTY[b] > this.count[a] * PENALTY[a] ? b : a)
    return { ...this.count, total, rate, grade, cause, score: this.score }
  }
}
