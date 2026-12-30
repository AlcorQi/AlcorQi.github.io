export const profileKey='pine-defense-profile-v1'
export const talents=[
 ['磨砺','全塔伤害','3%'],['机巧','攻击速度','3%'],
 ['补给','开局金币','5'],['商路','每波金币','2'],
 ['远望','全塔射程','3'],['凝霜','寒潮时长','0.15 秒']
]
const count=bits=>bits.toString(2).split('1').length-1
export const medals=[
 ['初露锋芒','守住第一波',1,p=>p.best],
 ['百步穿杨','累计击败 100 个敌人',100,p=>p.kills],
 ['林间守望','单局守住 5 波',5,p=>p.best],
 ['工匠大师','建造全部六类塔',6,p=>count(p.built)],
 ['破茧','首次进化防御塔',1,p=>count(p.branches)],
 ['五境足迹','在五张地图各守住一波',5,p=>count(p.places)],
 ['元素共鸣','触发全部五种元素反应',5,p=>count(p.elements)],
 ['猎王','击败六种首领',6,p=>count(p.slain)],
 ['险境突围','险境难度守住 5 波',5,p=>p.hard],
 ['十二变','完成全部十二种进化',12,p=>count(p.branches)]
]
export function unlocked(p){
 return medals.map(([, ,goal,get])=>get(p)>=goal)
}
export const spent=p=>p.levels.reduce((n,l)=>n+l*(l+1)/2,0)
export const available=p=>p.stars-spent(p)
export function train(p,i){
 const n=p.levels[i]
 if(!Number.isInteger(n)||n>=3||available(p)<n+1||(i%2&&p.levels[i-1]<2))return false
 p.levels[i]++
 return true
}
export function applyTalents(g,p){
 if(g.training||g.started||g.wave!==1||g.phase!=='ready')return
 g.started=true
 const [power,rate,gold,bonus,range,ice]=p.levels
 g.dmg+=power*.03;g.rate+=rate*.03;g.gold+=gold*5
 g.dividend=bonus*2;g.reach+=range*3;g.winter+=ice*.15
}
const fields=['stars','kills','best','hard','places','built','elements','branches','slain','seen','bosses','waves','lastKills','lastWave']
const nat=n=>Number.isSafeInteger(n)&&n>=0
export function loadProfile(raw){
 const p={levels:[0,0,0,0,0,0],records:[],id:''}
 fields.forEach(k=>p[k]=0)
 let data
 try{data=JSON.parse(raw)}catch{return p}
 if(!data||typeof data!=='object')return p
 for(const k of fields)if(nat(data[k]))p[k]=data[k]
 if(typeof data.id==='string')p.id=data.id
 if(Array.isArray(data.levels)&&data.levels.length===6&&data.levels.every((n,i)=>nat(n)&&n<=3&&(!n||!(i%2)||data.levels[i-1]>=2))&&spent(data)<=p.stars)p.levels=data.levels
 if(Array.isArray(data.records))p.records=data.records.filter(r=>r&&typeof r.id==='string'&&
   [r.date,r.region,r.difficulty,r.wave,r.kills,r.time,r.combos,r.seed].every(nat)&&r.date<8640000000000000&&r.region<5&&r.difficulty<3).slice(0,20)
 return p
}
export function record(p,g,retired=false){
 if(g.training)return
 for(const t of g.towers)if(t){
  p.built|=1<<t.k
  if(t.branch!=null)p.branches|=1<<(2*t.k+t.branch)
 }
 if(!g.time&&!g.kills&&g.wave===1&&g.phase!=='reward')return
 if(p.records.some(r=>r.id===g.runId))return
 const done=g.wave-(g.phase==='reward'?0:1)
 if(p.id!==g.runId){
  p.id=g.runId;p.lastWave=0;p.lastKills=0
 }
 p.kills+=Math.max(0,g.kills-p.lastKills);p.lastKills=Math.max(g.kills,p.lastKills)
 if(done>p.lastWave){
  p.stars+=done-p.lastWave+Math.floor(done/5)-Math.floor(p.lastWave/5)
  p.waves+=done-p.lastWave;p.lastWave=done
  p.places|=1<<g.region
  p.best=Math.max(p.best,done)
  if(g.difficulty===2)p.hard=Math.max(p.hard,done)
 }
 p.seen|=g.seen;p.bosses|=g.bosses;p.slain|=g.slain
 g.combos.forEach((n,i)=>{if(n)p.elements|=1<<i})
 if(retired||g.phase==='lost'){
  p.records.unshift({id:g.runId,date:Date.now(),region:g.region,difficulty:g.difficulty,seed:g.seed,
   wave:done,kills:g.kills,time:Math.floor(g.time),combos:g.combos.reduce((a,b)=>a+b,0),retired})
  p.records.length=Math.min(20,p.records.length)
 }
}
