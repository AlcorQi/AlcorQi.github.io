// 存档和局外的账：金币、等级、帮厨、任务。不碰页面，node 里能测。
import { DAILY, LOGIN, PETS, PET_MAX, EGGS, ITEMS, STAGES, LEVEL_MAX, xpNeed, petCost, petCoin, pay, xpOf, stagePay } from './data.js'
import { seeded } from './engine.js'
export const KEY = 'dango-60-v1'
export const today = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
const before = day => { const [y, m, d] = day.split('-').map(Number); return today(new Date(y, m - 1, d - 1)) }
export const hash = s => { let h = 2166136261; for (const c of s) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return h >>> 0 }
export const fresh = () => ({ coins: 300, lv: 1, xp: 0, plays: 0, best: 0, top: [], ghost: [], pets: { cat: 1 }, pet: 'cat', picked: [], stage: {}, login: { last: '', streak: 0 }, tasks: { day: '', now: {}, got: [] }, daily: { day: '', score: 0, best: 0 }, sfx: true, music: true, taught: false })
const num = (v, d, lo = 0, hi = 1e12) => Number.isFinite(v) ? Math.min(hi, Math.max(lo, Math.floor(v))) : d
export function load(text) {
  const f = fresh(); let o; try { o = JSON.parse(text) } catch { return f } if (!o || typeof o !== 'object') return f
  for (const k of ['coins', 'xp', 'plays', 'best']) f[k] = num(o[k], f[k]); f.lv = num(o.lv, 1, 1, LEVEL_MAX)
  if (Array.isArray(o.top)) f.top = o.top.filter(t => t && Number.isFinite(t.s)).slice(0, 10).map(t => ({ s: num(t.s, 0), d: String(t.d ?? '').slice(0, 10) })); if (Array.isArray(o.ghost)) f.ghost = o.ghost.slice(0, 120).map(v => num(v, 0))
  if (o.pets && typeof o.pets === 'object') for (const id in PETS) if (o.pets[id]) f.pets[id] = num(o.pets[id], 1, 1, PET_MAX); if (f.pets[o.pet]) f.pet = o.pet
  if (Array.isArray(o.picked)) f.picked = o.picked.filter(k => Object.keys(ITEMS).includes(k)); STAGES.forEach((_, i) => { const n = num(o.stage?.[i], 0, 0, 3); if (n) f.stage[i] = n })
  if (o.login) f.login = { last: String(o.login.last ?? '').slice(0, 10), streak: num(o.login.streak, 0) }
  if (o.tasks) { f.tasks = { day: String(o.tasks.day ?? '').slice(0, 10), now: {}, got: Array.isArray(o.tasks.got) ? o.tasks.got.filter(x => typeof x === 'string') : [] }; for (const t of DAILY) if (o.tasks.now?.[t.id]) f.tasks.now[t.id] = num(o.tasks.now[t.id], 0) }
  if (o.daily) f.daily = { day: String(o.daily.day ?? '').slice(0, 10), score: num(o.daily.score, 0), best: num(o.daily.best, 0) }
  for (const k of ['sfx', 'music', 'taught']) if (typeof o[k] === 'boolean') f[k] = o[k]; return f
}
/** 今天的三个任务，每天固定 */
export function tasksOf(day) { const r = seeded(hash('t' + day)), a = [...DAILY], o = []; while (o.length < 3) o.push(...a.splice(Math.floor(r() * a.length), 1)); return o }
/** 换了一天：清任务；第一次来给登录金币。返回给了多少 */
export function newDay(s, day) {
  if (s.tasks.day !== day) s.tasks = { day, now: {}, got: [] }; if (s.daily.day !== day) s.daily = { day, score: 0, best: s.daily.best }
  if (s.login.last === day) return 0; s.login = { last: day, streak: s.login.last === before(day) ? s.login.streak + 1 : 1 }; const c = LOGIN[(s.login.streak - 1) % LOGIN.length]; s.coins += c; return c
}
const MOST = new Set(['score', 'combo'])
export const progress = (s, t) => Math.min(t.n, s.tasks.now[t.id] ?? 0)
export function claim(s, t) { if (progress(s, t) < t.n || s.tasks.got.includes(t.id)) return 0; s.tasks.got.push(t.id); s.coins += t.pay; return t.pay }
function addXp(s, n) { s.xp += n; let up = 0; while (s.lv < LEVEL_MAX && s.xp >= xpNeed(s.lv)) { s.xp -= xpNeed(s.lv); s.lv++; up++ } return up }
/** 一局打完记账。mode: time / daily / stage。curve 是每秒的分数 */
export function settle(s, b, { mode, day, n = 0, curve = [] }) {
  const o = { coins: 0, xp: xpOf(b), up: 0, record: false, stars: 0, first: false, rank: 0 }, add = { play: 1, boil: b.count.boil, puff: b.count.puff, hot: b.count.hot, shift: b.count.shift, wind: b.count.wind, clear: b.count.clear }
  if (mode === 'stage') { if (b.win) { const left = b.steps / b.stage.steps; o.stars = left >= .35 ? 3 : left >= .15 ? 2 : 1; o.first = !s.stage[n]; o.coins = stagePay(n + 1, o.first); s.stage[n] = Math.max(s.stage[n] ?? 0, o.stars); add.stage = 1 } }
  else { o.coins = pay(b, b.pet ? petCoin(b.pet.id, b.pet.lv) : 0); add.score = b.score; add.combo = b.best }
  if (mode === 'time') { s.plays++; o.record = b.score > s.best; if (o.record) { s.best = b.score; s.ghost = curve.slice(0, 120) } const row = { s: b.score, d: day }; s.top.push(row); s.top.sort((a, c) => c.s - a.s); s.top.length = Math.min(10, s.top.length); o.rank = s.top.indexOf(row) + 1 }
  if (mode === 'daily') { o.record = b.score > s.daily.score; s.daily.score = Math.max(s.daily.score, b.score); s.daily.best = Math.max(s.daily.best, b.score) }
  for (const k in add) if (add[k]) s.tasks.now[k] = MOST.has(k) ? Math.max(s.tasks.now[k] ?? 0, add[k]) : (s.tasks.now[k] ?? 0) + add[k]
  s.coins += o.coins; o.up = addXp(s, o.xp); return o
}
export const itemCost = s => s.picked.reduce((a, k) => a + ITEMS[k].price, 0)
/** 开局付道具钱；不够就从最贵的开始放下 */
export function buyItems(s) { const p = [...s.picked].sort((a, b) => ITEMS[a].price - ITEMS[b].price), got = []; for (const k of p) if (s.coins >= ITEMS[k].price) { s.coins -= ITEMS[k].price; got.push(k) } return got }
export function upgrade(s, id) { const lv = s.pets[id]; if (!lv || lv >= PET_MAX || s.coins < petCost(id, lv)) return false; s.coins -= petCost(id, lv); s.pets[id]++; return true }
/** 孵蛋。没有的先给；重复的升一级，满级退一半钱 */
export function hatch(s, egg, rng = Math.random) {
  const e = EGGS[egg]; if (s.coins < e.price) return null; s.coins -= e.price; let r = rng(), star = 1; for (const p of e.odds) { if (r < p) break; r -= p; star++ } star = Math.min(3, star)
  const pool = Object.keys(PETS).filter(id => PETS[id].star === star), id = pool[Math.floor(rng() * pool.length)], o = { id, isNew: !s.pets[id], back: 0 }
  if (o.isNew) s.pets[id] = 1; else if (s.pets[id] < PET_MAX) s.pets[id]++; else s.coins += o.back = e.price / 2; return o
}
export const nextStage = s => { let i = 0; while (i < STAGES.length - 1 && s.stage[i]) i++; return i }
