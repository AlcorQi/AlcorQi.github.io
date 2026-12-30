// 玩法规则：不碰 DOM，方便用 Node 测试。
import { zones, fish, loot, extras, upgrades, tasks, daily, seas, FLOOR, GOLD, STARS, ticket } from './data.js'

export const M = 10          // 1 米 = 10 像素
export const WIDTH = 2200
const ACTIVE = 1000          // 只更新潜艇附近的生物

export function random(seed) {
  seed |= 0
  return () => {
    seed = seed + 0x6D2B79F5 | 0
    let t = Math.imul(seed ^ seed >>> 15, 1 | seed)
    t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t
    return ((t ^ t >>> 14) >>> 0) / 4294967296
  }
}
export const value = (save, key) => upgrades[key].values[save.up[key]]
export const starsOf = n => STARS.filter(s => n >= s).length
export const zoneAt = m => zones.find(z => m < z.to) ?? zones.at(-1)

// —— 一次下潜 ——
export class Dive {
  constructor(save, seed = Math.floor(Math.random() * 2 ** 31)) {
    this.rnd = random(seed)
    this.air = this.maxAir = value(save, 'air')
    this.hold = value(save, 'hold')
    this.speed = value(save, 'motor')
    this.net = value(save, 'net')
    this.reach = upgrades.net.reach[save.up.net]
    this.light = value(save, 'light')
    this.limit = value(save, 'hull')
    this.sea = save.dives < 3 ? seas[0] : this.pick(seas)
    this.sub = { x: WIDTH / 2, y: 0, vx: 0, vy: 0, face: 1, safe: 0 }
    this.time = 0
    this.deepest = 0
    this.left = false          // 离开过水面才算出发
    this.done = null           // null | 'home' | 'rescued'
    this.haul = []
    this.events = []
    this.told = {}
    this.things = []
    this.populate()
  }
  get depth() { return Math.max(0, this.sub.y / M) }
  get used() { return this.haul.reduce((s, h) => s + h.space, 0) }
  get worth() { return this.haul.reduce((s, h) => s + h.value, 0) }
  // 按现在的速度回到水面要几秒
  get climb() { return this.sub.y / (this.speed * .94) }
  get hurry() { return this.left && this.air < this.climb * 1.25 + 4 }

  pick(list) {
    let r = this.rnd() * list.reduce((s, x) => s + x.weight, 0)
    return list.find(x => (r -= x.weight) <= 0) ?? list[0]
  }
  emit(type, data) { this.events.push({ type, ...data }) }
  // 同一条提示隔几秒才再说一次
  tell(key, data) {
    if (this.time - (this.told[key] ?? -99) < 5) return
    this.told[key] = this.time
    this.emit(key, data)
  }

  populate() {
    const { rnd, sea } = this
    const spot = ([a, b]) => ({ x: 130 + rnd() * (WIDTH - 260), y: (a + rnd() * (b - a)) * M })
    const add = (kind, id, d, at, more) => {
      const dir = rnd() < .5 ? -1 : 1
      this.things.push({ kind, id, x: at.x, y: at.y, hx: at.x, hy: at.y, size: d.size, dir, t: rnd() * 9, range: 90 + rnd() * 190, ...more })
    }
    for (const [id, d] of Object.entries(fish)) {
      for (let i = 0; i < Math.round(d.count * (sea.fish ?? 1)); i++) {
        const at = spot(d.depth), dir = rnd() < .5 ? -1 : 1, range = 120 + rnd() * 160
        for (let j = 0; j < (d.school ?? 1); j++) {
          const gold = rnd() < GOLD.chance * (sea.gold ?? 1)
          add('fish', id, d, d.school ? { x: at.x + (rnd() - .5) * 130, y: at.y + (rnd() - .5) * 80 } : at,
            { gold, value: d.value * (gold ? GOLD.times : 1), space: d.space, scare: 0, ...(d.school && { dir, range }) })
        }
      }
    }
    for (const [id, d] of Object.entries(loot)) {
      for (let i = 0; i < Math.round(d.count * (sea.loot ?? 1)); i++) add('loot', id, d, spot(d.depth), { value: d.value, space: d.space })
    }
    for (const [id, d] of Object.entries(extras)) {
      for (let i = 0; i < Math.round(d.count * (sea[id] ?? 1)); i++) add(id, id, d, spot(d.depth), id === 'shark' ? { chase: 0, rest: 0 } : {})
    }
  }

