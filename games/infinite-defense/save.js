import {foes,bosses,reactions} from './bestiary.js'
import {Run,perks,pads,types} from './engine.js'

export const slot='pine-defense-run-v2'
export function snapshot(g){
 const {fx,pops,preview,airRoute,...rest}=g
 return JSON.stringify({...rest,choices:g.choices.map(p=>perks.indexOf(p))})
}
export function restore(raw){
 try{
  const data=JSON.parse(raw)
  if(!data||data.training||!['ready','battle','reward'].includes(data.phase))return null
  const {region=0,difficulty=1,seed=1}=data
  if(!Number.isInteger(region)||region<0||region>5||![0,1,2].includes(difficulty)||
   !Number.isInteger(seed)||seed<0||seed>4294967295)return null
  const g=new Run(region,difficulty,seed)
  for(const key of [...Object.keys(g),'total','next','left']){
   if(['fx','pops'].includes(key))continue
   if(!(key in data))continue
   if(typeof g[key]==='number'&&!Number.isFinite(data[key]))return null
   if(data[key]!==undefined)g[key]=data[key]
  }
  if(typeof g.runId!=='string'||!g.runId||typeof g.started!=='boolean'||
   ![g.seen,g.bosses,g.slain,g.dividend].every(n=>Number.isInteger(n)&&n>=0)||g.dividend>6)return null
  if(!Number.isSafeInteger(g.wave)||g.wave>10000||g.waveTime<0||g.rate<=0||g.time<0||!Number.isSafeInteger(g.kills)||g.kills<0)return null
  if(!Array.isArray(g.lava)||!g.lava.every(z=>z&&Array.isArray(z.pos)&&[z.life,z.radius,z.dps,...z.pos].every(Number.isFinite)))return null
  if(!Number.isInteger(g.wave)||g.wave<1||g.hp<=0||g.hp>12||g.gold<0)return null
  if(!Array.isArray(g.towers)||g.towers.length!==pads.length||!g.towers.every(t=>t===null||
   (Number.isInteger(t.k)&&types[t.k]&&Number.isInteger(t.level)&&t.level>=1&&t.level<=5&&
    (t.branch==null||(t.level>=3&&[0,1].includes(t.branch)))&&
    (!t.guards||Array.isArray(t.guards)&&t.guards.every(h=>h&&(!h.pos||Array.isArray(h.pos)&&h.pos.length===2&&h.pos.every(Number.isFinite))&&Number.isFinite(h.life)&&Number.isFinite(h.rest)))&&[t.spent,t.cd,t.angle].every(Number.isFinite))))return null
  if(Array.isArray(g.combos)&&[5,7].includes(g.combos.length))g.combos.push(...Array(reactions.length-g.combos.length).fill(0))
  if(!Array.isArray(g.damage)||g.damage.length!==types.length+1||!g.damage.every(v=>Number.isFinite(v)&&v>=0))return null
  if(!Array.isArray(g.combos)||g.combos.length!==reactions.length||!g.combos.every(n=>Number.isInteger(n)&&n>=0))return null
  // 分裂、召唤后在场单位可超过原来 48 个的波次上限。
  for(const list of [g.units,g.reinforcements]){
   if(!Array.isArray(list)||list.length>128||!list.every(u=>u&&Number.isInteger(u.lane??0)&&g.map.lanes[u.lane??0]&&Array.isArray(u.pos)&&u.pos.length===2&&
    [u.age,u.d,u.hp,u.max,u.slow,u.flash,u.speed,...u.pos].every(Number.isFinite)&&Number.isInteger(u.kind)&&foes[u.kind]&&
    (u.boss==null||Number.isInteger(u.boss)&&bosses[u.boss])))return null
  }
  if(g.phase==='battle'&&(![g.total,g.left,g.next].every(Number.isFinite)||g.left<0||g.left>g.total))return null
  if(!Array.isArray(g.history)||!g.history.every(name=>perks.some(p=>p[0]===name)))return null
  if(!Array.isArray(g.choices)||g.choices.length!==(g.phase==='reward'?3:0)||!g.choices.every(i=>Number.isInteger(i)&&perks[i]))return null
  if(![-1,0,1,2].includes(g.locked)||typeof g.rerolled!=='boolean')return null
  g.choices=g.choices.map(i=>perks[i])
  return g
 }catch{return null}
}

export const slots=[slot,slot+'-2',slot+'-3']
export function imported(raw){
 if(typeof raw!=='string'||raw.length>2000000)return null
 try{
  const data=JSON.parse(raw)
  if(!Array.isArray(data.towers)||!Array.isArray(data.units)||!Array.isArray(data.choices)||
   !Number.isInteger(data.wave)||!Number.isFinite(data.hp)||!Number.isFinite(data.gold))return null
  const g=restore(raw)
  if(!g||g.runId.length>120||!/^[-a-z0-9]+$/i.test(g.runId))return null
  const scalar=v=>Number.isFinite(v)||typeof v==='boolean'||v===null
  if(g.gold<0||g.gold>1e12||g.history.length>10000||g.lava.length>512)return null
  if(g.phase==='battle'&&(!Number.isInteger(g.left)||g.left>48||g.total>10000))return null
  for(const t of g.towers)if(t){
   if(!Object.entries(t).every(([key,v])=>key==='guards'||scalar(v)))return null
   if(t.guards!=null&&(!Array.isArray(t.guards)||t.guards.length>3))return null
  }
  for(const u of [...g.units,...g.reinforcements]){
   if(u.max<=0||u.hp<0||u.d<0||u.d>g.map.length||u.speed<=0)return null
   for(const v of Object.values(u))if(v!==null&&typeof v!=='boolean'&&v!==u.pos&&!Number.isFinite(v))return null
  }
  return g
 }catch{return null}
}
