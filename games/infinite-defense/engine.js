import {foes,bossAt,kindAt,waveSize,reactions} from './bestiary.js'
export {kindAt,waveSize}
import {terrain,pads,difficulties} from './maps.js'
export {road,pads} from './maps.js'
export const {point,length}=terrain()
export const types = [
 {name:'弓箭塔',cost:65,range:159,power:14,delay:.57,color:'#ffca6a',desc:'快速单体射击'},
 {name:'冰霜塔',cost:85,range:145,power:10,delay:1.12,color:'#70edff',desc:'范围减速 42%'},
 {name:'火炮塔',cost:110,range:177,power:32,delay:1.65,color:'#ff895a',desc:'范围爆炸 · 破甲'},
 {name:'雷电塔',cost:105,range:151,power:18,delay:1.04,color:'#ce99ff',desc:'三连锁 · 冰雷增伤'},
 {name:'毒液塔',cost:80,range:156,power:11,delay:.94,color:'#bdef64',desc:'小范围持续中毒'},
 {name:'召唤塔',cost:95,range:154,power:14,delay:1.12,color:'#ffc6eb',desc:'召唤卫兵拦截敌人'}
]
// 索引与存档中的塔种、分支编号一一对应。
export const branches=[
 [['连弩塔','攻速提高 80%'],['狙击塔','射程 +90，35% 概率造成三倍伤害']],
 [['暴雪塔','半径 +54，减速 60% 持续 3 秒'],['冰晶塔','每第三击冻结范围内敌人 1.6 秒']],
 [['榴弹塔','爆炸后向附近最多 5 个目标追加 60% 伤害'],['熔岩塔','留下燃烧区，持续 3 秒，每秒造成 45% 伤害']],
 [['风暴塔','最多连锁 6 个目标，每跳保留 90% 伤害'],['电磁塔','每次命中瘫痪 0.45 秒，并使敌人易伤 30% 持续 3 秒']],
 [['瘟疫塔','中毒者死亡时向周围 130 范围传染毒素'],['腐蚀塔','毒素每秒叠加 12% 易伤，最高 60%']],
 [['骷髅军团','召唤 3 名骷髅，可同时拦截 3 名敌人'],['守护巨人','召唤耐久四倍的巨人，额外造成 80% 伤害']]
]
export const tiers=['普通','稀有','史诗','传说','神话']
export const frostCooldown=18
// 前八个索引和名称保持不变，兼容 v0.2 的待选奖励。
export const perks=[
 ['锐利锋芒','所有塔伤害 +22%','dmg',.22,0],
 ['疾风','所有塔攻击速度 +18%','rate',.18,0],
 ['鹰眼','所有塔射程 +12','reach',12,0],
 ['碎冰','对减速或冻结目标额外造成 45% 伤害','shatter',.45,1],
 ['战地补给','立刻获得 85 金币','gold',85,0],
 ['修复城墙','恢复 4 点生命，最多 12 点','hp',4,0],
 ['赏金','每次击败敌人多得 2 金币','bounty',2,1],
 ['余震','冰霜和火炮的作用半径 +16','blast',16,0],
 ['万箭齐发','弓箭系每第三击追加五箭，每箭造成 40% 伤害','volley',1,2],
 ['资本积累','清场时获得现有金币的 10% 利息，上限 80 金','interest',1,2],
 ['灵魂收割','每累计击败 100 个敌人，所有塔伤害 +15%','soul',1,2],
 ['时间回溯','本局首次受到致命伤时恢复至 6 点生命','revive',1,3],
 ['绝对零度','释放寒潮时，有 35% 概率直接消灭场上每个普通怪','zero',1,3],
 ['孤注一掷','立即将当前生命降至 1，所有塔伤害翻倍','risk',1,3],
 ['众神之怒','每波每过 10 秒，雷击全场，削去敌人 30% 最大生命','wrath',1,4],
 ['致命一击','所有塔直接攻击有 15% 概率暴击，造成双倍伤害','crit',.15,1],
 ['寒冬','寒潮持续时间延长 0.8 秒','winter',.8,1],
 ['毒理研究','中毒持续伤害提高 60%','venom',.6,1]
]
function drawReward(pool,minTier=0){
 const weights=[52,28,14,5,1].map((w,i)=>i>=minTier&&pool.some(p=>p[4]===i)?w:0)
 let roll=Math.random()*weights.reduce((a,b)=>a+b,0)
 const tier=weights.findIndex(w=>(roll-=w)<0)
 const choices=pool.filter(p=>p[4]===tier)
 return choices[Math.floor(Math.random()*choices.length)]
}
export const distance=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1])
// 飞行单位用相同的归一化路程比较优先级，实际速度按直线路径换算。
export function position(u,map=terrain()){
 if(u.kind!==7)return map.lanes[u.lane??0].point(u.d)
 const f=Math.min(1,u.d/map.length)
 return [-26+859*f,map.air[0][1]+(382-map.air[0][1])*f]
}
export const visible=(g,u)=>!u.hidden||g.freeze>0||u.chill>0||u.stun>0
export class Run{
 constructor(region=0,difficulty=1,seed=1){
  Object.defineProperty(this,'map',{value:terrain(region,seed)})
  Object.assign(this,{region,difficulty,seed,waveTime:0,hazardSite:-1,
   runId:Date.now().toString(36)+'-'+Math.random().toString(36).slice(2),started:false,
   dividend:0,seen:0,bosses:0,slain:0})
  Object.assign(this,{phase:'ready',wave:1,hp:12,gold:175,kills:0,time:0,
   dmg:1,rate:1,reach:0,shatter:0,blast:0,bounty:0,units:[],fx:[],choices:[],history:[],
   towers:pads.map(()=>null),cooldown:0,freeze:0,pops:[],leak:0,
   volley:0,interest:0,soul:0,revive:0,zero:0,risk:0,wrath:0,crit:0,winter:0,venom:0,
   lava:[],reinforcements:[],combos:[0,0,0,0,0],storm:10,rerolled:false,locked:-1,bonus:0})
 }
 cast(){
  if(this.phase!=='battle'||this.cooldown>0||!this.units.length)return false
  this.cooldown=frostCooldown
  this.freeze=2.5+this.winter
  if(this.zero)for(const u of this.units)if(u.kind===0&&Math.random()<.35)this.hit(u,u.hp,true)
  return true
 }
 reserveSite(first){
  this.hazardSite=-1
  for(let offset=0;offset<this.towers.length;offset++){
   const i=(first+offset)%this.towers.length
   if(!this.towers[i]){this.hazardSite=i;break}
  }
 }
 hazard(){
  if(this.phase!=='battle')return null
  if(this.region===2&&this.waveTime<5)return {i:this.hazardSite,left:5-this.waveTime,ice:true}
  if(this.region!==3)return null
  const t=this.waveTime%8
  if(t<3)return null
  return {i:this.hazardSite>=0?this.hazardSite:(this.wave*5+Math.floor(this.waveTime/8)*2)%9,left:(t<5?5:8)-t,warn:t<5}
 }
 sealed(i){
  const h=this.hazard()
  return h?.i===i&&!h.warn&&!this.towers[i]
 }
 build(i,k){
  if(this.sealed(i))return
  const cost=types[k].cost
  if(!this.active()||this.towers[i]||this.gold<cost)return
  this.gold-=cost
  this.towers[i]={k,level:1,spent:cost,cd:0,angle:-Math.PI/2}
 }
 active(){return this.phase==='ready'||this.phase==='battle'}
 stats(t){
  const u=types[t.k],b=branches[t.k][t.branch]
  const multiplier=(this.dmg+this.soul*.15*Math.floor(this.kills/100))*(1+this.risk)
  return {...u,name:b?.[0]??u.name,desc:b?.[1]??u.desc,
   power:Math.round(u.power*multiplier*1.58**(t.level-1)*(t.k===5&&t.branch===1?1.8:1)),
   range:u.range+this.reach+9*(t.level-1)+(t.k===0&&t.branch===1?90:0),
   delay:u.delay/this.rate/(t.k===0&&t.branch===0?1.8:1),
   price:Math.round(u.cost*.8*1.42**(t.level-1)),sell:Math.floor(.75*t.spent)}
 }
 evolve(i,branch){
  const t=this.towers[i]
  if(!this.active()||!t||t.level<3||t.branch!=null||![0,1].includes(branch))return false
  t.branch=branch
  t.cd=0
  if(t.k===5)t.guards=[]
  return true
 }
 upgrade(i){
  const t=this.towers[i]
  if(!this.active()||!t||t.level>=5)return
  const cost=this.stats(t).price
  if(this.gold>=cost){this.gold-=cost;t.level++;t.spent+=cost}
 }
 sell(i){
  if(this.active()&&this.towers[i]){this.gold+=this.stats(this.towers[i]).sell;this.towers[i]=null}
 }
 start(){
  if(this.phase!=='ready')return
  this.hazardSite=-1
  if(this.region===2)this.reserveSite((this.wave+2)%9)
  this.waveTime=0;this.phase='battle';this.total=this.left=this.training?5:waveSize(this.wave);this.next=0
  this.freeze=0;this.cooldown=0;this.leak=0
  this.storm=10
  this.towers.forEach(t=>{if(t){t.cd=0;t.shots=0;t.guards=[];t.web=0;t.offline=0}})
 }
 spawn(){
  const n=this.total-this.left,w=this.wave
  this.left--
  const kind=this.training?[0,1,2,0,3][n]:kindAt(w,n)
  this.units.push(this.enemy(kind,0,this.region===1?n%2:0))
  this.next=Math.max(.31,.91-.035*w)
 }
 enemy(kind,d=0,lane=0){
  const f=foes[kind],boss=kind===3?bossAt(this.wave):null
  const hp=Math.round((31+9*this.wave)*1.14**(this.wave-1)*f.hp*(boss===5?1.35:1)*difficulties[this.difficulty].hp)
  const u={kind,boss,lane:kind===7?0:lane,d,hp,max:hp,slow:0,speed:(f.speed+Math.min(this.wave*2,45))*difficulties[this.difficulty].speed,
   flash:0,age:0,shield:false,skillIn:kind===5?3:2,phase:1,casts:0}
  this.seen|=1<<kind
  if(kind===3)this.bosses|=1<<boss
  u.pos=position(u,this.map)
  return u
 }
 // 在帧末加入援军，避免遍历途中把新单位重复结算。
 summon(u,kind,count){
  for(let i=0;i<count;i++){
   this.reinforcements.push(this.enemy(kind,Math.max(0,u.d-12-i*34),u.lane))
   this.total++
  }
 }
 disable(u,mode,seconds,range=Infinity,count=2){
  const targets=this.towers.map((tower,i)=>({tower,pos:this.map.pads[i],gap:distance(u.pos,this.map.pads[i])}))
   .filter(v=>v.tower&&v.gap<=range).sort((a,b)=>a.gap-b.gap).slice(0,count)
  for(const {tower,pos} of targets){
   tower[mode]=Math.max(tower[mode]||0,seconds)
   this.fx.push({from:u.pos,to:pos,life:.21,color:mode==='web'?'#eeccff':'#a4f4ff'})
  }
 }
 special(u,dt){
  const controlled=this.freeze>0||u.chill>0||u.stun>0
  u.hidden=u.kind===8&&!controlled&&u.age%5>=3.4
  if(u.kind===5&&!controlled){
   u.skillIn-=dt
   if(u.skillIn<=0){
    u.skillIn=3
    for(const v of this.units)if(v!==u&&v.hp>0&&v.hp<v.max&&distance(v.pos,u.pos)<=135){
     v.hp=Math.min(v.max,v.hp+v.max*(v.kind===3 ? .025:.12))
     this.fx.push({from:u.pos,to:v.pos,life:.21,color:'#79ffac'})
    }
   }
  }
  if(u.kind!==3)return
  const b=u.boss??0
  if(b===5)u.phase=u.hp<=u.max*.25?3:u.hp<=u.max*.5?2:1
  u.shield=(b===0||b===5&&u.phase===1)&&u.age%6<2
  if(controlled)return
  if(b===4&&!u.rewound&&u.hp<=u.max*.5){
   u.rewound=true;u.hp+=u.max*.28;u.d=Math.max(0,u.d-185);u.pos=position(u,this.map)
   this.pops.push({pos:u.pos,life:.75,text:'回溯',color:'#dbc2ff'})
  }
  if(b!==1&&b!==2&&!(b===5&&u.phase>=2))return
  u.skillIn-=dt
  if(u.skillIn>0)return
  u.skillIn=b===5?4:6
  if(b===2||b===5&&u.phase===3)this.disable(u,'offline',2)
  if(b===1)this.disable(u,'web',3)
  if(b!==2&&u.casts<5){this.summon(u,10,2);u.casts++}
  this.pops.push({pos:u.pos,life:.75,text:b===1?'蛛网':b===2?'冰封':'狂暴',color:'#ffe0f6'})
 }
 deal(previous=[]){
  const pool=perks.filter(p=>{
   const [name,,key]=p
   if(previous.includes(p)||key==='hp'&&this.hp>=12)return false
   if(key==='crit'&&this.crit>=.6)return false
   if(key==='venom'&&!this.towers.some(t=>t?.k===4))return false
   if(key==='volley'&&!this.towers.some(t=>t?.k===0))return false
   return p[4]<2||!this.history.includes(name)
  })
  const cards=[]
  for(let i=0;i<3;i++){
   if(i===this.locked){cards.push(previous[i]);continue}
   const min=this.wave%5===0&&i===0?2:0
   const card=drawReward(pool,pool.some(p=>p[4]>=min)?min:0)
   cards.push(card);pool.splice(pool.indexOf(card),1)
  }
  this.choices=cards
 }
 reroll(){
  if(this.phase!=='reward'||this.rerolled||this.gold<20)return false
  this.gold-=20;this.rerolled=true
  this.deal(this.choices)
  this.locked=-1
  return true
 }
 choose(i){
  if(this.phase!=='reward')return
  if(i===-1)this.gold+=40
  else{
   if(!this.choices[i])return
   const [name,,key,amount]=this.choices[i]
   this[key]+=amount
   this.hp=key==='risk'?1:Math.min(12,this.hp)
   this.history.push(name)
  }
  this.wave++;this.phase='ready';this.choices=[];this.locked=-1;this.rerolled=false
 }
 hit(u,value,pure=false){
  if(u.hp<=0)return
  const amp=(u.weaken>0 ? .3:0)+(u.corrosion||0)
  u.hp-=pure?value:value*(u.shield ? .35:1)*(1+amp)*(u.guarded ? .65:1)
  if(u.hp>0)return
  if(u.kind===6)this.summon(u,11,2)
  if(u.kind===3&&u.boss===3)this.summon(u,12,3)
  if(u.kind===9)this.disable(u,'offline',1.4,145,9)
  const gain=foes[u.kind].gold+this.bounty
  if(u.kind===3)this.slain|=1<<u.boss
  this.kills++;this.gold+=gain
  this.pops.push({pos:u.pos,life:.75,text:'+'+gain,color:'#ffde73'})
  if(u.plague&&u.poison>0)for(const v of this.units){
   if(v.hp>0&&distance(u.pos,v.pos)<130){
    v.poison=3;v.dot=Math.max(v.dot||0,u.dot);v.plague=true
   }
  }
 }
 // 每名卫兵只拦截一个目标，耗尽耐久后休整再投入。
 block(t,p,range,dt){
  const count=t.branch===0?3:1
  t.guards??=[]
  for(let i=0;i<count;i++){
   const guard=t.guards[i]??={life:t.branch===1?8:2,rest:0}
   guard.pos=null
   if(guard.rest>0){guard.rest-=dt;continue}
   let target
   for(const u of this.units)if(u.hp>0&&u.kind!==7&&visible(this,u)&&!u.blocked&&distance(p,u.pos)<=range&&(!target||target.d<u.d))target=u
   if(!target)continue
   guard.pos=target.pos;target.blocked=true
   guard.life-=dt*([1,1,1.5,3][target.kind]??1)
   if(guard.life<=0){guard.rest=3;guard.life=t.branch===1?8:2}
  }
 }
 // 同一个目标短时间内只引爆一次，避免密集的溅射重复触发。
 react(u,k,power,icy){
  if(k===3&&icy)this.combos[4]++
  if(k===2)u.ember=2.4
  if(u.reactionCD>0)return
  let id=-1,damage=0
  if(k===2&&u.poison>0){
   id=0;damage=power*.45+u.dot*(1+this.venom)*u.poison
   u.poison=0;u.dot=0;u.plague=false;u.acid=false;u.corrosion=0
  }else if(k===2&&(this.freeze>0||u.chill>0)){
   id=3;damage=u.max*(u.kind===3 ? .02:.12)
  }else if(k===2&&icy||k===1&&u.ember>0){
   id=1;damage=power*.75;u.ember=0
  }else if(k===3&&u.ember>0){
   id=2;damage=power*.7;u.ember=0
  }
  if(id<0)return
  this.combos[id]++;u.reactionCD=1.4
  const [text,color]=reactions[id],origin=u.pos
  this.pops.push({pos:origin,life:.75,text,color})
  this.fx.push({from:origin,to:origin,radius:id===3?30:90,life:.21,color})
  for(const other of this.units){
   if(other.hp<=0||other!==u&&(id===3||distance(origin,other.pos)>90))continue
   this.hit(other,damage)
   if(id===2&&other.kind!==3&&!(other.pushCD>0)){
    other.d=Math.max(0,other.d-50);other.pos=position(other,this.map);other.pushCD=2
   }
  }
 }
 step(dt){
  if(this.phase!=='battle')return
  this.time+=dt;this.waveTime+=dt
  if(this.region===3&&this.waveTime%8>=3&&this.waveTime%8-dt<3){
   this.reserveSite((this.wave*5+Math.floor(this.waveTime/8)*2)%9)
  }
  this.cooldown=Math.max(0,this.cooldown-dt)
  this.freeze=Math.max(0,this.freeze-dt)
  this.leak=Math.max(0,this.leak-dt)
  this.pops=this.pops.filter(p=>(p.life-=dt)>0)
  this.fx=this.fx.filter(f=>(f.life-=dt)>0)
  if(this.left&&(this.next-=dt)<=0)this.spawn()
  this.lava=this.lava.filter(zone=>(zone.life-=dt)>0)
  const shields=this.units.filter(u=>u.kind===4&&u.hp>0)
  for(const u of this.units){
   u.blocked=false
   u.guarded=u.kind!==7&&shields.some(v=>v.d>u.d&&v.d-u.d<=125&&distance(v.pos,u.pos)<=125)
  }
  this.towers.forEach((t,i)=>{
   if(!t)return
   if(t.web>0)t.web-=dt
   if(t.offline>0)t.offline-=dt
   if(t.k===5&&!(t.offline>0))this.block(t,this.map.pads[i],this.stats(t).range,dt)
  })
  if(this.wrath&&(this.storm-=dt)<=0){
   this.storm=10
   for(const u of this.units){
    this.fx.push({from:[u.pos[0],0],to:u.pos,color:'#edbaff',life:.21,bolt:true})
    this.hit(u,u.max*.3,true)
   }
  }
  for(const u of this.units){
   if(u.hp<=0)continue
   u.age+=dt
   this.special(u,dt)
   u.slow-=dt;u.flash-=dt
   if(u.poison>0){
    if(u.acid)u.corrosion=Math.min(.6,(u.corrosion||0)+dt*.12)
    this.hit(u,u.dot*(1+this.venom)*dt)
    u.poison-=dt
    if(u.poison<=0){u.dot=0;u.plague=false;u.acid=false;u.corrosion=0}
   }
   for(const zone of this.lava)if(distance(zone.pos,u.pos)<zone.radius)this.hit(u,zone.dps*dt)
   if(u.hp<=0)continue
   for(const key of ['chill','stun','weaken','ember','reactionCD','pushCD'])if(u[key]>0)u[key]-=dt
   if(!this.freeze&&!u.blocked&&!(u.chill>0||u.stun>0)){
    const pace=u.kind===7?this.map.length/this.map.flight:u.boss===5&&u.phase>=2?1.45:1
    const ice=u.kind!==7&&this.map.ice.some(([a,b])=>u.d>=a&&u.d<b)
    u.d+=u.speed*pace*(ice?1.4:1)*dt*(u.slow>0?(u.factor ?? .58):1)
   }
   u.pos=position(u,this.map)
   if(u.d>=this.map.length){
    this.hp=Math.max(0,this.hp-foes[u.kind].leak)
    this.leak=.45
   }
  }
  this.units=this.units.filter(u=>u.d<this.map.length&&u.hp>0)
  if(!this.hp&&this.revive){this.hp=6;this.revive=0;this.pops.push({pos:[740,350],life:.75,text:'回溯',color:'#fff'})}
  if(!this.hp){this.phase='lost';return}
  this.towers.forEach((t,i)=>{
   if(!t||t.offline>0||(t.cd-=dt*(t.web>0 ? .5:1))>0)return
   const s=this.stats(t),p=this.map.pads[i]
   let target
   for(const u of this.units)if(u.hp>0&&visible(this,u)&&distance(p,u.pos)<=s.range&&(!target||target.d<u.d))target=u
   if(!target)return
   t.cd=s.delay
   t.angle=Math.atan2(target.pos[1]-p[1],target.pos[0]-p[0])
   const a=t.branch===0,b=t.branch===1
   t.shots=(t.shots||0)+1
   const radius=[0,62+this.blast+(a?54:0),74+this.blast,0,46,0][t.k]
   if(t.k===2&&b)this.lava.push({pos:target.pos,radius,life:3,dps:s.power*.45})
   const targets=[target]
   if(t.k===3){
    while(targets.length<(a?6:3)){
     let next,nearest=128
     for(const u of this.units){
      if(u.hp<=0||targets.includes(u))continue
      const gap=distance(targets.at(-1).pos,u.pos)
      if(gap<nearest){nearest=gap;next=u}
     }
     if(!next)break
     targets.push(next)
    }
   }else if(radius){
    targets.push(...this.units.filter(u=>u!==target&&u.hp>0&&distance(u.pos,target.pos)<=radius))
   }
   for(const [j,u] of targets.entries()){
    if(u.hp<=0)continue
    if(j===0||t.k===3)this.fx.push({from:j?targets[j-1].pos:[p[0],p[1]-22],to:u.pos,color:s.color,radius,life:.21,bolt:t.k===3})
    const icy=u.slow>0||this.freeze>0||u.chill>0
    const combo=icy&&t.k===3
    const damage=s.power*(u.kind===2&&t.k!==2 ? .65:1)*(icy?1+this.shatter:1)
    const crit=(t.k===0&&b&&Math.random()<.35)?3:this.crit&&Math.random()<this.crit?2:1
    if(t.k===1){
     u.slow=a?3:1.8;u.factor=a ? .4:.58
     if(b&&t.shots%3===0)u.chill=1.6
    }
    if(t.k===3&&b){u.stun=.45;u.weaken=3}
    if(t.k===4){
     u.dot=Math.max(u.dot||0,s.power*1.15)
     u.poison=3;u.plague=!!u.plague||a;u.acid=!!u.acid||b
    }
    const chain=t.k===3?(a ? .9:.8)**j:1
    this.react(u,t.k,s.power,icy)
    this.hit(u,damage*crit*(combo?1.5:1)*chain)
    u.flash=.09
    if(u.hp>0&&(combo||crit>1))this.pops.push({pos:u.pos,life:.75,text:combo?'冰雷':'暴击',color:'#daafff'})
   }
   const arrows=t.k===0&&this.volley&&t.shots%3===0
   if(arrows||(t.k===2&&a)){
    const origin=arrows?p:target.pos
    const near=this.units.filter(u=>u.hp>0&&distance(origin,u.pos)<=(arrows?s.range:135)).sort((x,y)=>y.d-x.d)
    for(let j=0;j<5&&near.length;j++){
     const u=near.shift()
     this.fx.push({from:origin,to:u.pos,color:s.color,life:.21})
     this.hit(u,s.power*(arrows ? .4:.6))
     if(arrows&&u.hp>0)near.push(u)
    }
   }
  })
  this.units=this.units.filter(u=>u.hp>0)
  if(this.reinforcements.length)this.units.push(...this.reinforcements.splice(0))
  if(!this.units.length&&!this.left){
   this.bonus=30+this.dividend+(this.interest?Math.min(80,Math.floor(this.gold*.1)):0)
   this.phase='reward';this.gold+=this.bonus;this.fx=[];this.pops=[];this.freeze=0;this.cooldown=0
   this.lava=[];this.towers.forEach(t=>{if(t){t.guards=[];t.web=0;t.offline=0}})
   this.deal()
  }
 }
}

// 练习由独立实例承载，不参与正式对局的存档和最高纪录。
export function practice(index){
 const g=new Run()
 g.wave=(index+1)*5
 g.training=true
 g.hp=5
 g.gold=1000
 g.build(2,0);g.upgrade(2)
 g.build(5,1)
 g.build(6,2)
 g.gold=420
 g.dmg=(31+9*g.wave)*1.14**(g.wave-1)/310*[1,1.35,1.85,1.42,1.45,2.6][index]
 return g
}