  // input 是方向向量，长度 0～1
  step(dt, input) {
    if (this.done) return
    this.time += dt
    const s = this.sub, len = Math.hypot(input.x, input.y), k = len > 1 ? 1 / len : 1
    const ease = 1 - Math.exp(-dt * 5)
    s.vx += (input.x * k * this.speed - s.vx) * ease
    s.vy += (input.y * k * this.speed - s.vy) * ease
    s.x = Math.max(60, Math.min(WIDTH - 60, s.x + s.vx * dt))
    s.y = Math.max(0, s.y + s.vy * dt)
    if (Math.abs(input.x) > .15) s.face = Math.sign(input.x)
    s.safe = Math.max(0, s.safe - dt)
    const bottom = Math.min(this.limit, FLOOR) * M
    if (s.y >= bottom) {
      s.y = bottom
      if (input.y > .3) this.tell(this.limit < FLOOR ? 'pressure' : 'floor')
    }
    const before = zoneAt(this.deepest)
    this.deepest = Math.max(this.deepest, this.depth)
    if (zoneAt(this.deepest) !== before) this.emit('zone', { zone: zoneAt(this.deepest) })

    if (!this.left) {
      if (s.y > 14 * M) this.left = true
    } else if (s.y < 3 * M) {
      this.done = 'home'
      this.emit('home')
      return
    }
    if (this.left) this.air -= dt
    if (this.air <= 0) {
      this.air = 0
      this.done = 'rescued'
      this.emit('rescued')
      return
    }

    for (const o of this.things) {
      if (Math.abs(o.y - s.y) > ACTIVE || Math.abs(o.x - s.x) > ACTIVE) continue
      this.drift(o, dt)
      const gap = Math.hypot(o.x - s.x, o.y - s.y)
      if (o.kind === 'fish' || o.kind === 'loot') {
        if (gap < this.reach + o.size * .6) this.grab(o)
      } else if (o.kind === 'bubble') {
        if (gap < 36 + o.size) {
          o.gone = true
          const got = Math.min(extras.bubble.air, this.maxAir - this.air)
          this.air += got
          this.emit('bubble', { x: o.x, y: o.y, n: extras.bubble.air })
        }
      } else if (gap < 26 + o.size * .75 && !s.safe) {
        s.safe = 2
        this.air = Math.max(1, this.air + extras[o.kind].air)      // 碰一下不会直接结束
        s.vx = (s.x - o.x) / (gap || 1) * 260
        s.vy = (s.y - o.y) / (gap || 1) * 260
        if (o.kind === 'shark') { o.chase = 0; o.rest = 6; o.dir = s.x > o.x ? -1 : 1 }
        this.emit('ouch', { x: s.x, y: s.y, id: o.kind, n: -extras[o.kind].air })
      }
    }
    this.things = this.things.filter(o => !o.gone)
  }

  drift(o, dt) {
    o.t += dt
    const s = this.sub
    if (o.kind === 'loot') return
    if (o.kind === 'bubble') { o.y = o.hy + Math.sin(o.t * 1.3) * 12; return }
    if (o.kind === 'jelly') { o.y = o.hy + Math.sin(o.t * .7) * 45; o.x = o.hx + Math.sin(o.t * .31) * 30; return }
    if (o.kind === 'shark') {
      const d = extras.shark, gap = Math.hypot(s.x - o.x, s.y - o.y)
      o.rest = Math.max(0, o.rest - dt)
      if (o.chase > 0) {
        o.chase -= dt
        if (o.chase <= 0) o.rest = 5
        o.x += (s.x - o.x) / (gap || 1) * d.speed * dt
        o.y += (s.y - o.y) / (gap || 1) * d.speed * dt
        o.dir = s.x > o.x ? 1 : -1
        return
      }
      if (gap < d.sight && !o.rest && !s.safe) { o.chase = 3.2; this.emit('shark', { x: o.x, y: o.y }); return }
    }
    const d = fish[o.id] ?? { speed: 55 }
    if (d.flee) {
      const gap = Math.hypot(s.x - o.x, s.y - o.y)
      if (gap < 170 && o.scare < -2.5) o.scare = 1.1
      o.scare -= dt
      if (o.scare > 0) {
        o.x = Math.max(80, Math.min(WIDTH - 80, o.x + (o.x - s.x) / (gap || 1) * d.flee * dt))
        o.dir = o.x > s.x ? 1 : -1
        o.hx = o.x
        return
      }
    }
    o.x += o.dir * d.speed * dt
    o.y = o.hy + Math.sin(o.t * 1.1) * 9
    if (o.kind === 'shark') o.hy += (Math.max(1850, Math.min(3400, o.hy)) - o.hy) * dt
    if ((o.x - o.hx) * o.dir > o.range || o.x < 70 || o.x > WIDTH - 70) o.dir = o.x < 70 ? 1 : o.x > WIDTH - 70 ? -1 : -o.dir
  }

  grab(o) {
    const d = o.kind === 'fish' ? fish[o.id] : loot[o.id]
    if ((d.net ?? 1) > this.net) { this.tell('big', { name: d.name, net: d.net }); return }
    // 船舱满了：如果新的更值钱，自动换掉最便宜的
    const drop = []
    let room = this.hold - this.used, lost = 0
    if (room < o.space) {
      for (const h of [...this.haul].sort((a, b) => a.value / a.space - b.value / b.space)) {
        if (room >= o.space) break
        drop.push(h); room += h.space; lost += h.value
      }
      if (room < o.space || lost >= o.value) { this.tell('full'); return }
    }
    this.haul = this.haul.filter(h => !drop.includes(h))
    this.haul.push({ kind: o.kind, id: o.id, gold: !!o.gold, value: o.value, space: o.space })
    o.gone = true
    this.emit('catch', { x: o.x, y: o.y, id: o.id, kind: o.kind, gold: o.gold, n: o.value, swapped: drop.length })
  }
}

// —— 存档 ——
const zero = keys => Object.fromEntries(keys.map(k => [k, 0]))
export function fresh() {
  return { v: 1, coins: 0, dives: 0, best: 0, earned: 0, task: 0, progress: 0, up: zero(Object.keys(upgrades)), caught: {}, gold: {} }
}
// 旧存档缺的字段用默认值补上，这样以后加内容不会弄坏进度
export function load(raw) {
  const save = fresh(), n = (v, max = 1e12) => Number.isFinite(v) && v >= 0 ? Math.min(v, max) : 0
  try {
    const d = JSON.parse(raw)
    if (!d || typeof d !== 'object') return save
    for (const k of ['coins', 'dives', 'earned', 'progress', 'task']) save[k] = Math.floor(n(d[k]))
    save.best = n(d.best, FLOOR)
    for (const k of Object.keys(upgrades)) save.up[k] = Math.floor(n(d.up?.[k], upgrades[k].cost.length))
    for (const id of Object.keys(fish)) {
      if (n(d.caught?.[id])) save.caught[id] = Math.floor(n(d.caught[id]))
      if (n(d.gold?.[id])) save.gold[id] = Math.floor(n(d.gold[id]))
    }
  } catch { /* 存档坏了就从头开始 */ }
  return save
}

export const taskOf = save => tasks[save.task] ?? daily
export const kinds = save => Object.keys(save.caught).length
export const tickets = save => Object.entries(save.caught).reduce((s, [id, n]) => s + ticket(id, starsOf(n)), 0)
export function taskProgress(save) {
  const t = taskOf(save)
  return Math.min(t.n, t.type === 'depth' ? Math.floor(save.best) : t.type === 'kinds' ? kinds(save) : save.progress)
}
export function claimable(save) { return taskProgress(save) >= taskOf(save).n }
export function claim(save) {
  if (!claimable(save)) return 0
  const { reward } = taskOf(save)
  save.coins += reward
  save.earned += reward
  save.task++
  save.progress = 0
  return reward
}

export const price = (save, key) => upgrades[key].cost[save.up[key]] ?? null
export function buy(save, key) {
  const cost = price(save, key)
  if (cost === null || save.coins < cost) return false
  save.coins -= cost
  save.up[key]++
  if (taskOf(save).type === 'upgrade') save.progress++
  return true
}

// 回港结算：卖掉收获，新鱼住进水族馆，收门票
export function settle(save, dive) {
  const rescued = dive.done === 'rescued'
  const report = { rescued, depth: Math.floor(dive.deepest), record: Math.floor(dive.deepest) > Math.floor(save.best), items: [], news: [], stars: [] }
  const groups = new Map(), type = taskOf(save).type
  for (const h of dive.haul) {
    const key = h.id + (h.gold ? '*' : '')
    const g = groups.get(key) ?? { ...h, count: 0, total: 0 }
    g.count++; g.total += h.value
    groups.set(key, g)
    if (h.kind === 'fish') {
      const had = save.caught[h.id] ?? 0
      save.caught[h.id] = had + 1
      if (h.gold) save.gold[h.id] = (save.gold[h.id] ?? 0) + 1
      if (!had) report.news.push(h.id)
      else if (starsOf(had + 1) > starsOf(had)) report.stars.push(h.id)
    }
    if (type === h.id || (type === 'fish' && h.kind === 'fish')) save.progress++
  }
  report.items = [...groups.values()].sort((a, b) => b.total - a.total)
  report.sale = Math.round(dive.worth * (rescued ? .5 : 1))
  report.tickets = tickets(save)
  report.total = report.sale + report.tickets
  save.coins += report.total
  save.earned += report.total
  save.best = Math.max(save.best, dive.deepest)
  save.dives++
  return report
}
